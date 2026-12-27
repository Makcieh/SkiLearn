import type { Checkpoint, RunChunk, Slope, VideoSource } from './types/skilearn'
import { localId } from './slopes'

export function parseTime(input: string) {
  const value = input.trim()
  if (!/^\d{1,5}(?::[0-5]\d){0,2}$/.test(value)) return NaN
  return value.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)
}

export function validRange(start: number, end: number, run: RunChunk) {
  return start >= run.startSec && start < end && end <= run.endSec
}

function segment(label: string, startSec: number, endSec: number): RunChunk {
  return { id: localId(), label, startSec, endSec, checkpoints: [], isAnalyzed: false }
}

export function autoRuns(seconds: number) {
  const length = seconds > 2700 ? 1800 : seconds
  const runs: RunChunk[] = []
  for (let start = 0; start < seconds; start += length) {
    runs.push(segment('Run ' + (runs.length + 1), start, Math.min(start + length, seconds)))
  }
  return runs
}

export function parseChapters(text: string, seconds: number) {
  const chapters: RunChunk[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const match = line.match(/^\[?(\d+:\d\d(?::\d\d)?)\]?(?:\s+[-–—|:]?\s*|[-–—|:]\s*)(.+)$/)
    const start = match ? parseTime(match[1]) : NaN
    if (!match || !Number.isFinite(start) || start >= seconds || !match[2].trim()) {
      throw new Error('Use a timestamp and title on each line, within this video’s duration.')
    }
    const previous = chapters.at(-1)
    if (previous && start <= previous.startSec) throw new Error('Timestamps must increase without duplicates.')
    if (previous) previous.endSec = start
    else if (start > 0) chapters.push(segment('Introduction', 0, start))
    chapters.push(segment(match[2].trim(), start, seconds))
  }
  if (!chapters.length) throw new Error('Paste at least one chapter.')
  return chapters
}

// Retain completed work and instructions when chapter boundaries cross an existing gate.
export function transferGates(oldRuns: RunChunk[], runs: RunChunk[]) {
  const gates = oldRuns.flatMap(r => r.checkpoints)
  return runs.map((run): RunChunk => {
    // YouTube sometimes refines the duration after a seek. Keep unchanged
    // runs by reference so a pending analysis can still safely finish.
    const same = oldRuns.find(r => r.startSec === run.startSec && r.endSec === run.endSec)
    if (same && same.id === run.id && same.label === run.label) return same
    const checkpoints = gates.filter(g => g.endSec > run.startSec && g.startSec < run.endSec)
      .map(g => ({
        ...g, id: g.startSec < run.startSec ? localId() : g.id,
        startSec: Math.max(g.startSec, run.startSec), endSec: Math.min(g.endSec, run.endSec),
      }))
    const sources = oldRuns.filter(r => r.startSec < run.endSec && r.endSec > run.startSec).map(r => r.source)
    const source = sources.includes('demo') ? 'demo' : sources.includes('gemini') ? 'gemini' : undefined
    // Keep the rating if playback only refined the last second of this run.
    const rated = same ?? oldRuns.find(r => r.id === run.id && r.startSec === run.startSec && Math.abs(r.endSec - run.endSec) <= 1)
    return { ...run, checkpoints, source, difficulty: rated?.difficulty, isAnalyzed: checkpoints.length > 0 }
  })
}

export function measureVideo(video: VideoSource, seconds: number): VideoSource {
  if (!seconds || seconds === video.durationSec && video.runs.length) return video
  // Phase 1 shipped illustrative durations. Preserve every gate when a clip is shorter.
  let source = video.runs
  const demo = source[0]
  if (demo?.id === 'cube-run-0' && video.durationSec === 760 && seconds > 345 &&
      demo.checkpoints.map(g => g.startSec + '-' + g.endSec).join() === '0-134,134-310,310-514,514-760') {
    const bounds = [0, 104, 240, 345, seconds]
    source = [{ ...demo, checkpoints: demo.checkpoints.map((g, i) =>
      ({ ...g, startSec: bounds[i], endSec: bounds[i + 1] })) }]
  } else if (seconds < video.durationSec && source.some(r => r.checkpoints.some(g => g.startSec >= seconds))) {
    const scale = (time: number) => Math.round(time * seconds / video.durationSec)
    source = source.map(r => ({
      ...r, startSec: scale(r.startSec), endSec: scale(r.endSec),
      checkpoints: r.checkpoints.map(g => {
        const startSec = Math.min(scale(g.startSec), seconds - 1)
        return { ...g, startSec, endSec: Math.max(startSec + 1, scale(g.endSec)) }
      }),
    }))
  }
  let runs: RunChunk[]
  if (video.customChapters) {
    runs = source.filter(r => r.startSec < seconds && r.endSec > r.startSec).map(r => ({ ...r, endSec: Math.min(r.endSec, seconds) }))
    if (runs.length) runs[runs.length - 1].endSec = seconds
  } else {
    runs = autoRuns(seconds).map((run, index) => ({
      ...run, id: video.runs[index]?.id ?? run.id,
    }))
  }
  return { ...video, durationSec: seconds, isMarathon: seconds > 2700, runs: transferGates(source, runs) }
}

export function updateVideo(slope: Slope, updated: VideoSource, practiced = false): Slope {
  const videos = slope.videos.map(v => v.id === updated.id ? updated : v)
  const complete = videos.every(v => v.runs.length > 0 && v.runs.every(r =>
    r.checkpoints.length > 0 && r.checkpoints.every(g => g.completed)))
  return {
    ...slope, videos,
    status: slope.status === 'retired' || slope.status === 'hibernated' ? slope.status : complete ? 'completed' : 'active',
    lastPracticedAt: practiced ? new Date().toISOString() : slope.lastPracticedAt,
  }
}

export function putGate(video: VideoSource, run: RunChunk, gate: Checkpoint): VideoSource {
  const checkpoints = [...run.checkpoints.filter(g => g.id !== gate.id), gate].sort((a, b) => a.startSec - b.startSec)
  return { ...video, runs: video.runs.map(r => r.id === run.id ? { ...r, checkpoints, isAnalyzed: true } : r) }
}
