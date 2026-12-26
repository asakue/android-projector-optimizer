// Bilingual Internationalization (RU / EN) for Android Projector Optimizer v1.2

export const translations = {
  ru: {
    'brand.title': 'Projector Optimizer',
    'brand.version': 'Android v1.2.2',
    'nav.dashboard': 'Дашборд',
    'nav.debloater': 'Очистка мусора',
    'nav.turbo': 'Турбо & Картинка',
    'nav.apps': 'Каталог TV-приложений',
    'nav.remote': 'Экран, Пульт & Фокус',

    'common.confirm_title': 'Подтверждение',
    'common.ok': 'Подтвердить',
    'common.cancel': 'Отмена',
    'common.error': 'Ошибка',
    'common.nothing_found': 'Ничего не найдено',
    'common.connect_first': 'Сначала подключите проектор!',

    'conn.waiting': 'Ожидание...',
    'conn.online': 'Онлайн',
    'conn.disconnected': 'Отключено',
    'conn.no_device': 'Проектор не найден',
    'conn.connect_hint': 'Подключите USB или Wi-Fi',
    'conn.unauthorized_title': 'Внимание: экран проектора',
    'conn.unauthorized_hint': 'Нажмите «Разрешить отладку» на проекторе',
    'conn.offline': 'Устройство оффлайн',
    'conn.offline_hint': 'Проверьте питание или переподключите',
    'conn.refresh_tooltip': 'Обновить список устройств',

    'topbar.dashboard': 'Дашборд и диагностика',
    'topbar.debloater': 'Очистка от мусора и фоновый контроль',
    'topbar.turbo': 'Турбо-ускорение, картинка и память',
    'topbar.apps': 'Каталог легких TV-приложений',
    'topbar.remote': 'Экран, пульт и управление фокусом',
    'topbar.btn_wifi': 'Подключить по Wi-Fi',
    'topbar.btn_reboot': 'Перезагрузить',

    'hero.title': 'Оптимизация проектора в 1 клик',
    'hero.desc': 'Ускорение анимаций, безопасная заморозка мусора, ограничение фона (appops), отключение awlogd/kmsgd, ART speed-profile и сохранение настроек после перезагрузки.',
    'hero.btn_boost': 'Турбо-оптимизация',
    'hero.btn_report': 'Экспорт отчёта',

    'kpi.ram': 'Оперативная память',
    'kpi.ram_free': 'Свободно: {free} MB',
    'kpi.storage': 'Внутренняя память',
    'kpi.storage_free': 'Свободно: {free}',
    'kpi.soc': 'Чипсет & Экран',
    'kpi.resolution': 'Разрешение: {res}',
    'kpi.cleanliness': 'Чистота системы',
    'kpi.packages_found': 'Обнаружено пакетов: {count}',

    'diag.temp_title': 'Температура (CPU / GPU)',
    'diag.webview_title': 'Android System WebView',
    'diag.webview_ok': 'Актуально',
    'diag.webview_outdated': 'Устарел',
    'diag.webview_hint_old': 'Обновите WebView через Play Маркет',
    'diag.webview_hint_ok': 'Версия поддерживает современные сайты',
    'diag.ntp_title': 'Время и NTP',
    'diag.ntp_synced': 'Синхронизировано',
    'diag.ntp_unsynced': 'Нет NTP-кэша',
    'diag.btn_fix_ntp': 'Починить NTP',

    'quick.title': 'Быстрые системные настройки проектора',
    'quick.bluetooth': 'Bluetooth устройства',
    'quick.sound': 'Настройки звука',
    'quick.display': 'Дисплей и масштаб',
    'quick.keystone': 'Трапеция & Фокус',

    'specs.title': 'Параметры подключенного оборудования',
    'specs.model': 'Модель устройства',
    'specs.android': 'Версия Android & SDK',
    'specs.brand': 'Производитель / Бренд',
    'specs.storage_sched': 'eMMC & awlogd',

    'debloater.search_ph': 'Поиск по названию или пакету...',
    'debloater.filter_all': 'Все',
    'debloater.filter_rec': 'Рекомендованные',
    'debloater.filter_dis': 'Отключенные',
    'debloater.filter_third': 'Пользовательские',
    'debloater.btn_restore_all': 'Восстановить',
    'debloater.btn_freeze_trash': 'Заморозить мусор',
    'debloater.btn_backup_apks': 'Бэкап всех APK',
    'debloater.empty_hint': 'Подключите проектор для загрузки списка установленных приложений...',
    'debloater.badge_safe': 'Безопасно',
    'debloater.badge_caution': 'Внимание',
    'debloater.badge_disabled': 'Отключен',
    'debloater.badge_protected': 'Защищен',
    'debloater.badge_junk': 'Мусор',
    'debloater.badge_bg_off': 'Фон off',
    'debloater.btn_freeze': 'Заморозить',
    'debloater.btn_restore': 'Включить',
    'debloater.btn_export': 'Экспорт APK',
    'debloater.btn_bg_limit': 'Фон −',
    'debloater.btn_bg_allow': 'Фон +',
    'debloater.confirm_restore': 'Восстановить пакеты, отключенные этой программой, снять ограничения фона и вернуть анимации 1.0x?',
    'debloater.confirm_reboot': 'Перезагрузить проектор?',

    'picture.title': 'Яркость, четкость, контраст и цвет',
    'picture.desc': 'Настраивает реальный аппаратный видеотракт проектора (Amlogic PQ SSM / Allwinner Disp) с проверкой обратного чтения и сохранением после перезагрузки.',
    'picture.brightness': 'Яркость',
    'picture.sharpness': 'Четкость (Sharpness)',
    'picture.contrast': 'Контрастность',
    'picture.saturation': 'Насыщенность цвета',
    'picture.enhance_mode': 'Режим улучшения:',
    'picture.mode_0': '0 — Выкл (Стандарт)',
    'picture.mode_1': '1 — Мягкое улучшение',
    'picture.mode_2': '2 — Высокая четкость',
    'picture.mode_3': '3 — Динамический',
    'picture.btn_apply': 'Применить и сохранить',
    'picture.btn_reset': 'Сбросить',

    'turbo.anim_title': 'Масштаб системных анимаций',
    'turbo.anim_desc': 'По умолчанию Android использует медленные анимации переходов (1.0x). Ускорение делает проектор субъективно в 2-3 раза быстрее.',
    'turbo.anim_0': '0x (Отключить)',
    'turbo.anim_05': '0.5x (Рекомендуется)',
    'turbo.anim_1': '1.0x (Стандарт)',

    'turbo.density_title': 'Плотность экрана (DPI)',
    'turbo.density_desc': 'Настройка плотности интерфейса. На 720p обычно оптимально ~213 DPI, на 1080p — 240–280 DPI.',
    'turbo.density_current': 'Текущая плотность: {val} DPI',
    'turbo.density_compact': '240 (Компактный)',
    'turbo.density_balanced': '280 (Рекомендуется)',
    'turbo.density_standard': '320 (Стандартный)',
    'turbo.density_reset': 'Сбросить (Заводской)',
    'turbo.density_apply': 'Применить DPI',

    'turbo.dex_title': 'ART speed-profile компиляция',
    'turbo.dex_desc': 'Компилирует активный лаунчер и установленные приложения в режиме speed-profile (быстро и без переполнения eMMC).',
    'turbo.btn_dex': 'Скомпилировать лаунчер и приложения',

    'turbo.cache_title': 'Очистка кэшей и логов Allwinner',
    'turbo.cache_desc': 'Отключает постоянное логирование awlogd/kmsgd, удаляет /data/media/awlog/* и выполняет тримминг кэша.',
    'turbo.btn_cache': 'Очистить кэш и логи',
    'turbo.btn_disable_awlog': 'Выключить awlogd/kmsgd',

    'turbo.bg_title': 'Фоновая активность (appops)',
    'turbo.bg_desc': 'Запрещает сторонним приложениям (кинотеатры, ТВ) висеть в ОЗУ после закрытия — экономит 150–350 МБ без удаления.',
    'turbo.btn_restrict_bg': 'Ограничить фон сторонних приложений',

    'apps.install': 'Установить на проектор',
    'apps.downloading': 'Загрузка {percent}%...',
    'apps.installing': 'Установка...',
    'apps.installed': 'Установлено',
    'apps.error': 'Ошибка',

    'remote.mirror_title': 'Экран проектора в реальном времени',
    'remote.btn_capture': 'Сделать снимок',
    'remote.placeholder': 'Нажмите «Сделать снимок» для просмотра экрана',
    'remote.panel_title': 'Пульт управления',
    'remote.power': 'Питание',
    'remote.focus_title': 'Оптика & Фокус',
    'remote.focus_profile': 'Профиль команд фокуса',
    'remote.focus_auto': 'Auto / motor0',
    'remote.focus_allwinner': 'Allwinner (F1/F2)',
    'remote.focus_amlogic': 'Amlogic Motor (motor0 / 306-307)',
    'remote.focus_standard': 'Standard (Zoom 168/169)',
    'remote.focus_page': 'PageUp / PageDn',
    'remote.focus_out': 'Фокус −',
    'remote.focus_in': 'Фокус +',
    'remote.btn_autofocus': 'Автофокус',
    'remote.btn_autokeystone': 'Авто-трапеция (G-сенсор)',
    'remote.btn_keystone': 'Меню трапеции',
    'remote.text_ph': 'Ввести текст на проекторе...',
    'remote.btn_send': 'Ввод',

    'modal.wifi_title': 'Беспроводное подключение ADB',
    'modal.wifi_desc': 'Убедитесь, что проектор и компьютер подключены к одной Wi-Fi сети.',
    'modal.wifi_auto_title': 'Автопоиск в локальной сети',
    'modal.wifi_manual': 'Ручной ввод IP-адреса проектора:',
    'modal.wifi_scan_btn': 'Найти проектор в сети',
    'modal.wifi_scanning': 'Сканирование локальной сети ({percent}%)...',
    'modal.wifi_found_devices': 'Найденные устройства:',
    'modal.wifi_no_found': 'В сети пока не найден открытый порт ADB. Проверьте отладку по сети.',
    'modal.wifi_connect': 'Подключить',
    'modal.wifi_cancel': 'Отмена',
    'modal.wifi_ip_ph': 'Например: 192.168.1.145',
    'modal.wifi_usb_hint': 'Если проектор сейчас подключен кабелем USB:',
    'modal.wifi_activate_tcpip': 'Активировать режим Wi-Fi (adb tcpip 5555)',

    'results.title': 'Отчет об оптимизации',
    'results.heading': 'Турбо-оптимизация завершена!',
    'results.freed': 'Освобождено памяти: {freed}',
    'results.btn_save': 'Экспорт отчета в файл',
    'results.btn_ack': 'Отлично'
  },

  en: {
    'brand.title': 'Projector Optimizer',
    'brand.version': 'Android v1.2.2',
    'nav.dashboard': 'Dashboard',
    'nav.debloater': 'Junk Cleaner',
    'nav.turbo': 'Turbo & Picture',
    'nav.apps': 'TV App Catalog',
    'nav.remote': 'Screen, Remote & Focus',

    'common.confirm_title': 'Confirmation',
    'common.ok': 'Confirm',
    'common.cancel': 'Cancel',
    'common.error': 'Error',
    'common.nothing_found': 'Nothing found',
    'common.connect_first': 'Please connect a projector first!',

    'conn.waiting': 'Waiting...',
    'conn.online': 'Online',
    'conn.disconnected': 'Disconnected',
    'conn.no_device': 'Projector not found',
    'conn.connect_hint': 'Connect via USB or Wi-Fi',
    'conn.unauthorized_title': 'Attention: Projector Display',
    'conn.unauthorized_hint': 'Tap "Allow USB Debugging" on projector screen',
    'conn.offline': 'Device offline',
    'conn.offline_hint': 'Check power or reconnect cable',
    'conn.refresh_tooltip': 'Refresh device list',

    'topbar.dashboard': 'Dashboard & Diagnostics',
    'topbar.debloater': 'Debloater & Background Control',
    'topbar.turbo': 'Turbo Boost, Picture & Memory',
    'topbar.apps': 'Lightweight TV App Hub',
    'topbar.remote': 'Screen, Remote & Focus Control',
    'topbar.btn_wifi': 'Connect via Wi-Fi',
    'topbar.btn_reboot': 'Reboot Device',

    'hero.title': '1-Click Projector Optimization',
    'hero.desc': 'Animation speedup, safe bloatware freeze, appops background limits, awlogd/kmsgd disable, ART speed-profile, and reboot-persistent tweaks.',
    'hero.btn_boost': 'Turbo Optimize',
    'hero.btn_report': 'Export Report',

    'kpi.ram': 'RAM Usage',
    'kpi.ram_free': 'Free: {free} MB',
    'kpi.storage': 'Internal Storage',
    'kpi.storage_free': 'Free: {free}',
    'kpi.soc': 'Chipset & Screen',
    'kpi.resolution': 'Resolution: {res}',
    'kpi.cleanliness': 'System Cleanliness',
    'kpi.packages_found': 'Packages detected: {count}',

    'diag.temp_title': 'Temperature (CPU / GPU)',
    'diag.webview_title': 'Android System WebView',
    'diag.webview_ok': 'Up to date',
    'diag.webview_outdated': 'Outdated',
    'diag.webview_hint_old': 'Update WebView via Play Store',
    'diag.webview_hint_ok': 'Compatible with modern web apps',
    'diag.ntp_title': 'Time & NTP',
    'diag.ntp_synced': 'Synced',
    'diag.ntp_unsynced': 'No NTP cache',
    'diag.btn_fix_ntp': 'Fix NTP',

    'quick.title': 'Quick Hardware & System Intents',
    'quick.bluetooth': 'Bluetooth Devices',
    'quick.sound': 'Sound Settings',
    'quick.display': 'Display & Scaling',
    'quick.keystone': 'Keystone & Focus',

    'specs.title': 'Connected Hardware Specifications',
    'specs.model': 'Device Model',
    'specs.android': 'Android & SDK Version',
    'specs.brand': 'Manufacturer / Brand',
    'specs.storage_sched': 'eMMC & awlogd',

    'debloater.search_ph': 'Search by app name or package ID...',
    'debloater.filter_all': 'All',
    'debloater.filter_rec': 'Recommended',
    'debloater.filter_dis': 'Disabled',
    'debloater.filter_third': 'User Apps',
    'debloater.btn_restore_all': 'Restore',
    'debloater.btn_freeze_trash': 'Freeze Junk',
    'debloater.btn_backup_apks': 'Backup All APKs',
    'debloater.empty_hint': 'Connect projector to load installed applications list...',
    'debloater.badge_safe': 'Safe',
    'debloater.badge_caution': 'Caution',
    'debloater.badge_disabled': 'Disabled',
    'debloater.badge_protected': 'Protected',
    'debloater.badge_junk': 'Junk',
    'debloater.badge_bg_off': 'BG off',
    'debloater.btn_freeze': 'Freeze',
    'debloater.btn_restore': 'Enable',
    'debloater.btn_export': 'Export APK',
    'debloater.btn_bg_limit': 'BG −',
    'debloater.btn_bg_allow': 'BG +',
    'debloater.confirm_restore': 'Restore packages disabled by this app, remove background limits, and reset animations to 1.0x?',
    'debloater.confirm_reboot': 'Reboot the projector now?',

    'picture.title': 'Brightness, Sharpness, Contrast & Color',
    'picture.desc': 'Adjusts the real hardware picture pipeline (Amlogic PQ SSM / Allwinner Disp) with read-back verification and reboot persistence.',
    'picture.brightness': 'Brightness',
    'picture.sharpness': 'Sharpness',
    'picture.contrast': 'Contrast',
    'picture.saturation': 'Color Saturation',
    'picture.enhance_mode': 'Enhance Mode:',
    'picture.mode_0': '0 — Off (Standard)',
    'picture.mode_1': '1 — Soft Enhance',
    'picture.mode_2': '2 — High Sharpness',
    'picture.mode_3': '3 — Dynamic',
    'picture.btn_apply': 'Apply & Save',
    'picture.btn_reset': 'Reset',

    'turbo.anim_title': 'System Animation Scale',
    'turbo.anim_desc': 'By default, Android uses sluggish 1.0x transition scales. Speeding it up makes UI navigation 2-3x snappier.',
    'turbo.anim_0': '0x (Off)',
    'turbo.anim_05': '0.5x (Recommended)',
    'turbo.anim_1': '1.0x (Standard)',

    'turbo.density_title': 'Display Density (DPI)',
    'turbo.density_desc': 'Adjust UI scale. ~213 DPI works best on 720p, 240–280 DPI on 1080p.',
    'turbo.density_current': 'Current Density: {val} DPI',
    'turbo.density_compact': '240 (Compact)',
    'turbo.density_balanced': '280 (Recommended)',
    'turbo.density_standard': '320 (Standard)',
    'turbo.density_reset': 'Reset (Default)',
    'turbo.density_apply': 'Apply DPI',

    'turbo.dex_title': 'ART speed-profile Compilation',
    'turbo.dex_desc': 'Pre-compiles the active launcher and installed apps with speed-profile (fast without bloating eMMC).',
    'turbo.btn_dex': 'Compile Launcher & Apps',

    'turbo.cache_title': 'Cache & Allwinner Log Purge',
    'turbo.cache_desc': 'Disables persistent awlogd/kmsgd logging, clears /data/media/awlog/*, and trims system caches.',
    'turbo.btn_cache': 'Purge Cache & Logs',
    'turbo.btn_disable_awlog': 'Disable awlogd/kmsgd',

    'turbo.bg_title': 'Background Activity (appops)',
    'turbo.bg_desc': 'Prevents streaming/TV apps from lingering in RAM after closing — saves 150–350 MB without uninstalling.',
    'turbo.btn_restrict_bg': 'Restrict Background Apps',

    'apps.install': 'Install on Projector',
    'apps.downloading': 'Downloading {percent}%...',
    'apps.installing': 'Installing...',
    'apps.installed': 'Installed',
    'apps.error': 'Error',

    'remote.mirror_title': 'Real-Time Screen Mirror',
    'remote.btn_capture': 'Take Screenshot',
    'remote.placeholder': 'Click "Take Screenshot" to preview screen',
    'remote.panel_title': 'Remote Control',
    'remote.power': 'Power',
    'remote.focus_title': 'Optics & Focus',
    'remote.focus_profile': 'Focus keycode profile',
    'remote.focus_auto': 'Auto / motor0',
    'remote.focus_allwinner': 'Allwinner (F1/F2)',
    'remote.focus_amlogic': 'Amlogic Motor (motor0 / 306-307)',
    'remote.focus_standard': 'Standard (Zoom 168/169)',
    'remote.focus_page': 'PageUp / PageDn',
    'remote.focus_out': 'Focus −',
    'remote.focus_in': 'Focus +',
    'remote.btn_autofocus': 'Auto-Focus',
    'remote.btn_autokeystone': 'Auto Keystone (G-sensor)',
    'remote.btn_keystone': 'Keystone Menu',
    'remote.text_ph': 'Type text to send to projector...',
    'remote.btn_send': 'Send',

    'modal.wifi_title': 'Wireless ADB Connection',
    'modal.wifi_desc': 'Ensure projector and computer are on the same Wi-Fi network.',
    'modal.wifi_auto_title': 'Local Network Auto-Discovery',
    'modal.wifi_manual': 'Manual projector IP address:',
    'modal.wifi_scan_btn': 'Auto-Discover Projector',
    'modal.wifi_scanning': 'Scanning local network ({percent}%)...',
    'modal.wifi_found_devices': 'Found Projectors:',
    'modal.wifi_no_found': 'No ADB port open in local network. Verify Wi-Fi debugging setting.',
    'modal.wifi_connect': 'Connect',
    'modal.wifi_cancel': 'Cancel',
    'modal.wifi_ip_ph': 'e.g. 192.168.1.145',
    'modal.wifi_usb_hint': 'If projector is currently plugged in via USB cable:',
    'modal.wifi_activate_tcpip': 'Enable Wi-Fi Mode (adb tcpip 5555)',

    'results.title': 'Optimization Summary',
    'results.heading': 'Turbo Optimization Complete!',
    'results.freed': 'RAM Freed: {freed}',
    'results.btn_save': 'Export Report to File',
    'results.btn_ack': 'Awesome'
  }
};

let currentLang = 'ru';

export function getLang() {
  return currentLang;
}

export function initLanguage() {
  const saved = localStorage.getItem('app_lang');
  if (saved && (saved === 'ru' || saved === 'en')) {
    currentLang = saved;
  } else {
    const sysLang = (navigator.language || '').toLowerCase();
    currentLang = sysLang.startsWith('ru') ? 'ru' : 'en';
  }
  return currentLang;
}

export function setLang(lang) {
  if (lang === 'ru' || lang === 'en') {
    currentLang = lang;
    localStorage.setItem('app_lang', lang);
    applyTranslations();
  }
}

export function t(key, params = {}) {
  const dict = translations[currentLang] || translations.ru;
  let text = dict[key] || translations.ru[key] || key;
  for (const [k, v] of Object.entries(params)) {
    text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  }
  return text;
}

export function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    const key = el.getAttribute('data-i18n-ph');
    if (key) el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (key) el.title = t(key);
  });
  document.documentElement.lang = currentLang;
  window.dispatchEvent(new CustomEvent('language-changed', { detail: { lang: currentLang } }));
}
