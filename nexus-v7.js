/* ═══════════════════════════════════════════════════════════════════════════
   GOD EYE · nexus-v7.js — ГЛОБАЛЬНЫЙ РАЗВЕДЫВАТЕЛЬНЫЙ КОМПЛЕКС v7.0
   Этапы 1–4 и 6 глобального обновления:
   1. ★ Сводное Досье в 1 клик + Легальный Радар Утечек (история инцидентов без паролей)
   2. ⛓ Цепной поиск (Pivot Trail — наглядная цепочка зацепок с сохранением в граф и дело)
   3. 🏛 Открытые Реестры: ФИО+Город, проверка ИНН/ОГРН (ФНС), Авто-VIN (NHTSA+WMI), Машина Времени
   4. 🖼 Сравнение фото «Было / Стало» (шторка До/После, наложение-калька и вырезка детали)
   6. 📂 Мои локальные таблицы (мгновенный офлайн-поиск по CSV/TSV/TXT/JSON) + 🔒 ПИН-замок + ◐ OLED
   Строгая палитра: Чёрный · Белый · Серебро · Тёмно-красный (без синего/фиолетового)
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
'use strict';

const PIN_HASH_KEY = 'godeye.v7.pinhash';
const PIN_LOCKED_KEY = 'godeye.v7.locked';
const OLED_KEY = 'godeye.v7.oled';
const TRAIL_KEY = 'godeye.v7.trail';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);

/* Состояние в памяти */
const NX = {
  breachCatalog: null,
  trail: loadTrail(),
  localTables: [], // { id, name, headers, rows: string[][], rawLines?: string[] }
  cmpImgA: null,
  cmpImgB: null,
  cmpMode: 'split', // split | blend | crop
  cmpPos: 50,
  cmpAlpha: 50,
  cropRect: null
};

function loadTrail() {
  try {
    const a = JSON.parse(sessionStorage.getItem(TRAIL_KEY) || '[]');
    return Array.isArray(a) ? a : [];
  } catch (_) { return []; }
}
function saveTrail() {
  try { sessionStorage.setItem(TRAIL_KEY, JSON.stringify(NX.trail.slice(-14))); } catch (_) {}
}
function pushTrail(target, kind) {
  const q = String(target || '').trim();
  if (!q) return;
  const existingIdx = NX.trail.findIndex(x => x.q.toLowerCase() === q.toLowerCase());
  if (existingIdx >= 0) {
    NX.trail = NX.trail.slice(0, existingIdx + 1);
  } else {
    NX.trail.push({ q, kind: kind || detectTargetKind(q), ts: Date.now() });
    if (NX.trail.length > 12) NX.trail.shift();
  }
  saveTrail();
  renderAllTrails();
}

/* ─────────── Справочники РФ (Регионы ФНС, Телефонные коды, Автозаводы WMI) ─────────── */
const RU_REGIONS = {
  '01': 'Республика Адыгея', '02': 'Республика Башкортостан', '03': 'Республика Бурятия',
  '04': 'Республика Алтай', '05': 'Республика Дагестан', '06': 'Республика Ингушетия',
  '07': 'Кабардино-Балкарская Республика', '08': 'Республика Калмыкия', '09': 'Карачаево-Черкесская Республика',
  '10': 'Республика Карелия', '11': 'Республика Коми', '12': 'Республика Марий Эл',
  '13': 'Республика Мордовия', '14': 'Республика Саха (Якутия)', '15': 'Республика Северная Осетия',
  '16': 'Республика Татарстан', '17': 'Республика Тыва', '18': 'Удмуртская Республика',
  '19': 'Республика Хакасия', '20': 'Чеченская Республика', '21': 'Чувашская Республика',
  '22': 'Алтайский край', '23': 'Краснодарский край', '24': 'Красноярский край',
  '25': 'Приморский край', '26': 'Ставропольский край', '27': 'Хабаровский край',
  '28': 'Амурская область', '29': 'Архангельская область', '30': 'Астраханская область',
  '31': 'Белгородская область', '32': 'Брянская область', '33': 'Владимирская область',
  '34': 'Волгоградская область', '35': 'Вологодская область', '36': 'Воронежская область',
  '37': 'Ивановская область', '38': 'Иркутская область', '39': 'Калининградская область',
  '40': 'Калужская область', '41': 'Камчатский край', '42': 'Кемеровская область (Кузбасс)',
  '43': 'Кировская область', '44': 'Костромская область', '45': 'Курганская область',
  '46': 'Курская область', '47': 'Ленинградская область', '48': 'Липецкая область',
  '49': 'Магаданская область', '50': 'Московская область', '51': 'Мурманская область',
  '52': 'Нижегородская область', '53': 'Новгородская область', '54': 'Новосибирская область',
  '55': 'Омская область', '56': 'Оренбургская область', '57': 'Орловская область',
  '58': 'Пензенская область', '59': 'Пермский край', '60': 'Псковская область',
  '61': 'Ростовская область', '62': 'Рязанская область', '63': 'Самарская область',
  '64': 'Саратовская область', '65': 'Сахалинская область', '66': 'Свердловская область',
  '67': 'Смоленская область', '68': 'Тамбовская область', '69': 'Тверская область',
  '70': 'Томская область', '71': 'Тульская область', '72': 'Тюменская область',
  '73': 'Ульяновская область', '74': 'Челябинская область', '75': 'Забайкальский край',
  '76': 'Ярославская область', '77': 'г. Москва', '78': 'г. Санкт-Петербург',
  '79': 'Еврейская АО', '83': 'Ненецкий АО', '86': 'Ханты-Мансийский АО — Югра',
  '87': 'Чукотский АО', '89': 'Ямало-Ненецкий АО', '97': 'г. Москва (спец. ИФНС)', '99': 'Межрегиональная ИФНС'
};

const WMI_PLANTS = {
  'XTA': 'АвтоВАЗ / LADA (Тольятти, Россия)', 'XTT': 'УАЗ (Ульяновск, Россия)', 'X96': 'ГАЗ (Нижний Новгород, Россия)',
  'XTC': 'КАМАЗ (Набережные Челны, Россия)', 'Z94': 'Hyundai / Kia (Санкт-Петербург, Россия)', 'XW8': 'Volkswagen / Škoda (Калуга / Н.Новгород)',
  'XWE': 'Автотор — Kia / Hyundai / BMW (Калининград)', 'Z8N': 'Nissan (Санкт-Петербург)', 'X7L': 'Renault Россия (Москва)',
  'JTD': 'Toyota (Япония)', 'JT2': 'Toyota (Япония)', 'JTE': 'Toyota SUV (Япония)', 'JHM': 'Honda (Япония)', 'JN1': 'Nissan (Япония)',
  'JMZ': 'Mazda (Япония)', 'JF1': 'Subaru (Япония)', 'WBA': 'BMW (Германия)', 'WBS': 'BMW M (Германия)',
  'WDB': 'Mercedes-Benz (Германия)', 'WDD': 'Mercedes-Benz (Германия)', 'W1K': 'Mercedes-Benz (Германия)',
  'WAU': 'Audi (Германия)', 'WVW': 'Volkswagen (Германия)', 'WP0': 'Porsche (Германия)',
  'KMH': 'Hyundai (Южная Корея)', 'KNA': 'Kia (Южная Корея)', 'KNM': 'Renault Samsung (Корея)',
  'LVV': 'Chery (Китай)', 'LGW': 'Great Wall / Haval (Китай)', 'L6T': 'Geely (Китай)', 'LSG': 'SAIC (Китай)',
  '1HG': 'Honda (США)', '1FA': 'Ford (США)', '1G1': 'Chevrolet (США)', '5YJ': 'Tesla (США)', '7SA': 'Tesla SUV (США)',
  'VF1': 'Renault (Франция)', 'VF3': 'Peugeot (Франция)', 'VF7': 'Citroën (Франция)', 'YV1': 'Volvo (Швеция)', 'TMB': 'Škoda (Чехия)'
};

const VIN_YEAR_MAP = {
  A: 2010, B: 2011, C: 2012, D: 2013, E: 2014, F: 2015, G: 2016, H: 2017, J: 2018, K: 2019,
  L: 2020, M: 2021, N: 2022, P: 2023, R: 2024, S: 2025, T: 2026, V: 1997, W: 1998, X: 1999,
  Y: 2000, '1': 2001, '2': 2002, '3': 2003, '4': 2004, '5': 2005, '6': 2006, '7': 2007, '8': 2008, '9': 2009
};

/* ─────────── Крипто-утилиты SHA-256 (для Gravatar и ПИН-замка) ─────────── */
async function sha256Hex(str) {
  const buf = new TextEncoder().encode(String(str));
  const hash = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function fetchJsonSafe(url, timeoutMs = 6500) {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
    clearTimeout(tm);
    if (!r.ok) return null;
    return await r.json();
  } catch (_) {
    clearTimeout(tm);
    return null;
  }
}

function detectTargetKind(raw) {
  const q = String(raw || '').trim();
  if (!q) return 'text';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(q)) return 'email';
  if (/^[A-HJ-NPR-Z0-9]{17}$/i.test(q) && /\d/.test(q) && /[A-Z]/i.test(q)) return 'vin';
  if (/^\d{10}$|^\d{12}$|^\d{13}$|^\d{15}$/.test(q)) return 'inn';
  if (/^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)$/.test(q)) return 'ip';
  const digits = q.replace(/\D/g, '');
  if (/^[+\d()\s-]{10,20}$/.test(q) && digits.length >= 10 && digits.length <= 15) return 'phone';
  if (/^@[a-zA-Z0-9_.-]{2,36}$/.test(q) || /^[a-zA-Z0-9_]{3,28}$/.test(q) && !q.includes('.') && !/\s/.test(q)) return 'nick';
  if (/^(?:https?:\/\/)?(?:[a-zA-Z0-9-]+\.)+[a-zA-Zа-яА-Я]{2,14}(?:\/.*)?$/i.test(q) && !/\s/.test(q)) return 'domain';
  return 'person_text';
}

