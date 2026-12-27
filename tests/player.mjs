// The fake replaces only the remote iframe API. The UI, timers and IndexedDB are real.
export function installPlayer() {
  window.apiLoads = (window.apiLoads || 0) + 1
  window.destroyed = 0
  window.YT = { Player: class {
    constructor(host, options) {
      this.events = options.events
      this.time = options.playerVars.start
      this.state = 2
      this.rate = 1
      this.length = { '7Ron6MN45LY': 760, mHnoznNqlis: 36240, Ux1ECrNDZl4: 545,
        ABCDEFGHIJK: 5401, '12345678901': 2700 }[options.videoId] ?? 60
      window.player = this
      host.textContent = 'YouTube practice video'
      queueMicrotask(() => {
        this.events.onReady()
        if (options.videoId === 'unavailable') this.events.onError({data: 150})
      })
    }
    seekTo(sec) { this.time = sec }
    getDuration() { return this.length }
    getCurrentTime() { return this.time }
    getPlayerState() { return this.state }
    playVideo() { this.state = 1; this.events.onStateChange({data: 1}) }
    pauseVideo() { this.state = 2; this.events.onStateChange({data: 2}) }
    getPlaybackRate() { return this.rate }
    getAvailablePlaybackRates() { return [.5,.75,1,1.25,1.5] }
    setPlaybackRate(rate) { this.rate = rate; this.events.onPlaybackRateChange({data: rate}) }
    destroy() { window.destroyed++ }
  }}
  window.onYouTubeIframeAPIReady()
}
