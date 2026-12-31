import { useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, Check, CircleCheck, Flag, ListChecks, MountainSnow, Pencil, Plus, Search, Target, Trash2, Trophy, X } from 'lucide-react'
import { achievedAt, achievements, type Achievement } from '../goals'
import { localId } from '../slopes'
import type { Goal, Library } from '../types/skilearn'
import { Drawer } from './PracticeForms'

const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, {
  day: 'numeric', month: 'short', year: 'numeric',
})
const icons = { Step: CircleCheck, Goal: Trophy, Checkpoint: Flag, Slope: MountainSnow }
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

function History({ entries, recent = false }: { entries: Achievement[], recent?: boolean }) {
  const [query, setQuery] = useState('')
  const shown = recent ? entries.slice(0, 4) : entries.filter(entry =>
    [entry.kind, entry.title, entry.parent].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <>
    {!recent && entries.length > 0 && <label className="goal-search">
      <Search size={18}/><input type="search" aria-label="Search achievements" placeholder="Search achievements" value={query} onChange={e => setQuery(e.target.value)}/>
    </label>}
    {shown.length ? <ol className="wins">{shown.map(entry => {
      const Icon = icons[entry.kind]
      return <li key={entry.key}>
        <span className={'win-icon ' + (entry.kind === 'Goal' || entry.kind === 'Slope' ? 'gold' : '')}><Icon size={18}/></span>
        <div><strong>{entry.title}</strong>{entry.parent && <p>{entry.parent}</p>}
          <small>{entry.kind} · <time dateTime={entry.date}>{formatDate(entry.date)}</time></small>
        </div>
      </li>
    })}</ol> : <p className="muted mt-3">{entries.length ? 'No matching achievements.' : 'Your finished goals, steps and practice checkpoints will appear here.'}</p>}
  </>
}

function GoalForm({ goal, busy, onSave, remove }: {
  goal?: Goal, busy: boolean, onSave: (goal: Goal) => void, remove: () => void
}) {
  const [steps, setSteps] = useState(goal?.steps ?? [])
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const title = String(data.get('goal')).trim()
    const added = String(data.get('steps')).split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    if (!title) return setError('Enter your goal.')
    if (steps.some(step => !step.title.trim())) return setError('Give each step a name or remove it.')
    if (added.some(s => s.length > 250)) return setError('Keep each step to 250 characters or fewer.')
    const now = new Date().toISOString()
    const checklist = [
      ...steps.map(step => ({ ...step, title: step.title.trim() })),
      ...added.map(title => ({ title, id: localId(), updatedAt: now })),
    ]
    onSave({ id: goal?.id ?? localId(), title, targetDate: String(data.get('target')) || undefined,
      createdAt: goal?.createdAt ?? now, updatedAt: now, steps: checklist,
      completedAt: checklist.length ? undefined : goal?.completedAt })
  }
  return <form className="goal-form" onSubmit={submit} onChange={() => setError('')}>
    <label>What do you want to achieve?
      <input name="goal" required maxLength={150} defaultValue={goal?.title} placeholder="Launch my design portfolio"/>
    </label>
    {steps.map((step, index) => <div className="step-edit" key={step.id}>
      {step.completedAt && <CircleCheck size={18} aria-label="Done"/>}
      <input aria-label={`Step ${index + 1}`} required maxLength={250} value={step.title} onChange={e =>
        setSteps(steps.map(s => s.id === step.id ? { ...s, title: e.target.value, updatedAt: new Date().toISOString() } : s))}/>
      <button type="button" aria-label={'Remove step ' + step.title} onClick={() => setSteps(steps.filter(s => s.id !== step.id))}><X size={18}/></button>
    </div>)}
    <label>{goal ? 'Add steps' : 'Checklist'} <span className="muted font-normal">· One step per line, optional</span>
      <textarea name="steps" rows={4} maxLength={15000} placeholder={'Choose three projects\nWrite a case study\nPublish the site'}/>
    </label>
    <label>Target date <span className="muted font-normal">(optional)</span>
      <input type="date" name="target" min="0001-01-01" max="9999-12-31" defaultValue={goal?.targetDate}/>
    </label>
    {error && <p role="alert">{error}</p>}
    <button className="primary" disabled={busy}><Check size={18}/>{goal ? 'Save changes' : 'Create goal'}</button>
    {goal && <button type="button" className="remove-goal" disabled={busy} onClick={remove}><Trash2 size={16}/>Delete goal</button>}
  </form>
}

