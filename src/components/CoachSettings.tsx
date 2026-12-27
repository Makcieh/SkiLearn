import { useState } from 'react'
import { Bot, KeyRound, PlugZap } from 'lucide-react'
import type { AppSettings } from '../types/skilearn'
import { aiError, isDemo, testConnection } from '../services/aiService'

export type Engine = Pick<AppSettings, 'demoMode' | 'geminiModel' | 'geminiApiKey'>
export function CoachSettings({ settings, save }: { settings: AppSettings, save: (config: Engine) => Promise<void> }) {
  const [key, setKey] = useState(settings.geminiApiKey)
  const [model, setModel] = useState(settings.geminiModel)
  const [demo, setDemo] = useState(settings.demoMode)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const dirty = key.trim() !== settings.geminiApiKey || demo !== settings.demoMode || model.trim() !== settings.geminiModel
  const draft = { ...settings, demoMode: demo, geminiModel: model.trim(), geminiApiKey: key.trim() }
  async function apply(test: boolean) {
    setBusy(true)
    setStatus('')
    try {
      if (test) setStatus(await testConnection(draft))
      else {
        await save({ demoMode: demo, geminiModel: model.trim(), geminiApiKey: key.trim() })
        setStatus('Settings saved on this device.')
      }
    } catch (error) {
      setStatus(test ? aiError(error) : 'Couldn’t save the settings. Check your browser storage.')
    } finally { setBusy(false) }
  }
  return <section className="glass panel engine">
    <h2><Bot size={24}/>AI Coach Engine</h2>
    <form onChange={() => setStatus('')} onSubmit={e => { e.preventDefault(); void apply(false) }}>
      <fieldset disabled={busy}>
        <label className="mode-switch">Demo Mode
          <input type="checkbox" role="switch" checked={demo} onChange={e => setDemo(e.target.checked)}/>
        </label>
        <p className="muted">{isDemo(draft) ? demo ? 'Local examples only. Turn off Demo Mode to analyze videos.' :
          'Demo stays active until you add a key.' : 'Live mode sends video links and learning context to Google. Your project’s usage limits and pricing apply.'}</p>
        <label><KeyRound size={15}/>Gemini API key
          <input type="password" autoComplete="off" spellCheck={false} value={key}
            placeholder="Optional for Demo Mode" onChange={e => setKey(e.target.value)}/>
        </label>
        <p className="muted">Stored in this browser’s IndexedDB. Use a personal key on a trusted device. Clear the field and save to remove it. <a className="accent underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a Gemini key ↗</a></p>
        <label>Gemini model
          <input type="text" required spellCheck={false} list="models" value={model} pattern="[a-zA-Z0-9._:-]+"
            onChange={e => setModel(e.target.value)}/>
          <datalist id="models">
            <option value="gemini-4-hydrogen"/>
            <option value="gemini-3.8-flash"/>
          </datalist>
        </label>
        <div className="engine-actions">
          <button className="primary" disabled={!model.trim()}>Save settings</button>
          <button type="button" className="secondary" disabled={!model.trim()} onClick={() => apply(true)}><PlugZap size={16}/>Test Connection</button>
        </div>
        {dirty && !busy && <p className="muted">Save to apply these settings. Test Connection uses the values above.</p>}
        {(status || busy) && <p role="status" className="accent">{busy ? 'Checking…' : status}</p>}
      </fieldset>
    </form>
  </section>
}
