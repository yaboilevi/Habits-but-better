const { app, BrowserWindow, shell } = require('electron');
const fs = require('fs');
const path = require('path');

// Portable build: keep saved data in a folder next to the .exe (if writable),
// otherwise fall back to the default per-user app data folder.
const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
if (portableDir) {
  const dataDir = path.join(portableDir, 'HabitsData');
  try {
    fs.mkdirSync(dataDir, { recursive: true });
    fs.accessSync(dataDir, fs.constants.W_OK);
    app.setPath('userData', dataDir);
  } catch (err) { /* keep default */ }
}

function createWindow(file = 'index.html') {
  const win = new BrowserWindow({
    width: 1200,
    height: 860,
    minWidth: 720,
    minHeight: 600,
    title: 'Habits But Better',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, 'www', file));
  // Local app pages (for example Research, which opens with target="_blank") open in a new app window.
  // Anything else opens in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('file://')) {
      const local = url.split(/[?#]/)[0];
      const page = decodeURIComponent(path.basename(local));
      createWindow(page);
    } else {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); }
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
