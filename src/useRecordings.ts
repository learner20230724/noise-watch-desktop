import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { AlertRecorder } from './recorder'
import type { Clip } from './clips'
import type { EventLog, MonitoringSettings } from './types'

export function useRecordings(settings: MonitoringSettings, setLogs: Dispatch<SetStateAction<EventLog[]>>) {
  const recorder = useRef<AlertRecorder | null>(null)
  const writes = useRef(new Set<Promise<void>>())
  const [capturing, setCapturing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [failed, setFailed] = useState(false)

  const save = useCallback(({ id, pcm, rate, at }: Clip) => {
    setCapturing(false)
    setSaving(true)
    const write = async () => {
      let recording: string | undefined
      try {
        if (!window.desktopAPI?.saveClip || !pcm.length) throw new Error('No audio available')
        recording = await window.desktopAPI.saveClip(pcm, rate, at)
        setFailed(false)
      } catch (error) {
        console.error(error)
        setFailed(true)
      }
      setLogs(logs => logs.map(log => log.id === id
        ? { ...log, recording, recordingFailed: !recording }
        : log))
    }
    const pending = write().finally(() => {
      writes.current.delete(pending)
      setSaving(writes.current.size > 0)
    })
    writes.current.add(pending)
  }, [setLogs])

  const stopRecorder = useCallback(() => {
    recorder.current?.cancelPlayback()
    recorder.current?.stop()
    recorder.current = null
    setUnavailable(false)
  }, [])

  const configure = useCallback(async (options: Pick<MonitoringSettings, 'recordAlerts' | 'timeWindowSeconds'>) => {
    const instance = recorder.current
    if (!instance) return
    try {
      await instance.configure(options)
      if (instance === recorder.current) setUnavailable(false)
    } catch (error) {
      if (instance !== recorder.current) return
      console.error(error)
      setUnavailable(true)
    }
  }, [])

  function prepareRecorder(source: MediaStreamAudioSourceNode, options: MonitoringSettings) {
    if (!window.desktopAPI?.saveClip) return
    recorder.current = new AlertRecorder(source, save, () => setUnavailable(true))
    return configure(options)
  }

  const { recordAlerts, timeWindowSeconds } = settings
  useEffect(() => {
    void configure({ recordAlerts, timeWindowSeconds })
  }, [configure, recordAlerts, timeWindowSeconds])

  useEffect(() => {
    // If the user closes the window during the short tail, save the part we have.
    const finish = (event: BeforeUnloadEvent) => {
      if (!recorder.current?.recording && !writes.current.size) return
      event.preventDefault()
      event.returnValue = false
      stopRecorder()
      void Promise.allSettled([...writes.current]).then(() => window.close())
    }
    window.addEventListener('beforeunload', finish)
    return () => window.removeEventListener('beforeunload', finish)
  }, [stopRecorder])

  function handleAlert(log: EventLog, spanMs: number, play: () => void) {
    if (!recorder.current) {
      play()
      return
    }
    if (recorder.current.handleAlert(log, spanMs, play)) setCapturing(true)
  }

  return {
    prepareRecorder, stopRecorder, handleAlert,
    cancelPlayback: () => recorder.current?.cancelPlayback(),
    capturing, saving, unavailable, failed,
  }
}