/* ─────────── Проверка контрольных цифр ИНН и ОГРН ─────────── */
function analyzeRuTaxId(raw) {
  const s = String(raw || '').replace(/\D/g, '');
  const regCode = s.slice(0, 2);
  const region = RU_REGIONS[regCode] || 'Код региона ' + regCode;

  if (s.length === 10) {
    const w = [2, 4, 10, 3, 5, 9, 4, 6, 8];
    const c = (w.reduce((acc, k, i) => acc + k * (+s[i]), 0) % 11) % 10;
    const valid = c === +s[9];
    return { kind: 'ИНН юридического лица (10 цифр)', code: s, valid, region, ifns: s.slice(0, 4) };
  }
  if (s.length === 12) {
    const w1 = [7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
    const w2 = [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
    const c1 = (w1.reduce((acc, k, i) => acc + k * (+s[i]), 0) % 11) % 10;
    const c2 = (w2.reduce((acc, k, i) => acc + k * (+s[i]), 0) % 11) % 10;
    const valid = c1 === +s[10] && c2 === +s[11];
    return { kind: 'ИНН физического лица / ИП (12 цифр)', code: s, valid, region, ifns: s.slice(0, 4) };
  }
  if (s.length === 13) {
    const base = BigInt(s.slice(0, 12));
    const chk = Number((base % 11n) % 10n);
    const valid = chk === +s[12];
    const year = '20' + s.slice(1, 3);
    const rCode = s.slice(3, 5);
    return { kind: 'ОГРН компании (13 цифр)', code: s, valid, region: RU_REGIONS[rCode] || ('Регион ' + rCode), year };
  }
  if (s.length === 15) {
    const base = BigInt(s.slice(0, 14));
    const chk = Number((base % 13n) % 10n);
    const valid = chk === +s[14];
    const year = '20' + s.slice(1, 3);
    const rCode = s.slice(3, 5);
    return { kind: 'ОГРНИП предпринимателя (15 цифр)', code: s, valid, region: RU_REGIONS[rCode] || ('Регион ' + rCode), year };
  }
  return null;
}

/* ─────────── Детальный анализ номера телефона ─────────── */
function analyzePhoneDeep(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 11 && digits[0] === '8') digits = '7' + digits.slice(1);
  const e164 = '+' + digits;
  let country = 'Международный номер';
  let operator = 'Оператор определяется по коду';
  let region = '—';
  let tz = '';

  if (digits.startsWith('7') && digits.length === 11) {
    const code = digits.slice(1, 4);
    if (code.startsWith('6') || code.startsWith('7')) {
      country = 'Казахстан (+7)';
      operator = /^7(01|02|75|78)/.test(code) ? 'Kcell / Activ' : /^7(05|71|76|77)/.test(code) ? 'Beeline KZ' : /^7(00|07|47)/.test(code) ? 'Tele2 / Altel KZ' : 'Оператор РК';
      tz = 'UTC+5';
    } else {
      country = 'Россия (+7)';
      const abcCities = {
        '495': 'Москва (городской)', '499': 'Москва (городской)', '498': 'Московская область',
        '812': 'Санкт-Петербург (городской)', '343': 'Екатеринбург', '383': 'Новосибирск',
        '843': 'Казань', '861': 'Краснодар', '863': 'Ростов-на-Дону', '846': 'Самара',
        '351': 'Челябинск', '831': 'Нижний Новгород', '342': 'Пермь', '347': 'Уфа', '391': 'Красноярск', '423': 'Владивосток'
      };
      if (abcCities[code]) {
        operator = 'Фиксированная / городская линия';
        region = abcCities[code];
      } else {
        operator =
          /^(910|911|912|913|914|915|916|917|918|919|980|981|982|983|984|985|986|987|988|989)$/.test(code) ? 'МТС (возможен перенос MNP)' :
          /^(920|921|922|923|924|925|926|927|928|929|930|931|932|933|934|936|937|938|939|999)$/.test(code) ? 'МегаФон / Yota (возможен MNP)' :
          /^(903|905|906|909|960|961|962|963|964|965|966|967|968|969)$/.test(code) ? 'Билайн (возможен MNP)' :
          /^(900|901|902|904|908|950|951|952|953|958|977|991|992|993|994|995|996)$/.test(code) ? 'Т2 (Tele2) / Ростелеком / Т-Мобайл' :
          'Мобильная сеть РФ (DEF ' + code + ')';
        region =
          /^(916|915|985|925|926|929|903|905|963|965|968|977|999)$/.test(code) ? 'Москва и Московская область' :
          /^(911|981|921|931|960|965|952|904)$/.test(code) ? 'Санкт-Петербург и Северо-Запад' :
          /^(918|988|989|928|938|961|962)$/.test(code) ? 'Юг РФ / Северный Кавказ (Краснодар, Ростов, Ставрополь, КБР)' :
          /^(912|922|982|963)$/.test(code) ? 'Урал (Екатеринбург, Тюмень, Челябинск)' :
          /^(913|923|983)$/.test(code) ? 'Сибирь (Новосибирск, Красноярск, Кузбасс)' :
          /^(914|924)$/.test(code) ? 'Дальний Восток' : 'Регион по номерной ёмкости DEF ' + code;
      }
      tz = 'МСК / Региональный пояс РФ';
    }
  } else if (digits.startsWith('375')) {
    country = 'Беларусь (+375)';
    const c = digits.slice(3, 5);
    operator = c === '29' ? 'A1 / МТС Беларусь' : c === '44' ? 'A1 Беларусь' : c === '33' ? 'МТС Беларусь' : c === '25' ? 'life:) Беларусь' : 'Сеть РБ';
    tz = 'UTC+3 (Минск)';
  } else if (digits.startsWith('380')) {
    country = 'Украина (+380)';
    const c = digits.slice(3, 5);
    operator = /^(67|68|96|97|98)$/.test(c) ? 'Киевстар' : /^(50|66|95|99)$/.test(c) ? 'Vodafone' : /^(63|73|93)$/.test(c) ? 'lifecell' : 'Сеть Украины';
    tz = 'UTC+2';
  } else if (digits.startsWith('998')) { country = 'Узбекистан (+998)'; tz = 'UTC+5 (Ташкент)'; }
  else if (digits.startsWith('33')) { country = 'Франция (+33)'; tz = 'UTC+1 (Париж)'; }
  else if (digits.startsWith('49')) { country = 'Германия (+49)'; tz = 'UTC+1 (Берлин)'; }
  else if (digits.startsWith('44')) { country = 'Великобритания (+44)'; tz = 'UTC+0 (Лондон)'; }
  else if (digits.startsWith('1')) { country = 'США / Канада (+1)'; tz = 'Северная Америка'; }

  return { digits, e164, country, operator, region, tz };
}

/* ─────────── Загрузка открытого каталога известных инцидентов утечек (без паролей!) ─────────── */
async function getBreachCatalog() {
  if (NX.breachCatalog) return NX.breachCatalog;
  const data = await fetchJsonSafe('https://haveibeenpwned.com/api/v3/breaches', 7500);
  if (Array.isArray(data)) NX.breachCatalog = data;
  return NX.breachCatalog || [];
}

/* ═══════════════════════════════════════════════════════════════
   ЭТАП 1 + 2: СВОДНОЕ ДОСЬЕ В 1 КЛИК + ЛЕГАЛЬНЫЙ РАДАР УТЕЧЕК + ЦЕПНОЙ ПОИСК
   ═══════════════════════════════════════════════════════════════ */
async function buildUnifiedDossier(rawQuery) {
  const q = String(rawQuery || '').trim();
  const kind = detectTargetKind(q);
  pushTrail(q, kind);

  const report = {
    query: q,
    kind,
    score: 22,
    verdict: 'Проверка цифрового следа…',
    avatar: '',
    facts: [],
    breaches: [],
    profiles: [],
    pivots: [],
    quickLinks: []
  };
  const addFact = (k, v) => { if (v != null && v !== '') report.facts.push([k, String(v)]); };
  const addPivot = (val, label) => {
    const v = String(val || '').trim();
    if (!v || v.toLowerCase() === q.toLowerCase()) return;
    if (!report.pivots.some(p => p.val.toLowerCase() === v.toLowerCase())) report.pivots.push({ val: v, label });
  };

  if (kind === 'email') {
    const email = q.toLowerCase();
    const [localPart, domain] = email.split('@');
    addFact('Локальное имя (потенциальный ник)', '@' + localPart);
    addFact('Почтовый домен', domain);
    addPivot('@' + localPart, 'Проверить как никнейм');
    addPivot(domain, 'Проверить почтовый домен');

    const hashHex = await sha256Hex(email);
    const gravUrl = `https://gravatar.com/avatar/${hashHex}?d=404&s=160`;

    const [mxDns, xon, catalog, ghSearch, gravOk] = await Promise.all([
      fetchJsonSafe(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`, 5000),
      fetchJsonSafe(`https://api.xposedornot.com/v1/check-email/${encodeURIComponent(email)}`, 6500),
      getBreachCatalog(),
      fetchJsonSafe(`https://api.github.com/search/users?q=${encodeURIComponent(email)}`, 5500),
      new Promise(res => {
        const img = new Image();
        img.onload = () => res(true);
        img.onerror = () => res(false);
        img.src = gravUrl;
      })
    ]);

    if (gravOk) {
      report.avatar = gravUrl;
      report.score += 22;
      addFact('Глобальный аватар Gravatar', 'Найден привязанный фото-аватар');
    }
    if (mxDns && Array.isArray(mxDns.Answer) && mxDns.Answer.length) {
      report.score += 18;
      const mx = mxDns.Answer.map(a => String(a.data || '').split(' ').pop().replace(/\.$/, '')).slice(0, 2).join(', ');
      addFact('Почтовый сервер (MX)', 'Активен · ' + mx);
    } else {
      addFact('Почтовый сервер (MX)', 'Записи MX не найдены — возможно одноразовый или неактивный домен');
    }

    if (ghSearch && Array.isArray(ghSearch.items) && ghSearch.items[0]) {
      const u = ghSearch.items[0];
      report.score += 24;
      if (!report.avatar && u.avatar_url) report.avatar = u.avatar_url;
      report.profiles.push({ site: 'GitHub', handle: u.login, url: u.html_url, note: 'Привязан к публичным коммитам' });
      addPivot('@' + u.login, 'Никнейм на GitHub');
    }

    // Сводка по открытым инцидентам утечек (ТОЛЬКО названия сервисов, годы и категории — без паролей!)
    if (xon && Array.isArray(xon.breaches) && Array.isArray(xon.breaches[0])) {
      const names = xon.breaches[0];
      report.score += Math.min(34, names.length * 8);
      names.slice(0, 20).forEach(bName => {
        const meta = (catalog || []).find(c => c.Name.toLowerCase() === String(bName).toLowerCase() || c.Title.toLowerCase() === String(bName).toLowerCase());
        report.breaches.push({
          title: meta ? meta.Title : String(bName),
          date: meta ? meta.BreachDate : 'Известный инцидент',
          domain: meta ? meta.Domain : '',
          classes: meta && Array.isArray(meta.DataClasses) ? meta.DataClasses.slice(0, 5).join(', ') : 'Факт регистрации почты на площадке'
        });
      });
    } else if (Array.isArray(catalog) && catalog.length) {
      // Дополнительно проверим сам корпоративный домен почты в каталоге инцидентов
      const domHits = catalog.filter(c => c.Domain && c.Domain.toLowerCase() === domain && !/^(gmail\.com|mail\.ru|yandex\.ru|bk\.ru|inbox\.ru|list\.ru|yahoo\.com|outlook\.com|icloud\.com|hotmail\.com)$/.test(domain));
      domHits.slice(0, 8).forEach(c => {
        report.breaches.push({
          title: `Инцидент домена: ${c.Title}`,
          date: c.BreachDate,
          domain: c.Domain,
          classes: (c.DataClasses || []).slice(0, 5).join(', ')
        });
      });
    }

    report.quickLinks = [
      ['Google по почте', `https://www.google.com/search?q=${encodeURIComponent('"' + email + '"')}`],
      ['Яндекс по почте', `https://yandex.ru/search/?text=${encodeURIComponent('"' + email + '"')}`],
      ['Проверка HIBP', `https://haveibeenpwned.com/account/${encodeURIComponent(email)}`],
      ['Архив упоминаний', `https://web.archive.org/web/*/${encodeURIComponent(domain)}`]
    ];
  } else if (kind === 'nick') {
    const clean = q.replace(/^@/, '');
    addFact('Проверяемый никнейм', '@' + clean);

    const [gh, bsky, hn, reddit, kb] = await Promise.all([
      fetchJsonSafe(`https://api.github.com/users/${encodeURIComponent(clean)}`, 5500),
      fetchJsonSafe(`https://public.api.bsky.app/xrpc/app.bsky.actor.searchActors?q=${encodeURIComponent(clean)}&limit=3`, 5500),
      fetchJsonSafe(`https://hacker-news.firebaseio.com/v0/user/${encodeURIComponent(clean)}.json`, 5000),
      fetchJsonSafe(`https://www.reddit.com/user/${encodeURIComponent(clean)}/about.json`, 5500),
      fetchJsonSafe(`https://keybase.io/_/api/1.0/user/lookup.json?usernames=${encodeURIComponent(clean)}`, 5500)
    ]);

    if (gh && gh.login) {
      report.score += 26;
      if (gh.avatar_url) report.avatar = gh.avatar_url;
      report.profiles.push({
        site: 'GitHub',
        handle: '@' + gh.login,
        url: gh.html_url,
        note: [gh.name, gh.location, gh.created_at ? 'с ' + gh.created_at.slice(0, 4) + ' г.' : '', `репозиториев: ${gh.public_repos || 0}`].filter(Boolean).join(' · ')
      });
      if (gh.name) addFact('Указанное имя (GitHub)', gh.name);
      if (gh.location) addFact('Локация в профиле', gh.location);
      if (gh.blog) addPivot(gh.blog, 'Личный сайт из профиля');
      if (gh.email) addPivot(gh.email, 'Публичный Email из профиля');
      if (gh.company) addPivot(gh.company.replace(/^@/, ''), 'Компания / команда');
    }
    if (bsky && Array.isArray(bsky.actors) && bsky.actors[0]) {
      const a = bsky.actors[0];
      report.score += 15;
      if (!report.avatar && a.avatar) report.avatar = a.avatar;
      report.profiles.push({ site: 'Bluesky', handle: '@' + a.handle, url: `https://bsky.app/profile/${a.handle}`, note: a.displayName || 'Активный профиль' });
    }
    if (hn && hn.id) {
      report.score += 15;
      const yr = hn.created ? new Date(hn.created * 1000).getFullYear() : '';
      report.profiles.push({ site: 'Hacker News', handle: hn.id, url: `https://news.ycombinator.com/user?id=${encodeURIComponent(hn.id)}`, note: `Карма: ${hn.karma || 0}${yr ? ' · с ' + yr + ' г.' : ''}` });
    }
    if (reddit && reddit.data && reddit.data.name) {
      report.score += 18;
      const yr = reddit.data.created_utc ? new Date(reddit.data.created_utc * 1000).getFullYear() : '';
      report.profiles.push({ site: 'Reddit', handle: 'u/' + reddit.data.name, url: `https://www.reddit.com/user/${encodeURIComponent(reddit.data.name)}`, note: `Карма: ${reddit.data.total_karma || 0}${yr ? ' · с ' + yr + ' г.' : ''}` });
    }
    if (kb && kb.them && kb.them[0] && kb.them[0].basics) {
      report.score += 16;
      const b = kb.them[0].basics;
      report.profiles.push({ site: 'Keybase (крипто-профиль)', handle: '@' + b.username, url: `https://keybase.io/${encodeURIComponent(b.username)}`, note: kb.them[0].profile?.full_name || 'Подтверждённые ключи' });
    }

    report.quickLinks = [
      ['Telegram @' + clean, `https://t.me/${encodeURIComponent(clean)}`],
      ['ВКонтакте', `https://vk.com/${encodeURIComponent(clean)}`],
      ['Habr', `https://habr.com/ru/users/${encodeURIComponent(clean)}/`],
      ['Pikabu', `https://pikabu.ru/@${encodeURIComponent(clean)}`],
      ['Steam', `https://steamcommunity.com/id/${encodeURIComponent(clean)}`],
      ['Поиск в Яндекс', `https://yandex.ru/search/?text=${encodeURIComponent('"' + clean + '"')}`],
      ['Поиск в Google', `https://www.google.com/search?q=${encodeURIComponent('"' + clean + '"')}`]
    ];
  } else if (kind === 'phone') {
    const ph = analyzePhoneDeep(q);
    report.score = 64;
    addFact('Международный формат E.164', ph.e164);
    addFact('Страна', ph.country);
    addFact('Оператор (по коду ёмкости)', ph.operator);
    addFact('Регион выдачи номера', ph.region);
    if (ph.tz) addFact('Часовой пояс', ph.tz);

    const last10 = ph.digits.slice(-10);
    report.quickLinks = [
      ['Профиль Telegram', `https://t.me/+${ph.digits}`],
      ['Чат WhatsApp', `https://wa.me/${ph.digits}`],
      ['Поиск по объявлениям и отзывам (Яндекс)', `https://yandex.ru/search/?text=${encodeURIComponent('"' + ph.digits + '" OR "' + last10 + '"')}`],
      ['Поиск упоминаний номера (Google)', `https://www.google.com/search?q=${encodeURIComponent('"' + ph.e164 + '" OR "' + ph.digits + '"')}`]
    ];
  } else if (kind === 'domain') {
    const dom = q.replace(/^https?:\/\//i, '').split('/')[0].toLowerCase();
    addFact('Домен', dom);
    const [dnsA, dnsMx, rdap, catalog, wb] = await Promise.all([
      fetchJsonSafe(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dom)}&type=A`, 5000),
      fetchJsonSafe(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dom)}&type=MX`, 5000),
      fetchJsonSafe(`https://rdap.org/domain/${encodeURIComponent(dom)}`, 6500),
      getBreachCatalog(),
      fetchJsonSafe(`https://archive.org/wayback/available?url=${encodeURIComponent(dom)}`, 5500)
    ]);

    if (dnsA && Array.isArray(dnsA.Answer) && dnsA.Answer.length) {
      report.score += 24;
      const ips = dnsA.Answer.filter(a => a.type === 1).map(a => a.data);
      if (ips.length) {
        addFact('IP-адреса сервера', ips.join(', '));
        ips.slice(0, 3).forEach(ip => addPivot(ip, 'Проверить сервер ' + ip));
      }
    }
    if (dnsMx && Array.isArray(dnsMx.Answer) && dnsMx.Answer.length) {
      report.score += 12;
      addFact('Почтовые шлюзы MX', dnsMx.Answer.map(a => String(a.data || '').split(' ').pop()).slice(0, 3).join(', '));
    }
    if (rdap && Array.isArray(rdap.events)) {
      const regEv = rdap.events.find(e => e.eventAction === 'registration');
      if (regEv && regEv.eventDate) {
        report.score += 25;
        const yrs = Math.max(0, new Date().getFullYear() - new Date(regEv.eventDate).getFullYear());
        addFact('Дата регистрации домена', `${regEv.eventDate.slice(0, 10)} (возраст ~${yrs} лет)`);
      }
    }
    if (wb && wb.archived_snapshots && wb.archived_snapshots.closest) {
      report.score += 15;
      const snap = wb.archived_snapshots.closest;
      addFact('Веб-архив Wayback Machine', `Найдены сохранённые копии (${snap.timestamp.slice(0, 4)} г.)`);
      report.quickLinks.push(['Открыть архивную копию сайта', snap.url]);
    }
    if (Array.isArray(catalog)) {
      catalog.filter(c => c.Domain && c.Domain.toLowerCase().endsWith(dom)).slice(0, 10).forEach(c => {
        report.breaches.push({
          title: c.Title,
          date: c.BreachDate,
          domain: c.Domain,
          classes: (c.DataClasses || []).slice(0, 6).join(', ')
        });
      });
    }
    report.quickLinks.push(
      ['Сертификаты поддоменов crt.sh', `https://crt.sh/?q=${encodeURIComponent('%.' + dom)}`],
      ['Сканы страниц URLScan', `https://urlscan.io/search/#domain%3A${encodeURIComponent(dom)}`]
    );
  } else if (kind === 'inn') {
    const tax = analyzeRuTaxId(q);
    if (tax) {
      report.score = tax.valid ? 86 : 20;
      addFact('Тип номера', tax.kind);
      addFact('Контрольная сумма ФНС', tax.valid ? '✓ ПОДЛИННЫЙ НОМЕР (контрольное число сошлось)' : '✕ ОШИБКА В ЦИФРАХ (контрольное число не сходится)');
      addFact('Регион постановки на учёт', tax.region);
      if (tax.year) addFact('Год присвоения ОГРН', tax.year);
      report.quickLinks = [
        ['Выписка ЕГРЮЛ / ЕГРИП ФНС РФ', 'https://egrul.nalog.ru/index.html'],
        ['Картотека арбитражных судов', `https://kad.arbitr.ru/`],
        ['Руспрофиль по номеру', `https://www.rusprofile.ru/search?query=${encodeURIComponent(tax.code)}`],
        ['Федресурс (банкротства и залоги)', `https://fedresurs.ru/search/entity?code=${encodeURIComponent(tax.code)}`]
      ];
    }
  } else if (kind === 'vin') {
    const v = await decodeVinFull(q);
    report.score = 82;
    v.facts.forEach(([k, val]) => addFact(k, val));
    report.quickLinks = [
      ['ГИБДД РФ — проверка истории авто', 'https://гибдд.рф/check/auto'],
      ['Реестр залогов нотариата РФ', 'https://www.reestr-zalogov.ru/search/index'],
      ['Поиск фото ДТП и аукционов по VIN', `https://www.google.com/search?q=${encodeURIComponent('"' + q.toUpperCase() + '"')}`]
    ];
  } else {
    // ФИО / Компания / Произвольная цель
    report.score = 55;
    addFact('Цель проверки', q);
    const gleif = await fetchJsonSafe(`https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]=${encodeURIComponent(q)}&page[size]=3`, 5000);
    if (gleif && Array.isArray(gleif.data) && gleif.data.length) {
      report.score += 25;
      gleif.data.forEach(item => {
        const ent = item.attributes && item.attributes.entity;
        if (ent && ent.legalName) {
          report.profiles.push({
            site: 'Международный реестр юрлиц GLEIF',
            handle: item.id,
            url: `https://search.gleif.org/#/record/${item.id}`,
            note: [ent.legalName.name, ent.legalAddress && ent.legalAddress.city, ent.legalAddress && ent.legalAddress.country].filter(Boolean).join(' · ')
          });
        }
      });
    }
    report.quickLinks = [
      ['Судебные решения (SudAct)', `https://sudact.ru/regular/doc/?regular-txt=${encodeURIComponent(q)}`],
      ['Научные публикации (КиберЛенинка)', `https://cyberleninka.ru/search?q=${encodeURIComponent(q)}`],
      ['Руспрофиль (ИП / Директора / Учредители)', `https://www.rusprofile.ru/search?query=${encodeURIComponent(q)}`],
      ['Яндекс — точное упоминание', `https://yandex.ru/search/?text=${encodeURIComponent('"' + q + '"')}`],
      ['Google — документы PDF/DOCX', `https://www.google.com/search?q=${encodeURIComponent('"' + q + '" (filetype:pdf OR filetype:docx OR filetype:xlsx)')}`]
    ];
  }

  report.score = Math.max(10, Math.min(98, report.score));
  report.verdict =
    report.score >= 72 ? 'Подтверждённый цифровой след с реальной историей и привязками' :
    report.score >= 45 ? 'Умеренный цифровой след — есть зацепки для цепной проверки' :
    'Слабый или свежий след — проверьте по открытым реестрам и локальным таблицам';

  return report;
}

/* ─────────── Расшифровка VIN (WMI + год + открытый API NHTSA) ─────────── */
async function decodeVinFull(rawVin) {
  const vin = String(rawVin || '').trim().toUpperCase();
  const wmi = vin.slice(0, 3);
  const yearChar = vin[9];
  const facts = [
    ['VIN-код (17 знаков)', vin],
    ['Код завода WMI', `${wmi} — ${WMI_PLANTS[wmi] || (vin[0] === 'X' || vin[0] === 'Z' ? 'Сборка РФ / СНГ' : vin[0] === 'J' ? 'Япония' : vin[0] === 'W' ? 'Германия' : vin[0] === 'K' ? 'Южная Корея' : vin[0] === 'L' ? 'Китай' : vin[0] === '1' || vin[0] === '4' || vin[0] === '5' ? 'США' : 'Международный завод')}`],
    ['Модельный год по 10-му знаку', VIN_YEAR_MAP[yearChar] ? String(VIN_YEAR_MAP[yearChar]) : 'Определяется по базе марки'],
    ['Серийный номер кузова (VIS)', vin.slice(11)]
  ];

  const nhtsa = await fetchJsonSafe(`https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(vin)}?format=json`, 6000);
  const r = nhtsa && Array.isArray(nhtsa.Results) && nhtsa.Results[0];
  if (r) {
    if (r.Make) facts.push(['Марка (NHTSA)', r.Make]);
    if (r.Model) facts.push(['Модель', r.Model]);
    if (r.ModelYear) facts.push(['Год выпуска по базе', r.ModelYear]);
    if (r.BodyClass) facts.push(['Тип кузова', r.BodyClass]);
    if (r.DisplacementL || r.EngineCylinders) facts.push(['Двигатель', [r.DisplacementL && (r.DisplacementL + ' л'), r.EngineCylinders && (r.EngineCylinders + ' цил.'), r.FuelTypePrimary].filter(Boolean).join(' · ')]);
    if (r.PlantCity || r.PlantCountry) facts.push(['Город и страна сборки', [r.PlantCity, r.PlantCountry].filter(Boolean).join(', ')]);
  }
  return { vin, facts };
}

/* ─────────── Стили глобального обновления v7.0 ─────────── */
function injectNexusStyles() {
  if ($('#ge-nexus7-css')) return;
  const st = document.createElement('style');
  st.id = 'ge-nexus7-css';
  st.textContent = `
/* OLED Чистый Чёрный режим (экономия заряда на телефоне и максимальный контраст) */
body.oled-pure, body.oled-pure #bg { background:#000000 !important; }
body.oled-pure .panel, body.oled-pure .card, body.oled-pure .stat, body.oled-pure .ops-card, body.oled-pure #sidebar, body.oled-pure #topbar {
  background:#050507 !important;
  border-color:rgba(255,255,255,.12) !important;
}

/* Полоса Цепного Поиска (Pivot Trail) */
.nx-trail{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:10px 13px;margin:0 0 14px;border-radius:12px;background:rgba(15,15,21,.92);border:1px solid rgba(255,255,255,.1)}
.nx-trail-lbl{font:600 10px/1 'JetBrains Mono',monospace;letter-spacing:.12em;color:#e2232e;text-transform:uppercase;margin-right:4px}
.nx-step{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:99px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:#e6e6ee;font:500 12px/1 'JetBrains Mono',monospace;cursor:pointer;transition:all .15s}
.nx-step:hover,.nx-step.last{border-color:#e2232e;background:rgba(226,35,46,.2);color:#fff}
.nx-arrow{color:#757584;font-size:12px}

/* Сводное Досье и Радар Утечек */
.nx-dos-card{border-radius:14px;border:1px solid rgba(255,255,255,.11);background:linear-gradient(168deg,rgba(19,19,26,.96),rgba(10,10,15,.98));padding:18px;margin-top:14px}
.nx-dos-head{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding-bottom:14px;border-bottom:1px solid rgba(255,255,255,.09)}
.nx-avatar{width:68px;height:68px;border-radius:14px;border:1.5px solid #e2232e;object-fit:cover;background:#0d0d12;flex-shrink:0}
.nx-score-ring{min-width:74px;padding:8px 12px;border-radius:12px;border:1px solid rgba(226,35,46,.48);background:rgba(139,0,0,.2);text-align:center;margin-left:auto}
.nx-score-ring b{display:block;font:700 22px/1 'JetBrains Mono',monospace;color:#fff}
.nx-score-ring small{font:600 9px/1.2 'JetBrains Mono',monospace;color:#ff8a92;text-transform:uppercase}

.nx-grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}
.nx-box{border-radius:12px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.02);padding:14px}
.nx-box h4{margin:0 0 10px;font:600 11.5px/1.3 'JetBrains Mono',monospace;letter-spacing:.09em;color:#e2232e;text-transform:uppercase}
.nx-kv{display:grid;grid-template-columns:150px 1fr;gap:6px 12px;font-size:13px}
.nx-kv dt{color:#8f8f9d}
.nx-kv dd{margin:0;color:#f3f3f7;font-weight:500;word-break:break-word}
.nx-breach{padding:10px 12px;border-radius:10px;border-left:3px solid #e2232e;background:#0d0d13;margin-bottom:8px}
.nx-breach b{color:#fff;font-size:13.5px}
.nx-breach small{display:block;color:#9d9daa;font-size:11.5px;margin-top:3px}
.nx-prof{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:#0d0d13;margin-bottom:7px;flex-wrap:wrap}

/* Шторка сравнения фото Было / Стало */
.nx-cmp-stage{position:relative;width:100%;max-width:820px;height:400px;margin:12px auto 0;border-radius:13px;border:1px solid rgba(255,255,255,.15);background:#07070a;overflow:hidden;touch-action:none;user-select:none}
.nx-cmp-stage canvas{width:100%;height:100%;display:block;cursor:ew-resize}
.nx-cmp-stage.crop-mode canvas{cursor:crosshair}

/* Локальные таблицы */
.nx-ldb-stats{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
.nx-ldb-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 11px;border-radius:9px;border:1px solid rgba(255,255,255,.14);background:#101016;font-size:12px;color:#e4e4ec}

/* Экран ПИН-блокировки */
.nx-lock-screen{position:fixed;inset:0;z-index:200000;background:radial-gradient(circle at 50% 35%,#1a080b 0%,#050507 68%);display:none;flex-direction:column;align-items:center;justify-content:center;padding:24px;font-family:'IBM Plex Sans',sans-serif;color:#f5f5f8}
.nx-lock-screen.on{display:flex}
.nx-pin-card{width:min(340px,100%);padding:24px 20px;border-radius:20px;border:1px solid rgba(226,35,46,.42);background:rgba(12,12,17,.96);box-shadow:0 28px 80px rgba(0,0,0,.95);text-align:center}
.nx-pin-dots{display:flex;justify-content:center;gap:10px;margin:16px 0 18px;min-height:16px}
.nx-pin-dots i{width:13px;height:13px;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);background:transparent;transition:all .14s}
.nx-pin-dots i.filled{background:#e2232e;border-color:#ff4d57;box-shadow:0 0 12px rgba(226,35,46,.8)}
.nx-pin-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.nx-pin-pad button{height:54px;border-radius:13px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.04);color:#fff;font:600 20px/1 'JetBrains Mono',monospace;cursor:pointer;transition:all .14s}
.nx-pin-pad button:hover,.nx-pin-pad button:active{border-color:#e2232e;background:rgba(226,35,46,.24)}

@media(max-width:820px){
  .nx-grid2{grid-template-columns:1fr}
  .nx-kv{grid-template-columns:1fr;gap:2px}
  .nx-kv dd{margin-bottom:7px}
  .nx-cmp-stage{height:290px}
}
`;
  document.head.appendChild(st);
}

/* ─────────── Отрисовка Цепочки Поиска (Pivot Trail) ─────────── */
function renderAllTrails() {
  $$('.nx-trail-slot').forEach(slot => {
    if (!NX.trail.length) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML = `
      <div class="nx-trail">
        <span class="nx-trail-lbl">⛓ Цепочка следа:</span>
        ${NX.trail.map((step, i) => `
          ${i > 0 ? '<span class="nx-arrow">→</span>' : ''}
          <button type="button" class="nx-step ${i === NX.trail.length - 1 ? 'last' : ''}" data-trail-q="${esc(step.q)}">${esc(step.q)}</button>
        `).join('')}
        ${NX.trail.length >= 2 ? `<button type="button" class="btn btn-sm btn-primary" style="margin-left:auto" data-trail-act="graph">🕸 В граф связей</button>` : ''}
        <button type="button" class="btn btn-sm btn-ghost" data-trail-act="clear" title="Очистить цепочку">✕</button>
      </div>`;

    $$('[data-trail-q]', slot).forEach(b => {
      b.onclick = () => runDossierInUi(b.dataset.trailQ);
    });
    $$('[data-trail-act]', slot).forEach(b => {
      b.onclick = () => {
        if (b.dataset.trailAct === 'clear') {
          NX.trail = [];
          saveTrail();
          renderAllTrails();
        } else if (b.dataset.trailAct === 'graph' && window.GE && GE.db) {
          let prevId = null;
          NX.trail.forEach(st => {
            const k = st.kind;
            const type = (k === 'email' || k === 'nick' || k === 'phone' || k === 'person_text') ? 'person' : 'source';
            let rec = GE.db.findTitle(st.q, type);
            if (!rec) rec = GE.db.add(type, { title: st.q, notes: 'Узел цепного поиска v7.0', reliability: 'C', credibility: '3' }, true);
            if (prevId && prevId !== rec.id) GE.db.link(prevId, rec.id, 'цепной след');
            prevId = rec.id;
          });
          GE.save();
          GE.toast(`Цепочка из ${NX.trail.length} шагов перенесена на Граф связей!`);
          location.hash = '#/connections';
        }
      };
    });
  });
}

function runDossierInUi(query) {
  if (location.hash !== '#/search') location.hash = '#/search';
  if (window.GE && GE.search && GE.search.setMode) GE.search.setMode('dossier');
  const inp = $('#nx-dos-q');
  if (inp) {
    inp.value = query;
    $('#nx-dos-form')?.dispatchEvent(new Event('submit', { cancelable: true }));
  }
}

/* ═════════════ МОНТАЖ НОВЫХ ВКЛАДОК В РАЗДЕЛ «ПОИСК» (ЭТАПЫ 1, 2, 3, 6) ═════════════ */
function mountSearchUpgrades() {
  const tabs = $('#search-mode-tabs');
  const searchSec = $('.view[data-view="search"]');
  if (!tabs || !searchSec || $('#nx-dos-pane')) return;

  // Вставляем 3 новые вкладки в начало и конец панели режимов Поиска
  const btnDos = document.createElement('button');
  btnDos.dataset.smode = 'dossier';
  btnDos.innerHTML = '★ Сводное досье и Утечки';
  tabs.insertBefore(btnDos, tabs.firstChild);

  const btnReg = document.createElement('button');
  btnReg.dataset.smode = 'registries';
  btnReg.innerHTML = '🏛 Реестры, ИНН и Авто VIN';
  tabs.appendChild(btnReg);

  const btnLdb = document.createElement('button');
  btnLdb.dataset.smode = 'localdb';
  btnLdb.innerHTML = '📂 Мои локальные таблицы';
  tabs.appendChild(btnLdb);

  [btnDos, btnReg, btnLdb].forEach(b => {
    b.addEventListener('click', () => {
      if (window.GE && GE.search && GE.search.setMode) GE.search.setMode(b.dataset.smode);
    });
  });

  // Слот цепочки следа также в Одиночном скане
  const singlePane = $('[data-spane="single"]', searchSec);
  if (singlePane && !singlePane.querySelector('.nx-trail-slot')) {
    const slot = document.createElement('div');
    slot.className = 'nx-trail-slot';
    singlePane.insertBefore(slot, singlePane.firstChild);
  }

  // 1) Панель Сводного Досье + Радара Утечек
  const dosPane = document.createElement('div');
  dosPane.id = 'nx-dos-pane';
  dosPane.className = 'tab-pane';
  dosPane.dataset.spane = 'dossier';
  dosPane.innerHTML = `
    <div class="nx-trail-slot"></div>
    <div class="panel">
      <div class="panel-h">Сводное Досье в 1 клик и Легальный Радар Утечек<small>почта, @ник, телефон, домен, ИНН/ОГРН, VIN или ФИО — без закрытых паролей</small></div>
      <form class="omni omni-xl" id="nx-dos-form" autocomplete="off">
        <svg class="ic"><use href="#i-target"/></svg>
        <input id="nx-dos-q" placeholder="Введите email, @никнейм, +79..., домен, ИНН, 17-значный VIN или имя компании…">
        <button class="btn btn-primary" type="submit">Собрать досье</button>
      </form>
      <div class="chips" style="margin-top:10px">
        <button type="button" class="chip" data-nx-smp="@torvalds">Пример @никнейма</button>
        <button type="button" class="chip" data-nx-smp="+7 (916) 482-19-04">Пример телефона РФ</button>
        <button type="button" class="chip" data-nx-smp="linkedin.com">Пример радара утечек домена</button>
        <button type="button" class="chip" data-nx-smp="7707083893">Пример проверки ИНН</button>
        <button type="button" class="chip" data-nx-smp="5YJ3E1EA7KF317000">Пример расшифровки VIN</button>
      </div>
      <div id="nx-dos-out"><div class="muted" style="margin-top:14px;font-size:13px">Введите любую цель выше: система параллельно проверит живые профили, аватарки, почтовые серверы, возраст доменов, телефонную ёмкость и открытый каталог известных инцидентов безопасности, а затем позволит углубляться по каждой найденной зацепке в один клик.</div></div>
    </div>`;
  searchSec.appendChild(dosPane);

  // 2) Панель Открытых Реестров, ИНН/ОГРН, Авто VIN и Машины Времени
  const regPane = document.createElement('div');
  regPane.className = 'tab-pane';
  regPane.dataset.spane = 'registries';
  regPane.innerHTML = `
    <div class="nx-grid2" style="margin-top:0">
      <div class="panel">
        <div class="panel-h">Проверка человека по открытым реестрам<small>суды, ИП, наука, архивы</small></div>
        <div class="stack" style="gap:9px">
          <label class="field"><span>Фамилия Имя Отчество (или Имя + Фамилия)</span><input class="input" id="rg-fio" placeholder="например: Громов Игорь Викторович"></label>
          <div class="form-grid">
            <label class="field"><span>Город / Регион</span><input class="input" id="rg-city" placeholder="Санкт-Петербург"></label>
            <label class="field"><span>Доп. слово / ВУЗ / фирма</span><input class="input" id="rg-kw" placeholder="порт, логистика, год…"></label>
          </div>
          <button type="button" class="btn btn-primary" id="rg-fio-go">Сформировать карточки реестров</button>
          <div id="rg-fio-out"></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h">Проверка ИНН / ОГРН и Юридических лиц<small>контрольное число ФНС + регион</small></div>
        <div class="stack" style="gap:9px">
          <label class="field"><span>ИНН (10/12 цифр), ОГРН (13/15 цифр) или название компании</span><input class="input mono" id="rg-inn" placeholder="7707083893 или ООО Северный Причал"></label>
          <button type="button" class="btn btn-primary" id="rg-inn-go">Проверить по алгоритму ФНС и реестрам</button>
          <div id="rg-inn-out"></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h">Расшифровка VIN-номера автомобиля<small>завод WMI + год + база NHTSA</small></div>
        <div class="stack" style="gap:9px">
          <label class="field"><span>17-значный VIN кузова</span><input class="input mono" id="rg-vin" maxlength="17" placeholder="XTA219010K0584123 или 5YJ3E1EA7KF317000"></label>
          <button type="button" class="btn btn-primary" id="rg-vin-go">Расшифровать автомобиль</button>
          <div id="rg-vin-out"></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-h">Машина Времени для сайтов и страниц<small>удалённые и старые копии</small></div>
        <div class="stack" style="gap:9px">
          <label class="field"><span>Адрес сайта или удалённой страницы</span><input class="input mono" id="rg-wb" placeholder="example.org/about"></label>
          <button type="button" class="btn btn-primary" id="rg-wb-go">Найти архивные снимки прошлых лет</button>
          <div id="rg-wb-out"></div>
        </div>
      </div>
    </div>`;
  searchSec.appendChild(regPane);

  // 3) Панель «Мои локальные таблицы» (100% офлайн на устройстве, 0 байт в интернет!)
  const ldbPane = document.createElement('div');
  ldbPane.className = 'tab-pane';
  ldbPane.dataset.spane = 'localdb';
  ldbPane.innerHTML = `
    <div class="panel">
      <div class="panel-h">Мои локальные таблицы и справочники<small>мгновенный офлайн-поиск на вашем устройстве — файлы никуда не загружаются</small></div>
      <p class="muted" style="font-size:13px;margin-bottom:12px">Подключите любые свои рабочие файлы <b style="color:#fff">CSV, TSV, TXT или JSON</b> с телефона или компьютера (выгрузки открытых реестров, списки контактов, журналы пропусков, описи архива). Поиск идёт прямо в оперативной памяти браузера за доли секунды и <b style="color:#fff">не отправляет ни одного байта в сеть</b>.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">
        <label class="btn btn-primary" style="position:relative;cursor:pointer">+ Выбрать файлы с устройства (.csv, .txt, .tsv, .json)<input type="file" id="nx-ldb-files" multiple accept=".csv,.tsv,.txt,.json,.jsonl,.log" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
        <button type="button" class="btn" id="nx-ldb-demo">Загрузить демонстрационный реестр</button>
        <button type="button" class="btn btn-ghost" id="nx-ldb-clear">Очистить память</button>
      </div>
      <div class="nx-ldb-stats" id="nx-ldb-stats"></div>
      <div class="omni" style="margin-top:10px">
        <svg class="ic"><use href="#i-search"/></svg>
        <input id="nx-ldb-q" placeholder="Введите ФИО, телефон, номер машины, адрес, почту или любое слово для мгновенного поиска по вашим таблицам…">
      </div>
      <div id="nx-ldb-out" style="margin-top:14px"><div class="muted" style="font-size:13px">Таблицы пока не выбраны. Нажмите «Выбрать файлы с устройства» или «Загрузить демонстрационный реестр», чтобы протестировать мгновенный поиск.</div></div>
    </div>`;
  searchSec.appendChild(ldbPane);

  wireDossierTab(dosPane);
  wireRegistriesTab(regPane);
  wireLocalDbTab(ldbPane);
  renderAllTrails();

  // При обычном скане также пишем шаг в Цепочку следа
  const omniSearch = $('#omni-search');
  if (omniSearch) {
    omniSearch.addEventListener('submit', () => {
      const val = $('#search-q')?.value.trim();
      if (val) pushTrail(val);
    });
  }
}

function wireDossierTab(pane) {
  $$('[data-nx-smp]', pane).forEach(b => {
    b.onclick = () => {
      $('#nx-dos-q', pane).value = b.dataset.nxSmp;
      $('#nx-dos-form', pane).dispatchEvent(new Event('submit', { cancelable: true }));
    };
  });

  $('#nx-dos-form', pane).addEventListener('submit', async ev => {
    ev.preventDefault();
    const q = $('#nx-dos-q', pane).value.trim();
    if (!q) return;
    const out = $('#nx-dos-out', pane);
    out.innerHTML = `<div class="row" style="margin-top:16px"><span class="spinner"></span><span class="muted">Собираю сводное досье и проверяю радар инцидентов по цели «${esc(q)}»…</span></div>`;
    const rep = await buildUnifiedDossier(q);

    out.innerHTML = `
      <div class="nx-dos-card">
        <div class="nx-dos-head">
          ${rep.avatar ? `<img class="nx-avatar" src="${esc(rep.avatar)}" alt="Аватар цели">` : `<div class="nx-avatar" style="display:grid;place-items:center;font:700 22px 'Cinzel',serif;color:#e2232e">◉</div>`}
          <div style="min-width:0;flex:1">
            <div class="mono" style="font-size:10.5px;color:#e2232e;text-transform:uppercase">Сводная анкета цели · ${esc(rep.kind.toUpperCase())}</div>
            <div style="font:600 20px/1.25 'IBM Plex Sans',sans-serif;color:#fff;margin-top:3px;word-break:break-all">${esc(rep.query)}</div>
            <div style="font-size:13px;color:#b8b8c6;margin-top:4px">${esc(rep.verdict)}</div>
          </div>
          <div class="nx-score-ring">
            <b>${rep.score}%</b>
            <small>Индекс следа</small>
          </div>
        </div>

        <div class="row" style="margin-top:12px;gap:7px;flex-wrap:wrap">
          <button type="button" class="btn btn-primary btn-sm" id="nx-save-dossier">+ Сохранить как карточку в базу</button>
          <button type="button" class="btn btn-sm" id="nx-send-single">🔍 Полный скан по 180+ источникам</button>
        </div>

        <div class="nx-grid2">
          <div class="nx-box">
            <h4>Ключевые установленные факты</h4>
            <dl class="nx-kv">
              ${rep.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}
            </dl>
            ${rep.pivots.length ? `
              <h4 style="margin-top:14px">Цепной переход (Копнуть глубже →)</h4>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${rep.pivots.map(p => `<button type="button" class="btn btn-sm btn-primary" data-nx-pivot="${esc(p.val)}">${esc(p.val)} →</button>`).join('')}
              </div>` : ''}
          </div>

          <div class="nx-box">
            <h4>Легальный радар инцидентов и профили</h4>
            ${rep.breaches.length ? rep.breaches.map(b => `
              <div class="nx-breach">
                <b>⚠ ${esc(b.title)} (${esc(b.date)})</b>
                <small>Затронутые категории сведений: ${esc(b.classes)}</small>
              </div>`).join('') : '<div class="muted" style="font-size:12.5px;margin-bottom:10px">В открытых сводках об инцидентах утечек прямых срабатываний не отмечено.</div>'}

            ${rep.profiles.map(pr => `
              <div class="nx-prof">
                <div>
                  <div style="font-size:13px;color:#fff"><b>${esc(pr.site)}</b> · <span class="mono">${esc(pr.handle)}</span></div>
                  <div style="font-size:11.5px;color:#9d9daa">${esc(pr.note)}</div>
                </div>
                <a class="btn btn-sm" href="${esc(pr.url)}" target="_blank" rel="noopener noreferrer">Открыть ↗</a>
              </div>`).join('')}

            ${rep.quickLinks.length ? `
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
                ${rep.quickLinks.map(([lbl, u]) => `<a class="btn btn-sm" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(lbl)} ↗</a>`).join('')}
              </div>` : ''}
          </div>
        </div>
      </div>`;

    $$('[data-nx-pivot]', out).forEach(b => {
      b.onclick = () => runDossierInUi(b.dataset.nxPivot);
    });

    $('#nx-send-single', out).onclick = () => {
      if (window.GE && GE.search) {
        GE.search.setMode('single');
        GE.search.setQuery(rep.query, 'auto', true);
      }
    };

    $('#nx-save-dossier', out).onclick = () => {
      if (!window.GE || !GE.db) return;
      const summaryLines = rep.facts.map(([k, v]) => `- **${k}:** ${v}`);
      if (rep.profiles.length) summaryLines.push('\n### Найденные профили\n' + rep.profiles.map(p => `- ${p.site}: ${p.handle} (${p.url})`).join('\n'));
      if (rep.breaches.length) summaryLines.push('\n### Известные инциденты площадок\n' + rep.breaches.map(b => `- ${b.title} (${b.date}) — ${b.classes}`).join('\n'));

      const recType = (rep.kind === 'domain' || rep.kind === 'inn') ? 'org' : (rep.kind === 'vin' || rep.kind === 'ip') ? 'source' : 'person';
      const created = GE.db.add(recType, {
        title: rep.query,
        notes: summaryLines.join('\n'),
        tags: ['сводное-досье', rep.kind],
        reliability: 'B',
        credibility: '2'
      });
      GE.toast('Сводное досье сохранено в вашу базу!');
      GE.openRecord(created.id);
    };
  });
}

function wireRegistriesTab(pane) {
  $('#rg-fio-go', pane).onclick = () => {
    const fio = $('#rg-fio', pane).value.trim();
    const city = $('#rg-city', pane).value.trim();
    const kw = $('#rg-kw', pane).value.trim();
    if (!fio) return GE.toast('Введите фамилию и имя', { type: 'warn' });
    const full = [fio, city, kw].filter(Boolean).join(' ');
    const links = [
      ['Судебные решения РФ (SudAct)', `https://sudact.ru/regular/doc/?regular-txt=${encodeURIComponent('"' + fio + '" ' + city)}`],
      ['ГАС «Правосудие» (поиск по судам)', `https://www.google.com/search?q=${encodeURIComponent('site:sudrf.ru "' + fio + '" ' + city)}`],
      ['ИП и бизнес-связи (Руспрофиль)', `https://www.rusprofile.ru/search?query=${encodeURIComponent(fio)}`],
      ['Единый реестр банкротств (Федресурс)', `https://fedresurs.ru/search/person? searchString=${encodeURIComponent(fio)}`],
      ['ФССП — официальная проверка производств', 'https://fssp.gov.ru/iss/ip'],
      ['Научные статьи и вузы (КиберЛенинка)', `https://cyberleninka.ru/search?q=${encodeURIComponent(fio)}`],
      ['ВКонтакте / Соцсети / Форумы', `https://yandex.ru/search/?text=${encodeURIComponent('"' + fio + '" ' + [city, kw].filter(Boolean).join(' '))}`],
      ['Документы PDF / Списки / Приказы', `https://www.google.com/search?q=${encodeURIComponent('"' + fio + '" ' + city + ' (filetype:pdf OR filetype:doc OR filetype:xlsx)')}`]
    ];
    $('#rg-fio-out', pane).innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:7px;margin-top:8px">${links.map(([t, u]) => `<a class="btn btn-sm" style="justify-content:space-between" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span>${esc(t)}</span><span>↗</span></a>`).join('')}</div><div class="muted" style="font-size:11.5px;margin-top:6px">Запрос подготовлен для: <b>${esc(full)}</b></div>`;
  };

  $('#rg-inn-go', pane).onclick = async () => {
    const val = $('#rg-inn', pane).value.trim();
    if (!val) return;
    const out = $('#rg-inn-out', pane);
    const tax = analyzeRuTaxId(val);
    let html = '';
    if (tax) {
      html += `<div class="nx-breach" style="border-left-color:${tax.valid ? '#f3f3f5' : '#e2232e'}">
        <b>${esc(tax.kind)}: ${esc(tax.code)}</b>
        <small>${tax.valid ? '✓ Контрольное число ФНС верное' : '✕ Ошибка контрольной цифры'} · Регион: <b>${esc(tax.region)}</b>${tax.year ? ' · Год: ' + esc(tax.year) : ''}</small>
      </div>`;
    }
    html += `<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:8px">
      <a class="btn btn-sm" href="https://egrul.nalog.ru/index.html" target="_blank" rel="noopener noreferrer">ЕГРЮЛ ФНС РФ ↗</a>
      <a class="btn btn-sm" href="https://www.rusprofile.ru/search?query=${encodeURIComponent(val)}" target="_blank" rel="noopener noreferrer">Руспрофиль ↗</a>
      <a class="btn btn-sm" href="https://kad.arbitr.ru/" target="_blank" rel="noopener noreferrer">Арбитражные дела ↗</a>
      <a class="btn btn-sm" href="https://zakupki.gov.ru/epz/order/extendedsearch/results.html?searchString=${encodeURIComponent(val)}" target="_blank" rel="noopener noreferrer">Госзакупки ↗</a>
    </div>`;
    out.innerHTML = html;
  };

  $('#rg-vin-go', pane).onclick = async () => {
    const val = $('#rg-vin', pane).value.trim().toUpperCase();
    if (val.length < 11) return GE.toast('Введите полный 17-значный VIN-номер кузова', { type: 'warn' });
    const out = $('#rg-vin-out', pane);
    out.innerHTML = '<div class="muted">Расшифровываю завод WMI и запрашиваю базу NHTSA…</div>';
    const res = await decodeVinFull(val);
    out.innerHTML = `
      <div class="nx-box" style="margin-top:6px">
        <dl class="nx-kv">${res.facts.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        <div class="row" style="margin-top:10px;gap:6px;flex-wrap:wrap">
          <a class="btn btn-sm" href="https://гибдд.рф/check/auto" target="_blank" rel="noopener noreferrer">ГИБДД РФ ↗</a>
          <a class="btn btn-sm" href="https://www.reestr-zalogov.ru/search/index" target="_blank" rel="noopener noreferrer">Реестр залогов ↗</a>
        </div>
      </div>`;
  };

  $('#rg-wb-go', pane).onclick = async () => {
    const raw = $('#rg-wb', pane).value.trim();
    if (!raw) return;
    const out = $('#rg-wb-out', pane);
    out.innerHTML = '<div class="muted">Проверяю сохранённые снимки в Internet Archive…</div>';
    const data = await fetchJsonSafe(`https://archive.org/wayback/available?url=${encodeURIComponent(raw)}`, 6000);
    const snap = data && data.archived_snapshots && data.archived_snapshots.closest;
    out.innerHTML = `
      <div class="nx-box" style="margin-top:6px">
        ${snap ? `<div style="font-size:13px;color:#fff;margin-bottom:8px">✓ Найден архивный снимок от <b>${esc(snap.timestamp.slice(0, 4))}-${esc(snap.timestamp.slice(4, 6))}-${esc(snap.timestamp.slice(6, 8))}</b></div>
        <a class="btn btn-sm btn-primary" href="${esc(snap.url)}" target="_blank" rel="noopener noreferrer">Открыть сохранённую копию ↗</a>` : '<div class="muted" style="font-size:12.5px;margin-bottom:8px">Прямой снимок в быстром индексе не отмечен — проверьте полный календарь копий ниже:</div>'}
        <a class="btn btn-sm" style="margin-left:6px" href="https://web.archive.org/web/*/${encodeURIComponent(raw)}" target="_blank" rel="noopener noreferrer">Календарь всех копий за все годы ↗</a>
      </div>`;
  };
}

/* ═════════════ ЭТАП 6: МОИ ЛОКАЛЬНЫЕ ТАБЛИЦЫ (100% ОФЛАЙН) ═════════════ */
function splitCsvLine(line, delim) {
  const out = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
      else inQ = !inQ;
    } else if (ch === delim && !inQ) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function parseTableText(name, text) {
  const cleanName = String(name || 'table.csv').toLowerCase();
  const lines = String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim().length > 0);
  if (!lines.length) return null;
  if (cleanName.endsWith('.json') || cleanName.endsWith('.jsonl')) {
    try {
      const arr = cleanName.endsWith('.jsonl')
        ? lines.map(l => JSON.parse(l))
        : (Array.isArray(JSON.parse(text)) ? JSON.parse(text) : [JSON.parse(text)]);
      const keys = Array.from(new Set(arr.slice(0, 50).flatMap(o => Object.keys(o || {})))).slice(0, 12);
      const rows = arr.map(o => keys.map(k => String(o && o[k] != null ? o[k] : '')));
      return { id: Date.now() + '_' + Math.random(), name, headers: keys.length ? keys : ['Запись'], rows };
    } catch (_) {}
  }
  const first = lines[0];
  const hasTab = first.includes('\t');
  const hasSemi = first.includes(';');
  const hasComma = first.includes(',');
  const hasPipe = first.includes('|');
  if (!hasTab && !hasSemi && !hasComma && !hasPipe) {
    return { id: Date.now() + '_' + Math.random(), name, headers: ['Строка текста'], rows: lines.map(l => [l.trim()]) };
  }
  const delim = hasTab ? '\t' : (hasSemi && splitCsvLine(first, ';').length >= splitCsvLine(first, ',').length) ? ';' : hasComma ? ',' : '|';
  const headers = splitCsvLine(lines[0], delim);
  const rows = lines.slice(1).map(l => splitCsvLine(l, delim));
  return { id: Date.now() + '_' + Math.random(), name, headers, rows };
}

