/* ═══════════════════════════════════════════════════════════════════════════
   GOD EYE · ops-suite.js — ОПЕРАТИВНЫЙ КОМПЛЕКС v7.0 (OBSIDIAN NEXUS)
   Новые модули и функции:
   1. ⊞ Полный Лаунчер «Все разделы и Пульт» (удобное меню на смартфоне и ПК)
   2. ⚡ Полевой Перехватчик Текста + Автосохраняемый Блокнот Оперативника
   3. 🧭 Криминалистический Калькулятор «Алиби по Времени, Маршрут и Свет/Тень»
   4. 📌 Закреплённые цели на Командном центре + ⇄ Сравнение двух досье бок о бок
   Строгая палитра: Чёрный · Белый · Серебро · Тёмно-красный (без синего/фиолетового)
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';

const PINS_KEY = 'godeye.v6.pinned';
const NOTES_KEY = 'godeye.v6.scratchpad';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);

function readPins() {
  try {
    const a = JSON.parse(localStorage.getItem(PINS_KEY) || '[]');
    return Array.isArray(a) ? a : [];
  } catch (_) { return []; }
}
function writePins(list) {
  try { localStorage.setItem(PINS_KEY, JSON.stringify(list.slice(0, 24))); } catch (_) {}
}
function isPinned(id) {
  return readPins().includes(id);
}
function togglePin(id) {
  const cur = readPins();
  const next = cur.includes(id) ? cur.filter(x => x !== id) : [id, ...cur];
  writePins(next);
  renderDashDesk();
  if (window.GE && GE.toast) {
    GE.toast(next.includes(id) ? 'Цель закреплена на Командном центре' : 'Цель откреплена с пульта');
  }
  return next.includes(id);
}

function readScratch() {
  try { return localStorage.getItem(NOTES_KEY) || ''; } catch (_) { return ''; }
}
function writeScratch(val) {
  try { localStorage.setItem(NOTES_KEY, String(val || '')); } catch (_) {}
}

/* ─────────── Секции навигации для полного Меню-Лаунчера ─────────── */
const SECTIONS = [
  { view: 'dashboard', idx: '00', title: 'Командный центр', sub: 'Главный пульт и сводка', icon: 'dash' },
  { view: 'search', idx: 'S', title: 'Поиск OSINT', sub: '180+ источников и скан', icon: 'search' },
  { view: 'cases', idx: 'CS', title: 'Дела и Расследования', sub: 'Убийства и забытые истории', icon: 'target', countType: 'case' },
  { view: 'geolocation', idx: '03', title: 'Карта 2D', sub: 'Дома, круги, пеленг, камеры', icon: 'geo', countType: 'geo' },
  { view: 'people', idx: '01', title: 'Персоны', sub: 'Люди, контакты и профили', icon: 'person', countType: 'person' },
  { view: 'organizations', idx: '02', title: 'Организации', sub: 'Компании, домены и ИНН', icon: 'org', countType: 'org' },
  { view: 'images', idx: '04', title: 'Фото-лаборатория', sub: 'EXIF, GPS, ELA и поиск дублей', icon: 'image', countType: 'image' },
  { view: 'connections', idx: '06', title: 'Граф связей', sub: 'Паутина контактов и цепочки', icon: 'graph', countLinks: true },
  { view: 'sources', idx: '05', title: 'Источники', sub: 'Ссылки, архивы и улики', icon: 'source', countType: 'source' },
  { view: 'reports', idx: '07', title: 'Исследования', sub: 'Аналитические отчёты', icon: 'report', countType: 'report' },
  { view: 'tools', idx: 'T', title: 'Инструменты', sub: 'Декодеры ID, хеши, ФИО, URL', icon: 'tools' },
  { view: 'archive', idx: '09', title: 'Архив и Бэкап', sub: 'Шифрование .gebackup и ZIP', icon: 'archive' },
  { view: 'settings', idx: '⚙', title: 'Настройки', sub: 'Звук, приватность и ключи', icon: 'settings' }
];

/* ─────────── Геометрия и астрономия (офлайн, 0 внешних ключей) ─────────── */
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371.0088;
  const toR = Math.PI / 180;
  const dLat = (lat2 - lat1) * toR;
  const dLon = (lon2 - lon1) * toR;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * toR) * Math.cos(lat2 * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

function bearingDeg(lat1, lon1, lat2, lon2) {
  const toR = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * toR) * Math.cos(lat2 * toR);
  const x = Math.cos(lat1 * toR) * Math.sin(lat2 * toR) - Math.sin(lat1 * toR) * Math.cos(lat2 * toR) * Math.cos((lon2 - lon1) * toR);
  return ((Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
}

function compassRu(deg) {
  const dirs = ['С (север)', 'СВ (северо-восток)', 'В (восток)', 'ЮВ (юго-восток)', 'Ю (юг)', 'ЮЗ (юго-запад)', 'З (запад)', 'СЗ (северо-запад)'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

function calcSunPosition(date, lat, lon) {
  const rad = Math.PI / 180;
  const dayMs = 86400000;
  const J1970 = 2440588, J2000 = 2451545;
  const d = date.valueOf() / dayMs - 0.5 + J1970 - J2000;
  const e = rad * 23.4397;
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const P = rad * 102.9372;
  const L = M + C + P + Math.PI;
  const dec = Math.asin(Math.sin(0) * Math.cos(e) + Math.cos(0) * Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.sin(L) * Math.cos(e), Math.cos(L));
  const lw = rad * -lon;
  const phi = rad * lat;
  const H = (rad * (280.16 + 360.9856235 * d) - lw) - ra;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) + Math.PI;
  return {
    altDeg: +(alt / rad).toFixed(2),
    azDeg: +(((az / rad) + 360) % 360).toFixed(1),
    shadowAzDeg: +((((az / rad) + 180) % 360)).toFixed(1)
  };
}

async function geocodeAddress(query) {
  const q = String(query || '').trim();
  if (!q) return null;
  const cm = q.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (cm && Math.abs(+cm[1]) <= 90 && Math.abs(+cm[2]) <= 180) {
    return { lat: +cm[1], lon: +cm[2], label: `${(+cm[1]).toFixed(5)}, ${(+cm[2]).toFixed(5)}` };
  }
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=ru&q=${encodeURIComponent(q)}`);
    if (r.ok) {
      const a = await r.json();
      if (a && a[0]) return { lat: +a[0].lat, lon: +a[0].lon, label: a[0].display_name.split(',').slice(0, 3).join(', ') };
    }
  } catch (_) {}
  try {
    const r2 = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1`);
    if (r2.ok) {
      const d2 = await r2.json();
      const f = d2.features && d2.features[0];
      if (f && f.geometry) {
        const p = f.properties || {};
        return { lat: +f.geometry.coordinates[1], lon: +f.geometry.coordinates[0], label: [p.city || p.name, p.street, p.housenumber].filter(Boolean).join(', ') || q };
      }
    }
  } catch (_) {}
  return null;
}

/* ─────────── Умный разбор сырого текста (Полевой Перехватчик) ─────────── */
function parseInterceptText(raw) {
  const txt = String(raw || '');
  const found = [];
  const seen = new Set();
  const add = (kind, label, val, extra = '') => {
    const key = kind + ':' + val.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ kind, label, val, extra });
  };

  // Координаты
  const coordRe = /(-?\d{1,2}\.\d{4,8})\s*[,;]\s*(-?\d{1,3}\.\d{4,8})/g;
  let m;
  while ((m = coordRe.exec(txt)) !== null) {
    const la = +m[1], lo = +m[2];
    if (Math.abs(la) <= 90 && Math.abs(lo) <= 180) add('coords', 'Координаты', `${la}, ${lo}`, 'Точка на карте / 3D');
  }

  // Ссылки
  const urlRe = /https?:\/\/[^\s<>"')]+/gi;
  while ((m = urlRe.exec(txt)) !== null) {
    const clean = m[0].replace(/[.,;:!?]+$/, '');
    add('url', 'Ссылка', clean, '');
  }

  // Email
  const mailRe = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,12}\b/g;
  while ((m = mailRe.exec(txt)) !== null) {
    add('email', 'Почта Email', m[0], 'Контакт');
  }

  // IPv4 (извлекаем до телефонов, чтобы IP с точками не определялся как телефон)
  const ipSet = new Set();
  const ipRe = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
  while ((m = ipRe.exec(txt)) !== null) {
    ipSet.add(m[0]);
    add('ip', 'IP-адрес', m[0], 'Сетевой узел');
  }

  // Телефоны
  const phoneRe = /(?:\+?\d[\d\s()-]{8,16}\d)/g;
  while ((m = phoneRe.exec(txt)) !== null) {
    const rawM = m[0].trim();
    if (ipSet.has(rawM)) continue;
    const digits = rawM.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15) {
      let hint = '';
      if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) {
        const def = digits.slice(1, 4);
        hint = /^9(1|8)/.test(def) ? 'РФ · МТС' : /^9(2|3)/.test(def) ? 'РФ · МегаФон' : /^9(03|05|06|09|6)/.test(def) ? 'РФ · Билайн' : /^9(00|01|02|04|08|5|77|9)/.test(def) ? 'РФ · Tele2 / Yota / Т-Мобайл' : 'РФ / Казахстан';
      } else if (digits.startsWith('375')) hint = 'Беларусь';
      else if (digits.startsWith('380')) hint = 'Украина';
      else if (digits.startsWith('998')) hint = 'Узбекистан';
      else if (digits.startsWith('33')) hint = 'Франция';
      else if (digits.startsWith('49')) hint = 'Германия';
      else if (digits.startsWith('1')) hint = 'США / Канада';
      const norm = (digits.length === 11 && digits[0] === '8') ? '+7' + digits.slice(1) : ('+' + digits);
      add('phone', 'Телефон', norm, hint);
    }
  }

  // Никнеймы @handle (не внутри email)
  const nickRe = /(?:^|[\s(])@([a-zA-Z0-9_]{3,32})\b/g;
  while ((m = nickRe.exec(txt)) !== null) {
    add('nick', 'Никнейм', '@' + m[1], 'Профиль соцсетей / Telegram');
  }

  // Домены (не попавшие как email)
  const domRe = /\b(?:[a-zA-Z0-9-]+\.)+(?:ru|рф|su|com|org|net|io|me|info|biz|co|app|dev|xyz|ua|by|kz|gg|tv)\b/gi;
  while ((m = domRe.exec(txt)) !== null) {
    const idx = m.index;
    if (idx > 0 && txt[idx - 1] === '@') continue;
    add('domain', 'Домен', m[0].toLowerCase(), 'Сайт / DNS');
  }

  // Время ЧЧ:ММ и даты
  const timeRe = /\b([01]?\d|2[0-3]):([0-5]\d)\b/g;
  while ((m = timeRe.exec(txt)) !== null) {
    add('time', 'Отметка времени', m[0], 'Для хронологии дела');
  }

  // ИНН (10 или 12 цифр) / ОГРН (13 цифр)
  const numRe = /\b(\d{10}|\d{12}|\d{13})\b/g;
  while ((m = numRe.exec(txt)) !== null) {
    const v = m[1];
    if (v.length === 13) add('id', 'ОГРН (13 цифр)', v, 'Юрлицо РФ');
    else add('id', `ИНН (${v.length} цифр)`, v, v.length === 10 ? 'Юрлицо РФ' : 'Физлицо / ИП');
  }

  return found;
}

