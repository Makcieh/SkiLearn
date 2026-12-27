import { useEffect, useState } from 'react'
import { Clock3, MoonStar, Sun, Sunrise, Sunset } from 'lucide-react'
import type { AppSettings } from './types/skilearn'

export type Theme = AppSettings['skyTheme']
export const skies = {
  auto: { label: 'Automatic', icon: Clock3 },
  dawn: { label: 'Dawn Glow', icon: Sunrise },
  day: { label: 'Alpine Day', icon: Sun },
  sunset: { label: 'Alto Sunset', icon: Sunset },
  aurora: { label: 'Aurora Night', icon: MoonStar },
}

function currentSky(): Exclude<Theme, 'auto'> {
  const hour = new Date().getHours()
  if (hour < 5 || hour >= 20) return 'aurora'
  if (hour < 8) return 'dawn'
  if (hour < 17) return 'day'
  return 'sunset'
}

export function useSky(theme: Theme) {
  const [local, setLocal] = useState(currentSky)
  useEffect(() => {
    const refresh = () => setLocal(currentSky())
    const timer = window.setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return theme === 'auto' ? local : theme
}
