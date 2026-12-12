/* GOD EYE · MEGAPROBE public-source OSINT workspace */
(function () {
'use strict';
const GE = window.GE || {};
const $ = id => document.getElementById(id);
const state = { target: '', kind: '', results: [], controller: null, startedAt: null, score: 0 };
const PROMPT = [
  'ROLE: MegaProbe, OSINT analyst for organizations, companies, brands, domains and public digital assets.',
  'MISSION: conduct iterative, source-led research using lawful, openly accessible sources and official APIs.',
  'SCOPE: corporate records, domain metadata, DNS, certificate transparency, public news, official registries and public technical records.',
  'DO NOT: search breached or stolen databases; retrieve passwords, tokens, private phone numbers, private email addresses, home addresses, precise personal location, private account data, friend lists, private messages or non-public contacts; bypass logins, paywalls, access controls, rate limits or platform restrictions; build dossiers or identity graphs about private individuals.',
  'PERSONAL DATA: do not pivot from a name, phone, email or username to identify or locate a private person. This workspace is limited to organizations and public digital assets.',
  'METHOD: search independent public sources; distinguish facts, inference and unknowns; preserve exact URLs, retrieval time and source domain; never invent results, citations or API responses.',
  'CONFIDENCE: provide an evidence-coverage estimate only, not an identity-match score. Explain the heuristic and do not treat copies of one source as independent confirmation.',
  'REPORT: Objective; Evidence coverage; Public entities; Relationship graph; Sources; Raw public evidence; Unresolved questions and next public-source checks.',
  'LANGUAGE: answer in the user language. Be concise, direct and structured. Never claim access to a source unless it was actually queried.'
].join('\n');

function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function toast(msg, type) { if (GE.toast) GE.toast(msg, { type: type || 'info' }); }
function personal(v) {
  const q = clean(v), digits = q.replace(/\D/g, '');
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(q) || (digits.length >= 8 && /^[+\d\s().-]+$/.test(q));
}
function domainLike(v) {
  const q = clean(v).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/:\d+$/, '');
  return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(q);
}
function domainName(v) { return clean(v).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/:\d+$/, ''); }
function href(url) { try { const u = new URL(url); return u.protocol === 'https:' ? u.href : ''; } catch (_) { return ''; } }
async function getJSON(url, parentSignal) {
  const c = new AbortController(), timer = setTimeout(() => c.abort(), 14000);
  const abort = () => c.abort();
  if (parentSignal) {
    if (parentSignal.aborted) c.abort();
    else parentSignal.addEventListener('abort', abort, { once: true });
  }
  try {
    const r = await fetch(url, { headers: { Accept: 'application/json' }, credentials: 'omit', cache: 'no-store', signal: c.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
    if (parentSignal) parentSignal.removeEventListener('abort', abort);
  }
}
function ev(label, value, url) { return { label: clean(label), value: clean(value), url: href(url || '') }; }
function src(name, host, items, note, raw) {
  return { name, host, items: (items || []).filter(x => x && (x.value || x.url)), note: note || '', raw: raw || null, retrievedAt: new Date().toISOString() };
}
function date(v) { if (!v) return ''; const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toISOString().slice(0, 10); }
function searchLinks(target, kind) {
  const q = encodeURIComponent('"' + target + '"');
  const a = [
    ev('Google', 'Поиск по точному названию', 'https://www.google.com/search?q=' + q),
    ev('Bing', 'Независимый поисковый индекс', 'https://www.bing.com/search?q=' + q),
    ev('DuckDuckGo', 'Независимый поисковый индекс', 'https://duckduckgo.com/?q=' + q)
  ];
  if (kind === 'organization') {
    a.push(ev('ЕГРЮЛ / ЕГРИП ФНС', 'Официальный сервис проверки компаний РФ', 'https://egrul.nalog.ru/'));
    a.push(ev('OpenCorporates', 'Поиск по открытым корпоративным реестрам', 'https://opencorporates.com/companies?q=' + encodeURIComponent(target)));
  }
  if (kind === 'brand') {
    [['VK','vk.com'],['Telegram','t.me'],['TikTok','tiktok.com'],['GitHub','github.com'],['LinkedIn','linkedin.com/company'],['YouTube','youtube.com']].forEach(p =>
      a.push(ev(p[0] + ' · публичные страницы брендов', 'Открыть поисковый запрос', 'https://www.google.com/search?q=' + encodeURIComponent('site:' + p[1] + ' "' + target + '"'))));
  }
  return src('Поисковые индексы и официальные каталоги', 'manual-search', a, 'Ссылки для ручной проверки; результаты не загружались автоматически.');
}
async function domainSources(domain, signal) {
  const tasks = [];
  tasks.push((async () => {
    try {
      const d = await getJSON('https://rdap.org/domain/' + encodeURIComponent(domain), signal);
      const events = (d.events || []).filter(x => /registration|expiration/i.test(x.eventAction || ''));
      const ns = (d.nameservers || []).map(x => clean(x.ldhName)).filter(Boolean).slice(0, 10);
      const a = [ev('Домен', d.ldhName || domain), ev('RDAP handle', d.handle), ev('Статус', (d.status || []).join(', ')),
        ev('Создан', date((events.find(x => /registration/i.test(x.eventAction)) || {}).eventDate)),
        ev('Истекает', date((events.find(x => /expiration/i.test(x.eventAction)) || {}).eventDate))];
      ns.forEach((x, i) => a.push(ev('NS ' + (i + 1), x)));
      return src('Регистрационные метаданные RDAP', 'rdap.org', a, 'Контактные данные регистранта не извлекаются.', { domain: d.ldhName, status: d.status, events, nameservers: ns });
    } catch (e) { return src('RDAP', 'rdap.org', [], 'Источник недоступен: ' + e.message); }
  })());
  for (const type of ['A','AAAA','MX','NS']) tasks.push((async () => {
    try {
      const d = await getJSON('https://dns.google/resolve?name=' + encodeURIComponent(domain) + '&type=' + type, signal);
      const answers = (d.Answer || []).slice(0, 12);
      return src('DNS · ' + type, 'dns.google', answers.map((x, i) => ev(type + ' ' + (i + 1), x.data)),
        answers.length ? 'Публичный DNS-ответ.' : 'Записи этого типа не возвращены.', { status: d.Status, answers });
    } catch (e) { return src('DNS · ' + type, 'dns.google', [], 'Источник недоступен: ' + e.message); }
  })());
  tasks.push((async () => {
    try {
      const d = await getJSON('https://crt.sh/?q=%25.' + encodeURIComponent(domain) + '&output=json', signal);
      const raw = (Array.isArray(d) ? d : []).flatMap(x => String(x.name_value || '').split(/\s+/));
      const names = Array.from(new Set(raw.map(x => x.toLowerCase().replace(/^\*\./, '').trim()).filter(x => x === domain || x.endsWith('.' + domain)))).slice(0, 20);
      const a = names.map((x, i) => ev('Сертификатное имя ' + (i + 1), x));
      if (a.length) a.unshift(ev('Уникальных имён (показано до 20)', String(new Set(raw).size)));
      return src('Certificate Transparency · crt.sh', 'crt.sh', a, 'Наличие сертификата не доказывает, что хост сейчас активен.', { names });
    } catch (e) { return src('crt.sh', 'crt.sh', [], 'Источник недоступен: ' + e.message); }
  })());
  tasks.push((async () => {
    try {
      const u = 'https://api.gdeltproject.org/api/v2/doc/doc?query=' + encodeURIComponent('domain:' + domain) + '&mode=ArtList&format=json&maxrecords=8&timespan=1y&sort=HybridRel';
      const d = await getJSON(u, signal), arts = (d.articles || []).slice(0, 8);
      return src('Новости и упоминания · GDELT', 'gdeltproject.org',
        arts.map(x => ev(x.title || x.url, [x.domain, x.seendate, x.sourcecountry].filter(Boolean).join(' · '), x.url)),
        'Публичные публикации за последний год.', arts.map(x => ({ title: x.title, domain: x.domain, date: x.seendate, url: x.url })));
    } catch (e) { return src('GDELT', 'gdeltproject.org', [], 'Источник недоступен: ' + e.message); }
  })());
  return Promise.all(tasks);
}
async function organizationSources(target, kind, signal) {
  const q = encodeURIComponent(target);
  const tasks = [
    (async () => {
      try {
        const u = 'https://www.wikidata.org/w/api.php?action=wbsearchentities&search=' + q + '&language=ru&uselang=ru&type=item&limit=8&format=json&origin=*';
        const d = await getJSON(u, signal);
        const ok = /компан|организац|бренд|предприяти|университет|корпорац|учрежден|association|company|brand|organization|business|university|corporation|nonprofit/i;
        const rows = (d.search || []).filter(x => ok.test(String(x.description || ''))).slice(0, 8);
        return src('Энциклопедические данные · Wikidata', 'wikidata.org',
          rows.map(x => ev(x.label || x.id, x.description || x.id, x.concepturi || ('https://www.wikidata.org/wiki/' + x.id))),
          'Оставлены совпадения, описанные как организации, компании или бренды.', rows);
      } catch (e) { return src('Wikidata', 'wikidata.org', [], 'Источник недоступен: ' + e.message); }
    })(),
    (async () => {
      try {
        const u = 'https://api.gdeltproject.org/api/v2/doc/doc?query=' + encodeURIComponent('"' + target + '"') + '&mode=ArtList&format=json&maxrecords=10&timespan=1y&sort=HybridRel';
        const d = await getJSON(u, signal), arts = (d.articles || []).slice(0, 10);
        return src('Новости и упоминания · GDELT', 'gdeltproject.org',
          arts.map(x => ev(x.title || x.url, [x.domain, x.seendate, x.sourcecountry].filter(Boolean).join(' · '), x.url)),
          'Публичные публикации за последний год; проверяй первоисточник.', arts.map(x => ({ title: x.title, domain: x.domain, date: x.seendate, url: x.url })));
      } catch (e) { return src('GDELT', 'gdeltproject.org', [], 'Источник недоступен: ' + e.message); }
    })()
  ];
  const out = await Promise.all(tasks);
  out.push(searchLinks(target, kind));
  return out;
}
function score(results) {
  const hosts = new Set(results.filter(x => x.items.length && x.host !== 'manual-search').map(x => x.host));
  if (!hosts.size) return 0;
  return Math.min(95, hosts.size * 15 + (['rdap.org','dns.google','wikidata.org'].some(x => hosts.has(x)) ? 10 : 0));
}
function report() {
  const lines = ['# MEGAPROBE · OSINT-отчёт', '',
    '- **Цель:** ' + (state.target || '—'),
    '- **Тип:** ' + (state.kind || '—'),
    '- **Уверенность / покрытие:** ' + state.score + '% (эвристика покрытия источниками, не оценка личности)',
    '- **Время сбора:** ' + (state.startedAt || '—'), '', '## Найденные сущности'];
  const all = state.results.filter(x => x.host !== 'manual-search').flatMap(x => x.items);
  if (!all.length) lines.push('- Подтверждённых элементов не получено.');
  all.forEach(x => lines.push('- ' + x.label + ': ' + x.value + (x.url ? ' — ' + x.url : '')));
  lines.push('', '## Граф связей');
  state.results.filter(x => x.items.length && x.host !== 'manual-search').forEach(x => lines.push('- ' + state.target + ' → ' + x.name + ' (' + x.host + ') → ' + x.items.length + ' элементов'));
  lines.push('', '## Источники');
  state.results.forEach(x => lines.push('- ' + x.name + ' [' + x.host + '] · ' + (x.retrievedAt || 'время не указано') + ': ' + (x.items.length ? x.items.length + ' элементов' : x.note)));
  lines.push('', '## Сырые данные');
  state.results.filter(x => x.raw).forEach(x => lines.push('', '### ' + x.name, '', String.fromCharCode(96).repeat(3) + 'json', JSON.stringify(x.raw, null, 2).slice(0, 5000), String.fromCharCode(96).repeat(3)));
  lines.push('', '## Ограничения', '- Использованы только публичные источники.', '- Отсутствие результата не доказывает отсутствие сущности.', '- Совпадение названий не доказывает связь.');
  return lines.join('\n');
}
function render() {
  const root = $('mp-results'), graph = $('mp-graph'), out = $('mp-report');
  if (!root || !graph || !out) return;
  root.innerHTML = '';
  state.results.forEach(x => {
    const card = document.createElement('article'); card.className = 'mp-result-card';
    const title = document.createElement('b'); title.textContent = x.name;
    const host = document.createElement('span'); host.className = 'mono mp-host'; host.textContent = x.host;
    const head = document.createElement('div'); head.className = 'mp-result-head'; head.append(title, host); card.append(head);
    if (x.note) { const p = document.createElement('p'); p.className = 'mp-note'; p.textContent = x.note; card.append(p); }
    x.items.forEach(y => {
      const row = document.createElement('div'); row.className = 'mp-evidence-row';
      const label = document.createElement('span'); label.className = 'mp-evidence-label'; label.textContent = y.label;
      const val = y.url ? document.createElement('a') : document.createElement('span');
      val.className = 'mp-evidence-value'; val.textContent = y.value;
      if (y.url) { val.href = y.url; val.target = '_blank'; val.rel = 'noopener noreferrer'; }
      row.append(label, val); card.append(row);
    });
    root.append(card);
  });
  if (!state.results.length) root.textContent = 'Запусти проверку организации, бренда или домена. Результаты появятся здесь.';
  graph.innerHTML = '';
  const main = document.createElement('div'); main.className = 'mp-graph-root'; main.textContent = state.target || 'ЦЕЛЬ'; graph.append(main);
  state.results.filter(x => x.items.length && x.host !== 'manual-search').forEach(x => {
    const row = document.createElement('div'); row.className = 'mp-graph-branch';
    const name = document.createElement('span'); name.className = 'mp-graph-source'; name.textContent = x.name;
    const count = document.createElement('span'); count.className = 'mp-graph-count'; count.textContent = x.items.length + ' открытых элементов';
    row.append(name, count); graph.append(row);
  });
  out.textContent = state.results.length ? report() : 'Отчёт будет сформирован после проверки.';
  $('mp-score').textContent = state.score + '%';
  $('mp-export').disabled = !state.results.some(x => x.items.length && x.host !== 'manual-search');
}
async function run() {
  const target = clean($('mp-target').value);
  let kind = $('mp-kind').value;
  if (!target) return toast('Укажи название организации, бренд или домен.', 'warn');
  if (personal(target)) {
    $('mp-status').textContent = 'Личные телефоны, email и частные контакты не поддерживаются. Используй публичный домен или название организации.';
    return toast('Личные контактные идентификаторы не поддерживаются.', 'warn');
  }
  if (kind === 'auto') kind = domainLike(target) ? 'domain' : 'organization';
  if (kind === 'domain' && !domainLike(target)) {
    $('mp-status').textContent = 'Для режима «Домен» введи доменное имя, например example.org.';
    return toast('Неверный формат домена.', 'warn');
  }
  if (state.controller) state.controller.abort();
  const c = state.controller = new AbortController();
  state.target = kind === 'domain' ? domainName(target) : target;
  state.kind = kind; state.startedAt = new Date().toISOString(); state.results = []; state.score = 0;
  $('mp-run').disabled = true;
  $('mp-status').textContent = 'Проверяю открытые источники. Запросы отправляются после нажатия кнопки.';
  render();
  try {
    const rows = kind === 'domain' ? await domainSources(state.target, c.signal) : await organizationSources(state.target, kind, c.signal);
    if (c.signal.aborted) return;
    state.results = rows; state.score = score(rows);
    $('mp-status').textContent = 'Готово. Источников с результатами: ' + rows.filter(x => x.items.length && x.host !== 'manual-search').length +
      '; публичных элементов: ' + rows.reduce((n, x) => n + x.items.length, 0) + '.';
    render();
  } catch (e) { $('mp-status').textContent = 'Проверка остановлена: ' + e.message; }
  finally { $('mp-run').disabled = false; }
}
function exportReport() {
  const blob = new Blob([report()], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'MEGAPROBE_' + (state.target || 'report').replace(/[^a-z0-9а-яё_-]+/gi, '_').slice(0, 48) + '.md';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function bind() {
  if (!$('mp-run')) return;
  $('mp-run').addEventListener('click', run);
  $('mp-target').addEventListener('keydown', e => { if (e.key === 'Enter') run(); });
  $('mp-export').addEventListener('click', exportReport);
  $('mp-copy-report').addEventListener('click', () => {
    if (GE.copy) GE.copy(report()); else if (navigator.clipboard) navigator.clipboard.writeText(report());
    toast('Отчёт скопирован.', 'ok');
  });
  $('mp-copy-prompt').addEventListener('click', () => {
    if (GE.copy) GE.copy(PROMPT); else if (navigator.clipboard) navigator.clipboard.writeText(PROMPT);
    toast('Инструкция MegaProbe скопирована.', 'ok');
  });
  $('mp-clear').addEventListener('click', () => {
    if (state.controller) state.controller.abort();
    state.target = ''; state.kind = ''; state.results = []; state.score = 0; state.startedAt = null;
    $('mp-target').value = ''; $('mp-status').textContent = 'Рабочая область очищена.'; render();
  });
  render();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind); else bind();
window.GEMegaProbe = Object.freeze({ run, exportReport, buildReport: report, prompt: PROMPT });
})();