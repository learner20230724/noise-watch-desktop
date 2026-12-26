import { useEffect, useState } from 'react'
import type { useRecordings } from '../useRecordings'
import type { t } from '../i18n'

type Copy = ReturnType<typeof t>

export function ClipActions({ name, copy, listening }: { name: string; copy: Copy; listening: boolean }) {
  const [error, setError] = useState(false)
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url)
  }, [url])

  async function preview() {
    if (!window.desktopAPI) return
    setLoading(true)
    setError(false)
    try {
      const bytes = await window.desktopAPI.readClip(name)
      setUrl(URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' })))
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <span className="clipActions">
      {!listening && url ? (
        <audio src={url} controls preload="metadata" onError={() => setError(true)} />
      ) : (
        <button type="button" className="clipLink" onClick={preview} disabled={listening || loading}
          title={listening ? copy.stopForPreview : name}>{copy.preview}</button>
      )}
      <button type="button" className="clipLink" title={name} onClick={() => {
        setError(false)
        void window.desktopAPI?.showClip(name).catch(() => setError(true))
      }}>{copy.locate}</button>
      {error && <span className="clipError" role="alert">{copy.missingClip}</span>}
    </span>
  )
}

type Props = {
  copy: Copy
  enabled: boolean
  listening: boolean
  state: ReturnType<typeof useRecordings>
  onChange: (enabled: boolean) => void
}

export function RecordingControls({ copy, enabled, listening, state, onChange }: Props) {
  const [folderError, setFolderError] = useState(false)
  const { capturing, saving, unavailable, failed } = state
  const error = folderError ? copy.folderFailed : enabled && unavailable ? copy.unavailable : failed ? copy.failed : ''
  const status = capturing ? copy.capturing : saving ? copy.saving : listening && enabled ? copy.armed : ''

  return (
    <span className="recordingControls">
      <span role="status" className={error ? 'clipError' : undefined}>{error || status}</span>
      <label title={copy.recordHint}>
        <input type="checkbox" checked={enabled} onChange={event => onChange(event.target.checked)} />
        {copy.recordAlerts}
      </label>
      <button className="clipLink" type="button" onClick={() => {
        setFolderError(false)
        void window.desktopAPI?.showClip().catch(() => setFolderError(true))
      }}>{copy.folder}</button>
    </span>
  )
}
