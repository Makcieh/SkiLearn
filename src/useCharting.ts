import { useRef, useState } from 'react'
import { aiError, analyzeTopicOrTranscriptFallback, analyzeYouTubeVideo, isDemo } from './services/aiService'
import { localId } from './slopes'
import { updateVideo } from './practice'
import type { AppSettings, RunChunk, Slope, VideoSource } from './types/skilearn'

type Job = { loading: boolean, error?: string }
export type Charting = ReturnType<typeof useCharting>

export function useCharting(current: Map<string, Slope>, change: (slope: Slope) => void) {
  const pending = useRef(new Set<string>())
  const [jobs, setJobs] = useState<Record<string, Job>>({})

  async function start(key: string, work: () => Promise<void>) {
    if (pending.current.has(key)) return
    pending.current.add(key)
    setJobs(prev => ({ ...prev, [key]: { loading: true } }))
    try {
      await work()
      setJobs(prev => ({ ...prev, [key]: { loading: false } }))
    } catch (error) {
      setJobs(prev => ({ ...prev, [key]: { loading: false, error: aiError(error) } }))
    } finally {
      pending.current.delete(key)
    }
  }

  function chart(slope: Slope, video: VideoSource, run: RunChunk, settings: AppSettings, replace = false) {
    if ((run.isAnalyzed || run.checkpoints.length) && !replace) return
    if (isDemo(settings) || video.kind === 'topic' || run.endSec <= run.startSec) return
    return start(run.id, async () => {
      const checkpoints = await analyzeYouTubeVideo(settings, video.youtubeUrl, slope.title, slope.tier,
        run, video.isMarathon || video.customChapters, video.customChapters ? run.label : undefined)
      const latest = current.get(slope.id)
      const source = latest?.videos.find(v => v.id === video.id)
      // A manual edit, duration correction or chapter import wins over a stale response.
      if (!latest || !source || !source.runs.includes(run)) return
      const updated: RunChunk = { ...run, checkpoints, isAnalyzed: true, source: 'gemini' }
      change(updateVideo(latest, { ...source, runs: source.runs.map(r => r.id === run.id ? updated : r) }))
    })
  }

  function topic(slope: Slope, settings: AppSettings, notes = '', suggestedQueries?: string[]) {
    return start(slope.id, async () => {
      let engine = settings
      const { checkpoints, queries } = await analyzeTopicOrTranscriptFallback(engine, slope.title, notes)
        .catch(error => {
          if (!suggestedQueries || isDemo(engine)) throw error
          engine = { ...settings, demoMode: true }
          return analyzeTopicOrTranscriptFallback(engine, slope.title)
        })
      const latest = current.get(slope.id)
      if (!latest || latest.videos.some(v => v.kind === 'topic')) return
      const plan: VideoSource = {
        id: localId(), kind: 'topic', title: 'Topic Mode', youtubeUrl: '', youtubeId: '',
        durationSec: 0, isMarathon: false, queries: suggestedQueries ? [...new Set([...suggestedQueries, ...queries])].slice(0, 3) : queries,
        runs: [{ id: localId(), label: 'Topic plan', startSec: 0, endSec: checkpoints.length,
          isAnalyzed: true, source: isDemo(engine) ? 'demo' : 'gemini', checkpoints }],
      }
      change({ ...latest, status: latest.status === 'completed' ? 'active' : latest.status, videos: [...latest.videos, plan], activeVideoIndex: latest.videos.length })
    })
  }
  return { jobs, chart, topic }
}
