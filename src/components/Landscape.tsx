import { memo, useEffect, useRef } from 'react'

const noise = (n: number) => Math.abs(Math.sin(n * 65.32 + 36.13) * 4123.4) % 1

function Pines({ start, end, base, amount, height }: {
  start: number, end: number, base: (x: number) => number, amount: number, height: number
}) {
  return Array.from({ length: amount }, (_, i) => {
    const x = start + (end - start) * (i + noise(i)) / amount
    return <use key={i} href="#pine" transform={`translate(${x} ${base(x)}) scale(${height * (0.25 + noise(i + 10) * 0.85) / 100})`}/>
  })
}

function Cabin() {
  return <g transform="translate(1186 770)">
    <g fill="none" stroke="var(--snow)" opacity=".55" strokeLinecap="round">
      <path d="M39 -84q-7 -10 4 -17t-1 -18q-9 -8 2 -16" strokeWidth="4"/>
      <path d="M46 -147q8 -9 -4 -15" strokeWidth="3" opacity=".5"/>
    </g>
    <path d="M35 -52v-37h10v37M-61 0v-43l34-37h67l26 40V0" fill="#26314d"/>
    <path d="M-60 0v-41l32-35 31 37V0" fill="#403851"/>
    <path d="M-69 -38l40-47H45l30 44H4l-32-33-32 36z" fill="var(--snow)"/>
    <path d="M-28 -74l7-1 27 32h67l-2 6H1z" fill="var(--middle)"/>
    <path d="M-40 0v-31h20V0" fill="#1c243c"/>
    {[-50, -11, 17, 36, 55].map(x => <g key={x}>
      <circle cx={x} cy="-22" r="27" fill="url(#lantern)"/>
      <rect x={x-5} y="-29" width="10" height="15" rx="1" fill="#ffe498"/>
      <path d={`M${x} -29v15m-5-9h10`} stroke="#a35838"/>
    </g>)}
    <circle cx="-29" cy="-49" r="25" fill="url(#lantern)"/>
    <circle cx="-29" cy="-49" r="5" fill="#ffe799"/>
    <path d="M-59 -6q10-5 21 0t39 0t33 1t40 -3v12H-65z" fill="var(--snow)"/>
  </g>
}

