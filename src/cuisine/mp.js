/* Planificateur de repas : logique pure, reprise de l'artefact (sans petits-déjeuners ni collations) */
/* eslint-disable */
var MP = {};
var GEN = { cs: 15, cc: 5, pincee: 0.5, poignee: 25, brin: 2, tranche: 25, cm: 5, noisette: 5 };
MP.DOW = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
MP.DOWL = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
MP.MON = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
MP.AISLES = [
  ['legumes', 'Fruits et légumes', '#7acc2e'], ['boulangerie', 'Boulangerie', '#c9a06b'],
  ['boucherie', 'Boucherie et volaille', '#ff6b4a'], ['poisson', 'Poissonnerie', '#22aeef'],
  ['cremerie', 'Crèmerie et œufs', '#ffd60a'], ['fromage', 'Fromages', '#ffe58a'],
  ['frais', 'Rayon frais', '#14b8e0'], ['feculents', 'Pâtes, riz et légumineuses', '#e09b2d'],
  ['conserves', 'Conserves et sauces', '#e3175e'], ['monde', 'Produits du monde', '#8c45f0'],
  ['epicerie', 'Épicerie', '#a6a6b4'], ['petitdej', 'Petit-déjeuner et boissons', '#ff7a1a'], ['surgeles', 'Surgelés', '#86e1f5'], ['maison', 'Hygiène et entretien', '#5e5e6e'], ['placard', 'Placard', '#a6a6b4']];
MP.DEFAULT_PREFS = { v: 1, meals: { wdLunch: true, wdDinner: true, weLunch: true, weDinner: true }, portions: 2, org: 'mix', shopDay: 5, maxTime: 45,
  equip: { airfryer: true, mixeur: true, four: false, cookeo: false }, budget: [70, 90], cuisines: { fr: true, it: true, as: true, mo: true },
  split: [40, 30, 30], spice: 3, excl: ['chou-fleur', 'betterave', 'endive', 'fruits-de-mer', 'abats', 'fromage-fort'], exclText: [], parmFeta: true, goal: 'seche', store: '', aisles: [], priceStore: 'min', nut: { kcal: 0, p: 0, my: 1 }, body: {} };

