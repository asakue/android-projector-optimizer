# Android Projector Optimizer

Desktop utility for optimizing, debloating, diagnosing, and tuning Android-based projectors and TV boxes over USB or Wi-Fi ADB.

Supported platforms: Windows (x64) and Linux (x64).  
Interface languages: Russian and English.

[English](#english) | [Русский](#русский)

---

<a id="english"></a>
## English

### Overview

Android Projector Optimizer connects to Android projectors and TV boxes (Magcubic HY300/HY320, Wanbo T2/T4/T6/X5, Yumix X96Q, Salange, Transpeed, XGIMI, and generic Allwinner/Amlogic/Rockchip devices) via ADB and provides a single desktop interface for system cleanup, picture tuning, optics/focus control, diagnostics, and remote management.

### Download

Prebuilt binaries for Windows and Linux are published on the [Releases](https://github.com/asakue/android-projector-optimizer/releases/latest) page:

| Platform | File | Notes |
| --- | --- | --- |
| Windows x64 | `AndroidProjectorOptimizer-win-x64.exe` | Portable executable with bundled `adb.exe` |
| Linux x64 (AppImage) | `AndroidProjectorOptimizer-linux-x86_64.AppImage` | Portable binary with bundled `adb` (`chmod +x` to run) |
| Linux x64 (Debian/Ubuntu) | `AndroidProjectorOptimizer-linux-amd64.deb` | `.deb` package with bundled `adb` |
| Linux x64 (Archive) | `AndroidProjectorOptimizer-linux-x64.tar.gz` | Portable archive with bundled `adb` (no FUSE required) |

Every release also includes `SHA256SUMS.txt` for verifying downloaded binaries.

### Features

- **Debloater and Background Control**
  - Disables known adware, telemetry, and preinstalled bloatware packages while dynamically protecting the active HOME launcher, Recents component, keystone/optics drivers, and critical Android services.
  - Tracks packages disabled by this tool so restoring returns only what the tool changed.
  - Limits background execution (`appops`) per app or in batch to free RAM without uninstalling streaming apps.
  - Exports individual or all user APKs to a local folder.
- **Picture Quality Tuning**
  - Controls brightness, sharpness, contrast, color saturation, and display enhance mode.
  - Supports hardware backends on Amlogic (`SystemControlManager` PQ with native SSM persistence) and Allwinner (`disp` sysfs), with read-back verification.
- **Optics, Focus, and Remote Control**
  - Live screenshot capture, D-Pad navigation, volume/power controls, and shell-injection-safe text input.
  - Stepper-motor focus control (`motor0` sysfs and keycode profiles for Amlogic, Allwinner, Zoom, PageUp/PageDn), camera auto-focus, G-sensor auto-keystone, and direct keystone menu launch.
  - Keyboard shortcuts on the Remote tab: arrow keys, `Enter`, `Esc`, `F` (auto-focus), `-`/`[` (focus out), `+`/`]` (focus in).
- **System Optimization and Diagnostics**
  - One-click optimization: animation scaling (`0x` / `0.5x` / `1.0x`), cache and Allwinner `awlogd`/`kmsgd` log cleanup, debloat, `appops` background limits, NTP configuration (`ntp.msk-ix.ru`), and ART `speed-profile` compilation.
  - Display density (DPI) adjustment with presets and custom values (`120-640`).
  - Reboot persistence via `sync` and automatic Magisk (`/data/adb/service.d`) or `init.d` boot scripts on rooted devices.
  - Live telemetry: RAM, `/data` storage, CPU/GPU temperature, Android System WebView version check, NTP sync status, eMMC I/O scheduler, and Markdown report export.
- **Connectivity and TV App Catalog**
  - Multi-device selector for simultaneous USB and Wi-Fi ADB connections, local network scanner for open port `5555`, and one-click `adb tcpip 5555`.
  - Built-in catalog of lightweight TV apps (TV-Bro, SmartTube, FLauncher, Nova Video Player, Aptoide TV) downloaded over HTTPS from allowlisted domains.

### Connecting a Projector

1. Enable **Developer Options** and **USB Debugging** (and **Network / Wi-Fi ADB**, if available) on the projector.
2. Connect via USB cable, or open **Connect via Wi-Fi** inside the app to scan the local network or enter the projector IP address (`port 5555`).
3. Confirm the RSA debugging prompt on the projector screen.
4. On Linux, if a USB device shows `no permissions`, add your user to the `plugdev` group or install `android-udev-rules`. Wi-Fi ADB requires no udev configuration.

### Build from Source

Requirements: Node.js 20+ (22 LTS recommended) and npm.

```bash
npm ci
npm test
npm start
```

Build release artifacts:

```bash
# Windows x64 portable .exe
npm run build:win

# Linux x64 AppImage and .tar.gz (downloads Linux platform-tools automatically)
npm run build:linux

# Linux x64 AppImage, .deb, and .tar.gz (requires libcrypt1 / fpm support)
npm run build:linux:all
```

### License

MIT License. See [LICENSE](LICENSE).

---

<a id="русский"></a>
## Русский

### Описание

Android Projector Optimizer — десктопное приложение для оптимизации, очистки, диагностики и настройки проекторов и ТВ-приставок на Android (Magcubic HY300/HY320, Wanbo T2/T4/T6/X5, Yumix X96Q, Salange, Transpeed, XGIMI и других устройств на Allwinner, Amlogic и Rockchip) через USB или Wi-Fi ADB.

### Скачивание

Готовые сборки для Windows и Linux доступны на странице [Releases](https://github.com/asakue/android-projector-optimizer/releases/latest):

| Платформа | Файл | Примечание |
| --- | --- | --- |
| Windows x64 | `AndroidProjectorOptimizer-win-x64.exe` | Портативный исполняемый файл со встроенным `adb.exe` |
| Linux x64 (AppImage) | `AndroidProjectorOptimizer-linux-x86_64.AppImage` | Портативная сборка со встроенным `adb` (`chmod +x` для запуска) |
| Linux x64 (Debian/Ubuntu) | `AndroidProjectorOptimizer-linux-amd64.deb` | Пакет `.deb` со встроенным `adb` |
| Linux x64 (Архив) | `AndroidProjectorOptimizer-linux-x64.tar.gz` | Портативный архив со встроенным `adb` (не требует FUSE) |

В каждом релизе также приложен файл `SHA256SUMS.txt` для проверки контрольных сумм.

### Возможности

- **Очистка системы и контроль фона**
  - Отключение рекламных, телеметрических и предустановленных фоновых пакетов с динамической защитой активного HOME-лаунчера, компонента Recents, драйверов трапеции/оптики и критических служб Android.
  - Учет пакетов, отключенных самой программой: восстановление возвращает только измененные пользователем пакеты и не затрагивает заводские.
  - Ограничение фоновой работы (`appops`) по одному приложению или пакетно для освобождения ОЗУ без удаления кинотеатров и ТВ-клиентов.
  - Экспорт выбранного или всех пользовательских APK в локальную папку.
- **Настройка изображения**
  - Регулировка яркости, четкости, контрастности, насыщенности цвета и режима улучшения картинки.
  - Поддержка аппаратных бэкендов Amlogic (`SystemControlManager` PQ с сохранением в SSM-память) и Allwinner (`disp` sysfs) с обратным чтением для проверки записи.
- **Оптика, фокус и пульт управления**
  - Снимки экрана проектора, D-Pad, управление громкостью и питанием, безопасный ввод текста без риска инъекции команд.
  - Управление шаговым мотором фокуса (`motor0` sysfs и профили кодов клавиш для Amlogic, Allwinner, Zoom, PageUp/PageDn), автофокус (при наличии камеры), авто-трапеция по G-сенсору и быстрый переход в меню трапеции.
  - Горячие клавиши на вкладке пульта: стрелки, `Enter`, `Esc`, `F` (автофокус), `-`/`[` (фокус −), `+`/`]` (фокус +).
- **Оптимизация и диагностика**
  - Оптимизация в один клик: масштаб анимаций (`0x` / `0.5x` / `1.0x`), очистка кэша и отключение постоянного логирования Allwinner (`awlogd`/`kmsgd`), заморозка мусора, ограничение фона (`appops`), настройка NTP (`ntp.msk-ix.ru`) и ART-компиляция `speed-profile`.
  - Настройка плотности экрана (DPI) по пресетам или вручную (`120-640`).
  - Сохранение настроек после перезагрузки: `sync` на eMMC и автоматическое создание загрузочного скрипта Magisk (`/data/adb/service.d`) или `init.d` на устройствах с root.
  - Телеметрия: ОЗУ, раздел `/data`, температура CPU/GPU, версия Android System WebView, статус синхронизации NTP, планировщик I/O eMMC и экспорт отчета в Markdown.
- **Подключение и каталог TV-приложений**
  - Переключение между несколькими подключенными устройствами (USB и Wi-Fi), автопоиск устройств с открытым портом `5555` в локальной сети, активация `adb tcpip 5555`.
  - Каталог легких TV-приложений (TV-Bro, SmartTube, FLauncher, Nova Video Player, Aptoide TV) с загрузкой только по HTTPS с доверенных доменов.

### Подключение проектора

1. Включите **Режим разработчика** и **Отладку по USB** (а также **Отладку по сети / Wi-Fi ADB**, если поддерживается прошивкой).
2. Подключите проектор кабелем USB или откройте **Подключить по Wi-Fi** в приложении, чтобы просканировать сеть или ввести IP-адрес вручную (порт `5555`).
3. Подтвердите запрос ключа RSA на экране проектора.
4. В Linux при ошибке доступа к USB-устройству добавьте пользователя в группу `plugdev` или установите пакет `android-udev-rules`. Для подключения по Wi-Fi настройка udev не требуется.

### Сборка из исходников

Требования: Node.js 20+ (рекомендуется 22 LTS) и npm.

```bash
npm ci
npm test
npm start
```

Сборка релизных пакетов:

```bash
# Windows x64 (портативный .exe)
npm run build:win

# Linux x64 (AppImage и .tar.gz; автоматически загружает Linux platform-tools)
npm run build:linux

# Linux x64 (AppImage, .deb и .tar.gz; требуется libcrypt1 для fpm)
npm run build:linux:all
```

### Лицензия

Лицензия MIT. Подробности в файле [LICENSE](LICENSE).
