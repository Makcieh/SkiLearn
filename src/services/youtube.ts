export interface Player {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  getPlayerState(): number
  setPlaybackRate(rate: number): void
  getPlaybackRate(): number
  getAvailablePlaybackRates(): number[]
  destroy(): void
}

type PlayerOptions = {
  videoId: string
  playerVars: { origin: string, playsinline: number, rel: number, start: number }
  events: {
    onReady(): void
    onStateChange(event: { data: number }): void
    onPlaybackRateChange(event: { data: number }): void
    onError(event: { data: number }): void
  }
}

interface YouTubeAPI {
  Player: new (element: HTMLElement, options: PlayerOptions) => Player
}

declare global {
  interface Window {
    YT?: YouTubeAPI
    onYouTubeIframeAPIReady?: () => void
  }
}

let pending: Promise<YouTubeAPI> | undefined

export function loadYouTube(): Promise<YouTubeAPI> {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (pending) return pending
  pending = new Promise<YouTubeAPI>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    const script = document.createElement('script')
    const timeout = window.setTimeout(fail, 15000)
    function fail() {
      window.clearTimeout(timeout)
      window.onYouTubeIframeAPIReady = previous
      script.remove()
      pending = undefined
      reject(new Error('YouTube did not load.'))
    }
    window.onYouTubeIframeAPIReady = () => {
      if (!window.YT?.Player) return fail()
      window.clearTimeout(timeout)
      window.onYouTubeIframeAPIReady = previous
      resolve(window.YT)
      previous?.()
    }
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = fail
    document.head.appendChild(script)
  })
  return pending
}
