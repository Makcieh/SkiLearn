import { useEffect, useRef, useState } from 'react'
import { Archive, ArrowDownToLine, ChevronDown, FileUp, HardDrive, RotateCcw, ShieldCheck, X } from 'lucide-react'
import { storageService } from '../services/storageService'
import { demoLibrary } from '../services/demo'
import { downloadBackup, parseBackup, restore, type Backup } from '../services/backup'
import type { Library } from '../types/skilearn'

function countRuns({slopes}: Pick<Library, 'slopes'>) {
  return slopes.reduce((count, s) => count + s.videos.reduce((n, v) =>
    n + v.runs.filter(r => r.isAnalyzed && !!r.source).length, 0), 0)
}

type Props = {
  library: Library
  pending: boolean
  backedUp: (date: string) => void
  restored: (data: Library) => void
}

export function BackupPanel({ library, pending, backedUp, restored }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [preview, setPreview] = useState<Backup | 'reset'>()
  const [replace, setReplace] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!preview) return
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [preview])

  const last = library.settings.lastBackupAt
  const days = last ? Math.max(0, Math.floor((now - Date.parse(last)) / 86400000)) : null
  const badge = days === null ? 'Never backed up' : 'Last backed up: ' +
    (days === 0 ? 'today' : days === 1 ? '1 day ago' : days + ' days ago')
  const isReset = preview === 'reset'
  const cached = preview && preview !== 'reset' ? countRuns(preview) : 0

  function clear() {
    setError('')
    setStatus('')
    setReplace(false)
  }
  async function download() {
    clear()
    setBusy(true)
    let started = false
    try {
      const date = downloadBackup(await storageService.load())
      started = true
      await storageService.markBackup(date)
      backedUp(date)
      setStatus('Backup downloaded. Keep the file somewhere private.')
    } catch {
      setError(started ? 'The download started, but the date could not be saved.' : 'Couldn’t export your library. Please try again.')
    } finally { setBusy(false) }
  }
  async function inspect(file: File) {
    clear()
    setBusy(true)
    try {
      setPreview(parseBackup(await file.text()))
    } catch {
      setError('Choose a valid SkiLearn version 1 backup. Nothing has changed.')
    } finally { setBusy(false) }
  }
  async function apply() {
    if (!preview || busy || pending) return
    setBusy(true)
    setError('')
    try {
      const data = await storageService.updateLibrary(current =>
        preview === 'reset' ? demoLibrary() : restore(current, preview, replace ? 'replace' : 'merge'))
      setNow(Date.now())
      restored(data)
      setStatus(isReset ? 'Demo data restored.' : replace ? 'Backup restored.' : 'Libraries merged.')
      setPreview(undefined)
    } catch {
      setError('Couldn’t save this library. Nothing has changed. Check your device storage.')
    } finally { setBusy(false) }
  }

  return <section className="glass panel backup">
    <h2><HardDrive size={23}/>Local storage</h2>
    <dl>
      {[[library.slopes.length,'Slopes'], [countRuns(library),'Cached AI runs'], [library.notes.length,'Lodge notes'], [library.goals.length,'Goals']].map(([n,label]) =>
        <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}
    </dl>
    <span className={'backup-age' + (days === null || days >= 14 ? ' due' : '')}>
      <Archive size={15}/>{badge}
    </span>
    <p className="muted">Your library lives in this browser. Save a copy before switching devices or clearing site data.</p>
    <div className="backup-buttons">
      <button className="primary" disabled={busy || pending} onClick={download}><ArrowDownToLine size={18}/>Export Backup</button>
      <button className="secondary" disabled={busy || pending} onClick={() => input.current?.click()}><FileUp size={17}/>Restore Backup</button>
      <input hidden ref={input} type="file" accept=".json,application/json" aria-label="Select JSON backup"
        onChange={event => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void inspect(file)
        }}/>
    </div>
    <p className="key-info muted"><ShieldCheck size={17}/>API key excluded for safety — re-enter it on your new device.</p>
    {pending && <p role="status">Finishing your checkpoint trail before backup or restore…</p>}
    {status && <p role="status" className="accent">{status}</p>}
    {error && !preview && <p role="alert">{error}</p>}
    <details className="danger-zone">
      <summary>Danger Zone <ChevronDown size={16}/></summary>
      <button className="secondary" disabled={busy || pending} onClick={() => { clear(); setPreview('reset') }}>
        <RotateCcw size={16}/>Reset to Demo Data</button>
    </details>
    {preview && <dialog ref={dialog} className="glass backup-dialog" aria-labelledby="restore-heading"
      onCancel={e => {e.preventDefault(); if (!busy) setPreview(undefined)}}>
      <div className="note-heading">
        <h2 id="restore-heading">{isReset ? 'Reset to Demo Data?' : 'Restore Backup'}</h2>
        <button className="icon-btn" aria-label="Close" disabled={busy} onClick={() => setPreview(undefined)}><X size={19}/></button>
      </div>
      {isReset ? <p>This permanently replaces all goals, slopes, progress, notes and settings on this device with the original examples. Your local API key will be removed. Export a backup first if you want to keep your work.</p> : <>
        <p>Found {preview.slopes.length} slope{preview.slopes.length === 1 ? '' : 's'}, {preview.notes.length} Lodge note{preview.notes.length === 1 ? '' : 's'} and {cached} cached AI run{cached === 1 ? '' : 's'}.</p>
        <p>{preview.goals.length} personal goal{preview.goals.length === 1 ? '' : 's'} with {preview.goals.reduce((sum, g) => sum + g.steps.length, 0)} checklist steps.</p>
        <small className="muted">Saved {new Date(preview.exportedAt).toLocaleString()}</small>
        <fieldset disabled={busy}>
          <legend className="sr-only">Restore method</legend>
          <label><input type="radio" name="restore" checked={!replace} onChange={() => setReplace(false)}/>
            <span><strong>Merge</strong>Add missing items and keep the newest changes. Keep this device’s settings.</span>
          </label>
          <label><input type="radio" name="restore" checked={replace} onChange={() => setReplace(true)}/>
            <span><strong>Replace All</strong>Overwrite this library and its preferences. Items missing from the file will be removed. Keep this device’s API key.</span>
          </label>
        </fieldset>
      </>}
      {error && <p role="alert">{error}</p>}
      <div className="backup-buttons">
        <button className="secondary" disabled={busy} onClick={() => setPreview(undefined)}>Cancel</button>
        <button className={'primary' + (isReset || replace ? ' destructive' : '')}
          disabled={busy || pending} onClick={apply}>{busy ? 'Saving…' : isReset ? 'Reset library' : replace ? 'Replace All' : 'Merge'}</button>
      </div>
    </dialog>}
  </section>
}
