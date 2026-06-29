import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, screen, protocol } from 'electron'
import path from 'path'
import fs from 'fs'
import { getDatabase, initDatabase, registerDatabaseHandlers, saveDatabase } from './ipc/database'
import { registerClipboardHandlers } from './ipc/clipboard'
import { registerAudioHandlers } from './ipc/audio'
import { registerFileHandlers } from './ipc/files'

let mainWindow: BrowserWindow | null = null
let petWindow: BrowserWindow | null = null
let tray: Tray | null = null

const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']

function isUsableWindow(win: BrowserWindow | null): win is BrowserWindow {
  return Boolean(win && !win.isDestroyed())
}

function getAppIconPath(): string | undefined {
  const candidates = [
    path.join(process.cwd(), 'src/assets/icon.png'),
    path.join(__dirname, '../dist/assets/icon.png'),
    path.join(process.resourcesPath || '', 'icon.png'),
  ]
  return candidates.find(candidate => candidate && fs.existsSync(candidate))
}

function readNumberSetting(key: string, fallback: number): number {
  try {
    const database = getDatabase()
    const stmt = database.prepare('SELECT value FROM settings WHERE key = ?')
    stmt.bind([key])
    const row = stmt.step() ? stmt.getAsObject() as { value?: string } : null
    stmt.free()
    const value = Number(row?.value)
    return Number.isFinite(value) ? value : fallback
  } catch {
    return fallback
  }
}

function writeSetting(key: string, value: string): void {
  try {
    const database = getDatabase()
    database.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value])
    saveDatabase()
  } catch {
    // Settings persistence is best-effort for the floating pet window.
  }
}

function clampPetPosition(x: number, y: number, width: number, height: number): [number, number] {
  const display = screen.getDisplayNearestPoint({ x, y })
  const area = display.workArea
  const minVisible = 52
  const minX = area.x - width + minVisible
  const maxX = area.x + area.width - minVisible
  const minY = area.y
  const maxY = area.y + area.height - minVisible
  return [
    Math.round(Math.min(Math.max(x, minX), maxX)),
    Math.round(Math.min(Math.max(y, minY), maxY)),
  ]
}

function getPetWindowSize(scale: number): { width: number; height: number } {
  const safeScale = Math.min(2, Math.max(0.6, Number.isFinite(scale) ? scale : 1))
  const width = Math.round(220 * safeScale)
  return { width, height: width + 120 }
}

function createMainWindow(): void {
  const appIconPath = getAppIconPath()

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 680,
    title: '班级神兽养成 🐱',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
    show: false,
    backgroundColor: '#FFF5EE',
    icon: appIconPath,
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https:')) {
      require('electron').shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  if (VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
    // DevTools disabled by default - press F12 to open if needed
    // mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

function createPetWindow(): void {
  const { width: screenWidth } = screen.getPrimaryDisplay().workAreaSize
  const savedScale = readNumberSetting('pet_window_scale', 1)
  const { width: petWidth, height: petHeight } = getPetWindowSize(savedScale)
  const defaultX = screenWidth - petWidth - 40
  const defaultY = 100
  const savedX = readNumberSetting('pet_window_x', defaultX)
  const savedY = readNumberSetting('pet_window_y', defaultY)
  const [safeX, safeY] = clampPetPosition(savedX, savedY, petWidth, petHeight)

  petWindow = new BrowserWindow({
    width: petWidth,
    height: petHeight,
    x: safeX,
    y: safeY,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    title: '班级神兽 - 桌宠模式',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  })

  petWindow.setIgnoreMouseEvents(false)
  petWindow.setAlwaysOnTop(true, 'normal')

  if (VITE_DEV_SERVER_URL) {
    petWindow.loadURL(VITE_DEV_SERVER_URL + '#/pet-window')
  } else {
    petWindow.loadFile(path.join(__dirname, '../dist/index.html'), { hash: '/pet-window' })
  }

  petWindow.on('closed', () => {
    petWindow = null
  })
}

function createTray(): void {
  try {
    const iconPath = getAppIconPath() || ''
    const trayIcon = nativeImage.createFromPath(iconPath)
    tray = new Tray(trayIcon.resize({ width: 16, height: 16 }))
  } catch {
    const emptyIcon = nativeImage.createEmpty()
    tray = new Tray(emptyIcon)
  }

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        if (!isUsableWindow(mainWindow)) {
          createMainWindow()
          return
        }
        mainWindow.show()
        mainWindow.focus()
      },
    },
    {
      label: '切换桌宠模式',
      click: () => togglePetMode(),
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => app.quit(),
    },
  ])

  tray.setToolTip('班级神兽养成 🐱')
  tray.setContextMenu(contextMenu)

  tray.on('double-click', () => {
    if (!isUsableWindow(mainWindow)) {
      createMainWindow()
      return
    }
    mainWindow.show()
    mainWindow.focus()
  })
}

