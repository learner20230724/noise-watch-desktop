const fs = require('node:fs/promises')
const path = require('node:path')
const { randomUUID } = require('node:crypto')

function clipPath(dir, name) {
  if (typeof name !== 'string' || !/^\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d\.\d{3}-[a-f0-9]{8}\.wav$/.test(name)) {
    throw new Error('Invalid recording name')
  }
  return path.join(dir, name)
}

async function saveClip(dir, pcm, rate, at) {
  if (!(pcm instanceof Int16Array) || !Number.isInteger(rate) || rate < 8000 ||
      rate > 192000 || !pcm.length || pcm.length > rate * 12 || !Number.isSafeInteger(at)) {
    throw new Error('Invalid recording')
  }
  const stamp = new Date(at)
  const time = new Date(at - stamp.getTimezoneOffset() * 60000).toISOString()
    .slice(0, 23).replace('T', '_').replaceAll(':', '-')
  const name = time + '-' + randomUUID().slice(0, 8) + '.wav'
  const filePath = clipPath(dir, name)
  const header = Buffer.alloc(44)
  header.write('RIFF')
  header.writeUInt32LE(36 + pcm.byteLength, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20)
  header.writeUInt16LE(1, 22)
  header.writeUInt32LE(rate, 24)
  header.writeUInt32LE(rate * 2, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(pcm.byteLength, 40)
  await fs.mkdir(dir, { recursive: true, mode: 0o700 })
  const samples = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)
  await fs.writeFile(filePath, Buffer.concat([header, samples]), { flag: 'wx', mode: 0o600 })
  return name
}

module.exports = { saveClip, clipPath }
