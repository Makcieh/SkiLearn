import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { NotebookPen, Pause, Play, Repeat2, RotateCw } from 'lucide-react'
import type { Checkpoint, LodgeNote, RunChunk, VideoSource } from '../types/skilearn'
import { loadYouTube, type Player } from '../services/youtube'
import { duration, localId } from '../slopes'
import { validRange } from '../practice'

export type PlayerHandle = { time: () => number, seek: (time: number) => void }

interface Props {
  ref: Ref<PlayerHandle>
  capturing: boolean
  slopeId: string
  video: VideoSource
  run?: RunChunk
  gate?: Checkpoint
  unavailable: (failed: boolean) => void
  measure: (seconds: number) => void
  edit: (gate: Checkpoint) => void
  saveNote: (note: LodgeNote) => Promise<void>
}

export function YouTubePracticePlayer({ ref, capturing, slopeId, video, run, gate, measure, edit, saveNote, unavailable }: Props) {
  const mount = useRef<HTMLDivElement>(null)
  const player = useRef<Player | null>(null)
  // Apply deep links after the iframe is ready so initial player setup cannot reset the time.
  const start = useRef(0)
  const [time, setTime] = useState(start.current)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [loop, setLoop] = useState(false)
  const [noteAt, setNoteAt] = useState<number>()
  const [noteStatus, setNoteStatus] = useState('')
  const [saving, setSaving] = useState(false)
  const latest = useRef({ gate, loop, measure })
  useLayoutEffect(() => { latest.current = { gate, loop, measure } })
  useEffect(() => { if (!gate) setLoop(false) }, [gate])

  function seek(seconds: number) {
    start.current = seconds
    setTime(seconds)
    player.current?.seekTo(seconds, true)
  }
  const readTime = () => Math.floor(player.current?.getCurrentTime() ?? start.current)
  useImperativeHandle(ref, () => ({ seek, time: readTime }), [])
  useEffect(() => { unavailable(!!error) }, [error, unavailable])

  useEffect(() => {
    if (error) return
    let disposed = false
    let instance: Player | undefined
    let measured = 0
    let timer: number | undefined
    let watchdog: number | undefined
    const container = mount.current!
    const fail = (message: string) => {
      if (disposed) return
      setError(message)
      setPlaying(false)
      setReady(false)
    }

    function sync(ended = false) {
      if (disposed || !instance || !player.current) return
      const length = Math.floor(instance.getDuration())
      if (Number.isFinite(length) && length > 0 && measured !== length) {
        measured = length
        latest.current.measure(length)
      }
      const now = instance.getCurrentTime() || 0
      const { gate, loop } = latest.current
      if (loop && gate && (ended || (instance.getPlayerState() === 1 &&
        now >= gate.endSec))) {
        instance.seekTo(gate.startSec, true)
        if (ended) instance.playVideo()
        setTime(gate.startSec)
      } else setTime(Math.floor(now))
    }

    if (!navigator.onLine) {
      fail('You’re offline. Your checkpoints are here. Reconnect to play the video.')
      return
    }
    loadYouTube().then(api => {
      if (disposed) return
      const host = document.createElement('div')
      container.replaceChildren(host)
      watchdog = window.setTimeout(() => fail('The video took too long to load.'), 18000)
      instance = new api.Player(host, {
        videoId: video.youtubeId,
        playerVars: { origin: location.origin, playsinline: 1, rel: 0, start: 0 },
        events: {
          onReady() {
            if (disposed || !instance) return
            window.clearTimeout(watchdog)
            player.current = instance
            setReady(true)
            sync()
            if (start.current) seek(start.current)
            timer = window.setInterval(() => {
              if (instance?.getPlayerState() === 1 || !measured) sync()
            }, 200)
          },
          onStateChange({ data }) {
            if (disposed) return
            setPlaying(data === 1)
            sync(data === 0)
          },
          onPlaybackRateChange({ data }) { if (!disposed) setSpeed(data) },
          onError({ data }) {
            fail([101, 150].includes(data) ? 'The creator has disabled embedded playback.' :
              data === 100 ? 'This video is private or unavailable.' : 'YouTube couldn’t play this video here (error ' + data + ').')
          },
        },
      })
    }).catch(() => fail('Unable to connect to YouTube. Check your connection and try again.'))

    return () => {
      disposed = true
      window.clearInterval(timer)
      window.clearTimeout(watchdog)
      player.current = null
      instance?.destroy()
    }
  }, [video.youtubeId, retry, error])

  useEffect(() => {
    const api = player.current
    if (!capturing || !api || api.getPlayerState() !== 1) return
    api.pauseVideo()
    return () => {
      if (player.current === api) api.playVideo()
    }
  }, [capturing])

  function changeSpeed() {
    const api = player.current
    if (!api) return
    const available = api.getAvailablePlaybackRates()
    const rates = [.5, .75, 1, 1.25, 1.5].filter(rate => available.includes(rate))
    if (rates.length < 2) return setNoteStatus('Only normal speed is available for this video.')
    api.setPlaybackRate(rates[(rates.indexOf(api.getPlaybackRate()) + 1) % rates.length])
  }

  function toggleLoop() {
    if (!gate) return
    if (!loop && (time < gate.startSec || time >= gate.endSec)) seek(gate.startSec)
    setLoop(!loop)
  }

  function togglePlay() {
    if (playing) player.current?.pauseVideo()
    else player.current?.playVideo()
  }
  function captureNote() {
    setNoteAt(readTime())
    setNoteStatus('')
  }

  function moveLoop(delta: number) {
    if (!gate || !run) return
    const startSec = gate.startSec + delta
    const endSec = gate.endSec + delta
    if (!validRange(startSec, endSec, run)) return
    edit({ ...gate, startSec, endSec })
    seek(startSec)
  }

  useEffect(() => {
    if (!ready || capturing) return
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing ||
          document.querySelector('dialog[open], :popover-open')) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable ||
        target.closest('input, textarea, select, [role="textbox"]'))) return
      const key = event.key.toLowerCase()
      if (key === ' ' && target instanceof Element && target.closest('button:focus-visible, summary, a')) return
      const shortcuts: Record<string, () => void> = {
        ' ': togglePlay, l: toggleLoop, '[': () => moveLoop(-5), ']': () => moveLoop(5), n: captureNote,
      }
      if (!Object.hasOwn(shortcuts, key)) return
      event.preventDefault()
      if (!event.repeat) shortcuts[key]()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })

  const length = video.durationSec
  const percent = (value: number) => (length ? Math.min(100, 100 * value / length) : 0) + '%'
  return <section className="deck" aria-label="Video practice">
    <div className="screen">
      {error ? <div className="video-message">
        <strong>{error}</strong>
        <div className="flex gap-4">
          <button onClick={() => { setError(''); setRetry(n => n + 1); setSpeed(1) }}><RotateCw size={16}/>Retry</button>
        </div>
      </div> : <>
        {!ready && <div role="status" className="video-message">Connecting to YouTube…</div>}
        <div key="player-mount" className="player-mount" ref={mount}/>
      </>}
    </div>
    <div className="controls glass">
      <div className="timeline">
        <div className="track">
          <div className="elapsed" style={{width: percent(time)}}/>
          {gate && <div className={'segment' + (loop ? ' looping' : '')}
            style={{left: percent(gate.startSec), width: percent(gate.endSec - gate.startSec)}}/>}
          <span style={{left: percent(time)}}/>
        </div>
        <input type="range" min={0} max={length} value={Math.min(length, time)}
          disabled={!ready || !length} aria-label="Seek video" aria-valuetext={duration(time)}
          onChange={e => {
            const next = Number(e.target.value)
            if (gate && (next < gate.startSec || next >= gate.endSec)) setLoop(false)
            seek(next)
          }}/>
      </div>
      <div className="transport">
        <button className="play" disabled={!ready} aria-label={playing ? 'Pause' : 'Play'}
          aria-keyshortcuts="Space" onClick={togglePlay}>
          {playing ? <Pause size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>}
        </button>
        <output className="timer" aria-live="off">{duration(time)} <span>/ {duration(length)}</span></output>
        <button disabled={!ready} aria-label="Playback speed" onClick={changeSpeed}>{speed}×</button>
        <button disabled={!gate || !ready} aria-pressed={loop} aria-label="A–B loop" aria-keyshortcuts="L" title="Toggle A–B loop (L) · Shift loop by 5 seconds ([ or ])" onClick={toggleLoop}>
          <Repeat2 size={18}/> A–B
        </button>
        <button disabled={!ready} aria-label="Note at timestamp" title="Note at timestamp (N)" aria-keyshortcuts="N" onClick={captureNote}><NotebookPen size={18}/><span className="note-label">Note</span></button>
      </div>
      {gate && run && <div className="bounds">
        {(['startSec', 'endSec'] as const).map(field => {
          const name = field === 'startSec' ? 'Start' : 'End'
          const nudge = (delta: number) => {
            const updated = { ...gate, [field]: gate[field] + delta }
            if (!validRange(updated.startSec, updated.endSec, run)) return
            edit(updated)
            if (field === 'startSec') seek(updated.startSec)
          }
          return <div key={field}>
            <button aria-label={name + ' minus 5 seconds'} disabled={gate[field] - 5 < (field === 'startSec' ? run.startSec : gate.startSec + 1)} onClick={() => nudge(-5)}>−5s</button>
            <span><small>{name}</small>{duration(gate[field])}</span>
            <button aria-label={name + ' plus 5 seconds'} disabled={gate[field] + 5 > (field === 'endSec' ? run.endSec : gate.endSec - 1)} onClick={() => nudge(5)}>+5s</button>
          </div>
        })}
      </div>}
      {noteAt !== undefined && <form className="quick-note" onSubmit={async e => {
        e.preventDefault()
        const content = String(new FormData(e.currentTarget).get('content')).trim()
        if (!content || saving) return
        setSaving(true)
        try {
          await saveNote({ id: localId(), type: 'timestamp', content, slopeId, videoId: video.id,
            timestampSec: noteAt, createdAt: new Date().toISOString() })
          setNoteAt(undefined)
          setNoteStatus('Note saved to the Lodge.')
        } catch {
          setNoteStatus('Couldn’t save this note. Try again.')
        } finally { setSaving(false) }
      }}>
        <label>Note at {duration(noteAt)}
          <input autoFocus name="content" required maxLength={2000} placeholder="What did you notice?"/>
        </label>
        <div className="flex gap-4 mt-3 justify-end">
          <button type="button" disabled={saving} onClick={() => setNoteAt(undefined)}>Cancel</button>
          <button className="primary" disabled={saving}>Save to Lodge</button>
        </div>
      </form>}
      {noteStatus && <p role="status" className="text-sm mt-3">{noteStatus}</p>}
    </div>
  </section>
}
