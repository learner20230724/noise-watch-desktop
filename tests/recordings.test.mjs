import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Clips } from '../src/clips.ts'
import { clipPath, saveClip } from '../electron/clips.cjs'

function recording(rate = 100) {
  const saved = []
  const clips = new Clips(rate, clip => saved.push(clip))
  clips.configure(4)
  const feed = (start, count, values = {}) => {
    const data = new Int16Array(count)
    for (const [index, value] of Object.entries(values)) data[Number(index) - start] = value
    clips.append({ start, data })
  }
  return { clips, saved, feed }
}

test('ongoing background audio and an unconfirmed hit never save a file', () => {
  const { clips, saved, feed } = recording()
  for (let i = 0; i < 2000; i += 100) feed(i, 100, { [i]: 1500 })
  clips.stop()
  assert.equal(saved.length, 0)
})

test('keeps both hits near the full window and trims the alert from the last block', () => {
  const { clips, saved, feed } = recording()
  for (let i = 0; i < 500; i += 25) feed(i, 25, { [i]: 500 })
  feed(500, 100, { 599: 19200 })
  feed(600, 391)
  clips.trigger('event', 12345, 995, 3950)
  feed(991, 45, { 993: -12000 })
  assert.equal(saved.length, 0)
  feed(1036, 30, { 1054: 104, 1055: 30000 })
  assert.equal(saved.length, 1)
  const [clip] = saved
  assert.equal(clip.id, 'event')
  assert.equal(clip.at, 12345)
  assert.equal(clip.pcm.length, 555)
  assert.deepEqual([...clip.pcm.filter(Boolean)], [19200, -12000, 104])
  clips.stop()
  assert.equal(saved.length, 1)
})

test('stopping during decay saves the available samples once; restart discards old audio', () => {
  const { clips, saved, feed } = recording()
  feed(0, 40, { 5: 123 })
  clips.trigger('first', 1, 40, 0)
  clips.stop()
  clips.stop()
  assert.equal(saved[0].pcm.length, 40)
  assert.equal(saved[0].pcm[5], 123)
  feed(40, 5, { 42: 132 })
  clips.trigger('second', 2, 45, 0)
  feed(45, 60)
  assert.equal(saved.length, 2)
  assert.deepEqual([...saved[1].pcm.filter(Boolean)], [132])
})

test('writes independent local 16-bit mono WAVs with correct samples and safe names', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'clip-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const pcm = Int16Array.of(0, -32768, 1234, 32767).subarray(1)
  const at = Date.now()
  const name = await saveClip(dir, pcm, 48000, at)
  assert.notEqual(name, await saveClip(dir, pcm, 48000, at))
  const file = clipPath(dir, name)
  const wav = await readFile(file)
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
  assert.equal(wav.toString('ascii', 8, 12), 'WAVE')
  assert.equal(wav.readUInt16LE(22), 1)
  assert.equal(wav.readUInt32LE(24), 48000)
  assert.equal(wav.readUInt16LE(34), 16)
  assert.equal(wav.readUInt32LE(40), 6)
  assert.deepEqual(wav.subarray(44), Buffer.from([0, 128, 210, 4, 255, 127]))
  if (process.platform !== 'win32') assert.equal((await stat(file)).mode & 0o077, 0)
  assert.throws(() => clipPath(dir, '../' + name))
  await assert.rejects(saveClip(dir, new Int16Array(), 48000, at))
  await assert.rejects(saveClip(dir, new Int16Array(48000 * 13), 48000, at))
})
