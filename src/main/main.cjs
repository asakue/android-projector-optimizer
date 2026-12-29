const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const AdbManager = require('../core/adb.cjs');
const StateStore = require('../core/state-store.cjs');
const { scanLocalAdbDevices } = require('../core/discovery.cjs');
const { isValidIp, isValidPackageName, isPackageProtected, isSafeDownloadUrl } = require('../core/security.cjs');

const debloatPresets = require('../data/debloat-presets.json');
const appsCatalog = require('../data/apps-catalog.json');
const { version: APP_VERSION } = require('../../package.json');

const adb = new AdbManager();
let stateStore = null;
let mainWindow = null;

process.on('uncaughtException', (err) => {
  console.error('[Android Projector Optimizer] Uncaught Exception:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[Android Projector Optimizer] Unhandled Rejection:', reason);
});

function enrichPackages(rawPackages, serial) {
  const presetMap = new Map(debloatPresets.map(p => [p.id, p]));
  const saved = stateStore ? stateStore.getDeviceState(serial) : { disabledByApp: [], restrictedBgByApp: [] };
  const restrictedSet = new Set(saved.restrictedBgByApp || []);
  const disabledByAppSet = new Set(saved.disabledByApp || []);

  return rawPackages.map(pkg => {
    const preset = presetMap.get(pkg.id);
    const isProt = pkg.isProtected || isPackageProtected(pkg.id);
    return {
      id: pkg.id,
      name: preset ? preset.name : pkg.id,
      category: preset ? preset.category : (pkg.isThirdParty ? 'user' : 'system'),
      risk: isProt ? 'protected' : (preset ? preset.risk : (pkg.isThirdParty ? 'safe' : 'system')),
      description: preset
        ? preset.description
        : (pkg.isDynamicProtected
          ? (pkg.dynamicReason === 'home'
            ? 'Активный домашний экран (защищен динамически)'
            : 'Компонент недавних приложений (защищен динамически)')
          : (isProt
            ? 'Критически важный системный компонент (защищен от отключения)'
            : (pkg.isThirdParty ? 'Пользовательское приложение' : 'Системный пакет Android'))),
      recommended: isProt ? false : (preset ? preset.recommended : false),
      isThirdParty: pkg.isThirdParty,
      isDisabled: pkg.isDisabled,
      isSystem: pkg.isSystem,
      isProtected: isProt,
      isDynamicProtected: Boolean(pkg.isDynamicProtected),
      isBgRestricted: restrictedSet.has(pkg.id),
      disabledByApp: disabledByAppSet.has(pkg.id)
    };
  });
}

function createWindow() {
  const iconCandidates = [
    path.join(__dirname, '../../build/icon.png'),
    process.resourcesPath ? path.join(process.resourcesPath, 'icon.png') : null
  ].filter(Boolean);
  const windowIcon = iconCandidates.find(p => fs.existsSync(p));

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 1060,
    minHeight: 700,
    backgroundColor: '#090a0d',
    title: 'Android Projector Optimizer',
    ...(windowIcon ? { icon: windowIcon } : {}),
    webPreferences: {
      preload: path.join(__dirname, '../preload/preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    },
    autoHideMenuBar: true
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../../index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  stateStore = new StateStore(app.getPath('userData'));
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  adb.killAllProcesses();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Hardened HTTPS-only download utility with redirect validation and full error cleanup
function downloadFile(targetUrl, destPath, onProgress, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (!isSafeDownloadUrl(targetUrl)) {
      return reject(new Error('URL для скачивания должен использовать HTTPS и входить в список доверенных доменов.'));
    }
    if (maxRedirects <= 0) {
      return reject(new Error('Слишком много HTTP-перенаправлений.'));
    }

    let settled = false;
    let file = null;

    const cleanupFile = () => {
      if (file) {
        try { file.destroy(); } catch (_) {}
      }
      try { if (fs.existsSync(destPath)) fs.unlinkSync(destPath); } catch (_) {}
    };

    const fail = (err) => {
      if (settled) return;
      settled = true;
      cleanupFile();
      reject(err);
    };

    const request = https.get(
      targetUrl,
      { headers: { 'User-Agent': `AndroidProjectorOptimizer/${APP_VERSION}` } },
      (response) => {
        response.on('error', (err) => fail(err));

        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          let nextUrl;
          try {
            nextUrl = new URL(response.headers.location, targetUrl).toString();
          } catch (_) {
            response.resume();
            return fail(new Error('Некорректный адрес перенаправления'));
          }
          response.resume();
          if (settled) return;
          settled = true;
          downloadFile(nextUrl, destPath, onProgress, maxRedirects - 1)
            .then(resolve)
            .catch(reject);
          return;
        }

        if (response.statusCode !== 200) {
          response.resume();
          return fail(new Error(`Ошибка сервера загрузки: HTTP ${response.statusCode}`));
        }

        file = fs.createWriteStream(destPath);
        let writeFinished = false;
        file.on('error', (err) => fail(err));

        const totalBytes = parseInt(response.headers['content-length'] || '0', 10);
        let receivedBytes = 0;

        response.on('data', (chunk) => {
          receivedBytes += chunk.length;
          if (totalBytes > 0 && onProgress) {
            const percent = Math.min(100, Math.round((receivedBytes / totalBytes) * 100));
            onProgress(percent, receivedBytes, totalBytes);
          }
        });

        response.pipe(file);

        file.on('finish', () => {
          writeFinished = true;
        });
        file.on('close', () => {
          if (settled) return;
          if (writeFinished) {
            settled = true;
            resolve(destPath);
          } else {
            fail(new Error('Поток записи APK закрыт до завершения загрузки'));
          }
        });
      }
    );

    request.on('error', (err) => fail(err));
    request.setTimeout(45000, () => {
      request.destroy(new Error('Таймаут соединения при загрузке APK'));
    });
  });
}