function wireLocalDbTab(pane) {
  const statsEl = $('#nx-ldb-stats', pane);
  const outEl = $('#nx-ldb-out', pane);
  const qInp = $('#nx-ldb-q', pane);

  const renderStatsAndSearch = () => {
    const totalRows = NX.localTables.reduce((s, t) => s + t.rows.length, 0);
    statsEl.innerHTML = NX.localTables.map(t => `<span class="nx-ldb-pill">📄 <b>${esc(t.name)}</b> · строк: ${t.rows.length.toLocaleString('ru-RU')}</span>`).join('');
    if (!NX.localTables.length) {
      outEl.innerHTML = '<div class="muted" style="font-size:13px">Таблицы в память не загружены. Выберите свои файлы CSV / TXT / JSON выше или нажмите «Загрузить демонстрационный реестр».</div>';
      return;
    }
    const q = qInp.value.trim().toLowerCase();
    if (!q) {
      outEl.innerHTML = `<div class="muted" style="font-size:13px">Готово к мгновенному поиску! Подключено таблиц: <b style="color:#fff">${NX.localTables.length}</b>, всего строк в памяти: <b style="color:#fff">${totalRows.toLocaleString('ru-RU')}</b>. Начните печатать запрос в поле выше.</div>`;
      return;
    }
    const terms = q.split(/\s+/).filter(Boolean);
    const matches = [];
    for (const tbl of NX.localTables) {
      for (let r = 0; r < tbl.rows.length; r++) {
        const row = tbl.rows[r];
        const joined = row.join(' ').toLowerCase();
        if (terms.every(tm => joined.includes(tm))) {
          matches.push({ tbl, row, idx: r + 1 });
          if (matches.length >= 80) break;
        }
      }
      if (matches.length >= 80) break;
    }

    if (!matches.length) {
      outEl.innerHTML = `<div class="muted">По запросу «${esc(qInp.value)}» совпадений в подключённых таблицах не найдено.</div>`;
      return;
    }

    outEl.innerHTML = `
      <div class="mono" style="font-size:11px;color:#e2232e;margin-bottom:8px">НАЙДЕНО СОВПАДЕНИЙ: ${matches.length}${matches.length >= 80 ? '+ (показаны первые 80)' : ''}</div>
      <div style="display:grid;gap:8px">
        ${matches.map((m, mi) => `
          <div class="nx-box" style="padding:11px 13px">
            <div class="row" style="justify-content:space-between;margin-bottom:6px">
              <span class="mono" style="font-size:10.5px;color:#9d9daa">${esc(m.tbl.name)} · строка #${m.idx}</span>
              <button type="button" class="btn btn-sm" data-ldb-save="${mi}">+ Сохранить в базу</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px">
              ${m.row.map((cell, ci) => cell ? `<span><span style="color:#8f8f9d">${esc(m.tbl.headers[ci] || ('Поле ' + (ci + 1)))}:</span> <b style="color:#fff">${esc(cell)}</b></span>` : '').join('')}
            </div>
          </div>`).join('')}
      </div>`;

    $$('[data-ldb-save]', outEl).forEach(b => {
      b.onclick = () => {
        const m = matches[+b.dataset.ldbSave];
        if (!m || !window.GE || !GE.db) return;
        const body = m.row.map((c, ci) => `${m.tbl.headers[ci] || ('Поле ' + (ci + 1))}: ${c}`).join('\n');
        const rec = GE.db.add('source', {
          title: m.row[0] || ('Запись из ' + m.tbl.name),
          kind: 'Локальный реестр: ' + m.tbl.name,
          notes: body,
          reliability: 'B',
          credibility: '2'
        });
        GE.toast('Строка сохранена как карточка в вашу базу!');
        GE.openRecord(rec.id);
      };
    });
  };

  $('#nx-ldb-files', pane).addEventListener('change', async ev => {
    const files = Array.from(ev.target.files || []);
    for (const f of files) {
      const txt = await f.text();
      const parsed = parseTableText(f.name, txt);
      if (parsed) NX.localTables.push(parsed);
    }
    ev.target.value = '';
    renderStatsAndSearch();
    if (files.length && window.GE) GE.toast(`Подключено локальных таблиц: ${files.length} (без отправки в сеть)`);
  });

  $('#nx-ldb-demo', pane).onclick = () => {
    const sampleCsv = [
      'Объект / ФИО;Роль / Статус;Контакт / Номер;Адрес / Привязка;Примечание архива',
      'ООО Северный Причал;Оператор склада № 4;ИНН 7805412098;Санкт-Петербург, Двинская 14;Договор аренды до 2027 г.',
      'Громов Игорь Викторович;Начальник смены;+7 (921) 540-18-72;Старый Причал, корп. 2;Магнитный пропуск № 02',
      'Камера КПП-Юг;Уличная купольная;IP 10.14.22.8;Угол набережной и склада № 4;Запись хранится 14 суток',
      'Лазарева Марина;Бухгалтер / Свидетель;m.lazareva@nord-pier.ru;СПб, Стачек 47;Выходила через проходную в 22:08',
      'Фургон ГАЗ Соболь;Транспорт поставщика;В482КТ178;Ворота № 3;Зафиксирован на АЗС в 22:19'
    ].join('\n');
    NX.localTables.push(parseTableText('Демо_Журнал_Объекта.csv', sampleCsv));
    qInp.value = 'Причал';
    renderStatsAndSearch();
  };

  $('#nx-ldb-clear', pane).onclick = () => {
    NX.localTables = [];
    qInp.value = '';
    renderStatsAndSearch();
  };

  qInp.addEventListener('input', renderStatsAndSearch);
}