function conv(it, u) {
  if (!it) return null;
  var b = it.u;
  if (!u || u === b) return 1;
  if (it.cv && it.cv[u] != null) return it.cv[u];
  if (u === 'quartier' && b === 'pc') return 0.25;
  if (b === 'g') {
    if (u === 'kg') return 1000;
    if (u === 'pc') return it.w || null;
    if (u === 'ml') return it.d || 1;
    if (u === 'cl') return 10 * (it.d || 1);
    if (u === 'cs' || u === 'cc') return GEN[u] * (it.d || 1);
    return GEN[u] != null ? GEN[u] : null;
  }
  if (b === 'ml') {
    if (u === 'l') return 1000;
    if (u === 'cl') return 10;
    if (u === 'g') return 1 / (it.d || 1);
    if (u === 'cs' || u === 'cc') return GEN[u];
    if (u === 'pincee') return 0.5;
    return null;
  }
  if (b === 'pc' && u === 'g' && it.w) return 1 / it.w;
  return null;
}
function toBase(it, q, u) { var f = conv(it, u); return f == null ? 0 : q * f; }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function d12(y, m, d) { return new Date(y, m, d, 12, 0, 0, 0); }
function parseISO(s) { var a = String(s).split('-'); return d12(+a[0], +a[1] - 1, +a[2]); }
function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function addDays(d, n) { return d12(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function weekStartOf(date, shopDay) { var d = d12(date.getFullYear(), date.getMonth(), date.getDate()); return addDays(d, -((d.getDay() - shopDay + 7) % 7)); }
function hashStr(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function mergePrefs(p) {
  var d = clone(MP.DEFAULT_PREFS);
  if (!p || typeof p !== 'object') return d;
  Object.keys(p).forEach(function (k) {
    var v = p[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) { Object.keys(v).forEach(function (x) { d[k][x] = v[x]; }); }
    else if (v !== undefined && v !== null) d[k] = v;
  });
  return d;
}
function eligible(r, prefs, lists, cat) {
  if (!r || !r.ing || !r.ing.length || !r.title) return 'incomplète';
  if (lists && lists.never && lists.never[r.id]) return 'exclue';
  if ((r.time || 999) > (prefs.maxTime || 45)) return 'trop longue';
  var t = r.tags || {}, eq = t.equip || [], i;
  for (i = 0; i < eq.length; i++) if (!(prefs.equip || {})[eq[i]]) return 'équipement';
  var cs = prefs.cuisines || {}, any = false; Object.keys(cs).forEach(function (c) { if (cs[c]) any = true; });
  if (any && t.cuisine && cs[t.cuisine] === false) return 'cuisine';
  var sp = t.spice || 0;
  if ((prefs.spice === 0 && sp >= 2) || (prefs.spice === 1 && sp >= 3)) return 'piquant';
  var ex = {}; (prefs.excl || []).forEach(function (x) { ex[x] = 1; }); if (prefs.parmFeta === false) ex['parm-feta'] = 1;
  var words = (prefs.exclText || []).map(norm).filter(Boolean);
  for (i = 0; i < r.ing.length; i++) {
    var l = r.ing[i], it = cat[l.k], tags = (it && it.x) || [];
    for (var m = 0; m < tags.length; m++) if (ex[tags[m]]) return 'ingrédient exclu';
    if (words.length) { var nm = norm((l.n || '') + ' ' + (it ? it.n : '') + ' ' + l.k); for (var w = 0; w < words.length; w++) if (nm.indexOf(words[w]) >= 0) return 'ingrédient exclu'; }
  }
  return '';
}
function family(r) { var t = (r && r.tags) || {}; if (t.cat === 'poisson') return 'poisson'; if (t.cat === 'vege') return 'vege'; return t.prot === 'volaille' ? 'volaille' : 'viande'; }
function mealsOf(startId, prefs) {
  var start = parseISO(startId), m = prefs.meals || {}, out = [];
  for (var d = 0; d <= 7; d++) {
    var date = addDays(start, d), dow = date.getDay(), we = dow === 0 || dow === 6;
    var slots = d === 0 ? ['soir'] : d === 7 ? ['midi'] : ['midi', 'soir'];
    for (var k = 0; k < slots.length; k++) {
      var s = slots[k], cov = s === 'midi' ? (we ? m.weLunch : m.wdLunch) : (we ? m.weDinner : m.wdDinner);
      out.push({ i: out.length, d: d, date: iso(date), dow: dow, s: s, cov: !!cov });
    }
  }
  return out;
}
function buildEvents(meals, prefs) {
  var P = prefs.portions || 2, org = prefs.org || 'mix';
  var cov = meals.filter(function (x) { return x.cov; }), by = {}, used = {}, ev = [];
  meals.forEach(function (x) { by[x.d + x.s] = x; });
  function add(kind, list, cookD) { ev.push({ kind: kind, meals: list.map(function (y) { return y.i; }), cookD: cookD, portions: P * list.length, rid: null }); list.forEach(function (y) { used[y.i] = 1; }); }
  function free(x) { return x && x.cov && !used[x.i]; }
  if (org === 'mix') {
    cov.forEach(function (x) {
      if (x.s === 'soir' && x.dow === 0) {
        var t = [by[(x.d + 1) + 'midi'], by[(x.d + 2) + 'midi']].filter(function (y) { return free(y) && y.dow >= 1 && y.dow <= 5; });
        if (t.length) add('batch', t, x.d);
      }
    });
    cov.forEach(function (x) { if (used[x.i]) return; if (x.s === 'soir' && x.dow >= 2 && x.dow <= 4) { var nx = by[(x.d + 1) + 'midi']; if (free(nx)) add('double', [x, nx], x.d); } });
  } else if (org === 'restes') {
    cov.forEach(function (x) { if (used[x.i]) return; if (x.s === 'soir') { var nx = by[(x.d + 1) + 'midi']; if (free(nx)) add('double', [x, nx], x.d); } });
  } else if (org === 'batch') {
    [[1, 3, 0], [4, 7, 3]].forEach(function (sx) {
      var win = cov.filter(function (x) { return x.d >= sx[0] && x.d <= sx[1] && !used[x.i]; });
      while (win.length) { var a = win.shift(); if (win.length >= 2) add('batch', [a, win.splice(1, 1)[0]], sx[2]); else if (win.length === 1) add('batch', [a, win.shift()], sx[2]); else add('batch', [a], sx[2]); }
    });
  }
  cov.forEach(function (x) { if (!used[x.i]) add('frais', [x], x.d); });
  ev.sort(function (p, q) { return Math.min.apply(null, p.meals) - Math.min.apply(null, q.meals); });
  ev.forEach(function (e, k) { e.id = 'e' + k; });
  return ev;
}
function infoOf(r, cat, month) {
  var veg = 0, vin = 0, fresh = [], cost = 0, sv = r.serves || 1;
  (r.ing || []).forEach(function (l) {
    var it = cat[l.k]; if (!it) return;
    var b = toBase(it, l.q || 0, l.u) / sv, g = it.u === 'pc' ? b * (it.w || 0) : b;
    if (it.v) { veg += g; if (!it.s || it.s.indexOf(month) >= 0) vin += g; }
    if (it.f && fresh.indexOf(l.k) < 0) fresh.push(l.k);
    if (!it.p && !l.o) cost += it.u === 'pc' ? b * (it.e || 0) : b / 1000 * (it.e || 0);
  });
  var t = r.tags || {}, n = nutriOf(r, cat);
  return { season: veg ? vin / veg : 1, fresh: fresh, cpp: cost, prot: t.prot || '', cat: t.cat || 'viande', cu: t.cuisine || 'fr', keep: t.keep == null ? 1 : t.keep, kcal: n.kcal || 0, p: n.p || 0, ts: r.ts || 0, spice: t.spice || 0, veg: veg };
}
function historyFor(weeks, weekId, byId) {
  var block = {}, ever = {}, prior = [], lim = addDays(parseISO(weekId), -15), limA = addDays(parseISO(weekId), 15);
  (weeks || []).forEach(function (w) {
    if (!w || !w.events || w.id === weekId) return;
    w.events.forEach(function (e) { if (e.rid) ever[e.rid] = 1; });
    var d = parseISO(w.id);
    if (w.id < weekId) { prior.push(w); if (d >= lim) w.events.forEach(function (e) { if (e.rid) block[e.rid] = 1; }); }
    else if (d <= limA) w.events.forEach(function (e) { if (e.rid) block[e.rid] = 1; });
  });
  prior.sort(function (a, b) { return a.id < b.id ? 1 : -1; });
  var tail = null, p = prior[0];
  if (p && p.meals && addDays(parseISO(p.id), 7) >= parseISO(weekId)) {
    var me = {}; p.events.forEach(function (e) { e.meals.forEach(function (i) { me[i] = e; }); });
    for (var i = p.meals.length - 1; i >= 0; i--) if (p.meals[i].cov && me[i]) { var r = byId[me[i].rid]; tail = r && r.tags ? r.tags.prot : null; break; }
  }
  return { block: block, ever: ever, tail: tail };
}
function baseScore(r, f, P, lists, H, perPortion) {
  var s = 0;
  if (lists.fav && lists.fav[r.id]) s += 2.6;
  if (!H.ever[r.id]) s += 1.2;
  s += 1.6 * (f.season - 0.5) + 0.6 * f.ts;
  if (P.goal === 'seche') { if (f.p >= 30) s += 0.6; if (f.kcal > 750) s -= 0.8; }
  else if (P.goal === 'muscle') { if (f.p >= 35) s += 0.7; if (f.kcal && f.kcal < 450) s -= 0.4; }
  else if (P.goal === 'reequilibrage') { if (f.kcal > 700) s -= 0.6; if (f.veg >= 150) s += 0.4; }
  else if (f.kcal > 850) s -= 0.4;
  if (P.spice >= 2 && f.spice >= 1) s += 0.2;
  var over = f.cpp - perPortion; if (over > 0) s -= 2 * over;
  return s;
}
function adjOK(k, evs, pick, inf, f, covIdx, mealEv, H) {
  var e = evs[k];
  for (var a = 0; a < e.meals.length; a++) {
    var p = covIdx.indexOf(e.meals[a]), nb = [covIdx[p - 1], covIdx[p + 1]];
    for (var b = 0; b < 2; b++) {
      var n = nb[b];
      if (n === undefined) { if (b === 0 && p === 0 && H.tail && H.tail === f.prot) return false; continue; }
      var kk = mealEv[n]; if (kk === k) continue;
      var rid = pick[kk]; if (!rid || !inf[rid]) continue;
      if (inf[rid].prot === f.prot) return false;
    }
  }
  return true;
}
function greedy(evs, pool, inf, base, H, target, covIdx, mealEv, R) {
  var pick = new Array(evs.length), used = {}, count = { viande: 0, poisson: 0, vege: 0 }, freshSeen = {}, cuSeen = {}, score = 0, relax = 0;
  for (var k = 0; k < evs.length; k++) {
    var e = evs[k], need = e.kind === 'batch' ? 2 : e.kind === 'double' ? 1 : 0;
    var prevCu = k > 0 && pick[k - 1] ? inf[pick[k - 1]].cu : null, chosen = null, best = -1e9, lv = 0;
    for (var lvl = 0; lvl < 4 && !chosen; lvl++) {
      for (var j = 0; j < pool.length; j++) {
        var r = pool[j], f = inf[r.id];
        if (used[r.id]) continue;
        if (lvl < 2 && H.block[r.id]) continue;
        if (lvl < 3 && f.keep < need) continue;
        if ((lvl === 0 || lvl === 2) && !adjOK(k, evs, pick, inf, f, covIdx, mealEv, H)) continue;
        var s = base[r.id] + 1.1 * (target[f.cat] - count[f.cat] - e.meals.length * 0.5);
        if (prevCu && prevCu === f.cu) s -= 1.2;
        if (!cuSeen[f.cu]) s += 0.5;
        var ov = 0; for (var q = 0; q < f.fresh.length; q++) if (freshSeen[f.fresh[q]]) ov++;
        s += 0.5 * Math.min(ov, 4) + R() * 1.5;
        if (s > best) { best = s; chosen = r.id; lv = lvl; }
      }
    }
    if (!chosen) continue;
    pick[k] = chosen; used[chosen] = 1;
    var fc = inf[chosen]; count[fc.cat] += e.meals.length; cuSeen[fc.cu] = 1; fc.fresh.forEach(function (x) { freshSeen[x] = 1; });
    score += best; relax += lv;
  }
  return { pick: pick, score: score, relax: relax, count: count };
}
function makeWeek(weekId, P, meals, evs, pick) {
  return { id: weekId, v: 1, org: P.org, portions: P.portions, created: Date.now(),
    meals: meals.map(function (m) { return { d: m.d, s: m.s, date: m.date, cov: m.cov }; }),
    events: evs.map(function (e, k) { return { id: e.id, kind: e.kind, meals: e.meals.slice(), cookD: e.cookD, portions: e.portions, rid: pick[k] || null }; }) };
}
function compose(ctx) {
  var P = mergePrefs(ctx.prefs), cat = ctx.cat || {}, lists = ctx.lists || { fav: {}, never: {} }, weekId = ctx.weekId;
  var month = parseISO(weekId).getMonth() + 1;
  var all = (ctx.recipes || []).slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  var byId = {}; all.forEach(function (r) { byId[r.id] = r; });
  var pool = all.filter(function (r) { return !eligible(r, P, lists, cat); });
  var meals = mealsOf(weekId, P), evs = buildEvents(meals, P), H = historyFor(ctx.weeks, weekId, byId);
  var inf = {}; pool.forEach(function (r) { inf[r.id] = infoOf(r, cat, month); });
  var total = 0; evs.forEach(function (e) { total += e.meals.length; });
  var sp = P.split || [40, 30, 30], ts = (sp[0] + sp[1] + sp[2]) || 100;
  var target = { viande: sp[0] / ts * total, poisson: sp[1] / ts * total, vege: sp[2] / ts * total };
  var bmax = (P.budget && P.budget[1]) || 90, bmin = (P.budget && P.budget[0]) || 0;
  var perPortion = Math.min(bmax, 400) / Math.max(1, total * (P.portions || 2));
  var base = {}; pool.forEach(function (r) { base[r.id] = baseScore(r, inf[r.id], P, lists, H, perPortion); }); if (ctx.keep) pool.forEach(function (r) { if (ctx.keep[r.id]) base[r.id] += 3; }); if (ctx.stock && ctx.stock.items) pool.forEach(function (r) { var bb = 0; (r.ing || []).forEach(function (l) { var s2 = ctx.stock.items[l.k], it2 = cat[l.k] || {}; if (s2 && s2.q > 0 && !it2.p && !(s2.exp && s2.exp < weekId)) bb += s2.exp ? 1.2 : 0.5; }); base[r.id] += Math.min(bb, 2.5); });
  var covIdx = meals.filter(function (m) { return m.cov; }).map(function (m) { return m.i; });
  var mealEv = {}; evs.forEach(function (e, k) { e.meals.forEach(function (i) { mealEv[i] = k; }); });
  var seed = hashStr(weekId + (ctx.salt ? ':' + ctx.salt : '')), best = null;
  for (var att = 0; att < 40; att++) {
    var res = greedy(evs, pool, inf, base, H, target, covIdx, mealEv, rng(seed + att * 7919));
    var wk = makeWeek(weekId, P, meals, evs, res.pick), cost = shopping(wk, byId, cat).total, val = res.score - 25 * res.relax;
    ['viande', 'poisson', 'vege'].forEach(function (c) { val -= 3 * Math.abs(res.count[c] - target[c]); });
    if (cost > bmax) val -= 3 * (cost - bmax);
    if (cost < bmin - 10) val -= 0.05 * (bmin - cost);
    if (!best || val > best.val) best = { val: val, wk: wk, cost: cost, relax: res.relax };
  }
  best.wk.stats = { cost: Math.round(best.cost * 100) / 100, relax: best.relax, pool: pool.length };
  return best.wk;
}
function replaceOptions(ctx, week, k) {
  var P = mergePrefs(ctx.prefs), cat = ctx.cat || {}, lists = ctx.lists || { fav: {}, never: {} };
  var all = (ctx.recipes || []).slice().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
  var byId = {}; all.forEach(function (r) { byId[r.id] = r; });
  var month = parseISO(week.id).getMonth() + 1, H = historyFor(ctx.weeks, week.id, byId);
  var pool = all.filter(function (r) { return !eligible(r, P, lists, cat); });
  var inf = {}; all.forEach(function (r) { inf[r.id] = infoOf(r, cat, month); });
  var evs = week.events, covIdx = [], mealEv = {};
  week.meals.forEach(function (m, i) { if (m.cov) covIdx.push(i); });
  evs.forEach(function (e, kk) { e.meals.forEach(function (i) { mealEv[i] = kk; }); });
  var pick = evs.map(function (e) { return e.rid; }), used = {}, count = { viande: 0, poisson: 0, vege: 0 }, total = 0, fresh = {};
  evs.forEach(function (e, kk) {
    total += e.meals.length;
    if (kk === k || !e.rid || !inf[e.rid]) return;
    used[e.rid] = 1; count[inf[e.rid].cat] += e.meals.length; inf[e.rid].fresh.forEach(function (q) { fresh[q] = 1; });
  });
  var sp = P.split || [40, 30, 30], ts = (sp[0] + sp[1] + sp[2]) || 100;
  var target = { viande: sp[0] / ts * total, poisson: sp[1] / ts * total, vege: sp[2] / ts * total };
  var perPortion = ((P.budget && P.budget[1]) || 90) / Math.max(1, total * (P.portions || 2));
  var e = evs[k], need = e.kind === 'batch' ? 2 : e.kind === 'double' ? 1 : 0;
  var prevCu = k > 0 && pick[k - 1] && inf[pick[k - 1]] ? inf[pick[k - 1]].cu : null, nextCu = pick[k + 1] && inf[pick[k + 1]] ? inf[pick[k + 1]].cu : null;
  var pk = pick.slice(); pk[k] = null;
  var out = [];
  pool.forEach(function (r) {
    if (r.id === e.rid || used[r.id] || H.block[r.id]) return;
    var f = inf[r.id]; if (f.keep < need) return;
    if (!adjOK(k, evs, pk, inf, f, covIdx, mealEv, H)) return;
    var s = baseScore(r, f, P, lists, H, perPortion) + 0.9 * (target[f.cat] - count[f.cat] - e.meals.length * 0.5);
    if (f.cu === prevCu) s -= 0.6; if (f.cu === nextCu) s -= 0.6;
    var ov = 0; f.fresh.forEach(function (q) { if (fresh[q]) ov++; }); s += 0.5 * Math.min(ov, 4);
    out.push({ id: r.id, s: s });
  });
  out.sort(function (a, b) { return b.s - a.s; });
  return out.map(function (x) { return x.id; });
}
function lc(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
function dec(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
function roundSmart(x) { return x < 10 ? Math.round(x * 2) / 2 : x < 100 ? Math.round(x) : Math.round(x / 5) * 5; }
function fmtW(x, u) {
  if (u === 'ml') { if (x >= 1000) return dec(x / 1000) + ' L'; if (x >= 100 && Math.round(x) % 10 === 0) return dec(x / 10) + ' cl'; return dec(x) + ' ml'; }
  return x >= 1000 ? dec(x / 1000) + ' kg' : dec(x) + ' g';
}
function fmtFrac(q) {
  if (q >= 10) return String(Math.round(q));
  var r = Math.round(q * 4) / 4; if (r <= 0) r = 0.25;
  var w = Math.floor(r), f = r - w, fs = f === 0.25 ? '¼' : f === 0.5 ? '½' : f === 0.75 ? '¾' : '';
  return w ? (fs ? w + ' ' + fs : String(w)) : fs;
}
var UL = { cs: ['c. à soupe', 'c. à soupe'], cc: ['c. à café', 'c. à café'], pincee: ['pincée', 'pincées'], poignee: ['poignée', 'poignées'], brin: ['brin', 'brins'], tranche: ['tranche', 'tranches'], cm: ['cm', 'cm'], noisette: ['noisette', 'noisettes'], quartier: ['quartier', 'quartiers'] };
function fmtLine(l, factor, cat) {
  var it = cat[l.k] || { n: l.n || l.k, u: l.u }, q = (l.q || 0) * factor, u = l.u || it.u, name = l.n || it.n, qty;
  if (u === 'g' || u === 'ml') qty = fmtW(roundSmart(q), u);
  else if (u === 'pc') {
    if (it.u === 'pc' && it.un) qty = fmtFrac(q) + ' ' + (q > 1 ? (it.unp || it.un) : it.un);
    else if (it.w && it.u === 'g' && q < 0.5 && q * it.w < 60) qty = fmtW(roundSmart(q * it.w), 'g');
    else { qty = fmtFrac(q); if (q > 1 && it.np) name = it.np; }
  } else { var x = UL[u]; qty = fmtFrac(q) + ' ' + (x ? (q > 1 ? x[1] : x[0]) : u); }
  return { qty: qty, name: name, opt: !!l.o };
}
function fmtAmount(it, q) { if (it.u === 'pc') return fmtFrac(q) + (it.un ? ' ' + (q > 1 ? (it.unp || it.un) : it.un) : ''); return fmtW(roundSmart(q), it.u); }
function roundBuy(it, q) {
  if (!(q > 0)) return { total: 0, text: '', n: 0 };
  if (it.pk && it.pk.length) {
    var s = it.pk.map(function (p) { return p[0]; }), best = null;
    var lim = function (z) { return Math.min(12, Math.ceil(q / z) + 1); };
    var n0 = lim(s[0]), n1 = s.length > 1 ? lim(s[1]) : 0, n2 = s.length > 2 ? lim(s[2]) : 0;
    for (var a = 0; a <= n0; a++) for (var b = 0; b <= n1; b++) for (var c = 0; c <= n2; c++) {
      var tot = a * s[0] + b * (s[1] || 0) + c * (s[2] || 0), cnt = a + b + c;
      if (!cnt || tot < q * 0.97) continue;
      if (!best || tot < best.tot - 1e-9 || (Math.abs(tot - best.tot) < 1e-9 && cnt < best.cnt)) best = { tot: tot, cnt: cnt, cmb: [a, b, c] };
    }
    if (!best) { var L = s.length - 1, nn = Math.ceil(q / s[L]); best = { tot: nn * s[L], cnt: nn, cmb: s.map(function (x, i) { return i === L ? nn : 0; }) }; }
    var parts = []; best.cmb.forEach(function (n, i) { if (n) parts.push((n > 1 ? n + ' × ' : '') + it.pk[i][1]); });
    return { total: best.tot, text: parts.join(' + '), n: best.cnt };
  }
  if (it.sp && it.w) { var n = Math.max(1, Math.ceil(q / it.w - 0.15)); return { total: n * it.w, text: n + ' ' + lc(n > 1 ? (it.np || it.n) : it.n) + ' (≈ ' + fmtW(n * it.w, 'g') + ')', n: n }; }
  if (it.u === 'pc') { var m = Math.max(1, Math.ceil(q - 0.1)); return { total: m, text: m + ' ' + (it.un ? (m > 1 ? (it.unp || it.un) : it.un) : lc(m > 1 ? (it.np || it.n) : it.n)), n: m }; }
  var st = it.st || (q < 100 ? 10 : 50), t = Math.ceil(q / st) * st;
  return { total: t, text: fmtW(t, it.u), n: 1 };
}
function stockQty(stock, k, at) { var s = stock && stock.items && stock.items[k]; if (!s || !(s.q > 0)) return 0; if (s.exp && at && s.exp < at) return 0; return s.q; }
function shopping(week, byId, cat, opts) {
  opts = opts || {};
  var stock = opts.stock || null, pan = (stock && stock.pantry) || {}, need = {}, order = [], subs = week.subs || {}, skip = week.skip || {}, use = 0;
  function addR(r, f, title) {
    r.ing.forEach(function (l) {
      var k0 = l.k, it0 = cat[k0], k = subs[k0] && cat[subs[k0]] && it0 ? subs[k0] : k0, it = cat[k];
      var q = it0 ? toBase(it0, (l.q || 0) * f, l.u) : (l.q || 0) * f, x;
      if (k !== k0) q = subQ(it0, it, q);
      x = need[k];
      if (!x) { x = need[k] = { q: 0, opt: true, rs: [], from: [] }; order.push(k); }
      x.q += q; if (!l.o) x.opt = false; if (x.rs.indexOf(title) < 0) x.rs.push(title);
      if (k !== k0 && x.from.indexOf(k0) < 0) x.from.push(k0);
      if (!l.o && !skip[k] && it && !it.p) use += it.u === 'pc' ? q * (it.e || 0) : q / 1000 * (it.e || 0);
    });
  }
  (week.events || []).forEach(function (e) { var r = byId[e.rid]; if (!r) return; var f = effPortions(e, week) / (r.serves || 1); if (f > 0) addR(r, f, r.title); });
  var items = [], total = 0, paidTotal = 0;
  order.forEach(function (k) {
    var it = cat[k] || { n: k, a: 'epicerie', u: 'g' }, x = need[k], sk = !!skip[k];
    var have = it.p ? 0 : stockQty(stock, k, week.id), status = it.p ? (pan[k] || 'ok') : null;
    var covered = !sk && (it.p ? status === 'ok' : (have > 0 && x.q - have <= x.q * 0.03));
    var buy = sk ? { total: 0, text: 'tu t’en passes cette semaine', n: 0 } : it.p ? { total: 0, text: status === 'low' ? 'presque fini, à racheter' : status === 'none' ? 'à acheter' : 'en stock', n: 0 } : covered ? { total: 0, text: 'couvert par ton stock', n: 0 } : roundBuy(it, x.q - have);
    var qty = it.dur ? x.q : buy.total, cost = (it.p || x.opt || sk) ? 0 : (it.u === 'pc' ? qty * (it.e || 0) : qty / 1000 * (it.e || 0));
    var paid = (it.p || x.opt || covered || sk) ? 0 : (it.u === 'pc' ? buy.total * (it.e || 0) : buy.total / 1000 * (it.e || 0));
    total += cost; paidTotal += paid;
    items.push({ k: k, label: it.n, aisle: it.a || 'epicerie', pantry: !!it.p, status: status, opt: x.opt, need: x.q, needTxt: fmtAmount(it, x.q), have: have, haveTxt: have ? fmtAmount(it, have) : '', covered: covered, skipped: sk, buy: buy, cost: cost, paid: paid, priced: !!it.e, src: it.ref ? it.ref.s : '', rs: x.rs, from: x.from.map(function (f0) { return (cat[f0] || {}).n || f0; }), fromK: x.from.slice() });
  });
  (opts.extras || []).forEach(function (x) {
    var p = +x.p || 0; paidTotal += p;
    items.push({ k: 'x:' + x.id, extra: x, label: x.n, aisle: x.a || 'epicerie', pantry: false, status: null, opt: false, need: 0, needTxt: '', have: 0, haveTxt: '', covered: false, buy: { total: 0, text: x.q || '', n: 1 }, cost: 0, paid: p, priced: p > 0, src: '', rs: [] });
  });
  return { items: items, total: total, paid: paidTotal, use: use };
}
function nutriOf(r, cat) {
  var n = r && r.nutri;
  if (n && n.kcal && n.p) return { kcal: n.kcal, p: n.p, g: n.g || 0, l: n.l || 0, src: 'recette', miss: 0 };
  var sv = (r && r.serves) || 1, t = [0, 0, 0, 0], miss = 0;
  ((r && r.ing) || []).forEach(function (l) {
    var it = cat[l.k]; if (!it) { miss++; return; }
    if (!it.nu) { if (!it.p) miss++; return; }
    var b = toBase(it, l.q || 0, l.u) / sv, g = it.u === 'pc' ? b * (it.w || 0) : b;
    for (var i = 0; i < 4; i++) t[i] += g / 100 * it.nu[i];
  });
  return { kcal: Math.round(t[0]), p: Math.round(t[1]), g: Math.round(t[2]), l: Math.round(t[3]), src: 'calcul', miss: miss };
}
function nutriByDate(weeks, byId, cat, P) {
  var my = (P && P.nut && P.nut.my) || 1, out = {}, ord = { midi: 1, soir: 3 };
  function add(date, kind, r, mult) {
    var nu = nutriOf(r, cat), t = out[date] = out[date] || { kcal: 0, p: 0, g: 0, l: 0, items: [], partial: 0 };
    t.kcal += nu.kcal * mult; t.p += nu.p * mult; t.g += nu.g * mult; t.l += nu.l * mult; if (nu.miss) t.partial = 1;
    t.items.push({ kind: kind, title: r.title, kcal: Math.round(nu.kcal * mult), p: Math.round(nu.p * mult), rid: r.id });
  }
  (weeks || []).forEach(function (w) {
    if (!w || !w.events) return;
    w.events.forEach(function (e) { var r = byId[e.rid]; if (!r) return; e.meals.forEach(function (i) { var m = w.meals[i]; if (m && m.cov && !isOut(w, i)) add(m.date, m.s, r, my); }); });
  });
  Object.keys(out).forEach(function (d) { out[d].items.sort(function (a, b) { return ord[a.kind] - ord[b.kind]; }); });
  return out;
}
function stepTime(t) {
  var m = /(\d+(?:[.,]\d+)?)(?:\s*(?:à|-|–|ou)\s*\d+(?:[.,]\d+)?)?\s*(heures?|h|minutes?|min|mn|secondes?|sec|s)(?![a-zà-ÿ])/i.exec(t || ''); if (!m) return 0;
  var n = parseFloat(m[1].replace(',', '.')), u = m[2].toLowerCase(), sec = /^h/.test(u) ? n * 3600 : /^s/.test(u) ? n : n * 60;
  return sec >= 10 && sec <= 6 * 3600 ? Math.round(sec) : 0;
}
function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); if (sec < 60) return sec + ' s'; var m = Math.floor(sec / 60), r = sec % 60; if (m < 60) return r ? m + ' min ' + (r < 10 ? '0' : '') + r : m + ' min'; return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60 < 10 ? '0' : '') + (m % 60) : ''); }

MP.SUBS = [['cabillaud', 'colin', 'poisson-blanc'], ['saumon', 'colin', 'poisson-blanc'], ['poulet', 'dinde'], ['boeuf-poeler', 'porc-cote'], ['epinards', 'epinards-surg'], ['tomates-cerises', 'tomate-pulpe'], ['tomate-pulpe', 'tomate-puree', 'sauce-tomate'], ['creme-liquide', 'creme-fraiche', 'creme-soja', 'lait-coco'], ['mozzarella', 'mozzarella-bufala'], ['tagliatelles', 'spaghetti', 'pates'], ['orzo', 'riz', 'pates'], ['riz', 'quinoa'], ['nouilles', 'spaghetti', 'riz'], ['gnocchis', 'pates', 'pdt'], ['lentilles-cuites', 'pois-chiches', 'haricots-rouges'], ['tofu', 'tofu-fume'], ['coriandre', 'persil', 'basilic', 'menthe', 'aneth'], ['citron', 'citron-vert'], ['patate-douce', 'butternut', 'potimarron', 'pdt', 'carotte'], ['brocoli', 'hv-conserve', 'petits-pois', 'choux-bruxelles'], ['chou-rouge', 'chou-vert'], ['poireau', 'oignon', 'fenouil'], ['echalote', 'oignon', 'oignon-rouge'], ['cebette', 'oignon-rouge'], ['navet', 'radis-noir', 'carotte'], ['poivron', 'carotte'], ['kaki', 'orange'], ['nuoc-mam', 'sauce-soja'], ['sauce-soja-sucree', 'sauce-soja'], ['beurre-cacahuete', 'cacahuetes'], ['cacahuetes', 'noix', 'noisettes', 'graines-courge'], ['saumon-fume', 'thon'], ['olives', 'capres'], ['tomates-sechees', 'tomates-cerises'], ['fromage-ail', 'creme-fraiche'], ['citronnelle', 'citron-vert']];
function subOptions(k, cat) { var o = []; MP.SUBS.forEach(function (g) { if (g.indexOf(k) < 0) return; g.forEach(function (x) { if (x !== k && cat[x] && o.indexOf(x) < 0) o.push(x); }); }); return o; }
function gramsOf(it, q) { return it.u === 'pc' ? q * (it.w || 100) : it.u === 'ml' ? q * (it.d || 1) : q; }
function subQ(a, b, q) { if (!a || !b) return q; if (a.u === b.u && (a.u !== 'pc' || !(a.w && b.w))) return q; var g = gramsOf(a, q); return b.u === 'pc' ? g / (b.w || 100) : b.u === 'ml' ? g / (b.d || 1) : g; }
function isOut(week, i) { var o = week && week.out && week.out[i]; return !!o && !(o.src !== 'toi' && week.keep && week.keep[i]); }
function effPortions(e, week) { var p = e.portions || 2, n = (e.meals || []).length, m = 0; if (!n || !week || !week.out) return p; e.meals.forEach(function (i) { if (!isOut(week, i)) m++; }); return p * m / n; }
function subLine(l, subs, cat) { var to = subs && subs[l.k]; if (!to || !cat[to] || !cat[l.k]) return l; var a = cat[l.k], b = cat[to], y = { k: to, n: b.n, q: subQ(a, b, toBase(a, l.q || 0, l.u)), u: b.u, was: a.n }; if (l.o) y.o = l.o; return y; }
function applySubs(r, subs, cat) { if (!r || !subs || !Object.keys(subs).length) return r; var y = {}; Object.keys(r).forEach(function (k) { y[k] = r[k]; }); y.ing = r.ing.map(function (l) { return subLine(l, subs, cat); }); return y; }
function closeWeek(week, byId, cat, stock, checks) {
  var st = clone(stock || {}); st.items = st.items || {}; st.pantry = st.pantry || {}; st.closed = st.closed || {};
  if (st.closed[week.id]) return st;
  var end = iso(addDays(parseISO(week.id), 7));
  shopping(week, byId, cat, { stock: stock }).items.forEach(function (x) {
    if (x.pantry || x.extra || x.skipped) return;
    var it = cat[x.k] || {}, bought = (checks && checks[x.k]) ? x.buy.total : 0, left = x.have + bought - x.need;
    if (left > 0.01) st.items[x.k] = { q: Math.round(left * 100) / 100, d: end, exp: it.f ? iso(addDays(parseISO(end), 3)) : null };
    else delete st.items[x.k];
  });
  st.closed[week.id] = 1;
  return st;
}
function unseenCount(recipes, prefs, lists, cat, weeks) {
  var ever = {}, P = mergePrefs(prefs), n = 0;
  (weeks || []).forEach(function (w) { ((w && w.events) || []).forEach(function (e) { if (e.rid) ever[e.rid] = 1; }); });
  (recipes || []).forEach(function (r) { if (!ever[r.id] && !eligible(r, P, lists || {}, cat)) n++; });
  return n;
}
/* Catalogue effectif : base + produits ajoutés + prix saisis en magasin (U, Carrefour) + prix de ticket */
function mergeCat(base, extra, storePrices, prices, priceStore) {
  var c2 = {}, x = (extra && extra.items) || {}, pr = (prices && prices.items) || {}, spi = (storePrices && storePrices.items) || {}, sref = priceStore || 'min';
  Object.keys(base || {}).forEach(function (k) { c2[k] = base[k]; });
  Object.keys(x).forEach(function (k) { if (!c2[k]) c2[k] = x[k]; });
  Object.keys(spi).forEach(function (k) {
    var b = c2[k], o = spi[k], pick = null; if (!b || !o) return;
    (sref === 'min' ? ['u', 'carrefour'] : [sref]).forEach(function (st) { if (o[st] && o[st].e > 0 && (!pick || o[st].e < pick.e)) pick = { st: st, e: o[st].e, n: o[st].n, d: o[st].d }; });
    var y = Object.assign({}, b); y.sps = o; if (pick) { y.e = pick.e; y.ref = { s: pick.st === 'u' ? 'U' : 'Carrefour', n: pick.n || '', d: pick.d || '' }; } c2[k] = y;
  });
  Object.keys(pr).forEach(function (k) { var b = c2[k], p = pr[k]; if (!b || !p || !(p.e > 0)) return; var y = Object.assign({}, b); y.e = p.e; y.ref = { s: 'Ticket', n: p.label || '', d: p.d || '' }; c2[k] = y; });
  return c2;
}
/* Calcul indicatif des objectifs (Mifflin-St Jeor), repris de l'onglet Sèche */
function calcTargets(body, weight, today) {
  var B = body || {}, w = weight || B.w0, t = today || new Date(); if (!w || !B.h || !B.born) return null;
  var age = t.getFullYear() - B.born - (t < new Date(t.getFullYear(), (B.bm || 1) - 1, B.bd || 1) ? 1 : 0), bmr = 10 * w + 6.25 * B.h - 5 * age + (B.sex === 'f' ? -161 : 5);
  return { kcal: Math.max(Math.round(bmr * (B.act || 1.5) * 0.8 / 50) * 50, Math.round(bmr / 50) * 50), p: Math.round(2 * w / 5) * 5, w: w, age: age };
}

Object.assign(MP, { conv: conv, toBase: toBase, parseISO: parseISO, iso: iso, addDays: addDays, weekStartOf: weekStartOf, hashStr: hashStr, norm: norm,
  mergePrefs: mergePrefs, eligible: eligible, family: family, mealsOf: mealsOf, buildEvents: buildEvents, historyFor: historyFor, infoOf: infoOf,
  costPerPortion: function (r, cat, month) { return infoOf(r, cat, month || 10).cpp; },
  weekMealCost: function (week, byId, cat) { return shopping(week, byId, cat, {}).use; },
  compose: compose, closeWeek: closeWeek, stockQty: stockQty, fmtAmount: fmtAmount, replaceOptions: replaceOptions, roundBuy: roundBuy, shopping: shopping, fmtLine: fmtLine, fmtW: fmtW, fmtFrac: fmtFrac,
  unseenCount: unseenCount, subQ: subQ, subOptions: subOptions, effPortions: effPortions, isOut: isOut, subLine: subLine, applySubs: applySubs,
  nutriOf: nutriOf, nutriByDate: nutriByDate, stepTime: stepTime, fmtDur: fmtDur, mergeCat: mergeCat, calcTargets: calcTargets });

export { MP };
