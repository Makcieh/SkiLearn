import { useId, useState } from 'react'
import { artworkOptions, type Artwork, type Slope } from '../types/skilearn'

const tile = {
  w: '#fff7dc', r: '#f4523a', y: '#ffce46', b: '#338be3', g: '#26bf93', o: '#ff8a32',
}

function Cube() {
  return <g transform="translate(160 87) rotate(-10)" strokeLinejoin="round">
    {(['wyyrwrggw', 'gobrryogo', 'boywbgbbr'] as const).map((face, i) =>
      <g key={i} transform={['matrix(.85 -.43 .85 .43 -51 -26)', 'matrix(.85 .43 0 .97 -51 -26)', 'matrix(.85 -.43 0 .97 0 0)'][i]}>
        <rect width="60" height="60" rx="2" fill="#1b213f" stroke="#1b213f" strokeWidth="3"/>
        {face.split('').map((key, n) =>
          <g key={n} transform={`translate(${n%3 * 20 + 1.2} ${Math.floor(n/3) * 20 + 1.2})`}>
            <rect width="17.6" height="17.6" fill={tile[key as keyof typeof tile]} rx="2.6"/>
            <path d="M1 14V4Q1 1 4 1H15" fill="none" stroke="white" strokeWidth="1.4" opacity=".35"/>
          </g>)}
        <rect width="60" height="60" fill={['#fff3cd','#371642','#142663'][i]} opacity={[.12,.08,.22][i]}/>
      </g>)}
  </g>
}

function Blender() {
  return <g transform="translate(157 93) rotate(-8)">
    <path d="M-25 -30H-55C-67 -30 -66 -15 -55 -15H-32L-65 11C-75 19 -65 31 -55 24L-36 12C-35 36 -10 51 13 51C43 51 65 32 65 8C65 -10 57 -19 43 -30L7 -56C-3 -63 -13 -53 -4 -45L14 -30Z" fill="#f87d21"/>
    <path d="M-61 -26H18L-4 -45Q-14 -55 1 -58L42 -28Q61 -16 62 1Q45 -21 11 -21H-60Z" fill="#ffac3e"/>
    <path d="M-65 11 -32 -15H-19L-66 17Z" fill="#ffac3e"/>
    <ellipse cx="14" cy="9" rx="33" ry="27" fill="#fffbf1"/>
    <ellipse cx="14" cy="9" rx="22" ry="18" fill="#1869b5"/>
    <path d="M-6 5Q17 -9 34 9Q30 -6 15 -8Q-2 -8 -6 5" fill="#3192df"/>
  </g>
}

function Crane() {
  return <g transform="translate(160 99) rotate(-7)">
    <path fill="#d44f54" d="m-22 11-33-44-21 11 20-3 22 56 39 14z"/>
    <path fill="#ffb998" d="M-36 21-55-33l44 41 17 36z"/>
    <path fill="#fff0cf" d="m-76-22 21-11 3 6z"/>
    <path fill="#ffe4c3" d="m-34 4-11-67L13 7 4 43z"/>
    <path fill="#f4957f" d="M-45-63 2 21 4 43-20 8Z"/>
    <path fill="#f06b69" d="m4 44 81-60-86 27z"/>
    <path fill="#ffb291" d="M5 43 85-16 24 17Z"/>
    <path fill="#fff2cf" d="M-30 16 69-55 13 34 4 44Z"/>
    <path fill="#ffb08e" d="m-30 16 99-71-61 73-4 26z"/>
    <path fill="#ec7168" d="m-30 16 38 2-4 26z"/>
    <path fill="#de5553" d="m-30 16 27 10 7 18-39-13z"/>
  </g>
}

