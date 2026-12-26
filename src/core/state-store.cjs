const fs = require('fs');
const path = require('path');

class StateStore {
  constructor(storageDir) {
    this.storageDir = storageDir;
    this.filePath = path.join(storageDir, 'device-state.json');
    this.data = this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_) {}
    return {};
  }

  _save() {
    try {
      if (!fs.existsSync(this.storageDir)) {
        fs.mkdirSync(this.storageDir, { recursive: true });
      }
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (_) {}
  }

  _key(serial) {
    return (serial && String(serial).trim()) ? String(serial).trim() : 'default';
  }

  _ensure(serial) {
    const key = this._key(serial);
    if (!this.data[key] || typeof this.data[key] !== 'object') {
      this.data[key] = {
        disabledByApp: [],
        restrictedBgByApp: [],
        savedTweaks: {},
        updatedAt: null
      };
    }
    if (!Array.isArray(this.data[key].disabledByApp)) this.data[key].disabledByApp = [];
    if (!Array.isArray(this.data[key].restrictedBgByApp)) this.data[key].restrictedBgByApp = [];
    if (!this.data[key].savedTweaks || typeof this.data[key].savedTweaks !== 'object') {
      this.data[key].savedTweaks = {};
    }
    return this.data[key];
  }

  getDeviceState(serial) {
    const entry = this._ensure(serial);
    return {
      disabledByApp: [...entry.disabledByApp],
      restrictedBgByApp: [...entry.restrictedBgByApp],
      savedTweaks: { ...entry.savedTweaks },
      updatedAt: entry.updatedAt
    };
  }

  recordDisabledPackage(serial, pkg) {
    if (!pkg) return;
    const entry = this._ensure(serial);
    if (!entry.disabledByApp.includes(pkg)) {
      entry.disabledByApp.push(pkg);
      entry.updatedAt = new Date().toISOString();
      this._save();
    }
  }

  removeDisabledPackage(serial, pkg) {
    if (!pkg) return;
    const entry = this._ensure(serial);
    const next = entry.disabledByApp.filter(p => p !== pkg);
    if (next.length !== entry.disabledByApp.length) {
      entry.disabledByApp = next;
      entry.updatedAt = new Date().toISOString();
      this._save();
    }
  }

  recordBgRestriction(serial, pkg, restricted = true) {
    if (!pkg) return;
    const entry = this._ensure(serial);
    const exists = entry.restrictedBgByApp.includes(pkg);
    if (restricted && !exists) {
      entry.restrictedBgByApp.push(pkg);
      entry.updatedAt = new Date().toISOString();
      this._save();
    } else if (!restricted && exists) {
      entry.restrictedBgByApp = entry.restrictedBgByApp.filter(p => p !== pkg);
      entry.updatedAt = new Date().toISOString();
      this._save();
    }
  }

  saveTweaks(serial, partialTweaks = {}) {
    if (!partialTweaks || typeof partialTweaks !== 'object') return;
    const entry = this._ensure(serial);
    entry.savedTweaks = { ...entry.savedTweaks, ...partialTweaks };
    entry.updatedAt = new Date().toISOString();
    this._save();
    return { ...entry.savedTweaks };
  }

  clearDeviceState(serial) {
    const key = this._key(serial);
    if (this.data[key]) {
      delete this.data[key];
      this._save();
    }
  }
}

module.exports = StateStore;
