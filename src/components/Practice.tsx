import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, ListVideo, MountainSnow, Plus, Trash2, Trophy, Youtube } from 'lucide-react'
import type { AppSettings, Checkpoint, LodgeNote, PracticeTarget, RunChunk, Slope, VideoSource } from '../types/skilearn'
import { measureVideo, putGate, updateVideo } from '../practice'
import { duration, progress } from '../slopes'
import { DifficultyBadge, DifficultyPanel, Tier } from './Difficulty'
import { YouTubePracticePlayer, type PlayerHandle } from './YouTubePracticePlayer'
import { ChapterForm, Drawer, GateForm, VideoForm } from './PracticeForms'
import { CoachSettings, type Engine } from './CoachSettings'
import { Trail } from './Trail'
import { isDemo } from '../services/aiService'
import type { Charting } from '../useCharting'
import { Reminder } from './SkiLift'
import { Coach } from './Coach'
import { ChartingCard, Fallback, Recommendations, WarmUp } from './ChartTools'
import './practice.css'

interface Props {
  slope: Slope
  target?: PracticeTarget
  capturing: boolean
  settings: AppSettings
  saveEngine: (patch: Engine) => Promise<void>
  charting: Charting
  requestDelete: (id: string) => void
  back: () => void
  change: (slope: Slope) => void
  saveNote: (note: LodgeNote) => Promise<void>
}

const drawers = {
  difficulty: 'Difficulty settings', settings: 'Set up video analysis', video: 'Add Video', chapters: 'Paste YouTube Chapters',
  recap: '1-Minute Warm-Up Recap', rechart: 'Re-chart Run', gate: 'Chart checkpoint', coach: 'I’m Stuck (AI Coach)',
}