/* ═══════════════════════════════════════════════════════════════
   ЭТАП 4: СРАВНЕНИЕ ФОТО «БЫЛО / СТАЛО» + НАЛОЖЕНИЕ + ВЫРЕЗКА ДЕТАЛИ
   ═══════════════════════════════════════════════════════════════ */
function mountPhotoCompare() {
  const imgSec = $('.view[data-view="images"]');
  if (!imgSec || $('#nx-photo-cmp')) return;

  const panel = document.createElement('div');
  panel.id = 'nx-photo-cmp';
  panel.className = 'panel';
  panel.style.marginBottom = '16px';
  panel.innerHTML = `
    <div class="panel-h">Сравнение двух снимков «Было / Стало» и Вырезка детали<small>шторка До/После, полупрозрачное наложение и лупа улик</small>
      <span class="ph-right">
        <button type="button" class="btn btn-sm" id="nxc-demo">Загрузить демо-пару</button>
      </span>
    </div>
    <div class="row" style="gap:8px;flex-wrap:wrap">
      <label class="btn btn-sm" style="position:relative;cursor:pointer">📷 Фото 1 (Было / Старый кадр)<input type="file" accept="image/*" id="nxc-f1" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
      <label class="btn btn-sm" style="position:relative;cursor:pointer">📷 Фото 2 (Стало / Новый кадр)<input type="file" accept="image/*" id="nxc-f2" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label>
      <div class="seg" id="nxc-modes">
        <button type="button" class="on" data-cmpm="split">Шторка До / После</button>
        <button type="button" data-cmpm="blend">Калька (Наложение)</button>
        <button type="button" data-cmpm="crop">Вырезать деталь</button>
      </div>
      <label id="nxc-alpha-wrap" class="hidden" style="display:inline-flex;align-items:center;gap:8px;font-size:12px;color:#c8c8d4">Прозрачность: <input type="range" id="nxc-alpha" min="0" max="100" value="50" style="accent-color:#e2232e"></label>
    </div>
    <div class="nx-cmp-stage hidden" id="nxc-stage"><canvas id="nxc-cv"></canvas></div>
    <div id="nxc-crop-out" class="row" style="margin-top:10px;gap:10px;align-items:center;flex-wrap:wrap"></div>`;

  const extra = $('.ent-extra', imgSec);
  if (extra) extra.appendChild(panel);
  else imgSec.appendChild(panel);

  const stage = $('#nxc-stage', panel);
  const cv = $('#nxc-cv', panel);
  const alphaWrap = $('#nxc-alpha-wrap', panel);
  const alphaInp = $('#nxc-alpha', panel);
  const cropOut = $('#nxc-crop-out', panel);

  const drawStage = () => {
    if (!NX.cmpImgA && !NX.cmpImgB) return;
    stage.classList.remove('hidden');
    stage.classList.toggle('crop-mode', NX.cmpMode === 'crop');
    alphaWrap.style.display = NX.cmpMode === 'blend' ? 'inline-flex' : 'none';

    const W = stage.clientWidth || 760;
    const H = stage.clientHeight || 380;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#07070a';
    g.fillRect(0, 0, W, H);

    const drawFit = img => {
      if (!img) return;
      const sc = Math.min(W / img.width, H / img.height);
      const dw = img.width * sc, dh = img.height * sc;
      g.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    };

    if (NX.cmpMode === 'split') {
      drawFit(NX.cmpImgB || NX.cmpImgA);
      const splitX = Math.round((NX.cmpPos / 100) * W);
      if (NX.cmpImgA) {
        g.save();
        g.beginPath();
        g.rect(0, 0, splitX, H);
        g.clip();
        drawFit(NX.cmpImgA);
        g.restore();
      }
      g.strokeStyle = '#e2232e';
      g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(splitX, 0); g.lineTo(splitX, H); g.stroke();
      g.fillStyle = '#e2232e';
      g.beginPath(); g.arc(splitX, H / 2, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff';
      g.font = '700 12px "JetBrains Mono",monospace';
      g.textAlign = 'center';
      g.fillText('↔', splitX, H / 2 + 4);
      g.textAlign = 'left';
      g.fillStyle = 'rgba(8,8,12,.82)';
      g.fillRect(10, 10, 68, 22);
      g.fillRect(W - 78, 10, 68, 22);
      g.fillStyle = '#fff';
      g.font = '600 10.5px "JetBrains Mono",monospace';
      g.fillText('БЫЛО', 22, 25);
      g.fillText('СТАЛО', W - 64, 25);
    } else if (NX.cmpMode === 'blend') {
      drawFit(NX.cmpImgA);
      if (NX.cmpImgB) {
        g.save();
        g.globalAlpha = NX.cmpAlpha / 100;
        drawFit(NX.cmpImgB);
        g.restore();
      }
    } else if (NX.cmpMode === 'crop') {
      drawFit(NX.cmpImgA || NX.cmpImgB);
      if (NX.cropRect) {
        const r = NX.cropRect;
        g.strokeStyle = '#e2232e';
        g.lineWidth = 2;
        g.setLineDash([5, 4]);
        g.strokeRect(r.x, r.y, r.w, r.h);
        g.setLineDash([]);
      }
    }
  };

  const readImgFile = file => new Promise(res => {
    const u = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => res(im);
    im.src = u;
  });

  $('#nxc-f1', panel).onchange = async e => { if (e.target.files[0]) { NX.cmpImgA = await readImgFile(e.target.files[0]); drawStage(); } };
  $('#nxc-f2', panel).onchange = async e => { if (e.target.files[0]) { NX.cmpImgB = await readImgFile(e.target.files[0]); drawStage(); } };

  $('#nxc-demo', panel).onclick = async () => {
    const makeDemo = (oldStyle) => {
      const c = document.createElement('canvas');
      c.width = 640; c.height = 360;
      const x = c.getContext('2d');
      x.fillStyle = oldStyle ? '#1b1817' : '#0f1015';
      x.fillRect(0, 0, 640, 360);
      x.fillStyle = oldStyle ? '#3a3230' : '#262730';
      x.fillRect(110, 90, 420, 210);
      // Окна дома
      for (let i = 0; i < 4; i++) {
        x.fillStyle = (i === 2 && !oldStyle) ? '#1a1a22' : '#d8d2c5';
        x.fillRect(145 + i * 95, 130, 52, 68);
      }
      // Калитка / вывеска, изменившаяся со временем
      x.fillStyle = oldStyle ? '#b3121b' : '#52525c';
      x.fillRect(285, 225, 70, 75);
      x.fillStyle = '#f3f3f5';
      x.font = '600 14px "JetBrains Mono",monospace';
      x.fillText(oldStyle ? 'АРХИВ 2009 · ДОМ № 14 (КРАСНАЯ КАЛИТКА)' : 'СОВРЕМЕННЫЙ СНИМОК · ОКНО № 3 ЗАЛОЖЕНО', 115, 68);
      const im = new Image();
      im.src = c.toDataURL();
      return new Promise(r => { im.onload = () => r(im); });
    };
    NX.cmpImgA = await makeDemo(true);
    NX.cmpImgB = await makeDemo(false);
    drawStage();
  };

  $$('#nxc-modes button', panel).forEach(b => {
    b.onclick = () => {
      $$('#nxc-modes button', panel).forEach(x => x.classList.toggle('on', x === b));
      NX.cmpMode = b.dataset.cmpm;
      drawStage();
    };
  });

  alphaInp.oninput = () => { NX.cmpAlpha = +alphaInp.value; drawStage(); };

  let dragging = false;
  let cropStart = null;
  cv.addEventListener('pointerdown', ev => {
    dragging = true;
    cv.setPointerCapture(ev.pointerId);
    const rect = cv.getBoundingClientRect();
    const x = ev.clientX - rect.left, y = ev.clientY - rect.top;
    if (NX.cmpMode === 'split') {
      NX.cmpPos = Math.max(2, Math.min(98, (x / rect.width) * 100));
      drawStage();
    } else if (NX.cmpMode === 'crop') {
      cropStart = { x, y };
      NX.cropRect = { x, y, w: 4, h: 4 };
      drawStage();
    }
  });
  cv.addEventListener('pointermove', ev => {
    if (!dragging) return;
    const rect = cv.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, ev.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, ev.clientY - rect.top));
    if (NX.cmpMode === 'split') {
      NX.cmpPos = Math.max(2, Math.min(98, (x / rect.width) * 100));
      drawStage();
    } else if (NX.cmpMode === 'crop' && cropStart) {
      NX.cropRect = {
        x: Math.min(cropStart.x, x),
        y: Math.min(cropStart.y, y),
        w: Math.max(12, Math.abs(x - cropStart.x)),
        h: Math.max(12, Math.abs(y - cropStart.y))
      };
      drawStage();
    }
  });
  cv.addEventListener('pointerup', () => {
    if (dragging && NX.cmpMode === 'crop' && NX.cropRect && NX.cropRect.w > 16) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const r = NX.cropRect;
      const sub = document.createElement('canvas');
      sub.width = Math.round(r.w * dpr);
      sub.height = Math.round(r.h * dpr);
      sub.getContext('2d').drawImage(cv, r.x * dpr, r.y * dpr, r.w * dpr, r.h * dpr, 0, 0, sub.width, sub.height);
      const url = sub.toDataURL('image/png');
      cropOut.innerHTML = `
        <img src="${url}" alt="Фрагмент" style="height:68px;border-radius:8px;border:1px solid #e2232e">
        <a class="btn btn-sm btn-primary" href="${url}" download="godeye-fragment.png">Скачать деталь PNG</a>
        <a class="btn btn-sm" href="https://yandex.ru/images/" target="_blank" rel="noopener noreferrer">Найти деталь в Яндекс.Картинках ↗</a>
        <a class="btn btn-sm" href="https://lens.google.com/" target="_blank" rel="noopener noreferrer">Google Lens ↗</a>`;
    }
    dragging = false;
  });
}

