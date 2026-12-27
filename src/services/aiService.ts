import { moods, sparkSummary, type Suggestion } from '../discovery'
import type { AppSettings, Checkpoint, Difficulty, Library, RunChunk, Slope, VideoSource } from '../types/skilearn'
import { localId } from '../slopes'
import { hostedModel, InvalidResult, maxVideoSteps, runGemini, type CoachTask } from './coachProtocol'
import { demoAnswer, demoSteps } from './demoCoach'

type Range = { startSec: number, endSec: number }
type Media = { url: string, clip: Range, whole?: boolean }
export type Message = { role: 'user' | 'coach', text: string }
export type CoachContext = { skill: string, gate: Checkpoint, time?: number, media?: Media }
export const isDemo = (settings: AppSettings) => settings.demoMode || (!settings.hostedCoach && !settings.geminiApiKey.trim())
const pause = () => new Promise(resolve => setTimeout(resolve, 720))
class NoLesson extends Error {}
class InvalidDifficulty extends Error {}
class InvalidTiming extends Error {}
function parseDifficulty(value: unknown): Difficulty {
  const { tier, reason } = record(value)
  if (tier === 'unrated') throw new NoLesson()
  if ((tier !== 'green' && tier !== 'blue' && tier !== 'diamond') ||
    typeof reason !== 'string' || !reason.trim() || reason.length > 500) throw new InvalidDifficulty()
  return { tier, reason: reason.trim() }
}

function videoLesson(raw: Record<string, unknown>) {
  const { steps } = raw
  if (!Array.isArray(steps) || !steps.length || steps.length > 5) throw new InvalidResult()
  return {
    whatHappens: textField(raw.whatHappens, 1200),
    whyItMatters: textField(raw.whyItMatters, 800),
    instructions: steps.map((step, i) => (i+1) + '. ' + textField(step, 500)).join('\n'),
  }
}

class CoachError extends Error {}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InvalidResult()
  return value as Record<string, unknown>
}
function textField(value: unknown, limit = 3000): string {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new InvalidResult()
  return value.trim()
}

function validateSteps(data: unknown, bounds?: Range, allowPartial = false) {
  if (!Array.isArray(data) || data.length < (bounds ? 1 : 4) || data.length > (bounds ? maxVideoSteps : 8)) throw new InvalidResult()
  const checkpoints: Checkpoint[] = []
  let skipped: InvalidResult | InvalidTiming | undefined
  for (const [i, item] of data.entries()) {
    try {
      const raw = record(item)
      const start = bounds ? raw.startSec : i
      const end = bounds ? raw.endSec : i + 1
      if (typeof start !== 'number' || typeof end !== 'number' ||
          !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) throw new InvalidTiming()
      // YouTube floors the duration. Tolerate a single shared or rounded second.
      const previous = checkpoints.at(-1)?.endSec ?? bounds?.startSec ?? 0
      const startSec = start === previous - 1 && start >= 0 ? previous : start
      const endSec = bounds && end === bounds.endSec + 1 ? bounds.endSec : end
      if (startSec < previous || endSec <= startSec || (bounds && endSec > bounds.endSec)) throw new InvalidTiming()
      checkpoints.push({
        id: localId(), title: textField(raw.title, 180), startSec, endSec, completed: false,
        ...(bounds ? videoLesson(raw) : { instructions: textField(raw.instructions) }),
        keyMoves: textField(raw.keyMoves, 500),
        gateCheckDrill: textField(raw.gateCheckDrill, 800),
      })
    } catch (error) {
      // Never replace an existing trail with a partial result.
      if (!allowPartial || !(error instanceof InvalidResult || error instanceof InvalidTiming)) throw error
      skipped = error
    }
  }
  if (!checkpoints.length) throw skipped ?? new InvalidResult()
  return checkpoints
}

export function aiError(error: unknown) {
  if (error instanceof CoachError) return error.message
  if (error instanceof InvalidDifficulty) return 'Gemini returned an invalid difficulty rating. Your saved work is unchanged.'
  if (error instanceof NoLesson) return 'Gemini couldn’t identify a lesson in this section. Try another run or add a checkpoint manually.'
  if (error instanceof InvalidTiming) return 'Gemini returned invalid timestamps for this section. Retry analysis or chart a checkpoint manually. Your saved work is unchanged.'
  if (error instanceof InvalidResult) return 'Gemini returned an incomplete response or missing steps. Your saved work is unchanged.'
  const reason = error as { status?: number, statusCode?: number, message?: string }
  const status = reason?.statusCode ?? reason?.status
  if (status === 429 || /quota|resource.exhausted/i.test(reason?.message ?? '')) return 'Gemini’s request limit was reached. Try again later.'
  if (status === 401 || status === 403 || /api.key.invalid|api key not valid/i.test(reason?.message ?? '')) return 'Check the API key and its permissions in Basecamp.'
  if (status === 404) return 'Gemini couldn’t find that model or video. Check the model in Basecamp and the video link.'
  if (status === 400) return 'Gemini couldn’t read that input. Check that the video is public and the model supports it.'
  return 'Gemini couldn’t finish the request. Check your connection and try again.'
}

