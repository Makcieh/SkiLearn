import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Clock3, Lightbulb, Pencil, Play, Plus, Search, Trash2, X } from 'lucide-react'
import type { Library, LodgeNote, Slope } from '../types/skilearn'
import { duration, localId, youtubeId } from '../slopes'
import { NewSlope } from './Slopes'

type NoteActions = {
  save: (note: LodgeNote) => Promise<void>
  remove: (id: string) => Promise<void>
}

export function sparkDraft(content: string) {
  const matches = content.match(/(?:https?:\/\/)?(?:(?:m|music|www)\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)\/[^\s<>"']+/gi) ?? []
  for (const match of matches) {
    const url = match.replace(/[.,!?;:)\]}]+$/, '')
    if (youtubeId(url)) {
      const title = content.replace(match, '').replace(/^[\s:–—-]+|[\s:–—-]+$/g, '')
      return { title: (title || 'YouTube tutorial').slice(0, 100), url }
    }
  }
  return { title: content.slice(0, 100), url: '' }
}

export function NoteDialog({ slopes, note, deleting, save, remove, close, defaultSlope }: NoteActions & {
  slopes: Slope[], note?: LodgeNote, deleting?: boolean, close: () => void, defaultSlope?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [content, setContent] = useState(note?.content ?? '')
  const title = deleting ? 'Delete note?' : note ? 'Edit note' : 'Quick Spark'
  useEffect(() => {
    const el = dialog.current!
    el.showModal()
    el.querySelector('textarea')?.focus({ preventScroll: true })
    return () => el.close()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !content.trim()) return
    const data = new FormData(event.currentTarget)
    setBusy(true)
    try {
      if (deleting && note) await remove(note.id)
      else await save({
        ...(note ?? { id: localId(), type: 'spark', createdAt: new Date().toISOString() }),
        content: content.trim(),
        slopeId: note?.type === 'timestamp' ? note.slopeId : String(data.get('slope') || '') || undefined,
      })
      close()
    } catch {
      setBusy(false)
      setError('The change couldn’t be saved. Check your browser storage and try again.')
    }
  }

  return <dialog ref={dialog} className="glass note-dialog" aria-labelledby="note-title"
    onCancel={event => { event.preventDefault(); if (!busy) close() }}
    onClick={event => { if (!busy && event.target === dialog.current) close() }}>
    <form onSubmit={submit}>
      <div className="note-heading">
        <h2 id="note-title">{deleting ? <Trash2/> : <Lightbulb/>}{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" disabled={busy} onClick={close}><X size={21}/></button>
      </div>
      {deleting ? <>
        <p className="muted">This removes the note from your Lodge permanently.</p>
        <blockquote>{content}</blockquote>
      </> : <>
        <textarea aria-label="Note content" required maxLength={4000} rows={5}
          placeholder="An idea, a reflection, or a YouTube link…" value={content} onChange={e => setContent(e.target.value)}/>
        {note?.type === 'timestamp' ? <p className="muted">Linked to {duration(note.timestampSec!)} · {slopes.find(s => s.id === note.slopeId)?.title ?? note.archivedVideo?.title}</p> :
          <label>Link to a slope
            <select name="slope" defaultValue={note?.slopeId ?? defaultSlope ?? ''}>
              <option value="">Idea Inbox</option>
              {slopes.map(slope => <option key={slope.id} value={slope.id}>{slope.title}</option>)}
            </select>
          </label>}
      </>}
      {error && <p role="alert">{error}</p>}
      <div className="note-buttons">
        {note && <button type="button" className="secondary" disabled={busy} onClick={close}>Cancel</button>}
        <button className={deleting ? 'primary delete-note' : 'primary'} disabled={!content.trim() || busy}>
          {deleting ? 'Delete note' : note ? 'Save changes' : 'Save to Lodge'}
        </button>
      </div>
    </form>
  </dialog>
}

export function SparkButton({ capture }: { capture: () => void }) {
  return <button className="spark-button" onClick={capture} aria-label="Quick Spark" title="Quick Spark">
    <Plus size={28} strokeWidth={2.3}/>
  </button>
}

const filters = ['All', 'Sudden Sparks', 'Video Timestamps'] as const
const dateFormat = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

export function Lodge({ library, save, remove, jump, create }: NoteActions & {
  library: Library, jump: (slope: Slope, videoId: string, second: number) => void,
  create: (slope: Slope, notes?: string) => Promise<void>
}) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<typeof filters[number]>('All')
  const [scope, setScope] = useState('')
  const [action, setAction] = useState<{ note: LodgeNote, type: 'edit' | 'delete' | 'promote' }>()
  const close = () => setAction(undefined)
  const slopes = new Map(library.slopes.map(s => [s.id, s]))
  const results = library.notes.filter(note => {
    if (filter === 'Sudden Sparks' && note.type !== 'spark') return false
    if (filter === 'Video Timestamps' && note.type !== 'timestamp') return false
    if (scope && scope !== (note.slopeId ?? 'inbox')) return false
    const slope = note.slopeId ? slopes.get(note.slopeId) : undefined
    const video = slope?.videos.find(v => v.id === note.videoId)
    return [note.content, slope?.title, video?.title, note.archivedVideo?.title].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  })

  return <div className="lodge">
    <h1>Ski Lodge</h1>
    <div className="glass lodge-tools">
      <label className="note-search">
        <Search size={19}/><input type="search" aria-label="Search notes" placeholder="Search notes and sparks" value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <select aria-label="Filter by slope" value={scope} onChange={e => setScope(e.target.value)}>
        <option value="">All slopes</option><option value="inbox">Idea Inbox</option>
        {library.slopes.map(slope => <option key={slope.id} value={slope.id}>{slope.title}</option>)}
      </select>
      <div role="group" aria-label="Note type" className="choice-bar">
        {filters.map(f => <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
      </div>
    </div>
    <div className="notes-grid">
      {results.map(note => {
        const slope = note.slopeId ? slopes.get(note.slopeId) : undefined
        const video = slope?.videos.find(v => v.id === note.videoId)
        const timestamp = note.type === 'timestamp'
        return <article className="glass lodge-note" key={note.id}>
          <div className="note-heading">
            <span className={timestamp ? 'stamp-type' : 'spark-type'}>
              {timestamp ? <Clock3 size={17}/> : <Lightbulb size={17}/>}{timestamp ? 'Video timestamp' : 'Spark'}
            </span>
            <time dateTime={note.createdAt}>{dateFormat.format(new Date(note.createdAt))}</time>
          </div>
          <p>{note.content}</p>
          {timestamp && video && slope && note.timestampSec !== undefined ?
            <button className="stamp-link" onClick={() => jump(slope, video.id, note.timestampSec!)}>
              <Play size={14} fill="currentColor"/>{duration(note.timestampSec)} · {slope.title}
              {video.title !== slope.title ? ' · ' + video.title : ''}
            </button> : note.archivedVideo && note.timestampSec !== undefined ?
            <a className="stamp-link" href={`https://www.youtube.com/watch?v=${note.archivedVideo.youtubeId}&t=${note.timestampSec}s`} target="_blank" rel="noreferrer">
              <Play size={14}/>{duration(note.timestampSec)} · {note.archivedVideo.title} · YouTube ↗
            </a> : <small>{slope?.title ?? 'Idea Inbox'}</small>}
          <div className="note-actions">
            {!timestamp && <button className="promote" onClick={() => setAction({ note, type: 'promote' })}>
              Turn into Slope <ArrowRight size={16}/>
            </button>}
            <button className="icon-btn ml-auto" aria-label="Edit note" onClick={() => setAction({ note, type: 'edit' })}><Pencil size={16}/></button>
            <button className="icon-btn" aria-label="Delete note" onClick={() => setAction({ note, type: 'delete' })}><Trash2 size={16}/></button>
          </div>
        </article>
      })}
    </div>
    {!results.length && <section className="glass empty">
      <Lightbulb/><h2>{library.notes.length ? 'No matching notes' : 'Your Lodge is quiet'}</h2>
      {library.notes.length ? <button className="accent" onClick={() => {
        setQuery(''); setScope(''); setFilter('All')
      }}>Clear filters</button> : <p>Tap + to save a Spark.</p>}
    </section>}
    {action && (action.type === 'promote' ?
      <NewSlope draft={sparkDraft(action.note.content)} close={close} save={create}/> :
      <NoteDialog slopes={library.slopes} note={action.note} deleting={action.type === 'delete'} close={close} save={save} remove={remove}/>)}
  </div>
}
