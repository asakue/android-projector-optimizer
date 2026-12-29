// Bilingual Internationalization (RU / EN) for Android Projector Optimizer

export const translations = {
  ru: {
    'brand.title': 'Projector Optimizer',
    'brand.version': 'Android v1.2.4',
    'nav.dashboard': 'Обзор',
    'nav.debloater': 'Приложения',
    'nav.turbo': 'Настройка',
    'nav.apps': 'Каталог TV',
    'nav.remote': 'Пульт и фокус',

    'common.confirm_title': 'Подтверждение',
    'common.ok': 'Подтвердить',
    'common.cancel': 'Отмена',
    'common.error': 'Ошибка',
    'common.nothing_found': 'Ничего не найдено',
    'common.connect_first': 'Сначала подключите проектор!',

    'conn.waiting': 'Ожидание...',
    'conn.online': 'Подключено',
    'conn.disconnected': 'Не подключено',
    'conn.no_device': 'Проектор не найден',
    'conn.connect_hint': 'Подключите USB или Wi-Fi',
    'conn.unauthorized_title': 'Подтвердите на экране',
    'conn.unauthorized_hint': 'Нажмите «Разрешить отладку» на проекторе',
    'conn.offline': 'Оффлайн',
    'conn.offline_hint': 'Проверьте питание или переподключите',
    'conn.refresh_tooltip': 'Обновить список устройств',

    'topbar.dashboard': 'Обзор и диагностика',
    'topbar.debloater': 'Приложения и очистка',
    'topbar.turbo': 'Изображение и система',
    'topbar.apps': 'Каталог TV-приложений',
    'topbar.remote': 'Экран, пульт и фокус',
    'topbar.btn_wifi': 'Wi-Fi ADB',
    'topbar.btn_reboot': 'Перезагрузить',

    'hero.title': 'Оптимизация в 1 клик',
    'hero.desc': 'Анимации 0.5x, безопасная очистка мусора, ограничение фона, NTP и сохранение настроек.',
    'hero.btn_boost': 'Оптимизировать',
    'hero.btn_report': 'Отчёт',

    'kpi.ram': 'Память ОЗУ',
    'kpi.ram_free': 'Свободно: {free} MB',
    'kpi.storage': 'Накопитель',
    'kpi.storage_free': 'Свободно: {free}',
    'kpi.soc': 'Чипсет и экран',
    'kpi.resolution': '{res}',
    'kpi.cleanliness': 'К очистке',
    'kpi.packages_found': 'Всего пакетов: {count}',

    'diag.temp_title': 'Температура',
    'diag.webview_title': 'WebView',
    'diag.webview_ok': 'Актуально',
    'diag.webview_outdated': 'Устарел',
    'diag.webview_hint_old': 'рекомендуется обновить',
    'diag.webview_hint_ok': '',
    'diag.ntp_title': 'Время и NTP',
    'diag.ntp_synced': 'синхр.',
    'diag.ntp_unsynced': 'нет кэша',
    'diag.btn_fix_ntp': 'Починить',

    'quick.title': 'Быстрые настройки проектора',
    'quick.desc': 'Открывает системные разделы прямо на экране подключенного проектора.',
    'quick.bluetooth': 'Bluetooth',
    'quick.sound': 'Звук',
    'quick.display': 'Дисплей',
    'quick.keystone': 'Трапеция и фокус',

    'specs.title': 'Система и диагностика',
    'specs.model': 'Модель',
    'specs.android': 'Android / Экран',
    'specs.brand': 'Платформа / Бренд',
    'specs.storage_sched': 'eMMC и логи',

    'debloater.search_ph': 'Поиск по названию или пакету...',
    'debloater.filter_all': 'Все',
    'debloater.filter_rec': 'Рекомендуемые',
    'debloater.filter_dis': 'Отключенные',
    'debloater.filter_third': 'Пользовательские',
    'debloater.btn_restore_all': 'Восстановить',
    'debloater.btn_freeze_trash': 'Заморозить мусор',
    'debloater.btn_backup_apks': 'Бэкап APK',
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

    'turbo.subtab_picture': 'Изображение',
    'turbo.subtab_system': 'Система и память',
    'turbo.maint_title': 'Обслуживание и память',

    'picture.title': 'Калибровка изображения',
    'picture.desc': 'Аппаратная настройка видеотракта (Amlogic PQ SSM / Allwinner Disp) с проверкой записи.',
    'picture.brightness': 'Яркость',
    'picture.sharpness': 'Четкость (Sharpness)',
    'picture.contrast': 'Контрастность',
    'picture.saturation': 'Насыщенность цвета',
    'picture.enhance_mode': 'Режим улучшения',
    'picture.mode_0': '0 — Стандарт',
    'picture.mode_1': '1 — Мягкое улучшение',
    'picture.mode_2': '2 — Высокая четкость',
    'picture.mode_3': '3 — Динамический',
    'picture.btn_apply': 'Применить и сохранить',
    'picture.btn_reset': 'Сбросить',

    'turbo.anim_title': 'Скорость анимаций',
    'turbo.anim_desc': 'Ускорение системных переходов Android делает отклик интерфейса заметно быстрее.',
    'turbo.anim_0': '0x (Откл.)',
    'turbo.anim_05': '0.5x (Рек.)',
    'turbo.anim_1': '1.0x (Стандарт)',

    'turbo.density_title': 'Масштаб экрана (DPI)',
    'turbo.density_desc': 'Для 720p обычно подходит 213 DPI, для 1080p — 240–280 DPI.',
    'turbo.density_current': '{val} DPI',
    'turbo.density_reset': 'Сброс',
    'turbo.density_apply': 'Применить',

    'turbo.dex_title': 'ART speed-profile компиляция',
    'turbo.dex_desc': 'Предкомпиляция активного лаунчера и пользовательских приложений без переполнения памяти.',
    'turbo.btn_dex': 'Скомпилировать',

    'turbo.cache_title': 'Кэш и логи Allwinner (awlogd/kmsgd)',
    'turbo.cache_desc': 'Очистка системных кэшей и отключение фоновой записи логов на eMMC.',
    'turbo.btn_cache': 'Очистить кэш',
    'turbo.btn_disable_awlog': 'Выключить awlogd',

    'turbo.bg_title': 'Фоновая активность (appops)',
    'turbo.bg_desc': 'Запрещает сторонним приложениям оставаться в ОЗУ после закрытия без удаления.',
    'turbo.btn_restrict_bg': 'Ограничить фон',

    'apps.install': 'Установить',
    'apps.downloading': 'Загрузка {percent}%...',
    'apps.installing': 'Установка...',
    'apps.installed': 'Установлено',
    'apps.error': 'Ошибка',

    'remote.mirror_title': 'Экран проектора',
    'remote.btn_capture': 'Снимок экрана',
    'remote.placeholder': 'Нажмите «Снимок экрана» для просмотра',
    'remote.panel_title': 'Пульт управления',
    'remote.power': 'Питание',
    'remote.focus_title': 'Оптика и фокус',
    'remote.focus_profile': 'Профиль команд фокуса',
    'remote.focus_auto': 'Auto / motor0',
    'remote.focus_allwinner': 'Allwinner (F1/F2)',
    'remote.focus_amlogic': 'Amlogic Motor (motor0 / 306-307)',
    'remote.focus_standard': 'Standard (Zoom 168/169)',
    'remote.focus_page': 'PageUp / PageDn',
    'remote.focus_out': 'Фокус −',
    'remote.focus_in': 'Фокус +',
    'remote.focus_out_title': 'Фокус − (клавиша - или [)',
    'remote.focus_in_title': 'Фокус + (клавиша + или ])',
    'remote.autofocus_title': 'Автофокус (клавиша F)',
    'remote.btn_autofocus': 'Авто',
    'remote.btn_autokeystone': 'Авто-трапеция',
    'remote.btn_keystone': 'Меню трапеции',
    'remote.text_ph': 'Ввести текст...',
    'remote.btn_send': 'Ввод',

    'modal.wifi_title': 'Подключение по Wi-Fi ADB',
    'modal.wifi_desc': 'Проектор и компьютер должны находиться в одной локальной сети.',
    'modal.wifi_auto_title': 'Автопоиск в сети',
    'modal.wifi_manual': 'IP-адрес и порт проектора',
    'modal.wifi_scan_btn': 'Найти проектор',
    'modal.wifi_scanning': 'Сканирование сети ({percent}%)...',
    'modal.wifi_found_devices': 'Найденные устройства:',
    'modal.wifi_no_found': 'Открытый порт ADB в сети не найден. Проверьте отладку по сети.',
    'modal.wifi_connect': 'Подключить',
    'modal.wifi_cancel': 'Отмена',
    'modal.wifi_ip_ph': '192.168.1.145',
    'modal.wifi_usb_hint': 'Если проектор подключен кабелем USB:',
    'modal.wifi_activate_tcpip': 'Активировать Wi-Fi ADB (tcpip 5555)',

    'results.title': 'Отчет об оптимизации',
    'results.heading': 'Оптимизация завершена',
    'results.freed': 'Освобождено памяти: {freed}',
    'results.btn_save': 'Сохранить отчет',
    'results.btn_ack': 'Готово'
  },

  en: {
    'brand.title': 'Projector Optimizer',
    'brand.version': 'Android v1.2.4',
    'nav.dashboard': 'Overview',
    'nav.debloater': 'Apps',
    'nav.turbo': 'Tuning',
    'nav.apps': 'TV Catalog',
    'nav.remote': 'Remote & Focus',

    'common.confirm_title': 'Confirmation',
    'common.ok': 'Confirm',
    'common.cancel': 'Cancel',
    'common.error': 'Error',
    'common.nothing_found': 'Nothing found',
    'common.connect_first': 'Please connect a projector first!',

    'conn.waiting': 'Waiting...',
    'conn.online': 'Connected',
    'conn.disconnected': 'Disconnected',
    'conn.no_device': 'Projector not found',
    'conn.connect_hint': 'Connect via USB or Wi-Fi',
    'conn.unauthorized_title': 'Confirm on Screen',
    'conn.unauthorized_hint': 'Allow USB debugging on the projector',
    'conn.offline': 'Offline',
    'conn.offline_hint': 'Check power or reconnect cable',
    'conn.refresh_tooltip': 'Refresh device list',

    'topbar.dashboard': 'Overview & Diagnostics',
    'topbar.debloater': 'Apps & Cleanup',
    'topbar.turbo': 'Picture & System',
    'topbar.apps': 'TV App Catalog',
    'topbar.remote': 'Screen, Remote & Focus',
    'topbar.btn_wifi': 'Wi-Fi ADB',
    'topbar.btn_reboot': 'Reboot',

    'hero.title': '1-Click Optimization',
    'hero.desc': '0.5x animations, safe bloatware freeze, background limits, NTP sync, and reboot persistence.',
    'hero.btn_boost': 'Optimize',
    'hero.btn_report': 'Report',

    'kpi.ram': 'RAM',
    'kpi.ram_free': 'Free: {free} MB',
    'kpi.storage': 'Storage',
    'kpi.storage_free': 'Free: {free}',
    'kpi.soc': 'Chipset & Screen',
    'kpi.resolution': '{res}',
    'kpi.cleanliness': 'To Clean',
    'kpi.packages_found': 'Total packages: {count}',

    'diag.temp_title': 'Temperature',
    'diag.webview_title': 'WebView',
    'diag.webview_ok': 'Up to date',
    'diag.webview_outdated': 'Outdated',
    'diag.webview_hint_old': 'update recommended',
    'diag.webview_hint_ok': '',
    'diag.ntp_title': 'Time & NTP',
    'diag.ntp_synced': 'synced',
    'diag.ntp_unsynced': 'not synced',
    'diag.btn_fix_ntp': 'Fix NTP',

    'quick.title': 'Quick Projector Settings',
    'quick.desc': 'Opens native system settings directly on the connected projector screen.',
    'quick.bluetooth': 'Bluetooth',
    'quick.sound': 'Sound',
    'quick.display': 'Display',
    'quick.keystone': 'Keystone & Focus',

    'specs.title': 'System & Diagnostics',
    'specs.model': 'Model',
    'specs.android': 'Android / Display',
    'specs.brand': 'Platform / Brand',
    'specs.storage_sched': 'eMMC & Logs',

    'debloater.search_ph': 'Search by app name or package ID...',
    'debloater.filter_all': 'All',
    'debloater.filter_rec': 'Recommended',
    'debloater.filter_dis': 'Disabled',
    'debloater.filter_third': 'User Apps',
    'debloater.btn_restore_all': 'Restore',
    'debloater.btn_freeze_trash': 'Freeze Junk',
    'debloater.btn_backup_apks': 'Backup APKs',
    'debloater.empty_hint': 'Connect a projector to load installed applications...',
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

    'turbo.subtab_picture': 'Picture',
    'turbo.subtab_system': 'System & Memory',
    'turbo.maint_title': 'Maintenance & Memory',

    'picture.title': 'Picture Calibration',
    'picture.desc': 'Hardware display pipeline tuning (Amlogic PQ SSM / Allwinner Disp) with read-back verification.',
    'picture.brightness': 'Brightness',
    'picture.sharpness': 'Sharpness',
    'picture.contrast': 'Contrast',
    'picture.saturation': 'Color Saturation',
    'picture.enhance_mode': 'Enhance Mode',
    'picture.mode_0': '0 — Standard',
    'picture.mode_1': '1 — Soft Enhance',
    'picture.mode_2': '2 — High Sharpness',
    'picture.mode_3': '3 — Dynamic',
    'picture.btn_apply': 'Apply & Save',
    'picture.btn_reset': 'Reset',

    'turbo.anim_title': 'Animation Scale',
    'turbo.anim_desc': 'Faster transition scales make Android navigation noticeably more responsive.',
    'turbo.anim_0': '0x (Off)',
    'turbo.anim_05': '0.5x (Rec.)',
    'turbo.anim_1': '1.0x (Default)',

    'turbo.density_title': 'Display Scale (DPI)',
    'turbo.density_desc': '213 DPI works well on 720p displays, 240–280 DPI on 1080p.',
    'turbo.density_current': '{val} DPI',
    'turbo.density_reset': 'Reset',
    'turbo.density_apply': 'Apply',

    'turbo.dex_title': 'ART speed-profile Compilation',
    'turbo.dex_desc': 'Pre-compiles the active launcher and user apps without filling storage.',
    'turbo.btn_dex': 'Compile',

    'turbo.cache_title': 'Cache & Allwinner Logs (awlogd/kmsgd)',
    'turbo.cache_desc': 'Clears system caches and stops continuous background log writes to eMMC.',
    'turbo.btn_cache': 'Clear Cache',
    'turbo.btn_disable_awlog': 'Disable awlogd',

    'turbo.bg_title': 'Background Activity (appops)',
    'turbo.bg_desc': 'Stops streaming apps from staying resident in RAM after closing without uninstalling.',
    'turbo.btn_restrict_bg': 'Limit Background',

    'apps.install': 'Install',
    'apps.downloading': 'Downloading {percent}%...',
    'apps.installing': 'Installing...',
    'apps.installed': 'Installed',
    'apps.error': 'Error',

    'remote.mirror_title': 'Projector Screen',
    'remote.btn_capture': 'Screenshot',
    'remote.placeholder': 'Click "Screenshot" to preview screen',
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
    'remote.focus_out_title': 'Focus Out (- or [)',
    'remote.focus_in_title': 'Focus In (+ or ])',
    'remote.autofocus_title': 'Auto-Focus (F)',
    'remote.btn_autofocus': 'Auto',
    'remote.btn_autokeystone': 'Auto Keystone',
    'remote.btn_keystone': 'Keystone Menu',
    'remote.text_ph': 'Type text...',
    'remote.btn_send': 'Send',

    'modal.wifi_title': 'Wireless ADB Connection',
    'modal.wifi_desc': 'Ensure the projector and computer are on the same local network.',
    'modal.wifi_auto_title': 'Network Auto-Discovery',
    'modal.wifi_manual': 'Projector IP address and port',
    'modal.wifi_scan_btn': 'Find Projector',
    'modal.wifi_scanning': 'Scanning network ({percent}%)...',
    'modal.wifi_found_devices': 'Found devices:',
    'modal.wifi_no_found': 'No open ADB port found on the local network. Check network debugging.',
    'modal.wifi_connect': 'Connect',
    'modal.wifi_cancel': 'Cancel',
    'modal.wifi_ip_ph': '192.168.1.145',
    'modal.wifi_usb_hint': 'If the projector is currently connected via USB:',
    'modal.wifi_activate_tcpip': 'Enable Wi-Fi ADB (tcpip 5555)',

    'results.title': 'Optimization Report',
    'results.heading': 'Optimization Complete',
    'results.freed': 'RAM Freed: {freed}',
    'results.btn_save': 'Save Report',
    'results.btn_ack': 'Done'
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
  let text = dict[key] !== undefined ? dict[key] : (translations.ru[key] !== undefined ? translations.ru[key] : key);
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
