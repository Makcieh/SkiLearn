import { z } from 'zod'
import { artworkOptions, goalArt } from '../types/skilearn'
import type { Checkpoint, Library, LodgeNote, Slope } from '../types/skilearn'

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/)
const label = z.string().refine(s => !!s.trim())
const date = z.iso.datetime()
const seconds = z.int().nonnegative()
const changes = { createdAt: date, updatedAt: date.optional() }
const interval = { startSec: seconds, endSec: seconds }
function unique(items: { id: string }[]) {
  return new Set(items.map(item => item.id)).size === items.length
}

const checkpoint = z.strictObject({
  whatHappens: label.optional(), whyItMatters: label.optional(),
  id, title: label, ...interval, instructions: label, keyMoves: z.string().optional(),
  gateCheckDrill: z.string().optional(), completed: z.boolean(), completedAt: date.optional(), progressUpdatedAt: date.optional(),
})
const tier = z.enum(['green','blue','diamond'])
const run = z.strictObject({
  difficulty: z.strictObject({ tier, reason: label }).optional(),
  id, label, ...interval, source: z.enum(['demo','gemini']).optional(), isAnalyzed: z.boolean(),
  checkpoints: z.array(checkpoint).refine(unique),
}).refine(r => r.startSec < r.endSec && r.checkpoints.every(c =>
  c.startSec >= r.startSec && c.startSec < c.endSec && c.endSec <= r.endSec))
const video = z.strictObject({
  difficultyMode: z.union([tier, z.literal('auto')]).optional(),
  id, title: label, kind: z.literal('topic').optional(), queries: z.array(label).optional(),
  youtubeUrl: z.string(), youtubeId: z.string(), durationSec: seconds, isMarathon: z.boolean(),
  customChapters: z.boolean().optional(), runs: z.array(run).refine(unique),
}).refine(v => {
  if (v.kind === 'topic') return !v.youtubeId && !v.youtubeUrl && v.durationSec === 0 && v.runs.length === 1
  if (!/^[\w-]{11}$/.test(v.youtubeId) || v.youtubeUrl !== 'https://www.youtube.com/watch?v=' + v.youtubeId) return false
  return v.runs.every((r, i) => r.startSec === (v.runs[i-1]?.endSec ?? 0)) &&
    (v.runs.at(-1)?.endSec ?? 0) === v.durationSec
})
const slope = z.strictObject({
  artwork: z.enum(artworkOptions).optional(),
  id, title: label, ...changes, lastPracticedAt: date, reminderRestartedAt: date.optional(),
  tier, status: z.enum(['active','hibernated','retired','completed']),
  activeVideoIndex: seconds, videos: z.array(video).refine(unique),
}).refine(s => s.activeVideoIndex < Math.max(1, s.videos.length))
const note = z.strictObject({
  id, type: z.enum(['spark','timestamp']), content: label, ...changes,
  archivedVideo: z.strictObject({ youtubeId: z.string().regex(/^[\w-]{11}$/), title: label }).optional(),
  slopeId: id.optional(), videoId: id.optional(), timestampSec: seconds.optional(),
})
const goal = z.strictObject({
  cover: z.union([
    z.enum([...goalArt, 'none']),
    z.strictObject({ photo: z.string().max(500000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/) }),
  ]).optional(),
  id, title: label.max(150), createdAt: date, updatedAt: date, targetDate: z.iso.date().optional(),
  completedAt: date.optional(),
  steps: z.array(z.strictObject({
    id, title: label.max(250), updatedAt: date, completedAt: date.optional(),
  })).refine(unique),
}).refine(g => !g.completedAt || !g.steps.length)
const preferences = z.strictObject({
  hostedCoach: z.boolean().optional(),
  skyTheme: z.enum(['auto','shuffle','day','dawn','sunset','aurora']), demoMode: z.boolean(),
  inactivityDays: z.int().positive(), geminiModel: z.string().regex(/^[a-zA-Z0-9._:-]+$/),
  lastBackupAt: date.optional(),
})

function linked({ slopes, notes }: Pick<Library, 'slopes' | 'notes'>) {
  const sources = new Map(slopes.map(s => [s.id, s.videos]))
  return notes.every(n => {
    if (n.archivedVideo) return n.type === 'timestamp' && !n.slopeId && !n.videoId && n.timestampSec !== undefined
    if (n.slopeId && !sources.has(n.slopeId)) return false
    if (n.type === 'spark') return n.videoId === undefined && n.timestampSec === undefined
    return n.slopeId && n.timestampSec !== undefined &&
      sources.get(n.slopeId)?.some(v => !v.kind && v.id === n.videoId)
  })
}
const schema = z.strictObject({
  goals: z.array(goal).refine(unique).default([]),
  version: z.literal(1), exportedAt: date, settings: preferences,
  slopes: z.array(slope).refine(unique), notes: z.array(note).refine(unique),
}).refine(linked)
export type Backup = z.infer<typeof schema>

export function parseBackup(text: string): Backup {
  const result = schema.safeParse(JSON.parse(text))
  if (!result.success) throw new Error('Invalid SkiLearn backup')
  return result.data
}