export function Practice({ slope, target, capturing, settings, saveEngine, charting, back, change, saveNote, requestDelete }: Props) {
  const [drawer, setDrawer] = useState<keyof typeof drawers>()
  const video = slope.videos[slope.activeVideoIndex]
  const second = target?.second
  const initialRun = video?.runs.find(r => r.id === target?.runId) ??
    video?.runs.find(r => second !== undefined && second >= r.startSec && second < r.endSec)
  const [runId, setRunId] = useState(initialRun?.id)
  const [gateId, setGateId] = useState(target?.gateId ?? initialRun?.checkpoints.find(g =>
    second !== undefined && second >= g.startSec && second < g.endSec)?.id)
  const [unavailable, setUnavailable] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [resumeAt, setResumeAt] = useState(second)
  const player = useRef<PlayerHandle>(null)
  const { done, total } = progress(slope)
  const run = video?.runs.find(r => r.id === runId) ?? video?.runs[0]
  const gate = run?.checkpoints.find(g => g.id === gateId)
    ?? run?.checkpoints[0]

  const topic = video?.kind === 'topic'
  const topicIndex = slope.videos.findIndex(v => v.kind === 'topic')
  const nextRun = video?.isMarathon || video?.customChapters
    ? video.runs.slice(video.runs.findIndex(r => r === run) + 1).find(r =>
      !r.isAnalyzed && r.endSec > r.startSec && !charting.jobs[r.id]?.loading)
    : undefined
  const planJob = charting.jobs[slope.id]
  const job = run && charting.jobs[run.id]
  const rating = run && charting.jobs['rate-' + run.id]
  const loading = planJob?.loading || job?.loading
  const demo = isDemo(settings)
  const canChart = run && !topic && run.endSec > run.startSec
  const sample = run?.source === 'demo'
  const showAnalysis = canChart && (!gate || sample || job?.error)

  useEffect(() => {
    if (resumeAt !== undefined) {
      player.current?.seek(resumeAt)
      setResumeAt(undefined)
    }
  }, [resumeAt])

  function switchVideo(next: Slope, index: number) {
    setGateId(undefined)
    setRunId(undefined)
    setFallback(false)
    setUnavailable(false)
    change({ ...next, activeVideoIndex: index })
  }

  function selectRun(next: RunChunk, auto = true) {
    setFallback(false)
    if (auto && !next.isAnalyzed && !charting.jobs[next.id]?.error) void charting.chart(slope, video, next, settings)
    const first = next.checkpoints[0]
    setRunId(next.id)
    setGateId(first?.id)
    player.current?.seek(first?.startSec ?? next.startSec)
  }

  function chartNext(next: RunChunk) {
    selectRun(next)
    document.getElementById('run-' + next.id)?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }

  function selectGate(next: Checkpoint) {
    setGateId(next.id)
    player.current?.seek(next.startSec)
  }

  function saveGate(next: Checkpoint, practiced = false) {
    if (!run) return
    setGateId(next.id)
    const updated = practiced ? { ...next, progressUpdatedAt: new Date().toISOString() } : next
    change(updateVideo(slope, putGate(video, run, updated), practiced))
  }

  function measure(seconds: number) {
    const updated = measureVideo(video, seconds)
    if (updated === video) return
    const measured = updateVideo(slope, updated)
    change(measured)
    if (!video.runs.length && updated.runs[0]) void charting.chart(measured, updated, updated.runs[0], settings)
  }

  function add(video: VideoSource) {
    switchVideo({ ...slope, status: slope.status === 'completed' ? 'active' : slope.status, videos: [...slope.videos, video] }, slope.videos.length)
    setDrawer(undefined)
  }

  const close = () => setDrawer(undefined)
  function analyze() {
    if (demo) setDrawer('settings')
    else if (gate) setDrawer('rechart')
    else if (run) void charting.chart(slope, video, run, settings)
  }
  const analysis = showAnalysis && <div className="video-analysis">
    {job?.error && <p role="alert">{job.error}</p>}
    {sample && <p>This saved sample was built without watching the video. You can replace it with a lesson based on this tutorial.</p>}
    {demo ? <p>Connect the built-in coach to find and explain each step, even without chapters. You can also chart by hand.</p> :
      !job?.error && !sample && <p>Gemini can find the key moments in this video and explain each one. No chapters needed.</p>}
    <button className="primary" onClick={analyze}>{demo ? 'Set up Gemini' : job?.error ? 'Retry analysis' : sample ? 'Upgrade sample trail' : 'Analyze video'}</button>
  </div>
  const fallbackCard = <Fallback slope={slope} settings={settings} charting={charting}
    existing={topicIndex >= 0} openTopic={() => switchVideo(slope, topicIndex)}/>
  const trail = loading ? <ChartingCard demo={isDemo(settings)}/> : <>
    {job?.notice && <p role="status" className="glass p-4">{job.notice}</p>}
    {run ? <Trail analysis={analysis} key={run.id} run={run} gate={gate} select={selectGate} save={saveGate} topic={topic}
      coach={() => setDrawer('coach')} chart={() => setDrawer('gate')}/> :
      !unavailable && !fallback && <section className="glass trail">
        <h2>Checkpoint Trail</h2>
        <p className="muted mt-4">Start playback to load the duration and chart your video.</p>
      </section>}
    {!topic && (fallback || job?.error || unavailable) && fallbackCard}
    <div className="trail-tools">
      <Reminder slope={slope}/>
      {canChart && !showAnalysis && <button onClick={analyze}>{demo ? 'Set up Gemini' : 'Re-chart Run'}</button>}
      {canChart && !video.customChapters && !video.isMarathon &&
        <button onClick={() => setDrawer('chapters')}>Paste YouTube Chapters</button>}
      {!topic && !unavailable && !job?.error && <button onClick={() => setFallback(!fallback)}>
        {fallback ? 'Hide fallback' : 'Paste Notes / Topic Fallback'}
      </button>}
      {done > 0 && <button onClick={() => setDrawer('recap')}>1-Minute Warm-Up</button>}
    </div>
  </>
  return <div className="practice">
    <div className="practice-actions">
      <button onClick={back} className="back-link"><ArrowLeft size={17}/>My Slopes</button>
      <button className="back-link remove-link" onClick={() => requestDelete(slope.id)}><Trash2 size={16}/>Delete slope</button>
    </div>
    <div className="practice-title">
      <h1>{slope.title}</h1>
      {!video || topic ? <div className="practice-tier"><Tier tier={slope.tier}/></div> :
        <DifficultyBadge slope={slope} video={video} run={run} open={() => setDrawer('difficulty')}/>}
    </div>
    {slope.status === 'completed' && <div className="summit" role="status">
      <Trophy size={21}/><strong>Summit Reached!</strong> {done} of {total} checkpoints complete
    </div>}
    <div className="video-tools">
      <div className="strip" role="group" aria-label="Videos">
        {slope.videos.map((v, i) => <button key={v.id} className="pill" aria-pressed={video.id === v.id}
          onClick={() => { if (i !== slope.activeVideoIndex) switchVideo(slope, i) }} title={v.title}>
          {v.kind === 'topic' ? <MountainSnow size={17}/> : <Youtube size={17}/>} <span>{slope.videos.length === 1 && v.title === slope.title ? 'Video 1' : v.title}</span>
        </button>)}
        {!video && <span>Topic Mode</span>}
      </div>
      <button className="pill add" onClick={() => setDrawer('video')}><Plus size={17}/> Add Video</button>
    </div>
    {!video ? planJob?.loading ? <ChartingCard demo={isDemo(settings)}/> : fallbackCard :
      topic ? <div className="workspace topic-workspace">
        <Recommendations queries={video.queries ?? []}/>
        <div className="trail-column">{trail}</div>
      </div> : <>
      {(video.isMarathon || video.customChapters) && <div className="runs glass">
        <div className="run-heading">
          <strong><ListVideo size={18}/>{video.runs.length} runs</strong>
          {nextRun && <button className="next-run" onClick={() => chartNext(nextRun)}>Chart Next Run</button>}
          <button onClick={() => setDrawer('chapters')}>Paste YouTube Chapters</button>
        </div>
        <div className="strip" role="group" aria-label="Runs">
          {video.runs.map((r, i) => <button className="pill" key={r.id} id={'run-' + r.id} aria-pressed={r.id === run?.id}
            onClick={() => selectRun(r)}>
            {r.isAnalyzed && <Check size={15}/>}
            <span>{video.customChapters ? r.label : 'Run ' + (i + 1)}</span>
            <small>{duration(r.startSec)} – {duration(r.endSec)}</small>
            {!r.isAnalyzed && <b>{charting.jobs[r.id]?.loading ? 'Charting…' : 'Chart'}</b>}
          </button>)}
        </div>
      </div>}
      <div className="workspace">
        <YouTubePracticePlayer capturing={capturing} unavailable={setUnavailable} key={video.id} ref={player} slopeId={slope.id} video={video} gate={gate}
          run={run} measure={measure} edit={saveGate} saveNote={saveNote}/>
        <div className="trail-column">{trail}</div>
      </div>
      <a className="youtube-link" href={video.youtubeUrl} target="_blank" rel="noreferrer">Open on YouTube ↗</a>
    </>}
    {drawer && <Drawer title={drawers[drawer]} close={close}>
      {drawer === 'difficulty' && video && <DifficultyPanel slope={slope} video={video} run={run} demo={demo}
        busy={!!(loading || rating?.loading)} error={rating?.error} setup={() => setDrawer('settings')}
        rate={() => run && charting.rate(slope, video, run, settings)}
        choose={difficultyMode => change(updateVideo(slope, { ...video, difficultyMode }))}/>}
      {drawer === 'settings' && <CoachSettings settings={settings} save={async patch => {
        await saveEngine(patch)
        if (!patch.demoMode && (patch.hostedCoach || patch.geminiApiKey)) close()
      }}/>}
      {drawer === 'video' && <VideoForm videos={slope.videos} add={add}/>}
      {drawer === 'chapters' && <ChapterForm video={video} apply={updated => {
        change(updateVideo(slope, updated))
        selectRun(updated.runs[0], false)
        close()
      }}/>}
      {drawer === 'gate' && run && <GateForm run={run} cancel={close} save={next => {
        saveGate(next)
        selectGate(next)
        close()
      }}/>}
      {drawer === 'coach' && gate && <Coach settings={settings} skill={slope.title} gate={gate}
        video={video} unavailable={unavailable} getTime={() => player.current?.time() ?? gate.startSec}/>}
      {drawer === 'rechart' && run && <div className="coach-shell">
        <p>Replace this run’s checkpoints, edited times and completion progress with a new Gemini trail? Your existing trail stays in place until analysis succeeds. Lodge notes are preserved.</p>
        <button className="primary" onClick={() => {
          void charting.chart(slope, video, run, settings, true)
          close()
        }}>Replace checkpoints</button>
        <button onClick={close}>Keep current trail</button>
      </div>}
      {drawer === 'recap' && <WarmUp slope={slope} settings={settings} resume={next => {
        switchVideo(slope, next.index)
        setRunId(next.runId)
        setGateId(next.gate.id)
        if (!next.topic) setResumeAt(next.gate.startSec)
        close()
      }}/>}
    </Drawer>}
  </div>
}
