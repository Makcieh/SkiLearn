import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Clock3, Flag, ImageIcon, MountainSnow, Plus, Trash2, X, Youtube } from 'lucide-react'
import { SkiLift, Reminder, type OpenSlope } from './SkiLift'
import type { AppSettings, Artwork, DifficultyMode, Slope } from '../types/skilearn'
import { cardTier, duration, makeSlope, practiceDate, progress, videoMode, youtubeId } from '../slopes'
import { ArtPicker, Cover, coverVideo } from './Cover'
import { Drawer } from './PracticeForms'
import { DifficultyPicker, Tier } from './Difficulty'

function SlopeCard({ slope, open }: { slope: Slope, open: () => void }) {
  const video = slope.videos[slope.activeVideoIndex]
  const tier = cardTier(slope)
  const peak = videoMode(slope, video) === 'auto' && video?.runs.length > 1
  const { done, total, percent } = progress(slope)
  const run = video?.runs.findIndex(r => !r.isAnalyzed || r.checkpoints.some(c => !c.completed))
  return <button className="glass slope-card text-left" onClick={open}>
    <div className="cover">
      <Cover slope={slope}/>
      <span className="tier-label">{tier ? <>{peak && 'Peak · '}<Tier tier={tier}/></> : 'Unrated'}</span>
      {video?.isMarathon && <span className="clip-info run"><Flag size={13}/>Run {run < 0 ? video.runs.length : run+1} of {video.runs.length}</span>}
      <span className="clip-info length">
        {video && !video.kind && <Youtube size={15}/>}
        {video && !video.kind ? video.durationSec ? duration(video.durationSec) : 'YouTube' : 'Topic mode'}
      </span>
    </div>
    <div className="card-content">
      <h2>{slope.title}</h2>
      <div className="grow"/>
      <div className="flex justify-between items-center text-sm gap-2">
        <span>{total ? `${done} of ${total} checkpoints` : 'No checkpoints yet'}</span>
        <strong className="accent">{percent}%</strong>
      </div>
      <div className="progress"><div style={{ width: percent+'%' }}/></div>
      <div className="card-footer">
        <Clock3 size={15}/><time dateTime={slope.lastPracticedAt} title={new Date(slope.lastPracticedAt).toLocaleDateString()}>{practiceDate(slope)}</time>
        <span className="arrow ml-auto"><ArrowRight size={18}/></span>
      </div>
    </div>
  </button>
}

const filters = {
  Active: ['active'], Completed: ['completed'], 'Next Season / Retired': ['hibernated', 'retired'],
}
type Filter = keyof typeof filters

export function Slopes({ slopes, open, create, change, settings, requestDelete }: {
  requestDelete: (id: string) => void
  slopes: Slope[], open: OpenSlope, settings: AppSettings, change: (slope: Slope) => void, create: (slope: Slope, notes?: string) => Promise<void>
}) {
  const [filter, setFilter] = useState<Filter>('Active')
  const [editing, setEditing] = useState<string>()
  const edit = slopes.find(s => s.id === editing)
  const [creating, setCreating] = useState(false)
  const visible = slopes.filter(s => filters[filter].includes(s.status))
  return <>
    <div className="heading flex items-center justify-between gap-3">
      <h1>My Slopes</h1>
      <button className="primary" onClick={() => setCreating(true)}><Plus size={20} strokeWidth={2.5}/>Chart New Slope</button>
    </div>
    <div className="filters flex" role="group" aria-label="Filter slopes">
      {(Object.keys(filters) as Filter[]).map(name =>
        <button key={name} aria-pressed={name === filter} onClick={() => setFilter(name)}>
          {name}{name === 'Active' && <span>{slopes.filter(s => s.status === 'active').length}</span>}
        </button>)}
    </div>
    {filter === 'Active' && <SkiLift slopes={visible} settings={settings} open={open} change={change}/>}
    {visible.length ?
      <div className="slope-grid">{visible.map(s => <div className="slope-tile" key={s.id}>
        <div className="tile-main">
          <SlopeCard slope={s} open={() => open(s)}/>
          <Reminder slope={s} compact/>
          <button className="edit-art delete-card" title="Delete slope" aria-label={'Delete slope ' + s.title}
            onClick={() => requestDelete(s.id)}><Trash2 size={17}/></button>
          <button className="edit-art" title="Change cover art" aria-label={'Change cover art for ' + s.title}
            onClick={() => setEditing(s.id)}><ImageIcon size={18}/></button>
        </div>
        {(s.status === 'hibernated' || s.status === 'retired') && <div className="archive-actions glass">
          <span>{s.status === 'retired' ? 'Retired' : 'Next Season'}</span>
          <button onClick={() => {
            change({ ...s, status: 'active', reminderRestartedAt: new Date().toISOString() })
            setFilter('Active')
          }}>{s.status === 'retired' ? 'Restore slope' : 'Wake up'}</button>
        </div>}
      </div>)}</div> :
      <div className="glass empty"><MountainSnow size={36}/>
        <h2>{filter === 'Completed' ? 'No completed slopes yet' : filter === 'Active' ? 'No active slopes' : 'No saved or retired slopes'}</h2>
        <button onClick={() => setFilter('Active')} className="accent">Back to active slopes</button>
      </div>}
    {edit && <Drawer title="Change cover art" close={() => setEditing(undefined)}>
      <p className="muted my-4">{coverVideo(edit) ? 'Choose an illustration or use the current video’s thumbnail.' : 'Choose an illustration for this slope.'} Changes save immediately.</p>
      <ArtPicker expanded title={edit.title} youtubeId={coverVideo(edit)} value={edit.artwork ?? 'auto'}
        choose={artwork => { change({ ...edit, artwork }); setEditing(undefined) }}/>
    </Drawer>}
    {creating && <NewSlope close={() => setCreating(false)} save={async (slope, notes) => {
      await create(slope, notes)
      setFilter('Active')
      setCreating(false)
    }}/>}
  </>
}

