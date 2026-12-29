const path = require('path');
const { execFile, spawn } = require('child_process');
const fs = require('fs');
const { version: APP_VERSION } = require('../../package.json');
const {
  isValidIp,
  isValidPort,
  isValidPackageName,
  isValidSerial,
  escapeShellSingleQuote,
  escapeInputTextAscii,
  isPackageProtected
} = require('./security.cjs');

const FOCUS_KEYCODES = {
  auto: { in: 306, out: 307 },          // Prefer motor0 sysfs, fallback KEYCODE_MOTOR_FF/FR
  standard: { in: 168, out: 169 },      // KEYCODE_ZOOM_IN / KEYCODE_ZOOM_OUT
  allwinner: { in: 131, out: 132 },     // KEYCODE_F1 / KEYCODE_F2
  amlogic: { in: 306, out: 307 },       // Amlogic motor0 / KEYCODE_MOTOR_FF / KEYCODE_MOTOR_FR
  amlogic_motor: { in: 306, out: 307 },
  page: { in: 92, out: 93 }             // KEYCODE_PAGE_UP / KEYCODE_PAGE_DOWN
};

const AML_PQ_JAR = '/vendor/framework/droidlogic.software.core.jar';
const AML_PQ_DEX_REMOTE = '/data/local/tmp/aml-pq-cli.dex';

function splitSections(stdout) {
  const sections = {};
  if (!stdout) return sections;
  const lines = stdout.replace(/\r\n/g, '\n').split('\n');
  let current = null;
  for (const line of lines) {
    const m = line.match(/^===([A-Z0-9_]+)===$/);
    if (m) {
      current = m[1];
      sections[current] = [];
    } else if (current !== null) {
      sections[current].push(line);
    }
  }
  const out = {};
  for (const [k, arr] of Object.entries(sections)) {
    out[k] = arr.join('\n').trim();
  }
  return out;
}

function parseProps(stdout) {
  const props = {};
  if (!stdout) return props;
  for (const line of stdout.split('\n')) {
    const match = line.match(/\[(.*?)\]:\s*\[(.*?)\]/);
    if (match) {
      props[match[1]] = match[2];
    }
  }
  return props;
}

function parseMemInfo(stdout) {
  if (!stdout) return null;
  const data = {};
  for (const line of stdout.split('\n')) {
    const parts = line.split(':');
    if (parts.length === 2) {
      const key = parts[0].trim();
      const val = parseInt(parts[1].trim().split(/\s+/)[0], 10);
      if (!isNaN(val)) data[key] = val;
    }
  }
  if (!data.MemTotal) return null;

  const totalMB = Math.round(data.MemTotal / 1024);
  const freeMB = Math.round((data.MemFree || 0) / 1024);
  const availableRaw = data.MemAvailable !== undefined
    ? data.MemAvailable
    : ((data.MemFree || 0) + (data.Buffers || 0) + (data.Cached || 0));
  const availableMB = Math.round(availableRaw / 1024);
  const cachedMB = Math.round((data.Cached || 0) / 1024);
  const usedMB = Math.max(0, totalMB - availableMB);
  const usagePercent = totalMB > 0 ? Math.min(100, Math.round((usedMB / totalMB) * 100)) : 0;

  return { totalMB, freeMB, availableMB, cachedMB, usedMB, usagePercent };
}

function parseStorageStats(stdout) {
  if (!stdout) return null;
  const lines = stdout.split('\n').map(l => l.trim()).filter(Boolean);
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(/\s+/);
    if (parts.length >= 5) {
      return {
        total: parts[1],
        used: parts[2],
        available: parts[3],
        usePercent: parts[4]
      };
    }
  }
  return null;
}

function parseDisplayDensity(stdout) {
  let physical = 320;
  let override = null;
  if (stdout) {
    const physMatch = stdout.match(/Physical density:\s*(\d+)/i);
    if (physMatch) physical = parseInt(physMatch[1], 10);
    const overMatch = stdout.match(/Override density:\s*(\d+)/i);
    if (overMatch) override = parseInt(overMatch[1], 10);
  }
  return {
    physical,
    override,
    current: override || physical,
    isCustom: override !== null && override !== physical
  };
}

function parseThermals(stdout) {
  const zones = [];
  if (!stdout) return { zones, maxC: null, cpuC: null, gpuC: null };
  for (const line of stdout.split('\n')) {
    const m = line.match(/^([^=]+)=(-?\d+)$/);
    if (!m) continue;
    const type = m[1].trim();
    let val = parseInt(m[2], 10);
    if (Math.abs(val) > 200) val = Math.round((val / 1000) * 10) / 10;
    if (val >= 0 && val <= 150) {
      zones.push({ type, tempC: val });
    }
  }
  const cpuZone = zones.find(z => /cpu|soc|tsens/i.test(z.type));
  const gpuZone = zones.find(z => /gpu/i.test(z.type));
  const maxC = zones.length > 0 ? Math.max(...zones.map(z => z.tempC)) : null;
  return {
    zones,
    maxC,
    cpuC: cpuZone ? cpuZone.tempC : maxC,
    gpuC: gpuZone ? gpuZone.tempC : null
  };
}

function parseWebViewVersion(stdout) {
  if (!stdout) return { version: null, major: null, isOutdated: false };
  const match = stdout.match(/versionName=([^\s]+)/);
  if (!match) return { version: null, major: null, isOutdated: false };
  const version = match[1].trim();
  const major = parseInt(version.split('.')[0], 10);
  return {
    version,
    major: isNaN(major) ? null : major,
    isOutdated: !isNaN(major) && major < 110
  };
}

