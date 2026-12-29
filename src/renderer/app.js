import { Icons, getIcon } from './components/icons.js';
import { initLanguage, getLang, setLang, t, applyTranslations } from './i18n.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Non-blocking toast notification
function showToast(message, type = 'info', duration = 3800) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = String(message ?? '');
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, duration);
}

// Custom async confirm modal (replaces blocking window.confirm)
function showConfirm(message, title = null) {
  return new Promise((resolve) => {
    const modal = document.getElementById('confirm-modal');
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const okBtn = document.getElementById('btn-confirm-ok');
    const cancelBtn = document.getElementById('btn-confirm-cancel');
    const closeBtn = document.getElementById('btn-confirm-close');

    if (title) titleEl.textContent = title;
    else titleEl.textContent = t('common.confirm_title');
    msgEl.textContent = message;
    modal.classList.add('active');

    let settled = false;
    const cleanup = (result) => {
      if (settled) return;
      settled = true;
      modal.classList.remove('active');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      closeBtn.removeEventListener('click', onCancel);
      modal.removeEventListener('click', onBackdrop);
      window.removeEventListener('keydown', onKey);
      resolve(result);
    };
    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onBackdrop = (e) => { if (e.target === modal) cleanup(false); };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        cleanup(false);
      }
    };

    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
    closeBtn.addEventListener('click', onCancel);
    modal.addEventListener('click', onBackdrop);
    window.addEventListener('keydown', onKey);
  });
}

function setButtonLabel(btn, text) {
  if (!btn) return;
  const label = btn.querySelector('[data-i18n]') || btn.querySelector('span:last-child') || btn;
  label.textContent = text;
}

async function withButtonLoading(btn, fn) {
  if (!btn || btn.disabled) return;
  btn.disabled = true;
  try {
    return await fn();
  } finally {
    btn.disabled = false;
  }
}

function resetDeviceUI() {
  state.deviceInfo = null;
  state.memoryStats = null;
  state.storageStats = null;
  state.displayDensity = null;
  state.thermals = null;
  state.webview = null;
  state.ntp = null;
  state.picture = null;
  state.optics = null;
  state.persistence = null;
  state.awlog = null;
  state.dynamicProtected = [];
  state.homePackage = null;
  state.packages = [];

  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setText('kpi-ram-val', '-- / -- MB');
  setText('kpi-ram-free', t('kpi.ram_free', { free: '--' }));
  setText('kpi-storage-val', '-- / --');
  setText('kpi-storage-free', t('kpi.storage_free', { free: '--' }));
  setText('diag-temp-val', '-- °C');
  setText('diag-temp-meta', '--');
  setText('kpi-bloat-val', '--');
  setText('kpi-bloat-meta', t('kpi.packages_found', { count: '--' }));
  setText('debloat-badge', '0');
  setText('spec-model', '--');
  setText('spec-brand', '--');
  setText('kpi-soc-val', '--');
  setText('spec-android', '--');
  setText('kpi-res-val', '--');
  setText('diag-webview-val', '--');
  setText('diag-webview-meta', '');
  setText('diag-ntp-val', '--');
  setText('diag-ntp-meta', '');
  setText('spec-sched', '--');
  setText('current-density-label', '-- DPI');

  const ramBar = document.getElementById('ram-progress');
  if (ramBar) { ramBar.style.width = '0%'; ramBar.className = 'progress-bar-fill'; }
  const stBar = document.getElementById('storage-progress');
  if (stBar) stBar.style.width = '0%';
  const tempEl = document.getElementById('diag-temp-val');
  if (tempEl) tempEl.style.color = '';

  ['diag-webview-badge', 'diag-persist-badge', 'picture-backend-badge', 'motor-step-badge'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
  });

  renderDebloaterPackages();
}

const state = {
  currentDevice: null,
  preferredSerial: null,
  devices: [],
  deviceInfo: null,
  memoryStats: null,
  storageStats: null,
  displayDensity: null,
  thermals: null,
  webview: null,
  ntp: null,
  picture: null,
  optics: null,
  persistence: null,
  awlog: null,
  dynamicProtected: [],
  homePackage: null,
  packages: [],
  appsCatalog: [],
  currentTab: 'dashboard',
  debloatFilter: 'all',
  searchQuery: '',
  isPolling: false,
  isOptimizing: false,
  isCapturingScreen: false,
  pendingScreenCapture: false,
  pollTimeoutId: null,
  lastOptimizationResult: null
};

