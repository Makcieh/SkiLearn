import { useState } from 'react'
import { ArrowRight, Check, ChevronRight, CircleCheck, Flag, MountainSnow, Search, Target, Trophy } from 'lucide-react'
import type { Achievement } from '../goals'
import { GoalPicture } from './GoalCover'
import { Illustration } from './Cover'

const plans = [
  { title: 'Launch my portfolio', art: 'design', steps: ['Choose three projects', 'Write a case study', 'Design the homepage', 'Publish the site'] },
  { title: 'Plan a camping trip', art: 'camp', steps: ['Pick a campsite', 'Reserve a date', 'Pack my gear'] },
  { title: 'Create a photo series', art: 'camera', steps: ['Pick a theme', 'Scout two locations', 'Take the photos', 'Edit my favorites', 'Share the collection'] },
  { title: 'Learn latte art', art: 'coffee', steps: ['Practice steaming milk', 'Pour a circle', 'Pour my first heart'] },
] as const

export type Plan = typeof plans[number]

export function StarterPlans({ usePlan }: { usePlan: (plan: Plan) => void }) {
  return <section className="glass starters-panel">
    <h2>Start with a template</h2>
    <p>Pick a plan and make it yours.</p>
    {plans.map(plan => <button key={plan.title} type="button" onClick={() => usePlan(plan)}>
      <span className="plan-picture"><Illustration kind={plan.art}/></span>
      <span>{plan.title}<small>{plan.steps.length} steps</small></span>
      <ChevronRight size={18}/>
    </button>)}
  </section>
}

const icons = { Step: CircleCheck, Goal: Trophy, Checkpoint: Flag, Slope: MountainSnow }
const day = (date: string | Date) => new Date(date).toDateString()

function headingFor(date: string) {
  const today = new Date()
  if (day(date) === day(today)) return 'Today'
  today.setDate(today.getDate() - 1)
  if (day(date) === day(today)) return 'Yesterday'
  return new Date(date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

export function History({ entries, recent = false, viewAll }: {
  entries: Achievement[], recent?: boolean, viewAll?: () => void
}) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('All')
  const types = ['All', 'Goals', 'Steps', 'Practice']
  const shown = recent ? entries.slice(0, 3) : entries.filter(entry =>
    (kind === 'All' || (kind === 'Practice' ? ['Slope','Checkpoint'].includes(entry.kind) : entry.kind + 's' === kind)) &&
    [entry.kind, entry.title, entry.parent].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <section className="glass goal-log">
    <div className="log-title"><h2>{recent ? 'Recent achievements' : 'All achievements'}</h2>
      {recent && !!entries.length && <button className="all-wins" onClick={viewAll}>View all<ArrowRight size={15}/></button>}
    </div>
    {!recent && entries.length > 0 && <>
      <label className="goal-search">
        <Search size={18}/><input type="search" aria-label="Search achievements" placeholder="Search achievements" value={query} onChange={e => setQuery(e.target.value)}/>
      </label>
      <div className="log-filters" role="group" aria-label="Filter achievements">
        {types.map(t => <button key={t} aria-label={t + ' filter'} aria-pressed={kind === t} onClick={() => setKind(t)}>{t}</button>)}
      </div>
    </>}
    {shown.length ? <ol className="wins">{shown.map((entry, i) => {
      const Icon = icons[entry.kind]
      const groupStart = i === 0 || day(entry.date) !== day(shown[i - 1].date)
      return <li key={entry.key}>
        {!recent && groupStart && <h3>{headingFor(entry.date)}</h3>}
        <div className="win-row">
          {entry.kind === 'Goal' && entry.cover !== 'none' ?
            <span className="goal-picture win-cover"><GoalPicture cover={entry.cover}/></span> :
            <span className={'win-icon ' + (entry.kind === 'Goal' || entry.kind === 'Slope' ? 'gold' : '')}><Icon size={18}/></span>}
          <div><strong>{entry.title}</strong>
            <p>{entry.parent ?? (entry.kind + ' achieved')}</p>
          </div>
          <time dateTime={entry.date} title={new Date(entry.date).toLocaleString()}>{new Date(entry.date).toLocaleString(undefined,
            recent ? { day:'numeric', month:'short' } : { hour:'numeric', minute:'2-digit' })}</time>
        </div>
      </li>
    })}</ol> : <div className="log-empty">
      {entries.length ? <><p>No matching achievements.</p><button className="all-wins" onClick={() => { setKind('All'); setQuery('') }}>Clear filters</button></> :
        <><Trophy size={25}/><p>Check off your first step to see it here.</p></>}
    </div>}
  </section>
}

export function Activity({ entries, active, done }: { entries: Achievement[], active: number, done: number }) {
  const days = Array.from({length: 7}, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (6 - i))
    return date
  })
  const dates = new Set(entries.map(e => day(e.date)))
  const count = days.filter(d => dates.has(day(d))).length
  return <>
    <div className="goal-stats" aria-live="polite">
      <span><Target size={17}/><b>{active}</b> active {active === 1 ? 'goal' : 'goals'}</span>
      <span><CircleCheck size={17}/><b>{done}</b> {done === 1 ? 'step' : 'steps'} done</span>
    </div>
    <section className="goal-week">
      <div><h3>Last 7 days</h3><span>{count} active {count === 1 ? 'day' : 'days'}</span></div>
      <ol>{days.map(date => {
        const checked = dates.has(day(date))
        const title = date.toLocaleDateString(undefined, { month:'short', day:'numeric' }) + (checked ? ', achievement recorded' : ', no achievements')
        return <li key={day(date)} title={title} aria-label={title}>
          {date.toLocaleDateString(undefined, { weekday:'narrow' })}
          <span className={checked ? 'recorded' : ''}>{checked ? <Check size={16}/> : date.getDate()}</span>
        </li>
      })}</ol>
    </section>
  </>
}
