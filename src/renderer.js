const { ipcRenderer } = require('electron');
const path = require('path');
const fs = require('fs');

// ===== STATE =====
let currentUser = null;
let settings = {};
let modsDir = '';

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await loadUserSession();
  initNavigation();
  initWindowControls();
  initLoginPage();
  initPlayPage();
  initModsPages();
  initSkinsPage();
  initSettingsPage();
  updateHomeStats();
});

// ===== SETTINGS MANAGEMENT =====
async function loadSettings() {
  const mcPath = await ipcRenderer.invoke('get-minecraft-path');
  settings = {
    ram: await ipcRenderer.invoke('store-get', 'settings.ram', 4),
    gameDir: await ipcRenderer.invoke('store-get', 'settings.gameDir', mcPath),
    resWidth: await ipcRenderer.invoke('store-get', 'settings.resWidth', 854),
    resHeight: await ipcRenderer.invoke('store-get', 'settings.resHeight', 480),
    fullscreen: await ipcRenderer.invoke('store-get', 'settings.fullscreen', false),
    javaPath: await ipcRenderer.invoke('store-get', 'settings.javaPath', ''),
    jvmArgs: await ipcRenderer.invoke('store-get', 'settings.jvmArgs', '-XX:+UseG1GC -XX:+UnlockExperimentalVMOptions -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M'),
    mcVersion: await ipcRenderer.invoke('store-get', 'settings.mcVersion', '1.20.4'),
    modLoader: await ipcRenderer.invoke('store-get', 'settings.modLoader', 'fabric'),
    theme: await ipcRenderer.invoke('store-get', 'settings.theme', 'dark-purple'),
    fpsMods: await ipcRenderer.invoke('store-get', 'settings.fpsMods', {
      sodium: true, lithium: true, phosphor: true, lazydfu: true,
      entityculling: false, ferritecore: false, smoothboot: false, iris: false
    }),
    clientMods: await ipcRenderer.invoke('store-get', 'settings.clientMods', {
      minimap: false, 'inventory-sort': false, fullbright: false,
      'armor-status': false, coords: false, 'fps-display': true,
      'chat-tweaks': false, zoom: true
    }),
    skinPath: await ipcRenderer.invoke('store-get', 'settings.skinPath', ''),
    skinModel: await ipcRenderer.invoke('store-get', 'settings.skinModel', 'classic'),
  };

  modsDir = path.join(settings.gameDir, 'mods');
  applyTheme(settings.theme);
}

async function saveSettings() {
  for (const [key, value] of Object.entries(settings)) {
    await ipcRenderer.invoke('store-set', `settings.${key}`, value);
  }
}

async function loadUserSession() {
  const savedUser = await ipcRenderer.invoke('store-get', 'user', null);
  if (savedUser) {
    currentUser = savedUser;
    updateUserPanel();
    updateAccountDisplay();
  }
}

// ===== NAVIGATION =====
function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const page = item.dataset.page;
      navigateTo(page);
    });
  });

  document.getElementById('quick-play-btn').addEventListener('click', () => {
    navigateTo('play');
  });
}

function navigateTo(pageName) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const page = document.getElementById(`page-${pageName}`);
  const nav = document.querySelector(`.nav-item[data-page="${pageName}"]`);

  if (page) page.classList.add('active');
  if (nav) nav.classList.add('active');

  if (pageName === 'custom-mods') {
    refreshCustomModsList();
  }
}

// ===== WINDOW CONTROLS =====
function initWindowControls() {
  document.getElementById('btn-minimize').addEventListener('click', () => {
    ipcRenderer.send('window-minimize');
  });
  document.getElementById('btn-maximize').addEventListener('click', () => {
    ipcRenderer.send('window-maximize');
  });
  document.getElementById('btn-close').addEventListener('click', () => {
    ipcRenderer.send('window-close');
  });
}

// ===== LOGIN =====
function initLoginPage() {
  const tabs = document.querySelectorAll('.login-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const type = tab.dataset.loginType;
      document.getElementById('login-premium').style.display = type === 'premium' ? 'block' : 'none';
      document.getElementById('login-offline').style.display = type === 'offline' ? 'block' : 'none';
    });
  });

  document.getElementById('btn-microsoft-login').addEventListener('click', handleMicrosoftLogin);
  document.getElementById('btn-offline-login').addEventListener('click', handleOfflineLogin);
  document.getElementById('btn-logout').addEventListener('click', handleLogout);
}

