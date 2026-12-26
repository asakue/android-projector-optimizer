const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getDevices: () => ipcRenderer.invoke('adb:get-devices'),
  connectWifi: (ip, port) => ipcRenderer.invoke('adb:connect-wifi', { ip, port }),
  disconnectWifi: (ip, port) => ipcRenderer.invoke('adb:disconnect-wifi', { ip, port }),
  enableTcpip: (serial, port) => ipcRenderer.invoke('adb:enable-tcpip', { serial, port }),
  getFullSnapshot: (serial) => ipcRenderer.invoke('adb:get-full-snapshot', serial),
  getSavedState: (serial) => ipcRenderer.invoke('adb:get-saved-state', serial),
  getDeviceInfo: (serial) => ipcRenderer.invoke('adb:get-device-info', serial),
  getMemoryStats: (serial) => ipcRenderer.invoke('adb:get-memory-stats', serial),
  getStorageStats: (serial) => ipcRenderer.invoke('adb:get-storage-stats', serial),
  getPackages: (serial) => ipcRenderer.invoke('adb:get-packages', serial),
  setPackageState: (serial, packageName, enable, dynamicProtected) =>
    ipcRenderer.invoke('adb:set-package-state', { serial, packageName, enable, dynamicProtected }),
  setBgRestriction: (serial, packageName, restrict) =>
    ipcRenderer.invoke('adb:set-bg-restriction', { serial, packageName, restrict }),
  batchRestrictBg: (serial, packageNames) =>
    ipcRenderer.invoke('adb:batch-restrict-bg', { serial, packageNames }),
  setAnimationScale: (serial, scale) => ipcRenderer.invoke('adb:set-animation-scale', { serial, scale }),
  setPictureSettings: (serial, settings) => ipcRenderer.invoke('adb:set-picture-settings', { serial, ...settings }),
  disableAwlog: (serial) => ipcRenderer.invoke('adb:disable-awlog', serial),
  configureNtp: (serial, opts) => ipcRenderer.invoke('adb:configure-ntp', { serial, ...opts }),
  compileSpeed: (serial, packageName, mode) => ipcRenderer.invoke('adb:compile-speed', { serial, packageName, mode }),
  cleanCache: (serial) => ipcRenderer.invoke('adb:clean-cache', serial),
  captureScreen: (serial) => ipcRenderer.invoke('adb:capture-screen', serial),
  sendKey: (serial, keyCode) => ipcRenderer.invoke('adb:send-key', { serial, keyCode }),
  sendText: (serial, text) => ipcRenderer.invoke('adb:send-text', { serial, text }),
  triggerAutoFocus: (serial, profile) => ipcRenderer.invoke('adb:trigger-autofocus', { serial, profile }),
  triggerAutoKeystone: (serial) => ipcRenderer.invoke('adb:trigger-auto-keystone', serial),
  adjustFocus: (serial, direction, profile, steps) => ipcRenderer.invoke('adb:adjust-focus', { serial, direction, profile, steps }),
  openKeystoneSettings: (serial) => ipcRenderer.invoke('adb:open-keystone', serial),
  rebootDevice: (serial) => ipcRenderer.invoke('adb:reboot', serial),

  getAppsCatalog: () => ipcRenderer.invoke('apps:get-catalog'),
  installApp: (serial, appId) => ipcRenderer.invoke('apps:install-app', { serial, appId }),
  onInstallProgress: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('apps:install-progress', handler);
    return () => ipcRenderer.removeListener('apps:install-progress', handler);
  },

  batchOptimize: (serial, options) => ipcRenderer.invoke('adb:batch-optimize', { serial, options }),
  batchRestore: (serial, restoreAll = false) => ipcRenderer.invoke('adb:batch-restore', { serial, restoreAll }),

  scanNetwork: () => ipcRenderer.invoke('adb:scan-network'),
  onScanProgress: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('adb:scan-progress', handler);
    return () => ipcRenderer.removeListener('adb:scan-progress', handler);
  },

  getDisplayDensity: (serial) => ipcRenderer.invoke('adb:get-density', serial),
  setDisplayDensity: (serial, density) => ipcRenderer.invoke('adb:set-density', { serial, density }),

  openBluetoothSettings: (serial) => ipcRenderer.invoke('adb:open-bluetooth', serial),
  openSoundSettings: (serial) => ipcRenderer.invoke('adb:open-sound', serial),
  openDisplaySettings: (serial) => ipcRenderer.invoke('adb:open-display', serial),

  selectDirectory: () => ipcRenderer.invoke('dialog:select-directory'),
  exportApk: (serial, packageName, destDir) => ipcRenderer.invoke('adb:export-apk', { serial, packageName, destDir }),
  batchExportApks: (serial, packageNames, destDir) => ipcRenderer.invoke('adb:batch-export-apks', { serial, packageNames, destDir }),
  onExportProgress: (callback) => {
    const handler = (_, data) => callback(data);
    ipcRenderer.on('adb:export-progress', handler);
    return () => ipcRenderer.removeListener('adb:export-progress', handler);
  },

  saveReport: (content, defaultName) => ipcRenderer.invoke('dialog:save-report', { content, defaultName }),
  openExternal: (url) => ipcRenderer.invoke('shell:open-external', url)
});
