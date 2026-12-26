const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktopAPI', {
  saveClip: (pcm, rate, at) => ipcRenderer.invoke('clips:save', pcm, rate, at),
  showClip: (name) => ipcRenderer.invoke('clips:show', name),
  readClip: (name) => ipcRenderer.invoke('clips:read', name),
  getPaths: () => ipcRenderer.invoke('app:get-paths'),
  chooseAlertAudio: () => ipcRenderer.invoke('app:choose-alert-audio'),
  writeSnapshot: (snapshot) => ipcRenderer.invoke('app:write-snapshot', snapshot),
  exportCsv: (snapshot) => ipcRenderer.invoke('app:export-csv', snapshot),
})