export function NewSlope({ close, save, draft }: { draft?: { title: string, url: string }, close: () => void, save: (s: Slope, notes?: string) => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [choice, setChoice] = useState<DifficultyMode>()
  const [error, setError] = useState('')
  const [skill, setSkill] = useState(draft?.title ?? '')
  const [cover, setCover] = useState<Artwork>('auto')
  const [urlText, setUrlText] = useState(draft?.url ?? '')
  const video = !!urlText.trim()
  const idForPreview = youtubeId(urlText) ?? undefined
  const artwork = !idForPreview && cover === 'thumbnail' ? 'auto' : cover
  const tier = video ? choice ?? 'auto' : choice && choice !== 'auto' ? choice : 'green'
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    node.querySelector('input')?.focus()
    return () => node.close()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const title = String(form.get('title')).trim()
    const url = String(form.get('url')).trim()
    const id = youtubeId(url)
    if (!title) return setError('Enter a skill name.')
    if (url && !id) return setError('Enter a valid YouTube link or use Topic Mode below.')
    setBusy(true)
    try {
      await save({ ...makeSlope(title, tier, id), artwork: !id && artwork === 'thumbnail' ? 'auto' : artwork }, id ? undefined : String(form.get('notes') ?? '').trim())
    } catch {
      setBusy(false)
      setError('Couldn’t save this slope. Check browser storage and try again.')
    }
  }

  return <dialog className="glass" ref={dialog} aria-labelledby="new-title"
    onCancel={e => { e.preventDefault(); if (!busy) close() }}
    onClick={e => { if (e.target === e.currentTarget && !busy) close() }}>
    <form className="grid gap-6" onSubmit={submit} onChange={() => setError('')}>
      <div className="flex items-center justify-between">
        <h2 id="new-title">Chart New Slope</h2>
        <button type="button" aria-label="Close" onClick={close} disabled={busy}><X size={22}/></button>
      </div>
      <label>Skill name<input name="title" value={skill} onChange={e => setSkill(e.target.value)} required maxLength={100} placeholder="e.g. Watercolor painting"/></label>
      <label>YouTube URL <span className="muted font-normal">(optional)</span>
        <input type="text" inputMode="url" name="url" defaultValue={draft?.url} onChange={e => setUrlText(e.target.value)} placeholder="https://youtu.be/…"/>
        <span className="muted text-sm font-normal mt-2 block">{urlText.trim() ? 'Auto rates the video when your AI coach is connected.' : 'Leave blank to start in Topic Mode.'}</span>
      </label>
      <DifficultyPicker value={tier} choose={setChoice} video={video}/>
      <ArtPicker title={skill} youtubeId={idForPreview} value={artwork} choose={setCover}/>
      {!urlText.trim() && <details className="topic-notes">
        <summary>Start from notes or a transcript</summary>
        <textarea name="notes" rows={4} maxLength={30000} aria-label="Notes or transcript" placeholder="Paste the steps you’d like to practice…"/>
      </details>}
      {error && <p role="alert">{error}</p>}
      {error.includes('valid YouTube') && <button type="button" className="accent" onClick={e => {
        const form = e.currentTarget.form!
        const input = form.elements.namedItem('url') as HTMLInputElement
        input.value = ''
        setUrlText('')
        setError('')
        form.requestSubmit()
      }}>Use Topic Mode</button>}
      <button className="primary" disabled={busy}><Plus size={19}/>{busy ? 'Saving…' : 'Chart New Slope'}</button>
    </form>
  </dialog>
}
