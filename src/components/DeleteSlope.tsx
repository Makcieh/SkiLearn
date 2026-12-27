import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { Slope } from '../types/skilearn'

export function DeleteSlope({ slope, close, remove }: {
  slope: Slope, close: () => void, remove: () => Promise<void>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  async function confirm() {
    setBusy(true)
    setError(false)
    try { await remove() }
    catch { setError(true); setBusy(false) }
  }
  return <dialog ref={ref} className="glass backup-dialog delete-slope" aria-labelledby="delete-heading"
    aria-describedby="delete-detail" onCancel={e => { e.preventDefault(); if (!busy) close() }}
    onClick={e => { if (!busy && e.target === ref.current) close() }}>
    <h2 id="delete-heading">Delete slope?</h2>
    <p id="delete-detail">This permanently removes <strong>{slope.title}</strong> and all its videos, checkpoints and progress from this device.</p>
    <p className="muted">Your Lodge notes stay in the Idea Inbox. Saved timestamps will open on YouTube.</p>
    {error && <p role="alert">Couldn’t delete the slope. Your data is unchanged. Please try again.</p>}
    <div className="backup-buttons">
      <button className="secondary" disabled={busy} onClick={close}>Cancel</button>
      <button className="primary destructive" disabled={busy} onClick={confirm}>
        <Trash2 size={17}/>{busy ? 'Deleting…' : 'Delete slope'}
      </button>
    </div>
  </dialog>
}
