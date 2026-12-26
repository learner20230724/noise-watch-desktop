// No output to the speakers. Transfer mono PCM in small, timestamped blocks.
class Capture extends AudioWorkletProcessor {
  constructor() {
    super()
    this.block = new Int16Array(1024)
    this.index = 0
  }

  process(inputs) {
    const channel = inputs[0]?.[0]
    if (!channel) return false
    for (let i = 0; i < channel.length; i++) {
      if (this.index === 0) this.start = currentFrame + i
      const sample = channel[i]
      this.block[this.index++] = Math.max(-32768, Math.min(32767, sample * 32768))
      if (this.index === this.block.length) {
        this.port.postMessage({ start: this.start, data: this.block }, [this.block.buffer])
        this.index = 0
        this.block = new Int16Array(1024)
      }
    }
    // The live input drives the processor. Disconnecting it lets Chromium retire the node.
    return true
  }
}

registerProcessor('noise-capture', Capture)
