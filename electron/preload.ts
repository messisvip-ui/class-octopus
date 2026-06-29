import { contextBridge, ipcRenderer } from 'electron'

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Database operations
  db: {
    query: (sql: string, params?: unknown[]) => ipcRenderer.invoke('db:query', sql, params),
    run: (sql: string, params?: unknown[]) => ipcRenderer.invoke('db:run', sql, params),
    get: (sql: string, params?: unknown[]) => ipcRenderer.invoke('db:get', sql, params),
    all: (sql: string, params?: unknown[]) => ipcRenderer.invoke('db:all', sql, params),
  },

  // Clipboard operations
  clipboard: {
    readText: () => ipcRenderer.invoke('clipboard:readText'),
    parseStudentList: (text: string) => ipcRenderer.invoke('clipboard:parseStudentList', text),
  },

  // Audio operations
  audio: {
    playEffect: (effectName: string, volume?: number) =>
      ipcRenderer.invoke('audio:playEffect', effectName, volume),
    stopAll: () => ipcRenderer.invoke('audio:stopAll'),
    setVolume: (volume: number) => ipcRenderer.invoke('audio:setVolume', volume),
    getSounds: () => ipcRenderer.invoke('audio:getSounds'),
    saveSound: (effectName: string, sourcePath: string) =>
      ipcRenderer.invoke('audio:saveSound', effectName, sourcePath),
    resetSound: (effectName: string) => ipcRenderer.invoke('audio:resetSound', effectName),
    previewSound: (effectName: string) => ipcRenderer.invoke('audio:previewSound', effectName),
  },

  // File operations
  files: {
    exportData: () => ipcRenderer.invoke('files:exportData'),
    importData: () => ipcRenderer.invoke('files:importData'),
    saveAsset: (stage: string, state: string, sourcePath: string) =>
      ipcRenderer.invoke('files:saveAsset', stage, state, sourcePath),
    getAssetPath: (stage: string, state: string) =>
      ipcRenderer.invoke('files:getAssetPath', stage, state),
    resetAsset: (stage: string, state: string) =>
      ipcRenderer.invoke('files:resetAsset', stage, state),
    applyPetPreset: (presetId: string) => ipcRenderer.invoke('files:applyPetPreset', presetId),
    getBackupPath: () => ipcRenderer.invoke('files:getBackupPath'),
    readAsDataUrl: (filePath: string) => ipcRenderer.invoke('files:readAsDataUrl', filePath),
  },

  // Pet window control
  petWindow: {
    toggle: () => ipcRenderer.invoke('toggle-pet-mode'),
    onMove: (delta: { x: number; y: number }) =>
      ipcRenderer.send('pet-window-move', delta),
    savePosition: () => ipcRenderer.invoke('pet-window-save-position'),
    resize: (scale: number) => ipcRenderer.invoke('pet-window-resize', scale),
    close: () => ipcRenderer.invoke('pet-window-close'),
    onStateRequest: (callback: () => unknown) => {
      ipcRenderer.on('request-pet-state', () => callback())
    },
  },

  // App info
  app: {
    getVersion: () => ipcRenderer.invoke('app:getVersion'),
    getPlatform: () => process.platform,
  },
})
