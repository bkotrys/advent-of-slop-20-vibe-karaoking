// The official IFrame API is loaded only after a visitor chooses a video.
// All media playback and the video's own captions stay inside the player.
interface Player {
  playVideo(): void
  pauseVideo(): void
  seekTo(seconds: number, allowSeekAhead: boolean): void
  getPlayerState(): number
  getCurrentTime(): number
  getDuration(): number
  getVideoData(): { title?: string; video_id?: string }
  getPlaybackRate(): number
  getIframe(): HTMLIFrameElement
  unMute(): void
  mute(): void
  setVolume(amount: number): void
  destroy(): void
}
type YoutubeAPI = { Player: new (node: HTMLElement, options: object) => Player }
declare global {
  interface Window {
    YT?: YoutubeAPI
    onYouTubeIframeAPIReady?(): void
  }
}
let loading: Promise<YoutubeAPI> | undefined
function youtubeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (loading) return loading
  loading = new Promise<YoutubeAPI>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      clearTimeout(timer)
      loading = undefined
      script.remove()
      reject(new Error('YouTube unavailable'))
    }
    const timer = setTimeout(fail, 13500)
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = fail
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer)
      if (window.YT?.Player) resolve(window.YT)
      else fail()
    }
    document.head.append(script)
  })
  return loading
}
interface Handler {
  ready(): void
  state(value: number): void
  error(code: number): void
  blocked(): void
}
export class PlayerFrame {
  private api?: Player
  private disposed = false
  private pending = 0
  private baseTime = -1
  private stamp = 0
  playing = false
  ready = false
  constructor(parent: HTMLElement, id: string, handler: Handler) {
    this.pending = window.setTimeout(() => {
      if (!this.disposed && !this.ready) handler.error(-1)
    }, 18000)
    youtubeAPI()
      .then((YT) => {
        if (this.disposed) return
        const node = document.createElement('div')
        parent.replaceChildren(node)
        this.api = new YT.Player(node, {
          width: '100%',
          height: '100%',
          videoId: id,
          playerVars: {
            origin: location.origin,
            controls: 1,
            playsinline: 1,
            rel: 0,
            cc_load_policy: 1,
            autoplay: 0,
          },
          events: {
            onReady: () => {
              if (this.disposed) return
              clearTimeout(this.pending)
              this.ready = true
              handler.ready()
            },
            onStateChange: ({ data }: { data: number }) => {
              if (this.disposed) return
              this.playing = data === 1
              this.baseTime = -1
              handler.state(data)
            },
            onAutoplayBlocked: () => {
              if (!this.disposed) handler.blocked()
            },
            onError: ({ data }: { data: number }) => {
              if (!this.disposed) {
                clearTimeout(this.pending)
                handler.error(data)
              }
            },
          },
        })
      })
      .catch(() => {
        if (!this.disposed) {
          clearTimeout(this.pending)
          handler.error(-1)
        }
      })
  }
  get duration() {
    return this.api?.getDuration?.() || 0
  }
  get name() {
    return this.api?.getVideoData?.()?.title ?? ''
  }
  get position() {
    const value = this.api?.getCurrentTime?.() ?? 0
    // The iframe reports in discrete steps. Interpolate only a fraction of a
    // second and resynchronize to every update, including seeks and buffering.
    const now = performance.now()
    if (this.baseTime !== value) {
      this.baseTime = value
      this.stamp = now
    }
    if (!this.playing) return value
    const speed = this.api?.getPlaybackRate?.() || 1
    return value + Math.min(0.33, (now - this.stamp) / 1000) * speed
  }
  play(restart = false) {
    if (restart && this.position > 0.5) this.api?.seekTo?.(0, true)
    this.api?.playVideo?.()
  }
  pause() {
    this.api?.pauseVideo?.()
  }
  setVolume(value: number) {
    this.api?.setVolume?.(value * 100)
    if (value === 0) this.api?.mute?.()
    else this.api?.unMute?.()
  }
  destroy() {
    clearTimeout(this.pending)
    this.disposed = true
    try {
      this.api?.destroy()
    } catch {
      /* A blocked iframe may have already detached. */
    }
  }
}
