import { useMemo, useState } from 'react'
import { ArrowRight, Box, ChevronDown, Coffee, Compass, Dices, Flame, Layers, MountainSnow, Origami, Paintbrush, Search, Sparkles, Timer } from 'lucide-react'
import { moods, suggestions, type Suggestion } from '../discovery'
import { aiError, isDemo, refreshSuggestions } from '../services/aiService'
import { makeSlope } from '../slopes'
import type { Library, Slope } from '../types/skilearn'
import { Tier } from './Difficulty'

function SkillCard({ skill, start, busy }: { skill: Suggestion, start: () => void, busy: boolean }) {
  const icon = /cube|cubing/i.test(skill.title) ? Box : /coffee|latte|espresso/i.test(skill.title) ? Coffee :
    /paper|origami/i.test(skill.title) ? Origami : /blender|landscape/i.test(skill.title) ? Layers :
    /paint|draw|sketch/i.test(skill.title) ? Paintbrush : skill.mood === moods[0] ? Timer : MountainSnow
  const Icon = icon
  return <article className="glass idea-card">
    <div className="idea-top">
      <span className={'skill-icon mood-' + moods.indexOf(skill.mood)}><Icon size={24}/></span>
      <span className="skill-tier"><Tier tier={skill.tier}/></span>
    </div>
    <h3>{skill.title}</h3>
    <p className="muted">{skill.reason}</p>
    <details>
      <summary>YouTube searches <ChevronDown size={15}/></summary>
      {skill.queries.map(q => <a key={q} target="_blank" rel="noreferrer" href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(q)}>
        <Search size={14}/>{q}
      </a>)}
    </details>
    <button disabled={busy} onClick={start}>Start This Slope <ArrowRight size={16}/></button>
  </article>
}

export function Discover({ library, create }: {
  library: Library, create: (slope: Slope, notes?: string, queries?: string[]) => Promise<void>
}) {
  const [filter, setFilter] = useState('All')
  const [rotation, setRotation] = useState(0)
  const [aiPicks, setAiPicks] = useState<Suggestion[]>()
  const [surprise, setSurprise] = useState<Suggestion>()
  const [loading, setLoading] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const { peaks, fromNotes, fresh } = useMemo(() => suggestions(library, rotation), [library, rotation])
  const picks = aiPicks ?? fresh
  const all = [...peaks, ...fromNotes, ...picks]
  const demo = isDemo(library.settings)

  async function refresh() {
    setError('')
    setLoading(true)
    try {
      if (demo) {
        await new Promise(resolve => setTimeout(resolve, 560))
        setRotation(n => n + 1)
      } else {
        // Local suggestion titles can contain the original note. Only send curated exclusions.
        setAiPicks(await refreshSuggestions(library, [...peaks, ...picks].map(s => s.title), fromNotes.map(s => s.title)))
      }
      setFilter('All')
      setSurprise(undefined)
    } catch (err) {
      setError(aiError(err) + ' Your current suggestions are still here.')
    } finally { setLoading(false) }
  }

  async function start(skill: Suggestion) {
    setStarting(true)
    try { await create(makeSlope(skill.title, skill.tier, null), undefined, skill.queries) }
    catch { setError('Couldn’t save this slope. Check your browser storage.') }
    finally { setStarting(false) }
  }

  function section(title: string, items: Suggestion[], Icon: typeof Compass, empty?: string) {
    const cards = items.filter(s => filter === 'All' || s.mood === filter)
    if (!cards.length && (filter !== 'All' || !empty)) return null
    return <section className="ideas">
      <h2><Icon size={21}/>{title}</h2>
      {cards.length ? <div className="idea-grid">
        {cards.map(skill => <SkillCard key={skill.title} skill={skill} start={() => start(skill)} busy={starting}/>)}
      </div> : <p className="glass no-picks">{empty}</p>}
    </section>
  }

  return <div className="discover">
    <div className="heading flex items-center justify-between gap-2">
      <h1>Discover</h1>
      <button className="primary" disabled={loading} onClick={refresh}><Sparkles size={17}/>{loading ? 'Finding ideas…' : 'AI Refresh'}</button>
    </div>
    <p className="refresh-hint">{demo ? 'Demo Mode · Ideas from your slopes and Sparks.' :
      'AI Refresh shares slope titles and short Spark summaries with Gemini.'}</p>
    <div className="choice-bar" role="group" aria-label="Skill mood">
      {['All', ...moods].map(item => <button key={item} aria-pressed={!surprise && filter === item}
        onClick={() => { setFilter(item); setSurprise(undefined) }}>{item}</button>)}
      <button aria-pressed={!!surprise} onClick={() => {
        const options = all.filter(item => item !== surprise)
        setSurprise(options[Math.floor(Math.random() * options.length)] ?? all[0])
        setFilter('All')
      }}><Dices size={17}/>Surprise Me</button>
    </div>
    {error && <p role="alert" className="glass no-picks">{error}</p>}
    {surprise ? section('Your surprise', [surprise], Compass) : <>
      {section('Next Peaks', peaks, MountainSnow, 'Your next steps will appear as you add slopes.')}
      {section('Sparks from Your Lodge', fromNotes, Flame, 'Save a skill idea with + to see suggestions here.')}
      {section('Fresh picks', picks, Sparkles)}
      {filter !== 'All' && !all.some(s => s.mood === filter) &&
        <p className="glass no-picks">No matches yet. Try AI Refresh or a different mood.</p>}
    </>}
  </div>
}
