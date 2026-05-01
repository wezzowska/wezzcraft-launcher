const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const Store = require('electron-store');
const fs = require('fs');

const store = new Store();

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 750,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    resizable: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    backgroundColor: '#1a1a2e',
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  app.quit();
});

// Window controls
ipcMain.on('window-minimize', () => mainWindow.minimize());
ipcMain.on('window-maximize', () => {
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize();
  } else {
    mainWindow.maximize();
  }
});
ipcMain.on('window-close', () => mainWindow.close());

// Settings storage
ipcMain.handle('store-get', (event, key, defaultValue) => {
  return store.get(key, defaultValue);
});

ipcMain.handle('store-set', (event, key, value) => {
  store.set(key, value);
  return true;
});

// File dialogs
ipcMain.handle('select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  return result.filePaths[0] || null;
});

ipcMain.handle('select-file', async (event, filters) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: filters || [{ name: 'Jar Files', extensions: ['jar'] }],
  });
  return result.filePaths[0] || null;
});

ipcMain.handle('select-skin-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{ name: 'Skin Image', extensions: ['png'] }],
  });
  return result.filePaths[0] || null;
});

// Get app paths
ipcMain.handle('get-app-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('get-minecraft-path', () => {
  const platform = process.platform;
  if (platform === 'win32') {
    return path.join(process.env.APPDATA, '.minecraft');
  } else if (platform === 'darwin') {
    return path.join(process.env.HOME, 'Library', 'Application Support', 'minecraft');
  } else {
    return path.join(process.env.HOME, '.minecraft');
  }
});

// Open external links
ipcMain.on('open-external', (event, url) => {
  shell.openExternal(url);
});

// Mod management
ipcMain.handle('get-mods-list', async (event, modsDir) => {
  try {
    if (!fs.existsSync(modsDir)) {
      fs.mkdirSync(modsDir, { recursive: true });
      return [];
    }
    const files = fs.readdirSync(modsDir);
    return files
      .filter(f => f.endsWith('.jar'))
      .map(f => ({
        name: f.replace('.jar', ''),
        filename: f,
        path: path.join(modsDir, f),
        size: (fs.statSync(path.join(modsDir, f)).size / 1024 / 1024).toFixed(2) + ' MB',
        enabled: !f.endsWith('.disabled'),
      }));
  } catch (err) {
    console.error('Error reading mods directory:', err);
    return [];
  }
});

ipcMain.handle('copy-mod-file', async (event, srcPath, destDir) => {
  try {
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    const filename = path.basename(srcPath);
    const destPath = path.join(destDir, filename);
    fs.copyFileSync(srcPath, destPath);
    return { success: true, filename };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('delete-mod-file', async (event, filePath) => {
  try {
    fs.unlinkSync(filePath);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('toggle-mod', async (event, filePath, enabled) => {
  try {
    const dir = path.dirname(filePath);
    const basename = path.basename(filePath);
    let newName;
    if (enabled) {
      newName = basename.replace('.disabled', '');
    } else {
      newName = basename + '.disabled';
    }
    const newPath = path.join(dir, newName);
    fs.renameSync(filePath, newPath);
    return { success: true, newPath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});
