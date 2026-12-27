import { useEffect, useRef, useState } from 'react'
import { ArrowRight, CalendarPlus, Snowflake, TramFront, X } from 'lucide-react'
import type { AppSettings, PracticeTarget, Slope } from '../types/skilearn'
import { aiError, generateWarmupRecap } from '../services/aiService'
import { downloadReminder } from '../services/calendar'
import { duration } from '../slopes'

const day = 86400000
type Recap = Awaited<ReturnType<typeof generateWarmupRecap>>
export type OpenSlope = (slope: Slope, target?: PracticeTarget) => void

export function Reminder({ slope, compact }: { slope: Slope, compact?: boolean }) {
  if (!['active','hibernated'].includes(slope.status)) return null
  const label = 'Remind me in 3 weeks (.ics)'
  return <button className={compact ? 'calendar-icon' : 'reminder'} title={label}
    aria-label={compact ? label + ' · ' + slope.title : label} onClick={() => downloadReminder(slope)}>
    <CalendarPlus size={17}/>{!compact && label}
  </button>
}

function LiftArt() {
  return <svg className="lift-art" aria-hidden="true" viewBox="0 0 142 110" preserveAspectRatio="xMidYMid slice">
    <path fill="#47668f" d="M0 0h142v110H0z"/>
    <circle cx="102" cy="31" r="19" fill="#ffdb98"/>
    <path fill="#95b6d9" d="m0 48 27-19 44 43 30-22 41 28v32H0Z"/>
    <path fill="#e3eeff" d="m0 48 27-19 31 30-27-17-2 8-7-11z"/>
    <path fill="#30517b" d="M0 57q55 54 142 0v53H0z"/>
    <path fill="#d6e6ff" d="M0 77q44 23 142 3v30H0Z"/>
    <path stroke="#142646" strokeWidth="3" fill="none" d="M-3 3q65 31 154 21M57 21v10l-8 10v5"/>
    <rect x="30" y="43" width="45" height="35" rx="10" fill="#faad5b"/>
    <path fill="#263858" d="M36 50h13v15H34zm18 0h15l2 15H54z"/>
    <path fill="#192e50" d="m13 62 9 22-5-2 12 19H-3L9 82 5 84zm112-13 12 31-6-3 14 24h-41l15-24-6 3z"/>
  </svg>
}

function LiftRecap({ slope, settings, close, open }: {
  slope: Slope, settings: AppSettings, close: () => void, open: OpenSlope
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const started = useRef(false)
  const [recap, setRecap] = useState<Recap>()
  const [error, setError] = useState('')

  function load(local: boolean) {
    setError('')
    generateWarmupRecap(local ? { ...settings, demoMode: true } : settings, slope)
      .then(setRecap).catch(err => setError(aiError(err)))
  }
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    if (!started.current) {
      started.current = true
      load(false)
    }
    return () => dialog.close()
  }, [])

  const next = recap?.next
  const uncharted = slope.videos.find(video => !video.runs.length || video.runs.some(r => !r.checkpoints.length))
  const run = uncharted?.runs.find(r => !r.checkpoints.length)
  const second = next ? (next.topic ? undefined : next.gate.startSec) : run?.startSec
  function jump() {
    const video = next ? slope.videos[next.index] : uncharted
    open({ ...slope, lastPracticedAt: new Date().toISOString() }, video && {
      videoId: video.id, second, runId: next?.runId ?? run?.id, gateId: next?.gate.id,
    })
  }
  return <dialog ref={ref} aria-labelledby="recap-heading" className="glass lift-modal" onCancel={close}>
    <div className="note-heading"><h2 id="recap-heading">1-Minute Warm-Up Recap</h2>
      <button className="icon-btn" aria-label="Close" onClick={close}><X size={19}/></button>
    </div>
    <strong className="accent">{slope.title}</strong>
    {error ? <>
      <p role="alert">{error}</p><button className="secondary" onClick={() => load(true)}>Try a local recap</button>
    </> : recap ? <>
      <p>{recap.summary}</p>
      <div className="next-gate"><small>Up next</small>{next?.gate.title ?? run?.label ?? 'Continue your slope'}</div>
      <button className="primary" onClick={jump}>
        {second !== undefined ? 'Jump Straight to ' + duration(second) : 'Resume practice'}<ArrowRight size={18}/>
      </button>
    </> : <p role="status">Preparing your warm-up…</p>}
  </dialog>
}

export function SkiLift({ slopes, settings, open, change }: {
  slopes: Slope[], settings: AppSettings, open: OpenSlope, change: (slope: Slope) => void
}) {
  const [now, setNow] = useState(Date.now)
  const [selected, setSelected] = useState<string>()
  useEffect(() => {
    const refresh = () => setNow(Date.now())
    const timer = window.setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  const due = slopes.filter(s => s.status === 'active' &&
    now - Math.max(Date.parse(s.lastPracticedAt), Date.parse(s.reminderRestartedAt ?? s.lastPracticedAt)) >= settings.inactivityDays * day)
  const current = due.find(s => s.id === selected)
  if (!due.length) return null
  return <div className="lift-list">
    {due.map(slope => <section className="glass lift" key={slope.id} aria-label={'Ski Lift · ' + slope.title}>
      <LiftArt/>
      <div className="lift-copy">
        <h2>Hop Back on the Lift?</h2>
        <p>{slope.title} · Your place is saved.</p>
      </div>
      <div className="lift-actions">
        <button className="primary" onClick={() => setSelected(slope.id)}><TramFront size={16}/>Warm-Up &amp; Resume</button>
        <button onClick={() => change({ ...slope, status: 'hibernated' })}><Snowflake size={15}/>Save for Next Season</button>
        <button onClick={() => change({ ...slope, status: 'retired' })}>Retire Slope</button>
      </div>
    </section>)}
    {current && <LiftRecap slope={current} settings={settings} close={() => setSelected(undefined)} open={open}/>}
  </div>
}

export function LiftSettings({ slopes, test }: { slopes: Slope[], test: (s: Slope) => void }) {
  const demo = ['crane','cube','blender'].map(id => slopes.find(s => s.id === id && s.status === 'active'))
    .find(s => s?.videos.some(v => v.runs.some(r => !r.isAnalyzed || r.checkpoints.some(g => !g.completed))))
  return <section className="glass panel lift-settings">
    <h2>Practice reminders</h2>
    <p className="muted">After three weeks away, a Ski Lift card offers a warm-up on My Slopes. Use the calendar icon on a slope to download a reminder.</p>
    <p className="muted">{demo ? 'For a preview, set the last practice date of “' + demo.title + '” to 22 days ago.' :
      'Wake an unfinished demo slope to preview the reminder.'}</p>
    <button className="secondary" disabled={!demo} onClick={() => demo && test({
      ...demo, lastPracticedAt: new Date(Date.now() - 22 * day).toISOString(), reminderRestartedAt: undefined,
    })}>Test 3-Week Ski Lift Nudge</button>
  </section>
}