// IPC Handlers
ipcMain.handle('adb:get-devices', async () => adb.getDevices());

ipcMain.handle('adb:connect-wifi', async (_, { ip, port }) => {
  if (!isValidIp(ip)) return { success: false, message: 'Некорректный формат IPv4-адреса' };
  return await adb.connectWifi(ip, port);
});

ipcMain.handle('adb:disconnect-wifi', async (_, { ip, port }) => adb.disconnectWifi(ip, port));
ipcMain.handle('adb:enable-tcpip', async (_, { serial, port }) => adb.enableTcpip(serial, port));

ipcMain.handle('adb:get-full-snapshot', async (_, serial) => {
  const snap = await adb.getFullSnapshot(serial);
  if (!snap) return null;
  snap.savedState = stateStore ? stateStore.getDeviceState(serial) : null;
  return snap;
});

ipcMain.handle('adb:get-saved-state', async (_, serial) => {
  return stateStore ? stateStore.getDeviceState(serial) : null;
});

ipcMain.handle('adb:get-device-info', async (_, serial) => adb.getDeviceInfo(serial));
ipcMain.handle('adb:get-memory-stats', async (_, serial) => adb.getMemoryStats(serial));
ipcMain.handle('adb:get-storage-stats', async (_, serial) => adb.getStorageStats(serial));

ipcMain.handle('adb:get-packages', async (_, serial) => {
  const raw = await adb.getPackages(serial);
  return enrichPackages(raw, serial);
});

ipcMain.handle('adb:set-package-state', async (_, { serial, packageName, enable, dynamicProtected }) => {
  if (!isValidPackageName(packageName)) {
    return { success: false, error: `Некорректное имя пакета: "${packageName}"` };
  }
  if (!enable && isPackageProtected(packageName, dynamicProtected)) {
    return {
      success: false,
      error: `Пакет "${packageName}" защищен системой от отключения во избежание сбоев проектора.`
    };
  }
  const res = await adb.setPackageState(serial, packageName, enable, dynamicProtected);
  if (res.success && stateStore) {
    if (enable) stateStore.removeDisabledPackage(serial, packageName);
    else stateStore.recordDisabledPackage(serial, packageName);
  }
  return res;
});

ipcMain.handle('adb:set-bg-restriction', async (_, { serial, packageName, restrict }) => {
  const res = await adb.setBackgroundRestriction(serial, packageName, restrict);
  if (res.success && stateStore) {
    stateStore.recordBgRestriction(serial, packageName, restrict);
  }
  return res;
});

ipcMain.handle('adb:batch-restrict-bg', async (_, { serial, packageNames }) => {
  const res = await adb.batchRestrictBackground(serial, packageNames);
  if (res.success && stateStore) {
    const applied = Array.isArray(res.appliedPackages) ? res.appliedPackages : packageNames;
    for (const pkg of applied) stateStore.recordBgRestriction(serial, pkg, true);
  }
  return res;
});

ipcMain.handle('adb:set-animation-scale', async (_, { serial, scale }) => {
  const res = await adb.setAnimationScale(serial, scale);
  if (res.success && stateStore) {
    const saved = stateStore.saveTweaks(serial, { animationScale: res.scale });
    await adb.syncBootPersistScript(serial, saved).catch(() => {});
  }
  return res;
});

