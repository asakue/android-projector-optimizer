// Security & Reliability Validator for Android Projector Optimizer

const IP_REGEX = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
const PACKAGE_REGEX = /^[a-zA-Z0-9._-]+$/;
const SERIAL_REGEX = /^[a-zA-Z0-9._:-]+$/;

const ALLOWED_DOWNLOAD_DOMAINS = [
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'github-releases.githubusercontent.com',
  'gitlab.com',
  'aptoide.org',
  'aptoide.com',
  'f-droid.org'
];

// Critical System Packages that must NEVER be disabled or uninstalled (Brick-Proof Whitelist)
const PROTECTED_SYSTEM_PACKAGES = new Set([
  'android',
  'com.android.systemui',
  'com.android.settings',
  'com.android.settings.intelligence',
  'com.android.providers.settings',
  'com.android.packageinstaller',
  'com.google.android.packageinstaller',
  'com.android.inputmethod.latin',
  'com.android.bluetooth',
  'com.android.server.telecom',
  'com.android.keychain',
  'com.android.shell',
  'com.android.systemui.res',
  // Projector Optical & Display Hardware Stack
  'com.softwinner.tcorrection', // Keystone / Trapezoid hardware correction
  'com.droidlogic.tcorrection',
  'com.droidlogic.tvinput',     // HDMI / AV video input framework
  'com.droidlogic',             // Amlogic core system service
  'com.droidlogic.tv.settings', // Amlogic PQ / display / sound settings
  'com.android.tv.settings',    // Android TV settings
  'com.htc.htcsettings',        // Vendor projection & BT settings
  'com.droidlogic.inputmethod.remote', // Remote IME
  'com.google.android.leanback.ime',   // Leanback TV keyboard
  'com.master.accessibility',   // Virtual remote control cursor (NetflixMouse)
  'com.master.t972',            // Primary projector launcher
  'com.bozee.usbdisplay',       // Screen mirroring daemon
  'com.droidlogic.miracast'     // Wireless display receiver
]);

const PROTECTED_PATTERNS = [
  /keystone/i,
  /correction/i,
  /trapezoid/i,
  /projector/i,
  /optics/i,
  /focus/i,
  /motor/i,
  /tvinput/i,
  /miracast/i,
  /inputmethod/i,
  /keyboard/i
];

function isValidIp(ip) {
  if (typeof ip !== 'string') return false;
  const trimmed = ip.trim();
  return IP_REGEX.test(trimmed);
}

function isValidPort(port) {
  const num = parseInt(port, 10);
  return !isNaN(num) && num >= 1 && num <= 65535;
}

function isValidPackageName(pkg) {
  if (typeof pkg !== 'string') return false;
  const clean = pkg.trim();
  if (clean.length < 2 || clean.length > 200) return false;
  if (clean.includes('..')) return false;
  if (!PACKAGE_REGEX.test(clean)) return false;
  return clean === 'android' || clean.includes('.');
}

function isValidSerial(serial) {
  if (serial === null || serial === undefined || serial === '') return true;
  if (typeof serial !== 'string') return false;
  return SERIAL_REGEX.test(serial.trim()) && serial.trim().length <= 128;
}

function escapeShellSingleQuote(str) {
  return `'${String(str).replace(/'/g, "'\\''")}'`;
}

function escapeInputTextAscii(str) {
  const normalized = String(str).replace(/[\r\n]+/g, ' ').replace(/ /g, '%s');
  return escapeShellSingleQuote(normalized);
}

function isPackageProtected(packageId, dynamicProtected = null) {
  if (!packageId || typeof packageId !== 'string') return true;
  const cleanId = packageId.trim().toLowerCase();

  // Dynamic runtime protection (active HOME launcher & Recents component)
  if (dynamicProtected) {
    if (dynamicProtected instanceof Set) {
      if (dynamicProtected.has(cleanId)) return true;
    } else if (Array.isArray(dynamicProtected)) {
      if (dynamicProtected.some(p => typeof p === 'string' && p.trim().toLowerCase() === cleanId)) {
        return true;
      }
    }
  }

  // Check exact whitelist
  if (PROTECTED_SYSTEM_PACKAGES.has(cleanId)) {
    return true;
  }

  // Check sensitive hardware/optical driver patterns
  for (const pattern of PROTECTED_PATTERNS) {
    if (pattern.test(cleanId)) {
      // Don't accidentally protect standard bloat markets
      if (cleanId.includes('market') || cleanId.includes('adware')) continue;
      return true;
    }
  }

  return false;
}

function isSafeDownloadUrl(targetUrl) {
  try {
    const parsed = new URL(targetUrl);
    if (parsed.protocol !== 'https:') return false;
    const hostname = parsed.hostname.toLowerCase();
    return ALLOWED_DOWNLOAD_DOMAINS.some(domain => hostname === domain || hostname.endsWith(`.${domain}`));
  } catch (_) {
    return false;
  }
}

module.exports = {
  isValidIp,
  isValidPort,
  isValidPackageName,
  isValidSerial,
  escapeShellSingleQuote,
  escapeInputTextAscii,
  isPackageProtected,
  isSafeDownloadUrl
};
