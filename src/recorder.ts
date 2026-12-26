import { Clips, tailSeconds } from './clips'
import type { Block, Clip } from './clips'
import type { EventLog, MonitoringSettings } from './types'

type Options = Pick<MonitoringSettings, 'recordAlerts' | 'timeWindowSeconds'>

export class AlertRecorder {
  private source: MediaStreamAudioSourceNode
  private module?: Promise<void>
  private enabled = false
  private node: AudioWorkletNode | null = null
  private clips: Clips
  private onError: () => void
  private fallback?: number
  private play?: () => void

  constructor(source: MediaStreamAudioSourceNode, onClip: (clip: Clip) => void, onError: () => void) {
    this.source = source
    this.clips = new Clips(source.context.sampleRate, (clip) => {
      window.clearTimeout(this.fallback)
      const play = this.play
      this.play = undefined
      // The clip is frozen. Start the alert without waiting for the disk write.
      play?.()
      onClip(clip)
    })
    this.onError = onError
  }

  async configure(options: Options) {
    if (!options.recordAlerts) {
      this.stop()
      return
    }
    this.clips.configure(options.timeWindowSeconds)
    if (this.node) return
    this.enabled = true
    this.module ??= this.source.context.audioWorklet.addModule(new URL('./capture.js', document.baseURI))
    await this.module
    if (!this.enabled || this.node) return
    const node = new AudioWorkletNode(this.source.context, 'noise-capture', {
      numberOfOutputs: 0,
      channelCount: 1,
      channelCountMode: 'explicit',
    })
    node.port.onmessage = ({ data }: MessageEvent<Block>) => this.clips.append(data)
    node.onprocessorerror = () => {
      this.stop()
      this.onError()
    }
    this.source.connect(node)
    this.node = node
  }

  handleAlert(event: EventLog, spanMs: number, play: () => void) {
    if (!event.triggered) return false
    if (!this.node) {
      play()
      return false
    }
    const { currentTime, sampleRate } = this.source.context
    this.clips.trigger(event.id, Date.parse(event.timestamp), Math.round(currentTime * sampleRate), spanMs)
    this.play = play
    // A disconnected or stalled microphone must never suppress an alert.
    this.fallback = window.setTimeout(() => this.clips.flush(), (tailSeconds + 0.4) * 1000)
    return true
  }

  get recording() {
    return this.clips.recording
  }

  cancelPlayback() {
    this.play = undefined
  }

  stop() {
    this.enabled = false
    if (this.node) {
      this.source.disconnect(this.node)
      this.node.port.onmessage = null
      this.node.port.close()
      this.node.onprocessorerror = null
      this.node = null
    }
    this.clips.stop()
  }
}
