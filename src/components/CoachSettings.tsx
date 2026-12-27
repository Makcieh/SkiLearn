import { useState } from 'react'
import { Bot, KeyRound, PlugZap, ChevronDown, Sparkles } from 'lucide-react'
import type { AppSettings } from '../types/skilearn'
import { aiError, isDemo, testConnection } from '../services/aiService'
import { hostedModel } from '../services/coachProtocol'

export type Engine = Pick<AppSettings, 'demoMode' | 'geminiModel' | 'geminiApiKey' | 'hostedCoach'>
type Action = 'connect' | 'demo' | 'test' | 'save'

export function CoachSettings({ settings, save }: { settings: AppSettings, save: (config: Engine) => Promise<void> }) {
  const [key, setKey] = useState(settings.geminiApiKey)
  const [model, setModel] = useState(settings.geminiModel)
  const [busy, setBusy] = useState<Action>()
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const demo = isDemo(settings)
  const hosted = !demo && settings.hostedCoach
  const personal = !demo && !hosted
  const dirty = key.trim() !== settings.geminiApiKey || model.trim() !== settings.geminiModel
  function clear() { setStatus(''); setError('') }
  async function apply(action: Action) {
    setBusy(action)
    clear()
    const builtin = action === 'connect'
    const local = action === 'demo'
    const patch: Engine = {
      hostedCoach: builtin, demoMode: local || (!builtin && !key.trim()),
      geminiModel: builtin || local ? settings.geminiModel : model.trim(),
      geminiApiKey: builtin || local ? settings.geminiApiKey : key.trim(),
    }
    let saving = false
    try {
      if (builtin || action === 'test') {
        const message = await testConnection({ ...settings, ...patch })
        if (!builtin) {
          setStatus(message + (dirty || !personal ? ' Save settings to use this key.' : ''))
          return
        }
      }
      saving = true
      await save(patch)
      setStatus(builtin ? 'Connected to the built-in coach.' : patch.demoMode ? 'Demo Mode is active. No AI requests will be sent.' :
        'Settings saved on this device. Use Test Connection to verify the key.')
    } catch (err) {
      setError(saving ? 'Couldn’t save your settings. Check browser storage.' : aiError(err))
    } finally { setBusy(undefined) }
  }
  return <section className="glass panel engine">
    <h2><Bot size={24}/>AI Coach Engine</h2>
    <form onChange={clear} onSubmit={e => { e.preventDefault(); void apply('save') }}>
      <fieldset disabled={!!busy}>
        <div className="coach-state">
          <span className={demo ? 'offline' : ''}/>{demo ? 'Demo Mode' : hosted ? 'Built-in coach' : 'Personal key'}
          <small>{demo ? 'Local examples' : hosted ? hostedModel : settings.geminiModel}</small>
        </div>
        <p className="muted">Get video checkpoints, difficulty ratings and coaching with Gemini. The built-in coach uses a shared quota. No personal key needed.</p>
        <p className="muted">When enabled, lesson links and relevant notes or questions go through SkiLearn’s Worker to Google.</p>
        <button type="button" className="primary connect-coach" onClick={() => apply('connect')}>
          <Sparkles size={17}/>{hosted ? 'Check built-in connection' : 'Connect built-in coach'}
        </button>
        {!demo && <button type="button" className="secondary" onClick={() => apply('demo')}>Use Demo Mode</button>}
        <details className="personal-coach" open={personal || undefined}>
          <summary><KeyRound size={16}/>Personal API key<ChevronDown size={16}/></summary>
          <div>
            <p className="muted">Optional. Requests go directly to Google using your own quota. <a className="accent underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a key ↗</a></p>
            <label>Gemini API key
              <input type="password" autoComplete="off" spellCheck={false} value={key}
                placeholder="Paste a personal key" onChange={e => setKey(e.target.value)}/>
            </label>
            <label>Gemini model
              <input type="text" required spellCheck={false} list="models" value={model} pattern="[a-zA-Z0-9._:-]+"
                onChange={e => setModel(e.target.value)}/>
              <datalist id="models">
                <option value="gemini-3.8-flash"/>
                <option value="gemini-3.5-flash-lite"/>
                <option value="gemini-4-hydrogen"/>
              </datalist>
            </label>
            <p className="muted">Personal keys stay on this device between visits. Clear the field and save to remove the key and return to Demo Mode.</p>
            <div className="engine-actions">
              <button type="button" className="secondary" disabled={!model.trim()} onClick={() => apply('test')}><PlugZap size={16}/>Test Connection</button>
              <button className="primary" disabled={!model.trim() || (!key.trim() && !settings.geminiApiKey)}>Save settings</button>
            </div>
          </div>
        </details>
        {error && <p role="alert">{error}</p>}
        {(status || busy) && <p role="status" className="accent">{busy ? 'Checking…' : status}</p>}
      </fieldset>
    </form>
  </section>
}