function setIcon(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

function initIcons() {
  setIcon('brand-logo-icon', Icons.projector());
  setIcon('icon-nav-dashboard', Icons.layers());
  setIcon('icon-nav-debloater', Icons.shieldCheck());
  setIcon('icon-nav-turbo', Icons.zap());
  setIcon('icon-nav-apps', Icons.download());
  setIcon('icon-nav-remote', Icons.remote());

  setIcon('icon-btn-lang', Icons.languages());
  setIcon('btn-refresh-devices', Icons.refresh());
  setIcon('icon-btn-wifi', Icons.wifi());
  setIcon('icon-btn-reboot', Icons.power());
  setIcon('icon-btn-boost', Icons.zap());
  setIcon('icon-btn-report', Icons.fileText());
  setIcon('icon-btn-backup', Icons.archive());

  setIcon('icon-kpi-ram', Icons.cpu());
  setIcon('icon-kpi-storage', Icons.hardDrive());
  setIcon('icon-kpi-cpu', Icons.projector());
  setIcon('icon-kpi-shield', Icons.shieldCheck());

  setIcon('icon-diag-temp', Icons.thermometer());
  setIcon('icon-diag-ntp', Icons.clock());

  setIcon('icon-btn-bt', Icons.bluetooth());
  setIcon('icon-btn-sound', Icons.volume());
  setIcon('icon-btn-display', Icons.monitor());
  setIcon('icon-btn-keystone-dash', Icons.crosshair());

  setIcon('icon-turbo-picture', Icons.sun());
  setIcon('icon-turbo-zap', Icons.zap());
  setIcon('icon-turbo-cpu', Icons.cpu());
  setIcon('icon-turbo-density', Icons.monitor());
  setIcon('icon-turbo-trash', Icons.shieldCheck());
  setIcon('icon-turbo-bg', Icons.sliders());

  setIcon('icon-screen-mirror', Icons.projector());
  setIcon('icon-remote-power', Icons.power());
  setIcon('btn-dpad-up', Icons.arrowUp());
  setIcon('btn-dpad-down', Icons.arrowDown());
  setIcon('btn-dpad-left', Icons.arrowLeft());
  setIcon('btn-dpad-right', Icons.arrowRight());
  setIcon('btn-remote-back', Icons.back());
  setIcon('btn-remote-home', Icons.home());
  setIcon('icon-focus-minus', Icons.minus());
  setIcon('icon-focus-plus', Icons.plus());
  setIcon('icon-focus-auto', Icons.crosshair());

  setIcon('icon-btn-scan', Icons.search());
  setIcon('icon-results-check', Icons.check());
  setIcon('icon-btn-report-modal', Icons.fileText());
}

async function startAdaptivePolling() {
  if (state.pollTimeoutId) {
    clearTimeout(state.pollTimeoutId);
    state.pollTimeoutId = null;
  }

  const poll = async () => {
    if (!state.isPolling && !state.isOptimizing) {
      state.isPolling = true;
      try {
        await refreshDevices();
      } catch (err) {
        console.error('Device polling error:', err);
      } finally {
        state.isPolling = false;
      }
    }
    state.pollTimeoutId = setTimeout(poll, 4000);
  };

  poll();
}

function updateDeviceSelector(devices) {
  const select = document.getElementById('device-selector');
  if (!select) return;
  if (devices.length <= 1) {
    select.style.display = 'none';
    return;
  }
  select.style.display = 'block';
  select.innerHTML = devices.map(d => {
    const label = `${d.model || 'Android'} (${d.isWifi ? 'Wi-Fi' : 'USB'}: ${d.serial})`;
    const selected = state.currentDevice && state.currentDevice.serial === d.serial ? 'selected' : '';
    return `<option value="${escapeHtml(d.serial)}" ${selected}>${escapeHtml(label)}</option>`;
  }).join('');
}

async function refreshDevices() {
  const devices = await window.electronAPI.getDevices();
  state.devices = devices;

  const dot = document.getElementById('device-status-dot');
  const statusText = document.getElementById('device-status-text');
  const nameEl = document.getElementById('device-quick-name');
  const serialEl = document.getElementById('device-quick-serial');

  if (!devices || devices.length === 0) {
    const hadDevice = Boolean(state.currentDevice);
    state.currentDevice = null;
    dot.className = 'status-dot';
    statusText.textContent = t('conn.disconnected');
    nameEl.textContent = t('conn.no_device');
    serialEl.textContent = t('conn.connect_hint');
    updateDeviceSelector([]);
    if (hadDevice) resetDeviceUI();
    return;
  }

  let primary = devices.find(d => d.serial === state.preferredSerial)
    || devices.find(d => d.state === 'device' && !d.isWifi)
    || devices.find(d => d.state === 'device')
    || devices[0];
  const isNew = !state.currentDevice || state.currentDevice.serial !== primary.serial;
  state.currentDevice = primary;
  updateDeviceSelector(devices);

  if (primary.state === 'device') {
    dot.className = 'status-dot online';
    statusText.textContent = t('conn.online');
    nameEl.textContent = primary.model || 'Android Projector';
    serialEl.textContent = primary.isWifi ? `Wi-Fi (${primary.serial})` : `USB (${primary.serial})`;

    if (isNew) {
      await loadDeviceDetails();
    } else {
      await updateLiveTelemetry();
    }
  } else if (primary.state === 'unauthorized') {
    dot.className = 'status-dot connecting';
    statusText.textContent = 'RSA';
    nameEl.textContent = t('conn.unauthorized_title');
    serialEl.textContent = t('conn.unauthorized_hint');
  } else if (primary.state === 'offline') {
    dot.className = 'status-dot';
    statusText.textContent = t('conn.offline');
    nameEl.textContent = primary.model || 'Android Projector';
    serialEl.textContent = t('conn.offline_hint');
  } else {
    dot.className = 'status-dot connecting';
    statusText.textContent = primary.state;
    nameEl.textContent = primary.model || 'Android Projector';
    serialEl.textContent = primary.serial;
  }
}

function updateMemoryUI(mem) {
  if (!mem) return;
  state.memoryStats = mem;
  document.getElementById('kpi-ram-val').textContent = `${mem.usedMB} / ${mem.totalMB} MB`;
  document.getElementById('kpi-ram-free').textContent = t('kpi.ram_free', { free: mem.availableMB });
  const ramBar = document.getElementById('ram-progress');
  ramBar.style.width = `${mem.usagePercent}%`;
  if (mem.usagePercent > 85) ramBar.className = 'progress-bar-fill danger';
  else if (mem.usagePercent > 70) ramBar.className = 'progress-bar-fill warning';
  else ramBar.className = 'progress-bar-fill';
}

function updateDiagnosticsUI(snap) {
  // Temperature
  const tempVal = document.getElementById('diag-temp-val');
  const tempMeta = document.getElementById('diag-temp-meta');
  if (snap.thermals && snap.thermals.cpuC !== null) {
    tempVal.textContent = `${snap.thermals.cpuC} °C`;
    tempVal.style.color = snap.thermals.cpuC >= 70 ? 'var(--accent-red)' : (snap.thermals.cpuC >= 60 ? 'var(--accent-amber)' : 'var(--accent-green)');
    const parts = [];
    if (snap.thermals.gpuC !== null) parts.push(`GPU: ${snap.thermals.gpuC}°C`);
    if (snap.thermals.maxC !== null) parts.push(`Max: ${snap.thermals.maxC}°C`);
    tempMeta.textContent = parts.join(' • ') || 'Thermal OK';
  } else {
    tempVal.textContent = '-- °C';
    tempVal.style.color = '';
    tempMeta.textContent = 'N/A';
  }

  // WebView
  const wvVal = document.getElementById('diag-webview-val');
  const wvMeta = document.getElementById('diag-webview-meta');
  const wvBadge = document.getElementById('diag-webview-badge');
  if (snap.webview && snap.webview.version) {
    wvVal.textContent = snap.webview.version;
    wvBadge.style.display = 'inline-block';
    if (snap.webview.isOutdated) {
      wvBadge.className = 'diag-badge diag-warn';
      wvBadge.textContent = t('diag.webview_outdated');
      wvMeta.textContent = t('diag.webview_hint_old');
    } else {
      wvBadge.className = 'diag-badge diag-ok';
      wvBadge.textContent = t('diag.webview_ok');
      wvMeta.textContent = t('diag.webview_hint_ok');
    }
  } else {
    wvVal.textContent = '--';
    wvBadge.style.display = 'none';
    wvMeta.textContent = 'N/A';
  }

  // NTP
  const ntpVal = document.getElementById('diag-ntp-val');
  const ntpMeta = document.getElementById('diag-ntp-meta');
  if (snap.ntp) {
    ntpVal.textContent = snap.ntp.ntpServer || 'default';
    const syncLabel = snap.ntp.isSynced ? t('diag.ntp_synced') : t('diag.ntp_unsynced');
    ntpMeta.textContent = `${syncLabel}${snap.ntp.timezone ? ` • ${snap.ntp.timezone}` : ''}`;
  }

  // Persistence badge
  const persistBadge = document.getElementById('diag-persist-badge');
  if (snap.persistence) {
    persistBadge.style.display = 'inline-block';
    if (snap.persistence.hasNativePqPersist) {
      persistBadge.className = 'diag-badge diag-ok';
      persistBadge.textContent = 'NATIVE PQ + SYNC';
    } else if (snap.persistence.bootScriptActive) {
      persistBadge.className = 'diag-badge diag-ok';
      persistBadge.textContent = 'MAGISK PERSIST';
    } else if (snap.persistence.isRoot && snap.persistence.hasMagiskServiceD) {
      persistBadge.className = 'diag-badge diag-ok';
      persistBadge.textContent = 'ROOT + MAGISK';
    } else {
      persistBadge.className = 'diag-badge diag-warn';
      persistBadge.textContent = 'SYNC ONLY';
    }
  }

  // Scheduler & awlogd
  const schedEl = document.getElementById('spec-sched');
  if (schedEl) {
    const sched = snap.info?.ioScheduler || 'n/a';
    const aw = snap.awlog?.runningProcs > 0 ? `awlog ON (${snap.awlog.size || 'active'})` : 'awlog OFF';
    schedEl.textContent = `${sched} / ${aw}`;
  }

  // Sync picture sliders with real device values
  if (snap.picture) {
    const brSlider = document.getElementById('brightness-slider');
    const brLabel = document.getElementById('brightness-val-label');
    const shSlider = document.getElementById('sharpness-slider');
    const shLabel = document.getElementById('sharpness-val-label');
    const ctSlider = document.getElementById('contrast-slider');
    const ctLabel = document.getElementById('contrast-val-label');
    const ctBox = document.getElementById('contrast-control-box');
    const satSlider = document.getElementById('saturation-slider');
    const satLabel = document.getElementById('saturation-val-label');
    const satBox = document.getElementById('saturation-control-box');
    const enhSel = document.getElementById('picture-enhance-mode');
    const pqBadge = document.getElementById('picture-backend-badge');

    if (pqBadge) {
      pqBadge.style.display = 'inline-block';
      if (snap.picture.backend === 'amlogic_systemcontrol') {
        pqBadge.className = 'diag-badge diag-ok';
        pqBadge.textContent = 'Amlogic PQ (SSM)';
      } else if (snap.picture.backend === 'allwinner_disp') {
        pqBadge.className = 'diag-badge diag-ok';
        pqBadge.textContent = 'Allwinner Disp';
      } else {
        pqBadge.className = 'diag-badge diag-warn';
        pqBadge.textContent = 'Android Display';
      }
    }

    if (brSlider && brLabel) {
      brSlider.value = String(snap.picture.brightnessPercent);
      brLabel.textContent = `${snap.picture.brightnessPercent}%`;
    }
    if (shSlider && shLabel) {
      if (snap.picture.sharpnessSupported && snap.picture.sharpness !== null) {
        shSlider.disabled = false;
        shSlider.title = '';
        shSlider.value = String(snap.picture.sharpness);
        shLabel.textContent = String(snap.picture.sharpness);
      } else {
        shSlider.disabled = true;
        shSlider.title = 'Sharpness is not supported on this firmware';
        shLabel.textContent = 'N/A';
      }
    }
    if (ctSlider && ctLabel && ctBox) {
      if (snap.picture.contrast !== null && snap.picture.contrast !== undefined) {
        ctBox.style.opacity = '1';
        ctSlider.disabled = false;
        ctSlider.value = String(snap.picture.contrast);
        ctLabel.textContent = String(snap.picture.contrast);
      } else {
        ctBox.style.opacity = '0.5';
        ctSlider.disabled = true;
        ctLabel.textContent = 'N/A';
      }
    }
    if (satSlider && satLabel && satBox) {
      if (snap.picture.saturation !== null && snap.picture.saturation !== undefined) {
        satBox.style.opacity = '1';
        satSlider.disabled = false;
        satSlider.value = String(snap.picture.saturation);
        satLabel.textContent = String(snap.picture.saturation);
      } else {
        satBox.style.opacity = '0.5';
        satSlider.disabled = true;
        satLabel.textContent = 'N/A';
      }
    }
    if (enhSel && snap.picture.enhanceMode !== undefined) {
      enhSel.value = String(snap.picture.enhanceMode);
    }
  }

  // Motor step badge
  const motorBadge = document.getElementById('motor-step-badge');
  if (motorBadge && snap.optics) {
    if (snap.optics.hasMotorFocus && snap.optics.motorStep !== null) {
      motorBadge.style.display = 'inline-block';
      motorBadge.textContent = `${getLang() === 'ru' ? 'шаг' : 'step'}: ${snap.optics.motorStep}`;
    } else {
      motorBadge.style.display = 'none';
    }
  }
}

// Batched device details loading (2 ADB calls total instead of 8+)
async function loadDeviceDetails() {
  if (!state.currentDevice || state.currentDevice.state !== 'device') return;
  const serial = state.currentDevice.serial;

  try {
    const [snap, packages] = await Promise.all([
      window.electronAPI.getFullSnapshot(serial),
      window.electronAPI.getPackages(serial)
    ]);

    if (snap) {
      state.deviceInfo = snap.info;
      state.memoryStats = snap.memory;
      state.storageStats = snap.storage;
      state.displayDensity = snap.density;
      state.thermals = snap.thermals;
      state.webview = snap.webview;
      state.ntp = snap.ntp;
      state.picture = snap.picture;
      state.optics = snap.optics;
      state.persistence = snap.persistence;
      state.awlog = snap.awlog;
      state.dynamicProtected = snap.dynamicProtected || [];
      state.homePackage = snap.homePackage || null;

      document.getElementById('spec-model').textContent = snap.info.model;
      document.getElementById('spec-android').textContent = `Android ${snap.info.androidVersion} (API ${snap.info.sdk})`;
      document.getElementById('spec-brand').textContent = `${snap.info.manufacturer} / ${snap.info.brand}`;
      document.getElementById('kpi-soc-val').textContent = (snap.info.soc || 'ARM').toUpperCase();
      document.getElementById('kpi-res-val').textContent = t('kpi.resolution', { res: snap.info.displaySize });

      if (snap.density) {
        const densityLabel = document.getElementById('current-density-label');
        if (densityLabel) {
          densityLabel.textContent = t('turbo.density_current', { val: snap.density.current }) +
            (snap.density.isCustom ? ` (${snap.density.physical})` : '');
        }
      }

      updateMemoryUI(snap.memory);

      if (snap.storage) {
        document.getElementById('kpi-storage-val').textContent = `${snap.storage.used} / ${snap.storage.total}`;
        document.getElementById('kpi-storage-free').textContent = t('kpi.storage_free', { free: snap.storage.available });
        const percent = parseInt(String(snap.storage.usePercent).replace('%', ''), 10) || 0;
        document.getElementById('storage-progress').style.width = `${percent}%`;
      }

      updateDiagnosticsUI(snap);
    }

    state.packages = packages || [];
    renderDebloaterPackages();
  } catch (err) {
    console.error('Error loading device details:', err);
  }
}

async function updateLiveTelemetry() {
  if (!state.currentDevice || state.currentDevice.state !== 'device') return;
  const mem = await window.electronAPI.getMemoryStats(state.currentDevice.serial);
  updateMemoryUI(mem);
}

function updateDebloatCounters() {
  const bloatCount = state.packages.filter(p => p.recommended && !p.isDisabled).length;
  document.getElementById('debloat-badge').textContent = bloatCount;
  document.getElementById('kpi-bloat-val').textContent = String(bloatCount);
  document.getElementById('kpi-bloat-meta').textContent = t('kpi.packages_found', { count: state.packages.length });
}

function renderDebloaterPackages() {
  const container = document.getElementById('packages-container');
  if (!state.packages || state.packages.length === 0) {
    container.innerHTML = `<div class="empty-state">${escapeHtml(t('debloater.empty_hint'))}</div>`;
    return;
  }

  updateDebloatCounters();

  const query = state.searchQuery.toLowerCase();
  const filter = state.debloatFilter;

  const filtered = state.packages.filter(pkg => {
    const matchesSearch = pkg.id.toLowerCase().includes(query) || (pkg.name && pkg.name.toLowerCase().includes(query));
    if (!matchesSearch) return false;
    if (filter === 'recommended') return pkg.recommended && !pkg.isDisabled;
    if (filter === 'disabled') return pkg.isDisabled;
    if (filter === 'third') return pkg.isThirdParty;
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state">${escapeHtml(t('common.nothing_found'))}</div>`;
    return;
  }

  container.innerHTML = filtered.map(pkg => {
    let badgeClass = 'badge-safe';
    let badgeText = t('debloater.badge_safe');

    if (pkg.isProtected) {
      badgeClass = 'badge-protected';
      badgeText = t('debloater.badge_protected');
    } else if (pkg.isDisabled) {
      badgeClass = 'badge-disabled';
      badgeText = t('debloater.badge_disabled');
    } else if (pkg.risk === 'caution') {
      badgeClass = 'badge-caution';
      badgeText = t('debloater.badge_caution');
    }

    const actionText = pkg.isDisabled ? t('debloater.btn_restore') : t('debloater.btn_freeze');
    const isActionDisabled = pkg.isProtected ? 'disabled' : '';
    const bgLabel = pkg.isBgRestricted ? t('debloater.btn_bg_allow') : t('debloater.btn_bg_limit');

    return `
      <div class="package-item" data-id="${escapeHtml(pkg.id)}">
        <div class="package-info">
          <div class="package-name-row">
            <span class="package-title">${escapeHtml(pkg.name || pkg.id)}</span>
            <span class="badge ${badgeClass}">${escapeHtml(badgeText)}</span>
            ${pkg.recommended && !pkg.isDisabled ? `<span class="badge badge-caution">${escapeHtml(t('debloater.badge_junk'))}</span>` : ''}
            ${pkg.isBgRestricted ? `<span class="badge badge-disabled">${escapeHtml(t('debloater.badge_bg_off'))}</span>` : ''}
          </div>
          <span class="package-id">${escapeHtml(pkg.id)}</span>
          <span class="package-desc">${escapeHtml(pkg.description || '')}</span>
        </div>
        <div class="package-actions">
          ${pkg.isThirdParty && !pkg.isProtected ? `
            <button type="button" class="btn btn-secondary btn-xs btn-bg-toggle" data-pkg="${escapeHtml(pkg.id)}" data-restrict="${!pkg.isBgRestricted}">
              ${escapeHtml(bgLabel)}
            </button>
          ` : ''}
          ${pkg.isThirdParty ? `
            <button type="button" class="btn btn-secondary btn-xs btn-export-single-apk" data-pkg="${escapeHtml(pkg.id)}" title="${escapeHtml(t('debloater.btn_export'))}">
              ${Icons.archive()}
              <span>APK</span>
            </button>
          ` : ''}
          <button type="button" class="btn btn-secondary btn-xs btn-toggle-pkg" data-pkg="${escapeHtml(pkg.id)}" data-enable="${pkg.isDisabled}" ${isActionDisabled}>
            ${escapeHtml(actionText)}
          </button>
        </div>
      </div>
    `;
  }).join('');

  // In-place single package toggle (no full device reload!)
  container.querySelectorAll('.btn-toggle-pkg:not([disabled])').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const targetBtn = e.currentTarget;
      const pkgId = targetBtn.dataset.pkg;
      const shouldEnable = targetBtn.dataset.enable === 'true';
      targetBtn.textContent = '...';
      targetBtn.disabled = true;

      try {
        const res = await window.electronAPI.setPackageState(state.currentDevice.serial, pkgId, shouldEnable, state.dynamicProtected);
        if (res && res.success) {
          const entry = state.packages.find(p => p.id === pkgId);
          if (entry) entry.isDisabled = !shouldEnable;
          showToast(`${pkgId}: ${shouldEnable ? t('debloater.btn_restore') : t('debloater.badge_disabled')}`, 'success');
          renderDebloaterPackages();
        } else {
          showToast(res?.error || t('common.error'), 'error');
          renderDebloaterPackages();
        }
      } catch (err) {
        showToast(err.message, 'error');
        renderDebloaterPackages();
      }
    });
  });

  // In-place background restriction toggle
  container.querySelectorAll('.btn-bg-toggle').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const targetBtn = e.currentTarget;
      const pkgId = targetBtn.dataset.pkg;
      const restrict = targetBtn.dataset.restrict === 'true';
      targetBtn.disabled = true;
      try {
        const res = await window.electronAPI.setBgRestriction(state.currentDevice.serial, pkgId, restrict);
        if (res && res.success) {
          const entry = state.packages.find(p => p.id === pkgId);
          if (entry) entry.isBgRestricted = restrict;
          showToast(`${pkgId}: ${restrict ? t('debloater.badge_bg_off') : t('debloater.btn_bg_allow')}`, 'success');
        } else {
          showToast(res?.error || t('common.error'), 'error');
        }
      } finally {
        renderDebloaterPackages();
      }
    });
  });

  // Single APK export
  container.querySelectorAll('.btn-export-single-apk').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const targetBtn = e.currentTarget;
      const pkgId = targetBtn.dataset.pkg;
      const destDir = await window.electronAPI.selectDirectory();
      if (!destDir) return;
      targetBtn.disabled = true;
      try {
        const res = await window.electronAPI.exportApk(state.currentDevice.serial, pkgId, destDir);
        if (res.success) showToast(`APK: ${res.filePath}`, 'success');
        else showToast(res.error || t('common.error'), 'error');
      } finally {
        targetBtn.disabled = false;
      }
    });
  });
}

