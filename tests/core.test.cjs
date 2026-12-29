const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const security = require('../src/core/security.cjs');
const StateStore = require('../src/core/state-store.cjs');
const AdbManager = require('../src/core/adb.cjs');
const {
  splitSections,
  parseProps,
  parseMemInfo,
  parseStorageStats,
  parseDisplayDensity,
  parseThermals,
  parseWebViewVersion,
  parseNtpStatus,
  parsePictureSettings,
  parseDynamicProtected,
  buildMagiskPersistScript
} = AdbManager;
const { getActiveSubnets, probePort } = require('../src/core/discovery.cjs');

test('security validators: IP, port, package name, serial', () => {
  assert.equal(security.isValidIp('192.168.0.100'), true);
  assert.equal(security.isValidIp('999.1.1.1'), false);
  assert.equal(security.isValidIp('192.168.0.1; id'), false);

  assert.equal(security.isValidPort(5555), true);
  assert.equal(security.isValidPort(0), false);
  assert.equal(security.isValidPort(70000), false);

  assert.equal(security.isValidPackageName('ru.kinopoisk.tv'), true);
  assert.equal(security.isValidPackageName('android'), true);
  assert.equal(security.isValidPackageName('com.foo;rm -rf /'), false);
  assert.equal(security.isValidPackageName('com..evil'), false);

  assert.equal(security.isValidSerial('4c00103147038752494'), true);
  assert.equal(security.isValidSerial('192.168.0.100:5555'), true);
  assert.equal(security.isValidSerial('bad;id'), false);
});

test('security: shell escaping neutralizes injection characters', () => {
  const payload = "hello; rm -rf / $(whoami) `id` 'test'";
  const escaped = security.escapeShellSingleQuote(payload);
  assert.equal(escaped, "'hello; rm -rf / $(whoami) `id` '\\''test'\\'''");

  const ascii = security.escapeInputTextAscii('a b;id $(x)');
  assert.equal(ascii, "'a%sb;id%s$(x)'");
});

test('security: HTTPS-only download URL validation', () => {
  assert.equal(security.isSafeDownloadUrl('https://github.com/org/repo/releases/download/v1/app.apk'), true);
  assert.equal(security.isSafeDownloadUrl('https://release-assets.githubusercontent.com/github-production-release-asset/123/app.apk'), true);
  assert.equal(security.isSafeDownloadUrl('https://objects.githubusercontent.com/test/app.apk'), true);
  assert.equal(security.isSafeDownloadUrl('http://github.com/org/repo/releases/download/v1/app.apk'), false);
  assert.equal(security.isSafeDownloadUrl('https://evil.example.com/a.apk'), false);
});

test('security: com.jm.jmlauncher conflict resolved + Amlogic & dynamic HOME/Recents protection', () => {
  assert.equal(security.isPackageProtected('com.jm.jmlauncher'), false);
  assert.equal(security.isPackageProtected('com.jm.jmlauncher', new Set(['com.jm.jmlauncher'])), true);
  assert.equal(security.isPackageProtected('com.android.launcher3', ['com.android.launcher3']), true);
  assert.equal(security.isPackageProtected('com.android.systemui'), true);
  assert.equal(security.isPackageProtected('com.htc.htcsettings'), true);
  assert.equal(security.isPackageProtected('com.droidlogic.tv.settings'), true);
  assert.equal(security.isPackageProtected('com.droidlogic'), true);
  assert.equal(security.isPackageProtected('com.android.tv.settings'), true);
});

test('bundled aml-pq-cli.dex helper exists and is non-empty', () => {
  const dexPath = path.resolve(__dirname, '../src/assets/aml-pq-cli.dex');
  assert.equal(fs.existsSync(dexPath), true);
  assert.equal(fs.statSync(dexPath).size > 1000, true);
});

