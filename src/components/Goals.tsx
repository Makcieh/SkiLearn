import { useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, ChevronDown, ListChecks, Pencil, Plus, Trophy } from 'lucide-react'
import { achievedAt, achievements } from '../goals'
import { Activity, History } from './GoalPanels'
import { CoverButton } from './GoalCover'
import { GoalForm } from './GoalForm'
import { localId } from '../slopes'
import type { Goal, Library } from '../types/skilearn'
import { Drawer } from './PracticeForms'

const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, {
  day: 'numeric', month: 'short', year: 'numeric',
})

type Save = (previous?: Goal, next?: Goal) => Promise<void>

function Summit() {
  return <svg viewBox="0 0 180 120" aria-hidden="true" className="goal-summit">
    <circle cx="127" cy="49" r="42" fill="#ffd79e" opacity=".09"/>
    <circle cx="127" cy="49" r="33" fill="#ffd79e" opacity=".14"/>
    <circle cx="127" cy="49" r="24" fill="#ffdb9e"/>
    <path fill="#617eac" d="M0 116 54 52l23 24 48-12 23 21 32-35v70H0Z"/>
    <path fill="#bedaff" d="m35 75 19-23 20 21-15-8-5 8-3-9Z"/>
    <path fill="#ffc16d" d="M102 10q15 6 32 1l-6 8 6 7q-19 5-32-1Z"/>
    <path stroke="white" strokeWidth="2" d="M102 9v35"/>
    <path fill="#7798c8" d="M16 120 102 39l78 81Z"/>
    <path fill="#425f91" d="m102 39 78 81H82l20-39-10-7Z"/>
    <path fill="#eef8ff" d="m54 84 48-45 45 47-23-13-3 7-19-26-17 33 2-16-12 10 2-8Z"/>
    <path fill="#28456e" d="M0 114 36 91l30 16 14-9 69 14 31-31v39H0Z"/>
    <path stroke="#ffe5ab" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 6" d="M60 119q0-9 36-13t4-17q-16-3-1-20" fill="none"/>
    {[10,26,151,169].map((x,i)=><path key={x} transform={`translate(${x} 120) scale(${i%2?1.1:.78})`}
      fill="#172b4c" d="m0-37 7 17-4-2 7 13-4-1 6 10h-24l6-10-4 1 7-13-4 2Z"/>)}
  </svg>
}

function Checklist({ goal: saved, edit, update, busy }: {
  goal: Goal, edit: () => void, update: (next: Goal) => Promise<boolean>, busy: boolean
}) {
  const [pending, setPending] = useState<Goal>()
  const goal = pending ?? saved
  const [folded, setFolded] = useState(false)
  const [draft, setDraft] = useState('')
  const completed = achievedAt(goal)
  const next = goal.steps.find(s => !s.completedAt)
  const count = goal.steps.filter(step => step.completedAt).length
  const percent = goal.steps.length ? Math.round(100 * count / goal.steps.length) : completed ? 100 : 0
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !draft.trim()) return
    const now = new Date().toISOString()
    if (await update({ ...goal, completedAt: undefined, updatedAt: now,
      steps: [...goal.steps, { id: localId(), title: draft.trim(), updatedAt: now }] })) setDraft('')
  }
  function toggle(id?: string) {
    const now = new Date().toISOString()
    if (busy) return
    const updated = id ? { ...goal, updatedAt: now, steps: goal.steps.map(step => step.id !== id ? step :
      { ...step, completedAt: step.completedAt ? undefined : now, updatedAt: now }) } :
      { ...goal, updatedAt: now, completedAt: completed ? undefined : now }
    setPending(updated)
    void update(updated).finally(() => setPending(undefined))
  }
  return <article className={'glass goal-card' + (completed ? ' achieved' : '')}>
    <div className="goal-row">
      {goal.cover !== 'none' && <CoverButton cover={goal.cover} title={goal.title} disabled={busy}
        apply={cover => update({ ...goal, cover, updatedAt: new Date().toISOString() })}/>}
      <h2>{goal.title}</h2>
      <button className="edit-goal" onClick={edit} aria-label={'Edit goal ' + goal.title}><Pencil size={15}/>Edit</button>
      <button className="fold-goal" aria-expanded={!folded} aria-label={(folded ? 'Expand ' : 'Collapse ') + goal.title}
        onClick={() => setFolded(!folded)}><ChevronDown size={19}/></button>
    </div>
    <div className="goal-meta">
      {completed ? <span className="goal-date"><Trophy size={16}/>Achieved {formatDate(completed)}</span> :
        goal.targetDate && <span className="goal-date"><CalendarDays size={15}/>Target {formatDate(goal.targetDate + 'T00:00:00')}</span>}
      {!!goal.steps.length && <span>{count} of {goal.steps.length} {goal.steps.length === 1 ? 'step' : 'steps'}</span>}
      <b>{percent}%</b>
    </div>
    <div className="progress" role="progressbar" aria-label={goal.title} aria-valuenow={percent}><div style={{ width: percent + '%' }}/></div>
    {folded && next && <button className="folded-next" onClick={() => setFolded(false)}><b>Next</b>{next.title}</button>}
    <div hidden={folded}>
      <div className="goal-steps">
        {goal.steps.length ? goal.steps.map(step => <label key={step.id} className={step === next ? 'next-step' : undefined}>
          <input type="checkbox" checked={!!step.completedAt} aria-disabled={busy} onChange={() => toggle(step.id)}/>
          <span>{step.title}</span>{step === next && <small aria-hidden="true">Next</small>}
        </label>) : <label><input type="checkbox" aria-disabled={busy} checked={!!completed} onChange={() => toggle()}/>
          <span>Mark goal achieved</span></label>}
      </div>
      <form className="add-step" onSubmit={add}>
        <Plus size={18}/><input aria-label={'Add step to ' + goal.title} placeholder={completed ? 'Add a step to reopen' : 'Add a step'} maxLength={250} value={draft} onChange={e => setDraft(e.target.value)}/>
        <button disabled={busy || !draft.trim()}>Add</button>
      </form>
    </div>
  </article>
}

