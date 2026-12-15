/* Dessins de recettes : illustrations vectorielles générées à partir des ingrédients (repris de l'artefact) */
/* eslint-disable */
import { MP } from './mp';
var cache = {};
var BG = { viande: 'var(--mandarine-pastel)', volaille: 'var(--citron-pastel)', poisson: 'var(--lagon-pastel)', vege: 'var(--menthe-pastel)' };
function hash(s) { var h = 2166136261 >>> 0; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function rnd(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function n(v) { return Math.round(v * 10) / 10; }
function rot(a, x, y) { return a ? ' transform="rotate(' + n(a) + ' ' + n(x) + ' ' + n(y) + ')"' : ''; }
function C(x, y, r, fill, more) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + fill + '"' + (more || '') + '/>'; }
function E(x, y, rx, ry, fill, a, more) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + fill + '"' + rot(a, x, y) + (more || '') + '/>'; }
function Q(x, y, w, h, rx, fill, a, more) { return '<rect x="' + n(x - w / 2) + '" y="' + n(y - h / 2) + '" width="' + n(w) + '" height="' + n(h) + '" rx="' + n(rx) + '" fill="' + fill + '"' + rot(a, x, y) + (more || '') + '/>'; }
function P(d, fill, stroke, sw, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more || '') + '/>'; }
function G(x, y, s, a, inner) { return '<g transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + n(a || 0) + ') scale(' + n(s) + ')">' + inner + '</g>'; }
function scat(R, k, rx, ry, fn) { var s = ''; for (var i = 0; i < k; i++) { var a = R() * 6.283, d = Math.sqrt(R()); s += fn(Math.cos(a) * d * rx, Math.sin(a) * d * ry, i); } return s; }
var K = { rice: '#FFFDF6', riceBase: '#EADFC4', pasta: '#FFCC57', pastaDark: '#E09B2D', chicken: '#F7B45C', chickenDark: '#C9762A', chickenHi: '#FFD9A3', beef: '#8A4733', beefHi: '#B8694E',
  pork: '#EFA47E', bone: '#FFF6EA', salmon: '#FF8D6B', salmonLine: '#FFD9CB', fish: '#FFF5E6', fishLine: '#E3CCAE', tuna: '#DB8E92', yolk: '#FFB000', tofu: '#F4E2BC', tofuEdge: '#D9BF8E',
  lentilC: '#F2862F', lentilV: '#7C6A3A', chickpea: '#EAC46B', broc: '#46A84B', brocDark: '#2C7A32', leek: '#A9DD80', leekDark: '#5C9C2E', carrot: '#FF8A3D', carrotHi: '#FFC08F', spinach: '#2E8C46',
  mush: '#D9B892', mushDark: '#9A6F4B', tomato: '#F2545B', squash: '#FF9A1F', sprout: '#79B33E', redcab: '#8E3FB0', greencab: '#9CCB6A', pepper: '#E63946', salad: '#8DC63F', saladDark: '#5E9A2B',
  gbean: '#3E9E45', pea: '#7CC242', potato: '#F2D49B', spud: '#F4A04F', herb: '#2E9E5B', lemon: '#FFD23F', lemonRind: '#F2B705', chili: '#E63946', stem: '#3E8E41', sesame: '#FFF3D6', nut: '#C68B59',
  parm: '#FFE8A3', olive: '#3A2340', bread: '#E8AA57', breadLine: '#C27D2E', wood: '#C9A06B', onion: '#FFF1F7', orangeF: '#FF9F1C', whiteVeg: '#FFF7F2', whiteVegEdge: '#F2B6C6', fennel: '#D9F0B5' };