/* ─────────── Инъекция стилей v6.0 Оперативного Комплекса ─────────── */
function injectOpsStyles() {
  if ($('#ge-ops6-css')) return;
  const st = document.createElement('style');
  st.id = 'ge-ops6-css';
  st.textContent = `
/* Модальная шторка Оперативного Комплекса (Лаунчер, Перехватчик, Калькулятор, Сравнение) */
.ge-ops-ov{position:fixed;inset:0;z-index:98000;background:rgba(3,3,5,.76);backdrop-filter:blur(14px);display:none;align-items:center;justify-content:center;padding:18px;font-family:'IBM Plex Sans',Segoe UI,sans-serif;color:#f3f3f6;-webkit-tap-highlight-color:transparent}
.ge-ops-ov.open{display:flex;animation:geOpsFade .18s ease both}
@keyframes geOpsFade{from{opacity:0}to{opacity:1}}
.ge-ops-box{width:min(940px,100%);max-height:min(88vh,860px);background:linear-gradient(170deg,rgba(18,18,24,.98),rgba(9,9,13,.99));border:1px solid rgba(255,255,255,.13);border-radius:16px;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 28px 80px rgba(0,0,0,.9);display:flex;flex-direction:column;overflow:hidden}
.ge-ops-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 18px;border-bottom:1px solid rgba(255,255,255,.09);background:rgba(12,12,17,.9)}
.ge-ops-head h3{margin:0;font:600 16px/1.25 'IBM Plex Sans',sans-serif;color:#fff;display:flex;align-items:center;gap:9px}
.ge-ops-head h3 i{font-style:normal;color:#e2232e}
.ge-ops-x{width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.04);color:#d0d0da;font-size:20px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;transition:all .16s}
.ge-ops-x:hover{border-color:#e2232e;background:rgba(226,35,46,.22);color:#fff}
.ge-ops-body{flex:1;overflow-y:auto;padding:16px 18px 22px;-webkit-overflow-scrolling:touch}

/* Сетка полного Меню-Лаунчера */
.hub-search{width:100%;height:44px;border-radius:11px;border:1px solid rgba(255,255,255,.15);background:#0c0c11;color:#fff;padding:0 14px;font:15px 'IBM Plex Sans',sans-serif;margin-bottom:14px}
.hub-search:focus{outline:none;border-color:#e2232e;box-shadow:0 0 0 3px rgba(226,35,46,.18)}
.hub-lbl{font:600 10.5px/1 'JetBrains Mono',monospace;letter-spacing:.14em;color:#e2232e;text-transform:uppercase;margin:14px 0 9px}
.hub-lbl:first-of-type{margin-top:2px}
.hub-hero-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:9px}
.hub-hero-btn{text-align:left;padding:13px 14px;border-radius:12px;border:1px solid rgba(226,35,46,.42);background:linear-gradient(155deg,rgba(139,0,0,.25),rgba(14,14,19,.95));color:#fff;cursor:pointer;display:flex;flex-direction:column;gap:4px;transition:all .16s}
.hub-hero-btn:hover{border-color:#e2232e;transform:translateY(-1px);box-shadow:0 10px 26px rgba(226,35,46,.2)}
.hub-hero-btn b{font:600 14px/1.25 'IBM Plex Sans',sans-serif;color:#fff}
.hub-hero-btn span{font:400 12px/1.35 'IBM Plex Sans',sans-serif;color:#b8b8c4}

.hub-sec-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:8px}
.hub-sec-tile{text-align:left;padding:11px 13px;border-radius:11px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.025);color:#e6e6ee;cursor:pointer;display:flex;align-items:center;gap:11px;transition:all .16s}
.hub-sec-tile:hover,.hub-sec-tile.active{border-color:#e2232e;background:rgba(226,35,46,.14);color:#fff}
.hub-sec-ico{width:36px;height:36px;border-radius:9px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:#e2232e}
.hub-sec-ico svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.hub-sec-txt{min-width:0;flex:1}
.hub-sec-txt b{display:block;font:600 13.5px/1.2 'IBM Plex Sans',sans-serif;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hub-sec-txt small{display:block;font:400 11.5px/1.25 'IBM Plex Sans',sans-serif;color:#9494a2;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hub-cnt{padding:2px 7px;border-radius:99px;background:rgba(255,255,255,.07);font:600 10.5px/1.3 'JetBrains Mono',monospace;color:#d6d6e0;flex-shrink:0}

.hub-toggles{display:flex;flex-wrap:wrap;gap:7px}
.hub-tgl{height:38px;padding:0 13px;border-radius:10px;border:1px solid rgba(255,255,255,.13);background:#121218;color:#dcdce6;font:500 12.5px 'IBM Plex Sans',sans-serif;cursor:pointer;display:inline-flex;align-items:center;gap:7px;transition:all .15s}
.hub-tgl:hover{border-color:#e2232e;color:#fff}
.hub-tgl.on{border-color:#e2232e;background:rgba(226,35,46,.24);color:#fff}

/* Полевой Перехватчик и Калькулятор Алиби */
.ops-split{display:grid;grid-template-columns:1.08fr .92fr;gap:14px;align-items:start}
.ops-pane{background:rgba(255,255,255,.022);border:1px solid rgba(255,255,255,.1);border-radius:13px;padding:14px}
.ops-pane h4{margin:0 0 10px;font:600 12px/1.3 'JetBrains Mono',monospace;letter-spacing:.08em;color:#e4e4ee;text-transform:uppercase;display:flex;align-items:center;justify-content:space-between;gap:8px}
.ops-found-list{display:flex;flex-direction:column;gap:7px;max-height:390px;overflow-y:auto}
.ops-hit{padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.11);background:#0d0d13;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ops-hit-tag{font:600 9.5px/1 'JetBrains Mono',monospace;color:#ff858d;text-transform:uppercase;letter-spacing:.08em}
.ops-hit-val{font:600 13.5px/1.3 'JetBrains Mono',monospace;color:#fff;word-break:break-all;margin-top:3px}
.ops-hit-sub{font:11.5px 'IBM Plex Sans',sans-serif;color:#9494a2;margin-top:2px}
.ops-hit-acts{display:flex;gap:5px;flex-wrap:wrap}

.ops-verdict{padding:13px 15px;border-radius:12px;border-left:4px solid #e2232e;background:rgba(139,0,0,.18);margin-top:12px}
.ops-verdict.ok{border-left-color:#f3f3f5;background:rgba(255,255,255,.06)}
.ops-verdict b{display:block;font:700 14px/1.3 'IBM Plex Sans',sans-serif;color:#fff;margin-bottom:4px}
.ops-speed-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;margin-top:10px}
.ops-speed-card{padding:10px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.11);background:#0d0d13}
.ops-speed-card.pass{border-color:rgba(255,255,255,.34)}
.ops-speed-card.fail{opacity:.58;border-color:rgba(226,35,46,.35)}
.ops-speed-card small{display:block;font:11.5px 'IBM Plex Sans',sans-serif;color:#9e9eac}
.ops-speed-card b{display:block;font:600 16px/1.3 'JetBrains Mono',monospace;color:#fff;margin-top:3px}

/* Рабочий стол следователя на Главном экране (Закреплённые цели и быстрые утилиты) */
.ge-desk-bar{margin-bottom:18px;padding:14px 16px;border-radius:13px;border:1px solid rgba(255,255,255,.09);background:linear-gradient(165deg,rgba(18,18,24,.9),rgba(10,10,14,.94));box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 10px 28px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:11px}
.ge-desk-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ge-desk-title{font:600 11.5px/1 'JetBrains Mono',monospace;letter-spacing:.12em;color:#e4e4ec;text-transform:uppercase;display:inline-flex;align-items:center;gap:8px}
.ge-desk-title i{width:7px;height:7px;border-radius:50%;background:#e2232e;box-shadow:0 0 10px #e2232e;display:inline-block}
.ge-desk-tools{display:flex;flex-wrap:wrap;gap:6px}
.ge-pin-strip{display:flex;gap:7px;flex-wrap:wrap;align-items:center}
.ge-pin-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:9px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.03);color:#f0f0f5;font:500 12.5px/1.2 'IBM Plex Sans',sans-serif;cursor:pointer;transition:all .15s}
.ge-pin-pill:hover{border-color:#e2232e;background:rgba(226,35,46,.16);color:#fff}
.ge-pin-pill small{font:600 9.5px/1 'JetBrains Mono',monospace;color:#e2232e;text-transform:uppercase}
.ge-pin-pill .unpin{opacity:.55;margin-left:2px;font-size:14px;line-height:1}
.ge-pin-pill .unpin:hover{opacity:1;color:#ff6b72}

@media(max-width:860px){
  .ge-ops-ov{align-items:flex-end;padding:0}
  .ge-ops-box{width:100%;max-height:90vh;border-radius:20px 20px 0 0;border-left:0;border-right:0;border-bottom:0;padding-bottom:env(safe-area-inset-bottom)}
  .ops-split{grid-template-columns:1fr}
  .hub-sec-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .hub-hero-grid{grid-template-columns:1fr 1fr}
}
@media(max-width:480px){
  .hub-sec-grid{grid-template-columns:1fr}
  .hub-hero-grid{grid-template-columns:1fr}
}
`;
  document.head.appendChild(st);
}

