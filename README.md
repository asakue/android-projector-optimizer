# 📽️ Android Projector Optimizer

<p align="center">
  <a href="https://github.com/asakue/android-projector-optimizer/releases/latest"><img src="https://img.shields.io/github/v/release/asakue/android-projector-optimizer?style=for-the-badge&color=00e5ff" alt="Latest Release" /></a>
  <img src="https://img.shields.io/badge/Platform-Windows%20x64-10b981?style=for-the-badge" alt="Windows x64" />
  <img src="https://img.shields.io/badge/License-MIT-ffb020?style=for-the-badge" alt="License MIT" />
  <img src="https://img.shields.io/badge/Language-English%20%7C%20Русский-00e5ff?style=for-the-badge" alt="Bilingual" />
</p>

---

<p align="center">
  <b><a href="#english">English Documentation</a></b> | <b><a href="#русский">Русская документация</a></b>
</p>

---

<a name="english"></a>
## 🇬🇧 English

**Android Projector Optimizer** is an open-source desktop application designed to optimize, debloat, accelerate, and tune any budget Android projector or TV box (*Magcubic HY300, HY320, Wanbo T2/T4/T6/X5, Yumix X96Q, Salange, Transpeed, XGIMI, and generic Allwinner/Amlogic/Rockchip devices*).

### ⬇️ Download
* **[Download AndroidProjectorOptimizer.exe (Portable)](https://github.com/asakue/android-projector-optimizer/releases/latest)** — Standalone portable binary, ready to run without installation.

### ✨ What's New in v1.2.2
1. **🛡️ Security & Stability Hardening**:
   - Shell-injection-safe `sendText()` (proper POSIX single-quote escaping for ASCII & Cyrillic).
   - Strict package/serial validation and HTTPS-only downloads with redirect safety.
   - Safe `Restore` restores **only packages disabled by this tool** (preserves factory-disabled packages).
   - Dynamic protection of active **HOME launcher** and **Recents component** (`com.jm.jmlauncher` conflict resolved).
   - Full HTML escaping (`escapeHtml`), non-blocking toast notifications, and custom confirm dialog.
2. **🎯 Picture Tuning & Optics Focus Controls**:
   - **Brightness (`0–100%`)**, **Sharpness (`0–100`)**, **Contrast (`0–100`)**, **Color Saturation (`0–100`)**, and **Display Enhance Mode (`0–3`)** sliders with real hardware read-back verification (Amlogic PQ SSM / Allwinner Disp).
   - Remote **Auto-Focus**, **Focus − / +**, **Keystone & Focus Menu**, selectable focus keycode profiles (`Auto/Standard`, `Allwinner`, `Amlogic`, `PageUp/Dn`), and keyboard shortcuts (`F`, `[`/`-`, `]`/`+`).
3. **💾 Reboot Persistence Engine**:
   - Every change flushes storage (`sync`) and reads back actual device values to verify.
   - On rooted devices with Magisk (`/data/adb/service.d`) or `init.d`, automatically maintains a boot persistence script re-applying brightness, sharpness, animations, `noop` eMMC scheduler, disabled `awlogd/kmsgd`, and reliable NTP/HTTP time sync.
4. **⚡ Real-World Android Optimizations & Diagnostics**:
   - Batched single-shell ADB snapshots (2–3x faster).
   - **Background limiter (`appops`)** per-app and in batch to reclaim 150–350 MB RAM without uninstalling apps.
   - **Allwinner `awlogd/kmsgd` disable** & `/data/media/awlog` purge.
   - **ART `speed-profile` compilation** for the active HOME launcher and installed user apps.
   - Live Dashboard diagnostics: **CPU/GPU Temperature**, **Android System WebView version** (outdated warning), **Time & NTP status** with 1-click fix (`ntp.msk-ix.ru` + HTTP fallback), and **eMMC scheduler / `awlogd`** status.
   - Multi-device selector when both USB and Wi-Fi devices are connected.

---

<a name="русский"></a>
## 🇷🇺 Русский

**Android Projector Optimizer** — десктопное приложение для оптимизации, безопасной очистки, ускорения и настройки картинки на Android-проекторах и ТВ-приставках (*Magcubic HY300, HY320, Wanbo T2/T4/T6/X5, Yumix X96Q, Salange, Transpeed, XGIMI и устройства на Allwinner / Amlogic / Rockchip*).

### ⬇️ Скачивание
* **[Скачать AndroidProjectorOptimizer.exe (Портативная версия)](https://github.com/asakue/android-projector-optimizer/releases/latest)** — Автономный `.exe` файл, готовый к запуску без установки.

### 🌟 Что нового в v1.2.2
1. **🛡️ Безопасность и исправление багов**:
   - Защита от инъекции команд в `sendText()` (экранирование POSIX-кавычками для латиницы и кириллицы).
   - Строгая валидация имён пакетов/серийников и загрузка APK только по HTTPS с проверкой редиректов.
   - Безопасное **восстановление** возвращает только пакеты, отключённые самой программой.
   - Динамическая защита активного **HOME-лаунчера** и компонента **Recents** (конфликт с `com.jm.jmlauncher` устранён).
   - Экранирование `escapeHtml`, встроенные toast-уведомления и модалка подтверждения вместо `alert`/`confirm`.
2. **🎯 Настройка картинки и управление фокусом**:
   - Слайдеры **Яркости (`0–100%`)**, **Четкости (`0–100`)** и выбора **режима улучшения изображения (`0–3`)** с проверкой записи.
   - На вкладке пульта: **Автофокус**, **Фокус − / +**, кнопка **Меню трапеции и фокуса**, профили кодов (`Auto/Standard`, `Allwinner`, `Amlogic`, `PageUp/Dn`) и горячие клавиши (`F`, `[`/`-`, `]`/`+`).
3. **💾 Сохранение изменений после перезагрузки**:
   - После каждой записи выполняется `sync` (сброс буферов на eMMC) и обратная проверка реальных значений на устройстве.
   - На рутированных устройствах с Magisk (`/data/adb/service.d`) или `init.d` автоматически обновляется автозагрузочный скрипт, применяющий яркость, четкость, анимации, планировщик `noop`, отключение `awlogd/kmsgd` и синхронизацию времени после каждой перезагрузки.
4. **⚡ Практические оптимизации и диагностика**:
   - Батчинг ADB-команд в один вызов (в 2–3 раза быстрее).
   - **Ограничение фоновых приложений (`appops`)** — освобождает 150–350 МБ ОЗУ без удаления нужных кинотеатров и ТВ.
   - **Отключение `awlogd/kmsgd`** и очистка `/data/media/awlog`.
   - **ART-компиляция `speed-profile`** для активного лаунчера и пользовательских приложений.
   - Диагностика в дашборде: **температура CPU/GPU**, **версия WebView** (с предупреждением об устаревании), **статус времени и NTP** с кнопкой починки (`ntp.msk-ix.ru` + резервный HTTP), **планировщик eMMC** и **awlogd**.
   - Выбор устройства в боковой панели, если подключено несколько проекторов/приставок.

### 🚀 Запуск и сборка
```bash
npm ci
npm test
npm start
npm run build:portable
```

## 📄 Лицензия
Распространяется под свободной лицензией [MIT](LICENSE).