var M = {
  rice: function (R) { return E(0, 1, 15, 10, K.riceBase) + scat(R, 18, 13, 8, function (x, y) { return E(x, y, 2.7, 1.3, K.rice, R() * 180); }); },
  orzo: function (R) { return E(0, 1, 14, 9.5, '#F6DFA2') + scat(R, 18, 12, 7.5, function (x, y) { return E(x, y, 2.4, 1.2, K.pasta, R() * 180); }); },
  quinoa: function (R) { return E(0, 1, 14, 9.5, '#EAD7B0') + scat(R, 30, 12, 8, function (x, y) { return C(x, y, 1.1, R() < .3 ? '#C8553D' : '#FFF5DD'); }); },
  penne: function (R) { var s = ''; for (var i = 0; i < 6; i++) { var x = (R() - .5) * 18, y = (R() - .5) * 12, a = R() * 180; s += Q(x, y, 10, 4, 1.8, K.pasta, a) + Q(x, y, 9, 1, .5, K.pastaDark, a, ' opacity=".55"'); } return s; },
  nest: function (R) { var s = ''; for (var i = 0; i < 6; i++) { var y = -7 + i * 2.8 + (R() - .5); s += P('M-13 ' + n(y) + ' q4 -4 8 0 t8 0 t8 0', null, i % 2 ? K.pasta : K.pastaDark, 2.2); } return s; },
  gnocchi: function (R) { var s = ''; for (var i = 0; i < 7; i++) { var x = (R() - .5) * 20, y = (R() - .5) * 12; s += E(x, y, 3.6, 2.6, K.pasta, R() * 60) + P('M' + n(x - 1.6) + ' ' + n(y) + ' h3.2', null, K.pastaDark, .7); } return s; },
  bread: function () { return Q(0, 0, 26, 9, 4.5, K.bread, -12) + P('M-6 -3 l3 5 M0 -3.5 l3 5 M6 -4 l3 5', null, K.breadLine, 1.3); },
  mash: function () { return P('M-13 4 C-14 -6 -4 -10 2 -8 C10 -9 15 -2 13 4 C11 9 -11 9 -13 4 Z', K.potato) + P('M-5 0 c3 -3 7 -1 6 2', null, '#E5BE7C', 1.2); },
  spudmash: function () { return P('M-13 4 C-14 -6 -4 -10 2 -8 C10 -9 15 -2 13 4 C11 9 -11 9 -13 4 Z', K.spud) + P('M-5 0 c3 -3 7 -1 6 2', null, '#E48A33', 1.2); },
  potatoes: function (R) { var s = ''; for (var i = 0; i < 5; i++) s += Q((R() - .5) * 18, (R() - .5) * 11, 6, 6, 2, K.potato, R() * 90); return s; },
  escalope: function () { return Q(0, 0, 25, 15, 7, K.chicken) + P('M-7 -6 l5 12 M0 -7 l5 13 M7 -6 l4 10', null, K.chickenDark, 1.5); },
  chickenChunks: function (R) { var s = ''; for (var i = 0; i < 5; i++) { var x = (R() - .5) * 16, y = (R() - .5) * 10, a = R() * 90; s += Q(x, y, 7, 6, 2.2, K.chicken, a) + Q(x - .8, y - .8, 3, 1.6, .8, K.chickenHi, a); } return s; },
  skewer: function () { var s = P('M-15 4 L15 -4', null, K.wood, 1.6); for (var i = 0; i < 4; i++) { var x = -10 + i * 6.6, y = 2.6 - i * 1.8; s += (i % 2 ? Q(x, y, 5.2, 5.2, 1.6, K.onion) : Q(x, y, 6.4, 6.4, 2, K.chicken)); } return s; },
  crumble: function (R) { var s = ''; for (var i = 0; i < 14; i++) s += C((R() - .5) * 20, (R() - .5) * 12, 1.6 + R() * 1.8, R() < .4 ? K.beefHi : K.beef); return s; },
  beefSlices: function () { return Q(-6, 0, 15, 6, 3, K.beef, -20) + Q(0, 2, 15, 6, 3, K.beefHi, -10) + Q(6, 4, 15, 6, 3, K.beef) + P('M-2 2.5 h6', null, '#E39A8B', 1); },
  chop: function () { return P('M-12 -6 Q-2 -10 8 -5 Q12 2 6 7 Q-4 10 -11 6 Q-15 0 -12 -6 Z', K.pork) + C(10, -5, 3, K.bone) + P('M-6 -2 l9 3 M-6 3 l8 2', null, '#D9805F', 1.2); },
  salmon: function () { return P('M-13 -6 Q0 -10 13 -5 Q16 0 12 6 Q0 9 -12 6 Q-15 0 -13 -6 Z', K.salmon) + P('M-7 -6 l-3 11 M-1 -7 l-3 13 M5 -6 l-3 12', null, K.salmonLine, 1.4); },
  smoked: function () { return P('M-13 -2 C-8 -9 -2 4 3 -3 C8 -9 12 0 14 -2 L13 4 C9 2 7 8 2 4 C-3 -1 -8 9 -13 4 Z', K.salmon) + P('M-9 0 c3 -3 6 2 9 -1', null, K.salmonLine, 1.2); },
  whitefish: function () { return P('M-13 -6 Q0 -10 13 -5 Q16 0 12 6 Q0 9 -12 6 Q-15 0 -13 -6 Z', K.fish, '#EAD9C2', .8) + P('M-6 -6 q-2 6 0 11 M0 -7 q-2 7 0 13 M6 -6 q-2 6 0 11', null, K.fishLine, 1.2); },
  tuna: function (R) { var s = ''; for (var i = 0; i < 5; i++) s += P('M0 -3 L4 -1 L3 3 L-2 4 L-4 0 Z', K.tuna, null, 0, ' transform="translate(' + n((R() - .5) * 16) + ' ' + n((R() - .5) * 10) + ') rotate(' + n(R() * 90) + ')"'); return s; },
  friedEggs: function () { function w(x, y) { return P('M' + n(x - 7) + ' ' + n(y) + ' C' + n(x - 8) + ' ' + n(y - 7) + ' ' + n(x + 2) + ' ' + n(y - 9) + ' ' + n(x + 6) + ' ' + n(y - 4) + ' C' + n(x + 10) + ' ' + n(y + 1) + ' ' + n(x + 4) + ' ' + n(y + 8) + ' ' + n(x - 2) + ' ' + n(y + 6) + ' C' + n(x - 6) + ' ' + n(y + 5) + ' ' + n(x - 7) + ' ' + n(y + 3) + ' ' + n(x - 7) + ' ' + n(y) + ' Z', '#FFFFFF', '#F3E3EC', .6) + C(x, y - 1, 3.4, K.yolk); } return w(-6, 0) + w(7, 3); },
  eggHalves: function () { return E(-6, 0, 6, 4.6, '#FFFFFF', -15, ' stroke="#F3E3EC" stroke-width=".6"') + C(-6, 0, 2.6, K.yolk) + E(7, 2, 6, 4.6, '#FFFFFF', 10, ' stroke="#F3E3EC" stroke-width=".6"') + C(7, 2, 2.6, K.yolk); },
  lentilsCorail: function (R) { return scat(R, 30, 13, 8, function (x, y) { return C(x, y, 1.5, K.lentilC); }); },
  lentilsGreen: function (R) { return scat(R, 30, 13, 8, function (x, y) { return C(x, y, 1.5, K.lentilV); }); },
  chickpeas: function (R) { var s = ''; for (var i = 0; i < 12; i++) { var x = (R() - .5) * 20, y = (R() - .5) * 12; s += C(x, y, 2.4, K.chickpea) + C(x - .8, y - .8, .7, '#FFF0C2'); } return s; },
  tofu: function (R) { var s = ''; for (var i = 0; i < 5; i++) { var x = (R() - .5) * 16, y = (R() - .5) * 10, a = R() * 40 - 20; s += Q(x, y, 6.6, 6.6, 1.2, K.tofuEdge, a) + Q(x - .5, y - .5, 5.2, 5.2, 1, K.tofu, a); } return s; },
  mozza: function (R) { var s = ''; for (var i = 0; i < 4; i++) { var x = (R() - .5) * 16, y = (R() - .5) * 10; s += C(x + .6, y + .8, 4.2, 'rgba(43,16,53,.08)') + C(x, y, 4.2, '#FFFFFF'); } return s; },
  eyes: function () { function e(x, y) { return C(x, y, 4.8, '#FFFFFF', ' stroke="#F3E3EC" stroke-width=".6"') + C(x + .8, y + .4, 2.1, K.olive) + C(x + 1.3, y - .3, .6, '#FFFFFF'); } return e(-7, 0) + e(3, -3) + e(8, 5); },
  ghosts: function () { function g(x, y, s) { return G(x, y, s, 0, P('M-5 5 V-1 A5 5 0 0 1 5 -1 V5 L3.3 3.6 L1.7 5 L0 3.6 L-1.7 5 L-3.3 3.6 Z', '#FFFFFF', '#F3E3EC', .5) + C(-1.8, -1, .9, K.olive) + C(1.8, -1, .9, K.olive)); } return g(-6, 0, 1.25) + g(7, 2, 1); },
  florets: function (R) { var s = ''; for (var i = 0; i < 3; i++) { var x = -8 + i * 8 + (R() - .5) * 2, y = (R() - .5) * 6; s += Q(x, y + 4, 2.4, 5, 1, K.brocDark) + C(x - 2.4, y, 3, K.broc) + C(x + 2.4, y, 3, K.broc) + C(x, y - 2.2, 3.2, K.broc); } return s; },
  leekRings: function (R) { var s = ''; for (var i = 0; i < 5; i++) { var x = (R() - .5) * 18, y = (R() - .5) * 10; s += C(x, y, 3.6, K.leek) + C(x, y, 1.9, 'none', ' stroke="' + K.leekDark + '" stroke-width=".9"'); } return s; },
  carrotRounds: function (R) { var s = ''; for (var i = 0; i < 5; i++) { var x = (R() - .5) * 18, y = (R() - .5) * 10; s += C(x, y, 3.1, K.carrot) + C(x, y, 1.3, K.carrotHi); } return s; },
  leaves: function (R) { var s = ''; for (var i = 0; i < 4; i++) { var x = (R() - .5) * 16, y = (R() - .5) * 8, a = R() * 180; s += E(x, y, 5.6, 2.6, K.spinach, a) + P('M' + n(x - 4) + ' ' + n(y) + ' h8', null, '#5FB36F', .6, rot(a, x, y)); } return s; },
  mushrooms: function (R) { var s = ''; for (var i = 0; i < 3; i++) { var x = -8 + i * 8, y = (R() - .5) * 6; s += Q(x, y + 2.6, 2.6, 4.4, 1, '#F0DCC2') + P('M' + n(x - 5) + ' ' + n(y + .5) + ' A5 4.6 0 0 1 ' + n(x + 5) + ' ' + n(y + .5) + ' Z', K.mush) + P('M' + n(x - 3) + ' ' + n(y - 1) + ' q3 -2 6 0', null, K.mushDark, .8); } return s; },
  cherries: function (R) { var s = ''; for (var i = 0; i < 4; i++) { var x = (R() - .5) * 16, y = (R() - .5) * 9; s += C(x, y, 3.4, K.tomato) + C(x - 1.1, y - 1.1, .9, '#FFB3B6') + P('M' + n(x - 1) + ' ' + n(y - 3.4) + ' l1 1 l1 -1', null, K.stem, .8); } return s; },
  squash: function (R) { var s = ''; for (var i = 0; i < 5; i++) s += Q((R() - .5) * 17, (R() - .5) * 10, 5.6, 5.6, 1.6, K.squash, R() * 90); return s; },
  sprouts: function (R) { var s = ''; for (var i = 0; i < 4; i++) { var x = (R() - .5) * 16, y = (R() - .5) * 9; s += C(x, y, 3.5, K.sprout) + P('M' + n(x - 2) + ' ' + n(y) + ' q2 -2 4 0', null, '#4E8A24', .8); } return s; },
  redShreds: function (R) { var s = ''; for (var i = 0; i < 6; i++) s += P('M-10 ' + n((R() - .5) * 10) + ' q5 -3 10 0 t10 0', null, K.redcab, 1.5); return s; },
  greenShreds: function (R) { var s = ''; for (var i = 0; i < 6; i++) s += P('M-10 ' + n((R() - .5) * 10) + ' q5 -3 10 0 t10 0', null, K.greencab, 1.5); return s; },
  pepperStrips: function (R) { var s = ''; for (var i = 0; i < 4; i++) s += Q((R() - .5) * 14, (R() - .5) * 9, 11, 2.6, 1.3, i % 2 ? K.pepper : '#FFB703', R() * 180); return s; },
  saladLeaves: function (R) { var s = ''; for (var i = 0; i < 6; i++) s += E((R() - .5) * 20, (R() - .5) * 11, 6.2, 3.6, i % 2 ? K.salad : K.saladDark, R() * 180); return s; },
  greenBeans: function (R) { var s = ''; for (var i = 0; i < 6; i++) s += Q((R() - .5) * 12, (R() - .5) * 9, 13, 2.2, 1.1, K.gbean, -20 + R() * 40); return s; },
  peas: function (R) { var s = ''; for (var i = 0; i < 10; i++) s += C((R() - .5) * 16, (R() - .5) * 9, 1.9, K.pea); return s; },
  whiteSlices: function (R) { var s = ''; for (var i = 0; i < 3; i++) s += C(-7 + i * 7, (R() - .5) * 6, 4, K.whiteVeg, ' stroke="' + K.whiteVegEdge + '" stroke-width="1.2"'); return s; },
  fennel: function () { var s = ''; for (var i = 0; i < 3; i++) s += P('M' + n(-8 + i * 6) + ' 4 q3 -10 6 0', K.fennel, '#A9D27C', .8); return s; },
  spudCubes: function (R) { var s = ''; for (var i = 0; i < 5; i++) s += Q((R() - .5) * 17, (R() - .5) * 10, 5.6, 5.6, 1.6, K.spud, R() * 90); return s; },
  orangeSlices: function () { return P('M-10 3 A7 7 0 0 1 4 3 Z', K.orangeF) + P('M-3 3 l-4.5 -4.5 M-3 3 v-6 M-3 3 l4.5 -4.5', null, '#FFE0A8', .8) + P('M2 5 A6 6 0 0 1 14 5 Z', K.orangeF); },
  herbs: function (R) { var s = ''; for (var i = 0; i < 3; i++) s += E((R() - .5) * 10, (R() - .5) * 6, 3, 1.4, K.herb, R() * 180); return s; },
  lemon: function () { return P('M0 0 L9 -3 A9.5 9.5 0 0 1 9 4 Z', K.lemon, K.lemonRind, 1) + P('M2 0 L8 -1.5 M2 .5 L8 2', null, '#FFF3B0', .7); },
  chili: function () { return P('M-8 3 C-4 4 3 2 7 -3', null, K.chili, 3) + P('M7 -3 l2 -2', null, K.stem, 1.6); },
  sesame: function (R) { var s = ''; for (var i = 0; i < 8; i++) s += E((R() - .5) * 18, (R() - .5) * 10, 1, .5, K.sesame, R() * 180, ' stroke="#E6CFA3" stroke-width=".3"'); return s; },
  nuts: function (R) { var s = ''; for (var i = 0; i < 4; i++) s += E((R() - .5) * 12, (R() - .5) * 7, 2.3, 1.6, K.nut, R() * 180); return s; },
  feta: function (R) { var s = ''; for (var i = 0; i < 5; i++) s += Q((R() - .5) * 16, (R() - .5) * 9, 3.6, 3.6, .8, '#FFFFFF', R() * 45, ' stroke="#F1E6EE" stroke-width=".5"'); return s; },
  parm: function (R) { var s = ''; for (var i = 0; i < 5; i++) s += P('M0 -2 L3 1.5 L-2.5 1.5 Z', K.parm, null, 0, ' transform="translate(' + n((R() - .5) * 16) + ' ' + n((R() - .5) * 9) + ') rotate(' + n(R() * 180) + ')"'); return s; }
};
var VEG = { brocoli: 'florets', poireau: 'leekRings', carotte: 'carrotRounds', epinards: 'leaves', 'epinards-surg': 'leaves', champignons: 'mushrooms', 'tomates-cerises': 'cherries', potimarron: 'squash', butternut: 'squash',
  'choux-bruxelles': 'sprouts', 'chou-rouge': 'redShreds', 'chou-vert': 'greenShreds', poivron: 'pepperStrips', salade: 'saladLeaves', 'hv-conserve': 'greenBeans', 'petits-pois': 'peas', navet: 'whiteSlices',
  'radis-noir': 'whiteSlices', fenouil: 'fennel', 'patate-douce': 'spudCubes', kaki: 'squash', orange: 'orangeSlices' };
