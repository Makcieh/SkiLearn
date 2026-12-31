import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, CloudSun, Compass, House, LaptopMinimalCheck, Map as MapIcon, MountainSnow, TentTree, Target } from 'lucide-react'
import type { Library, LodgeNote, PracticeTarget, Slope } from './types/skilearn'
import { skies, useSky, type Sky, type Theme } from './sky'
import { storageService } from './services/storageService'
import { version } from '../package.json'
import { Onboarding } from './components/Onboarding'
import { Landscape } from './components/Landscape'
import { DeleteSlope } from './components/DeleteSlope'
import { Goals } from './components/Goals'
import { Slopes } from './components/Slopes'
import { Practice } from './components/Practice'
import { Lodge, NoteDialog, SparkButton } from './components/Lodge'
import { LiftSettings } from './components/SkiLift'
import { Discover } from './components/Discover'
import { CoachSettings, type Engine } from './components/CoachSettings'
import { useCharting } from './useCharting'
import './styles.css'
import './coach.css'
import './lodge.css'
import { BackupPanel } from './components/BackupPanel'
import './basecamp.css'
import './goals.css'

const tabs = { Goals: Target, Slopes: MountainSnow, Lodge: House, Discover: Compass, Basecamp: TentTree }
type Tab = keyof typeof tabs
const tabNames = Object.keys(tabs) as Tab[]

function Navigation({ current, navigate }: { current: Tab, navigate: (tab: Tab) => void }) {
  return <aside>
    <button className="brand" onClick={() => { navigate('Goals'); window.scrollTo(0, 0) }}><img src="/peak.svg" alt=""/>SkiLearn</button>
    <nav aria-label="Main">
      {tabNames.map(tab => {
        const Icon = tabs[tab]
        return <button key={tab} aria-current={current === tab ? 'page' : undefined} onClick={() => navigate(tab)}>
          <Icon size={22} strokeWidth={1.85}/>{tab}
        </button>
      })}
    </nav>
    <div className="saved"><LaptopMinimalCheck size={18}/>Saved locally</div>
  </aside>
}

type PickerProps = { selected: Theme, choose: (theme: Theme) => void }

function SkyOptions({ selected, choose }: PickerProps) {
  return <div className="sky-options">
    {(Object.keys(skies) as Theme[]).map(theme => {
      const { label, icon: Icon } = skies[theme]
      return <button key={theme} aria-pressed={theme === selected} onClick={() => choose(theme)}>
        <span className="swatch" data-sky={theme}><Icon size={19}/></span>
        {label}{selected === theme && <Check className="ml-auto accent" size={18}/>}
      </button>
    })}
  </div>
}

function SkyButton({ resolved, selected, choose }: PickerProps & { resolved: Sky }) {
  const { icon: Icon, label } = skies[resolved]
  return <>
    <button className="sky-button" popoverTarget="sky-picker" aria-label={'Sky theme, '+ label}>
      <Icon size={21}/>{label}<ChevronDown size={16}/>
    </button>
    <div className="glass" popover="auto" id="sky-picker">
      <SkyOptions selected={selected} choose={theme => {
        document.getElementById('sky-picker')?.hidePopover()
        choose(theme)
      }}/>
    </div>
  </>
}

