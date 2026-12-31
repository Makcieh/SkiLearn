import { useRef, useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, Check, CircleCheck, ListChecks, Plus, Target, Trash2, X } from 'lucide-react'
import { localId } from '../slopes'
import { CoverButton } from './GoalCover'
import type { Goal, GoalCover, GoalStep } from '../types/skilearn'
import { StarterPlans, type Plan } from './GoalPanels'

function freshStep(title = ''): GoalStep {
  return { id: localId(), title, updatedAt: new Date().toISOString() }
}

export function GoalForm({ goal, first, busy, onSave, remove }: {
  goal?: Goal, first?: boolean, busy: boolean, onSave: (goal: Goal) => void, remove?: () => void
}) {
  const [cover, setCover] = useState<GoalCover | undefined>(goal?.cover)
  const [planArt, setPlanArt] = useState<GoalCover>('flag')
  const [steps, setSteps] = useState(() => goal?.steps.length ? goal.steps : [freshStep()])
  const [title, setTitle] = useState(goal?.title ?? '')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<Plan>()
  const titleInput = useRef<HTMLInputElement>(null)
  const choices = useRef<HTMLDetailsElement>(null)

  function load(plan: Plan) {
    setPending(undefined)
    setError('')
    setPlanArt(plan.art)
    setTitle(plan.title)
    setSteps(plan.steps.map(freshStep))
    titleInput.current?.focus()
    titleInput.current?.select()
  }

  function pick(plan: Plan) {
    if (choices.current) choices.current.open = false
    if (!title.trim() && steps.every(s => !s.title.trim())) return load(plan)
    setPending(plan)
    requestAnimationFrame(() => document.getElementById('replace-plan')?.focus())
  }

  function focusStep(id: string) {
    requestAnimationFrame(() => document.getElementById('goal-step-' + id)?.focus())
  }

  function insert(index: number) {
    const step = freshStep()
    setSteps([...steps.slice(0,index), step, ...steps.slice(index)])
    focusStep(step.id)
  }

  function update(index: number, text: string) {
    const lines = text.split(/\r?\n/)
    const row = { ...steps[index], title: lines[0], updatedAt: new Date().toISOString() }
    const added = lines.slice(1).filter(s => s.trim()).map(s => freshStep(s.trim()))
    setSteps([...steps.slice(0,index), row, ...added, ...steps.slice(index + 1)])
    if (added.length) focusStep(added[added.length - 1].id)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const date = new FormData(event.currentTarget).get('target')
    if (!title.trim()) {
      titleInput.current?.focus()
      return setError('Enter your goal.')
    }
    if (steps.some(step => !step.title.trim() && goal?.steps.some(s => s.id === step.id))) {
      return setError('Name the empty step or remove it.')
    }
    if (steps.some(s => s.title.trim().length > 250)) return setError('Keep each step to 250 characters or fewer.')
    const now = new Date().toISOString()
    const checklist = steps.filter(s => s.title.trim()).map(s => ({ ...s, title: s.title.trim() }))
    onSave({ cover: cover ?? planArt, id: goal?.id ?? localId(), title: title.trim(), targetDate: date ? String(date) : undefined,
      createdAt: goal?.createdAt ?? now, updatedAt: now, steps: checklist,
      completedAt: checklist.length ? undefined : goal?.completedAt })
  }
  return <>
    <div className={first ? 'glass first-goal' : 'goal-editor'}>
      {first && <h2><Target size={23}/>Set your first goal</h2>}
      {!goal && <details className="template-picker" ref={choices}>
        <summary>Browse templates</summary>
        <StarterPlans usePlan={pick}/>
      </details>}
      {pending && <div className="replace-plan">
        <p>Replace your draft with “{pending.title}”?</p>
        <button className="accent" id="replace-plan" onClick={() => load(pending)}>Use template</button>
        <button onClick={() => setPending(undefined)}>Keep draft</button>
      </div>}
      <form className="goal-form" onSubmit={submit} onChange={() => { setError(''); setPending(undefined) }}>
        <div className="goal-intro">
          <label>What do you want to achieve?
            <input name="goal" ref={titleInput} required maxLength={150} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Run my first 5K"/>
          </label>
          <div className="goal-cover-field">Cover
            <CoverButton cover={cover ?? planArt} disabled={busy} apply={async next => { setCover(next); return true }}/>
          </div>
        </div>
        <fieldset>
          <legend><ListChecks size={18}/>Checklist <span>Optional</span></legend>
          {steps.map((step, index) => <div className="step-edit" key={step.id}>
            {step.completedAt ? <CircleCheck size={18} aria-label="Done"/> : <span>{index+1}</span>}
            <textarea id={'goal-step-' + step.id} rows={1}
              aria-label={first || !goal ? `Checklist · Step ${index + 1}` : `Step ${index + 1}`}
              value={step.title} placeholder={index ? 'Next step' : 'Add a step or paste a list'}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  insert(index + 1)
                }
              }} onChange={e => update(index, e.target.value)}/>
            <button type="button" aria-label={'Remove step ' + (step.title || (index+1))} onClick={() => {
              const next = steps.filter(s => s.id !== step.id)
              setSteps(next)
              if (next.length) focusStep(next[Math.min(index, next.length - 1)].id)
              else document.getElementById('another-step')?.focus()
            }}><X size={17}/></button>
          </div>)}
          <button type="button" className="another-step" id="another-step" onClick={() => insert(steps.length)}>
            <Plus size={17}/>Add {steps.length ? 'another' : 'a'} step
          </button>
        </fieldset>
        <label className="goal-target"><span><CalendarDays size={17}/>Target date <small>Optional</small></span>
          <input type="date" name="target" min="0001-01-01" max="9999-12-31" defaultValue={goal?.targetDate}/>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{goal ? <><Check size={18}/>Save changes</> : <>Create goal<ArrowRight size={18}/></>}</button>
        {goal && <button type="button" className="remove-goal" disabled={busy} onClick={remove}><Trash2 size={16}/>Delete goal</button>}
      </form>
    </div>
    {first && <StarterPlans usePlan={pick}/>}
  </>
}
