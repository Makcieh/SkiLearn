import { useId } from 'react'
import type { Slope } from '../types/skilearn'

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
  custom: ['#347c8f', '#93d8ca', '#fdf0c9', '#639eab', '#3e7388', '#214664'],
}

export function Cover({ slope }: { slope: Slope }) {
  const uid = useId()
  const kind = slope.id === 'cube' || slope.id === 'blender' || slope.id === 'crane' ? slope.id : 'custom'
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
    <g className="object-art">
      {kind === 'cube' ? <Cube/> : kind === 'blender' ? <Blender/> : kind === 'crane' ? <Crane/> :
        <g transform="translate(162 56)">
          <path d="M0 69V0" stroke="#233b50" strokeWidth="4"/>
          <path d="M2 0 54 14 2 29Z" fill="#ffb358"/>
          <path d="M-56 91 0 55 56 91Z" fill="#fff5d9"/>
        </g>}
    </g>
  </svg>
}
