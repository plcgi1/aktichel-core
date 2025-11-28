import { Interval, Training } from './TrainingService'

type TEventName = 'start' | 'intervalStart' | 'tick' | 'finished' | 'stopped'

export default class RunnerService {
  private audioCtx: AudioContext | null = null
  private tickTimer: any = null
  private intervalTimer: any = null
  private running = false
  private subscribers: Map<TEventName, Set<Function>> = new Map()

  constructor() {
    this.subscribers.set('start', new Set())
    this.subscribers.set('intervalStart', new Set())
    this.subscribers.set('tick', new Set())
    this.subscribers.set('finished', new Set())
    this.subscribers.set('stopped', new Set())
  }

  async initOnUserGesture(): Promise<void> {
    const ctx = this.ensureAudio()
    if (!ctx) return
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }
      // play an inaudible short buffer to unlock audio on some platforms
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, ctx.currentTime)
      g.connect(ctx.destination)
      const o = ctx.createOscillator()
      o.connect(g)
      o.start()
      o.stop(ctx.currentTime + 0.01)
    } catch (e) {
      // ignore
    }
  }

  on(event: TEventName, cb: Function) {
    this.subscribers.get(event)!.add(cb)
    return () => this.subscribers.get(event)!.delete(cb)
  }

  private emit(event: TEventName, payload?: any) {
    for (const cb of this.subscribers.get(event)!) cb(payload)
  }

  private ensureAudio() {
    if (!this.audioCtx) {
      // lazy create AudioContext
      try {
        // @ts-ignore
        const C = window.AudioContext || window.webkitAudioContext
        this.audioCtx = new C()
      } catch (e) {
        this.audioCtx = null
      }
    }
    return this.audioCtx
  }

  private playBeep(frequency = 880, duration = 0.12) {
    const ctx = this.ensureAudio()
    if (!ctx) return
    try {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = frequency
      o.connect(g)
      g.connect(ctx.destination)
      g.gain.setValueAtTime(0.0001, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + 0.01)
      o.start()
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration)
      o.stop(ctx.currentTime + duration + 0.02)
    } catch (e) {
      // ignore
    }
  }

  async start(training: Training) {
    if (!training || !training.intervals || training.intervals.length === 0) {
      this.emit('finished', { training })
      return
    }
    if (this.running) this.stop()
    this.running = true

    this.emit('start', { training })

    let idx = 0

    const runNext = () => {
      if (!this.running) return
      if (idx >= (training.intervals || []).length) {
        this.running = false
        this.emit('finished', { training })
        return
      }

      const iv: Interval = training.intervals![idx]
      const seconds = Math.max(0, Math.floor(iv.interval))
      const startAt = Date.now()
      let remaining = seconds

      this.emit('intervalStart', { training, interval: iv, index: idx })
      // play beep at interval start
      this.playBeep(880)

      // tick every second
      this.tickTimer = setInterval(() => {
        if (!this.running) return
        const elapsed = Math.floor((Date.now() - startAt) / 1000)
        remaining = Math.max(0, seconds - elapsed)
        this.emit('tick', { training, interval: iv, index: idx, remaining })
      }, 250)

      // schedule end of interval
      this.intervalTimer = setTimeout(() => {
        clearInterval(this.tickTimer)
        this.tickTimer = null
        // play beep at interval end
        this.playBeep(1200, 0.16)
        idx += 1
        runNext()
      }, seconds * 1000)
    }

    runNext()
  }

  stop() {
    if (!this.running) return
    this.running = false
    if (this.tickTimer) {
      clearInterval(this.tickTimer)
      this.tickTimer = null
    }
    if (this.intervalTimer) {
      clearTimeout(this.intervalTimer)
      this.intervalTimer = null
    }
    this.emit('stopped', {})
  }

  isRunning() {
    return this.running
  }
}

export const runner = new RunnerService()