/* ═══════════════════════════════════════════════════════════════
   ЭТАП 6: ЗАЩИТА ВХОДА ПИН-КОДОМ + РЕЖИМ OLED
   ═══════════════════════════════════════════════════════════════ */
function ensureLockScreen() {
  let ls = $('#nx-lock-screen');
  if (ls) return ls;
  ls = document.createElement('div');
  ls.id = 'nx-lock-screen';
  ls.className = 'nx-lock-screen';
  ls.innerHTML = `
    <div class="nx-pin-card">
      <div class="mono" style="font-size:10.5px;letter-spacing:.18em;color:#e2232e">GOD EYE · ЗАЩИЩЁННЫЙ КОНТУР</div>
      <h3 style="margin:8px 0 4px;font:600 18px 'Cinzel',serif;color:#fff" id="nx-pin-title">Введите ПИН-код</h3>
      <div style="font-size:12.5px;color:#9d9daa" id="nx-pin-sub">Доступ к базе расследований ограничен</div>
      <div class="nx-pin-dots" id="nx-pin-dots"></div>
      <div class="nx-pin-pad" id="nx-pin-pad">
        ${['1','2','3','4','5','6','7','8','9','Сброс','0','⌫'].map(k => `<button type="button" data-pk="${k}">${k}</button>`).join('')}
      </div>
    </div>`;
  document.body.appendChild(ls);
  return ls;
}