ipcMain.handle('adb:set-picture-settings', async (_, { serial, brightness, sharpness, contrast, saturation, backlight, enhanceMode }) => {
  const res = await adb.setPictureSettings(serial, { brightness, sharpness, contrast, saturation, backlight, enhanceMode });
  if (res.success && stateStore) {
    const partial = {};
    if (brightness !== undefined && brightness !== null) partial.brightnessPercent = Number(brightness);
    if (sharpness !== undefined && sharpness !== null) partial.sharpness = Number(sharpness);
    if (contrast !== undefined && contrast !== null) partial.contrast = Number(contrast);
    if (saturation !== undefined && saturation !== null) partial.saturation = Number(saturation);
    if (backlight !== undefined && backlight !== null) partial.backlight = Number(backlight);
    if (enhanceMode !== undefined && enhanceMode !== null) partial.enhanceMode = Number(enhanceMode);
    const saved = stateStore.saveTweaks(serial, partial);
    if (res.persistMethod !== 'amlogic_ssm') {
      const bootRes = await adb.syncBootPersistScript(serial, saved).catch(() => null);
      if (bootRes && !res.persistMethod) res.persistMethod = bootRes.method;
    }
  }
  return res;
});

ipcMain.handle('adb:disable-awlog', async (_, serial) => {
  const res = await adb.disableAllwinnerLogging(serial);
  if (res.success && stateStore) {
    const saved = stateStore.saveTweaks(serial, { awlogDisabled: true });
    await adb.syncBootPersistScript(serial, saved).catch(() => {});
  }
  return res;
});

ipcMain.handle('adb:configure-ntp', async (_, { serial, ntpServer, timezone }) => {
  const res = await adb.configureNtp(serial, { ntpServer, timezone });
  if (res.success && stateStore) {
    const saved = stateStore.saveTweaks(serial, { ntpServer: res.ntpServer });
    await adb.syncBootPersistScript(serial, saved).catch(() => {});
  }
  return res;
});

ipcMain.handle('adb:compile-speed', async (_, { serial, packageName, mode }) => {
  return await adb.compilePackage(serial, packageName, mode || 'speed-profile');
});

ipcMain.handle('adb:clean-cache', async (_, serial) => adb.cleanCacheAndLogs(serial));
ipcMain.handle('adb:capture-screen', async (_, serial) => adb.captureScreen(serial));
ipcMain.handle('adb:send-key', async (_, { serial, keyCode }) => adb.sendKey(serial, keyCode));
ipcMain.handle('adb:send-text', async (_, { serial, text }) => adb.sendText(serial, text));
ipcMain.handle('adb:trigger-autofocus', async (_, { serial, profile }) => adb.triggerAutoFocus(serial, profile));
ipcMain.handle('adb:trigger-auto-keystone', async (_, serial) => adb.triggerAutoKeystone(serial));
ipcMain.handle('adb:adjust-focus', async (_, { serial, direction, profile, steps }) => adb.adjustFocus(serial, direction, profile, steps));
ipcMain.handle('adb:open-keystone', async (_, serial) => adb.openKeystoneSettings(serial));
ipcMain.handle('adb:reboot', async (_, serial) => adb.rebootDevice(serial));

ipcMain.handle('apps:get-catalog', async () => appsCatalog);

ipcMain.handle('apps:install-app', async (event, { serial, appId }) => {
  const appItem = appsCatalog.find(a => a.id === appId);
  if (!appItem) return { success: false, error: 'Приложение не найдено в каталоге' };

  const tempDir = app.getPath('temp');
  const destPath = path.join(tempDir, `projector_app_${Date.now()}_${appId}.apk`);

  try {
    event.sender.send('apps:install-progress', { appId, status: 'downloading', percent: 0 });
    await downloadFile(appItem.downloadUrl, destPath, (percent) => {
      if (!event.sender.isDestroyed()) {
        event.sender.send('apps:install-progress', { appId, status: 'downloading', percent });
      }
    });

    if (!event.sender.isDestroyed()) {
      event.sender.send('apps:install-progress', { appId, status: 'installing', percent: 100 });
    }
    const res = await adb.installApk(serial, destPath);

    if (res.success && appItem.packageName) {
      await adb.compilePackage(serial, appItem.packageName, 'speed-profile').catch(() => {});
    }

    try { fs.unlinkSync(destPath); } catch (_) {}
    return res;
  } catch (err) {
    try { fs.unlinkSync(destPath); } catch (_) {}
    return { success: false, error: err.message };
  }
});

