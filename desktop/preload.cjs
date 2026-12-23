const { contextBridge, ipcRenderer } = require('electron')
if (location.href === 'luup://app/index.html' && process.platform === 'win32') {
  contextBridge.exposeInMainWorld('luupSetup', {
    available: () => ipcRenderer.invoke('setup-available'),
    connect: () => ipcRenderer.invoke('setup-connect'),
  })
}
