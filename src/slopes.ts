import type { DifficultyMode, Slope, VideoSource } from './types/skilearn'

export const tiers = { green: 'Beginner', blue: 'Intermediate', diamond: 'Mastery' }

// Local network previews over HTTP may not expose crypto.randomUUID.
export function localId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), byte =>
    byte.toString(16).padStart(2, '0')).join('')
}

export function youtubeId(input: string) {
  const urlText = input.trim()
  try {
    const url = new URL(/^https?:\/\//i.test(urlText) ? urlText : 'https://' + urlText)
    const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '')
    const [, route, id] = url.pathname.split('/')
    let value
    if (host === 'youtu.be') value = route
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (route === 'watch') value = url.searchParams.get('v')
      if (['shorts', 'embed', 'live'].includes(route)) value = id
    }
    return value && /^[\w-]{11}$/.test(value) ? value : null
  } catch {
    return null
  }
}

export function makeVideo(title: string, id: string): VideoSource {
  return {
    title, id: localId(), youtubeId: id,
    youtubeUrl: 'https://www.youtube.com/watch?v=' + id,
    durationSec: 0, isMarathon: false, runs: [],
  }
}

// Older libraries have an explicit slope tier and no per-video preference.
export function videoMode(slope: Slope, video?: VideoSource): DifficultyMode {
  return video?.difficultyMode ?? slope.tier
}

export function cardTier(slope: Slope) {
  const video = slope.videos[slope.activeVideoIndex]
  const mode = videoMode(slope, video)
  if (mode !== 'auto') return mode
  // Summarize only rated runs. The workspace shows the current run's own rating.
  return (['diamond', 'blue', 'green'] as const).find(t => video.runs.some(r => r.difficulty?.tier === t))
}

export function makeSlope(title: string, mode: DifficultyMode, videoId: string | null): Slope {
  const tier = mode === 'auto' ? 'green' : mode
  const now = new Date().toISOString()
  return {
    id: localId(), title, tier, status: 'active',
    createdAt: now, lastPracticedAt: now, activeVideoIndex: 0,
    videos: videoId ? [{ ...makeVideo(title, videoId), difficultyMode: mode }] : [],
  }
}

export function progress(slope: Slope) {
  const runs = slope.videos.flatMap(video => video.runs)
  const gates = runs.flatMap(run => run.checkpoints)
  const done = gates.filter(gate => gate.completed).length
  const total = gates.length
  return { done, total, percent: total ? Math.round(done / total * 100) : 0 }
}

export function practiceDate(slope: Slope) {
  if (slope.lastPracticedAt === slope.createdAt) return 'Not practiced yet'
  const date = new Date(slope.lastPracticedAt)
  const today = new Date()
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const days = (day(today) - day(date)) / 86400000
  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  return days + ' days ago'
}

export function duration(seconds: number) {
  const hours = Math.floor(seconds / 3600)
  const pad = (n: number) => String(n).padStart(2, '0')
  return (hours ? hours + ':' : '') + pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60)
}
