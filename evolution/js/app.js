/* ================= APEX EVOLUTION · app ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const STATE_KEY = 'apex2';

let S = {
  sex: 'm', age: 24, h: 178, w: 76, act: 1.55, goal: 'keep',
  likes: ['chicken', 'rice', 'eggs', 'veg', 'cottage'],
  avoid: [], taboo: [], budget: 2, maxTime: 40, meals: 3,
  mealFilter: 'all', fitOnly: false, sort: 'fit', shown: 12, tag: 'all', lite: false, fridge: [], fridgeGo: false,
  q: '', favOnly: false, favs: [], pal: 'midnight', tab: 'food', sub: 'calc',
  week: null, day: 0,
  look: { sleep: 7, water: 2, skin: 1, hair: 0, teeth: 1, spf: 0, posture: 1, clothes: 1 },
  level: 'gym', days: 3, wtab: 0,
  habits: {}, lastDay: null, xp: 0, streak: 0,
  diary: {}, taste: {}, season: 'all', shopping: {}, weights: []
};

function load() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      S = { ...S, ...s, look: { ...S.look, ...(s.look || {}) } };
    }
  } catch (e) {}
}
let saveT;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(S)); } catch (e) {}
  }, 180);
}

const toastEl = document.createElement('div');
toastEl.className = 'toast';
document.body.appendChild(toastEl);
let toastT;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
}

/* ---------------- THEME ---------------- */
const PALS = { midnight:'#060a12', violet:'#08061a', ice:'#04080f', rose:'#0b0409', graphite:'#0a0a0c', paper:'#f6f7fb' };
const PALS_LIGHT = { midnight:'#f4f6fb', violet:'#f7f5ff', ice:'#f2f9ff', rose:'#fef5f9', graphite:'#f4f4f6', paper:'#f6f7fb' };

function isLight() {
  if (S.mode === 'light') return true;
  if (S.mode === 'dark') return false;
  const h = new Date().getHours();
  return h >= 7 && h < 20; // авто: днём светлая, ночью тёмная
}

function setPal(p) {
  if (!PALS[p]) p = 'midnight';
  S.pal = p;
  applyMode();
  save();
}

function applyMode() {
  const light = isLight();
  const root = document.documentElement;
  root.dataset.pal = S.pal;
  root.dataset.mode = light || S.pal === 'paper' ? 'light' : 'dark';
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', light ? (PALS_LIGHT[S.pal] || '#f4f6fb') : PALS[S.pal]);
  $$('#pal button').forEach(b => b.classList.toggle('on', b.dataset.p === S.pal));
  $$('#modeSw button').forEach(b => b.classList.toggle('on', b.dataset.mode === (S.mode || 'auto')));
  const ml = $('#modeLabel');
  if (ml) ml.textContent = S.mode === 'auto' ? 'авто' : S.mode === 'light' ? 'светлая' : 'тёмная';
}

function setMode(m) {
  S.mode = m === 'light' || m === 'dark' ? m : 'auto';
  applyMode();
  save();
  toast(S.mode === 'auto' ? 'Тема по времени суток' : S.mode === 'light' ? 'Светлая тема' : 'Тёмная тема');
}

/* ---------------- FOOD MATH ---------------- */
function targets() {
  const s = S.sex === 'm' ? 5 : -161;
  const bmr = 10 * S.w + 6.25 * S.h - 5 * S.age + s;
  const tdee = bmr * S.act;
  const delta = S.goal === 'gain' ? 320 : S.goal === 'cut' ? -420 : 0;
  const kcal = Math.round((tdee + delta) / 10) * 10;
  const protPerKg = S.goal === 'cut' ? 2.1 : S.goal === 'gain' ? 1.8 : 1.9;
  const prot = Math.round(S.w * protPerKg);
  const fat = Math.round((kcal * 0.28) / 9);
  const carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4));
  const water = Math.round((S.w * 33 + (S.act > 1.6 ? 400 : 0)) / 100) / 10;
  const bmi = +(S.w / Math.pow(S.h / 100, 2)).toFixed(1);
  const bmiLabel = bmi < 18.5 ? ['Ниже нормы', 'warn'] : bmi < 25 ? ['Норма', ''] : bmi < 30 ? ['Выше нормы', 'warn'] : ['Высокий', 'bad'];
  const mealP = Math.round(prot / S.meals);
  const bK = prot * 4, fK = fat * 9, cK = carb * 4, tot = bK + fK + cK || 1;
  return { bmr, tdee, kcal, prot, fat, carb, water, bmi, bmiLabel, mealP, bju: [bK / tot * 100, fK / tot * 100, cK / tot * 100] };
}

const GOAL_TXT = {
  gain: ['Набор массы', 'Профицит +320 ккал. Расти будешь так, что заметишь через 8–10 недель.'],
  keep: ['Держу форму', 'Поддержание. Всё стабильно, вес стоит — это и есть цель.'],
  cut: ['Сушусь', 'Дефицит −420 ккал. Уходит жир, не мышцы: белок поднят до 2.1 г/кг.']
};

function renderFood() {
  const t = targets();
  $('#kcal').textContent = t.kcal;
  $('#prot').textContent = t.prot;
  $('#fat').textContent = t.fat;
  $('#carb').textContent = t.carb;
  $('#bjuP').style.width = t.bju[0] + '%';
  $('#bjuF').style.width = t.bju[1] + '%';
  $('#bjuC').style.width = t.bju[2] + '%';
  $('#legP').textContent = Math.round(t.bju[0]) + '%';
  $('#legF').textContent = Math.round(t.bju[1]) + '%';
  $('#legC').textContent = Math.round(t.bju[2]) + '%';
  $('#bmiVal').textContent = t.bmi;
  $('#bmiBadge').textContent = t.bmiLabel[0];
  $('#bmiBadge').className = 'badge ' + t.bmiLabel[1];
  $('#waterVal').textContent = t.water + ' л';
  $('#mealP').textContent = t.mealP + ' г';
  $('#goalTitle').textContent = GOAL_TXT[S.goal][0];
  $('#goalNote').textContent = GOAL_TXT[S.goal][1];
  $('#tdeeVal').textContent = Math.round(t.tdee);
  renderRecipes();
  if (S.week) renderMenu();
}

function calcFood() {
  S.sex = $('#sex').value;
  S.age = clamp(+$('#age').value || 24, 12, 90);
  S.h = clamp(+$('#height').value || 178, 120, 230);
  S.w = clamp(+$('#weight').value || 76, 30, 250);
  S.act = +$('#act').value;
  save();
  renderFood();
}

/* ---------------- RECIPES ---------------- */
const MEALS = { breakfast: 'Завтрак', lunch: 'Обед', dinner: 'Ужин', snack: 'Перекус' };
const SYN = {
  'картошка': ['potato'], 'картошк': ['potato'], 'пюре': ['potato'], 'макароны': ['pasta'], 'паста': ['pasta'],
  'мясо': ['beef', 'pork', 'chicken', 'mince'], 'куриц': ['chicken'], 'рыб': ['fish', 'salmon', 'white-fish'],
  'суп': ['soup'], 'салат': ['veg', 'cucumber', 'tomato'], 'завтрак': ['eggs', 'oats', 'cottage'],
  'быстро': ['fast'], 'дешево': ['budget'], 'дёшево': ['budget'], 'шаурм': ['chicken', 'bread'],
  'гриб': ['mushroom'], 'сыр': ['cheese'], 'творог': ['cottage']
};
const TAG_NAMES = { all:'Все', home:'Домашнее', fast:'Быстро', budget:'Дёшево', comfort:'Уютное', oven:'Из духовки', soup:'Супы', bakery:'Тесто', morning:'На завтрак', slow:'Надолго' };

function recipeScore(r) {
  let s = 0;
  const likeHits = r.k.filter(k => S.likes.includes(k)).length;
  s += likeHits * 10;
  s -= r.k.filter(k => S.avoid.includes(k)).length * 14;
  if (r.time <= S.maxTime) s += 6; else s -= 10;
  if (r.price <= S.budget) s += 5; else s -= (r.price - S.budget) * 12;
  if (r.goal.includes(S.goal)) s += 8; else s -= 6;
  s += tasteBoost(r);
  return s;
}

function filteredRecipes() {
  let list = RECIPES.filter(r =>
    !r.t.some(t => S.taboo.includes(t)) && !r.k.some(k => S.avoid.includes(k))
  );
  if (S.fitOnly) {
    list = list.filter(r => r.time <= S.maxTime && r.price <= S.budget && r.goal.includes(S.goal));
  }
  if (S.mealFilter !== 'all') list = list.filter(r => r.meal.includes(S.mealFilter));
  if (S.favOnly) list = list.filter(r => S.favs.includes(r.id));
  if (S.tag && S.tag !== 'all') list = list.filter(r => (r.tags || []).includes(S.tag));
  if (S.season && S.season !== 'all') list = list.filter(seasonOf);
  const q = (S.q || '').trim().toLowerCase();
  if (q) {
    const byWord = n => n.toLowerCase().includes(q);
    list = list.filter(r => {
      if (byWord(r.name) || byWord(r.short)) return true;
      if (r.ing.some(([i]) => byWord(i))) return true;
      if (r.k.some(k => byWord(FOODS[k] || ''))) return true;
      if ((r.tags || []).some(t => byWord(TAG_NAMES[t] || ''))) return true;
      if (byWord(MEALS[r.meal[0]] || '')) return true;
      if (SYN[q] && r.k.some(k => SYN[q].includes(k))) return true;
      return false;
    }).map(r => r);
  }
  const qq = (S.q || '').trim().toLowerCase();
  const nameHit = r => qq && r.name.toLowerCase().includes(qq) ? 1 : 0;
  const cmp = {
    fit: (a, b) => (nameHit(b) - nameHit(a)) || recipeScore(b) - recipeScore(a),
    fast: (a, b) => a.time - b.time || recipeScore(b) - recipeScore(a),
    kcalAsc: (a, b) => a.kcal - b.kcal,
    kcalDesc: (a, b) => b.kcal - a.kcal,
    prot: (a, b) => b.p - a.p,
    cheap: (a, b) => a.price - b.price || a.kcal - b.kcal
  }[S.sort] || ((a, b) => recipeScore(b) - recipeScore(a));
  return list.slice().sort(cmp);
}

const LIGHT_LABEL = 'лёгкий';

function macrosOf(r) {
  if (S.lite && r.light) return r.light;
  return { kcal: r.kcal, p: r.p, f: r.f, c: r.c };
}

function recipeCard(r) {
  const liked = r.k.filter(k => S.likes.includes(k)).slice(0, 2);
  const added = S.week && S.week.some(d => d.some(i => i.id === r.id));
  const m = macrosOf(r);
  const mealT = targets().kcal / Math.max(3, S.meals);
  const pf = clamp(Math.round((mealT / m.kcal) * 10) / 10, 0.5, 2.2);
  const fav = S.favs.includes(r.id);
  const alt = r.light ? `<i>/${S.lite ? r.kcal : r.light.kcal}</i>` : '';
  const badges = [];
  if (r.goal.includes(S.goal)) badges.push('<span class="rtag goal">под цель</span>');
  if (r.time <= 15) badges.push('<span class="rtag">⚡ ' + r.time + ' мин</span>');
  if (liked.length) badges.push('<span class="rtag">❤ вкус</span>');
  return `<article class="rec" data-rec="${r.id}">
    <div class="rec-img">
      <img src="${TH(r.img[0])}" alt="${r.name}" loading="lazy" decoding="async" width="380" height="285">
      <div class="rec-tags">${badges.slice(0, 2).join('')}</div>
      <button class="fav ${fav ? 'on' : ''}" data-fav="${r.id}" aria-label="В избранное">${fav ? '♥' : '♡'}</button>
    </div>
    <div class="rec-body">
      <div class="rec-top">
        <h4 title="${r.name}">${r.name}</h4>
        <span class="rec-kcal">${m.kcal}${alt}<em>ккал</em></span>
      </div>
      <div class="rec-meta">
        <span>⏱ ${r.time} мин</span>
        <span>·</span>
        <span>${'₽'.repeat(r.price)}</span>
        <span>·</span>
        <span>${MEALS[r.meal[0]]}</span>
        ${pf !== 1 ? `<span class="rec-pf">×${pf} порция</span>` : ''}
      </div>
      <div class="rec-bars">
        <span class="p">Б ${Math.round(m.p * pf)}</span>
        <span>Ж ${Math.round(m.f * pf)}</span>
        <span>У ${Math.round(m.c * pf)}</span>
      </div>
      <div class="rec-actions">
        <button class="btn-sm primary" data-open="${r.id}">Рецепт</button>
        <button class="btn-sm ${added ? 'added' : ''}" data-add="${r.id}" aria-label="В меню">${added ? '✓ В плане' : '+ В меню'}</button>
      </div>
    </div>
  </article>`;
}