function ensureOverlay() {
  injectOpsStyles();
  let ov = $('#ge-ops-ov');
  if (ov) return ov;
  ov = document.createElement('div');
  ov.id = 'ge-ops-ov';
  ov.className = 'ge-ops-ov';
  ov.addEventListener('click', e => {
    if (e.target === ov) closeOverlay();
  });
  document.body.appendChild(ov);
  return ov;
}

function closeOverlay() {
  const ov = $('#ge-ops-ov');
  if (ov) ov.classList.remove('open');
  const mobBtn = $('#mob-menu-btn');
  if (mobBtn) mobBtn.classList.remove('active');
}

/* ═══════════════════════════════════════════════════════════════
   1. ЛАУНЧЕР «ВСЕ РАЗДЕЛЫ И ОПЕРАТИВНЫЙ ПУЛЬТ» (работающее Меню!)
   ═══════════════════════════════════════════════════════════════ */
function openHub() {
  document.body.classList.remove('nav-open');
  const ov = ensureOverlay();
  const mobBtn = $('#mob-menu-btn');
  if (mobBtn) mobBtn.classList.add('active');

  const db = window.GE && GE.db;
  const secOn = document.body.classList.contains('secure');
  const ostOn = window.GE && GE.audio && GE.audio.isPlaying && GE.audio.isPlaying();
  const atm = window.GE && GE.audio && GE.audio.atm ? GE.audio.atm() : {};

  ov.innerHTML = `
    <div class="ge-ops-box" role="dialog" aria-label="Все разделы и инструменты">
      <div class="ge-ops-head">
        <h3><i>⊞</i> Меню разделов и Оперативный пульт</h3>
        <button type="button" class="ge-ops-x" id="ge-ops-close" aria-label="Закрыть">×</button>
      </div>
      <div class="ge-ops-body">
        <input type="search" class="hub-search" id="hub-filter" placeholder="Быстрый фильтр разделов и модулей…" autocomplete="off">

        <div class="hub-lbl">Оперативные модули</div>
        <div class="hub-hero-grid">
          <button type="button" class="hub-hero-btn" data-hub-act="dossier">
            <b>🎯 Единое досье в 1 клик</b>
            <span>Сквозной скан почты, телефона, ника, открытая база инцидентов и след</span>
          </button>
          <button type="button" class="hub-hero-btn" data-hub-act="localdb">
            <b>📂 Мои таблицы (CSV/TXT)</b>
            <span>Мгновенный поиск по вашим локальным файлам без отправки в сеть</span>
          </button>
          <button type="button" class="hub-hero-btn" data-hub-act="3d">
            <b>◉ 3D-Земля и Улицы</b>
            <span>Дома в 3D до номера, прогулка по дворам, камеры и панорамы 360°</span>
          </button>
          <button type="button" class="hub-hero-btn" data-hub-act="cases">
            <b>🕵️ Штаб расследований</b>
            <span>Стена с нитями, матрица алиби, проигрыватель двора и 3D-улица</span>
          </button>
          <button type="button" class="hub-hero-btn" data-hub-act="capture">
            <b>⚡ Перехват текста и Блокнот</b>
            <span>Вставьте переписку или пост — автоматический сбор телефонов, ников и координат</span>
          </button>
          <button type="button" class="hub-hero-btn" data-hub-act="chrono">
            <b>🧭 Проверка Алиби и Теней</b>
            <span>Расчёт времени маршрута подозреваемого и освещённости по солнцу</span>
          </button>
        </div>

        <div class="hub-lbl">Быстрые действия в 1 касание</div>
        <div class="hub-toggles">
          <button type="button" class="hub-tgl" data-hub-act="lock">🔒 Блокировка пин-кодом</button>
          <button type="button" class="hub-tgl ${document.body.classList.contains('oled-pure') ? 'on' : ''}" data-hub-act="oled">🌑 Чистый чёрный OLED: ${document.body.classList.contains('oled-pure') ? 'ВКЛ' : 'ВЫКЛ'}</button>
          <button type="button" class="hub-tgl" data-hub-act="compare">⇄ Сравнить 2 досье</button>
          <button type="button" class="hub-tgl ${secOn ? 'on' : ''}" id="hub-tgl-sec">👁 Скрытие имён: ${secOn ? 'ВКЛ' : 'ВЫКЛ'}</button>
          <button type="button" class="hub-tgl ${ostOn ? 'on' : ''}" id="hub-tgl-ost">♫ Саундтрек: ${ostOn ? 'ВКЛ' : 'ВЫКЛ'}</button>
          <button type="button" class="hub-tgl ${atm.rain ? 'on' : ''}" id="hub-tgl-rain">🌧 Дождь: ${atm.rain ? 'ВКЛ' : 'ВЫКЛ'}</button>
          <button type="button" class="hub-tgl" data-hub-act="backup">💾 Скачать бэкап JSON</button>
          <button type="button" class="hub-tgl" data-hub-act="palette">⌕ Глобальный поиск</button>
        </div>

        <div class="hub-lbl">Все разделы системы (13)</div>
        <div class="hub-sec-grid" id="hub-sec-grid">
          ${SECTIONS.map(s => {
            let cnt = '';
            if (db && s.countType) cnt = db.byType(s.countType).length;
            else if (db && s.countLinks) cnt = (db.edges ? db.edges().length : '');
            const active = window.GE && GE.currentView === s.view;
            return `
              <button type="button" class="hub-sec-tile ${active ? 'active' : ''}" data-hub-go="${s.view}" data-hub-kw="${esc((s.title + ' ' + s.sub).toLowerCase())}">
                <span class="hub-sec-ico"><svg viewBox="0 0 24 24"><use href="#i-${s.icon}"/></svg></span>
                <span class="hub-sec-txt">
                  <b>${esc(s.title)}</b>
                  <small>${esc(s.sub)}</small>
                </span>
                ${cnt !== '' ? `<span class="hub-cnt">${cnt}</span>` : ''}
              </button>`;
          }).join('')}
        </div>
      </div>
    </div>`;

  ov.classList.add('open');
  $('#ge-ops-close', ov).onclick = closeOverlay;

  const flt = $('#hub-filter', ov);
  flt.oninput = () => {
    const q = flt.value.trim().toLowerCase();
    $$('[data-hub-go]', ov).forEach(el => {
      el.style.display = (!q || el.dataset.hubKw.includes(q)) ? '' : 'none';
    });
  };

  $$('[data-hub-go]', ov).forEach(btn => {
    btn.onclick = () => {
      const target = btn.dataset.hubGo;
      closeOverlay();
      location.hash = '#/' + target;
    };
  });

  $$('[data-hub-act]', ov).forEach(btn => {
    btn.onclick = () => {
      const a = btn.dataset.hubAct;
      if (a === '3d') { closeOverlay(); if (window.GE3D) window.GE3D.open(); }
      else if (a === 'dossier') { closeOverlay(); if (window.GENexus) window.GENexus.openDossierHub(); else location.hash = '#/search'; }
      else if (a === 'localdb') { closeOverlay(); if (window.GENexus) window.GENexus.openLocalDb(); else location.hash = '#/search'; }
      else if (a === 'lock') { closeOverlay(); if (window.GENexus) window.GENexus.lockNow(); }
      else if (a === 'oled') { if (window.GENexus) window.GENexus.toggleOledMode(); openHub(); }
      else if (a === 'cases') {
        closeOverlay();
        const cases = window.GE && GE.db ? GE.db.byType('case') : [];
        if (cases.length && window.GECaseStudio) window.GECaseStudio.open(cases[0].id);
        else location.hash = '#/cases';
      }
      else if (a === 'capture') openCapture();
      else if (a === 'chrono') openChronoGeo();
      else if (a === 'compare') openComparator();
      else if (a === 'palette') { closeOverlay(); $('#cmd-trigger')?.click(); }
      else if (a === 'backup') {
        closeOverlay();
        if (window.GE && GE.DB && GE.download) {
          GE.download(`godeye-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(GE.DB, null, 2), 'application/json');
          GE.toast('Резервная копия базы сохранена');
        }
      }
    };
  });

  $('#hub-tgl-sec', ov).onclick = () => {
    const next = !document.body.classList.contains('secure');
    document.body.classList.toggle('secure', next);
    if (window.GE && GE.settings) { GE.settings.secure = next; if (GE.saveSettings) GE.saveSettings(); }
    openHub();
  };
  $('#hub-tgl-ost', ov).onclick = () => {
    if (window.GE && GE.audio) GE.audio.toggleOst();
    setTimeout(openHub, 60);
  };
  $('#hub-tgl-rain', ov).onclick = () => {
    if (window.GE && GE.audio && GE.audio.setAtm) {
      const cur = GE.audio.atm();
      GE.audio.setAtm('rain', !cur.rain);
      setTimeout(openHub, 60);
    }
  };
}

/* ═══════════════════════════════════════════════════════════════
   2. ⚡ ПОЛЕВОЙ ПЕРЕХВАТЧИК ТЕКСТА И БЛОКНОТ ОПЕРАТИВНИКА
   ═══════════════════════════════════════════════════════════════ */
function openCapture(prefill) {
  const ov = ensureOverlay();
  const savedScratch = prefill != null ? String(prefill) : readScratch();
  const cases = (window.GE && GE.db) ? GE.db.byType('case') : [];

  ov.innerHTML = `
    <div class="ge-ops-box" role="dialog" aria-label="Полевой перехватчик и блокнот">
      <div class="ge-ops-head">
        <h3><i>⚡</i> Полевой перехватчик текста и Блокнот</h3>
        <button type="button" class="ge-ops-x" id="ge-ops-close" aria-label="Закрыть">×</button>
      </div>
      <div class="ge-ops-body">
        <div class="ops-split">
          <div class="ops-pane">
            <h4>
              <span>Текст, переписка или полевые заметки</span>
              <span class="mono" style="font-size:10px;color:#9494a2">АВТОСОХРАНЕНИЕ</span>
            </h4>
            <textarea class="textarea" id="cap-in" style="min-height:215px" placeholder="Вставьте сюда пересланное сообщение, показания свидетеля, пост, лог, список номеров, ссылок или координат — система мгновенно выделит все зацепки…">${esc(savedScratch)}</textarea>
            <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
              <button type="button" class="btn btn-sm btn-primary" id="cap-paste">📋 Вставить из буфера</button>
              <button type="button" class="btn btn-sm" id="cap-sample">Пример сводки</button>
              <button type="button" class="btn btn-sm" id="cap-save-note">+ Сохранить как отчёт</button>
              <button type="button" class="btn btn-sm btn-ghost" id="cap-clear">Очистить</button>
            </div>
          </div>

          <div class="ops-pane">
            <h4>
              <span>Извлечённые зацепки (<b id="cap-cnt">0</b>)</span>
              ${cases.length ? `<select class="select" id="cap-case" style="width:auto;max-width:190px;min-height:30px;padding:3px 8px;font-size:11.5px">${cases.map(c => `<option value="${esc(c.id)}">Дело: ${esc(c.title.slice(0, 22))}</option>`).join('')}</select>` : ''}
            </h4>
            <div class="ops-found-list" id="cap-out"></div>
          </div>
        </div>
      </div>
    </div>`;

  ov.classList.add('open');
  $('#ge-ops-close', ov).onclick = closeOverlay;

  const inp = $('#cap-in', ov);
  const out = $('#cap-out', ov);
  const cntEl = $('#cap-cnt', ov);

  const renderHits = () => {
    writeScratch(inp.value);
    const hits = parseInterceptText(inp.value);
    cntEl.textContent = String(hits.length);
    if (!hits.length) {
      out.innerHTML = '<div class="muted" style="font-size:13px;padding:8px 2px">Пока ничего не найдено. Введите или вставьте текст с телефонами, @никами, ссылками, почтой, IP, временем или координатами.</div>';
      return;
    }
    out.innerHTML = hits.map((h, i) => `
      <div class="ops-hit" data-hit-idx="${i}">
        <div style="min-width:0;flex:1">
          <div class="ops-hit-tag">${esc(h.label)}</div>
          <div class="ops-hit-val">${esc(h.val)}</div>
          ${h.extra ? `<div class="ops-hit-sub">${esc(h.extra)}</div>` : ''}
        </div>
        <div class="ops-hit-acts">
          ${h.kind === 'coords' ? `<button type="button" class="btn btn-sm btn-primary" data-hact="3d" data-val="${esc(h.val)}">◉ 3D</button><button type="button" class="btn btn-sm" data-hact="2d" data-val="${esc(h.val)}">⌖ 2D</button>` : `<button type="button" class="btn btn-sm btn-primary" data-hact="scan" data-val="${esc(h.val)}">🔍 Скан</button>`}
          <button type="button" class="btn btn-sm" data-hact="save" data-kind="${esc(h.kind)}" data-val="${esc(h.val)}" data-extra="${esc(h.extra)}">+ В базу</button>
          ${cases.length ? `<button type="button" class="btn btn-sm" data-hact="case" data-label="${esc(h.label)}" data-val="${esc(h.val)}">🕵️ В дело</button>` : ''}
        </div>
      </div>`).join('');

    $$('[data-hact]', out).forEach(b => {
      b.onclick = () => {
        const act = b.dataset.hact;
        const val = b.dataset.val;
        if (act === 'scan') {
          closeOverlay();
          location.hash = `#/search?q=${encodeURIComponent(val)}`;
        } else if (act === '3d') {
          const [la, lo] = val.split(',').map(Number);
          closeOverlay();
          if (window.GE3D) window.GE3D.openStreet(la, lo, 'Перехваченная точка');
        } else if (act === '2d') {
          const [la, lo] = val.split(',').map(Number);
          closeOverlay();
          location.hash = '#/geolocation';
          setTimeout(() => {
            if (window.GE && GE.geo) {
              GE.geo.ensure();
              if (GE.geo.map) GE.geo.map.setView([la, lo], 18);
              if (GE.geo.pick) GE.geo.pick(la, lo, 'Перехваченная точка');
            }
          }, 120);
        } else if (act === 'save' && window.GE && GE.db) {
          const k = b.dataset.kind;
          if (k === 'coords') {
            const [la, lo] = val.split(',').map(Number);
            GE.db.add('geo', { title: `Точка ${val}`, lat: la, lon: lo, notes: 'Извлечено в Полевом перехватчике', reliability: 'C', credibility: '3' });
          } else if (k === 'phone' || k === 'nick' || k === 'email') {
            GE.db.add('person', { title: val, handles: k === 'nick' ? [val] : [], email: k === 'email' ? val : '', phone: k === 'phone' ? val : '', notes: b.dataset.extra || 'Извлечено из текста', reliability: 'C', credibility: '3' });
          } else {
            GE.db.add('source', { title: val, url: k === 'url' ? val : '', kind: b.dataset.extra || 'Перехват', notes: 'Извлечено в Полевом перехватчике', reliability: 'C', credibility: '3' });
          }
          GE.toast(`Сохранено в базу: ${val}`);
        } else if (act === 'case' && window.GE && GE.db) {
          const cid = $('#cap-case', ov)?.value;
          const rec = cid && GE.db.get(cid);
          if (rec) {
            const line = `[ПЕРЕХВАТ] ${b.dataset.label}: ${val}`;
            const nextEv = (rec.evidence ? rec.evidence + '\n' : '') + line;
            GE.db.update(rec.id, { evidence: nextEv });
            GE.toast(`Добавлено в улики дела «${rec.title}»`);
          }
        }
      };
    });
  };

  inp.addEventListener('input', renderHits);
  renderHits();

  $('#cap-paste', ov).onclick = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        inp.value = (inp.value ? inp.value + '\n' : '') + clip;
        renderHits();
      } else GE.toast('Буфер обмена пуст', { type: 'warn' });
    } catch (_) {
      inp.focus();
      GE.toast('Удерживайте палец в поле ввода и нажмите «Вставить»', { type: 'warn' });
    }
  };

  $('#cap-sample', ov).onclick = () => {
    inp.value = 'Свидетель видел машину у причала в 22:18 (координаты 59.90742, 30.27815). Звонок поступил с +7 (916) 482-19-04, аккаунт в мессенджере @sever_port_spb, почта disp@nord-cargo.ru, сервер камер 185.220.101.42.';
    renderHits();
  };

  $('#cap-save-note', ov).onclick = () => {
    const t = inp.value.trim();
    if (!t) return GE.toast('Поле заметки пусто', { type: 'warn' });
    if (window.GE && GE.db) {
      const r = GE.db.add('report', {
        title: 'Полевая сводка · ' + new Date().toLocaleString('ru-RU'),
        body: t,
        tags: ['перехват', 'блокнот']
      });
      GE.toast('Сохранено в раздел «Исследования»');
      closeOverlay();
      GE.openRecord(r.id);
    }
  };

  $('#cap-clear', ov).onclick = () => {
    inp.value = '';
    renderHits();
  };
}