export function Goals({ library, save }: { library: Library, save: Save }) {
  const { goals } = library
  const [filter, setFilter] = useState('all')
  const [history, setHistory] = useState(false)
  const [editing, setEditing] = useState<Goal | 'new'>()
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const entries = achievements(library)
  const completed = goals.filter(achievedAt)
  const done = goals.reduce((n, goal) => n + goal.steps.filter(step => step.completedAt).length, 0)
  const active = goals.length - completed.length
  const selected = editing === 'new' ? undefined : editing

  function close() {
    if (busy) return
    setDeleting(false)
    setEditing(undefined)
    setError('')
  }

  async function commit(previous?: Goal, next?: Goal) {
    if (busy) return false
    setBusy(true)
    setError('')
    try {
      await save(previous, next)
      if (editing) {
        setEditing(undefined)
        setDeleting(false)
        setFilter('all')
        setHistory(false)
      }
      return true
    } catch {
      setError('Couldn’t save this change. Check your browser storage or reload if you edited this goal in another tab.')
      return false
    } finally { setBusy(false) }
  }

  const canFilter = goals.length > 1 && !history
  const visible = !canFilter || filter === 'all' ? goals : filter === 'done' ? completed : goals.filter(g => !achievedAt(g))
  const first = !goals.length && !history
  return <section className="goals">
    <div className="goals-today">{new Date().toLocaleDateString(undefined, { weekday:'long', month:'long', day:'numeric' })}</div>
    <div className="heading flex items-center justify-between gap-3">
      <h1>My Goals</h1>
      {!first && <button className="primary" onClick={() => goals.length ? setEditing('new') : setHistory(false)}><Plus size={20}/>New goal</button>}
    </div>
    <div className="filters flex" role="group" aria-label="Goal views">
      <button aria-pressed={!history} onClick={() => setHistory(false)}><ListChecks size={19}/>Checklists</button>
      <button aria-pressed={history} onClick={() => setHistory(true)}><Trophy size={18}/>Achievements<span>{entries.length}</span></button>
    </div>
    {error && !editing && <p role="alert">{error}</p>}
    {!goals.length && <div className="goal-layout starting" hidden={history}>
      <GoalForm first busy={busy} onSave={goal => void commit(undefined, goal)}/>
    </div>}
    {!first && <div className="goal-layout">
      <div className="goal-list">
        {canFilter && <div className="goal-filters" role="group" aria-label="Filter goals">
          {[['all','All goals'],['active','In progress'],['done','Achieved']].map(([value, label]) =>
            <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
        </div>}
        {history ? <History entries={entries}/> : !visible.length ? <div className="glass goal-card">
          <h2>{filter === 'active' ? 'All goals achieved' : 'No finished goals yet'}</h2>
          <button className="all-wins" onClick={() => setFilter('all')}>Show all goals<ArrowRight size={16}/></button>
        </div> : visible.map(goal => <Checklist key={goal.id} goal={goal} edit={() => setEditing(goal)}
          update={next => commit(goal, next)} busy={busy}/>)}
      </div>
      <div className="goal-side">
        <section className="glass goal-totals" aria-label="Your progress">
          <div className="goal-hero">
            <div><strong>{completed.length}</strong><p>{completed.length === 1 ? 'Goal achieved' : 'Goals achieved'}</p></div>
            <Summit/>
          </div>
          <Activity entries={entries} active={active} done={done}/>
        </section>
        {!history && !!entries.length && <History entries={entries} recent viewAll={() => { setHistory(true); window.scrollTo(0,0) }}/>}
      </div>
    </div>}
    {first && entries.length > 0 && <History entries={entries} recent viewAll={() => { setHistory(true); window.scrollTo(0,0) }}/>}
    {editing && <Drawer title={deleting ? 'Delete goal?' : selected ? 'Edit goal' : 'New goal'} close={close}>
      {error && <p role="alert">{error}</p>}
      {deleting ? <div className="grid gap-4 mt-4 wrap-anywhere">
        <p>Delete <strong>{selected?.title}</strong> and all of its steps? This also removes them from your achievements.</p>
        <button className="primary destructive" disabled={busy} onClick={() => void commit(selected)}>Delete goal</button>
        <button className="secondary" disabled={busy} onClick={close}>Cancel</button>
      </div> : <GoalForm goal={selected} busy={busy} onSave={next => void commit(selected, next)} remove={() => setDeleting(true)}/>}
    </Drawer>}
  </section>
}