ipcMain.handle('adb:batch-optimize', async (_, { serial, options = {} }) => {
  const steps = [];
  const beforeSnap = await adb.getFullSnapshot(serial);
  const beforeMem = beforeSnap ? beforeSnap.memory : await adb.getMemoryStats(serial);
  const dynamicProtected = beforeSnap ? new Set(beforeSnap.dynamicProtected || []) : null;
  const tweaksToSave = {};

  // 1. Animation scaling
  if (options.animations !== false) {
    const scale = options.animationScale !== undefined ? Number(options.animationScale) : 0.5;
    const animRes = await adb.setAnimationScale(serial, scale);
    if (animRes.success) {
      tweaksToSave.animationScale = scale;
      steps.push(`Масштаб системных анимаций ускорен до ${scale}x${animRes.verified ? ' (подтверждено)' : ''}`);
    }
  }

  // 2. Cache, logs & Allwinner awlogd/kmsgd cleanup
  if (options.cleanLogs !== false) {
    const awRes = await adb.disableAllwinnerLogging(serial);
    if (awRes.success) tweaksToSave.awlogDisabled = true;
    await adb.cleanCacheAndLogs(serial);
    steps.push('Кэши приложений очищены, постоянное логирование (awlogd/kmsgd) отключено');
  }

  // Single package scan for both debloat, background limits & ART compile
  const needPackages = options.debloat !== false || options.compileSpeed !== false || options.restrictBackground !== false;
  const packages = needPackages ? await adb.getPackages(serial) : [];

  // 3. Debloat recommended safe packages (respecting dynamic HOME/Recents protection)
  if (options.debloat !== false) {
    const presetMap = new Map(debloatPresets.filter(p => p.recommended).map(p => [p.id, p]));
    let disabledCount = 0;

    for (const pkg of packages) {
      if (!pkg.isProtected && !isPackageProtected(pkg.id, dynamicProtected) && presetMap.has(pkg.id) && !pkg.isDisabled) {
        const res = await adb.setPackageState(serial, pkg.id, false, dynamicProtected);
        if (res.success) {
          if (stateStore) stateStore.recordDisabledPackage(serial, pkg.id);
          disabledCount++;
        }
      }
    }
    steps.push(`Безопасно отключено ${disabledCount} рекламных и фоновых пакетов`);
  }

  // 4. Restrict background activity (appops) for installed 3rd-party apps (excluding launchers/keyboards)
  if (options.restrictBackground !== false) {
    const bgTargets = packages
      .filter(p => p.isThirdParty && !p.isDisabled && !p.isProtected && !isPackageProtected(p.id, dynamicProtected))
      .map(p => p.id);
    if (bgTargets.length > 0) {
      const bgRes = await adb.batchRestrictBackground(serial, bgTargets);
      if (stateStore) {
        const applied = Array.isArray(bgRes.appliedPackages) ? bgRes.appliedPackages : bgTargets;
        for (const pkg of applied) stateStore.recordBgRestriction(serial, pkg, true);
      }
      steps.push(`Ограничена фоновая работа (appops) для ${bgRes.count} сторонних приложений`);
    }
  }

  // 5. NTP time fix
  if (options.fixNtp !== false) {
    const ntpRes = await adb.configureNtp(serial, { ntpServer: 'ntp.msk-ix.ru' });
    if (ntpRes.success) {
      tweaksToSave.ntpServer = ntpRes.ntpServer;
      steps.push('Настроена автосинхронизация времени (ntp.msk-ix.ru)');
    }
  }

  // 6. ART speed-profile compilation for active HOME launcher + top installed user apps
  if (options.compileSpeed !== false) {
    const targets = new Set();
    if (beforeSnap && beforeSnap.homePackage) targets.add(beforeSnap.homePackage);
    for (const p of packages) {
      if (p.isThirdParty && !p.isDisabled) targets.add(p.id);
      if (targets.size >= 8) break;
    }
    let compiledCount = 0;
    for (const pkgId of targets) {
      const cRes = await adb.compilePackage(serial, pkgId, 'speed-profile');
      if (cRes.success) compiledCount++;
    }
    if (compiledCount > 0) {
      steps.push(`Выполнена ART-компиляция (speed-profile) для ${compiledCount} приложений`);
    }
  }

  // 7. Persistence: save tweaks, install Magisk/init.d boot script if available, and flush eMMC
  tweaksToSave.ioScheduler = 'noop';
  const saved = stateStore ? stateStore.saveTweaks(serial, tweaksToSave) : tweaksToSave;
  const persistRes = await adb.syncBootPersistScript(serial, saved);
  await adb.flushStorage(serial);
  if (persistRes.method === 'magisk') {
    steps.push('Создан автозагрузочный скрипт Magisk (настройки сохраняются после перезагрузки)');
  } else if (persistRes.method === 'initd') {
    steps.push('Создан автозагрузочный скрипт init.d (настройки сохраняются после перезагрузки)');
  } else {
    steps.push('Выполнен sync — системные настройки записаны на флеш-память');
  }

  const afterMem = await adb.getMemoryStats(serial);
  const memFreed = (beforeMem && afterMem) ? Math.max(0, afterMem.availableMB - beforeMem.availableMB) : 0;

  return {
    success: true,
    steps,
    memFreedMB: memFreed,
    beforeMem,
    afterMem,
    persistenceVerified: persistRes.verified,
    persistMethod: persistRes.method
  };
});

