const { app, BrowserWindow, protocol, net, session } = require('electron')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const fs = require('node:fs')
const root = path.join(__dirname, 'dist')
const policy =
  "default-src 'self'; img-src 'self' blob:; connect-src 'self' https://*.workers.dev; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
protocol.registerSchemesAsPrivileged([
  { scheme: 'luup', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.whenReady().then(() => {
    app.setAppUserModelId('app.luup.planner')
    protocol.handle('luup', async (request) => {
      const u = new URL(request.url)
      if (u.host !== 'app' || !/^\/(assets\/)?[a-zA-Z0-9_.-]+$/.test(u.pathname))
        return new Response(null, { status: 404 })
      const file = path.resolve(root, '.' + u.pathname)
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
        return new Response(null, { status: 404 })
      const response = await net.fetch(pathToFileURL(file).href)
      const headers = new Headers(response.headers)
      headers.set('Content-Security-Policy', policy)
      return new Response(response.body, { headers, status: response.status })
    })
    session.defaultSession.setPermissionRequestHandler((_web, _permission, cb) => cb(false))
    session.defaultSession.setPermissionCheckHandler(() => false)
    if (process.platform === 'win32' && process.env.LOCALAPPDATA) {
      const { ipcMain } = require('electron')
      const codePath = path.join(process.env.LOCALAPPDATA, 'LuupSync', 'pairing-code.txt')
      for (const action of ['setup-available', 'setup-connect']) {
        ipcMain.handle(action, (event) => {
          if (
            event.sender !== win.webContents ||
            event.senderFrame !== win.webContents.mainFrame ||
            event.senderFrame.url !== 'luup://app/index.html'
          )
            return null
          if (action === 'setup-available') return fs.existsSync(codePath)
          return fs.readFileSync(codePath, 'utf8').trim()
        })
      }
    }
    const win = new BrowserWindow({
      width: 1400,
      height: 960,
      minWidth: 360,
      minHeight: 520,
      title: 'Luup',
      ...(process.platform === 'win32'
        ? {
            titleBarStyle: 'hidden',
            titleBarOverlay: { color: '#00000000', symbolColor: '#fffaf5', height: 52 },
          }
        : {}),
      backgroundColor: '#090909',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    })
    win.on('page-title-updated', (event) => event.preventDefault())
    win.removeMenu()
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    win.webContents.on('will-attach-webview', (e) => e.preventDefault())
    win.webContents.on('will-navigate', (e) => e.preventDefault())
    app.on('second-instance', () => {
      if (win.isMinimized()) win.restore()
      win.focus()
    })
    win.once('ready-to-show', () => win.show())
    if (app.isPackaged && process.platform === 'win32' && !app.commandLine.hasSwitch('user-data-dir')) {
      require('./updater.cjs').start(app)
    }
    win.loadURL('luup://app/index.html')
  })
  app.on('window-all-closed', () => app.quit())
}