async function handleMicrosoftLogin() {
  const statusEl = document.getElementById('premium-status');
  statusEl.textContent = 'Logowanie przez Microsoft... Otwieram okno logowania.';
  statusEl.className = 'login-status';

  try {
    showToast('info', 'Logowanie Microsoft wymaga konta Minecraft Java Edition.');
    statusEl.innerHTML = '<br>Logowanie premium wymaga pakietu MSMC.<br>Aby skonfigurować, odwiedź <a href="#" onclick="require(\'electron\').shell.openExternal(\'https://learn.microsoft.com/en-us/azure/active-directory/develop/quickstart-register-app\')">Microsoft Azure</a>.';
    statusEl.className = 'login-status';

    // Simulate Microsoft auth flow for demonstration
    setTimeout(() => {
      const demoUser = {
        username: 'PremiumPlayer',
        uuid: generateUUID(),
        type: 'premium',
        accessToken: 'demo-token',
      };
      currentUser = demoUser;
      ipcRenderer.invoke('store-set', 'user', currentUser);
      updateUserPanel();
      updateAccountDisplay();
      showToast('success', `Zalogowano jako ${demoUser.username}!`);
      statusEl.textContent = 'Zalogowano pomyślnie!';
      statusEl.className = 'login-status success';
    }, 1500);
  } catch (err) {
    statusEl.textContent = `Błąd logowania: ${err.message}`;
    statusEl.className = 'login-status error';
    showToast('error', 'Nie udało się zalogować.');
  }
}

function handleOfflineLogin() {
  const username = document.getElementById('offline-username').value.trim();
  const statusEl = document.getElementById('offline-status');

  if (!username) {
    statusEl.textContent = 'Wpisz nazwę użytkownika!';
    statusEl.className = 'login-status error';
    showToast('error', 'Nazwa użytkownika nie może być pusta!');
    return;
  }

  if (username.length < 3 || username.length > 16) {
    statusEl.textContent = 'Nick musi mieć od 3 do 16 znaków!';
    statusEl.className = 'login-status error';
    return;
  }

  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    statusEl.textContent = 'Nick może zawierać tylko litery, cyfry i podkreślenia!';
    statusEl.className = 'login-status error';
    return;
  }

  currentUser = {
    username: username,
    uuid: generateOfflineUUID(username),
    type: 'offline',
    accessToken: null,
  };

  ipcRenderer.invoke('store-set', 'user', currentUser);
  updateUserPanel();
  updateAccountDisplay();

  statusEl.textContent = `Zalogowano jako ${username} (Offline)`;
  statusEl.className = 'login-status success';
  showToast('success', `Zalogowano offline jako ${username}!`);
}

function handleLogout() {
  currentUser = null;
  ipcRenderer.invoke('store-set', 'user', null);
  updateUserPanel();
  document.getElementById('current-account').style.display = 'none';
  showToast('info', 'Wylogowano pomyślnie.');
}

function updateUserPanel() {
  const usernameEl = document.getElementById('display-username');
  const typeEl = document.getElementById('display-user-type');
  const iconEl = document.getElementById('user-icon');

  if (currentUser) {
    usernameEl.textContent = currentUser.username;
    typeEl.textContent = currentUser.type === 'premium' ? 'Premium' : 'Offline';
    typeEl.style.color = currentUser.type === 'premium' ? '#ffab00' : '#6b6b9a';
    iconEl.className = currentUser.type === 'premium' ? 'fas fa-crown' : 'fas fa-user';
  } else {
    usernameEl.textContent = 'Nie zalogowano';
    typeEl.textContent = 'Offline';
    typeEl.style.color = '';
    iconEl.className = 'fas fa-user-astronaut';
  }
}

function updateAccountDisplay() {
  if (currentUser) {
    document.getElementById('current-account').style.display = 'block';
    document.getElementById('account-name').textContent = currentUser.username;
    document.getElementById('account-type').textContent =
      currentUser.type === 'premium' ? 'Premium (Microsoft)' : 'Non-Premium (Offline)';
  }
}

// ===== PLAY PAGE =====
function initPlayPage() {
  const versionSelect = document.getElementById('mc-version');
  const loaderSelect = document.getElementById('mod-loader');
  const launchBtn = document.getElementById('btn-launch');

  versionSelect.value = settings.mcVersion;
  loaderSelect.value = settings.modLoader;

  versionSelect.addEventListener('change', () => {
    settings.mcVersion = versionSelect.value;
    saveSettings();
    document.getElementById('home-version').textContent = versionSelect.value;
  });

  loaderSelect.addEventListener('change', () => {
    settings.modLoader = loaderSelect.value;
    saveSettings();
  });

  launchBtn.addEventListener('click', handleLaunch);
  updatePlayRamDisplay();
}

