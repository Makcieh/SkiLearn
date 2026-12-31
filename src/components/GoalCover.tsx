import { useEffect, useRef, useState } from 'react'
import { Check, ImageOff, Images, Upload, X } from 'lucide-react'
import { goalArt, type GoalCover } from '../types/skilearn'
import { Illustration, labels } from './Cover'
import { TourScene } from './Onboarding'

const names = { ...labels, lift: 'Ski lift', lodge: 'Lodge', none: 'No cover' }
const nameOf = (cover: GoalCover) => typeof cover === 'string' ? names[cover] : 'My photo'

export function GoalPicture({ cover = 'flag' }: { cover?: GoalCover }) {
  if (typeof cover === 'object') return <img src={cover.photo} alt=""/>
  if (cover === 'none') return <ImageOff size={22}/>
  if (cover === 'lift' || cover === 'lodge') return <TourScene step={cover === 'lift' ? 0 : 2}/>
  return <Illustration kind={cover}/>
}

// Store only a compact center crop. The original file and metadata stay out of the library.
async function readPhoto(file: File): Promise<{ photo: string }> {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 12 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG or WebP image up to 12 MB.')
  }
  const source = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    const width = Math.min(source.width, source.height * 1.5)
    const height = width / 1.5
    canvas.width = Math.max(1, Math.round(Math.min(width, 600)))
    canvas.height = Math.max(1, Math.round(canvas.width / 1.5))
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = '#203554'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, (source.width - width)/2, (source.height - height)/2,
      width, height, 0, 0, canvas.width, canvas.height)
    const photo = canvas.toDataURL('image/jpeg', 0.86)
    if (photo.length > 500000 || !photo.startsWith('data:image/jpeg;base64,/9j/')) {
      throw new Error('Try a smaller photo.')
    }
    return { photo }
  } finally { source.close() }
}

function Gallery({ current, close, apply }: {
  current: GoalCover, close: () => void, apply: (cover: GoalCover) => Promise<boolean>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [choice, setChoice] = useState(current)
  const [photo, setPhoto] = useState(typeof current === 'object' ? current : undefined)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  async function selectFile(file: File) {
    setBusy(true)
    setError('')
    try {
      const next = await readPhoto(file)
      setPhoto(next)
      setChoice(next)
    } catch (err) {
      setError(err instanceof Error && err.name === 'Error' ? err.message : 'Couldn’t read this photo. Try another image.')
    } finally { setBusy(false) }
  }

  async function save() {
    setBusy(true)
    try {
      if (await apply(choice)) close()
      else setError('Couldn’t save your cover. Check your browser storage and try again.')
    } finally { setBusy(false) }
  }

  function option(value: GoalCover) {
    const selected = value === choice
    return <button key={nameOf(value)} type="button" aria-pressed={selected} disabled={busy}
      onClick={() => { setChoice(value); setError('') }}>
      <span className="goal-picture"><GoalPicture cover={value}/>{selected && <i><Check size={14} strokeWidth={3}/></i>}</span>
      {nameOf(value)}
    </button>
  }

  return <dialog className="glass goal-gallery" ref={ref} aria-label="Choose goal cover"
    onCancel={e => { e.preventDefault(); e.stopPropagation(); if (!busy) close() }}
    onClick={e => { if (e.target === e.currentTarget && !busy) close() }}>
    <div>
      <div className="gallery-heading"><h2>Choose goal cover</h2>
        <button type="button" disabled={busy} aria-label="Close cover picker" onClick={close}><X size={20}/></button>
      </div>
      <button type="button" className="upload-cover" disabled={busy} onClick={() => input.current?.click()}>
        <Upload size={17}/>Choose a photo
      </button>
      <input hidden className="goal-photo-input" type="file" aria-label="Goal photo" accept="image/jpeg,image/png,image/webp" ref={input}
        onChange={e => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) void selectFile(file)
        }}/>
      <p className="muted">JPG, PNG or WebP up to 12 MB. Saved on this device and included in backups.</p>
      {error && <p role="alert">{error}</p>}
      <div className="gallery-grid" role="group" aria-label="Goal artwork">
        {photo && option(photo)}
        {goalArt.map(option)}
      </div>
    </div>
    <footer>
      <button type="button" className="no-cover" aria-pressed={choice === 'none'} disabled={busy}
        onClick={() => { setChoice('none'); setError('') }}><ImageOff size={16}/>No cover</button>
      <button type="button" className="primary" disabled={busy} onClick={save}><Check size={17}/>Apply cover</button>
    </footer>
  </dialog>
}

export function CoverButton({ cover = 'flag', title, apply, disabled }: {
  cover?: GoalCover, title?: string, apply: (cover: GoalCover) => Promise<boolean>, disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  return <>
    <button type="button" className="goal-picture cover-trigger" disabled={disabled}
      title={'Change cover · ' + nameOf(cover)} aria-label={title ? 'Change cover for ' + title : 'Choose goal cover'}
      onClick={() => setOpen(true)}>
      <GoalPicture cover={cover}/><i><Images size={14}/></i>
    </button>
    {open && <Gallery current={cover} close={() => setOpen(false)} apply={apply}/>}
  </>
}