async function showPinPrompt(mode) {
  // mode: 'unlock' | 'setup'
  const ls = ensureLockScreen();
  ls.classList.add('on');
  const titleEl = $('#nx-pin-title', ls);
  const subEl = $('#nx-pin-sub', ls);
  const dotsEl = $('#nx-pin-dots', ls);
  let buf = '';

  titleEl.textContent = mode === 'setup' ? 'Задайте новый ПИН-код (4 цифры)' : 'Введите ПИН-код доступа';
  subEl.textContent = mode === 'setup' ? 'Защитит ваши дела и заметки на этом устройстве' : 'Экран заблокирован оператором';

  const paintDots = () => {
    dotsEl.innerHTML = [0, 1, 2, 3].map(i => `<i class="${i < buf.length ? 'filled' : ''}"></i>`).join('');
  };
  paintDots();

  $$('[data-pk]', ls).forEach(btn => {
    btn.onclick = async () => {
      const k = btn.dataset.pk;
      if (k === 'Сброс') {
        if (mode === 'setup') {
          ls.classList.remove('on');
          return;
        }
        buf = '';
        paintDots();
        return;
      }
      if (k === '⌫') {
        buf = buf.slice(0, -1);
        paintDots();
        return;
      }
      if (buf.length < 4 && /^\d$/.test(k)) {
        buf += k;
        paintDots();
        if (buf.length === 4) {
          const h = await sha256Hex('godeye_pin_salt::' + buf);
          if (mode === 'setup') {
            localStorage.setItem(PIN_HASH_KEY, h);
            sessionStorage.removeItem(PIN_LOCKED_KEY);
            ls.classList.remove('on');
            if (window.GE) GE.toast('ПИН-код установлен! Нажмите 🔒 вверху для мгновенной блокировки.');
          } else {
            const saved = localStorage.getItem(PIN_HASH_KEY);
            if (!saved || h === saved) {
              sessionStorage.removeItem(PIN_LOCKED_KEY);
              ls.classList.remove('on');
            } else {
              subEl.textContent = 'Неверный ПИН-код — попробуйте снова';
              subEl.style.color = '#ff6b74';
              buf = '';
              setTimeout(paintDots, 180);
            }
          }
        }
      }
    };
  });
}

