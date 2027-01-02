const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const PLATFORM_TOOLS_URL = 'https://dl.google.com/android/repository/platform-tools-latest-windows.zip';
const OUT_DIR = path.resolve(__dirname, '../platform-tools');
const ADB_OUT = path.join(OUT_DIR, 'adb.exe');
const REQUIRED_FILES = [
  'adb.exe',
  'AdbWinApi.dll',
  'AdbWinUsbApi.dll',
  'libwinpthread-1.dll',
  'NOTICE.txt'
];

function download(url, dest, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects <= 0) return reject(new Error('Too many redirects'));

    const req = https.get(url, { headers: { 'User-Agent': 'AndroidProjectorOptimizer-Build' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const nextUrl = new URL(res.headers.location, url).toString();
        res.resume();
        download(nextUrl, dest, maxRedirects - 1).then(resolve, reject);
        return;
      }

      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode} while downloading ${url}`));
        return;
      }

      const file = fs.createWriteStream(dest);
      let settled = false;
      let finished = false;
      const fail = (err) => {
        if (settled) return;
        settled = true;
        file.destroy();
        try { fs.unlinkSync(dest); } catch (_) {}
        reject(err);
      };

      res.on('error', fail);
      file.on('error', fail);
      file.on('finish', () => {
        finished = true;
      });
      file.on('close', () => {
        if (settled) return;
        settled = true;
        if (finished) resolve(dest);
        else reject(new Error('File stream closed before download finished'));
      });
      res.pipe(file);
    });

    req.on('error', reject);
    req.setTimeout(60000, () => {
      req.destroy(new Error('Download timed out'));
    });
  });
}

async function extractZip(zipPath, targetDir) {
  if (process.platform === 'win32') {
    const escapedZip = zipPath.replace(/'/g, "''");
    const escapedDir = targetDir.replace(/'/g, "''");
    execFileSync(
      'powershell',
      ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${escapedZip}' -DestinationPath '${escapedDir}' -Force`],
      { stdio: 'inherit' }
    );
    return;
  }

  try {
    execFileSync('unzip', ['-qo', zipPath, ...REQUIRED_FILES.map((f) => `platform-tools/${f}`), '-d', targetDir], {
      stdio: 'inherit'
    });
    return;
  } catch (_) {}

  try {
    execFileSync('python3', ['-m', 'zipfile', '-e', zipPath, targetDir], { stdio: 'inherit' });
    return;
  } catch (_) {}

  const extract = require('extract-zip');
  await extract(zipPath, { dir: targetDir });
}

async function main() {
  if (fs.existsSync(ADB_OUT) && fs.statSync(ADB_OUT).size > 100000) {
    console.log(`Windows adb already present at ${ADB_OUT}`);
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'apo-win-adb-'));
  const zipPath = path.join(tmpDir, 'platform-tools-windows.zip');
  const extractDir = path.join(tmpDir, 'extracted');

  try {
    console.log(`Downloading Windows Android Platform-Tools from ${PLATFORM_TOOLS_URL}...`);
    await download(PLATFORM_TOOLS_URL, zipPath);
    fs.mkdirSync(extractDir, { recursive: true });
    await extractZip(zipPath, extractDir);

    const extractedDir = path.join(extractDir, 'platform-tools');
    if (!fs.existsSync(path.join(extractedDir, 'adb.exe'))) {
      throw new Error('adb.exe binary not found inside platform-tools-latest-windows.zip');
    }

    fs.mkdirSync(OUT_DIR, { recursive: true });
    for (const fileName of REQUIRED_FILES) {
      const src = path.join(extractedDir, fileName);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(OUT_DIR, fileName));
      } else if (fileName !== 'NOTICE.txt') {
        throw new Error(`Required file ${fileName} missing from platform-tools-latest-windows.zip`);
      }
    }
    console.log(`Prepared Windows adb (${fs.statSync(ADB_OUT).size} bytes) at ${ADB_OUT}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('Failed to prepare Windows platform-tools:', err);
  process.exit(1);
});