function planOf(r, cat) {
  var t = MP.norm(r.title), keys = {}, tags = r.tags || {}, p = tags.prot, w = {};
  (r.ing || []).forEach(function (l) {
    keys[l.k] = 1;
    if (VEG[l.k]) { var it = cat && cat[l.k], g = it ? MP.toBase(it, l.q || 0, l.u) * (it.u === 'pc' ? (it.w || 100) : 1) : (l.q || 1); w[l.k] = (w[l.k] || 0) + g; }
  });
  function has(k) { return !!keys[k]; }
  var bowl = /curry|dahl|soupe|veloute|bouillon|chili|blanquette|mafe|nouilles sautees/.test(t);
  var sauce = !bowl ? null : /chili/.test(t) ? '#C8391E' : /blanquette/.test(t) ? '#FFF0D2' : /veloute/.test(t) ? '#FF9F43' : /soupe/.test(t) ? '#FFD8BF' : /bouillon/.test(t) ? '#FFF4DC' : /mafe/.test(t) ? '#D98A3A' : /dahl|lentilles/.test(t) ? '#F7A23B' : /curry/.test(t) ? '#FFB648' : '#F6D27A';
  var starch = has('nouilles') ? 'nest' : has('riz') ? 'rice' : (has('spaghetti') || has('tagliatelles')) ? 'nest' : has('pates') ? 'penne' : has('orzo') ? 'orzo' : has('gnocchis') ? 'gnocchi' : has('quinoa') ? 'quinoa' : has('baguette') ? 'bread' : (has('pdt') && /ecrase|puree/.test(t)) ? 'mash' : has('pdt') ? 'potatoes' : (has('patate-douce') && /puree/.test(t)) ? 'spudmash' : null;
  var prot = null;
  if (/yeux/.test(t)) prot = 'eyes'; else if (/hante/.test(t)) prot = 'ghosts';
  else if (p === 'volaille') prot = /brochette/.test(t) ? 'skewer' : (bowl || /nouilles|wok|banh|salade/.test(t)) ? 'chickenChunks' : 'escalope';
  else if (p === 'boeuf') prot = has('boeuf-hache') ? 'crumble' : 'beefSlices';
  else if (p === 'porc') prot = 'chop';
  else if (p === 'saumon') prot = has('saumon-fume') ? 'smoked' : 'salmon';
  else if (p === 'poisson-blanc') prot = 'whitefish';
  else if (p === 'thon') prot = 'tuna';
  else if (p === 'oeuf') prot = /mollet/.test(t) ? 'eggHalves' : 'friedEggs';
  else if (p === 'lentilles') prot = has('lentilles-corail') ? 'lentilsCorail' : 'lentilsGreen';
  else if (p === 'pois-chiches') prot = 'chickpeas';
  else if (p === 'tofu') prot = 'tofu';
  else if (p === 'fromage') prot = 'mozza';
  var extra = (p !== 'oeuf' && has('oeuf')) ? (/mollet/.test(t) ? 'eggHalves' : 'friedEggs') : (p !== 'pois-chiches' && has('pois-chiches')) ? 'chickpeas' : null;
  var vegs = Object.keys(w).sort(function (a, b) { return w[b] - w[a]; }).map(function (k) { return VEG[k]; }).filter(function (m, i, a) { return a.indexOf(m) === i && m !== starch; });
  if (/salade/.test(t) && vegs.indexOf('saladLeaves') < 0) vegs.unshift('saladLeaves');
  if (starch === 'spudmash') vegs = vegs.filter(function (v) { return v !== 'spudCubes'; });
  var garn = [];
  if (has('coriandre') || has('persil') || has('basilic') || has('menthe') || has('aneth') || has('cebette')) garn.push('herbs');
  if (has('citron') || has('citron-vert')) garn.push('lemon');
  if ((tags.spice || 0) >= 2 || has('piment')) garn.push('chili');
  if (has('sesame')) garn.push('sesame');
  if (has('cacahuetes') || has('noix') || has('noisettes') || has('beurre-cacahuete')) garn.push('nuts');
  if (has('feta')) garn.push('feta');
  if (has('parmesan')) garn.push('parm');
  return { bowl: bowl, sauce: sauce, starch: starch, prot: prot, extra: extra, vegs: vegs.slice(0, 3), garn: garn.slice(0, 3) };
}
function draw(r, cat) {
  var R = rnd(hash(r.id)), pl = planOf(r, cat), fam = MP.family(r);
  function j(a) { return (R() - .5) * a; }
  var s = '<rect width="100" height="100" fill="' + BG[fam] + '"/>' + C(84 + j(8), 14 + j(8), 22, 'var(--surface)', ' opacity=".35"') + C(8 + j(6), 94 + j(4), 16, 'var(--surface)', ' opacity=".6"') +
    C(15, 17, 2.6, 'var(--mandarine)') + C(89, 83, 2.2, 'var(--citron)') + C(23, 86, 1.7, 'var(--lagon)'), place, gp;
  if (pl.bowl) {
    s += E(50, 90, 30, 4, 'rgba(20,20,40,.10)') + P('M14 52 H86 Q84 88 50 88 Q16 88 14 52 Z', '#FFFFFF') + P('M18 65 Q50 75 82 65', null, 'var(--mandarine)', 3) + E(50, 52, 36, 10, pl.sauce);
    place = [[41, 47, .9], [61, 47, .9], [31, 52, .68], [69, 52, .68], [51, 41, .62]]; gp = [[51, 40], [72, 45], [28, 46]];
  } else {
    s += E(52, 89, 31, 4, 'rgba(20,20,40,.10)') + C(50, 55, 34, '#FFFFFF') + C(50, 55, 27, 'none', ' stroke="rgba(20,20,40,.07)" stroke-width="1.5"');
    place = [[37, 49, 1.32], [63, 58, 1.32], [37, 70, 1], [65, 37, .95], [53, 75, .9], [51, 38, .85]]; gp = [[58, 46], [78, 66], [24, 42]];
  }
  var items = [];
  if (pl.starch) items.push(pl.starch); else if (pl.vegs.length) items.push(pl.vegs.shift());
  if (pl.prot) items.push(pl.prot);
  if (pl.extra) items.push(pl.extra);
  pl.vegs.forEach(function (v) { if (items.length < place.length - 1) items.push(v); });
  items.forEach(function (m, i) { var q = place[i]; if (M[m]) s += G(q[0] + j(3), q[1] + j(3), q[2], j(40), M[m](R)); });
  pl.garn.forEach(function (g, i) { s += G(gp[i][0] + j(2), gp[i][1] + j(2), pl.bowl ? .8 : 1.05, j(60), M[g](R)); });
  return s;
}
export function artSvg(r, size, cat) {
  if (!r) return '';
  var key = r.id + '|' + size;
  if (!cache[key]) { var uid = 'a' + hash(key).toString(36); cache[key] = '<svg class="art" viewBox="0 0 100 100" style="width:' + size + 'px;height:' + size + 'px" aria-hidden="true" focusable="false"><defs><clipPath id="' + uid + '"><rect width="100" height="100" rx="22"/></clipPath></defs><g clip-path="url(#' + uid + ')">' + draw(r, cat) + '</g></svg>'; }
  return cache[key];
}