function lockNow() {
  const saved = localStorage.getItem(PIN_HASH_KEY);
  if (!saved) {
    showPinPrompt('setup');
    return;
  }
  sessionStorage.setItem(PIN_LOCKED_KEY, '1');
  showPinPrompt('unlock');
}

function clearPinLock() {
  localStorage.removeItem(PIN_HASH_KEY);
  sessionStorage.removeItem(PIN_LOCKED_KEY);
  if (window.GE) GE.toast('ПИН-код отключён');
}

function toggleOledMode() {
  const next = !document.body.classList.contains('oled-pure');
  document.body.classList.toggle('oled-pure', next);
  try { localStorage.setItem(OLED_KEY, next ? '1' : '0'); } catch (_) {}
  if (window.GE) GE.toast(next ? 'Включён режим Чистый Чёрный OLED' : 'Стандартный обсидиановый фон');
  return next;
}

function bootNexusV7() {
  if (!window.GE || !GE.db) {
    setTimeout(bootNexusV7, 80);
    return;
  }
  injectNexusStyles();
  if (localStorage.getItem(OLED_KEY) === '1') document.body.classList.add('oled-pure');
  if (localStorage.getItem(PIN_HASH_KEY) && sessionStorage.getItem(PIN_LOCKED_KEY) === '1') {
    showPinPrompt('unlock');
  }

  mountSearchUpgrades();
  mountPhotoCompare();

  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#/images')) setTimeout(mountPhotoCompare, 60);
    if (location.hash.startsWith('#/search')) setTimeout(mountSearchUpgrades, 40);
  });

  document.addEventListener('click', ev => {
    if (ev.target.closest('#top-lock-btn')) {
      ev.preventDefault();
      lockNow();
    } else if (ev.target.closest('#dash-open-dossier')) {
      ev.preventDefault();
      window.GENexus.openDossierHub();
    } else if (ev.target.closest('#dash-open-localdb')) {
      ev.preventDefault();
      window.GENexus.openLocalDb();
    }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootNexusV7);
else setTimeout(bootNexusV7, 0);

window.GENexus = {
  buildUnifiedDossier,
  runDossierInUi,
  lockNow,
  clearPinLock,
  toggleOledMode,
  openLocalDb: () => {
    location.hash = '#/search';
    setTimeout(() => { if (window.GE && GE.search) GE.search.setMode('localdb'); }, 50);
  },
  openDossierHub: () => {
    location.hash = '#/search';
    setTimeout(() => { if (window.GE && GE.search) GE.search.setMode('dossier'); }, 50);
  }
};
})();
