import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { duration, localId, makeVideo, youtubeId } from '../slopes'
import { parseChapters, parseTime, transferGates, validRange } from '../practice'
import type { Checkpoint, RunChunk, VideoSource } from '../types/skilearn'

export function Drawer({ title, close, children }: { title: string, close: () => void, children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog ref={ref} className="glass practice-drawer" aria-labelledby="drawer-title" onCancel={close}
    onClick={e => { if (e.currentTarget === e.target) close() }}>
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 id="drawer-title">{title}</h2>
        <button aria-label="Close" onClick={close}><X size={21}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function VideoForm({ videos, add }: { videos: VideoSource[], add: (video: VideoSource) => void }) {
  const [error, setError] = useState('')
  return <form onSubmit={event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const id = youtubeId(String(data.get('url')))
    if (!id) return setError('Enter a valid YouTube video link.')
    if (videos.some(v => v.youtubeId === id)) return setError('This video is already on this slope.')
    add({ ...makeVideo(String(data.get('title')).trim() || 'Video ' + (videos.length + 1), id), difficultyMode: 'auto' })
  }}>
    <label>Video title (optional)<input name="title" maxLength={100} placeholder="e.g. Advanced techniques"/></label>
    <label>YouTube URL<input name="url" inputMode="url" required placeholder="https://youtu.be/…"/></label>
    {error && <p role="alert">{error}</p>}
    <button className="primary">Add Video</button>
  </form>
}

export function ChapterForm({ video, apply }: { video: VideoSource, apply: (video: VideoSource) => void }) {
  const [error, setError] = useState('')
  return <form onSubmit={event => {
    event.preventDefault()
    try {
      const text = String(new FormData(event.currentTarget).get('chapters'))
      const runs = parseChapters(text, video.durationSec)
      apply({ ...video, runs: transferGates(video.runs, runs), customChapters: true })
    } catch (err) { setError((err as Error).message) }
  }}>
    <label>Chapter timestamps
      <textarea name="chapters" rows={7} required placeholder={'00:00 Intro\n14:22 Modeling\n1:05:10 Materials'}/>
    </label>
    <p className="muted text-sm">Each chapter becomes a run. Checkpoints that cross a boundary split into parts and keep their progress.</p>
    {error && <p role="alert">{error}</p>}
    <button className="primary">Apply chapters</button>
  </form>
}

export function GateForm({ run, gate, save, cancel }: {
  run: RunChunk, gate?: Checkpoint, save: (gate: Checkpoint) => void, cancel: () => void
}) {
  const [error, setError] = useState('')
  const previous = run.checkpoints.at(-1)
  const start = gate?.startSec ?? (previous && previous.endSec < run.endSec ? previous.endSec : run.startSec)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const startSec = parseTime(String(data.get('start')))
    const endSec = parseTime(String(data.get('end')))
    if (!validRange(startSec, endSec, run)) {
      return setError('Use increasing times between ' + duration(run.startSec) + ' and ' + duration(run.endSec) + '.')
    }
    const title = gate?.title ?? String(data.get('title')).trim()
    const instructions = gate?.instructions ?? String(data.get('instructions')).trim()
    if (!title || !instructions) return setError('Add a title and instructions.')
    save({ ...(gate ?? { id: localId(), title, instructions, completed: false }), startSec, endSec })
  }
  return <form className="gate-form" onSubmit={submit}>
    {!gate && <>
      <label>Checkpoint title<input name="title" required maxLength={120}/></label>
      <label>Instructions<textarea name="instructions" required rows={3}/></label>
    </>}
    <div className="grid grid-cols-2 gap-3">
      <label>Start<input name="start" required defaultValue={duration(start)}/></label>
      <label>End<input name="end" required defaultValue={duration(gate?.endSec ?? run.endSec)}/></label>
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="flex items-center gap-4 justify-end">
      <button type="button" onClick={cancel}>Cancel</button>
      <button className="primary">{gate ? 'Save times' : 'Save checkpoint'}</button>
    </div>
  </form>
}