function parseNtpStatus(stdout) {
  const out = {
    autoTime: true,
    autoTimeZone: false,
    ntpServer: '',
    timezone: '',
    dateText: '',
    ntpCacheAge: null,
    isSynced: false
  };
  if (!stdout) return out;
  const kv = {};
  for (const line of stdout.split('\n')) {
    const idx = line.indexOf('=');
    if (idx > 0) {
      kv[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }
  if (kv.auto_time !== undefined) out.autoTime = kv.auto_time === '1';
  if (kv.auto_time_zone !== undefined) out.autoTimeZone = kv.auto_time_zone === '1';
  if (kv.ntp_server && kv.ntp_server !== 'null') out.ntpServer = kv.ntp_server;
  if (!out.ntpServer) {
    const mServer = stdout.match(/mServer='([^']+)'/);
    if (mServer && mServer[1]) out.ntpServer = mServer[1];
  }
  if (kv.timezone) out.timezone = kv.timezone;
  if (kv.date) out.dateText = kv.date;

  // Android 10 and older
  const ageMatch = stdout.match(/NTP cache age:\s*(\d+)/i);
  if (ageMatch) {
    out.ntpCacheAge = ageMatch[1];
    out.isSynced = ageMatch[1] !== '9223372036854775807';
    return out;
  }

  // Android 12/13+ NtpTrustedTime & TimeDetectorStrategy
  const mTimeAge = stdout.match(/mTimeResult\.getAgeMillis\(\)=([^\s]+)/);
  if (mTimeAge) {
    out.ntpCacheAge = mTimeAge[1];
    out.isSynced = true;
    return out;
  }
  if (/mTimeResult=TimeResult\{/.test(stdout) || /mLastAutoSystemClockTimeSet=TimestampedValue\{/.test(stdout)) {
    out.isSynced = true;
    if (!out.ntpCacheAge) out.ntpCacheAge = 'synced';
  }
  return out;
}

function parsePictureSettings(stdout) {
  const out = {
    backend: 'android_brightness_only',
    brightnessRaw: 128,
    brightnessPercent: 50,
    brightnessMode: 0,
    backlight: null,
    contrast: null,
    saturation: null,
    sharpness: null,
    sharpnessSupported: false,
    pqMode: null,
    enhanceMode: 0,
    enhanceDetail: null
  };
  if (!stdout) return out;
  const kv = {};
  for (const line of stdout.split('\n')) {
    const idx = line.indexOf('=');
    if (idx > 0) {
      kv[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
  }

  const brMode = parseInt(kv.screen_brightness_mode, 10);
  if (!isNaN(brMode)) out.brightnessMode = brMode;

  const brRaw = parseInt(kv.screen_brightness, 10);
  if (!isNaN(brRaw) && brRaw >= 0 && brRaw <= 255) {
    out.brightnessRaw = brRaw;
    out.brightnessPercent = Math.round((brRaw / 255) * 100);
  }

  const enhMode = parseInt(kv.persist_enhance_mode, 10);
  if (!isNaN(enhMode) && enhMode >= 0 && enhMode <= 3) {
    out.enhanceMode = enhMode;
  }
  const enhDetail = parseInt(kv.enhance_detail_sysfs, 10);
  if (!isNaN(enhDetail)) out.enhanceDetail = enhDetail;

  // Priority 1: Real Amlogic SystemControlManager PQ backend
  if (kv.pq_backend === 'amlogic_systemcontrol' || kv.aml_brightness !== undefined) {
    const amlBr = parseInt(kv.aml_brightness ?? kv.brightness, 10);
    const amlBl = parseInt(kv.aml_backlight ?? kv.backlight, 10);
    const amlSh = parseInt(kv.aml_sharpness ?? kv.sharpness, 10);
    const amlCt = parseInt(kv.aml_contrast ?? kv.contrast, 10);
    const amlSat = parseInt(kv.aml_saturation ?? kv.saturation, 10);
    const amlMode = parseInt(kv.aml_pq_mode ?? kv.pq_mode, 10);

    out.backend = 'amlogic_systemcontrol';
    if (!isNaN(amlBr) && amlBr >= 0 && amlBr <= 100) {
      out.brightnessPercent = amlBr;
      out.brightnessRaw = Math.round((amlBr / 100) * 255);
    }
    if (!isNaN(amlBl) && amlBl >= 0 && amlBl <= 100) out.backlight = amlBl;
    if (!isNaN(amlCt) && amlCt >= 0 && amlCt <= 100) out.contrast = amlCt;
    if (!isNaN(amlSat) && amlSat >= 0 && amlSat <= 100) out.saturation = amlSat;
    if (!isNaN(amlSh) && amlSh >= 0 && amlSh <= 100) {
      out.sharpness = amlSh;
      out.sharpnessSupported = true;
    }
    if (!isNaN(amlMode) && amlMode >= 0) {
      out.pqMode = amlMode;
      out.enhanceMode = Math.min(3, amlMode);
    }
    return out;
  }

  // Priority 2: Real Allwinner disp enhance sysfs backend
  if (kv.enhance_detail_sysfs !== undefined && !isNaN(enhDetail)) {
    out.backend = 'allwinner_disp';
    if (enhDetail >= 0 && enhDetail <= 100) {
      out.sharpness = enhDetail;
      out.sharpnessSupported = true;
    }
    const enhBr = parseInt(kv.enhance_bright_sysfs, 10);
    if (!isNaN(enhBr) && enhBr >= 0 && enhBr <= 100) {
      out.brightnessPercent = enhBr;
      out.brightnessRaw = Math.round((enhBr / 100) * 255);
    }
    const enhSat = parseInt(kv.enhance_saturation_sysfs, 10);
    if (!isNaN(enhSat) && enhSat >= 0 && enhSat <= 100) {
      out.saturation = enhSat;
    }
    return out;
  }

  // Priority 3: Generic Android display brightness only (NO fake sharpness!)
  out.backend = 'android_brightness_only';
  out.sharpness = null;
  out.sharpnessSupported = false;
  return out;
}

function parseDynamicProtected(homeOut, recentsOut) {
  const set = new Set();
  const homeInfo = { homePackage: null, recentsPackage: null };
  if (homeOut) {
    const m = homeOut.match(/packageName=([a-zA-Z0-9._-]+)/);
    if (m) {
      const pkg = m[1].toLowerCase();
      set.add(pkg);
      homeInfo.homePackage = pkg;
    }
  }
  if (recentsOut) {
    const m = recentsOut.match(/mRecentsComponent=ComponentInfo\{([a-zA-Z0-9._-]+)\//);
    if (m) {
      const pkg = m[1].toLowerCase();
      set.add(pkg);
      homeInfo.recentsPackage = pkg;
    }
  }
  return { packages: set, ...homeInfo };
}

function buildMagiskPersistScript(tweaks = {}) {
  const lines = [
    '#!/system/bin/sh',
    `# Auto-generated by Android Projector Optimizer v${APP_VERSION}`,
    'while [ "$(getprop sys.boot_completed)" != "1" ]; do',
    '  sleep 2',
    'done',
    ''
  ];

  if (tweaks.ioScheduler === 'noop' || tweaks.ioScheduler === 'deadline') {
    lines.push(
      `# Optimize eMMC I/O scheduler (${tweaks.ioScheduler})`,
      'for b in /sys/block/mmcblk0 /sys/block/mmcblk0boot0 /sys/block/mmcblk0boot1; do',
      '  if [ -d "$b/queue" ]; then',
      `    [ -f "$b/queue/scheduler" ] && echo ${tweaks.ioScheduler} > "$b/queue/scheduler" 2>/dev/null`,
      '    [ -f "$b/queue/iostats" ] && echo 0 > "$b/queue/iostats" 2>/dev/null',
      '    [ -f "$b/queue/add_random" ] && echo 0 > "$b/queue/add_random" 2>/dev/null',
      '  fi',
      'done',
      ''
    );
  }

  if (tweaks.awlogDisabled) {
    lines.push(
      '# Keep persistent Allwinner logging disabled',
      'setprop persist.debug.logcat.enable false',
      'setprop persist.debug.kernel_log.enable false',
      'setprop persist.debug.logpersistd false',
      ''
    );
  }

  if (typeof tweaks.animationScale === 'number' && isFinite(tweaks.animationScale)) {
    const s = Math.max(0, Math.min(2.0, tweaks.animationScale)).toString();
    lines.push(
      '# Persist animation scales',
      `settings put global window_animation_scale ${s}`,
      `settings put global transition_animation_scale ${s}`,
      `settings put global animator_duration_scale ${s}`,
      ''
    );
  }

  if (typeof tweaks.brightnessPercent === 'number' && isFinite(tweaks.brightnessPercent)) {
    const pct = Math.max(0, Math.min(100, Math.round(tweaks.brightnessPercent)));
    const raw = Math.round((pct / 100) * 255);
    lines.push(
      '# Persist brightness',
      'settings put system screen_brightness_mode 0',
      `settings put system screen_brightness ${raw}`,
      `setprop persist.display.brightness ${pct} 2>/dev/null || true`,
      'for bl in /sys/class/backlight/*/brightness; do',
      `  [ -w "$bl" ] && echo ${raw} > "$bl" 2>/dev/null || true`,
      'done',
      `[ -w /sys/class/disp/disp/attr/enhance_bright ] && echo ${pct} > /sys/class/disp/disp/attr/enhance_bright 2>/dev/null || true`,
      ''
    );
  }

  if (typeof tweaks.sharpness === 'number' && isFinite(tweaks.sharpness)) {
    const sh = Math.max(0, Math.min(100, Math.round(tweaks.sharpness)));
    lines.push(
      '# Persist sharpness',
      `settings put system picture_sharpness ${sh}`,
      `settings put global display_sharpness ${sh}`,
      `setprop persist.display.enhance_detail ${sh} 2>/dev/null || true`,
      `setprop persist.display.sharpness ${sh} 2>/dev/null || true`,
      `setprop persist.sys.pq.sharpness ${sh} 2>/dev/null || true`,
      `[ -w /sys/class/disp/disp/attr/enhance_detail ] && echo ${sh} > /sys/class/disp/disp/attr/enhance_detail 2>/dev/null || true`,
      ''
    );
  }

  if (typeof tweaks.saturation === 'number' && isFinite(tweaks.saturation)) {
    const sat = Math.max(0, Math.min(100, Math.round(tweaks.saturation)));
    lines.push(
      '# Persist display color saturation',
      `[ -w /sys/class/disp/disp/attr/enhance_saturation ] && echo ${sat} > /sys/class/disp/disp/attr/enhance_saturation 2>/dev/null || true`,
      ''
    );
  }

  if (typeof tweaks.enhanceMode === 'number' && tweaks.enhanceMode >= 0 && tweaks.enhanceMode <= 3) {
    lines.push(
      '# Persist display enhance mode',
      `setprop persist.display.enhance_mode ${Math.round(tweaks.enhanceMode)} 2>/dev/null || true`,
      `[ -w /sys/class/disp/disp/attr/enhance_mode ] && echo ${Math.round(tweaks.enhanceMode)} > /sys/class/disp/disp/attr/enhance_mode 2>/dev/null || true`,
      ''
    );
  }

  if (tweaks.ntpServer) {
    const safeHost = String(tweaks.ntpServer).replace(/[^a-zA-Z0-9.-]/g, '');
    if (safeHost) {
      lines.push(
        '# Ensure reliable automatic time sync on boot (non-blocking)',
        '(',
        '  i=0',
        '  while [ $i -lt 24 ]; do',
        `    if ping -c 1 -W 2 ${safeHost} >/dev/null 2>&1 || ping -c 1 -W 2 ya.ru >/dev/null 2>&1; then`,
        '      break',
        '    fi',
        '    sleep 5',
        '    i=$((i+1))',
        '  done',
        '  sleep 2',
        "  AGE=$(dumpsys network_time_update_service 2>/dev/null | grep 'NTP cache age:' | sed -E 's/.*:[[:space:]]*([0-9]+).*/\\1/')",
        '  if [ -z "$AGE" ] || [ "$AGE" = "9223372036854775807" ]; then',
        '    settings put global auto_time 0',
        '    sleep 1',
        '    settings put global auto_time 1',
        '    sleep 5',
        "    AGE=$(dumpsys network_time_update_service 2>/dev/null | grep 'NTP cache age:' | sed -E 's/.*:[[:space:]]*([0-9]+).*/\\1/')",
        '  fi',
        '  YEAR=$(date +%Y)',
        '  if [ "$YEAR" -lt 2025 ] || [ -z "$AGE" ] || [ "$AGE" = "9223372036854775807" ]; then',
        '    if [ -x /vendor/xbin/busybox ]; then',
        "      HDR=$(/vendor/xbin/busybox wget -S --spider -T 5 http://ya.ru 2>&1 | grep -i 'Date:' | head -n 1)",
        "      DT=$(echo \"$HDR\" | sed -E 's/.*Date:[[:space:]]*[A-Za-z]+,[[:space:]]*([0-9]+[[:space:]]+[A-Za-z]+[[:space:]]+[0-9]{4}[[:space:]]+[0-9:]+).*/\\1/')",
        '      if [ -n "$DT" ]; then',
        '        /vendor/xbin/busybox date -u -D "%d %b %Y %H:%M:%S" -s "$DT" 2>/dev/null',
        '      fi',
        '    fi',
        '  fi',
        '  /vendor/xbin/busybox hwclock -w -u 2>/dev/null || /vendor/xbin/busybox hwclock -w 2>/dev/null || true',
        ') &',
        ''
      );
    }
  }

  lines.push('sync', '');
  return lines.join('\n');
}

class AdbManager {
  constructor(customPath = null) {
    this.adbPath = AdbManager.resolveAdbPath(customPath);
    this.activeChildProcesses = new Set();
    this.amlPqDexLocal = AdbManager.resolveAmlPqDexPath();
    this.pqHelperReady = new Set();
  }

  static _isRealDiskFile(filePath) {
    if (!filePath || filePath.includes('.asar')) return false;
    try {
      return fs.existsSync(filePath) && fs.statSync(filePath).isFile();
    } catch (_) {
      return false;
    }
  }

  static _ensureExecutable(filePath) {
    if (process.platform === 'win32') return true;
    try {
      fs.accessSync(filePath, fs.constants.X_OK);
      return true;
    } catch (_) {
      try {
        fs.chmodSync(filePath, 0o755);
        fs.accessSync(filePath, fs.constants.X_OK);
        return true;
      } catch (__) {
        return false;
      }
    }
  }

  static resolveAdbPath(customPath = null, resourcesPath = process.resourcesPath) {
    if (customPath && AdbManager._isRealDiskFile(customPath) && AdbManager._ensureExecutable(customPath)) {
      return customPath;
    }
    const binName = process.platform === 'win32' ? 'adb.exe' : 'adb';
    const candidates = [];
    if (resourcesPath) {
      candidates.push(path.resolve(resourcesPath, 'platform-tools', binName));
    }
    if (process.platform === 'linux') {
      candidates.push(path.resolve(__dirname, '../../platform-tools-linux', binName));
    }
    candidates.push(path.resolve(__dirname, '../../platform-tools', binName));

    for (const candidate of candidates) {
      if (AdbManager._isRealDiskFile(candidate) && AdbManager._ensureExecutable(candidate)) {
        return candidate;
      }
    }
    return 'adb';
  }

  static resolveAmlPqDexPath(resourcesPath = process.resourcesPath) {
    const candidates = [];
    if (resourcesPath) {
      candidates.push(path.resolve(resourcesPath, 'assets', 'aml-pq-cli.dex'));
    }
    candidates.push(path.resolve(__dirname, '../../src/assets/aml-pq-cli.dex'));

    for (const candidate of candidates) {
      if (AdbManager._isRealDiskFile(candidate)) {
        return candidate;
      }
    }
    return null;
  }

  async ensureAmlPqHelper(serial) {
    if (!this.amlPqDexLocal || !isValidSerial(serial)) return false;
    const key = serial || '__default__';
    if (this.pqHelperReady.has(key)) return true;

    const checkRes = await this.execShellScript(
      serial,
      `if [ -f ${AML_PQ_JAR} ]; then echo "HAS_JAR=yes"; [ -f ${AML_PQ_DEX_REMOTE} ] && echo "HAS_DEX=yes" || echo "HAS_DEX=no"; else echo "HAS_JAR=no"; fi`,
      6000
    );
    if (!checkRes.stdout.includes('HAS_JAR=yes')) return false;
    if (checkRes.stdout.includes('HAS_DEX=yes')) {
      this.pqHelperReady.add(key);
      return true;
    }
    const pushArgs = serial
      ? ['-s', serial, 'push', this.amlPqDexLocal, AML_PQ_DEX_REMOTE]
      : ['push', this.amlPqDexLocal, AML_PQ_DEX_REMOTE];
    const pushRes = await this.execAdb(pushArgs, 10000);
    if (pushRes.success) {
      this.pqHelperReady.add(key);
      return true;
    }
    return false;
  }

  killAllProcesses() {
    for (const child of this.activeChildProcesses) {
      try { child.kill('SIGKILL'); } catch (_) {}
    }
    this.activeChildProcesses.clear();
  }

  execAdb(args, timeout = 15000) {
    return new Promise((resolve) => {
      let isResolved = false;
      let timer = null;

      const child = execFile(
        this.adbPath,
        args,
        {
          timeout,
          windowsHide: true,
          maxBuffer: 10 * 1024 * 1024
        },
        (error, stdout, stderr) => {
          if (timer) clearTimeout(timer);
          this.activeChildProcesses.delete(child);
          if (isResolved) return;
          isResolved = true;

          if (error) {
            resolve({
              success: false,
              error: error.message,
              stderr: stderr ? stderr.trim() : '',
              stdout: stdout ? stdout.trim() : ''
            });
          } else {
            resolve({
              success: true,
              stdout: stdout ? stdout.trim() : '',
              stderr: stderr ? stderr.trim() : ''
            });
          }
        }
      );

      this.activeChildProcesses.add(child);

      timer = setTimeout(() => {
        if (!isResolved) {
          isResolved = true;
          this.activeChildProcesses.delete(child);
          try { child.kill('SIGKILL'); } catch (_) {}
          resolve({
            success: false,
            error: `Command timed out after ${timeout}ms`,
            stderr: 'TIMEOUT',
            stdout: ''
          });
        }
      }, timeout + 500);
    });
  }

  // Executes a multi-line POSIX shell script over stdin with guaranteed Unix LF line endings
  execShellScript(serial, script, timeout = 20000) {
    if (!isValidSerial(serial)) {
      return Promise.resolve({ success: false, error: 'Некорректный идентификатор устройства', stdout: '', stderr: '' });
    }
    const args = serial ? ['-s', serial, 'shell', 'sh'] : ['shell', 'sh'];
    const unixScript = String(script).replace(/\r\n/g, '\n') + '\n';

    return new Promise((resolve) => {
      let isResolved = false;
      let child = null;
      const outChunks = [];
      const errChunks = [];

      const finish = (result) => {
        if (isResolved) return;
        isResolved = true;
        if (timer) clearTimeout(timer);
        if (child) this.activeChildProcesses.delete(child);
        resolve(result);
      };

      const timer = setTimeout(() => {
        try { if (child) child.kill('SIGKILL'); } catch (_) {}
        finish({
          success: false,
          error: `Shell script timed out after ${timeout}ms`,
          stdout: Buffer.concat(outChunks).toString('utf8').trim(),
          stderr: 'TIMEOUT'
        });
      }, timeout);

      try {
        child = spawn(this.adbPath, args, { windowsHide: true });
        this.activeChildProcesses.add(child);

        child.stdout.on('data', (c) => outChunks.push(c));
        child.stderr.on('data', (c) => errChunks.push(c));

        child.on('error', (err) => {
          finish({ success: false, error: err.message, stdout: '', stderr: err.message });
        });

        child.on('close', (code) => {
          const stdout = Buffer.concat(outChunks).toString('utf8').trim();
          const stderr = Buffer.concat(errChunks).toString('utf8').trim();
          finish({
            success: code === 0,
            exitCode: code,
            stdout,
            stderr,
            error: code === 0 ? null : (stderr || `Exited with code ${code}`)
          });
        });

        child.stdin.on('error', () => {});
        child.stdin.write(unixScript);
        child.stdin.end();
      } catch (err) {
        finish({ success: false, error: err.message, stdout: '', stderr: err.message });
      }
    });
  }

  async restartServer() {
    await this.execAdb(['kill-server'], 5000);
    return await this.execAdb(['start-server'], 8000);
  }

  async getDevices() {
    const res = await this.execAdb(['devices', '-l'], 8000);
    if (!res.success) return [];
    const lines = res.stdout.split('\n');
    const devices = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = line.split(/\s+/);
      if (parts.length >= 2) {
        const serial = parts[0];
        const state = parts[1];
        let model = 'Android Projector';
        let product = '';
        let device = '';

        for (let j = 2; j < parts.length; j++) {
          if (parts[j].startsWith('model:')) model = parts[j].replace('model:', '');
          if (parts[j].startsWith('product:')) product = parts[j].replace('product:', '');
          if (parts[j].startsWith('device:')) device = parts[j].replace('device:', '');
        }

        devices.push({
          serial,
          state,
          model,
          product,
          device,
          isWifi: serial.includes(':')
        });
      }
    }
    return devices;
  }

  async connectWifi(ip, port = 5555) {
    if (!isValidIp(ip)) return { success: false, message: 'Некорректный IP-адрес устройства' };
    if (!isValidPort(port)) return { success: false, message: 'Некорректный сетевой порт' };

    const target = `${ip.trim()}:${port}`;
    const res = await this.execAdb(['connect', target], 10000);
    const isConnected = res.success && res.stdout.includes('connected to');

    return {
      success: isConnected,
      message: res.stdout || res.stderr || (isConnected ? 'Подключено' : 'Ошибка соединения')
    };
  }

  async disconnectWifi(ip, port = 5555) {
    if (!isValidIp(ip) || !isValidPort(port)) return { success: false, message: 'Некорректный адрес' };
    const target = `${ip.trim()}:${port}`;
    const res = await this.execAdb(['disconnect', target], 5000);
    return { success: res.success, message: res.stdout };
  }

  async enableTcpip(serial, port = 5555) {
    if (!isValidPort(port)) return { success: false, message: 'Некорректный сетевой порт' };
    if (!isValidSerial(serial)) return { success: false, message: 'Некорректный идентификатор устройства' };
    const args = serial ? ['-s', serial, 'tcpip', port.toString()] : ['tcpip', port.toString()];
    const res = await this.execAdb(args, 10000);
    const ok = res.success && /restarting in tcp mode/i.test(res.stdout);
    return {
      success: ok || res.success,
      message: ok || res.success
        ? `Беспроводной ADB активирован на порту ${port}.`
        : (res.error || res.stderr || 'Не удалось активировать TCP/IP режим')
    };
  }

  // Batched full device snapshot in ONE ADB shell invocation
  async getFullSnapshot(serial) {
    await this.ensureAmlPqHelper(serial).catch(() => false);
    const script = `
echo "===PROPS==="
getprop
echo "===SIZE==="
wm size 2>/dev/null
echo "===DENSITY==="
wm density 2>/dev/null
echo "===MEM==="
cat /proc/meminfo 2>/dev/null
echo "===STORAGE==="
df -h /data 2>/dev/null
echo "===THERMAL==="
for t in /sys/class/thermal/thermal_zone*; do
  if [ -r "$t/type" ] && [ -r "$t/temp" ]; then
    echo "$(cat "$t/type")=$(cat "$t/temp")"
  fi
done
echo "===WEBVIEW==="
dumpsys package com.google.android.webview 2>/dev/null | grep -m 1 "versionName=" || dumpsys package com.android.webview 2>/dev/null | grep -m 1 "versionName="
echo "===NTP==="
echo "auto_time=$(settings get global auto_time 2>/dev/null)"
echo "auto_time_zone=$(settings get global auto_time_zone 2>/dev/null)"
echo "ntp_server=$(settings get global ntp_server 2>/dev/null)"
echo "timezone=$(getprop persist.sys.timezone 2>/dev/null)"
echo "date=$(date 2>/dev/null)"
dumpsys network_time_update_service 2>/dev/null | grep -E "NTP cache age:|getNtpConnectionInfo|mTimeResult"
dumpsys time_detector 2>/dev/null | grep -m 1 "mLastAutoSystemClockTimeSet"
echo "===PICTURE==="
echo "screen_brightness=$(settings get system screen_brightness 2>/dev/null)"
echo "screen_brightness_mode=$(settings get system screen_brightness_mode 2>/dev/null)"
echo "persist_enhance_mode=$(getprop persist.display.enhance_mode 2>/dev/null)"
[ -r /sys/class/disp/disp/attr/enhance_detail ] && echo "enhance_detail_sysfs=$(cat /sys/class/disp/disp/attr/enhance_detail 2>/dev/null)"
[ -r /sys/class/disp/disp/attr/enhance_bright ] && echo "enhance_bright_sysfs=$(cat /sys/class/disp/disp/attr/enhance_bright 2>/dev/null)"
[ -r /sys/class/disp/disp/attr/enhance_saturation ] && echo "enhance_saturation_sysfs=$(cat /sys/class/disp/disp/attr/enhance_saturation 2>/dev/null)"
[ -r /sys/class/backlight/aml-bl/brightness ] && echo "aml_bl_sysfs=$(cat /sys/class/backlight/aml-bl/brightness 2>/dev/null)"
if [ -f ${AML_PQ_JAR} ] && [ -f ${AML_PQ_DEX_REMOTE} ]; then
  CLASSPATH=${AML_PQ_JAR}:${AML_PQ_DEX_REMOTE} app_process /system/bin AmlPqCli get 2>/dev/null | sed 's/^\\(brightness\\|backlight\\|sharpness\\|contrast\\|saturation\\|pq_mode\\)=/aml_\\1=/'
fi
echo "===OPTICS==="
echo "motor_ctrl=$( [ -w /sys/devices/platform/motor0/motor_ctrl ] && echo yes || echo no )"
echo "motor_step=$(cat /sys/devices/platform/motor0/motor_step 2>/dev/null)"
echo "motor_limiter=$(cat /sys/devices/platform/motor0/motor_limiter 2>/dev/null)"
echo "motor_limiter1=$(cat /sys/devices/platform/motor0/motor_limiter1 2>/dev/null)"
echo "camera_count=$(dumpsys media.camera 2>/dev/null | grep -m 1 'Number of camera devices:' | sed -E 's/.*:[[:space:]]*([0-9]+).*/\\1/')"
echo "hysd_pkg=$(pm path com.hysd.hyscreen 2>/dev/null | head -n 1)"
echo "tcorr_pkg=$(pm path com.softwinner.tcorrection 2>/dev/null | head -n 1)"
echo "af_prop=$(getprop persist.be.support.autofocus 2>/dev/null)"
echo "auto_trap=$(getprop persist.sys.auto.trapezoid 2>/dev/null)"
echo "===ANIM==="
echo "window=$(settings get global window_animation_scale 2>/dev/null)"
echo "transition=$(settings get global transition_animation_scale 2>/dev/null)"
echo "animator=$(settings get global animator_duration_scale 2>/dev/null)"
echo "===ROOT==="
echo "uid=$(id -u 2>/dev/null)"
echo "magisk_dir=$( [ -d /data/adb/service.d ] && echo yes || echo no )"
echo "initd_dir=$( [ -d /sdcard/init.d ] && echo yes || echo no )"
echo "persist_script=$( [ -f /data/adb/service.d/99_projector_optimizer_persist.sh ] && echo yes || echo no )"
echo "ssm_pq=$( [ -w /mnt/vendor/param/pq/ssm_data ] && echo yes || echo no )"
echo "aml_jar=$( [ -f ${AML_PQ_JAR} ] && echo yes || echo no )"
echo "===AWLOG==="
echo "logpersistd=$(getprop persist.debug.logpersistd 2>/dev/null)"
echo "logcat_enable=$(getprop persist.debug.logcat.enable 2>/dev/null)"
echo "procs=$(ps -A 2>/dev/null | grep -E 'awlogd|kmsgd' | grep -v grep | wc -l)"
echo "size=$(du -sh /data/media/awlog 2>/dev/null | cut -f1)"
echo "===SCHED==="
cat /sys/block/mmcblk0/queue/scheduler 2>/dev/null
echo "===HOME==="
cmd package resolve-activity -a android.intent.action.MAIN -c android.intent.category.HOME 2>/dev/null | grep -m 1 "packageName="
echo "===RECENTS==="
dumpsys activity recents 2>/dev/null | grep -m 1 "mRecentsComponent="
`;
    const res = await this.execShellScript(serial, script, 20000);
    if (!res.success && !res.stdout) return null;

    const sec = splitSections(res.stdout);
    const props = parseProps(sec.PROPS || '');
    const dynamic = parseDynamicProtected(sec.HOME || '', sec.RECENTS || '');
    const mem = parseMemInfo(sec.MEM || '');
    const storage = parseStorageStats(sec.STORAGE || '');
    const density = parseDisplayDensity(sec.DENSITY || '');
    const thermals = parseThermals(sec.THERMAL || '');
    const webview = parseWebViewVersion(sec.WEBVIEW || '');
    const ntp = parseNtpStatus(sec.NTP || '');
    const picture = parsePictureSettings(sec.PICTURE || '');

    const parseKv = (text) => {
      const kv = {};
      for (const l of (text || '').split('\n')) {
        const i = l.indexOf('=');
        if (i > 0) kv[l.slice(0, i).trim()] = l.slice(i + 1).trim();
      }
      return kv;
    };

    const rootKv = parseKv(sec.ROOT);
    const awKv = parseKv(sec.AWLOG);
    const animKv = parseKv(sec.ANIM);
    const opticsKv = parseKv(sec.OPTICS);

    const schedMatch = (sec.SCHED || '').match(/\[([a-z0-9_-]+)\]/i);
    const tcpPort = props['service.adb.tcp.port'];
    const wifiAdbEnabled = props['persist.sys.wifi.adb'] === 'true'
      || (Boolean(tcpPort) && tcpPort !== '-1' && tcpPort !== '0');
    const motorStepNum = parseInt(opticsKv.motor_step, 10);
    const camCount = parseInt(opticsKv.camera_count, 10);

    return {
      info: {
        model: props['ro.product.model'] || props['ro.product.device'] || 'Unknown Model',
        manufacturer: props['ro.product.manufacturer'] || 'Unknown',
        brand: props['ro.product.brand'] || 'Unknown',
        androidVersion: props['ro.build.version.release'] || 'Unknown',
        sdk: props['ro.build.version.sdk'] || 'Unknown',
        soc: props['ro.board.platform'] || props['ro.hardware'] || props['ro.soc.model'] || 'ARM SoC',
        displaySize: sec.SIZE ? sec.SIZE.replace(/.*Physical size:\s*/i, '').trim().split('\n')[0] : '1920x1080',
        displayDensity: density.current.toString(),
        securityPatch: props['ro.build.version.security_patch'] || 'N/A',
        buildDate: props['ro.build.date'] || 'N/A',
        wifiAdbEnabled,
        ioScheduler: schedMatch ? schedMatch[1] : null
      },
      memory: mem,
      storage,
      density,
      thermals,
      webview,
      ntp,
      picture,
      optics: {
        hasMotorFocus: opticsKv.motor_ctrl === 'yes',
        motorStep: isNaN(motorStepNum) ? null : motorStepNum,
        hasCameraAutoFocus: opticsKv.af_prop === 'true' || Boolean(opticsKv.hysd_pkg) || (!isNaN(camCount) && camCount > 0),
        hasAutoKeystone: Boolean(opticsKv.tcorr_pkg) && opticsKv.auto_trap !== '',
        cameraCount: isNaN(camCount) ? 0 : camCount
      },
      animations: {
        window: Number.isFinite(parseFloat(animKv.window)) ? parseFloat(animKv.window) : 1.0,
        transition: Number.isFinite(parseFloat(animKv.transition)) ? parseFloat(animKv.transition) : 1.0,
        animator: Number.isFinite(parseFloat(animKv.animator)) ? parseFloat(animKv.animator) : 1.0
      },
      persistence: {
        isRoot: rootKv.uid === '0',
        hasMagiskServiceD: rootKv.magisk_dir === 'yes',
        hasInitD: rootKv.initd_dir === 'yes',
        bootScriptActive: rootKv.persist_script === 'yes',
        hasNativePqPersist: rootKv.ssm_pq === 'yes' && rootKv.aml_jar === 'yes'
      },
      awlog: {
        logpersistd: awKv.logpersistd === 'true',
        logcatEnable: awKv.logcat_enable === 'true',
        runningProcs: parseInt(awKv.procs, 10) || 0,
        size: awKv.size || ''
      },
      dynamicProtected: Array.from(dynamic.packages),
      homePackage: dynamic.homePackage,
      recentsPackage: dynamic.recentsPackage
    };
  }

  async getDeviceInfo(serial) {
    const snap = await this.getFullSnapshot(serial);
    return snap ? snap.info : {
      model: 'Unknown Model', manufacturer: 'Unknown', brand: 'Unknown',
      androidVersion: 'Unknown', sdk: 'Unknown', soc: 'ARM SoC',
      displaySize: '1920x1080', displayDensity: 'Default', securityPatch: 'N/A', buildDate: 'N/A'
    };
  }

  async getMemoryStats(serial) {
    const res = await this.execShellScript(serial, 'cat /proc/meminfo 2>/dev/null', 6000);
    return res.success ? parseMemInfo(res.stdout) : null;
  }

  async getStorageStats(serial) {
    const res = await this.execShellScript(serial, 'df -h /data 2>/dev/null', 6000);
    return res.success ? parseStorageStats(res.stdout) : null;
  }

  // Batched package listing + dynamic HOME/Recents detection in ONE shell call
  async getPackages(serial) {
    const script = `
echo "===ALL==="
pm list packages 2>/dev/null
echo "===THIRD==="
pm list packages -3 2>/dev/null
echo "===DISABLED==="
pm list packages -d 2>/dev/null
echo "===HOME==="
cmd package resolve-activity -a android.intent.action.MAIN -c android.intent.category.HOME 2>/dev/null | grep -m 1 "packageName="
echo "===RECENTS==="
dumpsys activity recents 2>/dev/null | grep -m 1 "mRecentsComponent="
`;
    const res = await this.execShellScript(serial, script, 15000);
    const sec = splitSections(res.stdout);

    const parseList = (text) => {
      if (!text) return new Set();
      return new Set(
        text.split('\n')
          .map(l => l.replace(/^package:/, '').trim())
          .filter(Boolean)
      );
    };

    const allPkgs = parseList(sec.ALL);
    const thirdParty = parseList(sec.THIRD);
    const disabled = parseList(sec.DISABLED);
    const dynamic = parseDynamicProtected(sec.HOME || '', sec.RECENTS || '');

    const result = [];
    for (const pkg of allPkgs) {
      const staticProt = isPackageProtected(pkg, null);
      const isDyn = dynamic.packages.has(pkg.toLowerCase());
      const protectedFlag = staticProt || isDyn;
      result.push({
        id: pkg,
        isThirdParty: thirdParty.has(pkg),
        isDisabled: disabled.has(pkg),
        isSystem: !thirdParty.has(pkg),
        isProtected: protectedFlag,
        isDynamicProtected: isDyn,
        dynamicReason: isDyn
          ? (pkg.toLowerCase() === dynamic.homePackage ? 'home' : 'recents')
          : null
      });
    }

    return result;
  }

  async flushStorage(serial) {
    return await this.execShellScript(serial, 'sync', 6000);
  }

  async setPackageState(serial, packageName, enable = true, dynamicProtected = null) {
    if (!isValidPackageName(packageName)) {
      return { success: false, verified: false, error: `Некорректное имя пакета: "${packageName}"` };
    }
    if (!enable && isPackageProtected(packageName, dynamicProtected)) {
      return {
        success: false,
        verified: false,
        error: `Пакет "${packageName}" защищен от отключения для предотвращения сбоев проектора.`
      };
    }

    const qPkg = escapeShellSingleQuote(packageName);
    const script = enable
      ? `pm enable ${qPkg}\nsync\npm list packages -d | grep -Fx "package:${packageName}" || echo "STATE_ENABLED"`
      : `am force-stop ${qPkg}\npm disable-user --user 0 ${qPkg}\nsync\npm list packages -d | grep -Fx "package:${packageName}" || echo "STATE_NOT_DISABLED"`;

    const res = await this.execShellScript(serial, script, 12000);
    const verified = enable
      ? res.stdout.includes('STATE_ENABLED')
      : res.stdout.includes(`package:${packageName}`);

    return {
      success: res.success && verified,
      verified,
      stdout: res.stdout,
      error: res.success && verified ? null : (res.error || res.stdout || 'Не удалось подтвердить изменение состояния пакета')
    };
  }

  async setAnimationScale(serial, scale = 0.5) {
    const s = Math.max(0, Math.min(2.0, Number(scale)));
    if (isNaN(s)) return { success: false, verified: false, error: 'Invalid scale' };
    const sStr = s.toString();

    const script = `
settings put global window_animation_scale ${sStr}
settings put global transition_animation_scale ${sStr}
settings put global animator_duration_scale ${sStr}
sync
echo "w=$(settings get global window_animation_scale)"
echo "t=$(settings get global transition_animation_scale)"
echo "a=$(settings get global animator_duration_scale)"
`;
    const res = await this.execShellScript(serial, script, 10000);
    const kv = {};
    for (const l of (res.stdout || '').split('\n')) {
      const i = l.indexOf('=');
      if (i > 0) kv[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
    const verified = Math.abs(parseFloat(kv.w) - s) < 0.01
      && Math.abs(parseFloat(kv.t) - s) < 0.01
      && Math.abs(parseFloat(kv.a) - s) < 0.01;

    return { success: res.success, verified, scale: s };
  }

  async compilePackage(serial, packageName, mode = 'speed-profile') {
    if (!isValidPackageName(packageName)) {
      return { success: false, error: `Некорректное имя пакета: "${packageName}"` };
    }
    const safeMode = ['speed-profile', 'speed', 'quicken', 'everything'].includes(mode) ? mode : 'speed-profile';
    const script = `cmd package compile -m ${safeMode} ${escapeShellSingleQuote(packageName)}`;
    return await this.execShellScript(serial, script, 60000);
  }

  async compilePackageSpeed(serial, packageName) {
    return await this.compilePackage(serial, packageName, 'speed-profile');
  }

  async setBackgroundRestriction(serial, packageName, restrict = true) {
    if (!isValidPackageName(packageName)) {
      return { success: false, verified: false, error: `Некорректное имя пакета: "${packageName}"` };
    }
    const mode = restrict ? 'ignore' : 'default';
    const qPkg = escapeShellSingleQuote(packageName);
    const script = `
cmd appops set ${qPkg} RUN_IN_BACKGROUND ${mode}
cmd appops set ${qPkg} RUN_ANY_IN_BACKGROUND ${mode}
sync
cmd appops get ${qPkg} RUN_IN_BACKGROUND
`;
    const res = await this.execShellScript(serial, script, 10000);
    const verified = res.success && (restrict
      ? /RUN_IN_BACKGROUND:\s*ignore/i.test(res.stdout)
      : !/RUN_IN_BACKGROUND:\s*ignore/i.test(res.stdout));
    return { success: res.success, verified, restricted: restrict };
  }

  async batchRestrictBackground(serial, packageNames = []) {
    const valid = packageNames.filter(p => isValidPackageName(p));
    if (valid.length === 0) return { success: true, count: 0, appliedPackages: [], verified: true };

    const lines = [];
    for (const pkg of valid) {
      const q = escapeShellSingleQuote(pkg);
      lines.push(`ok=0; cmd appops set ${q} RUN_IN_BACKGROUND ignore >/dev/null 2>&1 && ok=1; cmd appops set ${q} RUN_ANY_IN_BACKGROUND ignore >/dev/null 2>&1 && ok=1; [ "$ok" = "1" ] && echo "OK:${pkg}"`);
    }
    lines.push('sync');

    const res = await this.execShellScript(serial, lines.join('\n'), 30000);
    const appliedPackages = (res.stdout || '')
      .split('\n')
      .filter(l => l.startsWith('OK:'))
      .map(l => l.slice(3).trim())
      .filter(Boolean);
    const count = appliedPackages.length;
    return { success: res.success, count, appliedPackages, verified: count === valid.length };
  }

  async disableAllwinnerLogging(serial) {
    const script = `
setprop persist.debug.logcat.enable false 2>/dev/null || true
setprop persist.debug.kernel_log.enable false 2>/dev/null || true
setprop persist.debug.logpersistd clear 2>/dev/null || true
sleep 1
setprop persist.debug.logpersistd false 2>/dev/null || true
rm -rf /data/media/awlog/* 2>/dev/null || true
sync
echo "logpersistd=$(getprop persist.debug.logpersistd 2>/dev/null)"
`;
    const res = await this.execShellScript(serial, script, 12000);
    const verified = res.success && (
      /(?:^|\n)logpersistd=false(?:\r?$|\n)/.test(res.stdout) ||
      /(?:^|\n)logpersistd=(?:\r?$|\n)/.test(res.stdout)
    );
    return { success: res.success, verified, stdout: res.stdout };
  }

  async cleanCacheAndLogs(serial) {
    const script = `
rm -rf /sdcard/Documents/log/* 2>/dev/null || true
rm -rf /sdcard/.db 2>/dev/null || true
rm -rf /data/media/awlog/* 2>/dev/null || true
pm trim-caches 1024M 2>/dev/null || true
sync
echo "CLEAN_OK"
`;
    const res = await this.execShellScript(serial, script, 15000);
    return { success: res.success && res.stdout.includes('CLEAN_OK'), verified: res.stdout.includes('CLEAN_OK') };
  }

  async configureNtp(serial, { ntpServer = 'ntp.msk-ix.ru', timezone = null } = {}) {
    const safeHost = String(ntpServer || 'ntp.msk-ix.ru').replace(/[^a-zA-Z0-9.-]/g, '') || 'ntp.msk-ix.ru';
    const safeTz = timezone && /^[A-Za-z0-9/_+-]+$/.test(timezone) ? timezone : null;
    const script = `
settings put global auto_time 1
settings put global auto_time_zone 0
${safeTz ? `setprop persist.sys.timezone ${safeTz}` : ''}
settings put global ntp_server ${safeHost}
settings put global ntp_timeout 10000
settings put global ntp_polling_interval 3600000
settings put global ntp_polling_interval_shorter 30000
settings put global auto_time 0
sleep 1
settings put global auto_time 1
sync
echo "auto_time=$(settings get global auto_time)"
echo "ntp_server=$(settings get global ntp_server)"
echo "timezone=$(getprop persist.sys.timezone)"
`;
    const res = await this.execShellScript(serial, script, 12000);
    const verified = res.stdout.includes('auto_time=1') && res.stdout.includes(`ntp_server=${safeHost}`);
    return { success: res.success, verified, ntpServer: safeHost, stdout: res.stdout };
  }

  async setPictureSettings(serial, { brightness, sharpness, contrast, saturation, backlight, enhanceMode } = {}) {
    const hasAmlPq = await this.ensureAmlPqHelper(serial).catch(() => false);
    const targetBrPct = (brightness !== undefined && brightness !== null && !isNaN(Number(brightness)))
      ? Math.max(0, Math.min(100, Math.round(Number(brightness))))
      : null;
    const targetBl = (backlight !== undefined && backlight !== null && !isNaN(Number(backlight)))
      ? Math.max(0, Math.min(100, Math.round(Number(backlight))))
      : null;
    const targetSharp = (sharpness !== undefined && sharpness !== null && !isNaN(Number(sharpness)))
      ? Math.max(0, Math.min(100, Math.round(Number(sharpness))))
      : null;
    const targetContrast = (contrast !== undefined && contrast !== null && !isNaN(Number(contrast)))
      ? Math.max(0, Math.min(100, Math.round(Number(contrast))))
      : null;
    const targetSaturation = (saturation !== undefined && saturation !== null && !isNaN(Number(saturation)))
      ? Math.max(0, Math.min(100, Math.round(Number(saturation))))
      : null;
    const targetMode = (enhanceMode !== undefined && enhanceMode !== null && !isNaN(Number(enhanceMode)))
      ? Math.max(0, Math.min(3, Math.round(Number(enhanceMode))))
      : null;

    if (targetBrPct === null && targetBl === null && targetSharp === null && targetContrast === null && targetSaturation === null && targetMode === null) {
      return { success: false, verified: false, error: 'Не заданы параметры изображения' };
    }

    // Path 1: Real Amlogic SystemControlManager PQ (persists natively in /mnt/vendor/param/pq/ssm_data)
    if (hasAmlPq) {
      const batchArgs = [];
      if (targetBrPct !== null) batchArgs.push(`brightness=${targetBrPct}`);
      if (targetBl !== null) batchArgs.push(`backlight=${targetBl}`);
      if (targetSharp !== null) batchArgs.push(`sharpness=${targetSharp}`);
      if (targetContrast !== null) batchArgs.push(`contrast=${targetContrast}`);
      if (targetSaturation !== null) batchArgs.push(`saturation=${targetSaturation}`);

      const lines = [];
      if (batchArgs.length > 0) {
        lines.push(`CLASSPATH=${AML_PQ_JAR}:${AML_PQ_DEX_REMOTE} app_process /system/bin AmlPqCli batch ${batchArgs.join(' ')} | sed 's/^\\(brightness\\|backlight\\|sharpness\\|contrast\\|saturation\\|pq_mode\\)=/aml_\\1=/'`);
      } else {
        lines.push(`CLASSPATH=${AML_PQ_JAR}:${AML_PQ_DEX_REMOTE} app_process /system/bin AmlPqCli get | sed 's/^\\(brightness\\|backlight\\|sharpness\\|contrast\\|saturation\\|pq_mode\\)=/aml_\\1=/'`);
      }
      if (targetBrPct !== null) {
        const raw = Math.round((targetBrPct / 100) * 255);
        lines.push('settings put system screen_brightness_mode 0');
        lines.push(`settings put system screen_brightness ${raw}`);
      }
      if (targetMode !== null) {
        lines.push(`setprop persist.display.enhance_mode ${targetMode} 2>/dev/null || true`);
      }
      lines.push('sync');
      lines.push('echo "screen_brightness=$(settings get system screen_brightness 2>/dev/null)"');
      lines.push('echo "screen_brightness_mode=$(settings get system screen_brightness_mode 2>/dev/null)"');
      lines.push('echo "persist_enhance_mode=$(getprop persist.display.enhance_mode 2>/dev/null)"');

      const res = await this.execShellScript(serial, lines.join('\n'), 15000);
      const actual = parsePictureSettings(res.stdout);

      const brOk = targetBrPct === null || actual.brightnessPercent === targetBrPct;
      const shOk = targetSharp === null || actual.sharpness === targetSharp;
      const ctOk = targetContrast === null || actual.contrast === targetContrast;
      const satOk = targetSaturation === null || actual.saturation === targetSaturation;
      const verified = res.success && actual.backend === 'amlogic_systemcontrol' && brOk && shOk && ctOk && satOk;

      return {
        success: res.success,
        verified,
        persistMethod: 'amlogic_ssm',
        actual,
        message: verified
          ? 'Настройки Amlogic PQ применены и сохранены в SSM-память проектора.'
          : 'Часть параметров Amlogic PQ не подтвердилась при обратном чтении.'
      };
    }

    // Path 2: Allwinner disp sysfs / Generic Android fallback
    const lines = [];
    let targetBrRaw = null;
    if (targetBrPct !== null) {
      targetBrRaw = Math.round((targetBrPct / 100) * 255);
      lines.push('settings put system screen_brightness_mode 0');
      lines.push(`settings put system screen_brightness ${targetBrRaw}`);
      lines.push(`[ -w /sys/class/disp/disp/attr/enhance_bright ] && echo ${targetBrPct} > /sys/class/disp/disp/attr/enhance_bright 2>/dev/null || true`);
    }
    if (targetSharp !== null) {
      lines.push(`[ -w /sys/class/disp/disp/attr/enhance_detail ] && echo ${targetSharp} > /sys/class/disp/disp/attr/enhance_detail 2>/dev/null || true`);
    }
    if (targetSaturation !== null) {
      lines.push(`[ -w /sys/class/disp/disp/attr/enhance_saturation ] && echo ${targetSaturation} > /sys/class/disp/disp/attr/enhance_saturation 2>/dev/null || true`);
    }
    if (targetMode !== null) {
      lines.push(`setprop persist.display.enhance_mode ${targetMode} 2>/dev/null || true`);
      lines.push(`[ -w /sys/class/disp/disp/attr/enhance_mode ] && echo ${targetMode} > /sys/class/disp/disp/attr/enhance_mode 2>/dev/null || true`);
    }
    lines.push('sync');
    lines.push('echo "screen_brightness=$(settings get system screen_brightness 2>/dev/null)"');
    lines.push('echo "screen_brightness_mode=$(settings get system screen_brightness_mode 2>/dev/null)"');
    lines.push('echo "persist_enhance_mode=$(getprop persist.display.enhance_mode 2>/dev/null)"');
    lines.push('[ -r /sys/class/disp/disp/attr/enhance_detail ] && echo "enhance_detail_sysfs=$(cat /sys/class/disp/disp/attr/enhance_detail 2>/dev/null)"');
    lines.push('[ -r /sys/class/disp/disp/attr/enhance_bright ] && echo "enhance_bright_sysfs=$(cat /sys/class/disp/disp/attr/enhance_bright 2>/dev/null)"');
    lines.push('[ -r /sys/class/disp/disp/attr/enhance_saturation ] && echo "enhance_saturation_sysfs=$(cat /sys/class/disp/disp/attr/enhance_saturation 2>/dev/null)"');

    const res = await this.execShellScript(serial, lines.join('\n'), 12000);
    const actual = parsePictureSettings(res.stdout);

    const brOk = targetBrRaw === null || Math.abs(actual.brightnessRaw - targetBrRaw) <= 2;
    const shOk = targetSharp === null || (actual.sharpnessSupported && actual.sharpness === targetSharp);
    const verified = res.success && brOk && shOk;

    let msg;
    if (targetSharp !== null && !actual.sharpnessSupported) {
      msg = 'Яркость применена. Аппаратная регулировка резкости не поддерживается этой прошивкой.';
    } else if (verified) {
      msg = 'Настройки изображения применены и подтверждены.';
    } else {
      msg = 'Настройки отправлены (часть параметров зависит от прошивки).';
    }

    return {
      success: res.success,
      verified,
      persistMethod: actual.backend === 'allwinner_disp' ? 'allwinner_disp' : 'android_settings_only',
      actual,
      message: msg
    };
  }

  async syncBootPersistScript(serial, tweaks = {}) {
    const scriptContent = buildMagiskPersistScript(tweaks);
    const b64 = Buffer.from(scriptContent, 'utf8').toString('base64');
    const runner = `
if [ -d /data/adb/service.d ] && [ "$(id -u 2>/dev/null)" = "0" ]; then
  echo '${b64}' | base64 -d > /data/adb/service.d/99_projector_optimizer_persist.sh
  chown root:root /data/adb/service.d/99_projector_optimizer_persist.sh 2>/dev/null || true
  chmod 0755 /data/adb/service.d/99_projector_optimizer_persist.sh
  sync
  echo "PERSIST_INSTALLED=magisk"
elif [ -d /sdcard/init.d ]; then
  echo '${b64}' | base64 -d > /sdcard/init.d/99_projector_optimizer_persist.sh
  chmod 0755 /sdcard/init.d/99_projector_optimizer_persist.sh 2>/dev/null || true
  sync
  echo "PERSIST_INSTALLED=initd"
else
  sync
  echo "PERSIST_INSTALLED=android_settings_only"
fi
`;
    const res = await this.execShellScript(serial, runner, 12000);
    const m = (res.stdout || '').match(/PERSIST_INSTALLED=([a-z_]+)/);
    return {
      success: res.success,
      method: m ? m[1] : 'android_settings_only',
      verified: Boolean(m)
    };
  }

  async removeBootPersistScript(serial) {
    const script = `
rm -f /data/adb/service.d/99_projector_optimizer_persist.sh 2>/dev/null || true
rm -f /sdcard/init.d/99_projector_optimizer_persist.sh 2>/dev/null || true
sync
echo "REMOVED_OK"
`;
    const res = await this.execShellScript(serial, script, 8000);
    return { success: res.success };
  }

  async sendKey(serial, keyCode) {
    const code = parseInt(keyCode, 10);
    if (isNaN(code) || code < 0 || code > 400) return { success: false };
    const prefix = serial ? ['-s', serial, 'shell'] : ['shell'];
    return await this.execAdb([...prefix, 'input', 'keyevent', code.toString()], 4000);
  }

  async triggerAutoFocus(serial, profile = 'auto') {
    const checkScript = `
echo "motor_ctrl=$( [ -w /sys/devices/platform/motor0/motor_ctrl ] && echo yes || echo no )"
echo "tcorr_pkg=$(pm path com.softwinner.tcorrection 2>/dev/null | head -n 1)"
echo "hysd_pkg=$(pm path com.hysd.hyscreen 2>/dev/null | head -n 1)"
echo "af_prop=$(getprop persist.be.support.autofocus 2>/dev/null)"
echo "auto_trap=$(getprop persist.sys.auto.trapezoid 2>/dev/null)"
echo "camera_count=$(dumpsys media.camera 2>/dev/null | grep -m 1 'Number of camera devices:' | sed -E 's/.*:[[:space:]]*([0-9]+).*/\\1/')"
`;
    const checkRes = await this.execShellScript(serial, checkScript, 8000);
    const kv = {};
    for (const l of (checkRes.stdout || '').split('\n')) {
      const i = l.indexOf('=');
      if (i > 0) kv[l.slice(0, i).trim()] = l.slice(i + 1).trim();
    }
    const camCount = parseInt(kv.camera_count, 10);
    const hasCameraAF = kv.af_prop === 'true' || Boolean(kv.hysd_pkg) || (!isNaN(camCount) && camCount > 0);
    const hasMotorFocus = kv.motor_ctrl === 'yes';
    const hasAutoKeystone = Boolean(kv.tcorr_pkg) && kv.auto_trap !== '';

    if (!hasCameraAF) {
      return {
        success: false,
        supported: false,
        hasMotorFocus,
        hasAutoKeystone,
        message: 'На этом проекторе нет камеры автофокуса — используйте ручной мотор-фокус − / + или Авто-трапецию.'
      };
    }

    const script = `
if pm path com.hysd.hyscreen >/dev/null 2>&1; then
  am startservice -n com.hysd.hyscreen/.VAF2S --ei mode 1 --ei firstopen 1 >/dev/null 2>&1 || true
fi
input keyevent 80 2>/dev/null || true
am broadcast -a com.projector.action.AUTO_FOCUS >/dev/null 2>&1 || true
am broadcast -a android.intent.action.AUTOFOCUS >/dev/null 2>&1 || true
am broadcast -a com.wanbo.action.AUTOFOCUS >/dev/null 2>&1 || true
am broadcast -a com.xgimi.action.AUTOFOCUS >/dev/null 2>&1 || true
echo "AF_SENT=${profile}"
`;
    const res = await this.execShellScript(serial, script, 8000);
    return {
      success: res.success,
      supported: true,
      profile,
      message: 'Команда автофокуса отправлена.'
    };
  }

  async triggerAutoKeystone(serial) {
    const script = `
if ! pm path com.softwinner.tcorrection >/dev/null 2>&1; then
  echo "SUPPORTED=no"
  exit 0
fi
echo "SUPPORTED=yes"
setprop persist.sys.auto.trapezoid true
setprop vendor.force.auto.trapezoid true
sleep 0.5
echo "FORCE_AFTER=$(getprop vendor.force.auto.trapezoid 2>/dev/null)"
`;
    const res = await this.execShellScript(serial, script, 8000);
    if (!res.stdout.includes('SUPPORTED=yes')) {
      return {
        success: false,
        supported: false,
        verified: false,
        message: 'Служба авто-трапеции (tcorrection) не найдена на этом проекторе.'
      };
    }
    const verified = res.stdout.includes('FORCE_AFTER=false');
    return {
      success: true,
      supported: true,
      verified,
      message: verified
        ? 'Авто-коррекция трапеции (G-сенсор) выполнена.'
        : 'Запрос авто-трапеции отправлен.'
    };
  }

  async adjustFocus(serial, direction = 'in', profile = 'auto', steps = 10) {
    const dir = direction === 'out' ? 'out' : 'in';
    const stepCount = Math.max(1, Math.min(50, parseInt(steps, 10) || 10));

    // Use real stepper motor sysfs driver on Amlogic T950S / motor0 projectors
    if (profile === 'auto' || profile === 'amlogic' || profile === 'amlogic_motor') {
      const cmdDir = dir === 'in' ? 1 : 2;
      const waitSec = Math.min(0.6, Math.max(0.2, stepCount * 0.025)).toFixed(2);
      const motorScript = `
if [ -w /sys/devices/platform/motor0/motor_ctrl ]; then
  BEFORE=$(cat /sys/devices/platform/motor0/motor_step 2>/dev/null)
  echo "HAS_MOTOR=yes"
  echo "BEFORE=$BEFORE"
  echo "${cmdDir},${stepCount}" > /sys/devices/platform/motor0/motor_ctrl
  sleep ${waitSec}
  echo "0,1" > /sys/devices/platform/motor0/motor_ctrl
  AFTER=$(cat /sys/devices/platform/motor0/motor_step 2>/dev/null)
  setprop persist.cus.motor.current.step "$AFTER" 2>/dev/null || true
  echo "AFTER=$AFTER"
else
  echo "HAS_MOTOR=no"
fi
`;
      const res = await this.execShellScript(serial, motorScript, 6000);
      if (res.stdout.includes('HAS_MOTOR=yes')) {
        const bm = res.stdout.match(/BEFORE=(-?\d+)/);
        const am = res.stdout.match(/AFTER=(-?\d+)/);
        const beforeStep = bm ? parseInt(bm[1], 10) : null;
        const afterStep = am ? parseInt(am[1], 10) : null;
        const verified = beforeStep !== null && afterStep !== null && beforeStep !== afterStep;
        return {
          success: res.success,
          verified,
          beforeStep,
          afterStep,
          method: 'motor0_sysfs'
        };
      }
    }

    const map = FOCUS_KEYCODES[profile] || FOCUS_KEYCODES.standard;
    const code = map[dir];
    const keyRes = await this.sendKey(serial, code);
    return {
      ...keyRes,
      verified: false,
      method: `keyevent_${code}`
    };
  }

  async openKeystoneSettings(serial) {
    const script = `
try_start() {
  OUT=$(am start "$@" 2>&1)
  if ! echo "$OUT" | grep -qiE "Error:|Exception|Permission Denial|does not exist|Unable to resolve"; then
    echo "OPENED=$2"
    exit 0
  fi
}
try_start -n com.softwinner.tcorrection/.projection.ProjectionSettingActivity
try_start -a action.htcsettings.prjsettings
try_start -n com.htc.htcsettings/com.htc.activity.KeystonecorrectionActivity
try_start -a android.settings.DISPLAY_SETTINGS
echo "OPENED=NONE"
exit 1
`;
    const res = await this.execShellScript(serial, script, 8000);
    const m = (res.stdout || '').match(/OPENED=([^\s]+)/);
    const opened = m && m[1] !== 'NONE' ? m[1] : null;
    return { success: Boolean(opened), opened, stdout: res.stdout };
  }

  // Injection-safe text sender
  async sendText(serial, text) {
    if (!text || typeof text !== 'string') return { success: false };
    if (text.length > 500) return { success: false, error: 'Текст слишком длинный (макс. 500 символов)' };

    const hasNonAscii = /[^\x00-\x7F]/.test(text);
    if (hasNonAscii) {
      const quoted = escapeShellSingleQuote(text.replace(/[\r\n]+/g, ' '));
      const script = `
OUT=$(cmd clipboard set text ${quoted} 2>&1)
RC=$?
if [ $RC -ne 0 ] || echo "$OUT" | grep -qiE "No shell command|Unknown command|Error"; then
  echo "NO_CLIPBOARD"
  exit 0
fi
input keyevent 279
echo "PASTE_OK"
`;
      const res = await this.execShellScript(serial, script, 6000);
      if (res.stdout.includes('NO_CLIPBOARD') || !res.stdout.includes('PASTE_OK')) {
        return {
          success: false,
          unsupportedNonAscii: true,
          error: 'Проектор не поддерживает вставку кириллицы через ADB (нет cmd clipboard). Используйте латиницу или пульт.'
        };
      }
      return { success: true };
    } else {
      const quoted = escapeInputTextAscii(text);
      return await this.execShellScript(serial, `input text ${quoted}`, 5000);
    }
  }

  captureScreen(serial) {
    return new Promise((resolve) => {
      if (!isValidSerial(serial)) {
        return resolve({ success: false, error: 'Invalid serial' });
      }
      const args = serial ? ['-s', serial, 'exec-out', 'screencap', '-p'] : ['exec-out', 'screencap', '-p'];
      let child = null;
      let isResolved = false;
      const chunks = [];

      const cleanup = () => {
        if (child) {
          this.activeChildProcesses.delete(child);
          try { child.kill('SIGKILL'); } catch (_) {}
          child = null;
        }
      };

      const timer = setTimeout(() => {
        if (!isResolved) {
          isResolved = true;
          cleanup();
          resolve({ success: false, error: 'Screen capture timeout' });
        }
      }, 5000);

      try {
        child = spawn(this.adbPath, args, { windowsHide: true });
        this.activeChildProcesses.add(child);

        child.stdout.on('data', chunk => chunks.push(chunk));

        child.on('close', code => {
          clearTimeout(timer);
          cleanup();
          if (isResolved) return;
          isResolved = true;

          if (code === 0 && chunks.length > 0) {
            const buffer = Buffer.concat(chunks);
            if (buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47) {
              resolve({
                success: true,
                base64: `data:image/png;base64,${buffer.toString('base64')}`
              });
            } else {
              resolve({ success: false, error: 'Invalid image data received' });
            }
          } else {
            resolve({ success: false, error: 'Capture process closed with error' });
          }
        });

        child.on('error', () => {
          clearTimeout(timer);
          cleanup();
          if (!isResolved) {
            isResolved = true;
            resolve({ success: false, error: 'Spawn error' });
          }
        });
      } catch (err) {
        clearTimeout(timer);
        cleanup();
        resolve({ success: false, error: err.message });
      }
    });
  }

  async installApk(serial, apkPath) {
    if (!fs.existsSync(apkPath)) {
      return { success: false, output: 'APK файл не найден' };
    }
    const args = serial ? ['-s', serial, 'install', '-r', apkPath] : ['install', '-r', apkPath];
    const res = await this.execAdb(args, 90000);
    return {
      success: res.success && res.stdout.includes('Success'),
      output: res.stdout || res.stderr
    };
  }

  async rebootDevice(serial) {
    await this.flushStorage(serial).catch(() => {});
    const args = serial ? ['-s', serial, 'reboot'] : ['reboot'];
    return await this.execAdb(args, 10000);
  }

  async getDisplayDensity(serial) {
    const res = await this.execShellScript(serial, 'wm density 2>/dev/null', 5000);
    return parseDisplayDensity(res.stdout);
  }

  async setDisplayDensity(serial, density) {
    if (density === 'reset' || density === 0 || density === null) {
      const res = await this.execShellScript(serial, 'wm density reset\nsync\nwm density', 8000);
      const parsed = parseDisplayDensity(res.stdout);
      return {
        success: res.success,
        verified: !parsed.isCustom,
        density: parsed.current,
        message: 'Плотность экрана сброшена на заводское значение'
      };
    }

    const d = parseInt(density, 10);
    if (isNaN(d) || d < 120 || d > 640) {
      return { success: false, verified: false, error: 'Недопустимое значение DPI (разрешено от 120 до 640)' };
    }

    const res = await this.execShellScript(serial, `wm density ${d}\nsync\nwm density`, 8000);
    const parsed = parseDisplayDensity(res.stdout);
    const verified = parsed.current === d;
    return {
      success: res.success && verified,
      verified,
      density: parsed.current,
      message: verified
        ? `Плотность экрана установлена на ${d} DPI и сохранена`
        : `Не удалось подтвердить установку ${d} DPI`
    };
  }

  async openBluetoothSettings(serial) {
    const script = `
try_start() {
  OUT=$(am start "$@" 2>&1)
  if ! echo "$OUT" | grep -qiE "Error:|Exception|Permission Denial|does not exist|Unable to resolve"; then
    echo "OPENED=$2"
    exit 0
  fi
}
try_start -n com.htc.htcsettings/com.htc.activity.BluetoothSettingActivity
try_start -a android.settings.BLUETOOTH_SETTINGS
try_start -n com.android.tv.settings/.accessories.AddAccessoryActivity
try_start -n com.htc.htcsettings/com.htc.activity.HomeActivity
echo "OPENED=NONE"
exit 1
`;
    const res = await this.execShellScript(serial, script, 8000);
    const m = (res.stdout || '').match(/OPENED=([^\s]+)/);
    const opened = m && m[1] !== 'NONE' ? m[1] : null;
    return { success: Boolean(opened), opened, stdout: res.stdout };
  }

  async openSoundSettings(serial) {
    const script = `
try_start() {
  OUT=$(am start "$@" 2>&1)
  if ! echo "$OUT" | grep -qiE "Error:|Exception|Permission Denial|does not exist|Unable to resolve"; then
    echo "OPENED=$2"
    exit 0
  fi
}
try_start -n com.droidlogic.tv.settings/.SoundActivity
try_start -n com.htc.htcsettings/com.htc.activity.AudioActivity
try_start -a android.settings.SOUND_SETTINGS
echo "OPENED=NONE"
exit 1
`;
    const res = await this.execShellScript(serial, script, 8000);
    const m = (res.stdout || '').match(/OPENED=([^\s]+)/);
    const opened = m && m[1] !== 'NONE' ? m[1] : null;
    return { success: Boolean(opened), opened, stdout: res.stdout };
  }

  async openDisplaySettings(serial) {
    const script = `
try_start() {
  OUT=$(am start "$@" 2>&1)
  if ! echo "$OUT" | grep -qiE "Error:|Exception|Permission Denial|does not exist|Unable to resolve"; then
    echo "OPENED=$2"
    exit 0
  fi
}
try_start -n com.droidlogic.tv.settings/.pqsettings.PictureModeActivity
try_start -a action.htcsettings.prjsettings
try_start -a android.settings.DISPLAY_SETTINGS
try_start -n com.android.tv.settings/.MainSettings
echo "OPENED=NONE"
exit 1
`;
    const res = await this.execShellScript(serial, script, 8000);
    const m = (res.stdout || '').match(/OPENED=([^\s]+)/);
    const opened = m && m[1] !== 'NONE' ? m[1] : null;
    return { success: Boolean(opened), opened, stdout: res.stdout };
  }

  async exportApk(serial, packageName, destDir) {
    if (!isValidPackageName(packageName)) {
      return { success: false, error: `Некорректное имя пакета: ${packageName}` };
    }
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const pathRes = await this.execShellScript(serial, `pm path ${escapeShellSingleQuote(packageName)}`, 8000);
    if (!pathRes.success || !pathRes.stdout) {
      return { success: false, error: `Не удалось получить путь к APK: ${packageName}` };
    }

    const lines = pathRes.stdout.split('\n').map(l => l.replace(/^package:/, '').trim()).filter(Boolean);
    const remotePath = lines.find(l => l.endsWith('/base.apk'))
      || lines.find(l => l.endsWith('.apk'))
      || lines[0];

    if (!remotePath) {
      return { success: false, error: `APK файл для ${packageName} не найден на проекторе` };
    }

    const cleanPkg = packageName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const localTarget = path.join(destDir, `${cleanPkg}.apk`);

    const pullArgs = serial ? ['-s', serial, 'pull', remotePath, localTarget] : ['pull', remotePath, localTarget];
    const pullRes = await this.execAdb(pullArgs, 60000);

    const exists = fs.existsSync(localTarget) && fs.statSync(localTarget).size > 0;
    return {
      success: exists,
      filePath: localTarget,
      size: exists ? fs.statSync(localTarget).size : 0,
      error: exists ? null : (pullRes.stderr || 'Ошибка выгрузки APK')
    };
  }

  async batchExportApks(serial, packageNames, destDir, onProgress = null) {
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const results = [];
    const total = packageNames.length;

    for (let i = 0; i < total; i++) {
      const pkg = packageNames[i];
      if (onProgress) {
        const percent = Math.round((i / total) * 100);
        onProgress({ current: i + 1, total, percent, packageName: pkg });
      }

      const res = await this.exportApk(serial, pkg, destDir);
      results.push({ packageName: pkg, ...res });
    }

    if (onProgress) {
      onProgress({ current: total, total, percent: 100, packageName: 'Done' });
    }

    return {
      success: true,
      exportedCount: results.filter(r => r.success).length,
      destDir,
      results
    };
  }
}

module.exports = AdbManager;
module.exports.AdbManager = AdbManager;
module.exports.splitSections = splitSections;
module.exports.parseProps = parseProps;
module.exports.parseMemInfo = parseMemInfo;
module.exports.parseStorageStats = parseStorageStats;
module.exports.parseDisplayDensity = parseDisplayDensity;
module.exports.parseThermals = parseThermals;
module.exports.parseWebViewVersion = parseWebViewVersion;
module.exports.parseNtpStatus = parseNtpStatus;
module.exports.parsePictureSettings = parsePictureSettings;
module.exports.parseDynamicProtected = parseDynamicProtected;
module.exports.buildMagiskPersistScript = buildMagiskPersistScript;
module.exports.FOCUS_KEYCODES = FOCUS_KEYCODES;
