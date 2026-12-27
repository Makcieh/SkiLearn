import { Check, ChevronDown, Sparkles } from 'lucide-react'
import { tiers, videoMode } from '../slopes'
import type { DifficultyMode, RunChunk, Slope, VideoSource } from '../types/skilearn'

export function Tier({ tier }: { tier: Slope['tier'] }) {
  return <span className="inline-flex items-center gap-2"><span className={'marker '+tier}/>{tiers[tier]}</span>
}

export function DifficultyPicker({ value, choose, video }: {
  value: DifficultyMode, choose: (mode: DifficultyMode) => void, video: boolean
}) {
  const options: DifficultyMode[] = video ? ['auto', 'green', 'blue', 'diamond'] : ['green', 'blue', 'diamond']
  return <fieldset>
    <legend>{video ? 'Video difficulty' : 'Trail difficulty'}</legend>
    <div className={'tier-buttons ' + (video ? 'video-levels' : 'flex flex-wrap gap-2')}>
      {options.map(t => <label key={t}>
        <input className="sr-only" type="radio" name="tier" checked={t === value} onChange={() => choose(t)}/>
        {t === 'auto' ? <><Sparkles size={15}/>Auto</> : <Tier tier={t}/>}
        {value === t && <Check size={14}/>}
      </label>)}
    </div>
  </fieldset>
}

type Current = { slope: Slope, video: VideoSource, run?: RunChunk }

export function DifficultyBadge({ slope, video, run, open }: Current & { open: () => void }) {
  const mode = videoMode(slope, video)
  const tier = mode === 'auto' ? run?.difficulty?.tier : mode
  return <button type="button" className="practice-tier level-button" onClick={open}
    aria-haspopup="dialog" aria-label={'Video difficulty, ' + (tier ? tiers[tier] : 'unrated')}>
    {mode === 'auto' && <Sparkles size={15}/>}
    {tier ? <Tier tier={tier}/> : 'Rate difficulty'}
    <ChevronDown size={14}/>
  </button>
}

export function DifficultyPanel({ slope, video, run, choose, demo, rate, setup, busy, error }: Current & {
  choose: (mode: DifficultyMode) => void, demo: boolean, rate: () => void, setup: () => void,
  busy: boolean, error?: string
}) {
  const mode = videoMode(slope, video)
  const scope = video.isMarathon || video.customChapters ? 'run' : 'video'
  return <div className="coach-shell">
    {run?.difficulty ? <section className="level-result">
      <strong>Gemini · This {scope} · <Tier tier={run.difficulty.tier}/></strong>
      <p>{run.difficulty.reason}</p>
    </section> : <>
      <p>Gemini can rate this {scope} from the skills it assumes and the techniques it demonstrates. Your checkpoints and progress stay intact.</p>
      {error && <p role="alert">{error}</p>}
      {demo ? <button className="primary" onClick={setup}>Set up Gemini</button> :
        <button className="primary" disabled={!run || busy} onClick={rate}>
          {busy ? 'Analyzing…' : !run ? 'Waiting for video duration…' : 'Rate this ' + scope}
        </button>}
    </>}
    <DifficultyPicker video value={mode} choose={choose}/>
    <p className="muted text-sm">Auto uses Gemini’s rating when available. Choosing a level sets your own badge for this video.
      {scope === 'run' && ' In Auto, each run has its own rating. The slope card shows the highest level assessed so far.'}</p>
  </div>
}