/* ═══════════════════════════════════════════════════════════════
   3. 🧭 КАЛЬКУЛЯТОР АЛИБИ, МАРШРУТА И СОЛНЦА / ТЕНЕЙ
   ═══════════════════════════════════════════════════════════════ */
function openChronoGeo() {
  const ov = ensureOverlay();
  const nowIso = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const cases = (window.GE && GE.db) ? GE.db.byType('case') : [];

  ov.innerHTML = `
    <div class="ge-ops-box" role="dialog" aria-label="Проверка алиби, маршрута и освещённости">
      <div class="ge-ops-head">
        <h3><i>🧭</i> Проверка Алиби по Времени и Расчёт Освещённости / Теней</h3>
        <button type="button" class="ge-ops-x" id="ge-ops-close" aria-label="Закрыть">×</button>
      </div>
      <div class="ge-ops-body">
        <div class="ops-split">
          <div class="ops-pane">
            <h4>1. Успел ли фигурант? (Маршрут А → Б)</h4>
            <div class="stack" style="gap:9px">
              <label class="field"><span>Точка А (адрес с домом или координаты, где видели сначала)</span>
                <input class="input" id="cg-a" placeholder="например: Санкт-Петербург, Стачек 47  или  59.9074, 30.2781">
              </label>
              <label class="field"><span>Точка Б (место события / адрес алиби)</span>
                <input class="input" id="cg-b" placeholder="например: Санкт-Петербург, Двинская 10  или  59.9142, 30.2518">
              </label>
              <div class="form-grid">
                <label class="field"><span>Запас времени (минут)</span>
                  <input class="input mono" type="number" id="cg-mins" value="12" min="1" max="1440">
                </label>
                <label class="field"><span>Тип местности</span>
                  <select class="select" id="cg-detour">
                    <option value="1.32">Городские кварталы и дворы (×1.32)</option>
                    <option value="1.18">Прямые улицы / посёлок (×1.18)</option>
                    <option value="1.48">Сложный рельеф / мосты / реки (×1.48)</option>
                    <option value="1.0">По прямой (×1.00)</option>
                  </select>
                </label>
              </div>
              <div class="row" style="gap:7px;flex-wrap:wrap">
                <button type="button" class="btn btn-primary" id="cg-calc-route">Рассчитать алиби</button>
                <button type="button" class="btn btn-sm" id="cg-demo-route">Подставить пример</button>
              </div>
              <div id="cg-route-out"></div>
            </div>
          </div>

          <div class="ops-pane">
            <h4>2. Было темно или светло? (Солнце и длина тени)</h4>
            <div class="stack" style="gap:9px">
              <label class="field"><span>Место съёмки фото или показаний свидетеля</span>
                <input class="input" id="cg-sun-loc" placeholder="Город, улица, дом или координаты…">
              </label>
              <div class="form-grid">
                <label class="field"><span>Точная дата и время</span>
                  <input class="input mono" type="datetime-local" id="cg-sun-dt" value="${nowIso}">
                </label>
                <label class="field"><span>Высота объекта / рост, см</span>
                  <input class="input mono" type="number" id="cg-sun-h" value="175" min="10" max="10000">
                </label>
              </div>
              <button type="button" class="btn btn-primary" id="cg-calc-sun">Проверить освещённость и тень</button>
              <div id="cg-sun-out"><div class="muted" style="font-size:12.5px">Позволяет проверить слова свидетеля («я разглядел лицо без фонарей») и определить время съёмки фотографии по направлению и длине тени.</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>`;

  ov.classList.add('open');
  $('#ge-ops-close', ov).onclick = closeOverlay;

  $('#cg-demo-route', ov).onclick = () => {
    $('#cg-a', ov).value = '59.90742, 30.27815';
    $('#cg-b', ov).value = '59.92850, 30.31240';
    $('#cg-mins', ov).value = '9';
    $('#cg-calc-route', ov).click();
  };

  $('#cg-calc-route', ov).onclick = async () => {
    const out = $('#cg-route-out', ov);
    out.innerHTML = '<div class="muted">Геокодирую адреса и считаю маршрут…</div>';
    const [ptA, ptB] = await Promise.all([geocodeAddress($('#cg-a', ov).value), geocodeAddress($('#cg-b', ov).value)]);
    if (!ptA || !ptB) {
      out.innerHTML = '<div class="ops-verdict"><b>Не удалось найти одну из точек</b>Укажите город и улицу подробнее или введите координаты через запятую.</div>';
      return;
    }
    const minsAvail = Math.max(0.5, +$('#cg-mins', ov).value || 10);
    const factor = +$('#cg-detour', ov).value || 1.32;
    const directKm = haversineKm(ptA.lat, ptA.lon, ptB.lat, ptB.lon);
    const roadKm = directKm * factor;
    const az = bearingDeg(ptA.lat, ptA.lon, ptB.lat, ptB.lon);
    const reqSpeedKmh = (roadKm / (minsAvail / 60));

    const modes = [
      { name: '🚶 Шагом (5 км/ч)', kmh: 5 },
      { name: '🏃 Бегом (11 км/ч)', kmh: 11 },
      { name: '🚲 Вело / самокат (20)', kmh: 20 },
      { name: '🚗 Авто в городе (36)', kmh: 36 }
    ].map(m => {
      const needMin = Math.max(0.2, +(roadKm / m.kmh * 60).toFixed(1));
      return Object.assign({}, m, { needMin, ok: needMin <= minsAvail });
    });

    let verdictTitle = '';
    let verdictText = '';
    let isOk = true;
    if (modes[0].ok) {
      verdictTitle = '✓ УСПЕВАЕТ ДАЖЕ ОБЫЧНЫМ ШАГОМ';
      verdictText = `Реальный путь ~${roadKm.toFixed(2)} км занимает пешком около ${modes[0].needMin} мин при запасе ${minsAvail} мин.`;
    } else if (modes[1].ok || modes[2].ok) {
      verdictTitle = '⚠ ПЕШКОМ НЕ УСПЕТЬ — ТОЛЬКО БЕГОМ ИЛИ НА КОЛЁСАХ';
      verdictText = `Шагом потребуется ${modes[0].needMin} мин (больше окна ${minsAvail} мин), но бегом (${modes[1].needMin} мин) или на самокате/авто добраться реально.`;
    } else if (modes[3].ok) {
      verdictTitle = '⚠ ВОЗМОЖНО ТОЛЬКО НА АВТОМОБИЛЕ БЕЗ ПРОБОК';
      verdictText = `Нужна средняя скорость не ниже ${reqSpeedKmh.toFixed(0)} км/ч на дистанции ~${roadKm.toFixed(2)} км.`;
    } else {
      isOk = false;
      verdictTitle = '✕ АЛИБИ ОПРОВЕРГНУТО: ФИЗИЧЕСКИ НЕВОЗМОЖНО УСПЕТЬ';
      verdictText = `Чтобы преодолеть ~${roadKm.toFixed(2)} км за ${minsAvail} мин, потребовалась бы средняя скорость ${reqSpeedKmh.toFixed(0)} км/ч по улицам!`;
    }

    out.innerHTML = `
      <div class="ops-verdict ${isOk ? 'ok' : ''}">
        <b>${esc(verdictTitle)}</b>
        <div style="font-size:12.5px;color:#dadadf">${esc(verdictText)}</div>
        <div class="mono" style="font-size:11px;color:#9e9eac;margin-top:6px">Прямая: ${directKm.toFixed(2)} км · По улицам: ~${roadKm.toFixed(2)} км · Направление: ${az.toFixed(0)}° ${compassRu(az)}</div>
      </div>
      <div class="ops-speed-grid">
        ${modes.map(m => `<div class="ops-speed-card ${m.ok ? 'pass' : 'fail'}"><small>${esc(m.name)}</small><b>${m.needMin} мин ${m.ok ? '✓' : '✕'}</b></div>`).join('')}
      </div>
      <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
        <button type="button" class="btn btn-sm btn-primary" id="cg-open-3d">◉ Показать обе точки в 3D</button>
        ${cases.length ? `<button type="button" class="btn btn-sm" id="cg-to-case">🕵️ Записать расчёт в активное Дело</button>` : ''}
      </div>`;

    $('#cg-open-3d', out).onclick = () => {
      closeOverlay();
      if (window.GE3D) {
        window.GE3D.plotPoints([
          { lat: ptA.lat, lon: ptA.lon, title: 'Точка А: ' + ptA.label },
          { lat: ptB.lat, lon: ptB.lon, title: 'Точка Б: ' + ptB.label }
        ], 'Проверка маршрута А → Б');
      }
    };
    const toCaseBtn = $('#cg-to-case', out);
    if (toCaseBtn) {
      toCaseBtn.onclick = () => {
        const rec = cases[0];
        const note = `[ПРОВЕРКА МАРШРУТА] ${ptA.label} → ${ptB.label}: ~${roadKm.toFixed(2)} км за окно ${minsAvail} мин — ${verdictTitle}`;
        GE.db.update(rec.id, { contradictions: (rec.contradictions ? rec.contradictions + '\n' : '') + note });
        GE.toast(`Расчёт добавлен в дело «${rec.title}»`);
      };
    }
  };

  $('#cg-calc-sun', ov).onclick = async () => {
    const out = $('#cg-sun-out', ov);
    const locStr = $('#cg-sun-loc', ov).value.trim() || $('#cg-a', ov).value.trim();
    if (!locStr) {
      out.innerHTML = '<div class="ops-verdict"><b>Укажите город, адрес или координаты</b></div>';
      return;
    }
    out.innerHTML = '<div class="muted">Вычисляю положение Солнца…</div>';
    const pt = await geocodeAddress(locStr);
    if (!pt) {
      out.innerHTML = '<div class="ops-verdict"><b>Адрес не найден</b>Попробуйте указать город и улицу или координаты.</div>';
      return;
    }
    const dtVal = $('#cg-sun-dt', ov).value;
    const dt = dtVal ? new Date(dtVal) : new Date();
    const objCm = Math.max(10, +$('#cg-sun-h', ov).value || 175);
    const sun = calcSunPosition(dt, pt.lat, pt.lon);

    let lightStage = '';
    let shadowInfo = '';
    if (sun.altDeg > 6) {
      lightStage = '☀ ПОЛНЫЙ СВЕТОВОЙ ДЕНЬ — отличная естественная видимость, чёткие тени';
    } else if (sun.altDeg > 0) {
      lightStage = '🌇 НИЗКОЕ СОЛНЦЕ (ВОСХОД / ЗАКАТ) — очень длинные контрастные тени, слепящий контровой свет';
    } else if (sun.altDeg >= -6) {
      lightStage = '🌆 ГРАЖДАНСКИЕ СУМЕРКИ — солнце за горизонтом, но лица и номера машин ещё различимы вблизи без фонарей';
    } else if (sun.altDeg >= -12) {
      lightStage = '🌃 НАВИГАЦИОННЫЕ СУМЕРКИ — темно, черты лица на расстоянии без уличных фонарей НЕ различимы';
    } else {
      lightStage = '🌑 ПОЛНАЯ АСТРОНОМИЧЕСКАЯ НОЧЬ — естественного света нет, видимость только от фонарей и фар';
    }

    if (sun.altDeg > 0.4) {
      const shadowM = (objCm / 100) / Math.tan(sun.altDeg * Math.PI / 180);
      shadowInfo = `Длина тени от объекта ${objCm} см: <b>${shadowM.toFixed(2)} м</b> · Тень падает на <b>${sun.shadowAzDeg}° (${compassRu(sun.shadowAzDeg)})</b>`;
    } else {
      shadowInfo = 'Солнечных теней нет (Солнце ниже линии горизонта).';
    }

    out.innerHTML = `
      <div class="ops-verdict ok">
        <b>${esc(lightStage)}</b>
        <div style="font-size:12.5px;color:#e4e4ec;margin-top:5px">${shadowInfo}</div>
        <div class="mono" style="font-size:11px;color:#9e9eac;margin-top:7px">Точка: ${esc(pt.label)} · Высота Солнца: ${sun.altDeg}° · Азимут Солнца: ${sun.azDeg}° (${compassRu(sun.azDeg)})</div>
      </div>`;
  };
}