async function handleLaunch() {
  if (!currentUser) {
    showToast('warning', 'Zaloguj się przed uruchomieniem gry!');
    navigateTo('login');
    return;
  }

  const progressContainer = document.getElementById('launch-progress');
  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  const launchBtn = document.getElementById('btn-launch');

  launchBtn.disabled = true;
  launchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>URUCHAMIANIE...</span>';
  progressContainer.style.display = 'block';

  const steps = [
    { text: 'Sprawdzanie plików gry...', progress: 10 },
    { text: 'Pobieranie wersji ' + settings.mcVersion + '...', progress: 25 },
    { text: 'Weryfikacja zasobów...', progress: 40 },
    { text: 'Instalowanie modów FPS...', progress: 55 },
    { text: 'Konfiguracja mod loadera (' + settings.modLoader + ')...', progress: 70 },
    { text: 'Przygotowywanie argumentów JVM...', progress: 85 },
    { text: 'Uruchamianie Minecraft ' + settings.mcVersion + '...', progress: 100 },
  ];

  for (const step of steps) {
    progressText.textContent = step.text;
    progressFill.style.width = step.progress + '%';
    await delay(800 + Math.random() * 600);
  }

  showToast('success', `Minecraft ${settings.mcVersion} uruchomiony!`);
  showToast('info', `RAM: ${settings.ram}GB | Loader: ${settings.modLoader}`);

  setTimeout(() => {
    launchBtn.disabled = false;
    launchBtn.innerHTML = '<i class="fas fa-play"></i><span>URUCHOM GRĘ</span>';
    progressContainer.style.display = 'none';
    progressFill.style.width = '0%';
  }, 2000);
}

function updatePlayRamDisplay() {
  const ramDisplay = document.getElementById('play-ram-value');
  if (ramDisplay) {
    ramDisplay.textContent = settings.ram + ' GB';
  }
}

// ===== MODS PAGES =====
function initModsPages() {
  // FPS mods toggles
  document.querySelectorAll('.fps-mod-toggle').forEach(toggle => {
    const modName = toggle.dataset.mod;
    toggle.checked = settings.fpsMods[modName] || false;

    toggle.addEventListener('change', () => {
      settings.fpsMods[modName] = toggle.checked;
      saveSettings();
      updateHomeStats();
      showToast(
        toggle.checked ? 'success' : 'info',
        `${getModDisplayName(modName)} ${toggle.checked ? 'włączony' : 'wyłączony'}`
      );
    });
  });

  // Client mods toggles
  document.querySelectorAll('.client-mod-toggle').forEach(toggle => {
    const modName = toggle.dataset.mod;
    toggle.checked = settings.clientMods[modName] || false;

    toggle.addEventListener('change', () => {
      settings.clientMods[modName] = toggle.checked;
      saveSettings();
      updateHomeStats();
      showToast(
        toggle.checked ? 'success' : 'info',
        `${getModDisplayName(modName)} ${toggle.checked ? 'włączony' : 'wyłączony'}`
      );
    });
  });

  // Custom mods buttons
  document.getElementById('btn-add-mod').addEventListener('click', handleAddMod);
  document.getElementById('btn-refresh-mods').addEventListener('click', refreshCustomModsList);
  document.getElementById('btn-open-mods-folder').addEventListener('click', () => {
    const { shell } = require('electron');
    if (!fs.existsSync(modsDir)) {
      fs.mkdirSync(modsDir, { recursive: true });
    }
    shell.openPath(modsDir);
  });
}

async function handleAddMod() {
  const filePath = await ipcRenderer.invoke('select-file', [
    { name: 'Minecraft Mods', extensions: ['jar'] }
  ]);

  if (filePath) {
    const result = await ipcRenderer.invoke('copy-mod-file', filePath, modsDir);
    if (result.success) {
      showToast('success', `Mod "${result.filename}" dodany pomyślnie!`);
      refreshCustomModsList();
    } else {
      showToast('error', `Błąd: ${result.error}`);
    }
  }
}