export function downloadBackup({ goals, slopes, notes, settings }: Library) {
  const exportedAt = new Date().toISOString()
  const { skyTheme, hostedCoach, demoMode, inactivityDays, geminiModel } = settings
  const data: Backup = { version: 1, exportedAt, goals, slopes, notes,
    settings: { skyTheme, hostedCoach, demoMode, inactivityDays, geminiModel, lastBackupAt: exportedAt } }
  const json = JSON.stringify(data, null, 2)
  // Validate the serialized form too, so every download can be read back.
  parseBackup(json)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([json], {type: 'application/json'}))
  link.download = 'skilearn-backup-' + exportedAt.slice(0,10) + '.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  return exportedAt
}

// Unmodified examples have fresh dates and random video IDs on a new device.
// Prefer an edited copy over a newer seed and reconnect its timestamp notes.
const examples = new Set(['cube', 'crane', 'blender', 'coffee', 'corner', 'cabin'])
function modified(item: Slope | LodgeNote) {
  if (item.updatedAt) return Date.parse(item.updatedAt)
  if (examples.has(item.id)) return 0
  return Date.parse('lastPracticedAt' in item ? item.lastPracticedAt : item.createdAt)
}

function progressTime(c: Checkpoint) {
  const when = c.progressUpdatedAt ?? c.completedAt
  return when ? Date.parse(when) : 0
}

export function restore(local: Library, incoming: Backup, mode: 'merge' | 'replace'): Library {
  if (mode === 'replace') return {
    settings: { ...incoming.settings, geminiApiKey: local.settings.geminiApiKey },
    goals: incoming.goals, slopes: incoming.slopes, notes: incoming.notes,
  }
  const goals = new Map(local.goals.map(g => [g.id, g]))
  for (const other of incoming.goals) {
    const here = goals.get(other.id)
    if (!here) {
      goals.set(other.id, other)
      continue
    }
    // Use the latest checklist structure, including removals, and keep newer
    // completions or undos from either copy of each shared step.
    const [recent, older] = other.updatedAt >= here.updatedAt ? [other, here] : [here, other]
    const prior = new Map(older.steps.map(step => [step.id, step]))
    goals.set(other.id, { ...recent, steps: recent.steps.map(step => {
      const previous = prior.get(step.id)
      return previous && previous.updatedAt > step.updatedAt ? previous : step
    }) })
  }
  const slopes = new Map(local.slopes.map(s => [s.id, s]))
  const aliases = new Map<string, string>()
  for (const other of incoming.slopes) {
    const here = slopes.get(other.id)
    if (!here) {
      slopes.set(other.id, other)
      continue
    }
    const [recent, older] = modified(other) >= modified(here) ? [other, here] : [here, other]
    const videos = [...recent.videos]
    for (const source of older.videos) {
      const index = videos.findIndex(v => v.id === source.id ||
        (examples.has(other.id) && !v.kind && v.youtubeId === source.youtubeId))
      if (index < 0) {
        videos.push(source)
        continue
      }
      const match = videos[index]
      if (source.id !== match.id) aliases.set(other.id + '/' + source.id, match.id)
      // Fill previously uncharted runs when the chapter boundaries still agree.
      const cached = new Map(source.runs.map(r => [r.startSec, r]))
      videos[index] = { ...match, runs: match.runs.map(r => {
        const prior = cached.get(r.startSec)
        if (!prior || prior.endSec !== r.endSec) return r
        if (!r.isAnalyzed && !r.checkpoints.length && prior.isAnalyzed) return prior
        // Different devices may practice different gates, or undo a completion.
        // Keep the latest explicit toggle without undoing a later time edit.
        const earlier = new Map(prior.checkpoints.map(c => [c.id, c]))
        return { ...r, difficulty: r.difficulty ?? prior.difficulty, checkpoints: r.checkpoints.map(c => {
          const previous = earlier.get(c.id)
          if (!previous || progressTime(previous) <= progressTime(c)) return c
          return { ...c, completed: previous.completed, completedAt: previous.completedAt,
            progressUpdatedAt: previous.progressUpdatedAt }
        }) }
      }) }
    }
    const incomplete = videos.some(v => !v.runs.length || v.runs.some(r => !r.checkpoints.length || r.checkpoints.some(c => !c.completed)))
    const status = recent.status === 'completed' && incomplete ? 'active' :
      recent.status === 'active' && videos.length && !incomplete ? 'completed' : recent.status
    slopes.set(other.id, { ...recent, videos, status })
  }
  const notes = new Map(local.notes.map(n => [n.id, n]))
  for (const other of incoming.notes) {
    const here = notes.get(other.id)
    if (!here || modified(other) >= modified(here)) notes.set(other.id, other)
  }
  const result = {
    goals: [...goals.values()], settings: local.settings, slopes: [...slopes.values()],
    notes: [...notes.values()].map(n => {
      const videoId = aliases.get(n.slopeId + '/' + n.videoId)
      return videoId ? { ...n, videoId } : n
    }),
  }
  if (!linked(result)) throw new Error('Missing video')
  return result
}
