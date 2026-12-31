import { useId, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, HardDrive, ListChecks, Sparkles } from 'lucide-react'
import './onboarding.css'

const stops = [
  { heading: 'Welcome to SkiLearn', sky: ['#5b5694', '#f39c8d', '#ffda9a'], ridge: '#68618e', trees: '#302f58' },
  { heading: 'Check off each step', sky: ['#3073ab', '#90cadf', '#e4faf8'], ridge: '#4e80a3', trees: '#1a3d63' },
  { heading: 'See what you’ve achieved', sky: ['#142342', '#317084', '#88ddbf'], ridge: '#335573', trees: '#142541' },
]

export function TourScene({ step }: { step: number }) {
  const uid = useId()
  const { sky, ridge, trees } = stops[step]
  return <svg className="tour-scene" viewBox="0 0 480 184" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id={uid + '-sky'} x2="0" y2="1">
        <stop stopColor={sky[0]}/><stop offset=".7" stopColor={sky[1]}/><stop offset="1" stopColor={sky[2]}/>
      </linearGradient>
      <path id={uid + '-fir'} d="M0 0l-12 0 7-15-5 2 7-15-4 2 7-21 7 21-4-2 7 15-5-2 7 15z"/>
    </defs>
    <path fill={`url(#${uid}-sky)`} d="M0 0h480v184H0z"/>
    <g fill="#fff2c9" transform={step === 2 ? 'translate(136 48)' : 'translate(304 73)'}>
      <circle r="46" opacity=".08"/><circle r="34" opacity=".16"/><circle r={step === 2 ? 17 : 25}/>
    </g>
    {Array.from({length: 43}, (_,n) => <circle key={n} fill="white" opacity=".75"
      cx={(n*139)%480} cy={(n*n*7+13)%128} r={n%3 ? .7 : 1.35}/>)}
    <path fill={ridge} opacity=".55" d="M0 108 65 55 161 126 240 72 301 118 365 51 480 112V184H0z"/>
    <path fill={ridge} d="M0 130 59 99 100 115 179 41 298 134 337 103 362 115 423 70 480 116V184H0z"/>
    <path fill="#fffaef" opacity=".9" d="m123 94 56-53 65 51-43-19 4 11-27-21-19 20 1-11zm257 9 43-33 39 32-34-17-3 8-7-11z"/>
    <path fill={trees} opacity=".65" d="M0 90q60 23 123 29t126 35q104-41 231-59v89H0z"/>
    <path fill="#dae8ff" d="M0 119q96 12 191 34t289-32v63H0z"/>
    <path fill="#afbfe1" d="M0 152q122-3 218 32H0zm480-21q-85 4-203 53h203z"/>
    {step === 0 && <g stroke={trees} strokeWidth="3">
      <path d="M-8 64Q135 111 490 -18M215 57v12l-10 9v7" fill="none"/>
      <rect x="180" y="83" width="55" height="46" rx="13" fill="#ffab4e"/>
      <path fill={trees} stroke="none" d="M190 91h15v19h-19zm20 0h15l4 19h-19z"/>
      <path stroke="#ffe7aa" d="M188 117h39"/>
    </g>}
    {step === 1 && <>
      <path d="M120 139q122 29 144 11t91-11" stroke="#536f97" strokeWidth="2.5" strokeDasharray="5 6" fill="none"/>
      {[120,225,355].map((x,i) => <g key={x} transform={`translate(${x} ${i === 1 ? 158 : 139})`}>
        <path d="M0 0v-51" stroke={trees} strokeWidth="4"/><path fill={i===1 ? '#ffae42' : '#f66951'} d="M2-49l36 12-36 12z"/>
      </g>)}
    </>}
    {step === 2 && <g transform="translate(206 110)">
      <path stroke="#faf4e8" opacity=".54" fill="none" strokeWidth="5" strokeLinecap="round" d="M56-13q-13-9-1-18t-7-18"/>
      <path fill="#402e48" d="M0 42V6l31-22L62 6v36zM50-7v-11h10V2z"/>
      <path d="M-8 10 31-20 70 10" fill="none" stroke="#fff8dc" strokeWidth="8" strokeLinejoin="round"/>
      <circle cx="31" cy="21" r="36" fill="#ffb45c" opacity=".15"/>
      <path fill="#ffcc74" d="M11 13h13v14H11zm28 0h13v14H39zM27 28h9v14h-9z"/>
    </g>}
    <g fill={trees}>
      {Array.from({length: 24}, (_,n) => {
        const x = n % 2 ? n*4 : 480-n*4
        return <use key={x} href={'#' + uid + '-fir'} transform={`translate(${x} ${163+n}) scale(${(29-n)/15 + (n%3)*.25})`}/>
      })}
      <path d="M0 158q72 3 130 26H0zm480-5q-81 9-131 31h131z"/>
    </g>
  </svg>
}

function ChecklistPreview() {
  const [done, setDone] = useState(false)
  return <div className="tour-demo">
    <button type="button" aria-pressed={done} onClick={() => setDone(!done)}>
      <ListChecks size={17}/>{done ? 'Step complete' : 'Check off a step'}
    </button>
    <div className="tour-timeline">
      <div className="tour-track"><span style={{ width: done ? '50%' : '0%' }}/></div>
      <div>{done ? 1 : 0} of 2 steps</div>
    </div>
  </div>
}

export function Onboarding({ replay, close }: { replay: boolean, close: () => void }) {
  const [step, setStep] = useState(0)
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const last = step === stops.length - 1

  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  useLayoutEffect(() => {
    ref.current!.scrollTop = 0
    title.current!.focus({preventScroll: true})
  }, [step])

  return <dialog className="tour glass" ref={ref} aria-labelledby="tour-title" aria-describedby="tour-copy"
    onCancel={event => { event.preventDefault(); close() }}>
    <TourScene step={step}/>
    <button className="tour-skip" onClick={close}>Skip tour</button>
    <div className="tour-body">
      <div className="tour-position">
        <span>Step {step + 1} of {stops.length}</span>
        <div aria-hidden="true">{stops.map((stop, i) =>
          <i key={stop.heading} className={i === step ? 'current-stop' : ''}/>)}</div>
      </div>
      <h2 id="tour-title" tabIndex={-1} ref={title}>{stops[step].heading}</h2>
      <div id="tour-copy">
        {step === 0 && <p>Start with a <strong>goal</strong> you care about, like launching a portfolio. Add a checklist and an optional target date.</p>}
        {step === 1 && <p>Try checking off a step below. Finish your checklist to reach your goal, or mark a single goal achieved in one tap.</p>}
        {step === 2 && <p>Open <strong>Goals → Achievements</strong> to look back at the goals, checklist steps and practice checkpoints you’ve finished.</p>}
      </div>
      {step === 0 && <div className="tour-tip"><Sparkles size={20}/><span>Goals work offline. For guided practice, open Slopes. Keep ideas and notes in Lodge.</span></div>}
      {step === 1 && <ChecklistPreview/>}
      {step === 2 && <div className="tour-tip"><HardDrive size={20}/><span>Your progress stays in this browser. Export a backup in <strong>Basecamp</strong> to take it with you.</span></div>}
      <div className="tour-actions">
        {step > 0 && <button className="secondary" onClick={() => setStep(step-1)}><ArrowLeft size={17}/>Back</button>}
        <button className="primary" onClick={() => last ? close() : setStep(step+1)}>
          {last ? replay ? 'Finish tour' : 'Explore goals' : 'Next'}
          {last && replay ? <Check size={18}/> : <ArrowRight size={18}/>}
        </button>
      </div>
    </div>
  </dialog>
}
