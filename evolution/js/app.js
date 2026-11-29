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
  habits: {}, lastDay: null, xp: 0, streak: 0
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
function setPal(p) {
  if (!PALS[p]) p = 'midnight';
  S.pal = p;
  document.documentElement.dataset.pal = p;
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) meta.setAttribute('content', PALS[p]);
  $$('#pal button').forEach(b => b.classList.toggle('on', b.dataset.p === p));
  save();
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
const TAG_NAMES = { all:'Все', home:'Домашнее', fast:'Быстро', budget:'Дёшево', comfort:'Уютное', oven:'Из духовки' };

function recipeScore(r) {
  let s = 0;
  const likeHits = r.k.filter(k => S.likes.includes(k)).length;
  s += likeHits * 10;
  s -= r.k.filter(k => S.avoid.includes(k)).length * 14;
  if (r.time <= S.maxTime) s += 6; else s -= 10;
  if (r.price <= S.budget) s += 5; else s -= (r.price - S.budget) * 12;
  if (r.goal.includes(S.goal)) s += 8; else s -= 6;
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
  const q = (S.q || '').trim().toLowerCase();
  if (q) {
    const byWord = n => n.toLowerCase().includes(q);
    list = list.filter(r =>
      byWord(r.name) || byWord(r.short) ||
      r.ing.some(([i]) => byWord(i)) ||
      r.k.some(k => byWord(FOODS[k] || ''))
    );
  }
  const cmp = {
    fit: (a, b) => recipeScore(b) - recipeScore(a),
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
  const alt = r.light ? `<i>${S.lite ? '/' + r.kcal : '/' + r.light.kcal}</i>` : '';
  return `<article class="rec">
    <div class="rec-img">
      <img src="${A(r.img[0])}" alt="${r.name}" loading="lazy" decoding="async">
      <div class="rec-tags">
        <span class="rtag goal">${r.goal.includes(S.goal) ? 'под цель' : MEALS[r.meal[0]]}</span>
        ${r.time <= 15 ? '<span class="rtag">⚡ быстро</span>' : ''}
        ${liked.length ? '<span class="rtag">❤ вкус</span>' : ''}
      </div>
      <span class="rec-kcal" title="${r.light ? `Обычный ${r.kcal} ккал · полегче ${r.light.kcal} ккал` : ''}">${m.kcal}${alt} ккал${pf !== 1 ? ` ·×${pf}` : ''}</span>
      <button class="fav ${fav ? 'on' : ''}" data-fav="${r.id}" aria-label="В избранное">${fav ? '♥' : '♡'}</button>
    </div>
    <div class="rec-body">
      <h4>${r.name}</h4>
      <div class="rec-meta"><span>⏱ ${r.time} мин</span><span>${'₽'.repeat(r.price)}</span><span>${MEALS[r.meal[0]]}</span></div>
      <div class="rec-macros"><span class="p">Б ${Math.round(m.p * pf)}</span><span>Ж ${Math.round(m.f * pf)}</span><span>У ${Math.round(m.c * pf)}</span></div>
      <div class="rec-actions">
        <button class="btn-sm primary" data-open="${r.id}">Смотреть фото</button>
        <button class="btn-sm ${added ? 'added' : ''}" data-add="${r.id}">${added ? '✓ В плане' : '+ В меню'}</button>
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

function renderRecipes(reset) {
  const list = filteredRecipes();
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
function openRecipe(id) {
  const r = RECIPES.find(x => x.id === id);
  if (!r) return;
  S.openId = id;
  const t = targets();
  const m = macrosOf(r);
  const portion = clamp(Math.round((t.kcal / Math.max(3, S.meals) / m.kcal) * 10) / 10, 0.5, 2);
  $('#modalHeroImg').src = A(r.img[0]);
  $('#modalHeroImg').alt = r.name;
  const gallery = r.img.map((im, i) =>
    `<img src="${A(im)}" data-swap="${im}" class="${i === 0 ? 'on' : ''}" alt="${r.name} фото ${i + 1}" loading="lazy">`
  ).join('');
  $('#modalContent').innerHTML = `
    <h3 style="font-size:clamp(22px,5.5vw,30px);margin-bottom:6px">${r.name}</h3>
    <p style="color:var(--muted);font-size:14px;margin-bottom:2px">${r.short}</p>
    ${r.light ? `<div class="vswitch" role="group" aria-label="Вариант блюда">
      <button class="${S.lite ? '' : 'on'}" data-lite="0">Обычный · ${r.kcal} ккал</button>
      <button class="${S.lite ? 'on' : ''}" data-lite="1">Полегче · ${r.light.kcal} ккал</button>
    </div>` : ''}
    <div class="m-stats">
      <div class="m-stat"><b>${m.kcal}</b><span>ккал</span></div>
      <div class="m-stat"><b style="color:var(--ok)">${m.p}</b><span>белок</span></div>
      <div class="m-stat"><b>${m.f}/${m.c}</b><span>ж/у</span></div>
      <div class="m-stat"><b>${portion}</b><span>порций*</span></div>
    </div>
    ${r.img.length > 1 ? `<div class="gallery">${gallery}</div>` : ''}
    ${S.lite && r.light ? '<div class="m-tip" style="margin-top:10px"><b>Лёгкий вариант:</b> без масла и сметаны, порция меньше, гарнир — овощи вместо картофеля. Вкус тот же, минус калории.</div>' : ''}
    <div class="m-tip" style="margin-top:0">*Чтобы вписаться в <b>${t.kcal} ккал</b> и ${t.mealP} г белка за приём — умножь всё в рецепте на ${portion}. Это нормально: рецепт — шаблон, а не догма.</div>
    <div class="m-sec"><h5>Ингредиенты</h5>${r.ing.map(([a, b]) => `<div class="ing"><span>${a}</span><span>${b}</span></div>`).join('')}</div>
    <div class="m-sec"><h5>Как готовить</h5><ol class="steps">${r.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>
    <div class="m-tip"><b>Главное:</b> ${r.tip}</div>
    <div style="display:flex;gap:8px;margin-top:16px">
      <button class="btn" data-add-modal="${r.id}">+ Добавить в меню</button>
      <button class="btn ghost" style="width:auto;padding:0 16px" data-close>Закрыть</button>
    </div>`;
  $('#modal').classList.add('open');
  document.body.style.overflow = 'hidden';
  $('#modalIn').scrollTop = 0;
}

function closeRecipe() {
  $('#modal').classList.remove('open');
  document.body.style.overflow = '';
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
      <img src="${A(x.r.img[0])}" alt="" loading="lazy">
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
      <img src="${A(r.img[0])}" alt="" loading="lazy">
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
  $('#weekSum').textContent = `~${Math.round(wk / S.week.length)} ккал/день · ${S.week.length} дн.`;
  renderShopping();
}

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
  const rows = [...seen.entries()].map(([n, a]) =>
    `<div class="ing"><span>${n}</span><span>${a.length > 1 ? a.length + '×' : a[0]}</span></div>`
  ).join('');
  $('#shoppingList').innerHTML = `<p style="font-size:11.5px;color:var(--dim);margin-bottom:6px">На всю неделю, ${S.week.length} дней · ${seen.size} позиций</p>` + rows + `<button class="btn ghost" style="margin-top:12px" id="copyList">Скопировать список</button>`;
  $('#copyList').onclick = () => {
    const txt = [...seen.entries()].map(([n, a]) => `${n} — ${a.join(' / ')}`).join('\n');
    navigator.clipboard?.writeText(txt).then(() => toast('Список скопирован'), () => toast('Не вышло скопировать'));
  };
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
  if (!['calc', 'week', 'all', 'fridge'].includes(s)) s = 'calc';
  S.sub = s;
  $$('#foodSub button').forEach(b => b.classList.toggle('on', b.dataset.sub === s));
  $$('.subpanel').forEach(p => p.classList.toggle('on', p.id === 's-' + s));
  if (s === 'week') renderMenu();
  if (s === 'all') renderRecipes();
  if (s === 'fridge') renderFridge();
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
  setPal(S.pal || 'ember');
  $('#pal').addEventListener('click', e => {
    const b = e.target.closest('[data-p]');
    if (b) setPal(b.dataset.p);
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
    const t = e.target.closest('[data-like],[data-avoid],[data-taboo],[data-goal],[data-budget],[data-time],[data-meals],[data-meal],[data-open],[data-add],[data-rm],[data-h],[data-lvl],[data-days],[data-wtab],[data-look],[data-add-modal],[data-swap],[data-close],[data-fav],[data-day],[data-p],[data-tag],[data-lite],[data-fridge]');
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
    if (d.swap) {
      $('#modalHeroImg').src = A(d.swap);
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
  initNav();
  setTab(S.tab || 'food');
  setSub(S.sub || 'calc');
}

document.addEventListener('DOMContentLoaded', boot);