/* ═══════════════════════════════════════════════════════════════
   4. ⇄ СРАВНЕНИЕ ДВУХ ДОСЬЕ БОК О БОК (поиск пересечений)
   ═══════════════════════════════════════════════════════════════ */
function openComparator(preA, preB) {
  if (!window.GE || !GE.db) return;
  const all = GE.db.all();
  const ov = ensureOverlay();

  ov.innerHTML = `
    <div class="ge-ops-box" role="dialog" aria-label="Сравнение двух карточек базы">
      <div class="ge-ops-head">
        <h3><i>⇄</i> Сравнение двух досье и поиск пересечений</h3>
        <button type="button" class="ge-ops-x" id="ge-ops-close" aria-label="Закрыть">×</button>
      </div>
      <div class="ge-ops-body">
        ${all.length < 2 ? '<div class="muted">В базе должно быть минимум 2 записи для сравнения.</div>' : `
          <div class="form-grid" style="margin-bottom:12px">
            <label class="field"><span>Объект А</span>
              <select class="select" id="cmp-a">${all.map((r, i) => `<option value="${esc(r.id)}" ${(preA ? r.id === preA : i === 0) ? 'selected' : ''}>[${esc(GE.TYPES[r.type]?.label || r.type)}] ${esc(r.title)}</option>`).join('')}</select>
            </label>
            <label class="field"><span>Объект Б</span>
              <select class="select" id="cmp-b">${all.map((r, i) => `<option value="${esc(r.id)}" ${(preB ? r.id === preB : i === 1) ? 'selected' : ''}>[${esc(GE.TYPES[r.type]?.label || r.type)}] ${esc(r.title)}</option>`).join('')}</select>
            </label>
          </div>
          <div id="cmp-out"></div>
        `}
      </div>
    </div>`;

  ov.classList.add('open');
  $('#ge-ops-close', ov).onclick = closeOverlay;
  if (all.length < 2) return;

  const renderCmp = () => {
    const a = GE.db.get($('#cmp-a', ov).value);
    const b = GE.db.get($('#cmp-b', ov).value);
    const out = $('#cmp-out', ov);
    if (!a || !b) return;

    const tagsA = new Set((a.tags || []).map(t => t.toLowerCase()));
    const commonTags = (b.tags || []).filter(t => tagsA.has(t.toLowerCase()));

    const hitsA = parseInterceptText(JSON.stringify(a));
    const hitsB = parseInterceptText(JSON.stringify(b));
    const valsA = new Set(hitsA.map(h => h.val.toLowerCase()));
    const commonContacts = hitsB.filter(h => valsA.has(h.val.toLowerCase()));

    const nbA = new Set(GE.db.neighbors(a.id).map(n => n.other.id));
    const directLink = nbA.has(b.id);
    const sharedNeighbors = GE.db.neighbors(b.id).filter(n => nbA.has(n.other.id)).map(n => n.other);

    out.innerHTML = `
      <div class="ops-verdict ${directLink || commonContacts.length || sharedNeighbors.length ? '' : 'ok'}" style="margin-top:0;margin-bottom:14px">
        <b>${directLink ? '⚡ ОБНАРУЖЕНА ПРЯМАЯ СВЯЗЬ В ГРАФЕ' : (sharedNeighbors.length || commonContacts.length) ? '⚡ НАЙДЕНЫ СКРЫТЫЕ ТОЧКИ ПЕРЕСЕЧЕНИЯ' : 'Прямых совпадений контактов пока не выявлено'}</b>
        <div style="font-size:12.5px;color:#e2e2ec;margin-top:5px">
          Общих тегов: <b>${commonTags.length ? esc(commonTags.join(', ')) : 'нет'}</b> ·
          Совпадающих контактов/узлов: <b>${commonContacts.length ? esc(commonContacts.map(c => c.val).join(', ')) : 'нет'}</b> ·
          Общих посредников в графе: <b>${sharedNeighbors.length ? esc(sharedNeighbors.map(n => n.title).join(', ')) : 'нет'}</b>
        </div>
      </div>
      <div class="ops-split">
        ${[a, b].map(r => `
          <div class="ops-pane">
            <h4><span>${esc(GE.TYPES[r.type]?.label || r.type)}</span><button type="button" class="btn btn-sm" data-open-rec="${esc(r.id)}">Открыть досье</button></h4>
            <div style="font:600 16px/1.3 'IBM Plex Sans',sans-serif;color:#fff;margin-bottom:8px">${esc(r.title)}</div>
            <div style="font-size:12.5px;color:#b8b8c4;line-height:1.55;white-space:pre-wrap">${esc((r.notes || r.body || r.briefing || r.summary || 'Нет текстового описания').slice(0, 420))}</div>
          </div>`).join('')}
      </div>`;

    $$('[data-open-rec]', out).forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.openRec;
        closeOverlay();
        GE.openRecord(id);
      };
    });
  };

  $('#cmp-a', ov).onchange = renderCmp;
  $('#cmp-b', ov).onchange = renderCmp;
  renderCmp();
}