export default function App() {
  const [library, setLibrary] = useState<Library>()
  const current = useRef(new Map<string, Slope>())
  const charting = useCharting(current.current, change)
  const [failed, setFailed] = useState(false)
  const [warning, setWarning] = useState('')
  const [tab, setTab] = useState<Tab>(() => location.hash === '#slopes' || location.pathname === '/slopes' ? 'Slopes' : 'Goals')
  const [practiceLocation, setPractice] = useState<{ id: string, target?: PracticeTarget }>()
  const practice = library?.slopes.find(s => s.id === practiceLocation?.id)
  const [revision, setRevision] = useState(0)
  const [tour, setTour] = useState<'welcome' | 'replay'>()
  const [deleteId, setDeleteId] = useState<string>()
  const deleting = library?.slopes.find(s => s.id === deleteId)
  const [capture, setCapture] = useState(false)
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (!feedback) return
    const timer = window.setTimeout(() => setFeedback(''), 2600)
    return () => window.clearTimeout(timer)
  }, [feedback])
  const selected = library?.settings.skyTheme ?? 'auto'
  const sky = useSky(selected)
  useEffect(() => {
    let active = true
    Promise.all([storageService.load(), storageService.needsTour()]).then(([data, welcome]) => {
      if (!active) return
      if (welcome) setTour('welcome')
      data.slopes.forEach(s => current.current.set(s.id, s))
      setLibrary(data)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = (practice?.title ?? (tab === 'Slopes' ? 'My Slopes' : tab)) + ' · SkiLearn'
  }, [tab, practice?.title])

  function closeTour() {
    setTour(undefined)
    if (tour === 'welcome') {
      storageService.dismissTour().catch(() => setWarning('Couldn’t save the tour preference. It may appear again next time.'))
    }
  }

  function navigate(next: Tab) {
    setPractice(undefined)
    if (next === 'Goals' || next === 'Slopes') {
      history.replaceState(null, '', next === 'Goals' ? '/' : '/#slopes')
    }
    setTab(next)
  }

  async function saveEngine(patch: Engine) {
    if (!library) return
    const settings = { ...library.settings, ...patch }
    await storageService.saveSettings(settings)
    setLibrary(prev => prev && { ...prev, settings })
  }

  async function choose(theme: Theme) {
    if (!library) return
    const settings = { ...library.settings, skyTheme: theme }
    setWarning('')
    try {
      await storageService.saveSettings(settings)
      setLibrary(prev => prev && { ...prev, settings })
    } catch {
      setWarning('Couldn’t save your theme. Check your browser storage.')
    }
  }

  async function deleteSlope(id: string) {
    const original = current.current.get(id)
    // Stop pending video and topic jobs from applying after confirmation.
    current.current.delete(id)
    try {
      const changed = await storageService.deleteSlope(id)
      setLibrary(prev => prev && {
        ...prev, slopes: prev.slopes.filter(s => s.id !== id),
        notes: prev.notes.map(note => changed.get(note.id) ?? note),
      })
      if (practiceLocation?.id === id) navigate('Slopes')
      setDeleteId(undefined)
      setFeedback('Slope deleted')
    } catch (err) {
      if (original) current.current.set(id, original)
      throw err
    }
  }

  function change(updated: Slope) {
    if (!current.current.has(updated.id)) return
    const slope = { ...updated, updatedAt: new Date().toISOString() }
    current.current.set(slope.id, slope)
    setLibrary(prev => prev && { ...prev, slopes: prev.slopes.map(s => s.id === slope.id ? slope : s) })
    storageService.saveSlope(slope).catch(() => {
      setWarning('Couldn’t save your last practice change. Check browser storage before leaving.')
    })
  }

  async function saveNote(updated: LodgeNote) {
    const note = { ...updated, updatedAt: new Date().toISOString() }
    await storageService.saveNote(note)
    setLibrary(prev => prev && { ...prev, notes: prev.notes.some(n => n.id === note.id)
      ? prev.notes.map(n => n.id === note.id ? note : n) : [note, ...prev.notes] })
    if (note.type === 'spark' || library?.notes.some(n => n.id === note.id)) setFeedback('Saved to Lodge')
  }

  async function removeNote(id: string) {
    await storageService.deleteNote(id)
    setLibrary(prev => prev && { ...prev, notes: prev.notes.filter(n => n.id !== id) })
    setFeedback('Note deleted')
  }

  function open(slope: Slope, target?: PracticeTarget) {
    const index = slope.videos.findIndex(v => v.id === target?.videoId)
    if (index >= 0 && index !== slope.activeVideoIndex) change({ ...slope, activeVideoIndex: index })
    else if (slope !== current.current.get(slope.id)) change(slope)
    navigate('Slopes')
    setPractice({ id: slope.id, target })
  }

  async function create(slope: Slope, notes?: string, queries?: string[]) {
    await storageService.saveSlope(slope, true)
    current.current.set(slope.id, slope)
    setLibrary(prev => prev && { ...prev, slopes: [slope, ...prev.slopes] })
    open(slope)
    if (!slope.videos.length && library) void charting.topic(slope, library.settings, notes, queries)
  }

  return <div data-sky={sky} className="app">
    <Landscape/>
    {!library ? <div className="grid min-h-dvh place-items-center">
      {failed ? <div role="alert" className="glass panel">Allow site storage to open SkiLearn.
        <button className="primary mt-4" onClick={() => location.reload()}>Try again</button></div> :
        <MountainSnow size={36} aria-label="Loading slopes"/>}
    </div> : <>
      <Navigation current={tab} navigate={navigate}/>
      <main className={practice ? 'practice-page' : undefined}>
        <header><SkyButton resolved={sky} selected={selected} choose={choose}/></header>
        {warning && <p role="alert">{warning}</p>}
        {practice ? <Practice requestDelete={setDeleteId} saveEngine={saveEngine} key={practice.id} slope={practice} capturing={capture} target={practiceLocation?.target} settings={library.settings} charting={charting} change={change} saveNote={saveNote} back={() => navigate('Slopes')}/> :
          tab === 'Goals' ? <Goals library={library} save={async (previous, next) => {
            const goals = await storageService.saveGoal(previous, next)
            setLibrary(prev => prev && { ...prev, goals })
          }}/> :
          tab === 'Slopes' ? <Slopes requestDelete={setDeleteId} slopes={library.slopes} settings={library.settings} open={open} create={create} change={change}/> :
          tab === 'Basecamp' ? <>
            <div className="camp-heading">
              <h1>Basecamp</h1>
              <button className="secondary" onClick={() => setTour('replay')}><MapIcon size={17}/>Replay tour</button>
            </div>
            <div className="camp-grid">
            <CoachSettings key={revision} settings={library.settings} save={saveEngine}/>
            <section className="glass panel skies-panel">
              <h2><CloudSun size={24}/>Sky theme</h2>
              <p className="muted">Automatic follows local time. Shuffle picks a new sky every 15 minutes. Choose a scene to keep it all day.</p>
              <SkyOptions selected={selected} choose={choose}/>
            </section>
            <BackupPanel library={library} pending={Object.values(charting.jobs).some(job => job.loading)}
              backedUp={lastBackupAt => setLibrary(prev => prev && { ...prev, settings: { ...prev.settings, lastBackupAt } })}
              restored={data => {
                current.current.clear()
                data.slopes.forEach(s => current.current.set(s.id, s))
                setLibrary(data)
                setRevision(n => n + 1)
                setWarning('')
              }}/>
            <LiftSettings slopes={library.slopes} test={s => { change(s); navigate('Slopes') }}/>
            </div>
            <p className="camp-version">SkiLearn v{version}</p>
          </> : tab === 'Lodge' ?
            <Lodge library={library} save={saveNote} remove={removeNote} create={create}
              jump={(slope, videoId, second) => open(slope, { videoId, second })}/> :
            <Discover library={library} create={create}/>}
      </main>
      {deleting && <DeleteSlope slope={deleting} remove={() => deleteSlope(deleting.id)} close={() => setDeleteId(undefined)}/>}
      {tour && <Onboarding replay={tour === 'replay'} close={closeTour}/>}
      <SparkButton capture={() => setCapture(true)}/>
      {capture && <NoteDialog slopes={library.slopes} defaultSlope={practice?.id}
        save={saveNote} remove={removeNote} close={() => setCapture(false)}/>}
      {feedback && <div className="toast" role="status"><Check size={17}/>{feedback}</div>}
    </>}
  </div>
}