ipcMain.handle('toggle-pet-mode', () => {
  togglePetMode()
})

function togglePetMode(): void {
  if (petWindow && petWindow.isDestroyed()) {
    petWindow = null
  }

  if (isUsableWindow(petWindow)) {
    petWindow.close()
    if (isUsableWindow(mainWindow)) {
      mainWindow.show()
      mainWindow.focus()
    } else {
      createMainWindow()
    }
  } else {
    createPetWindow()
    if (isUsableWindow(mainWindow)) {
      mainWindow.minimize()
    }
  }
}

ipcMain.on('pet-window-move', (_event, { x, y }) => {
  if (isUsableWindow(petWindow)) {
    const [winX, winY] = petWindow.getPosition()
    const [width, height] = petWindow.getSize()
    const [nextX, nextY] = clampPetPosition(winX + x, winY + y, width, height)
    petWindow.setPosition(nextX, nextY)
  }
})

ipcMain.handle('pet-window-save-position', () => {
  if (!isUsableWindow(petWindow)) return null
  const [x, y] = petWindow.getPosition()
  writeSetting('pet_window_x', String(x))
  writeSetting('pet_window_y', String(y))
  return { x, y }
})

// IPC: Resize pet window
ipcMain.handle('pet-window-resize', (_event, scale: number) => {
  if (isUsableWindow(petWindow)) {
    const nextSize = getPetWindowSize(scale)
    petWindow.setSize(nextSize.width, nextSize.height)
    const [x, y] = petWindow.getPosition()
    const [width, height] = petWindow.getSize()
    const [safeX, safeY] = clampPetPosition(x, y, width, height)
    petWindow.setPosition(safeX, safeY)
    writeSetting('pet_window_scale', String(scale))
    writeSetting('pet_window_x', String(safeX))
    writeSetting('pet_window_y', String(safeY))
  }
  return scale
})

ipcMain.handle('pet-window-close', () => {
  if (isUsableWindow(petWindow)) {
    petWindow.close()
  }
  petWindow = null
})

ipcMain.handle('app:getVersion', () => {
  return app.getVersion()
})

app.whenReady().then(async () => {
  // Register custom protocol for local file access
  protocol.handle('local-file', (request) => {
    try {
      const raw = request.url.slice('local-file://'.length)
      // The URL may or may not be encoded. Try decoded first, then raw.
      let filePath: string
      try {
        filePath = decodeURIComponent(raw)
      } catch {
        filePath = raw
      }
      // Replace forward slashes with system separator on Windows
      if (process.platform === 'win32') {
        filePath = filePath.replace(/\//g, '\\')
      }
      if (!fs.existsSync(filePath)) {
        return new Response('Not Found', { status: 404 })
      }
      const data = fs.readFileSync(filePath)
      const ext = path.extname(filePath).toLowerCase()
      const mimeTypes: Record<string, string> = {
        '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
        '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml',
        '.mp4': 'video/mp4', '.webm': 'video/webm',
        '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
      }
      return new Response(data, {
        headers: { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' },
      })
    } catch (e) {
      console.error('local-file protocol error:', e)
      return new Response('Error', { status: 500 })
    }
  })

  // Initialize database (async for sql.js WASM loading)
  await initDatabase()
  registerDatabaseHandlers()

  registerClipboardHandlers()
  registerAudioHandlers()
  registerFileHandlers()

  createMainWindow()
  createTray()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  // Keep running in tray on Windows
})

app.on('before-quit', () => {
  // Cleanup
})