async function request(settings: AppSettings, data: CoachTask) {
  if (!settings.hostedCoach) return runGemini(data, settings.geminiApiKey, settings.geminiModel)
  // Never serialize settings or the user's personal key to the shared Worker.
  const response = await fetch('/api/coach', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data), signal: AbortSignal.timeout(100000),
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new CoachError('Built-in coaching is unavailable here. Try your personal key or Demo Mode.')
  }
  const result = record(await response.json())
  if (!response.ok) {
    if (response.status === 503 && result.code === 'provider_busy') {
      throw new CoachError('Gemini is temporarily unavailable. Your settings are unchanged. Try again in a few minutes.')
    }
    if (response.status === 503) throw new CoachError('The built-in coach is not configured yet. Use a personal key or Demo Mode for now.')
    if (response.status === 401 || response.status === 403) throw new CoachError('Google declined the built-in coach credentials. The site owner can check the Worker secret.')
    if (response.status === 413) throw new CoachError('This request is too long for the built-in coach. Try a shorter chapter or fewer notes.')
    if (response.status === 504) throw new CoachError('Gemini took too long to respond. Your settings are unchanged. Please try again.')
    if (response.status === 502) throw new CoachError('The built-in coach could not get a usable response from Gemini. Please retry.')
    if (data.task === 'test' && (response.status === 400 || response.status === 404)) {
      throw new CoachError('Gemini could not start the built-in coach. The site owner can check the project’s model access and API key.')
    }
    throw { status: response.status }
  }
  return result
}

export async function testConnection(settings: AppSettings) {
  if (isDemo(settings)) throw new CoachError('Enter a personal key or connect the built-in coach. No test was sent.')
  const result = await request(settings, {task:'test'}).catch(error => {
    if (!settings.hostedCoach && (error?.status === 400 || error?.statusCode === 400)) {
      throw new CoachError('Google rejected the connection test. Check the personal key and model, then try again.')
    }
    throw error
  })
  if (textField(result.status).toLowerCase() !== 'ready') throw new CoachError('Gemini did not confirm this connection.')
  return 'Connected to ' + (settings.hostedCoach ? hostedModel : settings.geminiModel) + '.'
}

function lessonMedia(settings: AppSettings, video: VideoSource, run: RunChunk): Media {
  if (isDemo(settings) || video.kind || !video.youtubeUrl || run.endSec <= run.startSec) throw new InvalidResult()
  return { url: video.youtubeUrl, whole: !video.isMarathon && !video.customChapters,
    clip: { startSec: run.startSec, endSec: run.endSec } }
}

export async function assessVideoDifficulty(settings: AppSettings, video: VideoSource, run: RunChunk) {
  const result = await request(settings, { task:'rate', media: lessonMedia(settings, video, run) })
  return parseDifficulty(result)
}

export async function analyzeYouTubeVideo(settings: AppSettings, video: VideoSource, skillTitle: string, run: RunChunk) {
  const chapter = video.customChapters ? run.label : undefined
  const result = await request(settings, { task:'video', media: lessonMedia(settings, video, run), skillTitle, chapter })
  if (Array.isArray(result.checkpoints) && !result.checkpoints.length) throw new NoLesson()
  const checkpoints = validateSteps(result.checkpoints, run, !run.checkpoints.length && !run.isAnalyzed)
  const partial = Array.isArray(result.checkpoints) && checkpoints.length < result.checkpoints.length
  return { checkpoints, partial, difficulty: parseDifficulty(result.difficulty) }
}

export async function analyzeTopicOrTranscriptFallback(settings: AppSettings, skillTitle: string, notes = '') {
  const demo = isDemo(settings)
  if (demo) await pause()
  const result = demo ? {
    checkpoints: demoSteps(skillTitle, 0, notes),
    queries: ['beginner tutorial', 'common mistakes', 'guided practice'].map(t => skillTitle + ' ' + t),
  } : await request(settings, {task:'topic', skillTitle, notes:notes.slice(0, 30000)})
  if (!Array.isArray(result.queries) || result.queries.length !== 3) throw new InvalidResult()
  const queries = result.queries.map(query => textField(query, 300))
  if (new Set(queries).size !== 3) throw new InvalidResult()
  return { checkpoints: validateSteps(result.checkpoints), queries }
}