export const Landscape = memo(function Landscape() {
  const scene = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)')
    const near = scene.current!.querySelector<SVGGElement>('.near')!
    const distant = scene.current!.querySelector<SVGGElement>('.distant')!
    let frame = 0
    let offset = 0
    function shift(event: PointerEvent) {
      if (!motion.matches) return
      offset = (event.clientX / innerWidth - .5) * 18
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        near.style.transform = 'translateX(' + offset + 'px)'
        distant.style.transform = 'translateX(' + offset * -.35 + 'px)'
      })
    }
    function reset() {
      cancelAnimationFrame(frame)
      frame = 0
      near.style.removeProperty('transform')
      distant.style.removeProperty('transform')
    }
    motion.addEventListener('change', reset)
    window.addEventListener('pointermove', shift, { passive: true })
    return () => {
      reset()
      motion.removeEventListener('change', reset)
      window.removeEventListener('pointermove', shift)
    }
  }, [])

  return <div className="scene" ref={scene} aria-hidden="true">
    <div className="northern-lights"/>
    <div className="sun-disc"/>
    <svg className="mountains" viewBox="0 0 1440 900" preserveAspectRatio="none">
      <defs>
        <radialGradient id="lantern">
          <stop stopColor="#ffb538" stopOpacity=".93"/>
          <stop offset="1" stopColor="#ff8e26" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id="ridge" x2="0" y2="1">
          <stop stopColor="var(--far)"/>
          <stop offset="1" stopColor="var(--mist)"/>
        </linearGradient>
        <path id="pine" d="M-2 0v-12l-20 3 13-21-10 4 12-22-8 3 10-20-6 3 11-38 11 38-6-3 10 20-8-3 12 22-10-4 13 21-20-3V0z"/>
        <g id="lift">
          <path d="M0 0v11l-6 7v5h12" stroke="currentColor" strokeWidth="3" fill="none"/>
          <rect x="-16" y="21" width="32" height="27" rx="7"/>
          <path d="M-12 26h10v11h-11zm14 0h10l1 11H2z" fill="var(--mist)" opacity=".82"/>
        </g>
      </defs>
      <g fill="var(--mist)" opacity=".45">
        <path d="m645 150 87-6 12-3 80 4 47 6zm240 28 44-7 14 2 24-4 108 10zm-840 26 145-9 40 5 92 5z"/>
        <path d="m1020 235 57-4 20-5 86 7 74 4zm-420 5 46-5 32 3 110 5z"/>
      </g>
      <g className="distant">
        <path fill="url(#ridge)" d="M-30 355 82 251 150 301 265 220 415 338 473 313 570 364 740 228 799 273 834 254 940 346 1010 295 1085 334 1199 259 1260 310 1400 201 1500 274V920H-30Z"/>
        <path fill="var(--snowcap)" d="m-18 347 100-96 68 50 115-81 123 98-67-29-28-27-13 6-15-32-52 68 9-31-73 54-62-57zm588 17 170-136 59 45 35-19 84 74-83-48-25 17-33-12-37-46-13 41-13-3-52 49 22-37zm486-46 29 16 114-75 61 51 140-109 100 73-80-39-20-21-41 81 6-39-90 81-76-64-10 28-13-6-71 52z"/>
        <path fill="var(--far)" opacity=".62" d="m740 239 37 46 33 12 25-17 79 56-87-31-44 41zm660-25 90 62v87l-56-37z"/>
      </g>
      <path fill="var(--middle)" d="M-20 284 81 364 150 325 240 411 310 365 432 437 567 420 711 490 840 393 866 404 1044 307 1190 436 1259 375 1294 396 1445 262V920H-20Z"/>
      <path fill="var(--far)" d="m1044 307-119 98 71-32-20 35 68-77 55 75-14-40 104 70zm400-45-150 134 88-46-14 35 76-62zM0 300l81 64 69-39 90 86-92-52-33 34z"/>
      <path fill="var(--valley)" d="M0 412Q426 540 601 589T980 564Q1190 510 1460 365V920H0Z"/>
      <g fill="var(--valley)">
        <Pines start={0} end={580} base={x=>434+x*.31} amount={110} height={61}/>
        <Pines start={1110} end={1460} base={x=>573-(x-1110)*.53} amount={120} height={72}/>
      </g>
      <g className="cable" color="var(--forest)" fill="currentColor">
        <path d="M686 380L947 288Q1190 200 1490 -16M692 383L978 289Q1190 218 1490 8" stroke="currentColor" strokeWidth="1.8" fill="none"/>
        <use href="#lift" transform="translate(1093 226) scale(.63)"/>
        <use href="#lift" transform="translate(1278 123) scale(.87)"/>
        <use href="#lift" transform="translate(1390 76) scale(1.06)"/>
      </g>
      <path fill="var(--middle)" d="M-20 522Q299 624 745 671T1470 493V910H-20Z"/>
      <path fill="var(--valley)" d="M0 573Q456 675 800 697T1470 511V910H0Z"/>
      <g className="near">
        <g fill="var(--forest)">
          <path d="M-30 555Q282 635 584 718L944 753Q1235 710 1470 530V920H-30Z"/>
          <Pines start={-20} end={615} base={x=>565+x*.29} amount={150} height={110}/>
          <Pines start={830} end={1470} base={x=>779-0.00058*(x-830)**2} amount={145} height={94}/>
        </g>
        <path fill="var(--snow)" d="M-30 579Q365 749 771 754Q1133 772 1480 596V920H-30Z"/>
        <path fill="var(--far)" d="M-40 617Q334 774 845 769L722 804Q328 834-40 773Z"/>
        <path fill="var(--middle)" d="M-40 661Q375 823 850 789Q1180 706 1490 688V920H-40Z"/>
        <g fill="var(--front)">
          <Pines start={1004} end={1123} base={x=>791-(x-1004)*.16} amount={12} height={112}/>
          <Pines start={1230} end={1440} base={x=>775-(x-1230)*.36} amount={22} height={162}/>
        </g>
        <path fill="var(--snow)" d="M428 920Q719 803 1104 766Q1290 785 1480 650V920Z"/>
        <Cabin/>
        <path fill="var(--far)" d="M428 920Q891 788 1224 800T1490 741V920Z"/>
        <path fill="var(--middle)" d="M556 920Q874 847 1035 860T1470 760V920Z"/>
        <path d="M1162 768C1090 786 1286 820 946 838Q810 850 736 918m434-150c-61 18 146 56-203 78q-129 10-196 72" stroke="var(--snow)" strokeWidth="3" opacity=".64" fill="none"/>
        <path fill="var(--forest)" d="M-40 624Q264 790 487 809T832 930H-40Z"/>
        <g fill="var(--front)">
          <Pines start={-20} end={534} base={x=>694+x*.34} amount={38} height={154}/>
          <use href="#pine" transform="translate(331 864) scale(2.35)"/>
          <use href="#pine" transform="translate(413 878) scale(1.75)"/>
          <use href="#pine" transform="translate(1420 875) scale(3.5)"/>
          <use href="#pine" transform="translate(1354 872) scale(2.5)"/>
          <path d="M-40 720Q338 813 512 866T892 980H-40ZM1115 917Q1310 844 1480 765V930Z"/>
        </g>
      </g>
    </svg>
    {Array.from({ length: 76 }, (_, i) =>
      <i key={i} style={{ left: noise(i)*100+'%', width: 1+noise(i+3)*3+'px',
        animationDuration: 14+noise(i+7)*30+'s', animationDelay: -noise(i+5)*44+'s' }}/>)}
  </div>
})
