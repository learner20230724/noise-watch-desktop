// Exercise the built renderer and its real preload with a synthetic microphone.
// Run with: npm run build && node_modules/.bin/electron tests/smoke.cjs
const { app, BrowserWindow, ipcMain, session } = require('electron')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { saveClip, clipPath } = require('../electron/clips.cjs')
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'noise-watch-smoke-'))
const root = path.resolve(process.argv[2] || path.join(__dirname, '..'))
app.setPath('userData', dir)
app.commandLine.appendSwitch('mute-audio')
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')
app.dock?.hide()
app.disableHardwareAcceleration()

function fixture(custom, disabled) {
  localStorage.setItem('noise-watch-settings', JSON.stringify({
    threshold: -43, triggerCount: 2, frequencyBands: ['low', 'mid', 'high'], cooldownSeconds: 5,
  }))
  navigator.mediaDevices.enumerateDevices = async () => []
  navigator.mediaDevices.getUserMedia = async () => {
    const ctx = new AudioContext()
    await ctx.resume()
    const dest = ctx.createMediaStreamDestination()
    window.hit = (frequency, amplitude = 0.16) => {
      const tone = ctx.createOscillator()
      const gain = ctx.createGain()
      tone.frequency.value = frequency
      tone.connect(gain).connect(dest)
      gain.gain.value = amplitude
      tone.start()
      tone.stop(ctx.currentTime + 0.12)
    }
    return dest.stream
  }
  // Feed a strong copy of the alert back into the fake microphone.
  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = async function () {
    await play.call(this)
    window.customPlayed = true
    window.alertCount = (window.alertCount || 0) + 1
    window.hit(2500, 0.9)
  }
  const start = OscillatorNode.prototype.start
  OscillatorNode.prototype.start = function (...args) {
    if (this.frequency.value === 880) {
      window.alertCount = (window.alertCount || 0) + 1
      window.hit(2500, 0.9)
    }
    return start.apply(this, args)
  }
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const until = async check => {
    for (let i = 0; i < 160; i++) {
      if (check()) return
      await wait(50)
    }
    throw new Error('Timeout: ' + check + ' ' + document.body.innerText.slice(-700))
  }
  window.runFixture = async () => {
    await until(() => document.querySelector('.primaryButton'))
    const toggle = document.querySelector('.recordingControls input')
    if (toggle.checked) throw new Error('Recording must be opt-in')
    if (!document.querySelector('.contentGrid > .buttonRow .primaryButton') ||
        document.querySelector('.primaryButton').textContent !== '开始监听') throw new Error('Start button changed')
    if (!disabled) toggle.click()
    if (custom) {
      document.querySelector('.audioPanel button').click()
      await until(() => document.querySelector('.fileField').textContent === 'fixture.wav')
    }
    document.querySelector('.primaryButton').click()
    await until(() => document.querySelector('.statusText').textContent === '监听中')
    await wait(1200)
    window.hit(220)
    await wait(850)
    if (document.querySelector('.clipActions') || window.alertCount) throw new Error('Single hit triggered')
    window.hit(450)
    await until(() => window.alertCount === 1)
    if (disabled) {
      await wait(800)
      return { alerts: window.alertCount, custom: !!window.customPlayed }
    }
    await until(() => document.querySelector('.clipActions'))
    await wait(500)
    document.querySelector('.dangerButton').click()
    await until(() => !document.querySelector('.clipActions button').disabled)
    document.querySelector('.clipActions button').click()
    await until(() => document.querySelector('audio')?.duration > 0)
    return { duration: document.querySelector('audio').duration, alerts: window.alertCount, custom: !!window.customPlayed }
  }
}

app.whenReady().then(async () => {
  session.defaultSession.setPermissionRequestHandler((_, __, callback) => callback(false))
  let snapshot
  let saves = 0
  const disabled = process.env.SMOKE_DISABLED === '1'
  const custom = process.env.SMOKE_CUSTOM === '1'
  if (custom) {
    const audio = await saveClip(dir, new Int16Array(4800).fill(500), 48000, Date.now())
    const filePath = clipPath(dir, audio)
    ipcMain.handle('app:choose-alert-audio', () => ({
      filePath, fileName: 'fixture.wav', audioUrl: 'data:audio/wav;base64,' + fs.readFileSync(filePath).toString('base64'),
    }))
  }
  ipcMain.handle('app:write-snapshot', (_, value) => {
    snapshot = value
    return { filePath: '' }
  })
  ipcMain.handle('app:export-csv', () => ({ filePath: '' }))
  ipcMain.handle('clips:save', (_, ...args) => {
    saves++
    return saveClip(dir, ...args)
  })
  ipcMain.handle('clips:read', (_, name) => fs.readFileSync(clipPath(dir, name)))
  const win = new BrowserWindow({
    show: false, width: 1280, height: 1000,
    webPreferences: { preload: path.join(root, 'electron/preload.cjs'), backgroundThrottling: false },
  })
  win.webContents.setAudioMuted(true)
  win.webContents.on('console-message', (event) => console.log(event.message))
  const built = path.join(root, 'renderer')
  const html = fs.readFileSync(path.join(built, 'index.html'), 'utf8')
  const base = require('node:url').pathToFileURL(built + path.sep).href
  const page = html.replace('<head>', '<head><base href="' + base + '"><script>(' + fixture.toString() + ')(' + custom + ',' + disabled + ')</script>')
  fs.writeFileSync(path.join(dir, 'fixture.html'), page)
  await win.loadFile(path.join(dir, 'fixture.html'))
  const result = await win.webContents.executeJavaScript('window.runFixture()', true)
  assert.equal(result.custom, custom)
  assert.equal(result.alerts, 1)
  if (disabled) {
    assert.equal(saves, 0)
    console.log('PASS: alert played without recording when disabled')
    return app.exit(0)
  }
  assert.equal(saves, 1)
  const hits = snapshot.logs.filter(log => log.recording)
  assert.equal(hits.length, 1)
  assert.equal(hits[0].triggered, true)
  const wav = fs.readFileSync(clipPath(dir, hits[0].recording))
  const rate = wav.readUInt32LE(24)
  const samples = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2)
  assert(Math.abs(samples.length / rate - result.duration) < 0.02)
  assert(Math.abs(result.duration - 2.45) < 0.25)
  const peak = (a, b) => samples.slice(rate * a, rate * b).reduce((m, v) => Math.max(m, Math.abs(v)), 0)
  const first = peak(0.8, 1.25)
  const second = peak(1.6, 2.15)
  assert(first > 1500 && second > 1500)
  assert(peak(0, result.duration) < 12000, 'Alert leaked into clip')
  console.log('PASS: two hits, one confirmed event, no alert in recording, local preview decoded', { ...result, first, second, rate })
  app.exit(0)
}).catch(error => {
  console.error(error)
  app.exit(1)
})
app.on('quit', () => fs.rmSync(dir, { recursive: true, force: true }))
setTimeout(() => { console.error('Test stalled'); app.exit(1) }, 23000)