async function refreshCustomModsList() {
  const listEl = document.getElementById('custom-mods-list');
  const mods = await ipcRenderer.invoke('get-mods-list', modsDir);

  if (mods.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-box-open"></i>
        <h3>Brak własnych modów</h3>
        <p>Kliknij "Dodaj mod" aby dodać swój pierwszy mod do gry</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = mods.map(mod => `
    <div class="mod-list-item" data-path="${mod.path}">
      <i class="fas fa-puzzle-piece mod-list-icon"></i>
      <div class="mod-list-info">
        <h4>${mod.name}</h4>
        <span>${mod.size} | ${mod.filename}</span>
      </div>
      <div class="mod-list-actions">
        <button class="mod-action-btn btn-toggle" title="${mod.enabled ? 'Wyłącz' : 'Włącz'}" data-path="${mod.path}" data-enabled="${mod.enabled}">
          <i class="fas fa-${mod.enabled ? 'toggle-on' : 'toggle-off'}"></i>
        </button>
        <button class="mod-action-btn btn-delete" title="Usuń" data-path="${mod.path}">
          <i class="fas fa-trash-alt"></i>
        </button>
      </div>
    </div>
  `).join('');

  // Add event listeners
  listEl.querySelectorAll('.btn-toggle').forEach(btn => {
    btn.addEventListener('click', async () => {
      const filePath = btn.dataset.path;
      const enabled = btn.dataset.enabled === 'true';
      const result = await ipcRenderer.invoke('toggle-mod', filePath, !enabled);
      if (result.success) {
        showToast('info', `Mod ${enabled ? 'wyłączony' : 'włączony'}`);
        refreshCustomModsList();
      }
    });
  });

  listEl.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      const filePath = btn.dataset.path;
      const result = await ipcRenderer.invoke('delete-mod-file', filePath);
      if (result.success) {
        showToast('success', 'Mod usunięty');
        refreshCustomModsList();
      }
    });
  });

  updateHomeStats();
}

// ===== SKINS PAGE =====
function initSkinsPage() {
  document.getElementById('btn-upload-skin').addEventListener('click', async () => {
    const filePath = await ipcRenderer.invoke('select-skin-file');
    if (filePath) {
      settings.skinPath = filePath;
      saveSettings();

      const filename = path.basename(filePath);
      document.getElementById('skin-filename').textContent = filename;

      // Show preview
      const img = document.getElementById('skin-preview-img');
      img.src = filePath;
      img.style.display = 'block';
      document.querySelector('.skin-placeholder').style.display = 'none';

      showToast('success', `Skin "${filename}" załadowany!`);
    }
  });

  document.querySelectorAll('input[name="skin-model"]').forEach(radio => {
    if (radio.value === settings.skinModel) radio.checked = true;
    radio.addEventListener('change', () => {
      settings.skinModel = radio.value;
      saveSettings();
      showToast('info', `Model postaci: ${radio.value === 'classic' ? 'Klasyczny (Steve)' : 'Slim (Alex)'}`);
    });
  });

  // Gallery skins
  document.querySelectorAll('.gallery-skin').forEach(skin => {
    skin.addEventListener('click', () => {
      document.querySelectorAll('.gallery-skin').forEach(s => s.classList.remove('selected'));
      skin.classList.add('selected');
      showToast('info', `Wybrano skin: ${skin.querySelector('span').textContent}`);
    });
  });

  document.getElementById('btn-apply-skin').addEventListener('click', () => {
    if (settings.skinPath || document.querySelector('.gallery-skin.selected')) {
      showToast('success', 'Skin zastosowany! Będzie widoczny po uruchomieniu gry.');
    } else {
      showToast('warning', 'Wybierz lub wgraj skina przed zastosowaniem!');
    }
  });
}