export function needsSafetyReminder(text: string) {
  return /\b(stunts?|parkour|(?:back|front|side)?flips?|acrobatics|tumbling|snowboard\w*|bmx|gymnastics|skateboard\w*|skiing|climb\w*|martial arts|weightlift\w*|workout|exercise|power tools?|drilling|drill press|lathe|rotary tool|nail gun|power drill|saws?|chainsaw|woodwork\w*|grinder|weld\w*|solder\w*|electri\w*|voltage|wiring|mains|outlets?|circuit breaker|health|medic\w*|surg\w*|first aid|cpr|physiotherap\w*|injur\w*|rehab\w*|therapy|injection|diagnos\w*|treatment|pain|chiropractic|resuscitation|tourniquet)\b/i.test(text)
}

export async function askStuckCoach(settings: AppSettings, context: CoachContext, question: string, history: Message[]) {
  const { gate, skill, time, media } = context
  const caution = needsSafetyReminder([skill, gate.title, gate.instructions, question, ...history.map(m => m.text)].join(' '))
  if (isDemo(settings)) {
    await pause()
    return { answer: demoAnswer(gate, time, question, history.at(-2)?.text), caution }
  }
  const result = await request(settings, {task:'coach', media, skill, step: gate.title, whatHappens: gate.whatHappens, whyItMatters: gate.whyItMatters, instructions: gate.instructions, keyMoves: gate.keyMoves,
    currentSecond: time, history: history.slice(-10), question })
  if (typeof result.caution !== 'boolean') throw new InvalidResult()
  return { answer: textField(result.answer), caution: caution || result.caution }
}

export async function generateWarmupRecap(settings: AppSettings, slope: Slope) {
  const items = slope.videos.flatMap((video, index) => video.runs.flatMap(run =>
    run.checkpoints.map(gate => ({ gate, index, runId: run.id, topic: video.kind === 'topic' }))))
  const completed = items.filter(item => item.gate.completed).map(({ gate }) => ({
    title: gate.title, keyMoves: gate.keyMoves, instructions: gate.instructions,
  }))
  const next = items.find(item => !item.gate.completed)
  let summary = 'Start with one small step. No checkpoints are complete yet.'
  if (isDemo(settings)) await pause()
  if (completed.length) {
    if (isDemo(settings)) {
      summary = 'Recall these steps, then rehearse the last one slowly. ' +
        completed.slice(-4).map(g => g.title + (g.keyMoves ? ' (' + g.keyMoves + ')' : '')).join(' · ')
    } else {
      const result = await request(settings, {task:'recap', completed:completed.slice(-60)})
      summary = textField(result.summary, 1200)
    }
  }
  // Resume data comes from the saved trail. The model never predicts timestamps.
  return { summary, next }
}


export async function refreshSuggestions(library: Library, visible: string[], localOnly: string[]): Promise<Suggestion[]> {
  const { settings, slopes, notes } = library
  if (isDemo(settings)) return []
  const input = {
    titles: slopes.filter(s => ['active', 'completed'].includes(s.status)).map(s => s.title).slice(0, 30),
    sparks: notes.filter(n => n.type === 'spark').map(n => sparkSummary(n.content)).filter(Boolean).slice(0, 15),
    exclude: visible.slice(0, 40),
  }
  const result = await request(settings, {task:'discover', ...input})
  if (!Array.isArray(result.suggestions) || result.suggestions.length !== 3) throw new InvalidResult()
  const taken = new Set([...slopes.map(s => s.title), ...visible, ...localOnly].map(t => t.toLowerCase()))
  return result.suggestions.map(item => {
    const data = record(item)
    const title = textField(data.title, 100)
    const tier = textField(data.tier)
    const mood = moods.find(m => m === data.mood)
    const queries = data.queries
    if (taken.has(title.toLowerCase()) || !mood || (tier !== 'green' && tier !== 'blue' && tier !== 'diamond') ||
        !Array.isArray(queries) || queries.length < 2 || queries.length > 3) throw new InvalidResult()
    taken.add(title.toLowerCase())
    return { title, tier, mood, reason: textField(data.reason, 400), queries: queries.map(q => textField(q, 220)) }
  })
}