// Safe restore: by default restores ONLY packages disabled by this app
ipcMain.handle('adb:batch-restore', async (_, arg) => {
  const serial = typeof arg === 'object' && arg !== null ? arg.serial : arg;
  const restoreAll = typeof arg === 'object' && arg !== null ? Boolean(arg.restoreAll) : false;

  const saved = stateStore ? stateStore.getDeviceState(serial) : { disabledByApp: [], restrictedBgByApp: [] };
  let restoredCount = 0;

  if (restoreAll) {
    const packages = await adb.getPackages(serial);
    for (const pkg of packages) {
      if (pkg.isDisabled) {
        const res = await adb.setPackageState(serial, pkg.id, true);
        if (res.success) restoredCount++;
      }
    }
  } else {
    for (const pkgId of saved.disabledByApp) {
      const res = await adb.setPackageState(serial, pkgId, true);
      if (res.success) restoredCount++;
    }
  }

  for (const pkgId of saved.restrictedBgByApp) {
    await adb.setBackgroundRestriction(serial, pkgId, false).catch(() => {});
  }

  await adb.setAnimationScale(serial, 1.0);
  await adb.removeBootPersistScript(serial);
  await adb.flushStorage(serial);
  if (stateStore) stateStore.clearDeviceState(serial);

  return {
    success: true,
    restoredCount,
    mode: restoreAll ? 'all' : 'tracked',
    message: restoreAll
      ? `Восстановлены все отключенные пакеты (${restoredCount}), сброшены ограничения фона и анимации (1.0x).`
      : `Восстановлено ${restoredCount} пакетов, отключенных этой программой, сброшены ограничения фона и анимации (1.0x).`
  };
});

ipcMain.handle('shell:open-external', async (_, url) => {
  if (typeof url === 'string' && (url.startsWith('https://') || url.startsWith('http://'))) {
    return await shell.openExternal(url);
  }
});

ipcMain.handle('adb:scan-network', async () => {
  return await scanLocalAdbDevices((percent, currentIp, found) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send('adb:scan-progress', { percent, currentIp, found });
  });
});

ipcMain.handle('adb:get-density', async (_, serial) => adb.getDisplayDensity(serial));

ipcMain.handle('adb:set-density', async (_, { serial, density }) => adb.setDisplayDensity(serial, density));

ipcMain.handle('adb:open-bluetooth', async (_, serial) => adb.openBluetoothSettings(serial));
ipcMain.handle('adb:open-sound', async (_, serial) => adb.openSoundSettings(serial));
ipcMain.handle('adb:open-display', async (_, serial) => adb.openDisplaySettings(serial));

ipcMain.handle('dialog:select-directory', async () => {
  const result = await dialog.showOpenDialog(mainWindow || undefined, {
    title: 'Выберите папку для сохранения APK бэкапов',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('adb:export-apk', async (_, { serial, packageName, destDir }) => adb.exportApk(serial, packageName, destDir));

ipcMain.handle('adb:batch-export-apks', async (_, { serial, packageNames, destDir }) => {
  return await adb.batchExportApks(serial, packageNames, destDir, (progress) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send('adb:export-progress', progress);
  });
});

ipcMain.handle('dialog:save-report', async (_, { content, defaultName }) => {
  const result = await dialog.showSaveDialog(mainWindow || undefined, {
    title: 'Сохранить отчет об оптимизации',
    defaultPath: defaultName || 'Projector_Optimization_Report.md',
    filters: [
      { name: 'Markdown Документ (*.md)', extensions: ['md'] },
      { name: 'Текстовый документ (*.txt)', extensions: ['txt'] }
    ]
  });

  if (result.canceled || !result.filePath) return { success: false, canceled: true };

  try {
    fs.writeFileSync(result.filePath, content, 'utf8');
    return { success: true, filePath: result.filePath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});
