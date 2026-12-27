import { useState } from 'react'
import { Check, ChevronDown, CircleCheck, FlagTriangleRight, MessagesSquare, Pencil, Plus, Target } from 'lucide-react'
import { duration } from '../slopes'
import type { Checkpoint, RunChunk } from '../types/skilearn'
import { GateForm } from './PracticeForms'

export function Trail({ run, gate, select, save, chart, coach, topic }: {
  topic: boolean, run: RunChunk, gate?: Checkpoint, select: (gate: Checkpoint) => void,
  save: (gate: Checkpoint, practiced?: boolean) => void, chart: () => void, coach: () => void
}) {
  const [editing, setEditing] = useState(false)
  const done = run.checkpoints.filter(g => g.completed).length
  return <section className="trail glass">
    <div className="flex justify-between items-center gap-2">
      <h2>Checkpoint Trail</h2>
      <span className="accent font-bold text-sm">{done} / {run.checkpoints.length}</span>
    </div>
    {run.source && <p className="source-label">{run.source === 'demo' ? 'Demo · Sample checkpoints' : 'Charted with Gemini'}</p>}
    <div className="progress"><div style={{ width: (done / (run.checkpoints.length || 1)) * 100 + '%' }}/></div>
    {!gate && <div className="empty-run">
      <FlagTriangleRight size={32}/>
      <h3>{run.label}</h3>
      <p>{duration(run.startSec)} – {duration(run.endSec)}</p>
      <p>Chart your first checkpoint to start looping this run.</p>
    </div>}
    <ol>
      {run.checkpoints.map((item, index) => {
        const active = gate?.id === item.id
        return <li key={item.id} className={item.completed ? 'passed' : ''}>
          <span className="flag"><FlagTriangleRight size={20}/></span>
          <div className={'gate' + (active ? ' current' : '')}>
            <button className="gate-title" aria-expanded={active} onClick={() => {
              setEditing(false)
              select(item)
            }}>
              <span>
                <small>{String(index + 1).padStart(2, '0')}{!topic && <> · {duration(item.startSec)} – {duration(item.endSec)}</>}</small>
                <strong>{item.title}</strong>
              </span>
              {item.completed ? <CircleCheck className="accent" size={18}/> : <ChevronDown size={18}/>}
            </button>
            {active && <div className="gate-body">
              {!topic && (editing ? <GateForm gate={item} run={run} cancel={() => setEditing(false)} save={next => {
                save(next)
                select(next)
                setEditing(false)
              }}/> : <button className="edit-time" onClick={() => setEditing(true)}><Pencil size={13}/> Edit times</button>)}
              <p>{item.instructions}</p>
              {item.keyMoves && <span className="moves">{item.keyMoves}</span>}
              {item.gateCheckDrill && <div className="drill">
                <strong><Target size={15}/> Mini Gate Check</strong>
                {item.gateCheckDrill}
              </div>}
              <button className={'complete ' + (item.completed ? 'undo' : 'primary')} aria-pressed={item.completed}
                onClick={() => save({ ...item, completed: !item.completed,
                  completedAt: item.completed ? undefined : new Date().toISOString() }, true)}>
                <Check size={18}/>{item.completed ? 'Completed · Undo' : 'Mark Complete'}
              </button>
              <button className="coach" onClick={coach}><MessagesSquare size={17}/>I’m Stuck (AI Coach)</button>
            </div>}
          </div>
        </li>
      })}
    </ol>
    {!topic && <button className="chart" onClick={chart}><Plus size={17}/>{gate ? 'Add checkpoint' : 'Chart checkpoint'}</button>}
  </section>
}
