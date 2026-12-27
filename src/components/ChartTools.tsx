import { useState } from 'react'
import { MountainSnow, Search, Sparkles } from 'lucide-react'
import type { AppSettings, Slope } from '../types/skilearn'
import type { Charting } from '../useCharting'
import { isDemo, generateWarmupRecap, aiError } from '../services/aiService'
import { duration } from '../slopes'

export function ChartingCard({ demo }: { demo: boolean }) {
  return <section className="glass charting" role="status">
    <MountainSnow size={48}/><h2>Charting your slope…</h2>
    <p className="muted">{demo ? 'Preparing a sample trail in Demo Mode.' : 'Gemini is mapping your checkpoints.'}</p>
    <div className="chart-load"/>
  </section>
}

export function Fallback({ slope, settings, charting, existing, openTopic }: {
  slope: Slope, settings: AppSettings, charting: Charting, existing: boolean, openTopic: () => void
}) {
  const [notes, setNotes] = useState('')
  const [paste, setPaste] = useState(false)
  const failed = charting.jobs[slope.id]?.error
  const topic = (demo: boolean) => charting.topic(slope, { ...settings, demoMode: demo }, notes)
  return <section className="glass fallback">
    <h2>Practice from a topic</h2>
    {existing ? <button className="secondary" onClick={openTopic}>Open saved topic plan</button> : <>
      <p className="muted">{isDemo(settings) ? 'Create a separate, untimed demo plan from your topic or notes.' : 'Gemini can build a separate, untimed plan from your topic, notes or transcript.'}</p>
      {failed && <p role="alert">{failed}</p>}
      {paste && <label>Notes or transcript<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={5}
        maxLength={30000} placeholder="Paste a step or a transcript here…"/></label>}
      {!paste && <button className="secondary" onClick={() => setPaste(true)}>Paste Notes</button>}
      <button className="primary" onClick={() => topic(isDemo(settings))}><Sparkles size={16}/>{notes.trim() ? 'Chart from notes' : 'Use Topic Mode'}</button>
      {!isDemo(settings) && <button className="secondary" onClick={() => topic(true)}>Use local demo</button>}
    </>}
  </section>
}

export function Recommendations({ queries }: { queries: string[] }) {
  return <section className="glass recommendations">
    <h2>Find a tutorial</h2>
    <p className="muted">Try these searches on YouTube. Add a video when you find one you like.</p>
    {queries.map(q => <a key={q} target="_blank" rel="noreferrer" href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(q)}>
      <Search size={16}/>{q}
    </a>)}
  </section>
}

type Recap = Awaited<ReturnType<typeof generateWarmupRecap>>
export function WarmUp({ settings, slope, resume }: { settings: AppSettings, slope: Slope,
  resume: (next: NonNullable<Recap['next']>) => void }) {
  const [recap, setRecap] = useState<Recap>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function generate(local: boolean) {
    setBusy(true)
    try {
      setRecap(await generateWarmupRecap(local ? { ...settings, demoMode: true } : settings, slope))
      setError('')
    } catch (err) { setError(aiError(err)) }
    finally { setBusy(false) }
  }
  const next = recap?.next
  return <div className="coach-shell">
    {error && <p role="alert">{error}</p>}
    {!recap && <button className="primary" disabled={busy} onClick={() => generate(!!error)}>
      {busy ? 'Preparing recap…' : error ? 'Try a local recap' : 'Generate warm-up'}
    </button>}
    {recap && <p>{recap.summary}</p>}
    {next && <>
      <strong>Up next · {next.gate.title}</strong>
      <button className="primary" onClick={() => resume(next)}>{next.topic ? 'Resume checkpoint' : 'Jump to ' + duration(next.gate.startSec)}</button>
    </>}
    {recap && !next && <p className="muted">All charted checkpoints are complete.</p>}
  </div>
}