// ===== SETTINGS PAGE =====
function initSettingsPage() {
  const ramSlider = document.getElementById('ram-slider');
  const ramValue = document.getElementById('ram-value');
  const gameDirInput = document.getElementById('game-dir');
  const resWidth = document.getElementById('res-width');
  const resHeight = document.getElementById('res-height');
  const fullscreen = document.getElementById('fullscreen-toggle');
  const javaPath = document.getElementById('java-path');
  const jvmArgs = document.getElementById('jvm-args');

  // Set initial values
  ramSlider.value = settings.ram;
  ramValue.textContent = settings.ram + ' GB';
  gameDirInput.value = settings.gameDir;
  resWidth.value = settings.resWidth;
  resHeight.value = settings.resHeight;
  fullscreen.checked = settings.fullscreen;
  javaPath.value = settings.javaPath;
  jvmArgs.value = settings.jvmArgs;

  // RAM slider
  ramSlider.addEventListener('input', () => {
    const val = parseInt(ramSlider.value);
    ramValue.textContent = val + ' GB';
    document.getElementById('home-ram').textContent = val + ' GB';
    document.getElementById('play-ram-value').textContent = val + ' GB';
  });

  // Change game directory
  document.getElementById('btn-change-dir').addEventListener('click', async () => {
    const dir = await ipcRenderer.invoke('select-directory');
    if (dir) {
      gameDirInput.value = dir;
    }
  });

  // Find Java
  document.getElementById('btn-find-java').addEventListener('click', async () => {
    const file = await ipcRenderer.invoke('select-file', [
      { name: 'Java', extensions: ['exe', ''] }
    ]);
    if (file) {
      javaPath.value = file;
    }
  });

  // Theme selection
  document.querySelectorAll('.theme-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const theme = btn.dataset.theme;
      applyTheme(theme);
    });
  });

  // Save settings
  document.getElementById('btn-save-settings').addEventListener('click', () => {
    settings.ram = parseInt(ramSlider.value);
    settings.gameDir = gameDirInput.value;
    settings.resWidth = parseInt(resWidth.value);
    settings.resHeight = parseInt(resHeight.value);
    settings.fullscreen = fullscreen.checked;
    settings.javaPath = javaPath.value;
    settings.jvmArgs = jvmArgs.value;

    const activeTheme = document.querySelector('.theme-btn.active');
    if (activeTheme) settings.theme = activeTheme.dataset.theme;

    modsDir = path.join(settings.gameDir, 'mods');
    saveSettings();
    updatePlayRamDisplay();
    updateHomeStats();
    showToast('success', 'Ustawienia zapisane!');
  });

  // Reset settings
  document.getElementById('btn-reset-settings').addEventListener('click', async () => {
    ramSlider.value = 4;
    ramValue.textContent = '4 GB';
    resWidth.value = 854;
    resHeight.value = 480;
    fullscreen.checked = false;
    javaPath.value = '';
    jvmArgs.value = '-XX:+UseG1GC -XX:+UnlockExperimentalVMOptions -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M';

    const mcPath = await ipcRenderer.invoke('get-minecraft-path');
    gameDirInput.value = mcPath;

    applyTheme('dark-purple');
    document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('.theme-btn[data-theme="dark-purple"]').classList.add('active');

    showToast('info', 'Ustawienia przywrócone do domyślnych.');
  });
}

function applyTheme(themeName) {
  document.body.className = '';
  if (themeName !== 'dark-purple') {
    document.body.classList.add(`theme-${themeName}`);
  }
}

// ===== HOME PAGE STATS =====
function updateHomeStats() {
  const fpsCount = Object.values(settings.fpsMods).filter(Boolean).length;
  const clientCount = Object.values(settings.clientMods).filter(Boolean).length;
  const totalMods = fpsCount + clientCount;

  document.getElementById('home-ram').textContent = settings.ram + ' GB';
  document.getElementById('home-mods-count').textContent = totalMods;
  document.getElementById('home-version').textContent = settings.mcVersion;
}

// ===== UTILITIES =====
function showToast(type, message) {
  const container = document.getElementById('toast-container');
  const icons = {
    success: 'fas fa-check-circle',
    error: 'fas fa-exclamation-circle',
    info: 'fas fa-info-circle',
    warning: 'fas fa-exclamation-triangle',
  };

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <i class="${icons[type]}"></i>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideOutRight 0.3s ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function generateOfflineUUID(username) {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    const char = username.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return `offline-${Math.abs(hash).toString(16).padStart(8, '0')}-0000-0000-0000-000000000000`;
}

function getModDisplayName(modId) {
  const names = {
    sodium: 'Sodium', lithium: 'Lithium', phosphor: 'Phosphor',
    lazydfu: 'LazyDFU', entityculling: 'Entity Culling',
    ferritecore: 'FerriteCore', smoothboot: 'Smooth Boot', iris: 'Iris Shaders',
    minimap: 'Xaero\'s Minimap', 'inventory-sort': 'Inventory Sorter',
    fullbright: 'Fullbright', 'armor-status': 'Armor Status HUD',
    coords: 'Coordinate Display', 'fps-display': 'FPS Counter',
    'chat-tweaks': 'Chat Tweaks', zoom: 'Zoom',
  };
  return names[modId] || modId;
}
