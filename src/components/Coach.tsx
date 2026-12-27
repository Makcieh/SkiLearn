import { useEffect, useRef, useState } from 'react'
import { Send, ShieldCheck } from 'lucide-react'
import { aiError, askStuckCoach, isDemo, needsSafetyReminder, type Message } from '../services/aiService'
import type { AppSettings, Checkpoint, VideoSource } from '../types/skilearn'
import { duration } from '../slopes'

const starters = ['Break this step down slower', 'Something looks wrong — help me troubleshoot', 'Give me a 2-minute practice drill']

export function Coach({ settings, skill, gate, video, getTime, unavailable }: {
  settings: AppSettings, skill: string, gate: Checkpoint, video: VideoSource,
  getTime: () => number, unavailable: boolean
}) {
  const [chat, setChat] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [time, setTime] = useState(getTime)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [caution, setCaution] = useState(needsSafetyReminder([skill, gate.title, gate.instructions, gate.keyMoves].join(' ')))
  const log = useRef<HTMLDivElement>(null)
  const topic = video.kind === 'topic'
  const [attach, setAttach] = useState(!topic && !unavailable)
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [chat, busy])

  async function ask(question: string, local = false) {
    const text = question.trim()
    if (!text || busy) return
    const second = getTime()
    setTime(second)
    setBusy(true)
    setError('')
    setCaution(previous => previous || needsSafetyReminder(text))
    const history = [...chat, { role: 'user' as const, text }]
    setChat(history)
    setDraft('')
    try {
      const context = { skill, gate, time: topic ? undefined : second,
        media: attach && !topic && !unavailable ? { url: video.youtubeUrl,
          clip: { startSec: gate.startSec, endSec: gate.endSec } } : undefined }
      const reply = await askStuckCoach(local ? { ...settings, demoMode: true } : settings, context, text, chat)
      setChat([...history, { role: 'coach', text: (local ? 'Demo · ' : '') + reply.answer }])
      setCaution(previous => previous || reply.caution)
    } catch (err) {
      setError(aiError(err))
      setAttach(false)
      setChat(chat)
      setDraft(text)
    } finally { setBusy(false) }
  }

  return <div className="chat">
    <div className="context">
      <small>{isDemo(settings) ? 'Demo coach' : 'Gemini'} · {topic ? 'Topic Mode' : duration(time)}</small>
      <strong>{gate.title}</strong>
      <p>{gate.keyMoves ?? skill}</p>
    </div>
    {caution && <p className="caution"><ShieldCheck size={18}/>For safety, check with a qualified professional before attempting this technique.</p>}
    <div className="conversation" role="log" aria-label="Coach conversation" ref={log}>
      {!chat.length && <p className="muted">Which part of this step is giving you trouble?</p>}
      {chat.map((message, i) => <p key={i} className={message.role}>{message.text}</p>)}
      {busy && <p role="status" className="accent">Thinking through the step…</p>}
    </div>
    {!chat.length && <div className="starters">
      {starters.map(label => <button key={label} disabled={busy} onClick={() => ask(label)}>{label}</button>)}
    </div>}
    {error && <div role="alert">{error} <button className="accent" onClick={() => ask(draft, true)}>Ask Demo coach</button></div>}
    {!isDemo(settings) && !topic && !unavailable && <label className="attach">
      <input type="checkbox" checked={attach} onChange={e => setAttach(e.target.checked)}/> Include checkpoint video with this question
    </label>}
    <form onSubmit={e => { e.preventDefault(); void ask(draft) }}>
      <textarea aria-label="Ask the coach" value={draft} maxLength={1800} disabled={busy}
        onChange={e => setDraft(e.target.value)} rows={2} placeholder="Ask a follow-up…"/>
      <button aria-label="Send question" className="primary" disabled={!draft.trim() || busy}><Send size={18}/></button>
    </form>
  </div>
}
