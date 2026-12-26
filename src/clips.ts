export type Block = { start: number; data: Int16Array }
export type Clip = { id: string; at: number; rate: number; pcm: Int16Array }
type Pending = { id: string; at: number; start: number; end: number }

// The analyser timestamps a hit after its onset. Keep one second before the
// first qualifying hit and a short decay after the last, before alert playback.
const leadSeconds = 1
export const tailSeconds = 0.6

export class Clips {
  private rate: number
  private save: (clip: Clip) => void
  private history: Block[] = []
  private pending: Pending | null = null
  private windowSeconds = 0

  constructor(rate: number, save: (clip: Clip) => void) {
    this.rate = rate
    this.save = save
  }

  get recording() {
    return this.pending !== null
  }

  configure(windowSeconds: number) {
    this.windowSeconds = Math.max(1, Math.min(10, windowSeconds))
  }

  trigger(id: string, at: number, frame: number, spanMs: number) {
    // Normally the minimum cooldown (1 s) exceeds the tail. Also handle stalls.
    this.flush()
    const span = Math.min(this.windowSeconds, Math.max(0, spanMs / 1000))
    const start = Math.max(0, frame - Math.ceil((leadSeconds + span) * this.rate))
    const end = frame + Math.round(tailSeconds * this.rate)
    this.pending = { id, at, start, end }
  }

  append(block: Block) {
    this.history.push(block)
    const end = block.start + block.data.length
    const keepFrom = this.pending?.start ?? end - (this.windowSeconds + leadSeconds) * this.rate
    while (this.history.length && this.history[0].start + this.history[0].data.length <= keepFrom) {
      this.history.shift()
    }
    if (this.pending && end >= this.pending.end) this.flush()
  }

  flush() {
    const clip = this.pending
    if (!clip) return
    this.pending = null
    const pcm = new Int16Array(clip.end - clip.start)
    let length = 0
    for (const { start, data } of this.history) {
      const from = Math.max(0, clip.start - start)
      const to = Math.min(data.length, clip.end - start)
      if (to <= from) continue
      pcm.set(data.subarray(from, to), length)
      length += to - from
    }
    this.save({ id: clip.id, at: clip.at, rate: this.rate, pcm: pcm.subarray(0, length) })
  }

  stop() {
    this.flush()
    this.history = []
  }
}