const palettes = {
  cube: ['#625991', '#ffac8b', '#ffe2aa', '#9a7599', '#685986', '#413b69'],
  blender: ['#377abb', '#91cee7', '#e8fbff', '#6097be', '#35679c', '#213e71'],
  crane: ['#b96783', '#ffb390', '#ffe5af', '#d18a83', '#a65871', '#683d63'],
  chess: ['#28315c','#856ab1','#ffd1a1','#717399','#514a77','#2c2a51'],
  coffee: ['#a44760','#f5a05f','#ffe7a6','#bd786b','#8b4f54','#512f40'],
  design: ['#5741a1','#ef809a','#ffdfbc','#a66ca4','#764f8c','#423363'],
  code: ['#1b426b','#4faca5','#cdfec4','#4185a1','#2c637f','#193758'],
  camera: ['#215486','#72c3d7','#ffd397','#567c9e','#3c5c81','#263e60'],
  camp: ['#173962','#369788','#fff4ac','#33738a','#245975','#183855'],
  flag: ['#347c8f', '#93d8ca', '#fdf0c9', '#639eab', '#3e7388', '#214664'],
}

type Art = keyof typeof palettes
export const labels: Record<Artwork,string> = {
  auto:'Auto', thumbnail:'YouTube', cube:'Cube', blender:'Blender', crane:'Origami',
  flag:'Summit', camp:'Camping', chess:'Chess', coffee:'Coffee', design:'Palette', code:'Code', camera:'Camera',
}
function automatic(title: string): Art {
  if (/chess|gambit|grandmaster/i.test(title)) return 'chess'
  if (/design|ui.?ux|sketch|paint|artwork|draw|figma/i.test(title)) return 'design'
  if (/coffee|espresso|latte|bake|cook/i.test(title)) return 'coffee'
  if (/blender|3d model/i.test(title)) return 'blender'
  if (/code|python|javascript|react|html|programming/i.test(title)) return 'code'
  if (/hike|hiking|camp|outdoor|climb/i.test(title)) return 'camp'
  if (/photo|camera|film|editing/i.test(title)) return 'camera'
  if (/origami|fold|paper/i.test(title)) return 'crane'
  if (/cube|cubing|rubik/i.test(title)) return 'cube'
  const pool: Art[] = ['flag','camp','camera','coffee','design','crane','chess','cube','code']
  const hash = Array.from(title).reduce((n,c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0)
  return pool[hash % pool.length]
}

function IconArt({ kind }: {kind: Art}) {
  switch (kind) {
    case 'cube': return <Cube/>
    case 'blender': return <Blender/>
    case 'crane': return <Crane/>
    case 'chess': return <g transform="translate(160 91) rotate(8)">
      <path fill="#fff1d7" d="M-38-51h19v14h10v-14H9v14h10v-14h19v32l-14 9 4 37 13 10v14h-82V37l13-10 4-37-14-9Z"/>
      <path fill="#bd95a2" d="M10-14 25-15l3 41 12 12H6l7-10Zm-51 56h82v9h-82Z"/>
      <path fill="#e4ba90" d="M-38-22h76l-13 11h-50Z"/>
      <path stroke="#694663" strokeWidth="5" d="M-31 27h62m-59-39h56m-69 51h82"/>
      <path fill="#ffb74a" d="m0-5 9 10-9 11-9-11Z"/>
    </g>
    case 'coffee': return <g transform="translate(157 98)">
      <ellipse cy="40" rx="68" ry="11" fill="#944859"/><ellipse cy="35" rx="69" ry="11" fill="#ffe3b6"/>
      <ellipse cx="47" cy="2" rx="18" ry="16" fill="none" stroke="#ffe5b7" strokeWidth="10"/>
      <path d="M-47-17Q-41 41 0 39T47-17Z" fill="#ffce89"/>
      <path d="M-41-13Q-38 24 3 29L-2 39Q-43 36-47-17Z" fill="#f09261"/>
      <ellipse cy="-17" rx="47" ry="17" fill="#fff0cf"/><ellipse cy="-16" rx="41" ry="13" fill="#8c4433"/>
      <path d="M0-5C-57-28-8-29 0-18 8-29 57-28 0-5" fill="#ffe9c4"/>
      <path d="M-11-39q-10-6 0-15t0-13m18 28q-8-5 0-12t1-10" stroke="#fff3da" strokeWidth="4" strokeLinecap="round" fill="none"/>
    </g>
    case 'camera': return <g transform="translate(160 92) rotate(-9)">
      <path fill="#1a3459" d="M-29-31l9-16h40l9 16M-51-37h20v12h-20Z"/>
      <rect x="-62" y="-33" width="124" height="78" rx="12" fill="#182c49"/>
      <rect x="-62" y="-33" width="124" height="25" rx="8" fill="#ffe4b4"/>
      <path fill="#ec935a" d="M-62-10H62v43H-62Z"/>
      <circle cy="5" r="34" fill="#fff0cb"/><circle cy="5" r="29" fill="#182a47"/>
      <circle cy="5" r="21" fill="#2d6782"/><circle cy="5" r="12" fill="#193857"/>
      <circle cx="-8" cy="-4" r="6" fill="#a0ecff"/><circle cx="48" cy="-20" r="5" fill="#fa6553"/>
    </g>
    case 'code': return <g transform="translate(160 94) rotate(-5)">
      <rect x="-58" y="-47" width="116" height="84" rx="9" fill="#ffe1aa"/>
      <rect x="-52" y="-41" width="104" height="71" rx="4" fill="#162d50"/>
      <path d="M-73 35H73l-9 10H-64Z" fill="#fff0d2"/>
      <path d="m-19-18-15 13 15 13m38-26 15 13-15 13" fill="none" stroke="#64dbca" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M6-24-6 14" stroke="#ffbc65" strokeWidth="7" strokeLinecap="round"/>
    </g>
    case 'design': return <g transform="translate(155 91) rotate(-14)">
      <path fill="#ffda9d" fillRule="evenodd" d="M-2-49C-77-50-83 42-17 50 30 55-3 18 33 20 92 22 66-49-2-49M26-5a8 8 0 1 0 .1 0"/>
      {['#e95a62','#ff9635','#34968c','#3672ce','#8653a9'].map((fill,i) => <circle key={i} fill={fill} r="10" cy="-31" transform={`rotate(${42-i*43}) translate(0 ${i===3?-11:0})`}/>)}
      <g transform="translate(42) rotate(48)"><path fill="#3c3866" d="M-3-75h6l4 87H-7Z"/><path d="M-7 7H7v16H-7Z" fill="#fff0cb"/><path d="M-7 22Q-24 43-6 57Q-11 47 2 42Q18 36 7 22Z" fill="#f16a69"/></g>
    </g>
    case 'camp': return <g transform="translate(158 94)">
      <path d="M-69 44-21-39 26 44Z" fill="#ffdfa1"/>
      <path d="M-21-39 33-30 73 37 26 44Z" fill="#fa884c"/>
      <path d="M-21-39 33-30 56 9-14-26Z" fill="#ffad53"/>
      <path d="M-46 44-21-7 3 44Z" fill="#512b50"/>
      <path d="M-21-7-38 44H-55Z" fill="#ec8850"/>
      <path d="m-76 42 60-90m-11 0 56 94" stroke="#47334a" strokeWidth="4" strokeLinecap="round"/>
      <path d="m24-9 17 3 10 18-17-1Z" fill="#ffdf78"/>
    </g>
    case 'flag': return <g transform="translate(162 56)">
      <path d="M0 69V0" stroke="#233b50" strokeWidth="4"/>
      <path d="M2 0 54 14 2 29Z" fill="#ffb358"/>
      <path d="M-56 91 0 55 56 91Z" fill="#fff5d9"/>
    </g>
  }
}

export function Illustration({ kind }: { kind: Art }) {
  const uid = useId()
  const [top, sky, light, far, mid, front] = palettes[kind]
  return <svg className="cover-art" viewBox="0 0 320 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id={uid} x2="0" y2="1">
        <stop stopColor={top}/><stop offset=".68" stopColor={sky}/><stop offset="1" stopColor={light}/>
      </linearGradient>
      <path id={uid+'tree'} d="M0-43 5-24 3-25 8-12 5-14 11 0H-11L-5-14-8-12-3-25-5-24Z"/>
    </defs>
    <rect width="320" height="176" fill={`url(#${uid})`}/>
    <g fill={light}>
      <circle cx={kind === 'crane' ? 89 : 239} cy={kind === 'blender' ? 88 : 66} r={kind === 'crane' ? 25 : 16} opacity=".85"/>
      <path opacity=".6" d="M0 80l65-8 43 7 18 4H0zm320-25-46 4-9 4-52 5h107zm-4 36-27-4-22 7-65 4h118z"/>
      {Array.from({length: 25}, (_, i) => <circle key={i} cx={(i*67)%320} cy={(i*i*17)%98} r={i%3 ? .65 : 1.2}/>)}
    </g>
    <g transform={kind === 'crane' ? 'translate(320) scale(-1 1)' : undefined}>
      <path fill={far} d="M0 105 63 83 104 117 151 106 209 123 273 77 320 106V176H0Z"/>
      <path fill={light} d="m215 120 58-43 47 29-30-9-17-15-8 18-6-4-13 16 2-10zM24 97l39-14 41 34-41-30-6 11-3-6z"/>
      <path fill={mid} d="M0 72 45 118 78 107 163 157 219 131 233 136 320 85V176H0Z"/>
      <path fill={far} d="m0 72 45 46-17-7-9-11-7 4zm320 13-64 38 34-13-1 7 21-19z"/>
      <path fill={front} d="M0 120Q46 151 165 166T320 123V176H0Z"/>
      <g fill={front}>
        {Array.from({length: 35}, (_, i) => {
          const x = i * 9.8
          const scale = (1 + Math.cos(i*5) * .45) * Math.pow(Math.abs(160-x)/145,1.7)
          return <use key={i} href={'#'+uid+'tree'} transform={`translate(${x} ${175-scale*19}) scale(${scale})`}/>
        })}
      </g>
    </g>
    <g className="object-art"><IconArt kind={kind}/></g>
  </svg>
}


function Preview({ art, title, youtubeId }: {art: Artwork, title: string, youtubeId?: string}) {
  const [failed, setFailed] = useState('')
  if (art === 'thumbnail' && youtubeId && failed !== youtubeId) return <img alt="" className="cover-art"
    referrerPolicy="no-referrer" src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
    onError={() => setFailed(youtubeId)} onLoad={e => { if (e.currentTarget.naturalWidth <= 120) setFailed(youtubeId) }}/>
  return <Illustration kind={art === 'auto' || art === 'thumbnail' ? automatic(title) : art}/>
}

export function coverVideo(slope: Slope) {
  return slope.videos[slope.activeVideoIndex]?.youtubeId || slope.videos.find(v => v.youtubeId)?.youtubeId
}

export function Cover({ slope }: { slope: Slope }) {
  return <Preview art={slope.artwork ?? 'auto'} title={slope.title} youtubeId={coverVideo(slope)}/>
}

export function ArtPicker({ title, youtubeId, value, choose, expanded = false }: {
  title: string, youtubeId?: string, value: Artwork, choose: (art: Artwork) => void, expanded?: boolean
}) {
  const options = <div className="art-options" role="group" aria-label="Cover choices">
    {artworkOptions.filter(a => a !== 'thumbnail' || youtubeId).map(a =>
      <button type="button" key={a} aria-pressed={value === a} onClick={() => choose(a)}>
        <span><Preview art={a} title={title} youtubeId={youtubeId}/></span>{labels[a]}
      </button>)}
  </div>
  if (expanded) return options
  return <details className="art-picker">
    <summary><span><Preview art={value} title={title} youtubeId={youtubeId}/></span>Cover art <b>{labels[value]}</b></summary>
    {options}
  </details>
}
