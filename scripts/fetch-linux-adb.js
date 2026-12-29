const https = require('https');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const PLATFORM_TOOLS_URL = 'https://dl.google.com/android/repository/platform-tools-latest-linux.zip';
const OUT_DIR = path.resolve(__dirname, '../platform-tools-linux');
const ADB_OUT = path.join(OUT_DIR, 'adb');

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
  try {
    execFileSync('unzip', ['-qo', zipPath, 'platform-tools/adb', 'platform-tools/NOTICE.txt', '-d', targetDir], {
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
    fs.chmodSync(ADB_OUT, 0o755);
    console.log(`Linux adb already present at ${ADB_OUT}`);
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'apo-linux-adb-'));
  const zipPath = path.join(tmpDir, 'platform-tools-linux.zip');
  const extractDir = path.join(tmpDir, 'extracted');

  try {
    console.log(`Downloading Linux Android Platform-Tools from ${PLATFORM_TOOLS_URL}...`);
    await download(PLATFORM_TOOLS_URL, zipPath);
    fs.mkdirSync(extractDir, { recursive: true });
    await extractZip(zipPath, extractDir);

    const extractedAdb = path.join(extractDir, 'platform-tools', 'adb');
    const extractedNotice = path.join(extractDir, 'platform-tools', 'NOTICE.txt');
    if (!fs.existsSync(extractedAdb)) {
      throw new Error('adb binary not found inside platform-tools-latest-linux.zip');
    }

    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.copyFileSync(extractedAdb, ADB_OUT);
    fs.chmodSync(ADB_OUT, 0o755);
    if (fs.existsSync(extractedNotice)) {
      fs.copyFileSync(extractedNotice, path.join(OUT_DIR, 'NOTICE.txt'));
    }
    console.log(`Prepared Linux adb (${fs.statSync(ADB_OUT).size} bytes) at ${ADB_OUT}`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('Failed to prepare Linux platform-tools:', err);
  process.exit(1);
});