/* ═══════════════════════════════════════════════════════════════
   5. ПАНЕЛЬ «РАБОЧИЙ СТОЛ СЛЕДОВАТЕЛЯ» НА КОМАНДНОМ ЦЕНТРЕ + ПИН В ДОСЬЕ
   ═══════════════════════════════════════════════════════════════ */
function renderDashDesk() {
  const dash = $('.view[data-view="dashboard"]');
  if (!dash || !window.GE || !GE.db) return;
  injectOpsStyles();

  let desk = $('#ge-desk-bar', dash);
  if (!desk) {
    desk = document.createElement('div');
    desk.id = 'ge-desk-bar';
    desk.className = 'ge-desk-bar';
    const anchor = $('.ops-strip', dash);
    if (anchor && anchor.nextSibling) anchor.parentNode.insertBefore(desk, anchor.nextSibling);
    else dash.appendChild(desk);
  }

  const pins = readPins().map(id => GE.db.get(id)).filter(Boolean);
  const scratchLen = readScratch().trim().length;

  desk.innerHTML = `
    <div class="ge-desk-top">
      <span class="ge-desk-title"><i></i> Оперативный стол и Закреплённые цели (${pins.length})</span>
      <div class="ge-desk-tools">
        <button type="button" class="btn btn-sm btn-primary" id="desk-btn-cap">⚡ Перехват текста${scratchLen ? ' · есть запись' : ''}</button>
        <button type="button" class="btn btn-sm" id="desk-btn-chrono">🧭 Алиби и Тени</button>
        <button type="button" class="btn btn-sm" id="desk-btn-cmp">⇄ Сравнить 2 досье</button>
        <button type="button" class="btn btn-sm" id="desk-btn-hub">⊞ Все разделы</button>
      </div>
    </div>
    <div class="ge-pin-strip">
      ${pins.length ? pins.map(r => `
        <span class="ge-pin-pill" data-pin-open="${esc(r.id)}">
          <small>${esc(GE.TYPES[r.type]?.code || r.type)}</small>
          <span class="sens">${esc(r.title)}</span>
          <span class="unpin" data-pin-rm="${esc(r.id)}" title="Открепить">×</span>
        </span>`).join('') : '<span class="muted" style="font-size:12.5px">Закрепляйте важные дела, людей и адреса кнопкой «★ На пульт» в любой карточке — они всегда будут здесь под рукой.</span>'}
    </div>`;

  $('#desk-btn-cap', desk).onclick = () => openCapture();
  $('#desk-btn-chrono', desk).onclick = () => openChronoGeo();
  $('#desk-btn-cmp', desk).onclick = () => openComparator();
  $('#desk-btn-hub', desk).onclick = () => openHub();

  $$('[data-pin-open]', desk).forEach(el => {
    el.onclick = ev => {
      if (ev.target.closest('[data-pin-rm]')) return;
      const r = GE.db.get(el.dataset.pinOpen);
      if (!r) return;
      if (r.type === 'case' && window.GECaseStudio) window.GECaseStudio.open(r.id);
      else GE.openRecord(r.id);
    };
  });
  $$('[data-pin-rm]', desk).forEach(el => {
    el.onclick = ev => {
      ev.stopPropagation();
      togglePin(el.dataset.pinRm);
    };
  });
}