function Checklist({ goal, edit, update, busy }: {
  goal: Goal, edit: () => void, update: (next: Goal) => Promise<boolean>, busy: boolean
}) {
  const [draft, setDraft] = useState('')
  const completed = achievedAt(goal)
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
    void update(id ? { ...goal, updatedAt: now, steps: goal.steps.map(step => step.id !== id ? step :
      { ...step, completedAt: step.completedAt ? undefined : now, updatedAt: now }) } :
      { ...goal, updatedAt: now, completedAt: completed ? undefined : now })
  }
  return <article className={'glass goal-card' + (completed ? ' achieved' : '')}>
    <div className="goal-row">
      <h2>{goal.title}</h2>
      <button className="edit-goal" onClick={edit} aria-label={'Edit goal ' + goal.title}><Pencil size={15}/>Edit</button>
    </div>
    <div className="goal-meta">
      {completed ? <span className="goal-date"><Trophy size={16}/>Achieved {formatDate(completed)}</span> :
        goal.targetDate && <span className="goal-date"><CalendarDays size={15}/>Target {formatDate(goal.targetDate + 'T00:00:00')}</span>}
      {!!goal.steps.length && <span>{count} of {goal.steps.length} steps</span>}
      <b>{percent}%</b>
    </div>
    <div className="progress"><div style={{ width: percent + '%' }}/></div>
    <div className="goal-steps">
      {goal.steps.length ? goal.steps.map(step => <label key={step.id}>
        <input type="checkbox" checked={!!step.completedAt} disabled={busy} onChange={() => toggle(step.id)}/>
        <span>{step.title}</span>
      </label>) : <label><input type="checkbox" disabled={busy} checked={!!completed} onChange={() => toggle()}/>
        <span>Mark goal achieved</span></label>}
    </div>
    <form className="add-step" onSubmit={add}>
      <Plus size={18}/><input aria-label={'Add step to ' + goal.title} placeholder={completed ? 'Add a step to reopen' : 'Add a step'} maxLength={250} value={draft} onChange={e => setDraft(e.target.value)}/>
      <button disabled={busy || !draft.trim()}>Add</button>
    </form>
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
    <div className="heading flex items-center justify-between gap-3">
      <h1>My Goals</h1>
      {!first && <button className="primary" onClick={() => setEditing('new')}><Plus size={20}/>New goal</button>}
    </div>
    <div className="filters flex" role="group" aria-label="Goal views">
      <button aria-pressed={!history} onClick={() => setHistory(false)}><ListChecks size={19}/>Checklists</button>
      <button aria-pressed={history} onClick={() => setHistory(true)}><Trophy size={18}/>Achievements<span>{entries.length}</span></button>
    </div>
    {error && !editing && <p role="alert">{error}</p>}
    <div className="goal-layout">
      <div className="goal-list">
        {canFilter && <div className="goal-filters" role="group" aria-label="Filter goals">
          {[['all','All goals'],['active','In progress'],['done','Achieved']].map(([value, label]) =>
            <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
        </div>}
        {history ? <section className="glass goal-log">
          <h2>All achievements</h2>
          <History entries={entries}/>
        </section> : first ? <div className="glass first-goal">
          <h2><Target size={23}/>Set your first goal</h2>
          <GoalForm busy={busy} onSave={goal => void commit(undefined, goal)} remove={() => {}}/>
        </div> : !visible.length ? <div className="glass goal-card">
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
          <div className="goal-stats" aria-live="polite">
            <span><Target size={17}/><b>{active}</b> active {active === 1 ? 'goal' : 'goals'}</span>
            <span><CircleCheck size={17}/><b>{done}</b> {done === 1 ? 'step' : 'steps'} done</span>
          </div>
        </section>
        {!history && <section className="glass goal-log">
          <h2>Recent achievements</h2>
          <History entries={entries} recent/>
          {!!entries.length && <button className="all-wins" onClick={() => { setHistory(true); window.scrollTo(0,0) }}>View all<ArrowRight size={16}/></button>}
        </section>}
      </div>
    </div>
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