test('StateStore: records, updates, and clears tracked device state', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'apo-state-'));
  try {
    const store = new StateStore(dir);
    store.recordDisabledPackage('DEV1', 'com.google.android.katniss');
    store.recordDisabledPackage('DEV1', 'com.yxt.memoryclean');
    store.removeDisabledPackage('DEV1', 'com.yxt.memoryclean');
    store.recordBgRestriction('DEV1', 'ru.kinopoisk.tv', true);
    store.saveTweaks('DEV1', { brightnessPercent: 80, sharpness: 75, animationScale: 0.5 });

    const reloaded = new StateStore(dir);
    const st = reloaded.getDeviceState('DEV1');
    assert.deepEqual(st.disabledByApp, ['com.google.android.katniss']);
    assert.deepEqual(st.restrictedBgByApp, ['ru.kinopoisk.tv']);
    assert.equal(st.savedTweaks.brightnessPercent, 80);
    assert.equal(st.savedTweaks.sharpness, 75);

    reloaded.clearDeviceState('DEV1');
    assert.deepEqual(reloaded.getDeviceState('DEV1').disabledByApp, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('adb parsers: snapshot sections, props, meminfo, storage, thermal, webview, ntp, picture, dynamic', () => {
  const secs = splitSections('===PROPS===\n[ro.product.model]: [Yumix X96Q]\n===MEM===\nMemTotal: 2024368 kB');
  assert.equal(parseProps(secs.PROPS)['ro.product.model'], 'Yumix X96Q');

  const mem = parseMemInfo('MemTotal: 2024368 kB\nMemFree: 100000 kB\nMemAvailable: 905236 kB\nCached: 500000 kB');
  assert.equal(mem.totalMB, 1977);
  assert.equal(mem.availableMB, 884);

  const st = parseStorageStats('Filesystem Size Used Available Use% Mounted on\n/dev/block/UDISK 11.8G 2.6G 9.2G 22% /data');
  assert.equal(st.total, '11.8G');
  assert.equal(st.available, '9.2G');

  const dens = parseDisplayDensity('Physical density: 213\nOverride density: 240');
  assert.equal(dens.physical, 213);
  assert.equal(dens.current, 240);
  assert.equal(dens.isCustom, true);

  const th = parseThermals('cpu_thermal_zone=60002\ngpu_thermal_zone=59597');
  assert.equal(th.cpuC, 60);
  assert.equal(th.gpuC, 59.6);

  const wv = parseWebViewVersion('versionName=80.0.3987.149');
  assert.equal(wv.isOutdated, true);
  assert.equal(parseWebViewVersion('versionName=125.0.6422.147').isOutdated, false);

  const ntp = parseNtpStatus('auto_time=1\nntp_server=ntp.msk-ix.ru\ntimezone=Europe/Moscow\nNTP cache age: 9223372036854775807');
  assert.equal(ntp.ntpServer, 'ntp.msk-ix.ru');
  assert.equal(ntp.isSynced, false);

  const ntp13 = parseNtpStatus(
    "auto_time=1\nntp_server=null\ntimezone=Europe/Moscow\ngetNtpConnectionInfo()=NtpConnectionInfo{mServer='time.android.com', mPort='123'}\nmTimeResult=TimeResult{mTimeMillis=1798294474175}\nmTimeResult.getAgeMillis()=PT2H8M55.933S"
  );
  assert.equal(ntp13.ntpServer, 'time.android.com');
  assert.equal(ntp13.isSynced, true);
  assert.equal(ntp13.ntpCacheAge, 'PT2H8M55.933S');

  // Generic Android without real sharpness sysfs/PQ must NOT fake sharpness
  const picGeneric = parsePictureSettings('screen_brightness=179\nscreen_brightness_mode=0\npicture_sharpness=75');
  assert.equal(picGeneric.backend, 'android_brightness_only');
  assert.equal(picGeneric.brightnessPercent, 70);
  assert.equal(picGeneric.sharpness, null);
  assert.equal(picGeneric.sharpnessSupported, false);

  // Real Allwinner disp sysfs backend
  const picAw = parsePictureSettings('screen_brightness=179\nenhance_detail_sysfs=65\nenhance_bright_sysfs=80\npersist_enhance_mode=2');
  assert.equal(picAw.backend, 'allwinner_disp');
  assert.equal(picAw.brightnessPercent, 80);
  assert.equal(picAw.sharpness, 65);
  assert.equal(picAw.sharpnessSupported, true);

  // Real Amlogic SystemControlManager PQ backend
  const picAml = parsePictureSettings('pq_backend=amlogic_systemcontrol\naml_brightness=55\naml_backlight=100\naml_sharpness=60\naml_contrast=52\naml_saturation=68\naml_pq_mode=0');
  assert.equal(picAml.backend, 'amlogic_systemcontrol');
  assert.equal(picAml.brightnessPercent, 55);
  assert.equal(picAml.backlight, 100);
  assert.equal(picAml.sharpness, 60);
  assert.equal(picAml.contrast, 52);
  assert.equal(picAml.saturation, 68);
  assert.equal(picAml.sharpnessSupported, true);

  const dyn = parseDynamicProtected(
    'packageName=com.google.android.tvlauncher',
    'mRecentsComponent=ComponentInfo{com.android.launcher3/com.android.quickstep.RecentsActivity}'
  );
  assert.equal(dyn.packages.has('com.google.android.tvlauncher'), true);
  assert.equal(dyn.packages.has('com.android.launcher3'), true);
});

test('persistence engine: buildMagiskPersistScript + sync/readback verification', async () => {
  const script = buildMagiskPersistScript({
    ioScheduler: 'noop',
    awlogDisabled: true,
    animationScale: 0.5,
    brightnessPercent: 80,
    sharpness: 75,
    enhanceMode: 2,
    ntpServer: 'ntp.msk-ix.ru'
  });
  assert.match(script, /echo noop > "\$b\/queue\/scheduler"/);
  assert.match(script, /settings put system screen_brightness 204/);
  assert.match(script, /settings put system picture_sharpness 75/);
  assert.match(script, /setprop persist\.display\.enhance_mode 2/);
  assert.match(script, /settings put global animator_duration_scale 0\.5/);
  assert.match(script, /ntp\.msk-ix\.ru/);
  assert.match(script, /http:\/\/ya\.ru/);
  assert.match(script, /\nsync\n/);

  const adb = new AdbManager();
  adb.ensureAmlPqHelper = async () => false;
  const captured = [];
  adb.execShellScript = async (_serial, sc) => {
    captured.push(sc);
    if (sc.includes('screen_brightness=')) {
      return {
        success: true,
        stdout: 'screen_brightness=204\nscreen_brightness_mode=0\nenhance_detail_sysfs=75\nenhance_bright_sysfs=80\npersist_enhance_mode=2'
      };
    }
    if (sc.includes('window_animation_scale')) {
      return { success: true, stdout: 'w=0.5\nt=0.5\na=0.5' };
    }
    if (sc.includes('ntp_server')) {
      return { success: true, stdout: 'auto_time=1\nntp_server=ntp.msk-ix.ru\ntimezone=Europe/Moscow' };
    }
    return { success: true, stdout: 'STATE_ENABLED' };
  };

  const picRes = await adb.setPictureSettings('SER1', { brightness: 80, sharpness: 75, enhanceMode: 2 });
  assert.equal(picRes.success, true);
  assert.equal(picRes.verified, true);
  assert.equal(picRes.persistMethod, 'allwinner_disp');
  assert.equal(captured[0].includes('\nsync\n'), true);

  const animRes = await adb.setAnimationScale('SER1', 0.5);
  assert.equal(animRes.verified, true);
  assert.equal(captured[1].includes('\nsync\n'), true);

  const ntpRes = await adb.configureNtp('SER1', { ntpServer: 'ntp.msk-ix.ru' });
  assert.equal(ntpRes.verified, true);
  assert.equal(captured[2].includes('\nsync\n'), true);

  // Confirm sendText uses safe single-quoted escaping
  await adb.sendText('SER1', 'hello; rm -rf /');
  assert.equal(captured[3], "input text 'hello;%srm%s-rf%s/'");
});

test('discovery helpers return array and close refused port promptly', async () => {
  const subnets = getActiveSubnets();
  assert.equal(Array.isArray(subnets), true);
  const open = await probePort('127.0.0.1', 59999, 150);
  assert.equal(open, false);
});

test('regression fixes: zero animation scale, awlog verification, bg restriction, and resourcesPath priority', async () => {
  const adb = new AdbManager();
  adb.ensureAmlPqHelper = async () => false;

  // 1. Animation scale 0 must not be coerced to 1.0
  adb.execShellScript = async () => ({
    success: true,
    stdout: '===PROPS===\n[ro.product.model]: [TestBox]\n===ANIM===\nwindow=0\ntransition=0.0\nanimator=0\n'
  });
  const snap = await adb.getFullSnapshot('SER1');
  assert.equal(snap.animations.window, 0);
  assert.equal(snap.animations.transition, 0);
  assert.equal(snap.animations.animator, 0);

  // 2. disableAllwinnerLogging must not false-positive when logpersistd=true
  adb.execShellScript = async () => ({ success: true, stdout: 'logpersistd=true' });
  const awFail = await adb.disableAllwinnerLogging('SER1');
  assert.equal(awFail.verified, false);

  adb.execShellScript = async () => ({ success: true, stdout: 'logpersistd=false' });
  const awOk = await adb.disableAllwinnerLogging('SER1');
  assert.equal(awOk.verified, true);

  // 3. setBackgroundRestriction must fail verification when shell fails
  adb.execShellScript = async () => ({ success: false, stdout: '' });
  const bgFail = await adb.setBackgroundRestriction('SER1', 'com.example.app', false);
  assert.equal(bgFail.verified, false);

  // 4. resolveAmlPqDexPath prefers process.resourcesPath over dev/asar path
  const tmpRes = fs.mkdtempSync(path.join(os.tmpdir(), 'apo-res-'));
  try {
    const assetsDir = path.join(tmpRes, 'assets');
    fs.mkdirSync(assetsDir, { recursive: true });
    const fakeDex = path.join(assetsDir, 'aml-pq-cli.dex');
    fs.writeFileSync(fakeDex, 'dex-test');
    const resolved = AdbManager.resolveAmlPqDexPath(tmpRes);
    assert.equal(resolved, fakeDex);
  } finally {
    fs.rmSync(tmpRes, { recursive: true, force: true });
  }
});