function wireIntegration() {
  if (!window.GE || !GE.db) {
    setTimeout(wireIntegration, 80);
    return;
  }
  injectOpsStyles();
  renderDashDesk();

  if (GE.on) {
    GE.on('db:change', renderDashDesk);
    GE.on('record:saved', renderDashDesk);
  }
  window.addEventListener('hashchange', () => {
    document.body.classList.remove('nav-open');
    closeOverlay();
    if (!location.hash || location.hash === '#/dashboard') setTimeout(renderDashDesk, 30);
  });

  // Пункты бокового меню всегда закрывают мобильное меню даже при клике по текущему разделу
  $$('#nav a').forEach(a => {
    a.addEventListener('click', () => {
      document.body.classList.remove('nav-open');
    });
  });

  // Нижняя кнопка «Меню» открывает удобный полный Лаунчер всех 13 разделов и новых инструментов
  const mobMenuBtn = $('#mob-menu-btn');
  if (mobMenuBtn) {
    mobMenuBtn.onclick = ev => {
      ev.preventDefault();
      const ov = $('#ge-ops-ov');
      if (ov && ov.classList.contains('open')) closeOverlay();
      else openHub();
    };
  }

  // Кнопки быстрого вызова в верхней панели
  document.addEventListener('click', ev => {
    if (ev.target.closest('#top-hub-btn')) { ev.preventDefault(); openHub(); }
    else if (ev.target.closest('#top-cap-btn')) { ev.preventDefault(); openCapture(); }
    else if (ev.target.closest('#top-chrono-btn')) { ev.preventDefault(); openChronoGeo(); }
    else if (ev.target.closest('#side-close-btn')) { ev.preventDefault(); document.body.classList.remove('nav-open'); }
  });

  // Горячие клавиши: Alt+Q — Меню-Лаунчер, Alt+N — Перехватчик, Escape — закрыть
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') {
      const ov = $('#ge-ops-ov');
      if (ov && ov.classList.contains('open')) {
        ev.preventDefault();
        closeOverlay();
        return;
      }
      if (document.body.classList.contains('nav-open')) {
        document.body.classList.remove('nav-open');
      }
    }
    if (ev.altKey && (ev.code === 'KeyQ' || ev.key === 'q' || ev.key === 'й')) {
      ev.preventDefault();
      openHub();
    }
    if (ev.altKey && (ev.code === 'KeyN' || ev.key === 'n' || ev.key === 'т')) {
      ev.preventDefault();
      openCapture();
    }
  });

  // Добавляем кнопку «★ На пульт» и «⇄ Сравнить» прямо в карточку просмотра любой записи (#drawer)
  if (GE.openRecord && !GE.__opsOpenPatched) {
    GE.__opsOpenPatched = true;
    const origOpen = GE.openRecord;
    GE.openRecord = function (id, quiet) {
      origOpen.call(this, id, quiet);
      const dr = $('#drawer');
      const foot = dr && dr.querySelector('.dr-f');
      if (foot && !foot.querySelector('[data-ops-pin]')) {
        const pinned = isPinned(id);
        const pinBtn = document.createElement('button');
        pinBtn.type = 'button';
        pinBtn.className = 'btn' + (pinned ? ' btn-primary' : '');
        pinBtn.dataset.opsPin = id;
        pinBtn.textContent = pinned ? '★ На пульте' : '☆ На пульт';
        pinBtn.onclick = () => {
          const st = togglePin(id);
          pinBtn.className = 'btn' + (st ? ' btn-primary' : '');
          pinBtn.textContent = st ? '★ На пульте' : '☆ На пульт';
        };
        const cmpBtn = document.createElement('button');
        cmpBtn.type = 'button';
        cmpBtn.className = 'btn';
        cmpBtn.textContent = '⇄ Сравнить';
        cmpBtn.onclick = () => {
          if (GE.closeDrawer) GE.closeDrawer();
          openComparator(id);
        };
        foot.insertBefore(cmpBtn, foot.lastElementChild);
        foot.insertBefore(pinBtn, cmpBtn);
      }
    };
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireIntegration);
else setTimeout(wireIntegration, 0);

window.GEOps = { openHub, openCapture, openChronoGeo, openComparator, togglePin, renderDashDesk };
})();