async function loadAppsCatalog() {
  const catalog = await window.electronAPI.getAppsCatalog();
  state.appsCatalog = catalog;

  const container = document.getElementById('apps-container');
  container.innerHTML = catalog.map(app => `
    <div class="app-card" id="app-card-${escapeHtml(app.id)}">
      <div>
        <div class="app-card-top">
          <div class="app-icon-box">
            ${getIcon(app.icon)}
          </div>
          <div class="app-card-details">
            <h3>${escapeHtml(app.name)}</h3>
            <span>${escapeHtml(app.category)} • ${escapeHtml(app.version)}</span>
          </div>
        </div>
        <p class="app-card-desc">${escapeHtml(app.description)}</p>
      </div>
      <div>
        <div class="progress-bar-container" id="progress-container-${escapeHtml(app.id)}" style="display: none; margin-bottom: 8px;">
          <div class="progress-bar-fill" id="progress-fill-${escapeHtml(app.id)}" style="width: 0%;"></div>
        </div>
        <button class="btn btn-secondary btn-install-app" data-id="${escapeHtml(app.id)}" style="width: 100%; justify-content: center;">
          <span id="btn-icon-${escapeHtml(app.id)}">${Icons.download()}</span>
          <span id="btn-text-${escapeHtml(app.id)}">${escapeHtml(t('apps.install'))}</span>
        </button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.btn-install-app').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const appId = e.currentTarget.dataset.id;
      if (!state.currentDevice || state.currentDevice.state !== 'device') {
        showToast(t('common.connect_first'), 'warning');
        return;
      }

      const btnEl = e.currentTarget;
      btnEl.disabled = true;
      const textEl = document.getElementById(`btn-text-${appId}`);
      const progContainer = document.getElementById(`progress-container-${appId}`);

      progContainer.style.display = 'block';
      textEl.textContent = t('apps.downloading', { percent: 0 });

      try {
        const res = await window.electronAPI.installApp(state.currentDevice.serial, appId);
        if (res && res.success) {
          textEl.textContent = t('apps.installed');
          btnEl.className = 'btn btn-primary';
          showToast(t('apps.installed'), 'success');
          setTimeout(() => {
            textEl.textContent = t('apps.install');
            btnEl.className = 'btn btn-secondary';
          }, 4000);
        } else {
          textEl.textContent = t('apps.error');
          showToast(res?.error || res?.output || t('common.error'), 'error');
        }
      } catch (err) {
        textEl.textContent = t('apps.error');
        showToast(err.message || t('common.error'), 'error');
      } finally {
        btnEl.disabled = false;
        progContainer.style.display = 'none';
      }
    });
  });
}

async function captureProjectorScreen() {
  if (!state.currentDevice || state.currentDevice.state !== 'device') return;
  if (state.isCapturingScreen) {
    state.pendingScreenCapture = true;
    return;
  }
  state.isCapturingScreen = true;
  try {
    const res = await window.electronAPI.captureScreen(state.currentDevice.serial);
    const img = document.getElementById('screen-image');
    const placeholder = document.getElementById('screen-placeholder');

    if (res && res.success && res.base64) {
      img.removeAttribute('src');
      img.src = res.base64;
      img.style.display = 'block';
      placeholder.style.display = 'none';
    }
  } finally {
    state.isCapturingScreen = false;
    if (state.pendingScreenCapture) {
      state.pendingScreenCapture = false;
      captureProjectorScreen();
    }
  }
}

function generateMarkdownReport() {
  const dev = state.deviceInfo || {};
  const mem = state.memoryStats || {};
  const storage = state.storageStats || {};
  const density = state.displayDensity || {};
  const pic = state.picture || {};
  const th = state.thermals || {};
  const wv = state.webview || {};
  const ntp = state.ntp || {};
  const persist = state.persistence || {};
  const dateStr = new Date().toLocaleString();
  const disabledPkgs = (state.packages || []).filter(p => p.isDisabled);
  const bgPkgs = (state.packages || []).filter(p => p.isBgRestricted);

  return `# Android Projector Optimizer v1.2.4 — Report

**Date:** ${dateStr}
**Model:** ${dev.model || 'Unknown'} (${dev.brand || ''} / ${dev.manufacturer || ''})
**Android:** ${dev.androidVersion || 'N/A'} (API ${dev.sdk || 'N/A'})
**SoC:** ${(dev.soc || '').toUpperCase()}
**Resolution / DPI:** ${dev.displaySize || 'N/A'} / ${density.current || 'N/A'} DPI ${density.isCustom ? `(Physical: ${density.physical})` : ''}
**Brightness / Sharpness / Contrast / Color:** ${pic.brightnessPercent ?? 'N/A'}% / ${pic.sharpness ?? 'N/A'} / ${pic.contrast ?? 'N/A'} / ${pic.saturation ?? 'N/A'} (Enhance Mode: ${pic.enhanceMode ?? 0})
**Persistence:** ${persist.bootScriptActive ? 'Magisk boot script active' : (persist.isRoot ? 'Root available' : 'Android settings + sync')}

---

## 1. Memory, Storage & Diagnostics
* **RAM:** ${mem.totalMB || 0} MB total, ${mem.availableMB || 0} MB available (${mem.usagePercent || 0}% used)
* **Storage (/data):** ${storage.available || '--'} free / ${storage.total || '--'} (${storage.usePercent || '--'} used)
* **Temperature:** CPU ${th.cpuC ?? '--'} °C / GPU ${th.gpuC ?? '--'} °C
* **WebView:** ${wv.version || 'N/A'} ${wv.isOutdated ? '(OUTDATED)' : '(OK)'}
* **NTP:** ${ntp.ntpServer || 'default'} (${ntp.isSynced ? 'Synced' : 'No cache'}) / ${ntp.timezone || 'N/A'}
* **I/O Scheduler:** ${dev.ioScheduler || 'N/A'}

---

## 2. Disabled Packages (${disabledPkgs.length})
${disabledPkgs.length > 0 ? disabledPkgs.map(p => `- [x] \`${p.id}\` — ${p.name || 'Service'}`).join('\n') : '- None'}

## 3. Background Restricted Apps (${bgPkgs.length})
${bgPkgs.length > 0 ? bgPkgs.map(p => `- \`${p.id}\``).join('\n') : '- None'}

*Generated by Android Projector Optimizer (https://github.com/asakue/android-projector-optimizer)*
`;
}

function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const views = document.querySelectorAll('.content-view');
  const topbarText = document.getElementById('topbar-text');

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const viewName = item.dataset.view;
      state.currentTab = viewName;

      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      views.forEach(v => v.classList.remove('active'));
      const activeView = document.getElementById(`view-${viewName}`);
      if (activeView) activeView.classList.add('active');

      topbarText.textContent = t(`topbar.${viewName}`);
      if (viewName === 'remote') captureProjectorScreen();
    });
  });

  // Sub-tabs inside Tuning view
  const subtabBtns = document.querySelectorAll('.subtab-btn');
  const subtabPanels = document.querySelectorAll('.subtab-panel');
  subtabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.subtab;
      subtabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      subtabPanels.forEach(p => p.classList.remove('active'));
      const panel = document.getElementById(`subtab-${target}`);
      if (panel) panel.classList.add('active');
    });
  });
}

function getFocusProfile() {
  const sel = document.getElementById('focus-profile-select');
  return sel ? sel.value : 'auto';
}

function setupEvents() {
  // Language toggle
  document.getElementById('btn-toggle-lang').addEventListener('click', () => {
    const nextLang = getLang() === 'ru' ? 'en' : 'ru';
    setLang(nextLang);
    document.getElementById('lang-indicator').textContent = nextLang.toUpperCase();
    document.getElementById('topbar-text').textContent = t(`topbar.${state.currentTab}`);
    if (state.memoryStats) updateMemoryUI(state.memoryStats);
    if (state.storageStats) {
      document.getElementById('kpi-storage-free').textContent = t('kpi.storage_free', { free: state.storageStats.available });
    }
    if (state.deviceInfo) {
      document.getElementById('kpi-res-val').textContent = t('kpi.resolution', { res: state.deviceInfo.displaySize });
    }
    if (state.displayDensity) {
      const densityLabel = document.getElementById('current-density-label');
      if (densityLabel) {
        densityLabel.textContent = t('turbo.density_current', { val: state.displayDensity.current }) +
          (state.displayDensity.isCustom ? ` (${state.displayDensity.physical})` : '');
      }
    }
    if (state.thermals || state.webview || state.ntp || state.picture || state.optics) {
      updateDiagnosticsUI({
        info: state.deviceInfo,
        thermals: state.thermals,
        webview: state.webview,
        ntp: state.ntp,
        picture: state.picture,
        optics: state.optics,
        persistence: state.persistence,
        awlog: state.awlog
      });
    }
    renderDebloaterPackages();
    loadAppsCatalog();
    refreshDevices();
  });

  // Multi-device selector
  const devSelect = document.getElementById('device-selector');
  if (devSelect) {
    devSelect.addEventListener('change', async (e) => {
      state.preferredSerial = e.target.value;
      await refreshDevices();
    });
  }

  document.getElementById('btn-refresh-devices').addEventListener('click', refreshDevices);

  document.getElementById('debloat-search').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderDebloaterPackages();
  });

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      state.debloatFilter = e.target.dataset.filter;
      renderDebloaterPackages();
    });
  });

  // Debloat recommended safe
  document.getElementById('btn-debloat-selected').addEventListener('click', async () => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    const btn = document.getElementById('btn-debloat-selected');
    btn.textContent = '...';
    btn.disabled = true;
    state.isOptimizing = true;
    try {
      const res = await window.electronAPI.batchOptimize(state.currentDevice.serial, {
        animations: false,
        cleanLogs: true,
        debloat: true,
        restrictBackground: false,
        fixNtp: false,
        compileSpeed: false
      });
      await loadDeviceDetails();
      showToast(res.steps.join('\n'), 'success', 5000);
    } finally {
      state.isOptimizing = false;
      btn.textContent = t('debloater.btn_freeze_trash');
      btn.disabled = false;
    }
  });

  // Safe restore (tracked packages disabled by this app)
  document.getElementById('btn-restore-all').addEventListener('click', async () => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') return;
    const confirmed = await showConfirm(t('debloater.confirm_restore'));
    if (!confirmed) return;

    state.isOptimizing = true;
    try {
      const res = await window.electronAPI.batchRestore(state.currentDevice.serial, false);
      await loadDeviceDetails();
      showToast(res.message, 'success', 5000);
    } finally {
      state.isOptimizing = false;
    }
  });

  // Batch backup user APKs
  document.getElementById('btn-backup-all-apks').addEventListener('click', async () => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    const thirdPartyPkgs = (state.packages || []).filter(p => p.isThirdParty).map(p => p.id);
    if (thirdPartyPkgs.length === 0) {
      showToast(t('common.nothing_found'), 'warning');
      return;
    }
    const destDir = await window.electronAPI.selectDirectory();
    if (!destDir) return;

    const btn = document.getElementById('btn-backup-all-apks');
    btn.disabled = true;
    btn.querySelector('span:last-child').textContent = '...';
    try {
      const res = await window.electronAPI.batchExportApks(state.currentDevice.serial, thirdPartyPkgs, destDir);
      showToast(`${res.exportedCount} / ${thirdPartyPkgs.length} APK -> ${destDir}`, 'success', 5000);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.querySelector('span:last-child').textContent = t('debloater.btn_backup_apks');
    }
  });

  // 1-Click Hero Quick Boost
  document.getElementById('btn-hero-quick-boost').addEventListener('click', async () => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }

    const btn = document.getElementById('btn-hero-quick-boost');
    setButtonLabel(btn, '...');
    btn.disabled = true;
    state.isOptimizing = true;

    try {
      const res = await window.electronAPI.batchOptimize(state.currentDevice.serial, {
        animations: true,
        animationScale: 0.5,
        cleanLogs: true,
        debloat: true,
        restrictBackground: true,
        fixNtp: true,
        compileSpeed: true
      });

      state.lastOptimizationResult = res;
      const freed = res.memFreedMB ?? 0;
      document.getElementById('results-ram-freed').textContent = t('results.freed', { freed: `${freed} MB` });
      const listEl = document.getElementById('results-steps-list');
      listEl.innerHTML = (res.steps || []).map(step => `<div>✓ ${escapeHtml(step)}</div>`).join('');
      document.getElementById('results-modal').classList.add('active');

      await loadDeviceDetails();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      state.isOptimizing = false;
      setButtonLabel(btn, t('hero.btn_boost'));
      btn.disabled = false;
    }
  });

  // Export report
  const handleExportReport = async () => {
    if (!state.currentDevice) {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    const reportContent = generateMarkdownReport();
    const defaultName = `Projector_Report_${(state.deviceInfo?.model || 'Optimizer').replace(/[^a-zA-Z0-9_-]/g, '_')}.md`;
    const res = await window.electronAPI.saveReport(reportContent, defaultName);
    if (res.success) showToast(`Report saved:\n${res.filePath}`, 'success');
  };
  document.getElementById('btn-dashboard-report').addEventListener('click', handleExportReport);
  document.getElementById('btn-save-report-modal').addEventListener('click', handleExportReport);

  // Quick NTP Fix
  document.getElementById('btn-fix-ntp').addEventListener('click', (e) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    withButtonLoading(e.currentTarget, async () => {
      const res = await window.electronAPI.configureNtp(state.currentDevice.serial, { ntpServer: 'ntp.msk-ix.ru' });
      if (res.success) {
        showToast(`NTP -> ntp.msk-ix.ru${res.verified ? ' (verified)' : ''}`, 'success');
        await loadDeviceDetails();
      } else {
        showToast(res.error || t('common.error'), 'error');
      }
    });
  });

  // Quick settings intents
  const runQuickIntent = async (fn) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    const res = await fn(state.currentDevice.serial);
    if (res && res.success === false) {
      showToast(t('common.error'), 'warning');
    }
  };
  document.getElementById('btn-open-bluetooth').addEventListener('click', () => runQuickIntent(window.electronAPI.openBluetoothSettings));
  document.getElementById('btn-open-sound').addEventListener('click', () => runQuickIntent(window.electronAPI.openSoundSettings));
  document.getElementById('btn-open-display').addEventListener('click', () => runQuickIntent(window.electronAPI.openDisplaySettings));
  document.getElementById('btn-open-keystone-dash').addEventListener('click', () => runQuickIntent(window.electronAPI.openKeystoneSettings));

  // Picture Brightness, Sharpness, Contrast & Saturation Sliders
  const brSlider = document.getElementById('brightness-slider');
  const brLabel = document.getElementById('brightness-val-label');
  const shSlider = document.getElementById('sharpness-slider');
  const shLabel = document.getElementById('sharpness-val-label');
  const ctSlider = document.getElementById('contrast-slider');
  const ctLabel = document.getElementById('contrast-val-label');
  const satSlider = document.getElementById('saturation-slider');
  const satLabel = document.getElementById('saturation-val-label');
  const enhSel = document.getElementById('picture-enhance-mode');

  brSlider.addEventListener('input', () => { brLabel.textContent = `${brSlider.value}%`; });
  shSlider.addEventListener('input', () => { shLabel.textContent = shSlider.value; });
  if (ctSlider && ctLabel) {
    ctSlider.addEventListener('input', () => { ctLabel.textContent = ctSlider.value; });
  }
  if (satSlider && satLabel) {
    satSlider.addEventListener('input', () => { satLabel.textContent = satSlider.value; });
  }

  document.querySelectorAll('.pic-br-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      brSlider.value = btn.dataset.val;
      brLabel.textContent = `${btn.dataset.val}%`;
    });
  });
  document.querySelectorAll('.pic-sh-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      if (shSlider.disabled) return;
      shSlider.value = btn.dataset.val;
      shLabel.textContent = btn.dataset.val;
    });
  });
  document.querySelectorAll('.pic-ct-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!ctSlider || ctSlider.disabled) return;
      ctSlider.value = btn.dataset.val;
      ctLabel.textContent = btn.dataset.val;
    });
  });
  document.querySelectorAll('.pic-sat-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!satSlider || satSlider.disabled) return;
      satSlider.value = btn.dataset.val;
      satLabel.textContent = btn.dataset.val;
    });
  });

  document.getElementById('btn-apply-picture').addEventListener('click', (e) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    withButtonLoading(e.currentTarget, async () => {
      const payload = {
        brightness: parseInt(brSlider.value, 10),
        enhanceMode: parseInt(enhSel.value, 10)
      };
      if (!shSlider.disabled) payload.sharpness = parseInt(shSlider.value, 10);
      if (ctSlider && !ctSlider.disabled) payload.contrast = parseInt(ctSlider.value, 10);
      if (satSlider && !satSlider.disabled) payload.saturation = parseInt(satSlider.value, 10);

      const res = await window.electronAPI.setPictureSettings(state.currentDevice.serial, payload);
      if (res.success) {
        state.picture = res.actual;
        showToast(`${res.message} [${res.persistMethod || 'sync'}]`, res.verified ? 'success' : 'warning', 4500);
      } else {
        showToast(res.error || t('common.error'), 'error');
      }
    });
  });

  document.getElementById('btn-reset-picture').addEventListener('click', (e) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    withButtonLoading(e.currentTarget, async () => {
      brSlider.value = '50'; brLabel.textContent = '50%';
      if (!shSlider.disabled) { shSlider.value = '50'; shLabel.textContent = '50'; }
      if (ctSlider && !ctSlider.disabled) { ctSlider.value = '50'; ctLabel.textContent = '50'; }
      if (satSlider && !satSlider.disabled) { satSlider.value = '50'; satLabel.textContent = '50'; }
      enhSel.value = '0';
      const payload = { brightness: 50, enhanceMode: 0 };
      if (!shSlider.disabled) payload.sharpness = 50;
      if (ctSlider && !ctSlider.disabled) payload.contrast = 50;
      if (satSlider && !satSlider.disabled) payload.saturation = 50;
      const res = await window.electronAPI.setPictureSettings(state.currentDevice.serial, payload);
      if (res.success) {
        state.picture = res.actual;
        showToast(res.message, res.verified ? 'success' : 'warning');
      }
    });
  });

  // Display Density (DPI)
  document.querySelectorAll('.density-preset-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      if (!state.currentDevice || state.currentDevice.state !== 'device') return;
      const density = e.currentTarget.dataset.density;
      const res = await window.electronAPI.setDisplayDensity(state.currentDevice.serial, density);
      if (res.success) {
        showToast(res.message, 'success');
        await loadDeviceDetails();
      } else {
        showToast(res.error || t('common.error'), 'error');
      }
    });
  });

  document.getElementById('btn-apply-custom-density').addEventListener('click', async () => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') return;
    const val = parseInt(document.getElementById('custom-density-input').value.trim(), 10);
    if (isNaN(val) || val < 120 || val > 640) {
      showToast('DPI: 120–640', 'warning');
      return;
    }
    const res = await window.electronAPI.setDisplayDensity(state.currentDevice.serial, val);
    if (res.success) {
      showToast(res.message, 'success');
      await loadDeviceDetails();
    } else {
      showToast(res.error || t('common.error'), 'error');
    }
  });

  // Animations
  document.querySelectorAll('.anim-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      if (!state.currentDevice || state.currentDevice.state !== 'device') return;
      const scale = parseFloat(e.currentTarget.dataset.scale);
      const res = await window.electronAPI.setAnimationScale(state.currentDevice.serial, scale);
      showToast(`Animation scale: ${scale}x${res.verified ? ' (verified)' : ''}`, res.success ? 'success' : 'error');
    });
  });

  // Dynamic ART speed-profile compile (HOME launcher + installed user apps)
  document.getElementById('btn-compile-apps').addEventListener('click', async () => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') return;
    const btn = document.getElementById('btn-compile-apps');
    setButtonLabel(btn, '...');
    btn.disabled = true;
    try {
      const targets = new Set();
      if (state.homePackage) targets.add(state.homePackage);
      for (const p of state.packages) {
        if (p.isThirdParty && !p.isDisabled) targets.add(p.id);
        if (targets.size >= 8) break;
      }
      let okCount = 0;
      for (const pkg of targets) {
        const res = await window.electronAPI.compileSpeed(state.currentDevice.serial, pkg, 'speed-profile');
        if (res.success) okCount++;
      }
      showToast(`ART speed-profile: ${okCount} / ${targets.size}`, 'success');
    } finally {
      setButtonLabel(btn, t('turbo.btn_dex'));
      btn.disabled = false;
    }
  });

  // Cache / Allwinner log purge
  document.getElementById('btn-clean-cache').addEventListener('click', (e) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    withButtonLoading(e.currentTarget, async () => {
      await window.electronAPI.cleanCache(state.currentDevice.serial);
      await loadDeviceDetails();
      showToast('Cache & logs cleaned!', 'success');
    });
  });

  document.getElementById('btn-disable-awlog').addEventListener('click', (e) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    withButtonLoading(e.currentTarget, async () => {
      const res = await window.electronAPI.disableAwlog(state.currentDevice.serial);
      await loadDeviceDetails();
      showToast(res.success ? 'awlogd / kmsgd disabled!' : t('common.error'), res.success ? 'success' : 'error');
    });
  });

  // Restrict background apps (appops)
  document.getElementById('btn-restrict-bg-all').addEventListener('click', (e) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    const targets = state.packages
      .filter(p => p.isThirdParty && !p.isDisabled && !p.isProtected)
      .map(p => p.id);
    if (targets.length === 0) {
      showToast(t('common.nothing_found'), 'warning');
      return;
    }
    withButtonLoading(e.currentTarget, async () => {
      const res = await window.electronAPI.batchRestrictBg(state.currentDevice.serial, targets);
      if (res.success) {
        showToast(`appops background restricted: ${res.count}`, 'success');
        await loadDeviceDetails();
      } else {
        showToast(t('common.error'), 'error');
      }
    });
  });

  // Reboot
  document.getElementById('btn-reboot-device').addEventListener('click', async () => {
    if (!state.currentDevice) return;
    const confirmed = await showConfirm(t('debloater.confirm_reboot'));
    if (confirmed) {
      await window.electronAPI.rebootDevice(state.currentDevice.serial);
      showToast('Rebooting...', 'info');
    }
  });

  // Remote & Screen
  document.getElementById('btn-capture-frame').addEventListener('click', captureProjectorScreen);

  const sendKey = (code) => {
    if (state.currentDevice && state.currentDevice.state === 'device') {
      window.electronAPI.sendKey(state.currentDevice.serial, code);
      setTimeout(captureProjectorScreen, 350);
    }
  };

  document.getElementById('btn-dpad-up').addEventListener('click', () => sendKey(19));
  document.getElementById('btn-dpad-down').addEventListener('click', () => sendKey(20));
  document.getElementById('btn-dpad-left').addEventListener('click', () => sendKey(21));
  document.getElementById('btn-dpad-right').addEventListener('click', () => sendKey(22));
  document.getElementById('btn-dpad-ok').addEventListener('click', () => sendKey(23));
  document.getElementById('btn-remote-back').addEventListener('click', () => sendKey(4));
  document.getElementById('btn-remote-home').addEventListener('click', () => sendKey(3));
  document.getElementById('btn-remote-volup').addEventListener('click', () => sendKey(24));
  document.getElementById('btn-remote-voldn').addEventListener('click', () => sendKey(25));
  document.getElementById('btn-remote-power').addEventListener('click', () => sendKey(26));

  // Focus & Optics controls
  const doAutoFocus = async () => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') return;
    const res = await window.electronAPI.triggerAutoFocus(state.currentDevice.serial, getFocusProfile());
    if (res && res.supported === false) {
      showToast(res.message || 'Auto-focus not supported on this projector', 'warning', 4500);
    } else {
      showToast(res?.message || t('remote.btn_autofocus'), 'info', 2200);
    }
    setTimeout(captureProjectorScreen, 500);
  };
  const doFocusStep = async (direction) => {
    if (!state.currentDevice || state.currentDevice.state !== 'device') return;
    const res = await window.electronAPI.adjustFocus(state.currentDevice.serial, direction, getFocusProfile(), 10);
    const motorBadge = document.getElementById('motor-step-badge');
    if (res && res.method === 'motor0_sysfs' && res.afterStep !== null && motorBadge) {
      motorBadge.style.display = 'inline-block';
      motorBadge.textContent = `${getLang() === 'ru' ? 'шаг' : 'step'}: ${res.afterStep}`;
    }
    setTimeout(captureProjectorScreen, 350);
  };

  document.getElementById('btn-remote-autofocus').addEventListener('click', doAutoFocus);
  document.getElementById('btn-remote-focus-in').addEventListener('click', () => doFocusStep('in'));
  document.getElementById('btn-remote-focus-out').addEventListener('click', () => doFocusStep('out'));
  const akBtn = document.getElementById('btn-remote-autokeystone');
  if (akBtn) {
    akBtn.addEventListener('click', async () => {
      if (!state.currentDevice || state.currentDevice.state !== 'device') return;
      const res = await window.electronAPI.triggerAutoKeystone(state.currentDevice.serial);
      showToast(res?.message || t('common.error'), res?.success ? 'success' : 'warning', 3500);
      setTimeout(captureProjectorScreen, 600);
    });
  }
  document.getElementById('btn-remote-keystone').addEventListener('click', () => {
    if (state.currentDevice && state.currentDevice.state === 'device') {
      window.electronAPI.openKeystoneSettings(state.currentDevice.serial);
      setTimeout(captureProjectorScreen, 600);
    }
  });

  // Send Text
  const sendTextAction = async () => {
    const input = document.getElementById('remote-text-input');
    const text = input.value.trim();
    if (text && state.currentDevice && state.currentDevice.state === 'device') {
      const res = await window.electronAPI.sendText(state.currentDevice.serial, text);
      if (res && res.success === false) {
        showToast(res.error || t('common.error'), 'warning', 4500);
        return;
      }
      input.value = '';
      setTimeout(captureProjectorScreen, 400);
    }
  };
  document.getElementById('btn-send-text').addEventListener('click', sendTextAction);
  document.getElementById('remote-text-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') sendTextAction();
  });

  // Wi-Fi Modal
  const wifiModal = document.getElementById('wifi-modal');
  const resultsModal = document.getElementById('results-modal');

  document.getElementById('btn-open-wifi-modal').addEventListener('click', () => {
    wifiModal.classList.add('active');
  });
  document.getElementById('btn-close-wifi-modal').addEventListener('click', () => {
    wifiModal.classList.remove('active');
  });
  document.getElementById('btn-cancel-wifi').addEventListener('click', () => {
    wifiModal.classList.remove('active');
  });
  wifiModal.addEventListener('click', (e) => {
    if (e.target === wifiModal) wifiModal.classList.remove('active');
  });
  resultsModal.addEventListener('click', (e) => {
    if (e.target === resultsModal) resultsModal.classList.remove('active');
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      let closedModal = false;
      if (wifiModal.classList.contains('active')) {
        wifiModal.classList.remove('active');
        closedModal = true;
      }
      if (resultsModal.classList.contains('active')) {
        resultsModal.classList.remove('active');
        closedModal = true;
      }
      if (closedModal) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }
  });

  const scanBtn = document.getElementById('btn-scan-network');
  const scanProgBox = document.getElementById('scan-progress-box');
  const scanBar = document.getElementById('scan-progress-bar');
  const scanText = document.getElementById('scan-progress-text');
  const scanResults = document.getElementById('scan-results-box');

  scanBtn.addEventListener('click', async () => {
    scanBtn.disabled = true;
    scanProgBox.style.display = 'block';
    scanResults.style.display = 'none';
    scanResults.innerHTML = '';
    scanBar.style.width = '0%';
    scanText.textContent = t('modal.wifi_scanning', { percent: 0 });

    const removeListener = window.electronAPI.onScanProgress(({ percent, currentIp }) => {
      scanBar.style.width = `${percent}%`;
      scanText.textContent = t('modal.wifi_scanning', { percent }) + (currentIp ? ` (${currentIp})` : '');
    });

    try {
      const found = await window.electronAPI.scanNetwork();
      scanProgBox.style.display = 'none';
      scanResults.style.display = 'block';

      if (!found || found.length === 0) {
        scanResults.innerHTML = `<div style="font-size: 11px; color: var(--text-muted); padding: 8px;">${escapeHtml(t('modal.wifi_no_found'))}</div>`;
      } else {
        scanResults.innerHTML = `
          <div style="font-size: 11px; font-weight: 600; margin-bottom: 6px; color: var(--text-secondary);">${escapeHtml(t('modal.wifi_found_devices'))}</div>
          ${found.map(dev => `
            <div class="scan-candidate-item" data-ip="${escapeHtml(dev.ip)}" data-port="${escapeHtml(dev.port)}">
              <span class="scan-candidate-ip">${escapeHtml(dev.ip)}:${escapeHtml(dev.port)}</span>
              <button class="btn btn-secondary btn-connect-candidate" style="padding: 3px 8px; font-size: 11px;">${escapeHtml(t('modal.wifi_connect'))}</button>
            </div>
          `).join('')}
        `;

        scanResults.querySelectorAll('.scan-candidate-item').forEach(item => {
          item.addEventListener('click', (e) => {
            document.getElementById('wifi-ip-input').value = e.currentTarget.dataset.ip;
            document.getElementById('wifi-port-input').value = e.currentTarget.dataset.port;
            document.getElementById('btn-confirm-wifi').click();
          });
        });
      }
    } finally {
      if (removeListener) removeListener();
      scanBtn.disabled = false;
    }
  });

  document.getElementById('btn-confirm-wifi').addEventListener('click', async () => {
    const ip = document.getElementById('wifi-ip-input').value.trim();
    const port = parseInt(document.getElementById('wifi-port-input').value.trim(), 10) || 5555;
    if (!ip) {
      showToast('Enter IPv4 address', 'warning');
      return;
    }
    const btn = document.getElementById('btn-confirm-wifi');
    btn.textContent = '...';
    btn.disabled = true;
    try {
      const res = await window.electronAPI.connectWifi(ip, port);
      if (res.success) {
        document.getElementById('wifi-modal').classList.remove('active');
        showToast(res.message || 'Connected', 'success');
        await refreshDevices();
      } else {
        showToast(res.message || t('common.error'), 'error');
      }
    } finally {
      btn.textContent = t('modal.wifi_connect');
      btn.disabled = false;
    }
  });

  document.getElementById('btn-activate-tcpip').addEventListener('click', async () => {
    if (!state.currentDevice) {
      showToast(t('common.connect_first'), 'warning');
      return;
    }
    const btn = document.getElementById('btn-activate-tcpip');
    setButtonLabel(btn, '...');
    btn.disabled = true;
    try {
      const res = await window.electronAPI.enableTcpip(state.currentDevice.serial, 5555);
      showToast(res.message, res.success ? 'success' : 'error');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setButtonLabel(btn, t('modal.wifi_activate_tcpip'));
      btn.disabled = false;
    }
  });

  document.getElementById('btn-close-results-modal').addEventListener('click', () => {
    document.getElementById('results-modal').classList.remove('active');
  });
  document.getElementById('btn-ack-results').addEventListener('click', () => {
    document.getElementById('results-modal').classList.remove('active');
  });

  window.electronAPI.onInstallProgress(({ appId, status, percent }) => {
    const fill = document.getElementById(`progress-fill-${appId}`);
    const text = document.getElementById(`btn-text-${appId}`);
    if (fill) fill.style.width = `${percent}%`;
    if (text) {
      if (status === 'downloading') text.textContent = t('apps.downloading', { percent });
      if (status === 'installing') text.textContent = t('apps.installing');
    }
  });

  // Keyboard shortcuts on Remote tab
  window.addEventListener('keydown', (e) => {
    if (state.currentTab !== 'remote') return;
    if (document.querySelector('.modal-overlay.active')) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    if (e.key === 'ArrowUp') { e.preventDefault(); sendKey(19); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sendKey(20); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); sendKey(21); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); sendKey(22); }
    else if (e.key === 'Enter') { e.preventDefault(); sendKey(23); }
    else if (e.key === 'Escape') { e.preventDefault(); sendKey(4); }
    else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); doAutoFocus(); }
    else if (e.key === '-' || e.key === '[') { e.preventDefault(); doFocusStep('out'); }
    else if (e.key === '+' || e.key === '=' || e.key === ']') { e.preventDefault(); doFocusStep('in'); }
  });
}

async function init() {
  initLanguage();
  initIcons();
  setupNavigation();
  setupEvents();
  applyTranslations();
  document.getElementById('lang-indicator').textContent = getLang().toUpperCase();
  await loadAppsCatalog();
  await refreshDevices();
  startAdaptivePolling();
}

document.addEventListener('DOMContentLoaded', init);