function renderTagFilter() {
  const box = $('#tagFilter');
  if (!box) return;
  box.innerHTML = Object.keys(TAG_NAMES).map(k => {
    const n = k === 'all' ? RECIPES.length : RECIPES.filter(r => (r.tags || []).includes(k)).length;
    return `<button class="chip ${S.tag === k ? 'on' : ''}" data-tag="${k}">${TAG_NAMES[k]} <small>${n}</small></button>`;
  }).join('');
}

function renderCrumbs() {
  const box = $('#crumbs');
  if (!box) return;
  const parts = [];
  parts.push(`<button class="crumb" data-crumb="clear">${RECIPES.length} блюд</button>`);
  if (S.mealFilter !== 'all') parts.push(`<button class="crumb" data-crumb="meal">${MEALS[S.mealFilter]}</button>`);
  if (S.tag !== 'all') parts.push(`<button class="crumb" data-crumb="tag">${TAG_NAMES[S.tag]}</button>`);
  if (S.season !== 'all') parts.push(`<button class="crumb" data-crumb="season">${SEASONS[S.season].name}</button>`);
  if (S.favOnly) parts.push('<button class="crumb" data-crumb="fav">избранное</button>');
  if (S.fitOnly) parts.push('<button class="crumb" data-crumb="fit">под меня</button>');
  if (S.q) parts.push(`<button class="crumb" data-crumb="q">«${S.q}»</button>`);
  box.innerHTML = parts.length > 1
    ? parts.join('<span class="crumb-sep">›</span>') + '<button class="crumb-x" data-crumb="clear">сбросить</button>'
    : '';
}

function renderRecipes(reset) {
  const list = filteredRecipes();
  renderCrumbs();
  if (reset) S.shown = 12;
  $('#recipeCount').textContent = `${list.length} из ${RECIPES.length} рецептов`;
  const shown = list.slice(0, S.shown);
  $('#recipes').innerHTML = shown.length
    ? shown.map(recipeCard).join('')
    : `<div class="empty" style="grid-column:1/-1">Под такие фильтры ничего не нашлось. Убери табу или увеличь время готовки.</div>`;
  const left = list.length - shown.length;
  $('#recipeMore').innerHTML = left > 0
    ? `<button class="btn ghost" id="moreBtn" style="margin-top:14px">Показать ещё ${Math.min(24, left)} из ${left} →</button>`
    : (list.length > 12 ? `<p style="text-align:center;color:var(--dim);font-size:12.5px;margin-top:14px">Это все ${list.length} блюд под фильтры</p>` : '');
}

/* ---------------- RECIPE MODAL ---------------- */
function fmtAmt(a, grams, factor) {
  const n = +(grams * factor);
  const v = n >= 10 ? Math.round(n / 5) * 5 : Math.round(n * 10) / 10;
  return v + ' г';
}

function openRecipe(id) {
  const r = RECIPES.find(x => x.id === id);
  if (!r) return;
  S.openId = id;
  const t = targets();
  const m = macrosOf(r);
  const factor = clamp(Math.round((t.kcal / Math.max(3, S.meals) / m.kcal) * 20) / 20, 0.5, 2);
  const totalK = Math.round(r.kcal * factor);
  const serv = r.serv || 2;
  $('#modalHeroImg').src = A(r.img[0]);
  $('#modalHeroImg').alt = r.name;
  const gallery = r.img.map((im, i) =>
    `<img src="${TH(im)}" data-swap="${im}" data-full="${A(im)}" class="${i === 0 ? 'on' : ''}" alt="${r.name} фото ${i + 1}" loading="lazy" width="90" height="68">`
  ).join('');
  const ingreds = r.ing.map(([a, b, g], idx) => {
    const weight = g ? `<em>${fmtAmt(a, g, factor)}</em>` : '';
    return `<label class="ing chk"><input type="checkbox" data-chk="${idx}"><span>${a}</span>${weight}<u>${b}</u></label>`;
  }).join('');
  $('#modalContent').innerHTML = `
    <h3 style="font-size:clamp(22px,5.5vw,30px);margin-bottom:6px">${r.name}</h3>
    <p style="color:var(--muted);font-size:14px;margin-bottom:2px">${r.short}</p>
    ${r.light ? `<div class="vswitch" role="group" aria-label="Вариант блюда">
      <button class="${S.lite ? '' : 'on'}" data-lite="0">Обычный · ${r.kcal} ккал</button>
      <button class="${S.lite ? 'on' : ''}" data-lite="1">Полегче · ${r.light.kcal} ккал</button>
    </div>` : ''}
    <div class="m-stats">
      <div class="m-stat"><b>${m.kcal}</b><span>ккал/порц.</span></div>
      <div class="m-stat"><b style="color:var(--ok)">${m.p}</b><span>белок</span></div>
      <div class="m-stat"><b>${m.f}/${m.c}</b><span>ж/у</span></div>
      <div class="m-stat"><b>${r.time}</b><span>мин</span></div>
    </div>
    ${r.img.length > 1 ? `<div class="gallery">${gallery}</div>` : ''}

    <div class="m-sec"><h5>Порция под тебя</h5>
      <div class="portion-box">
        <div class="pb-row"><span>Блюдо целиком</span><b>${r.portion || 300} г · ${serv} порц. · ${r.kcal * serv} ккал</b></div>
        <div class="pb-row"><span>Твоя порция (×${factor})</span><b>${Math.round((r.portion || 300) / serv * factor)} г · ${totalK} ккал · ${Math.round(m.p * factor)} г белка</b></div>
        <div class="pb-row"><span>Цель приёма</span><b>${Math.round(t.kcal / Math.max(3, S.meals))} ккал · ${t.mealP} г белка</b></div>
        <div class="pb-scale"><i style="width:${clamp(Math.round(totalK / (t.kcal / Math.max(3, S.meals)) * 100), 8, 100)}%"></i><span>${totalK}</span></div>
        <div class="pb-note">${Math.abs(totalK - t.kcal / Math.max(3, S.meals)) <= 80 ? 'Вписывается в норму почти идеально.' : totalK > t.kcal / Math.max(3, S.meals) ? 'Чуть выше нормы — добери белком и овощами, вес ниже в граммах.' : 'Ниже нормы — добавь гарнир или перекус.'}</div>
      </div>
    </div>

    ${r.equip && r.equip.length ? `<div class="m-sec"><h5>Что нужно</h5><div class="eq-list">${r.equip.map(e => `<span>${e}</span>`).join('')}</div></div>` : ''}

    <div class="m-sec"><h5>Ингредиенты <small class="hint-inline">(вес уже под твою порцию)</small></h5>
      <div class="ing-list">${ingreds}</div>
    </div>

    <div class="m-sec"><h5>Как готовить</h5><ol class="steps big">${r.steps.map((s, i) => `<li><i>${i + 1}</i><div>${s}</div></li>`).join('')}</ol>
      <div class="timer-row">
        <button class="timer-btn" data-timer="${r.time * 60}">⏱ Таймер на ${r.time} мин</button>
        <span id="timerOut" class="timer-out"></span>
      </div>
    </div>

    ${r.mistakes ? `<div class="m-warn"><b>Главная ошибка:</b> ${r.mistakes}</div>` : ''}
    <div class="m-tip"><b>Техника:</b> ${r.tip}</div>
    ${r.store ? `<div class="m-mini"><b>Хранение.</b> ${r.store}</div>` : ''}
    ${r.swap ? `<div class="m-mini"><b>Замены.</b> ${r.swap}</div>` : ''}
    ${r.pair ? `<div class="m-mini"><b>Подача.</b> ${r.pair}</div>` : ''}
    ${S.lite && r.light ? '<div class="m-tip" style="margin-top:10px"><b>Лёгкий вариант:</b> без масла и сметаны, гарнир — овощи вместо картофеля, порция меньше. Вкус тот же.</div>' : ''}

    <div style="display:flex;gap:8px;margin:16px 0 4px">
      <button class="btn ghost" data-dlog="${r.id}">✓ Записать в дневник</button>
    </div>
    <div style="height:14px"></div>`;
  const mfAdd = $('#mfAdd'), mfShare = $('#mfShare'), mfSteps = $('#mfSteps'), mfClose = $('#mfClose');
  if (mfAdd) mfAdd.dataset.addModal = r.id;
  if (mfShare) mfShare.dataset.share = r.id;
  if (mfSteps) mfSteps.dataset.steps = r.id;
  if (mfClose) mfClose.onclick = closeRecipe;
  $('#modal').classList.add('open');
  document.body.style.overflow = 'hidden';
  $('#modalIn').scrollTop = 0;
}

function closeRecipe() {
  $('#modal').classList.remove('open');
  document.body.style.overflow = '';
}

/* ---------------- WEIGHT TRACKER ---------------- */
function addWeight(v) {
  const w = clamp(+v || 0, 30, 250);
  if (!w) { toast('Введи вес'); return; }
  if (!S.weights) S.weights = [];
  const k = todayKey();
  const i = S.weights.findIndex(x => x.d === k);
  if (i >= 0) S.weights[i].w = w; else S.weights.push({ d: k, w });
  S.weights.sort((a, b) => a.d < b.d ? -1 : 1);
  S.w = w;
  const wi = $('#weight'); if (wi) wi.value = w;
  save();
  renderWeight();
  renderFood();
  toast('Вес записан: ' + w + ' кг');
}

