import { useEffect, useState } from 'react'
import { Clock3, Shuffle, MoonStar, Sun, Sunrise, Sunset } from 'lucide-react'
import type { AppSettings } from './types/skilearn'

export type Theme = AppSettings['skyTheme']
export const skies = {
  auto: { label: 'Automatic', icon: Clock3 },
  shuffle: { label: 'Shuffle', icon: Shuffle },
  dawn: { label: 'Dawn Glow', icon: Sunrise },
  day: { label: 'Alpine Day', icon: Sun },
  sunset: { label: 'Alto Sunset', icon: Sunset },
  aurora: { label: 'Aurora Night', icon: MoonStar },
}

export type Sky = Exclude<Theme, 'auto' | 'shuffle'>
const choices: Sky[] = ['dawn','day','sunset','aurora']
function pickSky(previous?: Sky): Sky {
  const pool = choices.filter(s => s !== previous)
  return pool[Math.floor(Math.random() * pool.length)]
}

function currentSky(): Sky {
  const hour = new Date().getHours()
  if (hour < 5 || hour >= 20) return 'aurora'
  if (hour < 8) return 'dawn'
  if (hour < 17) return 'day'
  return 'sunset'
}

export function useSky(theme: Theme) {
  const [local, setLocal] = useState(currentSky)
  const [mixed, setMixed] = useState(() => pickSky())
  useEffect(() => {
    if (theme !== 'shuffle') return
    const timer = window.setInterval(() => setMixed(pickSky), 15 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [theme])
  useEffect(() => {
    const refresh = () => setLocal(currentSky())
    const timer = window.setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return theme === 'auto' ? local : theme === 'shuffle' ? mixed : theme
}