function renderWeight() {
  const box = $('#wChart');
  if (!box) return;
  const arr = (S.weights || []).slice(-30);
  if (!arr.length) {
    box.innerHTML = '<div class="empty">Запиши первый вес — появится график и прогноз.</div>';
    $('#wTrend').textContent = '—';
    $('#wStats').innerHTML = '';
    return;
  }
  const vals = arr.map(x => x.w);
  const min = Math.min(...vals) - 1.5, max = Math.max(...vals) + 1.5;
  const W = 320, H = 120, pad = 8;
  const x = i => pad + (W - pad * 2) * (arr.length === 1 ? 0.5 : i / (arr.length - 1));
  const y = v => H - pad - (H - pad * 2) * ((v - min) / (max - min || 1));
  const pts = arr.map((p, i) => `${x(i).toFixed(1)},${y(p.w).toFixed(1)}`).join(' ');
  const area = `${pad},${H - pad} ${pts} ${(W - pad).toFixed(1)},${H - pad}`;
  const goalLine = y(clamp(S.w, min, max));
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="wsvg" preserveAspectRatio="none">
    <polygon points="${area}" class="warea"></polygon>
    <polyline points="${pts}" class="wline"></polyline>
    ${arr.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.w).toFixed(1)}" r="${i === arr.length - 1 ? 3.4 : 2}" class="wdot${i === arr.length - 1 ? ' last' : ''}"></circle>`).join('')}
  </svg>
  <div class="wlabels"><span>${arr[0].d.slice(5)} · ${arr[0].w} кг</span><span>${arr[arr.length - 1].d.slice(5)} · ${arr[arr.length - 1].w} кг</span></div>`;

  const first = arr[0].w, last = arr[arr.length - 1].w;
  const delta = +(last - first).toFixed(1);
  const days = Math.max(1, (new Date(arr[arr.length - 1].d) - new Date(arr[0].d)) / 86400000);
  const perWeek = +(delta / days * 7).toFixed(2);
  // средний темп за 14 дней
  const cut = Date.now() - 14 * 86400000;
  const recent = arr.filter(p => new Date(p.d).getTime() >= cut);
  let rate = 0;
  if (recent.length >= 2) {
    const d2 = Math.max(1, (new Date(recent[recent.length - 1].d) - new Date(recent[0].d)) / 86400000);
    rate = (recent[recent.length - 1].w - recent[0].w) / d2 * 7;
  } else if (recent.length === 1 && arr.length >= 2) {
    rate = perWeek;
  }
  $('#wTrend').textContent = arr.length > 1
    ? `${delta > 0 ? '+' : ''}${delta} кг · ${rate > 0 ? '+' : ''}${rate.toFixed(2)} кг/нед`
    : `${last} кг`;
  const goalK = S.goal === 'gain' ? 0.35 : S.goal === 'cut' ? -0.6 : 0;
  const target = S.goal === 'gain' ? 'набор' : S.goal === 'cut' ? 'сушка' : 'поддержание';
  let verdict = 'Мало данных для прогноза — запиши ещё пару замеров.';
  if (Math.abs(rate) > 0.05) {
    const dir = rate > 0 ? 'растёшь' : 'худеешь';
    const ok = S.goal === 'keep' ? Math.abs(rate) < 0.25
      : S.goal === 'gain' ? rate > 0.1 && rate < 0.6
        : rate < -0.2 && rate > -0.9;
    verdict = ok
      ? `Темп ${dir} ${Math.abs(rate).toFixed(2)} кг/нед — ровно то, что нужно для цели «${target}».`
      : Math.abs(rate) > (S.goal === 'cut' ? 0.9 : 0.6)
        ? `Слишком быстро (${rate > 0 ? '+' : ''}${rate.toFixed(2)} кг/нед). Часть — вода и мышцы. Подними калории на 150–200.`
        : `Медленно для «${target}». ${S.goal === 'cut' ? 'Убери 150–200 ккал или добавь 2000 шагов.' : 'Добавь 200–250 ккал и белка.'}`;
  }
  const bmi = +(last / Math.pow(S.h / 100, 2)).toFixed(1);
  $('#wStats').innerHTML = `
    <div class="wrow"><span>Сейчас</span><b>${last} кг</b><em>ИМТ ${bmi}</em></div>
    <div class="wrow"><span>За всё время</span><b>${delta > 0 ? '+' : ''}${delta} кг</b><em>${arr.length} замеров</em></div>
    <div class="wrow"><span>Темп</span><b>${rate > 0 ? '+' : ''}${rate.toFixed(2)} кг/нед</b><em>цель ${target}</em></div>
    <div class="wverdict">${verdict}</div>`;
}

/* ---------------- SHARE & DEEP LINK ---------------- */
function recipeUrl(id) {
  return location.origin + location.pathname + '?r=' + encodeURIComponent(id);
}
function shareRecipe(id) {
  const r = RECIPES.find(x => x.id === id);
  if (!r) return;
  const m = macrosOf(r);
  const text = `${r.name} — ${m.kcal} ккал, ${m.p} г белка.\n${r.short}\n\nРецепт целиком:`;
  const url = recipeUrl(id);
  if (navigator.share) {
    navigator.share({ title: r.name, text, url }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text + ' ' + url)
      .then(() => toast('Ссылка на блюдо скопирована'), () => toast('Не вышло скопировать'));
  } else {
    toast('Ссылка: ' + url);
  }
}
function openFromUrl() {
  const params = new URLSearchParams(location.search);
  const m = params.get('m');
  if (m) {
    try {
      const code = decodeURIComponent(escape(atob(decodeURIComponent(m))));
      const week = code.split('|').map(day => day.split('.').filter(Boolean).map(x => {
        const [id, slot] = x.split('~');
        return RECIPES.find(r => r.id === id) ? { id, slot: slot || 'lunch' } : null;
      }).filter(Boolean));
      if (week.length && week.some(d => d.length)) {
        S.week = week;
        S.day = 0;
        save();
        setTab('food'); setSub('week'); renderMenu();
        setTimeout(() => toast('Открыл меню по ссылке'), 400);
        if (history.replaceState) history.replaceState(null, '', location.pathname);
        return;
      }
    } catch (e) {}
  }
  const id = params.get('r');
  if (!id) return;
  const r = RECIPES.find(x => x.id === id);
  if (!r) return;
  setTab('food');
  setSub('all');
  setTimeout(() => openRecipe(id), 60);
  if (history.replaceState) history.replaceState(null, '', location.pathname);
}

/* ---------------- PHOTO ESTIMATE ---------------- */
function photoEstimate(img) {
  const N = 96;
  const c = document.createElement('canvas');
  c.width = N; c.height = N;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N).data;
  let rS = 0, gS = 0, bS = 0, lum = 0, sat = 0, warm = 0, dark = 0, bright = 0, on = 0;
  for (let i = 0; i < N * N; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    rS += r; gS += g; bS += b;
    const L = 0.299 * r + 0.587 * g + 0.114 * b;
    lum += L;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    sat += mx ? (mx - mn) / mx : 0;
    if (r > g && g > b) warm++;
    if (L < 40) dark++;
    if (L > 235) bright++;
    if (L > 30 && L < 240) on++;
  }
  const n = N * N;
  const mr = rS / n, mg = gS / n, mb = bS / n;
  const avgL = lum / n, avgS = sat / n, warmPct = warm / n, onPct = on / n;
  // сколько тарелки занято едой (яркие белые края = тарелка)
  const foodPct = clamp(onPct * (1 - bright / n * 1.4), 0.18, 0.95);

  // доминирующий цвет → тип блюда
  let type = 'mixed', kcal100 = 165, prot = 8;
  if (avgS > 0.42 && warmPct > 0.5 && mr > 120) { type = 'Рис, паста или картофель с подливой'; kcal100 = 145; prot = 5; }
  else if (avgS < 0.28 && avgL > 145) { type = 'Лёгкое блюдо: рыба, курица, овощи'; kcal100 = 115; prot = 14; }
  else if (avgS > 0.5 && mg > mr) { type = 'Салат или овощное блюдо'; kcal100 = 80; prot = 3; }
  else if (avgL < 95) { type = 'Тёмное блюдо: мясо, тушёное, в соусе'; kcal100 = 210; prot = 15; }
  else if (mr > 150 && mg > 100 && mb < 90 && avgS > 0.35) { type = 'Жареное или печёное с корочкой'; kcal100 = 240; prot = 12; }
  if (warmPct > 0.72 && mr > 140) { kcal100 += 35; }
  if (dark / n > 0.35) { kcal100 += 20; }

  const gram = Math.round(clamp(foodPct * 620, 150, 520) / 10) * 10;
  const kcal = Math.round(kcal100 * gram / 100 / 10) * 10;
  const p = Math.round(prot * gram / 100);
  const f = Math.round(kcal * 0.33 / 9);
  const carb = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
  return { kcal, gram, p, f, c: carb, type };
}

/* ---------------- STEP MODE ---------------- */
let SM = { r: null, i: 0, total: 0 };
function openSteps(id) {
  const r = RECIPES.find(x => x.id === id);
  if (!r) return;
  SM = { r, i: 0, total: r.steps.length };
  const el = $('#stepMode');
  if (!el) return;
  el.classList.add('on');
  document.body.style.overflow = 'hidden';
  $('#smTitle').textContent = r.name;
  $('#smIng').innerHTML = `<b>Понадобится:</b> ${r.ing.map(([n, a]) => `${n} — ${a}`).join(' · ')}`;
  renderStep();
}
function renderStep() {
  const { r, i, total } = SM;
  if (!r) return;
  $('#smCount').textContent = `${i + 1}/${total}`;
  $('#smProg').style.width = Math.round((i + 1) / total * 100) + '%';
  $('#smStep').textContent = r.steps[i];
  $('#smStep').className = 'sm-step in';
  $('#smPrev').style.visibility = i === 0 ? 'hidden' : 'visible';
  $('#smNext').textContent = i === total - 1 ? 'Готово ✓' : 'Дальше →';
  $('#smTimerOut').textContent = '';
  clearInterval(window.__smt);
  const mins = /(\d+)\s*мин/.exec(r.steps[i]);
  $('#smTimer').textContent = mins ? `⏱ ${mins[1]} мин` : '⏱ Таймер';
  $('#smTimer').dataset.mins = mins ? mins[1] : Math.max(2, Math.round(r.time / total));
  if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => {});
}
function closeSteps() {
  $('#stepMode').classList.remove('on');
  document.body.style.overflow = '';
  clearInterval(window.__smt);
  if (SM.r) { learnTaste(SM.r, 0.5); save(); }
}

/* ---------------- DIARY ---------------- */
function todayKey(d) {
  const x = d || new Date();
  return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
}
function diaryDay() {
  if (!S.diary) S.diary = {};
  const k = todayKey();
  if (!S.diary[k]) S.diary[k] = [];
  return S.diary[k];
}
function diaryAdd(item) {
  const d = diaryDay();
  d.push(item);
  if (item.kind === 'recipe') {
    const r = RECIPES.find(x => x.id === item.id);
    if (r) learnTaste(r, 1);
  }
  save();
  renderDiary();
}
function diaryTotals(list) {
  const arr = list || diaryDay();
  return arr.reduce((a, x) => ({
    k: a.k + (x.kcal || 0), p: a.p + (x.p || 0), f: a.f + (x.f || 0), c: a.c + (x.c || 0)
  }), { k: 0, p: 0, f: 0, c: 0 });
}
function renderDiary() {
  const out = $('#dList');
  if (!out) return;
  const t = targets();
  const tot = diaryTotals();
  const list = diaryDay();
  const pct = clamp(Math.round(tot.k / t.kcal * 100), 0, 999);
  $('#diaryDate').textContent = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', weekday: 'short' });
  $('#dPct').textContent = pct + '%';
  const ring = $('#dRing');
  if (ring) {
    const C = 2 * Math.PI * 18;
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C - C * clamp(pct, 0, 100) / 100;
  }
  $('#dKcal').textContent = Math.round(tot.k);
  $('#dGoal').textContent = t.kcal;
  $('#dProt').textContent = Math.round(tot.p);
  $('#dLeft').textContent = Math.round(t.kcal - tot.k);
  const bars = [[tot.p, t.prot, 'B1', 'T1'], [tot.f, t.fat, 'B2', 'T2'], [tot.c, t.carb, 'B3', 'T3']];
  bars.forEach(([v, goal, b, tx]) => {
    const el = $('#d' + b);
    if (el) el.style.width = clamp(Math.round(v / goal * 100), 0, 100) + '%';
    const txEl = $('#d' + tx);
    if (txEl) txEl.textContent = Math.round(v) + ' / ' + goal + ' г';
  });
  $('#dCount').textContent = list.length + ' ' + (list.length === 1 ? 'запись' : list.length < 5 ? 'записи' : 'записей');
  out.innerHTML = list.length ? list.map((x, i) => `
    <div class="mrow di">
      ${x.img ? `<img src="${TH(x.img)}" alt="" loading="lazy" width="46" height="46">` : '<span class="di-ico">' + (x.kind === 'photo' ? '📷' : '✎') + '</span>'}
      <div class="mt"><b>${x.name}</b><span>${x.gram ? x.gram + ' г · ' : ''}${Math.round(x.kcal)} ккал · Б ${Math.round(x.p)} Ж ${Math.round(x.f)} У ${Math.round(x.c)}</span></div>
      <button class="mx" data-drm="${i}" aria-label="Удалить">✕</button>
    </div>`).join('') : '<div class="empty">Пока пусто. Запиши меню дня или добавь блюдо кнопкой «+».</div>';
  renderDiaryChart();
}
function renderDiaryChart() {
  const box = $('#dChart');
  if (!box) return;
  const t = targets();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = todayKey(d);
    const arr = (S.diary && S.diary[k]) || [];
    days.push({ label: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][d.getDay()], k: diaryTotals(arr).k, today: i === 0 });
  }
  const max = Math.max(t.kcal, ...days.map(d => d.k)) || 1;
  box.innerHTML = days.map(d => `
    <div class="hcol ${d.today ? 'on' : ''}">
      <i style="height:${clamp(Math.round(d.k / max * 100), 2, 100)}%"></i>
      <span>${d.label}</span>
      <em>${d.k ? Math.round(d.k) : ''}</em>
    </div>`).join('') + `<div class="hline" style="bottom:${Math.round(t.kcal / max * 100)}%"></div>`;
  const filled = days.filter(d => d.k > 0);
  $('#dAvg').textContent = filled.length
    ? `в среднем ${Math.round(filled.reduce((a, d) => a + d.k, 0) / filled.length)} ккал`
    : 'нет данных';
}
function renderDPick() {
  const box = $('#dPickBox');
  if (!box) return;
  const top = RECIPES.slice().sort((a, b) => recipeScore(b) - recipeScore(a)).slice(0, 14);
  box.innerHTML = `<div class="dpick"><div class="dpick-h">Добавить в дневник</div>
    <div class="dpick-list">${top.map(r => {
      const m = macrosOf(r);
      return `<button class="dp-item" data-dadd="${r.id}">
        <img src="${TH(r.img[0])}" alt="" loading="lazy" width="60" height="60"><span>${r.name}</span><em>${m.kcal} ккал</em></button>`;
    }).join('')}</div>
    <div class="dpick-f"><input id="dCustomName" class="input" placeholder="или своё: что съел">
    <input id="dCustomKcal" class="input" type="number" placeholder="ккал" inputmode="numeric">
    <button class="btn" id="dCustomAdd">Добавить</button></div>
  </div>`;
}

/* ---------------- SEASONS ---------------- */
const SEASONS = {
  all: { name: 'Все сезоны', months: [] },
  winter: { name: 'Зима', months: [11, 0, 1] },
  spring: { name: 'Весна', months: [2, 3, 4] },
  summer: { name: 'Лето', months: [5, 6, 7] },
  autumn: { name: 'Осень', months: [8, 9, 10] }
};
const SEASON_KEYS = {
  winter: ['potato', 'cabbage', 'beef', 'pork', 'butter', 'flour', 'pasta', 'pearl-barley', 'mushroom', 'liver'],
  spring: ['greens', 'spinach', 'eggs', 'cottage', 'cucumber', 'radish', 'veg', 'yogurt', 'chicken'],
  summer: ['tomato', 'cucumber', 'zucchini', 'bell-pepper', 'berries', 'apple', 'fish', 'white-fish', 'greens'],
  autumn: ['mushroom', 'apple', 'pumpkin', 'cabbage', 'potato', 'pear', 'plum', 'beef', 'pork']
};
function seasonOf(r) {
  if (!S.season || S.season === 'all') return true;
  const keys = SEASON_KEYS[S.season] || [];
  return r.k.some(k => keys.includes(k));
}
function currentSeasonLabel() {
  const m = new Date().getMonth();
  const found = Object.entries(SEASONS).find(([k, v]) => v.months.includes(m));
  return found ? found[1].name : 'Все сезоны';
}

/* ---------------- TASTE PROFILE ---------------- */
function tasteBoost(r) {
  const likes = S.taste || {};
  let score = 0;
  r.k.forEach(k => { score += (likes[k] || 0) * 1.6; });
  return Math.min(score, 26);
}
function learnTaste(r, delta) {
  if (!S.taste) S.taste = {};
  r.k.forEach(k => { S.taste[k] = (S.taste[k] || 0) + delta; });
}

/* ---------------- PRICE ---------------- */
const PRICE_KG = { chicken: 400, turkey: 550, beef: 750, pork: 500, mince: 480, 'white-fish': 420, salmon: 1400,
  shrimp: 1100, eggs: 160, cottage: 320, cheese: 700, yogurt: 250, milk: 90, rice: 120, buckwheat: 110,
  pasta: 130, potato: 60, oats: 90, bread: 200, legumes: 150, avocado: 700, tomato: 250, cucumber: 180,
  cabbage: 50, mushroom: 350, flour: 70, bacon: 600, butter: 900, 'olive-oil': 800, cheese2: 700 };
function dayCost(items) {
  let sum = 0;
  items.forEach(it => {
    const r = RECIPES.find(x => x.id === it.id);
    if (!r) return;
    r.k.forEach(k => { sum += (PRICE_KG[k] || 250) * 0.12; });
  });
  return Math.round(sum / 10) * 10;
}

/* ---------------- PORTION CALC ---------------- */
const PER100 = {
  chicken:'Куриная грудка', turkey:'Индейка', beef:'Говядина', pork:'Свинина', mince:'Фарш 10%',
  'white-fish':'Белая рыба', salmon:'Лосось', shrimp:'Креветки', eggs:'Яйцо (1 шт ~55 г)',
  cottage:'Творог 5%', cheese:'Сыр', yogurt:'Йогурт натуральный', milk:'Молоко 2,5%',
  rice:'Рис отварной', buckwheat:'Гречка отварная', pasta:'Макароны отварные', potato:'Картофель отварной',
  oats:'Овсянка на воде', bread:'Хлеб', legumes:'Фасоль отварная', avocado:'Авокадо', banana:'Банан (1 шт ~120 г)',
  apple:'Яблоко (1 шт ~180 г)', nuts:'Орехи', honey:'Мёд', butter:'Масло сливочное', 'olive-oil':'Масло растительное',
  'sour-cream':'Сметана 20%', mayo:'Майонез', mushroom:'Грибы', sausage:'Сосиски', tushonka:'Тушёнка',
  'tomato-paste':'Томатная паста', 'soy-sauce':'Соевый соус'
};
// ккал, белок, жир, углеводы на 100 г
const NUTRI = {
  chicken:[165,31,3.6,0], turkey:[189,29,7,0], beef:[250,26,17,0], pork:[290,25,22,0], mince:[235,20,17,0],
  'white-fish':[90,19,1.3,0], salmon:[208,20,13,0], shrimp:[99,24,0.3,0.2], eggs:[155,13,11,1.1],
  cottage:[121,17,5,3], cheese:[364,25,29,2], yogurt:[60,10,1,4], milk:[60,3,3.2,4.8],
  rice:[130,2.7,0.3,28], buckwheat:[110,4,1.1,21], pasta:[157,5.8,0.9,31], potato:[87,2,0.1,20],
  oats:[88,3,1.7,15], bread:[265,9,3.2,49], legumes:[127,8.7,0.5,22], avocado:[160,2,15,9],
  banana:[89,1.1,0.3,23], apple:[52,0.3,0.2,14], nuts:[600,20,52,12], honey:[304,0,0,82],
  butter:[717,0.5,81,0.1], 'olive-oil':[884,0,100,0], 'sour-cream':[206,2.8,20,3],
  mayo:[680,1,75,1], mushroom:[27,3,1,3.3], sausage:[300,13,27,2], tushonka:[250,16,20,1],
  'tomato-paste':[82,4.3,0.5,19], 'soy-sauce':[53,8,0,5]
};

function renderPort() {
  const sel = $('#pProd');
  if (!sel) return;
  if (!sel.options.length) {
    sel.innerHTML = Object.entries(PER100).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
    sel.value = 'chicken';
  }
  const key = sel.value;
  const g = clamp(+$('#pWeight').value || 0, 0, 3000);
  const n = NUTRI[key] || [0, 0, 0, 0];
  const t = targets();
  const kcal = Math.round(n[0] * g / 100);
  const p = Math.round(n[1] * g / 100 * 10) / 10;
  const f = Math.round(n[2] * g / 100 * 10) / 10;
  const c = Math.round(n[3] * g / 100 * 10) / 10;
  const share = Math.round(kcal / t.kcal * 100);
  $('#pSum').textContent = `${kcal} ккал · ${share}% дневной нормы`;
  const other = Math.round(g / n[1] * (t.prot - p)) || 0;
  $('#pOut').innerHTML = `
    <div class="pbig"><b>${kcal}</b><span>ккал в ${g} г</span></div>
    <div class="pbar"><i style="width:${clamp(share, 2, 100)}%"></i></div>
    <div class="prow"><span>Белок</span><b>${p} г</b><span class="pd">${Math.round(p / t.prot * 100)}% нормы</span></div>
    <div class="prow"><span>Жиры</span><b>${f} г</b><span class="pd">${Math.round(f / t.fat * 100)}% нормы</span></div>
    <div class="prow"><span>Углеводы</span><b>${c} г</b><span class="pd">${Math.round(c / t.carb * 100)}% нормы</span></div>
    <div class="pnote">${p >= t.mealP ? `Белка хватает на приём (норма ${t.mealP} г).` : `До нормы приёма не хватает ${Math.round(t.mealP - p)} г белка. ${n[1] < 8 ? 'Этот продукт — почти без белка: добавь творог, яйца, курицу или рыбу.' : `Чтобы добить норму только им, нужно ещё ${Math.round((t.mealP - p) / n[1] * 100)} г.`}`}</div>`;
}

/* ---------------- FRIDGE ---------------- */
function fridgeMatch(r) {
  const have = new Set(S.fridge);
  if (!have.size) return null;
  const keys = [...new Set(r.k)];
  const miss = keys.filter(k => !have.has(k));
  const coverage = (keys.length - miss.length) / keys.length;
  const extra = r.ing.filter(([n]) => {
    const low = n.toLowerCase();
    return !keys.some(k => low.includes((FOODS[k] || '').toLowerCase().split(' ')[0]));
  }).length;
  return { r, miss, coverage, extra };
}

function renderFridge() {
  const box = $('#fridgeChips');
  if (!box) return;
  box.innerHTML = Object.entries(FOODS).map(([k, n]) =>
    `<button class="chip ${S.fridge.includes(k) ? 'on' : ''}" data-fridge="${k}">${n}</button>`).join('');
  const out = $('#fridgeOut');
  const cnt = $('#fridgeCount');
  if (!S.fridge.length) {
    out.innerHTML = '<div class="empty">Пока пусто. Отметь хотя бы 2–3 продукта.</div>';
    if (cnt) cnt.textContent = '0 блюд доступно';
    return;
  }
  let list = RECIPES
    .filter(r => !r.t.some(t => S.taboo.includes(t)))
    .map(fridgeMatch)
    .filter(x => x && x.coverage >= 0.5)
    .sort((a, b) => b.coverage - a.coverage || a.extra - b.extra || a.r.time - b.r.time);
  const ready = list.filter(x => x.miss.length <= 1);
  if (cnt) cnt.textContent = `${ready.length} можно почти без покупок · ${list.length} почти готовы`;
  if (!list.length) {
    out.innerHTML = '<div class="empty">Из этого набора ничего не собирается. Добавь крупу, яйца или курицу — сразу появятся варианты.</div>';
    return;
  }
  out.innerHTML = list.slice(0, 18).map(x => {
    const m = macrosOf(x.r);
    return `<div class="mrow">
      <img src="${TH(x.r.img[0])}" alt="" loading="lazy" width="60" height="60">
      <div class="mt"><b>${x.r.name}</b>
        <span>${m.kcal} ккал · ${x.r.time} мин · ${x.miss.length ? 'докупить: ' + x.miss.map(k => FOODS[k]).join(', ') : 'всё есть'}</span></div>
      <button class="mx" data-open="${x.r.id}" aria-label="Открыть">↗</button>
    </div>`;
  }).join('') + (list.length > 18 ? `<p style="font-size:12px;color:var(--dim);margin-top:10px">Ещё ${list.length - 18} — в разделе «Рецепты».</p>` : '');
}

/* ---------------- MENU PLAN ---------------- */
function buildDay(used) {
  const count = S.meals;
  const slots = count === 3 ? ['breakfast', 'lunch', 'dinner']
    : count === 4 ? ['breakfast', 'lunch', 'snack', 'dinner']
      : ['breakfast', 'snack', 'lunch', 'snack', 'dinner'];
  const t = targets();
  const slotTarget = t.kcal / slots.length;
  const items = [];
  slots.forEach(slot => {
    let pool = RECIPES.filter(r =>
      r.meal.includes(slot) &&
      !r.t.some(x => S.taboo.includes(x)) &&
      !r.k.some(k => S.avoid.includes(k)) &&
      !used.has(r.id)
    );
    if (pool.length < 3) pool = RECIPES.filter(r => r.meal.includes(slot) && !r.k.some(k => S.avoid.includes(k)));
    if (!pool.length) pool = RECIPES;
    const ranked = pool
      .map(r => ({ r, score: recipeScore(r) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .sort((a, b) => Math.abs(a.r.kcal - slotTarget) - Math.abs(b.r.kcal - slotTarget));
    const shortlist = ranked.slice(0, 3);
    const pick = shortlist[Math.floor(Math.random() * shortlist.length)].r;
    used.add(pick.id);
    items.push({ id: pick.id, slot });
  });
  return items;
}

function buildMenu(days = 7) {
  const used = new Set();
  S.week = [];
  for (let d = 0; d < days; d++) {
    const items = buildDay(used);
    if (used.size > days * 3) used.clear();
    S.week.push(items);
  }
  S.day = 0;
  renderMenu();
  save();
}

function dayKcal(items) {
  const t = targets();
  const raw = items.map(i => RECIPES.find(r => r.id === i.id)).filter(Boolean);
  const sumRaw = raw.reduce((a, r) => a + r.kcal, 0) || 1;
  return Math.min(2.5, Math.max(0.6, Math.round((t.kcal / sumRaw) * 20) / 20));
}

function renderMenu() {
  if (!S.week) { $('#menuPlan').innerHTML = '<div class="empty">Нажми «Собрать на неделю» — подберу блюда под твои калории и вкусы.</div>'; $('#weekTabs').innerHTML = ''; return; }
  const t = targets();
  $('#weekTabs').innerHTML = S.week.map((d, i) => {
    const sum = d.reduce((a, it) => a + Math.round((RECIPES.find(r => r.id === it.id)?.kcal || 0) * dayKcal(d)), 0);
    return `<button class="day ${i === S.day ? 'on' : ''}" data-day="${i}">Д${i + 1} · ${sum}</button>`;
  }).join('');
  const items = S.week[S.day] || [];
  const f = dayKcal(items);
  let sumK = 0, sumP = 0;
  const rows = items.map((it, i) => {
    const r = RECIPES.find(x => x.id === it.id);
    if (!r) return '';
    const k = Math.round(r.kcal * f / 10) * 10;
    const pr = Math.round(r.p * f);
    sumK += k; sumP += pr;
    return `<div class="mrow">
      <img src="${TH(r.img[0])}" alt="" loading="lazy" width="60" height="60">
      <div class="mt"><b>${r.name}</b><span>${MEALS[it.slot]} · ${pr} г белка · ×${f}</span></div>
      <span class="mk">${k}</span>
      <button class="mx" data-open="${r.id}" aria-label="Открыть">↗</button>
      <button class="mx" data-rm="${i}" aria-label="Убрать">✕</button>
    </div>`;
  }).join('');
  const dk = t.kcal - sumK;
  const verdict = Math.abs(dk) <= 60 ? 'Попадание в норму'
    : dk > 0 ? `Недобор ${dk} ккал — добавь перекус`
      : `Перебор ${Math.abs(dk)} ккал — убери перекус`;
  $('#menuPlan').innerHTML = `<div class="menu-day">${rows}</div>
    <div class="total-line"><span>Итого в день</span><span><b>${sumK}</b> из ${t.kcal} ккал</span></div>
    <div class="total-line" style="border:0;padding-top:5px"><span>Белок</span><span><b>${sumP}</b> из ${t.prot} г</span></div>
    <div class="note"><b>${verdict}.</b> Умножай вес продуктов на ×${f} — это твоя порция.</div>`;
  const wk = S.week.reduce((a, d) =>
    a + d.reduce((x, it) => x + (RECIPES.find(r => r.id === it.id)?.kcal || 0) * dayKcal(d), 0), 0);
  const avgCost = Math.round(S.week.reduce((a, d) => a + dayCost(d), 0) / S.week.length);
  $('#weekSum').textContent = `~${Math.round(wk / S.week.length)} ккал/день · ~${avgCost} ₽/день`;
  renderShopping();
}

/* ---------------- SHARED SHOPPING ---------------- */
function renderShopping() {
  if (!S.week) { $('#shoppingList').innerHTML = '<div class="empty">Появится вместе с меню.</div>'; return; }
  const seen = new Map();
  S.week.flat().forEach(it => {
    const r = RECIPES.find(x => x.id === it.id);
    if (!r) return;
    r.ing.forEach(([name, amt]) => {
      if (!seen.has(name)) seen.set(name, []);
      seen.get(name).push(amt);
    });
  });
  if (!S.shopping) S.shopping = {};
  const bought = S.shopping;
  if (!bought.__week) bought.__week = 'w' + (S.week.length + '-' + S.week.reduce((a, d) => a + d.length, 0));
  const keys = [...seen.keys()];
  const doneCount = keys.filter(k => bought[k]).length;
  const rows = keys.map(n => {
    const a = seen.get(n);
    const on = !!bought[n];
    const price = Math.round((PRICE_KG[n] || 0) / 10) * 0;
    return `<label class="ing chk shop ${on ? 'on' : ''}">
      <input type="checkbox" data-shop="${n}" ${on ? 'checked' : ''}>
      <span>${n}</span>
      <u>${a.length > 1 ? a.length + '×' : a[0]}</u>
    </label>`;
  }).join('');
  const est = Math.round(dayCost(S.week[0] || []) * S.week.length / 10) * 10;
  $('#shoppingList').innerHTML = `<p class="shop-meta">На ${S.week.length} дней · ${keys.length} позиций · куплено ${doneCount}/${keys.length} · ~${est} ₽</p>` + rows + `<div style="display:flex;gap:7px;margin-top:12px">
    <button class="btn ghost" id="copyList" style="width:auto;flex:1">Скопировать</button>
    <button class="btn ghost" id="dlList" style="width:auto;flex:1">↓ Файлом</button></div>`;
  const txt = () => keys.map(n => `${bought[n] ? '✓ ' : ''}${n} — ${seen.get(n).join(' / ')}`).join('\n');
  $('#copyList').onclick = () => {
    navigator.clipboard?.writeText(txt()).then(() => toast('Список скопирован'), () => toast('Не вышло скопировать'));
  };
  $('#dlList').onclick = () => {
    const blob = new Blob(['Список покупок · APEX\n\n' + txt()], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'spisok-pokupok.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Файл сохранён');
  };
  const ms = $('#shareMenu');
  if (ms) ms.onclick = () => {
    const code = S.week.map(day => day.map(it => it.id + '~' + it.slot).join('.')).join('|');
    const url = location.origin + location.pathname + '?m=' + encodeURIComponent(btoa(unescape(encodeURIComponent(code))));
    const text = `Моё меню на неделю (${S.week.length} дней, ~${Math.round(S.week.reduce((a, d) => a + d.reduce((x, it) => x + (RECIPES.find(r => r.id === it.id)?.kcal || 0), 0), 0) / S.week.length)} ккал/день)`;
    if (navigator.share) navigator.share({ title: 'Меню на неделю', text, url }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(text + '\n' + url)
      .then(() => toast('Ссылка на меню скопирована'), () => toast('Не вышло скопировать'));
    else toast(url);
  };
  const dm = $('#dlMenu');
  if (dm) dm.onclick = () => {
    const lines = S.week.map((day, i) => `День ${i + 1} · ~${dayCost(day)} ₽\n` + day.map(it => {
      const r = RECIPES.find(x => x.id === it.id);
      return `  ${MEALS[it.slot]}: ${r ? r.name : '—'} (${r ? Math.round(r.kcal * dayKcal(day)) : 0} ккал)`;
    }).join('\n')).join('\n\n');
    const blob = new Blob(['Меню на неделю · APEX\n\n' + lines], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'menu-nedelya.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Меню сохранено');
  };
}

/* ---------------- MENU PLAN ---------------- */
function buildDay(used) {
  const count = S.meals;
  const slots = count === 3 ? ['breakfast', 'lunch', 'dinner']
    : count === 4 ? ['breakfast', 'lunch', 'snack', 'dinner']
      : ['breakfast', 'snack', 'lunch', 'snack', 'dinner'];
  const t = targets();
  const slotTarget = t.kcal / slots.length;
  const items = [];
  slots.forEach(slot => {
    let pool = RECIPES.filter(r =>
      r.meal.includes(slot) &&
      !r.t.some(x => S.taboo.includes(x)) &&
      !r.k.some(k => S.avoid.includes(k)) &&
      !used.has(r.id)
    );
    if (pool.length < 3) pool = RECIPES.filter(r => r.meal.includes(slot) && !r.k.some(k => S.avoid.includes(k)));
    if (!pool.length) pool = RECIPES;
    const ranked = pool
      .map(r => ({ r, score: recipeScore(r) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .sort((a, b) => Math.abs(a.r.kcal - slotTarget) - Math.abs(b.r.kcal - slotTarget));
    const shortlist = ranked.slice(0, 3);
    const pick = shortlist[Math.floor(Math.random() * shortlist.length)].r;
    used.add(pick.id);
    items.push({ id: pick.id, slot });
  });
  return items;
}

function buildMenu(days = 7) {
  const used = new Set();
  S.week = [];
  for (let d = 0; d < days; d++) {
    const items = buildDay(used);
    if (used.size > days * 3) used.clear();
    S.week.push(items);
  }
  S.day = 0;
  renderMenu();
  save();
}

function dayKcal(items) {
  const t = targets();
  const raw = items.map(i => RECIPES.find(r => r.id === i.id)).filter(Boolean);
  const sumRaw = raw.reduce((a, r) => a + r.kcal, 0) || 1;
  return Math.min(2.5, Math.max(0.6, Math.round((t.kcal / sumRaw) * 20) / 20));
}

function renderMenu() {
  if (!S.week) { $('#menuPlan').innerHTML = '<div class="empty">Нажми «Собрать на неделю» — подберу блюда под твои калории и вкусы.</div>'; $('#weekTabs').innerHTML = ''; return; }
  const t = targets();
  $('#weekTabs').innerHTML = S.week.map((d, i) => {
    const sum = d.reduce((a, it) => a + Math.round((RECIPES.find(r => r.id === it.id)?.kcal || 0) * dayKcal(d)), 0);
    return `<button class="day ${i === S.day ? 'on' : ''}" data-day="${i}">Д${i + 1} · ${sum}</button>`;
  }).join('');
  const items = S.week[S.day] || [];
  const f = dayKcal(items);
  let sumK = 0, sumP = 0;
  const rows = items.map((it, i) => {
    const r = RECIPES.find(x => x.id === it.id);
    if (!r) return '';
    const k = Math.round(r.kcal * f / 10) * 10;
    const pr = Math.round(r.p * f);
    sumK += k; sumP += pr;
    return `<div class="mrow">
      <img src="${TH(r.img[0])}" alt="" loading="lazy" width="60" height="60">
      <div class="mt"><b>${r.name}</b><span>${MEALS[it.slot]} · ${pr} г белка · ×${f}</span></div>
      <span class="mk">${k}</span>
      <button class="mx" data-open="${r.id}" aria-label="Открыть">↗</button>
      <button class="mx" data-rm="${i}" aria-label="Убрать">✕</button>
    </div>`;
  }).join('');
  const dk = t.kcal - sumK;
  const verdict = Math.abs(dk) <= 60 ? 'Попадание в норму'
    : dk > 0 ? `Недобор ${dk} ккал — добавь перекус`
      : `Перебор ${Math.abs(dk)} ккал — убери перекус`;
  $('#menuPlan').innerHTML = `<div class="menu-day">${rows}</div>
    <div class="total-line"><span>Итого в день</span><span><b>${sumK}</b> из ${t.kcal} ккал</span></div>
    <div class="total-line" style="border:0;padding-top:5px"><span>Белок</span><span><b>${sumP}</b> из ${t.prot} г</span></div>
    <div class="note"><b>${verdict}.</b> Умножай вес продуктов на ×${f} — это твоя порция.</div>`;
  const wk = S.week.reduce((a, d) =>
    a + d.reduce((x, it) => x + (RECIPES.find(r => r.id === it.id)?.kcal || 0) * dayKcal(d), 0), 0);
  const avgCost = Math.round(S.week.reduce((a, d) => a + dayCost(d), 0) / S.week.length);
  $('#weekSum').textContent = `~${Math.round(wk / S.week.length)} ккал/день · ~${avgCost} ₽/день`;
  renderShopping();
}

/* ---------------- APPEARANCE ---------------- */
function computePhoto(img) {
  const c = document.createElement('canvas');
  const n = 72;
  c.width = n; c.height = n;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, n, n);
  const d = x.getImageData(0, 0, n, n).data;
  const lum = new Float32Array(n * n);
  let sum = 0, skin = 0, blown = 0, dark = 0, rSum = 0, bSum = 0;
  for (let i = 0; i < n * n; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    const L = 0.299 * r + 0.587 * g + 0.114 * b;
    lum[i] = L; sum += L;
    rSum += r; bSum += b;
    if (L > 244) blown++;
    if (L < 26) dark++;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    if (r > 60 && g > 30 && b > 15 && mx - mn > 12 &&
      cb > 77 && cb < 135 && cr > 133 && cr < 180) skin++;
  }
  const bright = sum / (n * n);
  // sharpness: mean abs laplacian
  let sharp = 0;
  for (let y = 1; y < n - 1; y++) for (let xx = 1; xx < n - 1; xx++) {
    const i = y * n + xx;
    sharp += Math.abs(4 * lum[i] - lum[i - 1] - lum[i + 1] - lum[i - n] - lum[i + n]);
  }
  sharp /= (n - 2) * (n - 2);
  // contrast
  let sd = 0;
  for (let i = 0; i < n * n; i++) sd += (lum[i] - bright) ** 2;
  sd = Math.sqrt(sd / (n * n));
  // symmetry left/right
  let asym = 0, cnt = 0;
  for (let y = 0; y < n; y++) for (let xx = 0; xx < n / 2; xx++) {
    asym += Math.abs(lum[y * n + xx] - lum[y * n + (n - 1 - xx)]);
    cnt++;
  }
  asym /= cnt;
  const skinPct = skin / (n * n);
  const blownPct = blown / (n * n);
  const darkPct = dark / (n * n);
  const warmth = (rSum - bSum) / (n * n);

  const sc = v => clamp(v, 0, 100);
  const exposure = sc(100 - Math.abs(bright - 128) * 0.95 - blownPct * 320);
  const detail = sc(sharp * 8.5);
  const contrast = sc((sd - 26) * 3.2 + 45);
  const framing = sc(skinPct >= 0.06 && skinPct <= 0.55 ? 62 + (1 - Math.abs(skinPct - 0.24) / 0.31) * 38 : skinPct < 0.06 ? 22 + skinPct * 400 : 55 - (skinPct - 0.55) * 100);
  const symmetry = sc(100 - asym * 4.6);
  const tone = sc(100 - Math.abs(warmth - 26) * 2.1 - darkPct * 180);
  const total = Math.round(sc(exposure * 0.22 + detail * 0.2 + contrast * 0.12 + framing * 0.18 + symmetry * 0.16 + tone * 0.12));
  return {
    total, bright, sharp, sd, skinPct, warmth, blownPct, darkPct,
    metrics: [
      ['Свет', exposure], ['Резкость', detail], ['Контраст', contrast],
      ['Кадр', framing], ['Симметрия', symmetry], ['Тон кожи', tone]
    ]
  };
}

function lookVerdict(score, r) {
  if (score >= 80) return ['Кадр сильный', 'Свет и резкость в порядке. Это фото можно ставить на аватарку.'];
  if (score >= 65) return ['Хороший кадр', 'Пара точек роста: смотри блок ниже, там конкретика.'];
  if (score >= 48) return ['Средний кадр', 'Главная проблема не во внешности, а в условиях съёмки. Исправимо за 10 минут.'];
  return ['Кадр слабый', 'Свет и угол съёмки съедают больше, чем ты думаешь. Прочитай «как переснять».'];
}

function renderLooks(photo) {
  const L = S.look;
  const lc = ['sleep', 'water', 'skin', 'spf', 'hair', 'teeth', 'posture', 'clothes'];
  const done = lc.filter(k => L[k]).length;
  const base = Math.round(done / lc.length * 100);
  const p = photo ? Math.round(photo.total * 0.55 + base * 0.45) : base;
  $('#ring').style.setProperty('--p', p);
  $('#scoreNum').textContent = p;
  const v = photo ? lookVerdict(photo.total, photo) : [base >= 75 ? 'База в порядке' : 'Есть что подтянуть', 'Прогресс строится на привычках ниже, а не на одном фото.'];
  $('#scoreTitle').textContent = v[0];
  $('#scoreSub').textContent = v[1];
  $('#metricList').innerHTML = photo ? photo.metrics.map(([n, val]) =>
    `<div class="metric"><span>${n}</span><div class="bar"><i style="width:${val}%"></i></div><b>${Math.round(val)}</b></div>`
  ).join('') : `<div class="empty" style="padding:16px">Загрузи фото — покажу разбор по свету, резкости, кадру и симметрии.</div>`;

  const plan = [];
  if (!L.sleep || L.sleep < 7) plan.push(['Сон', 'Ты спишь ' + L.sleep + ' ч. Для кожи и глаз нужно 7–9. Мешки под глазами — это в первую очередь недосып, а не возраст.']);
  if (L.water < 2) plan.push(['Вода', 'Мало воды: лицо мутное, губы сухие. Норма из блока еды — ' + targets().water + ' л.']);
  if (!L.spf) plan.push(['СПФ', 'Днём без солнцезащиты кожа стареет в разы быстрее. Это единственный крем с доказанным эффектом.']);
  if (!L.skin) plan.push(['Кожа', 'Минимум: очищение вечером + увлажнение. Два шага, 40 секунд.']);
  if (!L.hair) plan.push(['Стрижка', 'Сходи к мастеру и скажи «сделай то, что подходит по форме лица». Это +очко мгновенно.']);
  if (!L.teeth) plan.push(['Зубы', 'Отбеливание полосками + чистка нитью. Улыбка читается раньше одежды.']);
  if (!L.posture) plan.push(['Осанка', '2 минуты в день: лопатки свести, макушка вверх. Визуально +2 см роста.']);
  if (!L.clothes) plan.push(['Одежда', 'Одна вещь по размеру работает лучше десяти «когда похудею». Начни с посадки плеч.']);
  if (photo && photo.bright < 85) plan.push(['Переснять свет', 'Фото тёмное. Встань лицом к окну, свет должен падать на лицо, а не сзади.']);
  if (photo && photo.bright > 175) plan.push(['Убавить свет', 'Пересвет: детали лица потеряны. Отойди от лампы или снизь яркость.']);
  if (photo && photo.sharp < 3) plan.push(['Резкость', 'Смазано — протри камеру и держи телефон двумя руками. Или сними на таймер с опорой.']);
  if (photo && photo.skinPct < 0.07) plan.push(['Крупнее', 'Лицо занимает слишком мало кадра. Подойди ближе или обрежь фото.']);
  if (photo && photo.skinPct > 0.6) plan.push(['Отойти', 'Слишком близко: перспектива искажает пропорции. Снимай с 1,5–2 м.']);
  if (photo && photo.warmth < 8) plan.push(['Тон', 'Холодный/зелёный свет. Снимай при дневном свете или включи тёплую лампу.']);
  if (plan.length < 4) plan.push(['Белок', 'Норма белка ' + targets().prot + ' г держит мышцы и кожу. Это уже посчитано в блоке еды.']);
  if (plan.length < 4) plan.push(['Тренировки', 'Силовые 3 раза в неделю меняют лицо и осанку сильнее любых процедур.']);
  if (!plan.length) plan.push(['Всё закрыто', 'База собрана. Дальше — спорт и питание, внешность на 80% оттуда.']);
  $('#facePlan').innerHTML = plan.slice(0, 5).map(([h, t]) => `<li><i>→</i><span><b>${h}.</b> ${t}</span></li>`).join('');

  $$('#lookChips .chip').forEach(c => {
    const k = c.dataset.look;
    c.classList.toggle('on', !!L[k]);
    if (k === 'sleep') c.querySelector('small').textContent = L.sleep + ' ч';
    if (k === 'water') c.querySelector('small').textContent = L.water + ' л';
  });
}

function initPhoto() {
  const input = $('#photoInput'), prev = $('#photoPrev'), img = $('#photoPrevImg');
  input.addEventListener('change', () => {
    const f = input.files && input.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast('Это не изображение');
    const url = URL.createObjectURL(f);
    img.onload = () => {
      prev.classList.add('on');
      try {
        const res = computePhoto(img);
        renderLooks(res);
        $('#photoHint').textContent = 'Разбор готов. Нажми на фото, чтобы заменить.';
        $('#photoHint').style.color = 'var(--lime)';
      } catch (e) { toast('Не удалось обработать фото'); }
    };
    img.src = url;
  });
}

/* ---------------- TRAINING ---------------- */
function renderTraining() {
  const lvl = TRAIN[S.level];
  const days = lvl[S.days] ? S.days : (lvl[3] ? 3 : 2);
  S.days = days;
  const prog = lvl[days];
  $$('#levelChips .chip').forEach(c => c.classList.toggle('on', c.dataset.lvl === S.level));
  $$('#daysChips .chip').forEach(c => c.classList.toggle('on', +c.dataset.days === S.days));
  $('#dayTabs').innerHTML = prog.map((d, i) =>
    `<button class="day ${i === S.wtab ? 'on' : ''}" data-wtab="${i}">${d.d.split('·')[0].trim()}</button>`
  ).join('');
  const cur = prog[Math.min(S.wtab, prog.length - 1)];
  $('#dayTitle').textContent = cur.d;
  $('#exList').innerHTML = cur.ex.map(([n, rp], i) =>
    `<div class="ex"><span class="n">${i + 1}</span><span class="nm">${n}</span><span class="rp">${rp}</span></div>`
  ).join('');
}

/* ---------------- SLEEP ---------------- */
function renderSleep() {
  const [h, m] = ($('#wakeTime').value || '07:00').split(':').map(Number);
  const bed = new Date();
  bed.setHours(h - 8, m - 15, 0, 0);
  const f = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  $('#bedTime').textContent = f(bed);
  const times = [];
  for (let i = 4; i >= 0; i--) {
    const d = new Date(bed.getTime() - i * 15 * 60000);
    times.push(f(d));
  }
  $('#bedSlots').innerHTML = times.map((t, i) =>
    `<span class="chip" style="cursor:default">${t}${i === 4 ? ' · идеал' : ''}</span>`
  ).join('');
}

/* ---------------- BRAIN ---------------- */
let react = { state: 'idle', t0: 0, best: +localStorage.getItem('apex_react') || 0 };
function renderReact() {
  const pad = $('#reactPad');
  pad.className = 'pad';
  if (react.state === 'idle') pad.innerHTML = `Нажми, чтобы начать<br><small style="color:var(--dim);font-weight:600">рекорд: ${react.best ? react.best + ' мс' : '—'}</small>`;
  else if (react.state === 'wait') { pad.classList.add('wait'); pad.innerHTML = 'Жди зелёного…'; }
  else if (react.state === 'go') { pad.classList.add('go'); pad.innerHTML = 'ЖМИ!'; }
  else pad.innerHTML = `${react.last} мс<br><small style="color:var(--dim);font-weight:600">ещё раз</small>`;
}
function initReact() {
  const pad = $('#reactPad');
  pad.addEventListener('click', () => {
    if (react.state === 'idle' || react.state === 'done') {
      react.state = 'wait'; renderReact();
      const delay = 1200 + Math.random() * 2200;
      react.timer = setTimeout(() => { react.state = 'go'; react.t0 = performance.now(); renderReact(); }, delay);
    } else if (react.state === 'wait') {
      clearTimeout(react.timer); react.state = 'idle'; renderReact(); toast('Рано. Дождись зелёного.');
    } else if (react.state === 'go') {
      react.last = Math.round(performance.now() - react.t0);
      react.state = 'done';
      if (!react.best || react.last < react.best) { react.best = react.last; localStorage.setItem('apex_react', react.best); toast('Новый рекорд: ' + react.last + ' мс'); }
      renderReact();
    }
  });
}

let mem = { seq: [], input: [], lock: true };
function initMem() {
  const grid = $('#memGrid');
  grid.innerHTML = Array.from({ length: 16 }, (_, i) => `<button data-i="${i}" aria-label="клетка ${i + 1}"></button>`).join('');
  $('#memStart').onclick = () => {
    const lvl = 3 + Math.min(3, Math.floor((mem.level = (mem.level || 0) + 1) / 2));
    mem.seq = Array.from({ length: lvl }, () => Math.floor(Math.random() * 16));
    mem.input = []; mem.lock = true;
    $('#memScore').textContent = 'Смотри…';
    let i = 0;
    const next = () => {
      if (i >= mem.seq.length) { mem.lock = false; $('#memScore').textContent = 'Твой ход'; return; }
      const b = grid.querySelector(`[data-i="${mem.seq[i]}"]`);
      b.classList.add('on');
      setTimeout(() => { b.classList.remove('on'); i++; setTimeout(next, 180); }, 480);
    };
    setTimeout(next, 300);
  };
  grid.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || mem.lock) return;
    const i = +b.dataset.i;
    if (mem.seq[mem.input.length] === i) {
      b.classList.add('done');
      setTimeout(() => b.classList.remove('done'), 250);
      mem.input.push(i);
      if (mem.input.length === mem.seq.length) {
        mem.lock = true;
        $('#memScore').textContent = 'Верно! ' + mem.seq.length + ' шагов';
        setTimeout(() => $('#memStart').click(), 700);
      }
    } else {
      mem.lock = true;
      $('#memScore').textContent = 'Ошибка. Уровень: ' + mem.seq.length;
      mem.level = 0;
    }
  });
}

let math = { score: 0 };
function newMath() {
  const a = 2 + Math.floor(Math.random() * 18), b = 2 + Math.floor(Math.random() * 18);
  const type = Math.floor(Math.random() * 3);
  let q, ans;
  if (type === 0) { q = `${a} + ${b}`; ans = a + b; }
  else if (type === 1) { q = `${Math.max(a, b)} − ${Math.min(a, b)}`; ans = Math.abs(a - b); }
  else { q = `${a} × ${b}`; ans = a * b; }
  math.ans = ans;
  $('#mathQ').textContent = q + ' = ?';
  const opts = new Set([ans]);
  while (opts.size < 4) opts.add(ans + (Math.floor(Math.random() * 13) - 6) || ans + 3);
  $('#answers').innerHTML = [...opts].sort(() => Math.random() - .5).map(v =>
    `<button data-v="${v}">${v}</button>`).join('');
}
function initMath() {
  newMath();
  $('#answers').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const ok = +b.dataset.v === math.ans;
    b.classList.add(ok ? 'ok' : 'no');
    if (ok) { math.score++; $('#mathScore').textContent = 'Верно: ' + math.score; setTimeout(newMath, 320); }
    else {
      math.score = 0;
      $('#answers').querySelectorAll('button').forEach(x => { if (+x.dataset.v === math.ans) x.classList.add('ok'); });
      $('#mathScore').textContent = 'Ошибка — сброс';
      setTimeout(newMath, 900);
    }
  });
}

/* ---------------- TRACKER ---------------- */
const HABITS = [
  ['food', 'Съел норму белка'],
  ['water', 'Выпил воду'],
  ['move', 'Тренировка / 8к шагов'],
  ['sleep', 'Лёг до 23:30'],
  ['skin', 'Уход + СПФ'],
  ['read', '20 мин чтения / без соцсетей']
];

function dayKey() { return new Date().toISOString().slice(0, 10); }

function renderTracker() {
  const today = dayKey();
  if (S.lastDay !== today) {
    const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const allDone = Object.values(S.habits).length === HABITS.length && Object.values(S.habits).every(Boolean);
    S.streak = S.lastDay === y && allDone ? S.streak : (S.lastDay === y ? S.streak : 0);
    S.habits = {};
    S.lastDay = today;
    save();
  }
  $('#habits').innerHTML = HABITS.map(([k, n]) =>
    `<button class="habit ${S.habits[k] ? 'on' : ''}" data-h="${k}"><span class="box">${S.habits[k] ? '✓' : ''}</span><span>${n}</span></button>`
  ).join('');
  const done = Object.values(S.habits).filter(Boolean).length;
  const lvl = Math.floor(S.xp / 100) + 1;
  const inLvl = S.xp % 100;
  $('#xpFill').style.width = inLvl + '%';
  $('#xpMeta').innerHTML = `<span>Уровень ${lvl} · ${S.xp} XP</span><span>${done}/${HABITS.length} сегодня</span>`;
  $('#lvlVal').textContent = lvl;
  $('#streakVal').textContent = S.streak;
  $('#todayVal').textContent = done;
}

/* ---------------- SHELL: OFFLINE, INSTALL ---------------- */
let __deferredPrompt = null;
function initShell() {
  const bar = document.createElement('div');
  bar.className = 'netbar';
  bar.id = 'netBar';
  bar.textContent = 'Нет интернета — показываю сохранённое';
  document.body.appendChild(bar);
  const updateNet = () => bar.classList.toggle('on', !navigator.onLine);
  window.addEventListener('online', () => { updateNet(); toast('Снова онлайн'); });
  window.addEventListener('offline', updateNet);
  updateNet();

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    __deferredPrompt = e;
    const b = document.createElement('button');
    b.className = 'installbtn';
    b.id = 'installBtn';
    b.innerHTML = '↓ Установить на телефон';
    document.body.appendChild(b);
    b.onclick = () => {
      b.remove();
      if (__deferredPrompt) { __deferredPrompt.prompt(); __deferredPrompt = null; }
    };
    setTimeout(() => b.classList.add('on'), 1800);
  });
}

/* ---------------- VIEWS & TABS ---------------- */
const TABS = ['food', 'looks', 'body', 'sleep', 'brain', 'track'];

function setTab(t) {
  if (!TABS.includes(t)) t = 'food';
  S.tab = t;
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + t));
  $$('#tnav button, #bnav a').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  save();
}

function setSub(s) {
  if (!['calc', 'week', 'all', 'fridge', 'port', 'diary'].includes(s)) s = 'calc';
  S.sub = s;
  $$('#foodSub button').forEach(b => b.classList.toggle('on', b.dataset.sub === s));
  $$('.subpanel').forEach(p => p.classList.toggle('on', p.id === 's-' + s));
  if (s === 'week') renderMenu();
  if (s === 'all') renderRecipes();
  if (s === 'fridge') renderFridge();
  if (s === 'port') renderPort();
  if (s === 'diary') renderDiary();
  save();
}

function initNav() {
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]');
    if (t) { e.preventDefault(); setTab(t.dataset.tab); return; }
    const sb = e.target.closest('[data-sub]');
    if (sb) { e.preventDefault(); setSub(sb.dataset.sub); return; }
    const sj = e.target.closest('[data-subjump]');
    if (sj) { e.preventDefault(); setTab('food'); setSub(sj.dataset.subjump); return; }
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); }), { rootMargin: '0px 0px -40px' });
  $$('.reveal').forEach(el => io.observe(el));
}

/* ---------------- BOOT ---------------- */
function renderFavCount() {
  const el = $('#favCount');
  if (el) el.textContent = S.favs.length;
}

function boot() {
  load();
  applyMode();
  $('#pal').addEventListener('click', e => {
    const b = e.target.closest('[data-p]');
    if (b) { setPal(b.dataset.p); return; }
    const m = e.target.closest('[data-mode]');
    if (m) setMode(m.dataset.mode);
  });
  renderFavCount();
  $('#favOnly').classList.toggle('on', !!S.favOnly);
  const si = $('#searchInp');
  si.value = S.q || '';
  si.addEventListener('input', () => { S.q = si.value; save(); renderRecipes(true); });
  $('#searchClr').onclick = () => { S.q = ''; si.value = ''; save(); renderRecipes(true); };
  // food inputs
  $('#sex').value = S.sex; $('#age').value = S.age; $('#height').value = S.h;
  $('#weight').value = S.w; $('#act').value = S.act;
  $$('#goalChips .chip').forEach(c => c.classList.toggle('on', c.dataset.goal === S.goal));
  $$('#budgetChips .chip').forEach(c => c.classList.toggle('on', +c.dataset.budget === S.budget));
  $$('#timeChips .chip').forEach(c => c.classList.toggle('on', +c.dataset.time === S.maxTime));
  $$('#mealChips .chip').forEach(c => c.classList.toggle('on', +c.dataset.meals === S.meals));
  ['sex', 'age', 'height', 'weight', 'act'].forEach(id => $('#' + id).addEventListener('input', calcFood));

  $('#likeChips').innerHTML = Object.entries(FOODS).map(([k, n]) =>
    `<button class="chip cool ${S.likes.includes(k) ? 'on' : ''}" data-like="${k}">${n}</button>`).join('');
  $('#dislikeChips').innerHTML = Object.entries(FOODS).map(([k, n]) =>
    `<button class="chip ${S.avoid.includes(k) ? 'on' : ''}" data-avoid="${k}">${n}</button>`).join('');
  $('#tabooChips').innerHTML = Object.entries(TABOOS).map(([k, n]) =>
    `<button class="chip ${S.taboo.includes(k) ? 'on' : ''}" data-taboo="${k}">${n}</button>`).join('');

  const toggleIn = (arr, v) => { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); };

  document.body.addEventListener('click', e => {
    const t = e.target.closest('[data-like],[data-avoid],[data-taboo],[data-goal],[data-budget],[data-time],[data-meals],[data-meal],[data-open],[data-add],[data-rm],[data-h],[data-lvl],[data-days],[data-wtab],[data-look],[data-add-modal],[data-swap],[data-close],[data-fav],[data-day],[data-p],[data-tag],[data-lite],[data-fridge],[data-timer],[data-chk],[data-crumb],[data-q],[data-share],[data-steps],[data-dadd],[data-drm],[data-dlog],[data-season],[data-likeswap],[data-shop]');
    if (!t) return;
    const d = t.dataset;
    if (d.like) { toggleIn(S.likes, d.like); t.classList.toggle('on'); save(); renderRecipes(true); }
    if (d.avoid) { toggleIn(S.avoid, d.avoid); t.classList.toggle('on'); save(); renderRecipes(true); }
    if (d.taboo) { toggleIn(S.taboo, d.taboo); t.classList.toggle('on'); save(); renderRecipes(true); }
    if (d.goal) {
      S.goal = d.goal; save();
      $$('#goalChips .chip').forEach(c => c.classList.toggle('on', c.dataset.goal === S.goal));
      renderFood();
    }
    if (d.budget) { S.budget = +d.budget; save(); $$('#budgetChips .chip').forEach(c => c.classList.toggle('on', +c.dataset.budget === S.budget)); renderRecipes(true); }
    if (d.time) { S.maxTime = +d.time; save(); $$('#timeChips .chip').forEach(c => c.classList.toggle('on', +c.dataset.time === S.maxTime)); renderRecipes(true); }
    if (d.meals) { S.meals = +d.meals; save(); $$('#mealChips .chip').forEach(c => c.classList.toggle('on', +c.dataset.meals === S.meals)); renderFood(); }
    if (d.meal) { S.mealFilter = d.meal; save(); $$('#mealFilter .chip').forEach(c => c.classList.toggle('on', c.dataset.meal === S.mealFilter)); renderRecipes(true); }
    if (d.open) openRecipe(d.open);
    if (d.add) {
      if (!S.week) buildMenu(7);
      const dayItems = S.week[S.day];
      if (dayItems.some(i => i.id === d.add)) { toast('Уже в этом дне'); return; }
      const r = RECIPES.find(x => x.id === d.add);
      dayItems.push({ id: r.id, slot: r.meal[0] });
      renderMenu(); save(); renderRecipes();
      toast('Добавил в день ' + (S.day + 1));
    }
    if (d.addModal) {
      if (!S.week) buildMenu(7);
      if (!S.week[S.day].some(i => i.id === d.addModal)) S.week[S.day].push({ id: d.addModal, slot: RECIPES.find(x => x.id === d.addModal).meal[0] });
      renderMenu(); save(); toast('Добавил в день ' + (S.day + 1)); closeRecipe();
    }
    if (d.close !== undefined) closeRecipe();
    if (d.rm) { S.week[S.day].splice(+d.rm, 1); renderMenu(); save(); renderRecipes(); renderShopping(); }
    if (d.day !== undefined) { S.day = +d.day; save(); renderMenu(); }
    if (d.fav) {
      const i = S.favs.indexOf(d.fav);
      i >= 0 ? S.favs.splice(i, 1) : S.favs.push(d.fav);
      save(); renderRecipes(); renderFavCount();
      toast(i >= 0 ? 'Убрал из избранного' : 'В избранном');
    }
    if (d.h) {
      S.habits[d.h] = !S.habits[d.h];
      if (S.habits[d.h]) S.xp += 10; else S.xp = Math.max(0, S.xp - 10);
      const done = Object.values(S.habits).filter(Boolean).length;
      if (done === HABITS.length) { S.streak += 1; S.xp += 40; toast('День закрыт! Стрик: ' + S.streak); }
      save(); renderTracker();
    }
    if (d.lvl) { S.level = d.lvl; S.wtab = 0; save(); renderTraining(); }
    if (d.days) { S.days = +d.days; S.wtab = 0; save(); renderTraining(); }
    if (d.wtab) { S.wtab = +d.wtab; save(); renderTraining(); }
    if (d.look) {
      const k = d.look;
      if (k === 'sleep') { S.look.sleep = S.look.sleep >= 9 ? 5 : S.look.sleep + 1; }
      else if (k === 'water') { S.look.water = +(S.look.water >= 3.5 ? 1 : S.look.water + 0.5).toFixed(1); }
      else S.look[k] = !S.look[k];
      save(); renderLooks();
    }
    if (d.tag) {
      S.tag = d.tag; save();
      $$('#tagFilter .chip').forEach(c => c.classList.toggle('on', c.dataset.tag === S.tag));
      renderRecipes(true);
    }
    if (d.lite !== undefined) {
      S.lite = d.lite === '1'; save();
      if (S.openId) openRecipe(S.openId);
      renderRecipes();
    }
    if (d.fridge) {
      const k = d.fridge;
      const i = S.fridge.indexOf(k);
      i >= 0 ? S.fridge.splice(i, 1) : S.fridge.push(k);
      t.classList.toggle('on');
      save();
      if (S.fridgeGo) renderFridge(); else if ($('#fridgeCount')) $('#fridgeCount').textContent = S.fridge.length ? 'жми «Собрать блюда»' : '0 блюд доступно';
    }
    if (d.timer) {
      const sec = +d.timer;
      const out = $('#timerOut');
      if (!out) return;
      clearInterval(window.__tmr);
      let left = sec;
      out.classList.remove('done');
      const tick = () => {
        const mm = Math.floor(left / 60), ss = left % 60;
        out.textContent = `осталось ${mm}:${String(ss).padStart(2, '0')}`;
        if (left-- <= 0) { clearInterval(window.__tmr); out.textContent = 'Время! Проверь готовность'; out.classList.add('done'); toast('Таймер закончен'); }
      };
      tick();
      window.__tmr = setInterval(tick, 1000);
    }
    if (d.chk !== undefined) {
      // checkbox state is native; just persist nothing, visual only
    }
    if (d.share) shareRecipe(d.share);
    if (d.steps) { closeRecipe(); openSteps(d.steps); }
    if (d.dadd) {
      const r = RECIPES.find(x => x.id === d.dadd);
      if (r) {
        const m = macrosOf(r);
        const f = clamp(Math.round((targets().kcal / Math.max(3, S.meals) / m.kcal) * 10) / 10, 0.5, 2);
        diaryAdd({ kind: 'recipe', id: r.id, name: r.name, img: r.img[0], gram: Math.round((r.portion || 300) / (r.serv || 2) * f),
          kcal: Math.round(m.kcal * f), p: m.p * f, f: m.f * f, c: m.c * f });
        toast('Записал: ' + r.name);
        renderDPick();
      }
    }
    if (d.dlog) {
      const r = RECIPES.find(x => x.id === d.dlog);
      if (r) {
        const m = macrosOf(r);
        diaryAdd({ kind: 'recipe', id: r.id, name: r.name, img: r.img[0], gram: Math.round((r.portion || 300) / (r.serv || 2)),
          kcal: m.kcal, p: m.p, f: m.f, c: m.c });
        toast('Записал в дневник');
      }
    }
    if (d.drm !== undefined) {
      const list = diaryDay();
      const removed = list.splice(+d.drm, 1)[0];
      if (removed && removed.kind === 'recipe') { const r = RECIPES.find(x => x.id === removed.id); if (r) learnTaste(r, -1); }
      save(); renderDiary();
    }
    if (d.shop) {
      if (!S.shopping) S.shopping = {};
      S.shopping[d.shop] = !S.shopping[d.shop];
      const row = t.closest('.ing') || t;
      row.classList.toggle('on', !!S.shopping[d.shop]);
      save();
      const rows = $$('#shoppingList .ing.shop');
      const done = rows.filter(x => x.classList.contains('on')).length;
      const meta = $('.shop-meta');
      if (meta) meta.textContent = meta.textContent.replace(/куплено \d+\/\d+/, `куплено ${done}/${rows.length}`);
    }
    if (d.crumb) {
      const k = d.crumb;
      if (k === 'clear') { S.mealFilter = 'all'; S.tag = 'all'; S.season = 'all'; S.favOnly = false; S.fitOnly = false; S.q = ''; const si = $('#searchInp'); if (si) si.value = ''; $('#favOnly') && $('#favOnly').classList.remove('on'); $('#fitOnly') && $('#fitOnly').classList.remove('on'); }
      if (k === 'meal') S.mealFilter = 'all';
      if (k === 'tag') S.tag = 'all';
      if (k === 'season') S.season = 'all';
      if (k === 'fav') S.favOnly = false;
      if (k === 'fit') S.fitOnly = false;
      if (k === 'q') { S.q = ''; const si = $('#searchInp'); if (si) si.value = ''; }
      $$('#mealFilter .chip').forEach(c => c.classList.toggle('on', c.dataset.meal === S.mealFilter));
      $$('#tagFilter .chip').forEach(c => c.classList.toggle('on', c.dataset.tag === S.tag));
      $$('#seasonChips .chip').forEach(c => c.classList.toggle('on', c.dataset.season === S.season));
      save(); renderRecipes(true);
    }
    if (d.q !== undefined) {
      S.q = d.q; const si = $('#searchInp');
      if (si) si.value = d.q;
      save(); renderRecipes(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => renderRecipes(true), 50);
    }
    if (d.season) {
      S.season = d.season; save();
      $$('#seasonChips .chip').forEach(c => c.classList.toggle('on', c.dataset.season === S.season));
      renderRecipes(true); toast('Сезон: ' + SEASONS[d.season].name);
    }
    if (d.swap) {
      const el = e.target.closest('[data-swap]');
      $('#modalHeroImg').src = (el && el.dataset.full) || A(d.swap);
      $$('#modalContent .gallery img').forEach(i => i.classList.toggle('on', i.dataset.swap === d.swap));
    }
  });

  $('#favOnly').onclick = () => {
    S.favOnly = !S.favOnly;
    $('#favOnly').classList.toggle('on', S.favOnly);
    save(); renderRecipes(true);
  };
  $('#fitOnly').onclick = () => {
    S.fitOnly = !S.fitOnly;
    $('#fitOnly').classList.toggle('on', S.fitOnly);
    $('#fitOnly').classList.toggle('cool', S.fitOnly);
    save(); renderRecipes(true);
  };
  document.body.addEventListener('click', e => {
    if (e.target.closest('#moreBtn')) { S.shown += 24; renderRecipes(); }
  });
  renderTagFilter();
  const ls = $('#liteSwitch');
  if (ls) {
    ls.classList.toggle('on', !!S.lite);
    ls.onclick = () => {
      S.lite = !S.lite; ls.classList.toggle('on', S.lite); save();
      renderRecipes(true); toast(S.lite ? 'Показываю лёгкие варианты' : 'Обычные варианты');
    };
  }
  const sc = $('#seasonChips');
  if (sc) $$('#seasonChips .chip').forEach(c => c.classList.toggle('on', c.dataset.season === (S.season || 'all')));
  if ($('#stepMode')) {
    $('#smClose').onclick = closeSteps;
    $('#smPrev').onclick = () => { if (SM.i > 0) { SM.i--; renderStep(); } };
    $('#smNext').onclick = () => {
      if (SM.i < SM.total - 1) { SM.i++; renderStep(); }
      else { toast('Готово! Приятного аппетита'); closeSteps(); }
    };
    $('#smTimer').onclick = () => {
      let left = (+$('#smTimer').dataset.mins || 3) * 60;
      clearInterval(window.__smt);
      const out = $('#smTimerOut');
      const tick = () => {
        out.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        if (left-- <= 0) { clearInterval(window.__smt); out.textContent = 'Время!'; toast('Таймер шага закончен'); }
      };
      tick(); window.__smt = setInterval(tick, 1000);
    };
  }
  if ($('#dAddPlan')) {
    $('#dAddPlan').onclick = () => {
      if (!S.week) { toast('Сначала собери меню на неделю'); return; }
      const day = S.week[S.day] || [];
      const f = dayKcal(day);
      day.forEach(it => {
        const r = RECIPES.find(x => x.id === it.id);
        if (!r) return;
        const m = macrosOf(r);
        diaryDay().push({ kind: 'recipe', id: r.id, name: r.name, img: r.img[0],
          gram: Math.round((r.portion || 300) / (r.serv || 2) * f),
          kcal: Math.round(m.kcal * f), p: m.p * f, f: m.f * f, c: m.c * f });
      });
      save(); renderDiary(); toast('Меню дня записано');
    };
    $('#dPick').onclick = () => { $('#dPickBox').innerHTML ? ($('#dPickBox').innerHTML = '') : renderDPick(); };
    $('#dScan').onclick = () => $('#dPhoto').click();
    $('#dPhoto').onchange = e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const img = new Image();
      img.onload = () => {
        const r = photoEstimate(img);
        $('#dPhotoBox').innerHTML = `<div class="scanbox">
          <img src="${img.src}" alt="Фото еды">
          <div><b>Оценка по фото: ~${r.kcal} ккал</b>
          <span>Порция ~${r.gram} г · Б ~${r.p} · Ж ~${r.f} · У ~${r.c}</span>
          <em>Это оценка по цвету и размеру тарелки, а не лабораторный анализ. Уточни граммовку ниже.</em>
          <div class="scan-in"><input id="scanG" class="input" type="number" value="${r.gram}" inputmode="numeric"><button class="btn" id="scanAdd">Записать</button></div></div>
        </div>`;
        $('#scanAdd').onclick = () => {
          const g = clamp(+$('#scanG').value || r.gram, 20, 2000);
          const k = g / r.gram;
          diaryAdd({ kind: 'photo', name: 'Блюдо по фото', gram: g, kcal: Math.round(r.kcal * k), p: r.p * k, f: r.f * k, c: r.c * k });
          $('#dPhotoBox').innerHTML = '';
          toast('Записано по фото');
        };
      };
      img.src = URL.createObjectURL(file);
    };
    document.body.addEventListener('click', e => {
      if (e.target.id === 'dCustomAdd') {
        const n = ($('#dCustomName') || {}).value || 'Своя еда';
        const k = clamp(+($('#dCustomKcal') || {}).value || 0, 0, 3000);
        if (!k) { toast('Укажи калории'); return; }
        diaryAdd({ kind: 'custom', name: n, kcal: k, p: Math.round(k * 0.22 / 4), f: Math.round(k * 0.3 / 9), c: Math.round(k * 0.48 / 4) });
        $('#dPickBox').innerHTML = '';
      }
    });
    renderDiary();
  }
  if ($('#wAdd')) {
    $('#wAdd').onclick = () => addWeight($('#wInp').value);
    $('#wInp').addEventListener('keydown', e => { if (e.key === 'Enter') addWeight($('#wInp').value); });
    const lastW = (S.weights || [])[S.weights.length - 1];
    if (lastW) $('#wInp').value = lastW.w;
    renderWeight();
  }
  const pp = $('#pProd');
  if (pp) {
    pp.onchange = renderPort;
    $('#pWeight').addEventListener('input', renderPort);
    $('#pQuick').addEventListener('click', e => {
      const b = e.target.closest('[data-quick]');
      if (!b) return;
      $('#pWeight').value = b.dataset.quick;
      renderPort();
    });
    renderPort();
  }
  $('#fridgeGo').onclick = () => {
    if (!S.fridge.length) { toast('Отметь продукты'); return; }
    S.fridgeGo = true; save(); renderFridge(); toast('Собрал блюда из твоего набора');
  };
  $('#fridgeClear').onclick = () => {
    S.fridge = []; S.fridgeGo = false; save(); renderFridge();
  };
  $('#sortSel').onchange = e => { S.sort = e.target.value; save(); renderRecipes(true); };
  $('#menuBuild').onclick = () => { buildMenu(7); toast('Меню на 7 дней готово'); };
  $('#menuShuffle').onclick = () => { buildMenu(7); toast('Перемешал'); };
  $('#modalClose').onclick = closeRecipe;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeRecipe(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeRecipe(); });

  // looks
  $$('#lookChips .chip').forEach(c => c.classList.toggle('on', !!S.look[c.dataset.look]));
  initPhoto();
  renderLooks();
  $('#wakeTime').value = localStorage.getItem('apex_wake') || '07:00';
  $('#wakeTime').addEventListener('input', () => { localStorage.setItem('apex_wake', $('#wakeTime').value); renderSleep(); });
  renderSleep();
  $('#sleepRules').innerHTML = SLEEP_RULES.map(([h, t], i) =>
    `<div style="display:flex;gap:11px;margin-bottom:13px"><span style="width:26px;height:26px;border-radius:8px;background:rgba(255,122,47,.14);color:var(--acc2);display:grid;place-items:center;font-size:11.5px;font-weight:800;flex:none">${i + 1}</span><div><b style="font-size:14px;display:block;margin-bottom:2px">${h}</b><span style="font-size:12.5px;color:var(--muted);line-height:1.45;display:block">${t}</span></div></div>`).join('');
  initReact(); renderReact();
  initMem(); initMath();
  renderTraining();
  renderTracker();
  $('#sortSel').value = S.sort;
  S.shown = 12;
  if (S.fridgeGo) renderFridge();
  renderFood();
  if (!S.week) buildMenu(7);
  openFromUrl();
  initShell();
  initNav();
  setTab(S.tab || 'food');
  setSub(S.sub || 'calc');
}

document.addEventListener('DOMContentLoaded', boot);
