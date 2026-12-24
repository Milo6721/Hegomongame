'use strict';
{
/* =========================================================
   HEGEMON — strategia terytorialna czasu rzeczywistego
   ========================================================= */
const TAU = Math.PI * 2, TICK = 0.1, WIN = 0.7;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = Math.random, ri = n => Math.floor(rnd() * n), pick = a => a[ri(a.length)];
const $ = id => document.getElementById(id);
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fmt = v => { v = Math.max(0, v); if (v >= 1e6) return (v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace('.', ',') + 'M'; if (v >= 1e4) return Math.round(v / 1e3) + 'k'; if (v >= 1e3) return (v / 1e3).toFixed(1).replace('.', ',') + 'k'; return String(Math.round(v)); };
const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const hex2rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pack = (r, g, b) => (0xff000000 | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255)) >>> 0;
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------------- ikony (własne ścieżki 24×24) ---------------- */
function trefoil(r0, r1, rc) {
  const P = (r, a) => (12 + r * Math.cos(a)).toFixed(2) + ' ' + (12 + r * Math.sin(a)).toFixed(2);
  let d = '';
  for (let k = 0; k < 3; k++) {
    const c = Math.PI / 2 + k * TAU / 3, a0 = c - Math.PI / 6, a1 = c + Math.PI / 6;
    d += `M${P(r0, a0)}L${P(r1, a0)}A${r1} ${r1} 0 0 1 ${P(r1, a1)}L${P(r0, a1)}A${r0} ${r0} 0 0 0 ${P(r0, a0)}Z`;
  }
  return d + `M${12 + rc} 12a${rc} ${rc} 0 1 0 ${-2 * rc} 0a${rc} ${rc} 0 1 0 ${2 * rc} 0Z`;
}
function starPath(cx, cy, R, r) { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r : R; d += (k ? 'L' : 'M') + (cx + q * Math.cos(a)).toFixed(2) + ' ' + (cy + q * Math.sin(a)).toFixed(2); } return d + 'Z'; }
const ICONS = {
  troops: [['M5 10.5l7-4.5 7 4.5M5 15.5l7-4.5 7 4.5M5 20.5l7-4.5 7 4.5']],
  gold: [['M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5']],
  land: [['M5.5 21V3.5M5.5 4h12l-2.6 4.2 2.6 4.3h-12']],
  city: [['M2.5 21h19M4.5 21V10.5L10 8v13M10 21V3.5h6.5V21M16.5 21v-9h3.5v9M7 13h1M7 16.5h1M12.5 7h2M12.5 10.5h2M12.5 14h2M12.5 17.5h2']],
  factory: [['M3 21V11l5 3.2V11l5 3.2V11l5 3.2V3.5h3V21zM6.5 17.5h2M11 17.5h2M15.5 17.5h2']],
  fort: [['M12 2.8l8 3v6.4c0 4.6-3.4 8.3-8 9-4.6-.7-8-4.4-8-9V5.8zM8 10h8M8 13.5h8M9.5 17h5']],
  port: [['M12 7.4a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM12 7.4V21M8.3 10.8h7.4M4.3 13.6C4.6 17.8 7.9 21 12 21s7.4-3.2 7.7-7.4M2.6 15.4l1.7-1.8 1.8 1.6M17.9 15.2l1.8-1.6 1.7 1.8']],
  silo: [['M12 2.5c1.7 1.5 2.8 3.9 2.8 6.9V16H9.2V9.4c0-3 1.1-5.4 2.8-6.9zM9.2 12L7 14.6V18h2.2M14.8 12l2.2 2.6V18h-2.2M3 21h18M10.5 16v5M13.5 16v5']],
  sam: [['M3.6 7.6a9 9 0 0 0 12.8 12.8zM10 14l5.6-5.6M19.4 6.6a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0zM12.5 20.5H21M17.5 20.5l-1.6-3.2']],
  missile: [['M20 4l-1.4 6.2-8 8L6 13.6l8-8zM6 13.6l-3 .4-1 2.6 3.2-.4M10.6 18.2l-.4 3-2.6 1 .4-3.2M7.6 16.4l-3.8 3.8M15.2 8.8h.01']],
  nuke: [[trefoil(3.1, 9.8, 1.9), 1]],
  para: [['M3 11a9 9 0 0 1 18 0zM3 11l7.5 7.5M21 11l-7.5 7.5M12 11v7.5M9.5 18.5h5v3h-5z']],
  auto: [['M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1']],
  msgs: [['M4 4.5h16v11H9l-5 4v-15zM8 8.5h8M8 11.5h5']],
  oil: [['M12 3c3.3 4.4 5.5 7.8 5.5 10.6a5.5 5.5 0 0 1-11 0C6.5 10.8 8.7 7.4 12 3z']],
  wheat: [['M12 21.5V8M12 8c-2.6-.4-3.8-2.3-3.6-4.6 2.4.1 3.6 1.9 3.6 4.6zM12 8c2.6-.4 3.8-2.3 3.6-4.6-2.4.1-3.6 1.9-3.6 4.6zM12 13c-2.7-.3-4.2-2-4.2-4.4 2.6 0 4.2 1.8 4.2 4.4zM12 13c2.7-.3 4.2-2 4.2-4.4-2.6 0-4.2 1.8-4.2 4.4zM12 18c-2.7-.3-4.2-2-4.2-4.4 2.6 0 4.2 1.8 4.2 4.4zM12 18c2.7-.3 4.2-2 4.2-4.4-2.6 0-4.2 1.8-4.2 4.4z']],
  event: [['M12 2.5l2.6 6.1 6.6.5-5 4.3 1.6 6.4L12 16.3l-5.8 3.5 1.6-6.4-5-4.3 6.6-.5z']],
  tech: [['M9 2.5h6M10 2.5v6.2L4.6 18.4A2 2 0 0 0 6.4 21.5h11.2a2 2 0 0 0 1.8-3.1L14 8.7V2.5M7.2 14h9.6']],
  starve: [['M3 11h18a9 9 0 0 1-18 0zM8 21.5h8M9.5 14.5l2 2 3-3M12 3.5v4M8.5 5l1.5 2.5M15.5 5L14 7.5']],
  spy: [['M4 10.5h16M6.5 10.5l1.5-6h8l1.5 6M7.5 16.5a2.5 2.5 0 1 0 0 .1zM16.5 16.5a2.5 2.5 0 1 0 0 .1zM10 16.5h4']],
  omega: [['M12 1.6a10.4 10.4 0 1 0 0 20.8 10.4 10.4 0 0 0 0-20.8zM7 17.5h3.2v-1.6a5 5 0 1 1 3.6 0v1.6H17']],
  hbomb: [[trefoil(2.6, 7.2, 1.5), 1], ['M12 1.6a10.4 10.4 0 1 0 0 20.8 10.4 10.4 0 0 0 0-20.8z']],
  sanction: [['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.6 5.6l12.8 12.8M12 6.6v10.8M14.6 9.3c-.5-.8-1.5-1.3-2.6-1.3-1.5 0-2.6.8-2.6 1.9 0 2.7 5.2 1.4 5.2 4.2 0 1.1-1.1 2-2.6 2-1.2 0-2.2-.5-2.8-1.4']],
  attack: [['M12 2.5v4.5M12 17v4.5M2.5 12H7M17 12h4.5M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM12 11.2v1.6']],
  boat: [['M2.5 14.5h19l-3.2 5H5.7zM5.5 14.5v-4h8.8l3.2 4M8.5 10.5V6.2h3.6v4.3']],
  warship: [['M2 15h20l-2.8 4.6H4.8zM5.5 15v-2.8h10.5l2 2.8M8.5 12.2V9.4h4.4v2.8M12.9 10.4h7M7 6.5v2.9']],
  fleet: [['M2.5 10h11l-1.9 3.2H4.4zM5 10V8.2h5.4V10M9.5 17.6h12l-2 3.4h-8zM12.3 17.6v-1.9h5.8v1.9M17 3.5l3.5 3.2-3.5 3.2M14 6.7h6.4']],
  mobil: [['M3.5 12.5l6.5-4 6.5 4M3.5 18l6.5-4 6.5 4M19.5 3v6.5M16.2 6.2h6.6']],
  aid: [['M3 7.5l9-4 9 4-9 4zM3 7.5v9.5l9 4 9-4V7.5M12 11.5V21M7.5 5.5l9 4']],
  ally: [['M10 13.6a4.2 4.2 0 0 0 6 .3l3-3a4.2 4.2 0 0 0-6-6l-1.1 1.1M14 10.4a4.2 4.2 0 0 0-6-.3l-3 3a4.2 4.2 0 0 0 6 6l1.1-1.1']],
  unally: [['M10 13.6a4.2 4.2 0 0 0 6 .3l3-3a4.2 4.2 0 0 0-6-6l-1.1 1.1M14 10.4a4.2 4.2 0 0 0-6-.3l-3 3a4.2 4.2 0 0 0 6 6l1.1-1.1M3.5 3.5l17 17']],
  airport: [['M2 21h20M4 21v-9h4.4v9M3 12h6.4l-1-3.2H4zM6.2 8.8V6.2M17 7.5v11M12.6 13.6l4.4-2.2 4.4 2.2M15.3 18.5h3.4']],
  bomber: [['M12 1.5c1 0 1.6 1.2 1.6 2.8V9l8.4 5v2.2l-8.4-2.4v4.6l2.6 2v1.6L12 21.2l-4.2 1v-1.6l2.6-2v-4.6L2 16.2V14l8.4-5V4.3c0-1.6.6-2.8 1.6-2.8z', 1]],
  plant: [['M3.5 21c1.3-3.6 1.3-7.4 0-11h7c-1.3 3.6-1.3 7.4 0 11zM2 21h20M5.6 7c0-1.5 1.7-1.6 1.7-3.2M16.8 3.5l-3 5.5h4l-3 5.5M17.5 21v-4.5']],
  bolt: [['M13.5 2L4.5 13.5h6.5L10 22l9.5-12H13z', 1]],
  bank: [['M3 21h18M4 18h16M12 3l8.5 5H3.5zM5.5 10.5V18M18.5 10.5V18M13.7 11.3c-.4-.5-1-.8-1.7-.8-1 0-1.8.6-1.8 1.3 0 1.7 3.7.9 3.7 2.6 0 .8-.8 1.3-1.9 1.3-.8 0-1.5-.3-1.9-.9M12 9.4v1.1M12 15.7v1.1']],
  user: [['M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6']],
  users: [['M9 11.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c.7-3.4 3.3-5.3 6.5-5.3s5.8 1.9 6.5 5.3M15.5 4.8a3.3 3.3 0 010 6.4M17.5 14.9c2.2.6 3.6 2.3 4 5']],
  chat: [['M12 4.5c4.7 0 8.5 2.9 8.5 6.5s-3.8 6.5-8.5 6.5c-1 0-2-.1-2.9-.4L5 19.5l1.2-3.6C4.5 14.7 3.5 13 3.5 11c0-3.6 3.8-6.5 8.5-6.5zM8.5 11h.01M12 11h.01M15.5 11h.01']],
  exit: [['M13.5 4.5h-8v15h8M10 12h10.5M17 8.5l3.5 3.5-3.5 3.5']],
  copy: [['M8.5 8.5h11v11h-11zM15.5 8.5v-4h-11v11h4']],
  dollar: [['M12 2.5v19M16.6 7.4c-.8-1.3-2.5-2.1-4.5-2.1-2.7 0-4.5 1.4-4.5 3.2 0 4.3 9.3 2.4 9.3 6.8 0 2-2 3.4-4.8 3.4-2.2 0-4-.9-4.8-2.4']],
  gem: [['M6.5 3.5h11L22 9.5 12 21 2 9.5zM2 9.5h20M9.5 3.5 7.5 9.5 12 21l4.5-11.5-2-6']],
  ok: [['M4.5 12.5l4.8 4.8L19.5 7']],
  council: [['M3 21h18M4.5 18h15M6 18v-7M10 18v-7M14 18v-7M18 18v-7M3.5 11h17L12 4.5z']],
  salvo: [['M4.5 21V10.5L6.5 7l2 3.5V21zM10 21V7.5L12 3l2 4.5V21zM15.5 21V10.5l2-3.5 2 3.5V21zM2.5 21h19M4.5 16h4M10 16h4M15.5 16h4']],
  hand: [['M12 3v18M3 12h18M9.3 5.7L12 3l2.7 2.7M9.3 18.3L12 21l2.7-2.7M5.7 9.3L3 12l2.7 2.7M18.3 9.3L21 12l-2.7 2.7']],
  order: [['M5.5 21.5V3M5.5 4h13l-3 4.2 3 4.3h-13M9 8.2h4.5M11.8 6.4l1.8 1.8-1.8 1.8']],
  annex: [['M3.5 5h7v14h-7zM20.5 5v14M20.5 12h-7M16.3 9L13.3 12l3 3']],
  release: [['M12 13.5V21M8.5 17.5L12 21l3.5-3.5M3.5 13L4.6 6l3.9 3.3L12 3.5l3.5 5.8L19.4 6l1.1 7']],
  star: [[starPath(12, 12.6, 10.5, 4.4), 1]],
  crown: [['M3 19.5h18M4 16.5L5.5 7l4.5 4 2-6.5 2 6.5 4.5-4L20 16.5z']],
  pause: [['M8.5 5v14M15.5 5v14']],
  play: [['M7 4.5v15L19 12z', 1]],
  snd: [['M4 9.3h3.4L12 5.5v13l-4.6-3.8H4zM15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.3a8 8 0 0 1 0 11.4']],
  mute: [['M4 9.3h3.4L12 5.5v13l-4.6-3.8H4zM16 9.5l5 5M21 9.5l-5 5']],
  help: [['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.4 9.4a2.7 2.7 0 0 1 5.2.9c0 1.9-2.6 2.2-2.6 3.9M12 17.2v.1']],
  close: [['M6 6l12 12M18 6L6 18']],
  warn: [['M12 3.2L21.5 20h-19zM12 9.5v5M12 17.3v.1']],
  eye: [['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z']],
  shield: [['M12 2.8l8 3v6.4c0 4.6-3.4 8.3-8 9-4.6-.7-8-4.4-8-9V5.8zM8.6 12l2.4 2.4 4.6-4.8']],
  rankI: [['M4.5 20V12M10 20V5M15.5 20v-6M21 20V9M2.5 20.5h20']],
  retreat: [['M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11']],
  unrest: [['M12 2.6c.9 3.1 4.4 4.6 4.4 9a4.4 4.4 0 0 1-8.8 0c0-2.2 1.1-3.5 2.2-4.4 0 1.7.9 2.8 2.2 2.8 0-2.8-1.1-4.4 0-7.4zM8 21h8M9.5 17.8h5']],
  prop: [['M3.5 9.5v5h3l8 4.5v-14l-8 4.5zM6.5 14.5l1.4 5h2.4l-1.2-5M17.5 9a3.6 3.6 0 0 1 0 6M19.8 6.5a7.2 7.2 0 0 1 0 11']],
  meet: [['M12 9.5a6.5 3 0 1 0 0 .01zM5.5 12.5v3.2c0 1.7 2.9 3 6.5 3s6.5-1.3 6.5-3v-3.2M12 2.8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM4.4 5.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM19.6 5.2a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z']],
  embassy: [['M3.5 21h17M5.5 21v-9.5h13V21M4.5 11.5L12 7.2l7.5 4.3M9 14.5v3.5M12 14.5v3.5M15 14.5v3.5M12 7.2V2.6l4.2 1.4-4.2 1.5']],
  skull: [['M12 3c-4.7 0-8 3.2-8 7.4 0 2.6 1.3 4.4 3 5.4V19h10v-3.2c1.7-1 3-2.8 3-5.4C20 6.2 16.7 3 12 3zM9 11.5h.01M15 11.5h.01M10 19v2M14 19v2']],
};
const PATHS = {};
const ipaths = name => PATHS[name] || (PATHS[name] = ICONS[name].map(([d, f]) => [new Path2D(d), !!f]));
function drawIcon(c, name, x, y, s, col, lw = 1.9) {
  c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 24, s / 24);
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [p, f] of ipaths(name)) f ? c.fill(p) : c.stroke(p);
  c.restore();
}
const svgI = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name].map(([d, f]) => f ? `<path d="${d}" fill="currentColor" stroke="none"/>` : `<path d="${d}"/>`).join('')}</svg>`;

/* ---------------- herby (tarcza 40×48, godła w siatce 24×24) ---------------- */
const SHIELD = 'M2 2h36v20.5c0 12.6-8.3 20.6-18 23.8C10.3 43.1 2 35.1 2 22.5z';
const TINCT = [['#d9b44a', 'Złoto'], ['#e6e9ec', 'Srebro'], ['#b8312f', 'Czerwień'], ['#2c5ea8', 'Błękit'], ['#2f7d4f', 'Zieleń'], ['#1d2126', 'Czerń'], ['#6e3f90', 'Purpura'], ['#c8702c', 'Miedź']];
const HDIV = {
  plain: ['Jednolita', ''], pale: ['Pionowo', 'M20 0h22v50H20z'], fess: ['Poziomo', 'M0 23h42v30H0z'],
  quart: ['W krzyż', 'M20 0h22v23H20zM0 23h20v30H0z'], bend: ['Ukośnie', 'M0 0L42 50H0z'], chev: ['Krokiew', 'M20 13L42 35v9L20 22L-2 44v-9z'],
  cross: ['Krzyż', 'M16.5 0h7v50h-7zM0 18h42v7H0z'], salt: ['Skos', 'M-2 5L5 -2L44 44L37 51zM44 5L37 -2L-2 44L5 51z'], chief: ['Głowica', 'M0 0h42v14.5H0z'],
};
function eaglePath() { // stylizowany orzeł: prawa połowa odbita lustrzanie
  const R = [[12, 3], [13.3, 3.5], [13.8, 4.8], [13.2, 6.2], [14.2, 7.6], [16.5, 5.6], [19.5, 3.2], [20.2, 5.2], [21.8, 5], [21, 7.4], [22.4, 7.6], [21, 9.8], [22, 10.2], [19.6, 12.4], [16.2, 12.6], [14.6, 12.4], [14.4, 14.6], [16.6, 16.4], [15.2, 17.2], [13.6, 16.6], [13.4, 18.4], [15, 21.2], [12, 20.2]];
  const L = R.slice(1, -1).reverse().map(([x, y]) => [24 - x, y]);
  return [...R, ...L].map(([x, y], k) => (k ? 'L' : 'M') + x + ' ' + y).join('') + 'Z';
}
function sunPath() {
  let d = 'M16.4 12a4.4 4.4 0 1 0-8.8 0 4.4 4.4 0 1 0 8.8 0z';
  for (let k = 0; k < 12; k++) {
    const a = k * TAU / 12 - Math.PI / 2, w = .16, L = k % 2 ? 8.9 : 11.2, p = (r, an) => (12 + r * Math.cos(an)).toFixed(2) + ' ' + (12 + r * Math.sin(an)).toFixed(2);
    d += `M${p(5.5, a - w)}L${p(L, a)}L${p(5.5, a + w)}Z`;
  }
  return d;
}
const HCH = {
  none: ['Brak', null],
  eagle: ['Orzeł', [[eaglePath(), 1]]],
  star: ['Gwiazda', [[starPath(12, 12.8, 10.6, 4.4), 1]]],
  crown: ['Korona', [['M3.5 18L2.6 7.8l5 4L12 4.6l4.4 7.2 5-4L20.5 18zM3.5 19.6h17v2.6h-17z', 1]]],
  tower: ['Wieża', [['M6 22V7.5h2.6v2.6h2.1V7.5h2.6v2.6h2.1V7.5H18V22h-4.1v-4a1.9 1.9 0 0 0-3.8 0v4z', 1]]],
  sword: ['Miecz', [['M12 1.6l1.3 2.4v11.4h-2.6V4zM6.4 15.4h11.2v2.2H6.4zM10.9 17.6h2.2v2.8h-2.2zM12 20.2a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z', 1]]],
  moon: ['Półksiężyc', [['M11.56 3A9 9 0 1 0 19.62 15.89A7.6 7.6 0 1 1 11.56 3z', 1]]],
  sun: ['Słońce', [[sunPath(), 1]]],
  tree: ['Świerk', [['M12 2l6.5 8h-3.1l4.6 6.2H13.4v5.3h-2.8v-5.3H4l4.6-6.2H5.5z', 1]]],
  anchor: ['Kotwica', [[ICONS.port[0][0], 0]]],
  wheat: ['Kłos', [[ICONS.wheat[0][0], 0]]],
};
const defHerb = () => ({ d: 'plain', c1: 'nat', c2: '#e6e9ec', ch: 'eagle', c3: '#e6e9ec' });
const okCol = c => c === 'nat' || /^#[0-9a-f]{6}$/i.test(c);
const fixHerb = h => (h && HDIV[h.d] && HCH[h.ch] && okCol(h.c1) && okCol(h.c2) && okCol(h.c3) ? { d: h.d, c1: h.c1, c2: h.c2, ch: h.ch, c3: h.c3 } : defHerb());
const lumC = c => { const [r, g, b] = hex2rgb(c); return .3 * r + .59 * g + .11 * b; };
function randHerb(col) {
  const metals = ['#d9b44a', '#e6e9ec'], dark = TINCT.map(t => t[0]).filter(c => lumC(c) < 140 && c !== col);
  const d = pick(['plain', 'plain', 'pale', 'fess', 'quart', 'bend', 'chev', 'cross', 'salt', 'chief']);
  const c2 = lumC(col) > 140 ? pick(dark) : rnd() < .75 ? pick(metals) : pick(dark);
  const chs = Object.keys(HCH).filter(k => k !== 'none'), ch = (d === 'cross' || d === 'salt') && rnd() < .5 ? 'none' : pick(chs);
  const fields = d === 'plain' ? [col] : [col, c2]; // godło w barwie najbardziej kontrastowej do pola
  const c3 = ['#d9b44a', '#e6e9ec', '#1d2126'].map(c => [Math.min(...fields.map(f => Math.abs(lumC(c) - lumC(f)))), c]).sort((a, b) => b[0] - a[0])[0][1];
  return { d, c1: 'nat', c2, ch, c3 };
}
let herbId = 0;
function svgHerb(h, col, cls = '') {
  h = h || defHerb();
  const id = 'hc' + (++herbId), C = c => (c === 'nat' ? col : c), dv = HDIV[h.d] ? HDIV[h.d][1] : '', ch = HCH[h.ch] ? HCH[h.ch][1] : null;
  const chs = ch ? `<g transform="translate(9 10.5) scale(.9167)">${ch.map(([d, f]) => f ? `<path d="${d}" fill="${C(h.c3)}"/>` : `<path d="${d}" fill="none" stroke="${C(h.c3)}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</g>` : '';
  return `<svg class="herb ${cls}" viewBox="0 0 40 48" aria-hidden="true"><defs><clipPath id="${id}"><path d="${SHIELD}"/></clipPath></defs><g clip-path="url(#${id})"><rect x="-1" y="-1" width="42" height="50" fill="${C(h.c1)}"/>${dv ? `<path d="${dv}" fill="${C(h.c2)}"/>` : ''}${chs}</g><path d="${SHIELD}" fill="none" stroke="rgba(8,12,16,.8)" stroke-width="1.8"/></svg>`;
}
const HP = {}, hp = d => HP[d] || (HP[d] = new Path2D(d));
function drawHerb(c, h, col, x, y, H) {
  h = h || defHerb();
  const k = H / 48, C = v => (v === 'nat' ? col : v), dv = HDIV[h.d] && HDIV[h.d][1], ch = HCH[h.ch] && HCH[h.ch][1], sh = hp(SHIELD);
  c.save(); c.translate(x - 20 * k, y - 24 * k); c.scale(k, k);
  c.save(); c.translate(1, 1.6); c.fillStyle = 'rgba(0,0,0,.4)'; c.fill(sh); c.restore();
  c.save(); c.clip(sh); c.fillStyle = C(h.c1); c.fillRect(-1, -1, 42, 50);
  if (dv) { c.fillStyle = C(h.c2); c.fill(hp(dv)); }
  if (ch && H >= 11) { c.translate(9, 10.5); c.scale(.9167, .9167); c.fillStyle = c.strokeStyle = C(h.c3); c.lineWidth = 2.3; c.lineCap = 'round'; c.lineJoin = 'round'; for (const [d, f] of ch) f ? c.fill(hp(d)) : c.stroke(hp(d)); }
  c.restore();
  c.lineWidth = Math.max(1.8, 1.1 / k); c.strokeStyle = 'rgba(8,12,16,.85)'; c.stroke(sh);
  c.restore();
}

/* ---------------- definicje gry ---------------- */
const T_DEEP = 0, T_SHAL = 1, T_BEACH = 2, T_PLAIN = 3, T_FOREST = 4, T_HILL = 5, T_MOUNT = 6, T_SNOW = 7, T_DESERT = 8;
const TCOST = [99, 99, 1, 1, 1.5, 2, 3, 3.8, 1.2];
const TNAME = ['Ocean', 'Morze', 'Wybrzeże', 'Równina', 'Las', 'Wzgórza', 'Góry', 'Szczyty', 'Step'];
const TCOL = [[0, 0, 0], [0, 0, 0], [178, 166, 126], [116, 126, 84], [66, 84, 56], [126, 116, 88], [118, 112, 104], [214, 217, 216], [170, 150, 106]];
const BLD = {
  city: { n: 'Miasto', ic: 'city', c: 1400, g: 1.45, k: '1', d: '+2500 do limitu wojska, szybszy przyrost, +3 złota/s' },
  factory: { n: 'Fabryka', ic: 'factory', c: 1100, g: 1.4, k: '2', d: '+8 złota/s' },
  fort: { n: 'Bunkier', ic: 'fort', c: 800, g: 1.25, k: '3', d: 'W promieniu 9 pól wróg płaci 2,2× więcej za ziemię' },
  port: { n: 'Port', ic: 'port', c: 1000, g: 1.35, k: '4', d: '+5 złota/s i szybsze okręty. Tylko na wybrzeżu' },
  silo: { n: 'Silos', ic: 'silo', c: 3500, g: 1.5, k: '5', d: 'Wyrzutnia rakiet i bomb. Bez niej nie odpalisz broni' },
  sam: { n: 'Tarcza', ic: 'sam', c: 2400, g: 1.4, k: '6', d: 'Obrona przeciwrakietowa w promieniu 32 pól' },
  bank: { n: 'Bank', ic: 'bank', c: 4000, g: 1.45, k: '9', d: 'Pożyczasz złoto innym państwom. Oddają 2× tyle, gdy zażądasz zwrotu, a kto nie ma czym, oddaje połowę ziemi z budynkami. Każdy bank to 3 pożyczki naraz' },
  plant: { n: 'Elektrownia', ic: 'plant', c: 3000, g: 1.4, k: '8', d: 'Pierwsza zasila twój kraj (+15% dochodu). Każda kolejna sprzedaje prąd 2 sąsiadom: płacą ci złotem, przy sankcjach lub wojnie 2× więcej' },
  airport: { n: 'Lotnisko', ic: 'airport', c: 5000, g: 1.5, k: '7', d: 'Baza 5 bombowców do nalotów (klawisz P). Rakiety, salwy i szpiedzy go nie zniszczą, tylko atomówka i bomba H' },
};
const WPN = {
  ship: { n: 'Okręt', ic: 'warship', c: 1800, R: 2, v: 1, k: 'J', p: 0, free: true, isl: true, d: 'Okręt wojenny wypływa z twojego najbliższego portu na wskazane morze i tam czeka na patrolu. Ostrzeliwuje wrogie okręty i desanty, które przepływają obok, a wrogie porty w zasięgu są zablokowane. Ulepszysz go w technologiach (Flota)' },
  fleet: { n: 'Flota', ic: 'fleet', c: 0, R: 2, v: 1, k: 'F', p: 0, free: true, isl: true, d: 'Wskaż morze: wszystkie twoje okręty płyną tam i patrolują. Aby wysłać jeden okręt, kliknij go, a potem kliknij morze' },
  para: { n: 'Desant', noIsl: true, ic: 'para', c: 1200, R: 5, v: 55, k: 'B', p: 0, free: true, d: 'Samolot zrzuca 25% twojego wojska w dowolne miejsce, także za morzem. Nie potrzeba silosu ani granicy' },
  missile: { n: 'Rakieta', ic: 'missile', c: 900, R: 4, v: 70, k: 'Z', p: .6, d: 'Niszczy budynki i wojsko w promieniu 4 pól' },
  salvo: { n: 'Salwa', ic: 'salvo', c: 4500, R: 4, v: 70, k: 'R', p: .6, d: '5 rakiet naraz w różne miasta wskazanego państwa, bez sankcji świata. Skrót: przeciągnij ze swojej ziemi na wroga. Boty też jej używają, zwłaszcza w odwecie' },
  raid: { n: 'Nalot', ic: 'bomber', c: 2500, R: 3, v: 34, k: 'P', p: 0, free: true, d: '5 bombowców z lotniska niszczy fabryki, porty, silosy, miasta i inne budynki wskazanego państwa. Bez sankcji świata. Tarcze mogą zestrzelić część maszyn. Boty z lotniskiem też robią naloty' },
  nuke: { n: 'Atomówka', ic: 'nuke', c: 7000, R: 13, v: 42, k: 'X', p: .42, d: 'Wypala ziemię w promieniu 13 pól. Świat odpowie sankcjami' },
  hbomb: { n: 'Bomba H', ic: 'hbomb', c: 18000, R: 24, v: 32, k: 'C', p: .28, d: 'Bomba wodorowa, promień 24 pól. Ostateczny argument' },
  starve: { n: 'Głodowa', ic: 'starve', c: 20000, R: 9, v: 60, k: 'G', p: 0, free: true, d: 'Bomba głodowa: trafione państwo traci połowę wojska. Ziemia i budynki zostają. Ma ją tylko gracz, nie potrzeba silosu' },
  emb: { n: 'Ambasada', ic: 'embassy', c: 2000, R: 2, v: 1, k: 'H', p: 0, free: true, d: 'Wskaż dowolne obce państwo. Ambasada stale poprawia relacje, podnosi twoje poparcie w tym kraju i wzmacnia propagandę o 40%. Państwo chętniej zgadza się na zebraniach i samo proponuje sojusz. Każda kolejna jest droższa. Atak na ten kraj zamyka ambasadę' },
  prop: { n: 'Propaganda', ic: 'prop', c: 1500, R: 7, v: 1, k: 'O', p: 0, free: true, d: 'Wskaż sąsiednie państwo: rośnie tam poparcie dla ciebie. Przy 100% przygraniczne ziemie razem z miastami ogłaszają niepodległość i przyłączają się do ciebie. Wojny, bomby i sankcje obniżają morale celu i przyspieszają sprawę' },
  omega: { n: 'Omega', ic: 'omega', c: 0, R: 7, v: 75, k: 'V', p: 0, secret: true, d: 'Tajna broń (kod 2137): całkowicie usuwa trafione państwo. Jego ziemia staje się wolna, bez sankcji' },
};
const FORT_R = 9, SAM_R = 32, MOBIL_CD = 12;
const RES = { oil: { n: 'Złoże ropy', ic: 'oil', col: '#e0b04a', d: '+12 złota/s dla właściciela' }, food: { n: 'Żyzne ziemie', ic: 'wheat', col: '#7fcf6a', d: '+15% przyrostu wojska dla właściciela' } };
const TECH = {
  army: { n: 'Armia', ic: 'troops', lv: ['+15% przyrostu i limitu wojska, ataki tańsze o 8%', '+30% przyrostu i limitu, ataki tańsze o 16%', '+45% przyrostu i limitu, ataki tańsze o 24%'] },
  econ: { n: 'Gospodarka', ic: 'gold', lv: ['+20% dochodu', '+40% dochodu', '+60% dochodu'] },
  def: { n: 'Obrona', ic: 'fort', lv: ['Wróg płaci o 20% więcej za twoją ziemię', 'o 40% więcej', 'o 60% więcej'] },
  nav: { n: 'Flota', ic: 'warship', isl: true, lv: ['Okręty: +35% siły ognia i pancerza, zasięg +1', '+70% siły i pancerza, zasięg +2', '+105% siły i pancerza, zasięg +3, szybsze okręty'] },
  log: { n: 'Logistyka', ic: 'boat', lv: ['Wolna ziemia tańsza o 20%, szybsze okręty', 'tańsza o 35%, okręty +40%', 'tańsza o 50%, okręty +60%'] }
};
const TECH_C = [2500, 7000, 16000];
const tl = (n, k) => { if (!n.isP || !S) return 0; const T = n.id === S.pid ? S.tech : S.per && S.per[n.id] ? S.per[n.id].tech : null; return T ? T[k] || 0 : 0; };
const DIFFS = { easy: { n: 'Łatwy', g: .75, ai: .6, th: 1.8, pb: -1.2, grace: 420, pg: 1.6, pd: 1.7, win: .5, nukeP: false, pl: .2, pf: 1.5 }, norm: { n: 'Normalny', g: .9, ai: .9, th: 1.3, pb: -.4, grace: 260, pg: 1.35, pd: 1.5, win: .55, nukeP: true, pl: .5, pf: 1.25 }, hard: { n: 'Trudny', g: 1.12, ai: 1.2, th: 1, pb: .3, grace: 100, pg: 1, pd: 1, win: .7, nukeP: true, pl: 1, pf: 1.05 }, brut: { n: 'Brutalny', g: 1.3, ai: 1.45, th: .75, pb: .6, grace: 40, pg: 1, pd: 1, win: .7, nukeP: true, pl: 1, pf: 1.05 } };
const winShare = () => (DIFFS[CFG.diff] || DIFFS.norm).win;
const MAPT = { cont: { n: 'Kontynenty', f: 2.3, fall: .6, land: .46 }, arch: { n: 'Archipelag', f: 3.7, fall: .35, land: .34 }, pang: { n: 'Pangea', f: 1.9, fall: 0, land: .6 }, isl: { n: 'Wyspy', f: 3, fall: 0, land: .3, hide: true } };
const GMS = { cls: { n: 'Klasyczny' }, isl: { n: 'Wyspy' } };
const mapKind = () => (MP.on ? CFG.map : CFG.gm === 'isl' ? 'isl' : CFG.map);
const SIZES = { s: { n: 'Mały', w: 360, h: 210 }, m: { n: 'Średni', w: 480, h: 280 }, l: { n: 'Duży', w: 640, h: 372 } };
const PERS = {
  aggr: { n: 'Agresor', atk: .55, res: .22, nuke: .45 },
  def: { n: 'Obrońca', atk: .32, res: .5, nuke: .08 },
  trade: { n: 'Kupiec', atk: .36, res: .42, nuke: .05 },
  hawk: { n: 'Jastrząb', atk: .45, res: .3, nuke: 1 },
  opp: { n: 'Oportunista', atk: .46, res: .34, nuke: .25 },
};
const NAMES = ['Valdoria', 'Arvenia', 'Draxis', 'Selvania', 'Tarsis', 'Merenia', 'Azhar', 'Kordania', 'Vestria', 'Northeim', 'Lunaria', 'Brevonia', 'Calderra', 'Kestria', 'Morvania', 'Ardenna', 'Ravena', 'Solvaria', 'Zarkand', 'Elmira', 'Garnavia', 'Halvoria', 'Iskaria', 'Kaltheim', 'Luvonia', 'Myrtania', 'Novaris', 'Orvelle', 'Quarren', 'Severia', 'Tavaria', 'Ulmenia', 'Varkos', 'Wendria', 'Zemora', 'Bellmora', 'Corvane', 'Dunmora', 'Estrava'];
const GOVS = ['Republika', 'Federacja', 'Królestwo', 'Imperium', 'Konfederacja', 'Dominium', 'Unia', 'Sułtanat', 'Związek', 'Księstwo', 'Protektorat', 'Wspólnota', 'Junta wojskowa', 'Hegemonia'];
const NCOL = ['#c8423b', '#3a73d0', '#d6a12a', '#2f9c6a', '#8e4fb3', '#e07b39', '#22a3b5', '#c24f80', '#6f8f2a', '#5a67c4', '#b3622a', '#43a3e3', '#9c4a3a', '#86b84a', '#cf5aa0', '#4fb8ad', '#a69a2a', '#7b5ac6', '#e86b5a', '#2a8a80', '#8d6e63', '#b8c43a', '#5d8aa8', '#e3828a', '#7a9e9f', '#c9a37a', '#9a3f6b', '#3f6b9a', '#d07070', '#6aa06a', '#a080c0', '#c0a050', '#50a0c0'];
const PCOL = ['#3a73d0', '#c8423b', '#2f9c6a', '#d6a12a', '#8e4fb3', '#22a3b5', '#e07b39', '#e8e4da'];

/* ---------------- szum i generator mapy ---------------- */
const r1 = v => Math.round(v * 10) / 10;
function makeNoise(seed) {
  const r = mulberry32(seed >>> 0), p = new Uint16Array(512), perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const gx = new Float32Array(256), gy = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const a = r() * TAU; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
    const h00 = p[p[X] + Y], h10 = p[p[X + 1] + Y], h01 = p[p[X] + Y + 1], h11 = p[p[X + 1] + Y + 1];
    const n00 = gx[h00] * xf + gy[h00] * yf, n10 = gx[h10] * (xf - 1) + gy[h10] * yf;
    const n01 = gx[h01] * xf + gy[h01] * (yf - 1), n11 = gx[h11] * (xf - 1) + gy[h11] * (yf - 1);
    const a = n00 + (n10 - n00) * u, b = n01 + (n11 - n01) * u; return a + (b - a) * v;
  };
}
const fbm = (f, x, y, o) => { let s = 0, a = 1, t = 0; for (let i = 0; i < o; i++) { s += a * f(x, y); t += a; a *= .5; x *= 2.03; y *= 2.03; } return s / t; };

function genMap(W, H, type, seed, nIsl = 16) {
  const N = W * H, cfg = MAPT[type], isl = type === 'isl';
  let ISC = null;
  if (isl) { // tryb Wyspy: każde państwo dostaje własną wyspę podobnej wielkości
    let sd = (Math.abs(seed | 0) % 2147483646) + 1; const rr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const n = Math.max(4, nIsl), cols = Math.max(2, Math.round(Math.sqrt(n * W / H))), rows = Math.ceil(n / cols);
    const cw = (W - 12) / cols, ch = (H - 12) / rows, r0 = Math.min(cw, ch) * .4;
    const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
    for (let k = cells.length - 1; k > 0; k--) { const j = Math.floor(rr() * (k + 1)); [cells[k], cells[j]] = [cells[j], cells[k]]; }
    const part = (x, y, r) => { const a = rr() * Math.PI, e = .7 + rr() * .75; return { x, y, r, c: Math.cos(a), s: Math.sin(a), e }; };
    ISC = cells.slice(0, n).map(([c, r]) => { // różne wielkości i kształty: półwyspy, zatoki, wydłużone wyspy
      const x = 6 + (c + .5) * cw + (rr() - .5) * cw * .3, y = 6 + (r + .5) * ch + (rr() - .5) * ch * .3, R = r0 * (.62 + rr() * .5);
      const cs = [part(x, y, R)], nl = Math.floor(rr() * 3.2);
      for (let k = 0; k < nl; k++) { const an = rr() * TAU, d = R * (.45 + rr() * .45); cs.push(part(x + Math.cos(an) * d, y + Math.sin(an) * d, R * (.35 + rr() * .35))); }
      return { x, y, r: R, big: true, cs };
    });
    for (let t = 0, want = Math.round(n * .8); t < 400 && ISC.length < n + want; t++) { // małe niczyje wysepki
      const r = r0 * (.18 + rr() * .2), x = 10 + rr() * (W - 20), y = 10 + rr() * (H - 20);
      if (ISC.every(g => Math.hypot(g.x - x, g.y - y) > g.r * (g.big ? 1.45 : 1) + r + 14)) ISC.push({ x, y, r, big: false, cs: [part(x, y, r)] });
    }
    ISC.R0 = r0;
  }
  const n1 = makeNoise(seed), n2 = makeNoise(seed + 1013), n3 = makeNoise(seed + 2027), n4 = makeNoise(seed + 3041), n5 = makeNoise(seed + 4057), n6 = makeNoise(seed + 5077);
  const e = new Float32Array(N), m = new Float32Array(N), sc = 1 / 280;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const sx = x * sc * 280 / H, sy = y * sc * 280 / H, i = y * W + x;
    const wx = fbm(n2, sx * 1.3, sy * 1.3, 3), wy = fbm(n3, sx * 1.3 + 7.3, sy * 1.3 + 2.1, 3);
    let v;
    if (isl) {
      const R0 = ISC.R0, qx = x + fbm(n2, sx * 5, sy * 5, 3) * R0 * .7, qy = y + fbm(n3, sx * 5 + 3.3, sy * 5 + 1.7, 3) * R0 * .7;
      let d1 = 1e9, d2 = 1e9;
      for (const g of ISC) {
        let gd = 1e9;
        for (const c of g.cs) { const dx = qx - c.x, dy = qy - c.y, u = dx * c.c + dy * c.s, w = -dx * c.s + dy * c.c, d = Math.hypot(u / c.e, w * c.e) / c.r * R0; if (d < gd) gd = d; }
        if (gd < d1) { d2 = d1; d1 = gd; } else if (gd < d2) d2 = gd;
      }
      // kanał między wyspami: min. ~12 pól wody
      v = Math.min(1 - d1 / R0, (d2 - d1 - 12) / R0) * .42 + fbm(n1, sx * 9, sy * 9, 4) * .08;
      e[i] = v; m[i] = fbm(n4, sx * 3.4, sy * 3.4, 4) + fbm(n6, sx * 9, sy * 9, 2) * .25;
      continue;
    }
    v = fbm(n1, sx * cfg.f + wx * 1.5, sy * cfg.f + wy * 1.5, 6);
    const rg = 1 - Math.abs(fbm(n5, sx * cfg.f * 1.7 + 3.1, sy * cfg.f * 1.7 + .7, 4)) * 2.2;
    if (rg > .4) v += (rg - .4) * .3 * clamp(v * 6 + .6, 0, 1);
    const dx = (x / W - .5) * 2, dy = (y / H - .5) * 2;
    if (type === 'pang') { const d = Math.hypot(dx * .95, dy); v += .3 * (1 - d) - .3 * Math.max(0, d - .8); }
    else { const d = Math.max(Math.abs(dx), Math.abs(dy)); v -= cfg.fall * d * d * d * d; }
    e[i] = v; m[i] = fbm(n4, sx * 3.4, sy * 3.4, 4) + fbm(n6, sx * 9, sy * 9, 2) * .25;
  }
  const srt = Float32Array.from(e).sort();
  const sea = isl ? 0 : srt[Math.floor(N * (1 - cfg.land))];
  const land = new Uint8Array(N);
  for (let i = 0; i < N; i++) land[i] = e[i] >= sea ? 1 : 0;
  for (let x = 0; x < W; x++) { land[x] = 0; land[N - 1 - x] = 0; }
  for (let y = 0; y < H; y++) { land[y * W] = 0; land[y * W + W - 1] = 0; }
  // sprzątanie małych wysp i jezior
  const vis = new Uint8Array(N), q = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (vis[s]) continue;
    const L = land[s]; let qh = 0, qt = 0, edge = false; q[qt++] = s; vis[s] = 1;
    while (qh < qt) {
      const c = q[qh++], x = c % W, y = (c / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
      if (x > 0 && !vis[c - 1] && land[c - 1] === L) { vis[c - 1] = 1; q[qt++] = c - 1; }
      if (x < W - 1 && !vis[c + 1] && land[c + 1] === L) { vis[c + 1] = 1; q[qt++] = c + 1; }
      if (y > 0 && !vis[c - W] && land[c - W] === L) { vis[c - W] = 1; q[qt++] = c - W; }
      if (y < H - 1 && !vis[c + W] && land[c + W] === L) { vis[c + W] = 1; q[qt++] = c + W; }
    }
    if (L && qt < 60) for (let k = 0; k < qt; k++) { land[q[k]] = 0; e[q[k]] = Math.min(e[q[k]], sea - .01); }
    else if (!L && qt < 30 && !edge) for (let k = 0; k < qt; k++) { land[q[k]] = 1; e[q[k]] = Math.max(e[q[k]], sea + .004); }
  }
  // progi wysokości wg percentyli lądu
  const le = []; for (let i = 0; i < N; i++) if (land[i]) le.push(e[i]);
  le.sort((a, b) => a - b);
  const pc = p => le[Math.min(le.length - 1, Math.floor(le.length * p))];
  const tSnow = pc(.985), tMount = pc(.93), tHill = pc(.8), tLow = pc(.12);
  const terr = new Uint8Array(N), isCoast = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (!land[i]) { terr[i] = e[i] < sea - .06 ? T_DEEP : T_SHAL; continue; }
    const v = e[i], mo = m[i];
    terr[i] = v >= tSnow ? T_SNOW : v >= tMount ? T_MOUNT : v >= tHill ? T_HILL : mo > .09 ? T_FOREST : mo < -.19 ? T_DESERT : T_PLAIN;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!land[i]) continue;
    if ((x > 0 && !land[i - 1]) || (x < W - 1 && !land[i + 1]) || (y > 0 && !land[i - W]) || (y < H - 1 && !land[i + W])) {
      isCoast[i] = 1;
      if (e[i] < tLow && terr[i] !== T_FOREST) terr[i] = T_BEACH;
    }
  }
  // cieniowanie rzeźby
  const sh = new Float32Array(N); let s2 = 0, cnt = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x; if (!land[i]) continue;
    const g = (e[i - W - 1] - e[i + W + 1]) + .5 * (e[i - 1] - e[i + 1]) + .5 * (e[i - W] - e[i + W]);
    sh[i] = g; s2 += g * g; cnt++;
  }
  const sd = Math.sqrt(s2 / Math.max(1, cnt)) || 1;
  const sq = new Uint8Array(N), lpk = new Uint32Array(N), wpk = new Uint32Array(N);
  const landIdx = [], coastIdx = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (land[i]) {
      landIdx.push(i); if (isCoast[i]) coastIdx.push(i);
      const s = clamp(Math.round((.5 + .27 * sh[i] / sd) * 15), 0, 15); sq[i] = s;
      const tc = TCOL[terr[i]], vr = m[i] * 16, k = .74 + .5 * s / 15;
      lpk[i] = pack((tc[0] + vr) * k, (tc[1] + vr) * k, (tc[2] + vr * .6) * k);
    } else {
      const d = Math.pow(clamp((sea - e[i]) / .2, 0, 1), .6);
      let coast = 0;
      if ((x > 0 && land[i - 1]) || (x < W - 1 && land[i + 1]) || (y > 0 && land[i - W]) || (y < H - 1 && land[i + W])) coast = 1;
      const nz = m[i] * 5;
      wpk[i] = pack(36 + (11 - 36) * d + coast * 16 + nz, 84 + (32 - 84) * d + coast * 18 + nz, 98 + (46 - 98) * d + coast * 16 + nz);
    }
  }
  const mass = new Int32Array(N).fill(-1), msz = [];
  for (const s0 of landIdx) {
    if (mass[s0] >= 0) continue;
    const id = msz.length; let qh = 0, qt = 0; q[qt++] = s0; mass[s0] = id;
    while (qh < qt) {
      const c = q[qh++], x = c % W, y = (c / W) | 0;
      if (x > 0 && land[c - 1] && mass[c - 1] < 0) { mass[c - 1] = id; q[qt++] = c - 1; }
      if (x < W - 1 && land[c + 1] && mass[c + 1] < 0) { mass[c + 1] = id; q[qt++] = c + 1; }
      if (y > 0 && land[c - W] && mass[c - W] < 0) { mass[c - W] = id; q[qt++] = c - W; }
      if (y < H - 1 && land[c + W] && mass[c + W] < 0) { mass[c + W] = id; q[qt++] = c + W; }
    }
    msz.push(qt);
  }
  let isles = null;
  if (isl) { // środek każdej wyspy: najbliższe pole bez gór
    isles = []; const seen = new Set();
    for (const c of ISC) {
      if (!c.big) continue;
      let bi = -1, bd = 1e9;
      for (let y = Math.max(1, Math.floor(c.y - c.r)); y <= Math.min(H - 2, Math.ceil(c.y + c.r)); y++) for (let x = Math.max(1, Math.floor(c.x - c.r)); x <= Math.min(W - 2, Math.ceil(c.x + c.r)); x++) {
        const i = y * W + x; if (!land[i] || terr[i] === T_MOUNT || terr[i] === T_SNOW || msz[mass[i]] < 150) continue;
        const d = (x - c.x) ** 2 + (y - c.y) ** 2; if (d < bd) { bd = d; bi = i; }
      }
      if (bi >= 0 && !seen.has(mass[bi])) { seen.add(mass[bi]); isles.push({ i: bi, m: mass[bi] }); }
    }
  }
  return { W, H, N, terr, sq, lpk, wpk, isCoast, mass, msz, isles, landIdx: Int32Array.from(landIdx), coastIdx: Int32Array.from(coastIdx), land: landIdx.length };
}

/* ---------------- stan ---------------- */
let G = null, S = null, CFG = null, SHM = null, shmStamp = 0;
/* multiplayer: h = gospodarz liczy symulację, c = klient tylko rysuje i wysyła rozkazy */
const MP = { isl: false, fog: false, on: false, h: false, c: false, me: 1, mode: 'coop', quick: false, dc: [], cbs: new Map(), cbN: 0, ev: new Map(), uid: 0, lost: new Set(), wcId: 0, tk: 0 };
const PERK = ['pw', 'bank', 'tech', 'st', 'spies', 'auto', 'spyNews', 'sancNews', 'joinNews'];
const REM = () => MP.h && S.pid !== MP.me; // host liczy coś w imieniu innego gracza
function humans() { const r = []; if (S) for (let k = 1; k < S.NN; k++) if (S.nat[k] && S.nat[k].isP) r.push(k); return r; }
function asP(id, fn) { // chwilowo patrzymy oczami innego gracza (jego skarb, technologie, wiadomości)
  if (id === S.pid || !S.per || !S.per[id]) return fn();
  const prev = S.pid, cur = S.per[prev] || (S.per[prev] = {}), q = S.per[id];
  for (const k of PERK) cur[k] = S[k];
  S.pid = id; for (const k of PERK) S[k] = q[k];
  try { return fn(); } finally { for (const k of PERK) q[k] = S[k]; S.pid = prev; for (const k of PERK) S[k] = cur[k]; }
}
function onP(id, fn) { if (!S || !(id > 0) || !S.nat[id] || !S.nat[id].isP) return; if (id === S.pid) return fn(); if (MP.h) return asP(id, fn); }
function forHum(fn) { if (!MP.h) return fn(); for (const h of humans()) asP(h, fn); }
function logAll(...a) { forHum(() => log(...a)); }
function camAct(x, y) { const f = () => camTo(x, y); f.ui = ['cam', x, y]; return f; }
let IMG = null, PX = null, VIS = null, PREV = null, BQ = null, bfsStamp = 0;
const mc = document.createElement('canvas'), mctx = mc.getContext('2d');
// skażenie: maska (komórki) + ekranowa warstwa z ukośnym kreskowaniem
const rc = document.createElement('canvas'), rctx = rc.getContext('2d'), tcv = document.createElement('canvas'), tctx = tcv.getContext('2d');
let RIMG = null, RPX = null, radDrawn = false, STRIPE = null, STRIPE_P = 0;
const cv = $('cv'), ctx = cv.getContext('2d');
let VW = 0, VH = 0, DPR = 1;
const cam = { x: 0, y: 0, z: 1, fit: 1 };
let OX = 0, OY = 0;

const FOGS = { off: { n: 'Wyłączona' }, on: { n: 'Włączona' } };
function defCfg() { return { gm: 'cls', mpGm: 'cls', fog: 'off', mpFog: 'off', mpMode: 'coop', name: 'Nowa Republika', col: PCOL[0], bots: 14, diff: 'norm', map: 'cont', size: 'm', seed: 10000 + ri(89999), herb: defHerb() }; }
function loadCfg() {
  const d = defCfg();
  try { const s = JSON.parse(localStorage.getItem('hegemon.cfg') || 'null'); if (s && typeof s === 'object') for (const k in d) if (k in s && typeof s[k] === typeof d[k]) d[k] = s[k]; } catch (e) { }
  if (!GMS[d.gm]) d.gm = 'cls'; if (!GMS[d.mpGm]) d.mpGm = 'cls'; if (d.map === 'isl') d.map = 'cont';
  if (!FOGS[d.fog]) d.fog = 'off'; if (!FOGS[d.mpFog]) d.mpFog = 'off';
  if (!DIFFS[d.diff]) d.diff = 'norm'; if (!MAPT[d.map]) d.map = 'cont'; if (!SIZES[d.size]) d.size = 'm';
  d.bots = clamp(d.bots | 0, 3, 30); d.seed = clamp(d.seed | 0, 1, 9999999); d.herb = fixHerb(d.herb);
  return d;
}
function saveCfg() { try { localStorage.setItem('hegemon.cfg', JSON.stringify(CFG)); } catch (e) { } }

function setupMap() {
  const sz = SIZES[CFG.size];
  G = genMap(sz.w, sz.h, mapKind(), CFG.seed, (CFG.bots | 0) + 5);
  SHM = new Uint32Array(G.N); shmStamp = 0;
  { const e = $('spawnTx'); if (e) e.textContent = G.isles ? 'Kliknij wolną wyspę. Każde państwo ma własną wyspę, a wojna toczy się na morzu: zbuduj port i flotę.' : 'Kliknij ląd z dala od innych państw. Równiny i wybrzeża rosną najszybciej.'; }
  mc.width = G.W; mc.height = G.H;
  IMG = mctx.createImageData(G.W, G.H); PX = new Uint32Array(IMG.data.buffer);
  rc.width = G.W; rc.height = G.H; RIMG = rctx.createImageData(G.W, G.H); RPX = new Uint32Array(RIMG.data.buffer); radDrawn = true;
  VIS = new Uint32Array(G.N); PREV = new Int32Array(G.N); BQ = new Int32Array(G.N); bfsStamp = 0;
  fitCam();
}
function blankState() {
  const N = G.N;
  S = {
    phase: 'menu', owner: new Uint8Array(N), rad: new Float32Array(N), dist: new Uint16Array(N),
    nat: [null], NN: 1, attacks: [], boats: [], missiles: [], salvoQ: [], planes: [], wc: newWc(), pw: { cust: [], cd: 60, req: null }, bank: { loans: [], cd: 50, req: null }, won: [], emb: [], ships: [], shipId: 0, shipSel: 0, wonPre: null, nextWon: WON_T, spyNews: mkSpyNews(), sancNews: { on: [], off: [] }, joinNews: new Map(), fx: [], bld: [], bAt: new Map(),
    tech: { army: 0, econ: 0, def: 0, log: 0, nav: 0 }, time: 0, t1: 0, t5: 0, tension: 0, speed: 1, paused: false, dirty: true, bDirty: false, pid: 1, hov: 0, sel: 0, mode: null,
    adj: new Float32Array(1), coast: new Float32Array(1), rel: new Float32Array(1), base: new Float32Array(1), ally: new Uint8Array(1), sanc: new Uint8Array(1),
    land: G.land, flash: 0, shake: 0, radAny: false, over: false, watch: false, minD: 20,
    st: { nukes: 0, kills: 0, peak: 0, peakT: 0, built: 0, start: 0 },
  };
}
function mkNation(id, name, col, isP, pers) {
  const n = {
    id, name, col, rgb: hex2rgb(col), isP, pers, gov: pick(GOVS), alive: true, troops: 900, gold: 650, cells: 0, maxT: 1500,
    bb: { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }, cap: -1, lx: 0, ly: 0, lr: 0, dx: null, dy: 0,
    cnt: { city: 0, factory: 0, fort: 0, port: 0, silo: 0, sam: 0, airport: 0, plant: 0, bank: 0 }, forts: [], cities: [], smul: 1, sancBy: 0, sancOut: 0,
    nextThink: 1 + rnd() * 2, nextDip: 3 + rnd() * 3, nukes: 0, lastNuke: -1e9, boats: 0, growth: 0, income: 0,
    herb: isP ? { ...CFG.herb } : randHerb(col), offerCd: 0, pending: false, vas: 0, loy: 70, ord: null, trib: 0, demCd: 0, seaCd: 0, warT: -1e9, mobCd: 0, killer: 0, deadAt: 0, peak: 0, lastAtkBy: 0,
  };
  buildLut(n);
  return n;
}
const REB_N = 3; // uśpione miejsca na państwa rebeliantów
function mkDorm(id) { const n = mkNation(id, '—', '#8a8f98', false, 'def'); n.alive = false; n.dorm = true; n.troops = 0; n.gold = 0; return n; }
function buildLut(n) {
  const L = new Uint32Array(144), B = new Uint32Array(144), Hh = new Uint32Array(144);
  const [r0, g0, b0] = n.rgb, lc = n.vas && S.nat[n.vas] ? S.nat[n.vas].rgb.map(v => Math.min(255, v * .9 + 60)) : null; // wasal: granice w barwie zwierzchnika
  for (let t = 2; t < 9; t++) for (let s = 0; s < 16; s++) {
    const tc = TCOL[t], k = .8 + .38 * s / 15, j = t * 16 + s;
    const r = (r0 * .82 + tc[0] * .18) * k, g = (g0 * .82 + tc[1] * .18) * k, b = (b0 * .82 + tc[2] * .18) * k;
    L[j] = pack(r, g, b); Hh[j] = pack(r * 1.13 + 16, g * 1.13 + 16, b * 1.13 + 16);
    B[j] = lc ? pack(lc[0], lc[1], lc[2]) : pack(r0 * .52, g0 * .52, b0 * .52);
  }
  n.L = L; n.B = B; n.H = Hh;
}
const SELC = pack(245, 245, 238);
const nm = n => `<b style="color:${n.col}">${esc(n.name)}</b>`;
const light = (c, k = .35) => { const [r, g, b] = hex2rgb(c); return `rgb(${(r + (255 - r) * k) | 0},${(g + (255 - g) * k) | 0},${(b + (255 - b) * k) | 0})`; };
const P = () => S.nat[S.pid];
const HUM = id => id > 0 && !!S.nat[id] && S.nat[id].isP;
const rel = (a, b) => S.rel[a * S.NN + b];
function addRel(a, b, d) { if (!a || !b || a === b) return; const NN = S.NN; const v = clamp(S.rel[a * NN + b] + d, -100, 100); S.rel[a * NN + b] = v; S.rel[b * NN + a] = v; }
const lord = a => S.nat[a].vas || a;
// wasal dzieli sojusze zwierzchnika: jest po stronie jego, jego sojuszników i pozostałych wasali
const isAllied = (a, b) => { if (!(a > 0 && b > 0) || a === b) return false; const p = lord(a), q = lord(b); return p === q || S.ally[p * S.NN + q] === 1; };
const isVassal = id => id > 0 && S.nat[id].vas === S.pid;
// gracz może zająć ziemię własnego wasala; wasal się wtedy nie broni
const ownVassal = (a, t) => a > 0 && t > 0 && !!S.nat[a] && S.nat[a].isP && S.nat[t].vas === a;
const vasTaken = id => S.attacks.some(k => k.t === id && ownVassal(k.a, id));
const vassalsOf = id => S.nat.filter(n => n && n.alive && n.vas === id);
const vassals = () => vassalsOf(S.pid);
const allyCount = a => { let c = 0; for (let m = 1; m < S.NN; m++) if (m !== a && S.ally[a * S.NN + m] && S.nat[m].alive) c++; return c; };
function endBlocWars(id = 0) { for (let j = S.attacks.length - 1; j >= 0; j--) { const k = S.attacks[j]; if (k && k.t && isAllied(k.a, k.t) && (k.t === id || !ownVassal(k.a, k.t))) endAttack(k, j); } }
const sancOn = (a, b) => S.sanc[a * S.NN + b] === 1;

/* ---------------- własność komórek, budynki ---------------- */
let quietB = false; // wcielenie wasala: bez meldunku o każdym budynku
function setOwner(i, a, keepB = false) {
  const o = S.owner[i]; if (o === a) return;
  if (o > 0) S.nat[o].cells--;
  S.owner[i] = a; if (MP.h) MP.dc.push(i);
  if (a > 0) {
    const n = S.nat[a]; n.cells++;
    const x = i % G.W, y = (i / G.W) | 0, b = n.bb;
    if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
  }
  const bd = S.bAt.get(i);
  if (bd) {
    if (a > 0) {
      bd.owner = a;
      if (quietB || (o > 0 && ownVassal(a, o))) { /* cicho: wcielenie lub przejęcie wasala */ }
      else { if (HUM(a)) onP(a, () => log('Zdobywasz budynki', 'good', 'city', null, 6)); if (HUM(o)) onP(o, () => log('Tracisz budynki', 'bad', 'city', null, 6)); }
    } else if (keepB) { bd.owner = 0; bd.cd = 0; } else destroyB(bd);
    S.bDirty = true;
  }
  S.dirty = true;
}
function destroyB(b) { S.bAt.delete(b.i); const k = S.bld.indexOf(b); if (k >= 0) S.bld.splice(k, 1); S.bDirty = true; }
function recount() {
  for (let k = 1; k < S.NN; k++) { const n = S.nat[k]; for (const t in n.cnt) n.cnt[t] = 0; n.forts = []; n.cities = []; }
  for (const b of S.bld) { if (!b.owner) continue; const n = S.nat[b.owner]; n.cnt[b.type]++; if (b.type === 'fort') n.forts.push(b); else if (b.type === 'city') n.cities.push(b); }
  S.bDirty = false;
}
const bcost = (n, t) => Math.round(BLD[t].c * Math.pow(BLD[t].g, n.cnt[t]));
function canPlace(i, nid, type) {
  if (i < 0 || i >= G.N || G.terr[i] < 2 || S.owner[i] !== nid) return false;
  if (type === 'port' && !G.isCoast[i]) return false;
  const W = G.W, x = i % W, y = (i / W) | 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= G.H) continue;
    if (S.bAt.has(yy * W + xx)) return false;
  }
  return true;
}
function snapPlace(i, nid, type) {
  if (canPlace(i, nid, type)) return i;
  const W = G.W, x = i % W, y = (i / W) | 0, R = type === 'port' ? 8 : 5;
  let best = -1, bd = 1e9;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= G.H) continue;
    const d = dx * dx + dy * dy; if (d < bd && canPlace(yy * W + xx, nid, type)) { bd = d; best = yy * W + xx; }
  }
  return best;
}
function build(nid, type, i) {
  const n = S.nat[nid], c = bcost(n, type);
  if (n.gold < c || !canPlace(i, nid, type)) return false;
  n.gold -= c;
  const b = { type, owner: nid, i, x: i % G.W, y: (i / G.W) | 0, cd: 0, t: S.time };
  S.bld.push(b); S.bAt.set(i, b); recount();
  if (HUM(nid)) onP(nid, () => { S.st.built++; if (type === 'airport' && n.cnt.airport === 1) setTimeout(() => onP(nid, () => hint('Lotnisko gotowe: wybierz Nalot (P) i wskaż wrogie państwo', false, 6000)), 60); if (type === 'silo' && n.cnt.silo === 1 && dragSalvo) setTimeout(() => onP(nid, () => hint('Salwa odblokowana: przeciągnij ze swojej ziemi na wroga, a 5 rakiet poleci na jego miasta', false, 7000)), 60); });
  return true;
}
function fortMul(i, t) {
  const n = S.nat[t], x = i % G.W, y = (i / G.W) | 0;
  for (const f of n.forts) { const dx = f.x - x, dy = f.y - y; if (dx * dx + dy * dy <= FORT_R * FORT_R) return 2.2; }
  if (n.cap >= 0) { const dx = n.cap % G.W - x, dy = ((n.cap / G.W) | 0) - y; if (dx * dx + dy * dy <= 100) return 1.4; }
  for (const c of n.cities) { const dx = c.x - x, dy = c.y - y; if (dx * dx + dy * dy <= 49) return 1.25; }
  return 1;
}

/* ---------------- ataki lądowe ---------------- */
let ATK = 1;
const NB_MUL = [0, 1, 2.2, 4, 6];
const findAttack = (a, t) => S.attacks.find(k => k.a === a && k.t === t) || null;
function adjTo(i, a) {
  const W = G.W, x = i % W, own = S.owner;
  return (x > 0 && own[i - 1] === a) || (x < W - 1 && own[i + 1] === a) || (i >= W && own[i - W] === a) || (i < G.N - W && own[i + W] === a);
}
function buildFrontier(a, t) {
  const W = G.W, H = G.H, own = S.owner, terr = G.terr, b = S.nat[a].bb, F = [], rad = S.rad, avoid = t === 0 && !S.nat[a].isP;
  if (b.x1 < 0) return F;
  const x0 = Math.max(0, b.x0 - 1), x1 = Math.min(W - 1, b.x1 + 1), y0 = Math.max(0, b.y0 - 1), y1 = Math.min(H - 1, b.y1 + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W + x0; x <= x1; x++, i++) {
    if (own[i] !== t || terr[i] < 2 || (avoid && rad[i] > .25)) continue;
    if ((x > 0 && own[i - 1] === a) || (x < W - 1 && own[i + 1] === a) || (y > 0 && own[i - W] === a) || (y < H - 1 && own[i + W] === a)) F.push(i);
  }
  return F;
}
function startAttack(a, t, troops) {
  const A = S.nat[a];
  if (!A || !A.alive || t === a) return false;
  troops = Math.min(troops, A.troops); if (troops < 1) return false;
  if (t > 0) { const T = S.nat[t]; if (!T.alive || (isAllied(a, t) && !ownVassal(a, t))) return false; if (S.wc.truce > S.time && !ownVassal(a, t)) return false; }
  const F = buildFrontier(a, t); if (!F.length) return false;
  A.troops -= troops;
  if (ownVassal(a, t)) S.nat[t].lastAtkBy = a; else if (HUM(a) && t > 0) onP(a, () => markWar(t));
  if (t > 0 && S.nat[t].debtTo) onP(S.nat[t].debtTo, () => debtAlarm(a, t));
  if (t > 0) {
    const rev = findAttack(t, a);
    if (rev) { const m = Math.min(rev.troops, troops); rev.troops -= m; troops -= m; if (troops <= 0) return true; }
  }
  let k = findAttack(a, t);
  if (k) { k.troops += troops; k.F = F; k.set = new Set(F); }
  else {
    k = { id: ATK++, a, t, troops, F, set: new Set(F), start: S.time };
    S.attacks.push(k);
    if (t > 0) { onAggression(a, t); wakeVassals(a); }
  }
  return true;
}
function autoSanc(a, t) {
  if (!(a > 0) || !(t > 0) || a === t) return;
  if (HUM(a)) onP(a, () => autoSanc1(a, t));
  if (HUM(t)) onP(t, () => autoSanc1(a, t));
}
function autoSanc1(a, t) {
  if (!S.pid || a === t || !(a > 0) || !(t > 0)) return;
  const other = a === S.pid ? t : t === S.pid ? a : 0;
  if (!other || !S.nat[other].alive || isAllied(S.pid, other) || sancOn(S.pid, other) || !P().alive) return;
  setSanc(S.pid, other, 1);
  log(`Automatyczne sankcje na ${nm(S.nat[other])}`, 'dip', 'sanction', null, 5);
}
function onAggression(a, t) {
  if (ownVassal(a, t)) return; // przejęcie wasala to sprawa wewnętrzna: bez sankcji i wojny
  autoSanc(a, t);
  if (HUM(a)) onP(a, () => markWar(t));
  addRel(a, t, -14);
  S.nat[t].lastAtkBy = a;
  if (HUM(a)) S.nat[t].hitByP = true;
  for (let m = 1; m < S.NN; m++) if (m !== a && m !== t && isAllied(m, t)) addRel(m, a, -6);
  if (HUM(t)) onP(t, () => log(`${nm(S.nat[a])} atakuje twoje granice`, 'bad', 'attack', null, 9));
}
function stepAttack(k, idx) {
  const A = S.nat[k.a], T = k.t ? S.nat[k.t] : null;
  if (!A.alive || (T && !T.alive)) { endAttack(k, idx); return; }
  const W = G.W, H = G.H, own = S.owner, terr = G.terr, rad = S.rad;
  const F = k.F, NF = [], avoid = !T && !A.isP;
  const calm = ownVassal(k.a, k.t); // wasal oddaje ziemię bez walki, płacisz jak za ziemię niczyją
  const dens = T ? Math.max(1, T.troops / Math.max(1, T.cells)) : 0;
  const cb = T && !calm ? (1 + dens * 1.5) : 1;
  const pressure = clamp(k.troops / (F.length * cb * 2.5 + 1), .2, 2.2);
  const pBase = T && !calm ? .12 : .2, PD = T && T.isP ? DIFFS[CFG.diff].pd * (1 + .2 * tl(T, 'def')) : 1, AC = 1 - .08 * tl(A, 'army'), NC = 1 - [0, .2, .35, .5][tl(A, 'log')];
  for (let j = 0; j < F.length; j++) {
    const i = F[j];
    if (own[i] !== k.t) { k.set.delete(i); continue; }
    const cx = i % W, a = k.a;
    const na = (cx > 0 && own[i - 1] === a) + (cx < W - 1 && own[i + 1] === a) + (i >= W && own[i - W] === a) + (i < G.N - W && own[i + W] === a);
    if (!na) { k.set.delete(i); continue; }
    if (k.troops <= 0) { NF.push(i); continue; }
    const tc = TCOST[terr[i]];
    if (rnd() >= Math.min(.97, pBase * pressure / tc * NB_MUL[na])) { NF.push(i); continue; }
    let cost, loss = 0;
    if (calm) { cost = tc * (1 + rad[i] * 2) * AC; loss = T.troops / Math.max(1, T.cells); }
    else if (T) { const f = fortMul(i, k.t) * (T.isP ? PD : 1) * (blackout(T) ? .7 : 1); cost = tc * cb * f * (1 + rad[i] * 2) * AC; loss = tc * dens * .42 / f; }
    else cost = tc * (1 + rad[i] * 9) * NC;
    if (k.troops < cost) { k.troops = 0; NF.push(i); continue; }
    k.troops -= cost;
    if (T) T.troops = Math.max(0, T.troops - loss);
    k.set.delete(i);
    setOwner(i, k.a);
    const x = i % W, y = (i / W) | 0;
    if (x > 0) { const n = i - 1; if (own[n] === k.t && terr[n] >= 2 && !k.set.has(n) && !(avoid && rad[n] > .25)) { k.set.add(n); NF.push(n); } }
    if (x < W - 1) { const n = i + 1; if (own[n] === k.t && terr[n] >= 2 && !k.set.has(n) && !(avoid && rad[n] > .25)) { k.set.add(n); NF.push(n); } }
    if (y > 0) { const n = i - W; if (own[n] === k.t && terr[n] >= 2 && !k.set.has(n) && !(avoid && rad[n] > .25)) { k.set.add(n); NF.push(n); } }
    if (y < H - 1) { const n = i + W; if (own[n] === k.t && terr[n] >= 2 && !k.set.has(n) && !(avoid && rad[n] > .25)) { k.set.add(n); NF.push(n); } }
    if (T && T.cells <= 0) break;
  }
  k.F = NF;
  if (!NF.length || k.troops < 1 || (T && T.cells <= 0)) endAttack(k, idx);
}
function endAttack(k, idx) {
  const A = S.nat[k.a];
  if (A.alive) A.troops += Math.max(0, k.troops);
  const j = idx != null && S.attacks[idx] === k ? idx : S.attacks.indexOf(k);
  if (j >= 0) S.attacks.splice(j, 1);
}
function retreat(k) { k.troops *= .7; endAttack(k); }
function retreatId(id) { const k = S.attacks.find(q => q.id === id && q.a === S.pid); if (k) retreat(k); }

/* ---------------- desant morski ---------------- */
function markPorts(a) { // woda przy niezablokowanych portach państwa a
  shmStamp++; let any = false; const W = G.W;
  for (const b of S.bld) if (b.owner === a && b.type === 'port' && !portBlocked(b)) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const x = b.x + dx, y = b.y + dy; if (x < 0 || y < 0 || x >= W || y >= G.H) continue;
    const j = y * W + x; if (G.terr[j] < 2) { SHM[j] = shmStamp; any = true; }
  }
  return any;
}
function waterPath(a, L, ports = false) {
  const W = G.W, H = G.H, terr = G.terr, own = S.owner;
  if (ports && !markPorts(a)) return null;
  bfsStamp++; let qh = 0, qt = 0;
  const lx = L % W, ly = (L / W) | 0;
  const seed = j => { if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = -1; BQ[qt++] = j; } };
  if (lx > 0) seed(L - 1); if (lx < W - 1) seed(L + 1); if (ly > 0) seed(L - W); if (ly < H - 1) seed(L + W);
  let end = -1;
  while (qh < qt) {
    const c = BQ[qh++], x = c % W, y = (c / W) | 0;
    if (ports ? SHM[c] === shmStamp : (x > 0 && own[c - 1] === a && terr[c - 1] >= 2) || (x < W - 1 && own[c + 1] === a && terr[c + 1] >= 2) || (y > 0 && own[c - W] === a && terr[c - W] >= 2) || (y < H - 1 && own[c + W] === a && terr[c + W] >= 2)) { end = c; break; }
    if (x > 0) { const j = c - 1; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
    if (x < W - 1) { const j = c + 1; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
    if (y > 0) { const j = c - W; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
    if (y < H - 1) { const j = c + W; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
  }
  if (end < 0) return null;
  const path = []; for (let c = end; c !== -1; c = PREV[c]) path.push(c);
  path.push(L);
  return path;
}
function coastalNear(i, notOwner, R) {
  if (G.terr[i] >= 2 && G.isCoast[i] && S.owner[i] !== notOwner) return i;
  const W = G.W, x = i % W, y = (i / W) | 0, want = S.owner[i];
  let best = -1, bd = 1e9;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= G.H) continue;
    const j = yy * W + xx; if (!G.isCoast[j] || S.owner[j] === notOwner) continue;
    let d = dx * dx + dy * dy; if (S.owner[j] !== want) d += 40;
    if (d < bd) { bd = d; best = j; }
  }
  return best;
}
function launchBoat(a, L, troops) {
  const A = S.nat[a];
  if (A.boats >= 3) return 'Masz już 3 okręty w drodze';
  if (S.owner[L] > 0 && !ownVassal(a, S.owner[L]) && truceErr()) return truceErr();
  troops = Math.min(troops, A.troops); if (troops < 20) return 'Za mało wojska na desant';
  if (G.isles && !A.cnt.port) return 'Na wyspach desant wypływa tylko z portu. Zbuduj port (klawisz 4)';
  if (G.isles && !markPorts(a)) return 'Wszystkie twoje porty blokuje wroga flota. Przegoń ją swoimi okrętami';
  const path = waterPath(a, L, !!G.isles); if (!path) return 'Brak drogi morskiej do tego wybrzeża';
  if (path.length > 650) return 'Za daleko na desant';
  let fast = false;
  const d0 = path[0], dx0 = d0 % G.W, dy0 = (d0 / G.W) | 0;
  for (const b of S.bld) if (b.owner === a && b.type === 'port' && Math.abs(b.x - dx0) + Math.abs(b.y - dy0) < 14) { fast = true; break; }
  A.troops -= troops; A.boats++;
  if (S.owner[L] > 0 && !ownVassal(a, S.owner[L])) { autoSanc(a, S.owner[L]); if (HUM(a)) { const o = S.owner[L]; onP(a, () => markWar(o)); } }
  S.boats.push({ a, troops: troops * .97, path, pos: 0, spd: (fast ? 30 : 19) * (1 + [0, .2, .4, .6][tl(A, 'log')]), L, t: S.nat[S.owner[L]] ? S.owner[L] : 0 });
  { const o = S.owner[L]; if (HUM(o) && o !== a) onP(o, () => log(`Flota ${nm(A)} płynie w stronę twojego wybrzeża`, 'bad', 'boat', null, 9)); }
  return null;
}
function stepBoats(dt) {
  for (let j = S.boats.length - 1; j >= 0; j--) {
    const b = S.boats[j]; b.pos += b.spd * dt * (b.slow > S.time ? .45 : 1); b.troops *= (1 - .004 * dt);
    if (b.pos >= b.path.length - 1) { S.boats.splice(j, 1); S.nat[b.a].boats--; landBoat(b); }
  }
}
function landBoat(b) {
  const A = S.nat[b.a]; if (!A.alive) return;
  const L = b.L, o = S.owner[L];
  const calm = b.t === o && ownVassal(b.a, o);
  if (o === b.a || (isAllied(b.a, o) && !calm)) { A.troops += b.troops; return; }
  const T = o ? S.nat[o] : null;
  const tc = TCOST[G.terr[L]];
  let cost, loss = 0;
  if (calm) { cost = tc; T.lastAtkBy = b.a; }
  else if (T) { const dens = Math.max(1, T.troops / Math.max(1, T.cells)), f = fortMul(L, o); cost = tc * (1 + dens * 1.5) * f * 1.5; loss = tc * dens * .42; }
  else cost = tc * (1 + S.rad[L] * 9);
  if (b.troops < cost) { onP(b.a, () => log('Desant odparty na plaży', 'bad', 'boat', null, 7)); return; }
  b.troops -= cost; if (T) T.troops = Math.max(0, T.troops - loss);
  setOwner(L, b.a);
  A.troops += b.troops;
  if (!startAttack(b.a, o, b.troops)) { /* wojsko zostaje w kraju */ }
  if (T && T.cells <= 0) { /* eliminacja w pętli sekundowej */ }
}

/* ---------------- flota wojenna (tryb Wyspy) ---------------- */
const SHIP = { c: 1800, hp: 100, dps: 13, R: 9, spd: 13, base: 3, perPort: 2, cap: 12 };
const navLv = n => (n.isP ? tl(n, 'nav') : n.navLv || 0);
const shipR = a => SHIP.R + navLv(S.nat[a]);
const shipsOf = a => S.ships.filter(q => q.a === a);
const shipCap = n => Math.min(SHIP.cap, SHIP.base + (n.cnt.port || 0) * SHIP.perPort);
const shipCost = n => Math.round(SHIP.c * (1 + .12 * shipsOf(n.id).length) / 50) * 50;
const friendly = (a, b) => a === b || isAllied(a, b) || ownVassal(a, b) || ownVassal(b, a);
function shipHostile(a, b) { // czy okręty a strzelają do jednostek b
  if (!b || friendly(a, b) || truceErr()) return false;
  const A = S.nat[a]; if (HUM(a)) return true;
  return rel(a, b) < -8 || (A.navHit && S.time - (A.navHit[b] ?? -1e9) < 40) || S.attacks.some(k => k.a === b && k.t === a);
}
function portBlocked(b) {
  for (const q of S.ships) if (q.st === 'hold' && shipHostile(q.a, b.owner) && Math.hypot(q.x - b.x - .5, q.y - b.y - .5) <= shipR(q.a)) return true;
  return false;
}
function nearWater(x, y, R = 8) {
  const W = G.W, cx = clamp(Math.round(x), 0, W - 1), cy = clamp(Math.round(y), 0, G.H - 1);
  let best = -1, bd = 1e9;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const xx = cx + dx, yy = cy + dy; if (xx < 1 || yy < 1 || xx >= W - 1 || yy >= G.H - 1) continue;
    const j = yy * W + xx, d = dx * dx + dy * dy; if (G.terr[j] < 2 && d < bd) { bd = d; best = j; }
  }
  return best;
}
function seaRoute(from, to) { // BFS po wodzie
  if (from < 0 || to < 0) return null; if (from === to) return [from];
  const W = G.W, H = G.H, terr = G.terr; bfsStamp++; let qh = 0, qt = 0;
  BQ[qt++] = from; VIS[from] = bfsStamp; PREV[from] = -1;
  while (qh < qt) {
    const c = BQ[qh++]; if (c === to) break;
    const x = c % W, y = (c / W) | 0;
    if (x > 0) { const j = c - 1; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
    if (x < W - 1) { const j = c + 1; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
    if (y > 0) { const j = c - W; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
    if (y < H - 1) { const j = c + W; if (terr[j] < 2 && VIS[j] !== bfsStamp) { VIS[j] = bfsStamp; PREV[j] = c; BQ[qt++] = j; } }
  }
  if (VIS[to] !== bfsStamp) return null;
  const p = []; for (let c = to; c !== -1; c = PREV[c]) p.push(c);
  return p.reverse();
}
function shipGo(q, tx, ty) {
  const t = nearWater(tx, ty, 10); if (t < 0) return 'Wskaż morze';
  const p = seaRoute(nearWater(q.x, q.y, 4), t); if (!p) return 'Okręt nie dopłynie w to miejsce';
  q.path = p; q.pos = 0; q.st = 'move'; q.tx = t % G.W + .5; q.ty = ((t / G.W) | 0) + .5; return null;
}
function buildShip(a, tx, ty) {
  const A = S.nat[a];
  if (!G.isles) return 'Okręty wojenne są tylko w trybie Wyspy';
  if (!A.cnt.port) return 'Najpierw zbuduj port (klawisz 4)';
  if (shipsOf(a).length >= shipCap(A)) return `Masz już ${shipCap(A)} okręty. Każdy port pozwala na 2 kolejne (najwięcej ${SHIP.cap})`;
  const c = shipCost(A); if (A.gold < c) return `Okręt kosztuje ${fmt(c)} złota, brakuje ${fmt(c - A.gold)}`;
  { const k = shipsOf(a).filter(q => Math.hypot(q.tx - tx, q.ty - ty) < 6).length; if (k) { tx += Math.cos(k * 2.4) * (1.6 + Math.sqrt(k) * 1.4); ty += Math.sin(k * 2.4) * (1.6 + Math.sqrt(k) * 1.4); } }
  const t = nearWater(tx, ty, 10); if (t < 0) return 'Wskaż morze';
  const ports = S.bld.filter(b => b.owner === a && b.type === 'port' && !portBlocked(b));
  if (!ports.length) return 'Wszystkie twoje porty blokuje wroga flota';
  ports.sort((p, q) => Math.hypot(p.x - tx, p.y - ty) - Math.hypot(q.x - tx, q.y - ty));
  for (const b of ports.slice(0, 3)) {
    const st = nearWater(b.x, b.y, 3); if (st < 0) continue;
    const p = seaRoute(st, t); if (!p) continue;
    A.gold -= c; const lv = navLv(A), hp = SHIP.hp * (1 + .35 * lv);
    S.ships.push({ id: ++S.shipId, a, x: st % G.W + .5, y: ((st / G.W) | 0) + .5, h: 0, path: p, pos: 0, st: 'move', hp, mhp: hp, tx: t % G.W + .5, ty: ((t / G.W) | 0) + .5, fx: null, foe: HUM(a) ? landFoeNear(a, t % G.W + .5, ((t / G.W) | 0) + .5, SHIP.R + navLv(A) + 2) : 0, rep: ++fleetNo });
    if (HUM(a)) onP(a, () => sfx('build'));
    return null;
  }
  return 'Z twoich portów nie da się dopłynąć w to miejsce';
}
function coastFor(ci, a) { // wybrzeże najbliżej wskazanego lądu (także ze środka dużej wyspy)
  let L = coastalNear(ci, a, 14); if (L >= 0) return L;
  const W = G.W, x = ci % W, y = (ci / W) | 0, o = S.owner[ci], m = G.mass[ci]; let bd = 1e18;
  for (const j of G.coastIdx) { if (S.owner[j] === a || (o ? S.owner[j] !== o : G.mass[j] !== m)) continue; const d = (j % W - x) ** 2 + (((j / W) | 0) - y) ** 2; if (d < bd) { bd = d; L = j; } }
  return L;
}
function landFoeNear(a, x, y, R) { // czyje obce wybrzeże jest najbliżej punktu
  const W = G.W, cnt = new Map();
  for (let yy = Math.max(0, Math.floor(y - R)); yy <= Math.min(G.H - 1, Math.ceil(y + R)); yy++) for (let xx = Math.max(0, Math.floor(x - R)); xx <= Math.min(W - 1, Math.ceil(x + R)); xx++) {
    const o = S.owner[yy * W + xx]; if (!o || friendly(a, o) || Math.hypot(xx + .5 - x, yy + .5 - y) > R) continue; cnt.set(o, (cnt.get(o) || 0) + 1);
  }
  let best = 0, bc = 0; for (const [o, c] of cnt) if (c > bc) { bc = c; best = o; } return best;
}
let fleetNo = 0;
function fleetOrder(a, tx, ty, ratio = 0, list = null) {
  const A = S.nat[a], L = list || shipsOf(a); if (!L.length) return 'Nie masz okrętów. Zbuduj okręt (klawisz J)';
  const W = G.W, ci = clamp(ty | 0, 0, G.H - 1) * W + clamp(tx | 0, 0, W - 1), land = G.terr[ci] >= 2, o = land ? S.owner[ci] : 0;
  if (land && o === a) return 'To twoja ziemia. Wskaż morze albo obcy ląd';
  if (land && o && friendly(a, o)) return `${S.nat[o].name} to twój sojusznik`;
  if (land && o && truceErr()) return truceErr();
  let px = tx, py = ty, Lc = -1;
  if (land) { Lc = coastFor(ci, a); if (Lc < 0) return 'W pobliżu nie ma wybrzeża, do którego dopłyną okręty'; px = Lc % W + .5; py = ((Lc / W) | 0) + .5; }
  const ok = [], no = ++fleetNo;
  L.forEach((q, k) => {
    if (q.cargo) { A.troops += q.cargo; q.cargo = 0; q.land = -1; }
    const an = k * 2.4, d = k ? 1.6 + Math.sqrt(k) * 1.4 : 0;
    if (!shipGo(q, px + Math.cos(an) * d, py + Math.sin(an) * d)) { ok.push(q); q.rep = no; }
  });
  if (!ok.length) return land ? 'Okręty nie dopłyną do tego wybrzeża' : 'Okręty nie dopłyną w to miejsce';
  const foe = land ? (S.owner[Lc] || o) : landFoeNear(a, px, py, shipR(a) + 2);
  for (const q of ok) q.foe = foe;
  if (land) {
    const tr = A.troops * clamp(+ratio || 0, 0, 100) / 100;
    if (tr >= 20) { A.troops -= tr; for (const q of ok) { q.cargo = tr / ok.length; q.land = Lc; } }
    if (foe) { autoSanc(a, foe); if (HUM(a)) onP(a, () => markWar(foe)); if (HUM(foe)) onP(foe, () => log(`Flota ${nm(A)} płynie z desantem w stronę twojego wybrzeża`, 'bad', 'warship', [['Pokaż', '', camAct(px, py)]], 9)); }
  }
  return null;
}
function moveFleet(a, tx, ty, id = 0) { const L = shipsOf(a).filter(q => !id || q.id === id); if (!L.length) return id ? 'Ten okręt już nie istnieje' : 'Nie masz okrętów. Zbuduj okręt (klawisz J)'; return fleetOrder(a, tx, ty, 0, L); }
let orderShip = (id, x, y, r) => { const L = shipsOf(S.pid).filter(q => !(id | 0) || q.id === (id | 0)); if (!L.length) return 'Nie masz okrętów. Zbuduj okręt (klawisz J)'; return fleetOrder(S.pid, x, y, r, L); };
function shipArrive(q) {
  const A = S.nat[q.a];
  if (HUM(q.a) && q.rep && A.repDone !== q.rep) {
    A.repDone = q.rep; const T = S.nat[q.foe];
    onP(q.a, () => log(q.cargo > 0 ? `Flota dopływa do wybrzeża ${nm(T)} i wysadza desant` : T && T.alive ? `Flota na miejscu: ostrzeliwuje wybrzeże ${nm(T)} i pilnuje morza` : 'Flota na miejscu i patroluje morze', 'good', 'warship', [['Pokaż', '', camAct(q.x, q.y)]], 6));
  }
  if (q.cargo > 0 && q.land >= 0) {
    const tr = q.cargo, L = q.land; q.cargo = 0; q.land = -1;
    if (S.owner[L] === q.a) { A.troops += tr; if (q.foe && S.nat[q.foe].alive && !friendly(q.a, q.foe)) startAttack(q.a, q.foe, tr); }
    else landBoat({ a: q.a, troops: tr, L, t: S.owner[L] });
  }
}
function bombard(q, lv) { // ostrzał wybrzeża z okrętu na patrolu
  const T = S.nat[q.foe]; if (!T || !T.alive || friendly(q.a, q.foe)) { q.foe = 0; return; }
  if (truceErr()) return;
  const R = SHIP.R + lv, W = G.W; let cnt = 0, pick = -1; const bl = [];
  for (let y = Math.max(0, Math.floor(q.y - R)); y <= Math.min(G.H - 1, Math.ceil(q.y + R)); y++) for (let x = Math.max(0, Math.floor(q.x - R)); x <= Math.min(W - 1, Math.ceil(q.x + R)); x++) {
    const j = y * W + x; if (S.owner[j] !== q.foe || Math.hypot(x + .5 - q.x, y + .5 - q.y) > R) continue;
    cnt++; if (rnd() * cnt < 1) pick = j;
    const b = S.bAt.get(j); if (b && b.owner === q.foe && b.type !== 'airport') bl.push(b);
  }
  if (!cnt) return;
  const A = S.nat[q.a], pw = 1 + .35 * lv, kill = Math.min(T.troops, (12 + T.troops * .006) * pw);
  T.troops -= kill; A.bk = (A.bk || 0) + kill; A.bkT = q.foe; T.bkIn = (T.bkIn || 0) + kill; T.bkBy = q.a;
  q.bfx = [pick % W + .5, ((pick / W) | 0) + .5]; q.bfxT = S.time + .45;
  navHit(q.a, q.foe);
  if (bl.length && rnd() < .06 * pw) {
    const b = bl[ri(bl.length)], bn = BLD[b.type].n; destroyB(b);
    S.fx.push({ k: 'boom', x: b.x + .5, y: b.y + .5, R: 2.5, t: 0, dur: 1, nuc: false, puffs: null });
    onP(q.a, () => log(`Ostrzał z okrętów niszczy budynek ${nm(T)}: ${bn}`, 'good', 'warship', [['Pokaż', '', camAct(b.x, b.y)]], 6));
    if (HUM(q.foe)) onP(q.foe, () => log(`Okręty ${nm(A)} zniszczyły twój budynek: ${bn}`, 'bad', 'warship', [['Pokaż', '', camAct(b.x, b.y)]], 8));
  }
}
function stepShips(dt) {
  if (!S.ships.length) return;
  for (let j = S.ships.length - 1; j >= 0; j--) {
    const q = S.ships[j], A = S.nat[q.a];
    if (!A || !A.alive || q.hp <= 0) { if (q.hp <= 0) shipSunk(q); S.ships.splice(j, 1); continue; }
    const lv = navLv(A);
    if (q.st === 'move' && q.path) {
      q.pos += SHIP.spd * (1 + (lv >= 3 ? .3 : 0)) * dt;
      const L = q.path.length - 1, W = G.W, k = Math.min(L, q.pos), i0 = Math.floor(k), i1 = Math.min(L, i0 + 1), f = k - i0;
      const x0 = q.path[i0] % W + .5, y0 = ((q.path[i0] / W) | 0) + .5, x1 = q.path[i1] % W + .5, y1 = ((q.path[i1] / W) | 0) + .5;
      const nx = x0 + (x1 - x0) * f, ny = y0 + (y1 - y0) * f; if (nx !== q.x || ny !== q.y) q.h = Math.atan2(ny - q.y, nx - q.x);
      q.x = nx; q.y = ny;
      if (q.pos >= L) { q.st = 'hold'; q.path = null; shipArrive(q); }
    }
    // walka
    const R = SHIP.R + lv, pw = 1 + .35 * lv; q.fx = null; q.busy = false;
    let tgt = null, td = 1e9;
    for (const o of S.ships) if (o !== q && o.hp > 0 && shipHostile(q.a, o.a)) { const d = Math.hypot(o.x - q.x, o.y - q.y); if (d <= R && d < td) { td = d; tgt = o; } }
    if (tgt) {
      tgt.hp -= SHIP.dps * pw * dt; q.fx = [tgt.x, tgt.y]; navHit(q.a, tgt.a);
      if (tgt.hp <= 0 && !tgt.killed) { tgt.killed = q.a; }
      continue;
    }
    for (let k = S.boats.length - 1; k >= 0; k--) {
      const b = S.boats[k]; if (!shipHostile(q.a, b.a) && !(b.t && friendly(q.a, b.t) && !friendly(q.a, b.a))) continue;
      const [bx, by] = boatPos(b, b.pos), d = Math.hypot(bx - q.x, by - q.y); if (d > R) continue;
      b.slow = S.time + .25; b.troops -= dt * (b.troops * .34 * pw + 25); q.fx = [bx, by]; q.busy = true; navHit(q.a, b.a);
      if (b.troops < 15) {
        S.boats.splice(k, 1); S.nat[b.a].boats--; S.fx.push({ k: 'boom', x: bx, y: by, R: 2.5, t: 0, dur: .9, nuc: false, puffs: null });
        onP(q.a, () => log(`Twój okręt zatapia desant ${nm(S.nat[b.a])}`, 'good', 'warship', [['Pokaż', '', camAct(bx, by)]], 6));
        if (HUM(b.a)) onP(b.a, () => log(`Flota ${nm(A)} zatopiła twój desant`, 'bad', 'warship', [['Pokaż', '', camAct(bx, by)]], 8));
      }
      break;
    }
    if (!q.busy && q.st === 'hold' && q.foe) { q.bt = (q.bt || 0) + dt; if (q.bt >= 1) { q.bt -= 1; bombard(q, lv); } if (q.bfxT > S.time) q.fx = q.bfx; }
  }
}
function navHit(a, b) {
  const B = S.nat[b]; (B.navHit || (B.navHit = {}))[a] = S.time;
  const A = S.nat[a]; if ((A.navW || (A.navW = {}))[b] > S.time) return;
  A.navW[b] = S.time + 15; addRel(a, b, -6);
  if (HUM(a)) onP(a, () => markWar(b));
  if (HUM(b)) onP(b, () => log(`Flota ${nm(A)} ostrzeliwuje twoje jednostki na morzu`, 'bad', 'warship', null, 7));
}
function shipSunk(q) {
  S.fx.push({ k: 'boom', x: q.x, y: q.y, R: 3, t: 0, dur: 1.1, nuc: false, puffs: null });
  const A = S.nat[q.a], K = S.nat[q.killed];
  if (HUM(q.a)) onP(q.a, () => log(`${K ? nm(K) + ' zatapia' : 'Stracono'} twój okręt${q.cargo > 0 ? ` razem z ${fmt(q.cargo)} żołnierzy` : ''}`, 'bad', 'warship', [['Pokaż', '', camAct(q.x, q.y)]], 7));
  if (K && HUM(K.id)) onP(K.id, () => log(`Zatopiony okręt ${nm(A)}`, 'good', 'warship', [['Pokaż', '', camAct(q.x, q.y)]], 6));
  if (S.shipSel === q.id) S.shipSel = 0;
}
function botNavy(n) { // boty w trybie Wyspy: okręty, ulepszenia, patrole
  if (!n.cnt.port) return;
  const lv = n.navLv || 0, D = DIFFS[CFG.diff], Pp = PERS[n.pers] || PERS.opp;
  if (lv < 3 && S.time > 160 && n.gold > TECH_C[lv] * 1.7 && rnd() < .3 * D.ai) { n.gold -= TECH_C[lv]; n.navLv = lv + 1; }
  const my = shipsOf(n.id);
  let foe = 0, fd = 1e9;
  for (let k = 1; k < S.NN; k++) { const M = S.nat[k]; if (!M || !M.alive || friendly(n.id, k) || M.cap < 0) continue; const d = Math.hypot(M.lx - n.lx, M.ly - n.ly) * (1 + rel(n.id, k) / 120) * (M.isP ? .85 : 1); if (d < fd) { fd = d; foe = k; } }
  const want = Math.round(shipCap(n) * (.4 + Pp.atk * .8) * D.ai);
  if (my.length < want && S.time > 50 && n.gold > shipCost(n) * 1.25 + 600 && rnd() < .55) {
    const ports = S.bld.filter(b => b.owner === n.id && b.type === 'port'); const b = ports[ri(ports.length)];
    const F = S.nat[foe]; let tx = b.x, ty = b.y;
    if (F) { const dx = F.lx - b.x, dy = F.ly - b.y, L = Math.hypot(dx, dy) || 1; tx += dx / L * 7; ty += dy / L * 7; }
    buildShip(n.id, tx, ty);
  }
  // ofensywa: część floty blokuje port wroga
  if (foe && my.length >= 2 && rnd() < .12 * (Pp.atk + .3) && (rel(n.id, foe) < -15 || n.navHit && S.time - (n.navHit[foe] ?? -1e9) < 60)) {
    const ps = S.bld.filter(b => b.owner === foe && b.type === 'port');
    const T = ps.length ? ps[ri(ps.length)] : null, F = S.nat[foe];
    const tx = T ? T.x : F.lx, ty = T ? T.y : F.ly;
    const grp = my.filter((q, k) => k % 2 === 0 && !q.cargo);
    const tr = n.troops / n.maxT > .6 && n.troops > F.troops * .5 ? Pp.atk * 45 : 0; // czasem z desantem
    fleetOrder(n.id, tx + .5, ty + .5, tr, grp);
  }
}

/* ---------------- broń rakietowa ---------------- */
function nearestSilo(a, tx, ty) {
  let best = null, bd = 1e18;
  for (const b of S.bld) if (b.owner === a && b.type === 'silo' && b.cd <= S.time) { const d = (b.x - tx) ** 2 + (b.y - ty) ** 2; if (d < bd) { bd = d; best = b; } }
  return best;
}
function launchWeapon(a, type, tx, ty) {
  const A = S.nat[a], w = WPN[type];
  if ((type === 'nuke' || type === 'hbomb') && S.wc.ban > S.time) return `Rada Świata zakazała broni atomowej: jeszcze ${Math.ceil(S.wc.ban - S.time)} s`;
  if (w && (w.isl && !G.isles || w.noIsl && G.isles)) return 'Ta broń nie działa w tym trybie gry';
  if (type === 'ship') return buildShip(a, tx, ty);
  if (type === 'fleet') return moveFleet(a, tx, ty);
  if (type === 'emb') { const ti = (ty | 0) * G.W + (tx | 0); return openEmbassy(a, S.owner[ti] || nationNear(tx, ty, 3)); }
  if (type === 'prop') { const ti = (ty | 0) * G.W + (tx | 0); return propaganda(a, S.owner[ti] || nationNear(tx, ty, 3), tx, ty); }
  if (type !== 'omega' && truceErr()) { const o0 = S.owner[(ty | 0) * G.W + (tx | 0)]; if (o0 > 0 && o0 !== a && !ownVassal(a, o0)) return truceErr(); }
  if (type === 'para') {
    const ti = (ty | 0) * G.W + (tx | 0), o = S.owner[ti];
    if (G.terr[ti] < 2) return 'Wskaż ląd';
    if (o === a) return 'Wskaż ziemię poza twoim państwem';
    if (o && isAllied(a, o) && !ownVassal(a, o)) return 'To twój sojusznik';
    if (A.gold < w.c) return 'Za mało złota';
    const tr = A.troops * .25; if (tr < 150) return 'Za mało wojska';
    A.gold -= w.c; A.troops -= tr;
    const sx = (A.dx ?? A.lx), sy = (A.dy ?? A.ly), d = Math.hypot(tx - sx, ty - sy);
    S.missiles.push({ a, type, sx, sy, tx, ty, t: 0, dur: Math.max(1.5, d / w.v), trail: [], icpt: -1, sam: null, o, h: Math.min(40, d * .2 + 6), troops: tr });
    if (o) onAggression(a, o);
    sfx('launch'); return null;
  }
  if (type === 'starve') {
    const ti = (ty | 0) * G.W + (tx | 0), o = S.owner[ti];
    if (!o || o === a || !S.nat[o].alive) return 'Wskaż obce państwo';
    if (isAllied(a, o)) return 'To twój sojusznik';
    if (A.gold < w.c) return 'Za mało złota';
    A.gold -= w.c;
    const sx = (A.dx ?? A.lx), sy = (A.dy ?? A.ly), d = Math.hypot(tx - sx, ty - sy);
    S.missiles.push({ a, type, sx, sy, tx, ty, t: 0, dur: Math.max(1.6, d / w.v), trail: [], icpt: -1, sam: null, o, h: Math.min(60, d * .28 + 6) });
    noteStrike(a, o, tx, ty); autoSanc(a, o); addRel(a, o, -30); S.nat[o].lastAtkBy = a; if (HUM(a)) { S.nat[o].hitByP = true; onP(a, () => markWar(o)); }
    sfx('launch'); return null;
  }
  if (type === 'omega') {
    const ti = (ty | 0) * G.W + (tx | 0), o = S.owner[ti];
    if (!o || o === a || !S.nat[o].alive) return 'Wskaż obce państwo';
    const sx = (A.dx ?? A.lx), sy = (A.dy ?? A.ly), d = Math.hypot(tx - sx, ty - sy);
    S.missiles.push({ a, type, sx, sy, tx, ty, t: 0, dur: Math.max(1.4, d / w.v), trail: [], icpt: -1, sam: null, o, h: Math.min(60, d * .28 + 6) });
    sfx('launch'); log(`Omega leci w stronę ${nm(S.nat[o])}`, 'good', 'omega', null, 8);
    return null;
  }
  if (type === 'salvo') { const e = fireSalvo(nationNear(tx, ty, 3), tx, ty); return e; }
  if (!A.cnt.silo) return 'Potrzebujesz silosu rakietowego';
  if (A.gold < w.c) return 'Za mało złota';
  const silo = nearestSilo(a, tx, ty); if (!silo) return 'Silosy przeładowują';
  const ti = (ty | 0) * G.W + (tx | 0), o = S.owner[ti];
  if (o === a && type !== 'missile') return 'Nie bombarduj własnego terytorium';
  if (a === S.pid && isVassal(o)) return `${S.nat[o].name} to twój wasal`;
  A.gold -= w.c; silo.cd = S.time + (type === 'missile' ? 3 : 9);
  pushMissile(a, type, silo, tx, ty, o, null);
  if (type !== 'missile') { S.tension = Math.min(100, S.tension + 4); }
  if (HUM(o) && o !== a) onP(o, () => { log(`${type === 'missile' ? 'Rakieta' : 'Głowica jądrowa'} ${nm(A)} leci w twoją stronę!`, 'bad', w.ic, null, 9); sfx('alert'); });
  if (a === S.pid) sfx('launch');
  else { if (HUM(a)) onP(a, () => sfx('launch')); if (type !== 'missile') sfx('launch', .5); }
  if (o > 0 && o !== a) { autoSanc(a, o); addRel(a, o, type === 'missile' ? -12 : -40); S.nat[o].lastAtkBy = a; if (HUM(a)) { S.nat[o].hitByP = true; onP(a, () => markWar(o)); } }
  return null;
}
function noteStrike(a, o, x, y) { // kto i gdzie ostatnio uderzył w państwo o
  if (!(o > 0) || !a || a === o || !S.nat[o]) return;
  const T = S.nat[o]; T.bombed = (S.time - (T.bombT || -1e9) < 150 ? T.bombed || 0 : 0) + 1; T.bombT = S.time; T.bombX = x; T.bombY = y;
  if (!T.isP) { T.strikeBy = a; T.strikeT = S.time; }
}
function pushMissile(a, type, silo, tx, ty, o, sv) {
  const w = WPN[type], sx = silo.x + .5, sy = silo.y + .5, d = Math.hypot(tx - sx, ty - sy), dur = Math.max(1.6, d / w.v);
  const m = { a, type, sx, sy, tx, ty, t: 0, dur, trail: [], icpt: -1, sam: null, o, h: Math.min(60, d * .28 + 6), sv };
  noteStrike(a, o, tx, ty);
  for (const b of S.bld) {
    if (b.type !== 'sam' || !b.owner || b.owner === a || isAllied(a, b.owner) || b.cd > S.time) continue;
    if ((b.x - tx) ** 2 + (b.y - ty) ** 2 <= SAM_R * SAM_R) { b.cd = S.time + 5; if (rnd() < w.p) { m.icpt = .78 + rnd() * .1; m.sam = b; break; } }
  }
  S.missiles.push(m);
}
/* ---------------- ambasady ---------------- */
const EMB_MAX = 8, EMB_REL = 70;
const hasEmb = (a, t) => !!S.emb && S.emb.some(e => e.a === a && e.t === t);
const embsOf = a => (S.emb || []).filter(e => e.a === a);
const embCost = a => Math.round(WPN.emb.c * Math.pow(1.35, embsOf(a).length) / 100) * 100;
const wpnOk = v => (!v.isl || !!(G && G.isles)) && (!v.noIsl || !(G && G.isles));
const wpnCost = t => (t === 'emb' ? embCost(S.pid) : t === 'ship' ? shipCost(P()) : t === 'fleet' ? 0 : WPN[t].c);
function embErr(a, o) {
  const A = S.nat[a];
  if (!o || o === a || !S.nat[o] || !S.nat[o].alive) return 'Wskaż obce państwo';
  const T = S.nat[o];
  if (T.vas === a) return `${T.name} to twój wasal`;
  if (MP.on && MP.mode === 'coop' && T.isP) return 'To twój sojusznik z drużyny';
  if (hasEmb(a, o)) return `Masz już ambasadę w ${T.name}`;
  if (embsOf(a).length >= EMB_MAX) return `Możesz mieć najwyżej ${EMB_MAX} ambasad`;
  if (S.attacks.some(k => k.a === a && k.t === o)) return `Najpierw przerwij atak na ${T.name}`;
  if (A.gold < embCost(a)) return `Ambasada kosztuje ${fmt(embCost(a))} złota, brakuje ${fmt(embCost(a) - A.gold)}`;
  return null;
}
function openEmbassy(a, o) {
  const e = embErr(a, o); if (e) return e;
  const A = S.nat[a], T = S.nat[o];
  A.gold -= embCost(a); S.emb.push({ a, t: o, at: S.time }); addRel(a, o, 8);
  if (T.cap >= 0) S.fx.push({ k: 'ping', x: T.cap % G.W + .5, y: ((T.cap / G.W) | 0) + .5, t: 0, dur: 1 });
  onP(a, () => { log(`Otwierasz ambasadę w ${nm(T)}. Relacje i poparcie dla ciebie będą rosły`, 'good', 'embassy', null, 8); sfx('build'); });
  onP(o, () => log(`${nm(A)} otwiera ambasadę w twoim kraju`, 'dip', 'embassy', null, 8));
  return null;
}
function closeEmbassy(a, o, why) {
  const j = (S.emb || []).findIndex(e => e.a === a && e.t === o); if (j < 0) return;
  S.emb.splice(j, 1);
  if (why) onP(a, () => log(why, 'bad', 'embassy', null, 9));
}
function stepEmbassies() {
  for (let j = S.emb.length - 1; j >= 0; j--) {
    const e = S.emb[j], A = S.nat[e.a], T = S.nat[e.t];
    if (!A.alive) { S.emb.splice(j, 1); continue; }
    if (!T.alive) { S.emb.splice(j, 1); onP(e.a, () => log(`Twoja ambasada w ${nm(T)} zostaje zamknięta: to państwo upadło`, 'dip', 'embassy', null, 7)); continue; }
    if (rel(e.a, e.t) < EMB_REL) addRel(e.a, e.t, .45);
    T.prop = T.prop || {}; if ((T.prop[e.a] || 0) < 50) T.prop[e.a] = (T.prop[e.a] || 0) + .5; // zanik .35/s, więc poparcie powoli rośnie do ~50%
  }
}
/* ---------------- przekupienie cudzego wasala (przez ambasadę) ---------------- */
function bribeInfo(id) {
  const n = S.nat[id], me = S.pid, L = S.nat[n.vas] || n;
  const cost = Math.round((2500 + n.cells * 1.2 + n.troops * .15) / 100) * 100;
  const pr = clamp(.2 + (70 - n.loy) / 100 + rel(id, me) / 200 + (power(me) > power(L.id) ? .15 : -.05), .05, .9);
  return { cost, pr };
}
function bribeErr(id) {
  const n = S.nat[id], me = S.pid;
  if (!n || !n.alive || !n.vas || n.vas === me) return 'To nie jest wasal innego państwa';
  if (MP.on && MP.mode === 'coop' && HUM(n.vas)) return 'To wasal twojego sojusznika z drużyny';
  if (!hasEmb(me, id)) return `Najpierw otwórz ambasadę w ${n.name}`;
  if (vassals().length >= VAS_MAX) return `Masz już ${VAS_MAX} wasali`;
  if ((n.bribeCd || 0) > S.time) return `Następna próba za ${Math.ceil(n.bribeCd - S.time)} s`;
  const c = bribeInfo(id).cost; if (P().gold < c) return `Łapówka kosztuje ${fmt(c)} złota, brakuje ${fmt(c - P().gold)}`;
  return null;
}
function bribeVassal(id) {
  const e = bribeErr(id); if (e) return e;
  const n = S.nat[id], me = S.pid, A = P(), L = S.nat[n.vas], { cost, pr } = bribeInfo(id);
  A.gold -= cost; n.bribeCd = S.time + 60;
  if (rnd() < pr) {
    makeVassal(n, me, true); n.loy = 60; addRel(me, L.id, -30);
    log(`Przekupstwo udane! ${nm(n)} porzuca ${nm(L)} i zostaje twoim wasalem`, 'good', 'crown', null, 12); sfx('ping');
    onP(L.id, () => log(`${nm(A)} przekupuje twojego wasala ${nm(n)}. Odchodzi od ciebie`, 'bad', 'crown', null, 12));
  } else {
    addRel(me, L.id, -20); addRel(me, id, -10);
    closeEmbassy(me, id, `Przekupstwo się nie udało. ${nm(n)} wydala twoją ambasadę, a ${nm(L)} jest wściekły`);
    onP(L.id, () => log(`${nm(A)} próbował przekupić twojego wasala ${nm(n)}. Wasal został wierny`, 'dip', 'crown', null, 10));
    sfx('click');
  }
  dipSig = '';
  return null;
}
/* ---------------- propaganda: przygraniczne ziemie przechodzą na twoją stronę ---------------- */
const PROP = { cd: 12, dec: .35 };
function moraleOf(T) { // 5–95: wojny, bomby, sankcje, głód i niepokoje je obniżają
  let m = 80 - (T.fat || 0) * .4;
  if (T.bombT && S.time - T.bombT < 150) m -= Math.min(25, (T.bombed || 0) * 5);
  m -= Math.min(20, (T.sancBy || 0) * 4);
  if (T.troops < T.maxT * .3) m -= 15;
  if (blackout(T)) m -= 10;
  if (T.unrest) m -= T.unrest / 4;
  if (S.wc && S.wc.emb === T.id && S.wc.embT > S.time) m -= 10;
  return clamp(Math.round(m), 5, 95);
}
const moraleWord = m => (m >= 70 ? 'wysokie' : m >= 45 ? 'średnie' : m >= 25 ? 'niskie' : 'bardzo niskie');
const propOf = (T, a) => (T.prop && T.prop[a]) || 0;
function propErr(a, o) {
  const A = S.nat[a];
  if (!o || o === a || !S.nat[o] || !S.nat[o].alive) return 'Wskaż obce państwo';
  const T = S.nat[o];
  if (T.vas === a) return `${T.name} to twój wasal`;
  if (isAllied(a, o)) return `${T.name} to twój sojusznik`;
  if (MP.on && MP.mode === 'coop' && T.isP) return 'To twój sojusznik z drużyny';
  if (S.adj[a * S.NN + o] <= 0) return `Propaganda działa tylko na sąsiadów: ${T.name} nie graniczy z tobą`;
  if ((A.propCd || 0) > S.time) return `Drukarnie pracują: jeszcze ${Math.ceil(A.propCd - S.time)} s`;
  if (A.gold < WPN.prop.c) return `Propaganda kosztuje ${fmt(WPN.prop.c)} złota, brakuje ${fmt(WPN.prop.c - A.gold)}`;
  return null;
}
function propaganda(a, o, x, y) {
  const e = propErr(a, o); if (e) return e;
  const A = S.nat[a], T = S.nat[o], mo = moraleOf(T);
  A.gold -= WPN.prop.c; A.propCd = S.time + PROP.cd;
  T.prop = T.prop || {}; T.prop[a] = (T.prop[a] || 0) + (16 + (100 - mo) * .55 + clamp(rel(o, a) / 5, -6, 10)) * (hasEmb(a, o) ? 1.4 : 1);
  addRel(a, o, -4);
  S.fx.push({ k: 'ping', x, y, t: 0, dur: .8 });
  if (T.prop[a] >= 100) return defect(a, o, x, y, mo);
  const pc = Math.round(T.prop[a]);
  onP(a, () => { log(`Propaganda w ${nm(T)}: poparcie dla ciebie ${pc}% (morale ${moraleWord(mo)}). Przy 100% przygraniczne ziemie przejdą na twoją stronę`, 'dip', 'prop', null, 8); sfx('click'); });
  onP(o, () => log(`${nm(A)} szerzy propagandę w twoim kraju: poparcie ${pc}%. Przy 100% stracisz przygraniczne ziemie`, 'bad', 'prop', null, 9));
  return null;
}
function defect(a, o, x, y, mo) {
  const A = S.nat[a], T = S.nat[o], W = G.W, own = S.owner, b = T.bb;
  let seed = -1, bd = 1e18;
  for (let yy = Math.max(1, b.y0); yy <= Math.min(G.H - 2, b.y1); yy++) for (let xx = Math.max(1, b.x0); xx <= Math.min(W - 2, b.x1); xx++) {
    const i = yy * W + xx; if (own[i] !== o || i === T.cap) continue;
    if (own[i - 1] !== a && own[i + 1] !== a && own[i - W] !== a && own[i + W] !== a) continue;
    const d = (xx - x) ** 2 + (yy - y) ** 2; if (d < bd) { bd = d; seed = i; }
  }
  if (seed < 0) { T.prop[a] = 90; return `${T.name} nie graniczy już z tobą lądem`; }
  const boost = 1 + (60 - mo) / 100, maxN = Math.round(clamp(T.cells * .12 * boost, 20, 800)), Rr = clamp(Math.sqrt(T.cells) * .28 * boost, 6, 18);
  const sx = seed % W, sy = (seed / W) | 0, cells = [seed], seen = new Set(cells);
  for (let h = 0; h < cells.length && cells.length < maxN; h++) {
    const i = cells[h];
    for (const j of [i - 1, i + 1, i - W, i + W]) {
      if (j < 0 || j >= G.N || seen.has(j)) continue; seen.add(j);
      const xx = j % W, yy = (j / W) | 0;
      if (Math.abs(xx - i % W) > 1 || own[j] !== o || j === T.cap || Math.hypot(xx - sx, yy - sy) > Rr) continue;
      cells.push(j); if (cells.length >= maxN) break;
    }
  }
  const frac = cells.length / Math.max(1, T.cells); let nb = 0;
  quietB = true; try { for (const j of cells) { if (S.bAt.has(j)) nb++; setOwner(j, a); } } finally { quietB = false; }
  const lost = T.troops * frac; T.troops -= lost; A.troops += lost * .5;
  T.prop[a] = 0; addRel(a, o, -15); recount(); S.dirty = true; S.bDirty = true;
  const ax = sx + .5, ay = sy + .5, bt = nb ? ` razem z budynkami (${nb})` : '';
  S.fx.push({ k: 'ping', x: ax, y: ay, t: 0, dur: 1.2 });
  onP(a, () => { log(`Propaganda działa! ${cells.length} pól ${nm(T)}${bt} ogłasza niepodległość i przyłącza się do ciebie. Przechodzi też ${fmt(lost * .5)} żołnierzy`, 'good', 'prop', [['Pokaż', '', camAct(ax, ay)]], 12); sfx('ping'); });
  onP(o, () => { log(`Propaganda ${nm(A)}: ${cells.length} pól${bt} ogłasza niepodległość i przechodzi do ${nm(A)}. Możesz je odbić`, 'bad', 'prop', [['Pokaż', '', camAct(ax, ay)]], 14); sfx('alert'); });
  if (!T.isP && rnd() < .25 && T.troops > 300) T.retake = { by: a, at: S.time + 4 + rnd() * 10 };
  return null;
}
/* salwa (tylko gracz): 5 zwykłych rakiet w różne miasta jednego państwa */
const SALVO_N = 5, SALVO_CD = 8, SALVO_PRIO = ['city', 'factory', 'silo', 'sam', 'port', 'fort'];
function salvoErr(o) {
  const p = P(), w = WPN.salvo;
  if (!o || o === S.pid || !S.nat[o].alive) return 'Wskaż wrogie państwo';
  if (isVassal(o)) return `${S.nat[o].name} to twój wasal`;
  if (isAllied(S.pid, o)) return `${S.nat[o].name} to twój sojusznik`;
  if (!p.cnt.silo) return 'Salwa wymaga silosu rakietowego (klawisz 5)';
  if (p.gold < w.c) return `Salwa kosztuje ${fmt(w.c)} złota, brakuje ${fmt(w.c - p.gold)}`;
  let cd = 1e9; for (const b of S.bld) if (b.owner === S.pid && b.type === 'silo') cd = Math.min(cd, b.cd - S.time);
  if (cd > 0) return `Silosy przeładowują: ${Math.ceil(cd)} s`;
  if (truceErr()) return truceErr();
  return null;
}
function salvoTargets(o, x, y) {
  return S.bld.filter(b => b.owner === o).map(b => [SALVO_PRIO.indexOf(b.type) * 1e4 + Math.hypot(b.x - x, b.y - y), b]).sort((p, q) => p[0] - q[0]).slice(0, SALVO_N).map(q => [q[1].x + .5, q[1].y + .5]);
}
function fireSalvo(o, x, y) {
  const e = salvoErr(o); if (e) return e;
  const n = S.nat[o], sv = salvoCore(S.pid, o, x, y);
  autoSanc(S.pid, o); addRel(S.pid, o, -20); n.lastAtkBy = S.pid; n.hitByP = true; markWar(o);
  const vx = vassalJoin('salvo', S.pid, o, x, y, sv);
  hint(`Salwa: ${SALVO_N} rakiet leci na ${n.name}${vx ? `, wasale dokładają ${vx}` : ''}`);
  return null;
}
function salvoCore(a, o, x, y) {
  const n = S.nat[o], T = salvoTargets(o, x, y), W = G.W;
  const far = (i, d) => T.every(q => Math.hypot(q[0] - i % W, q[1] - ((i / W) | 0)) > d);
  if (T.length < SALVO_N && n.cap >= 0 && S.owner[n.cap] === o && far(n.cap, 2)) T.push([n.cap % W + .5, ((n.cap / W) | 0) + .5]);
  for (let k = 0; k < 12 && T.length < SALVO_N; k++) { const i = sampleOwn(n, j => far(j, 9 - k * .7)); if (i >= 0) T.push([i % W + .5, ((i / W) | 0) + .5]); }
  while (T.length < SALVO_N) T.push([n.lx, n.ly]);
  const silos = S.bld.filter(b => b.owner === a && b.type === 'silo' && b.cd <= S.time).sort((q, r) => Math.hypot(q.x - x, q.y - y) - Math.hypot(r.x - x, r.y - y)).slice(0, SALVO_N);
  S.nat[a].gold -= WPN.salvo.c;
  const sv = { a, o, left: SALVO_N, bld: 0, icpt: 0 };
  T.forEach((q, j) => { const b = silos[j % silos.length]; b.cd = S.time + SALVO_CD; S.salvoQ.push({ a, at: S.time + j * .24, silo: { x: b.x, y: b.y }, tx: q[0], ty: q[1], sv }); });
  return sv;
}
function stepSalvo() {
  for (let j = 0; j < S.salvoQ.length; j++) {
    const q = S.salvoQ[j]; if (q.at > S.time) continue;
    S.salvoQ.splice(j--, 1);
    pushMissile(q.a || S.pid, 'missile', q.silo, q.tx, q.ty, q.sv.o, q.sv); onP(q.a, () => sfx('launch', .55));
  }
}
/* wasale dołączają do salwy i nalotu zwierzchnika: rakiety ze swoich silosów
   (albo 2 ze stolicy za 600 złota), bombowce startują z ich stolic (2 na wasala, 700 złota) */
const VJ = { salvo: { silo: 3, cap: 2, c: 600 }, raid: { n: 2, c: 700 } };
function vassalJoin(kind, a, o, x, y, grp) {
  const T = S.nat[o], W = G.W; let add = 0;
  const tgts = k => { // budynki celu, potem losowe pola jego ziemi
    const L = S.bld.filter(b => b.owner === o).sort(() => rnd() - .5).slice(0, k).map(b => [b.x + .5, b.y + .5]);
    for (let t = 0; t < 30 && L.length < k; t++) { const i = sampleOwn(T, () => true); if (i >= 0) L.push([i % W + .5, ((i / W) | 0) + .5]); }
    while (L.length < k) L.push([T.lx, T.ly]);
    return L;
  };
  for (const v of vassalsOf(a)) {
    if (!v.alive || v.id === o || v.loy < 30 || v.cells < 15 || isAllied(v.id, o)) continue; // wasal bliski buntu odmawia
    const cx = v.cap >= 0 && S.owner[v.cap] === v.id ? v.cap % W : Math.floor(v.lx), cy = v.cap >= 0 && S.owner[v.cap] === v.id ? (v.cap / W) | 0 : Math.floor(v.ly);
    if (kind === 'salvo') {
      const silos = S.bld.filter(b => b.owner === v.id && b.type === 'silo' && b.cd <= S.time);
      let k = 0;
      if (silos.length) k = VJ.salvo.silo; else if (v.gold >= VJ.salvo.c) { k = VJ.salvo.cap; v.gold -= VJ.salvo.c; }
      if (!k) continue;
      tgts(k).forEach((q, j) => { const b = silos.length ? silos[j % silos.length] : { x: cx, y: cy }; if (silos.length) b.cd = S.time + SALVO_CD; S.salvoQ.push({ a: v.id, at: S.time + .6 + j * .3 + add * .05, silo: { x: b.x, y: b.y }, tx: q[0], ty: q[1], sv: grp }); });
      grp.left += k; grp.vas = (grp.vas || 0) + k; add += k;
    } else {
      if (v.gold < VJ.raid.c) continue;
      v.gold -= VJ.raid.c; const ax = cx + .5, ay = cy + .5;
      tgts(VJ.raid.n).forEach((q, j) => planeOut(v.id, ax, ay, q, .5 + j * .25, grp));
      grp.left += VJ.raid.n; grp.vas = (grp.vas || 0) + VJ.raid.n; add += VJ.raid.n;
    }
    addRel(v.id, o, -10); v.loy = Math.max(0, v.loy - 2);
  }
  return add;
}
function salvoDone(sv) { // jeden wspólny meldunek po ostatniej rakiecie
  if (--sv.left > 0) return;
  const n = S.nat[sv.o], tot = SALVO_N + (sv.vas || 0), hit = tot - sv.icpt;
  onP(sv.a || S.pid, () => log(`Salwa na ${nm(n)}${sv.vas ? ` (z wasalami)` : ''}: ${hit} z ${tot} trafia, zniszczone budynki: ${sv.bld}${sv.icpt ? `, zestrzelone rakiety: ${sv.icpt}` : ''}`, hit ? 'good' : 'bad', 'salvo', null, 9));
  if (!HUM(sv.a)) onP(sv.o, () => log(`Salwa ${nm(S.nat[sv.a])}: ${hit} z ${tot} rakiet trafia, tracisz budynki: ${sv.bld}${sv.icpt ? `. Tarcze strąciły ${sv.icpt}` : ''}`, hit ? 'bad' : 'good', 'salvo', null, 9));
}
/* ---------------- elektrownie i sprzedaż prądu ---------------- */
const PW_PER = 2, PW_REQ_T = 20, PW_DEP_T = 180;
const pwCap = () => Math.max(0, (P().cnt.plant - 1) * PW_PER);
const isCust = id => S.pw.cust.includes(id);
const pwHostile = id => sancOn(S.pid, id) || sancOn(id, S.pid) || S.attacks.some(k => (k.a === S.pid && k.t === id) || (k.a === id && k.t === S.pid));
const pwBase = n => Math.round(4 + n.cells * .008);
const pwPrice = n => pwBase(n) * (pwHostile(n.id) ? 2 : 1);
const pwDep = n => clamp((S.time - (n.pwT || S.time)) / PW_DEP_T, 0, 1); // uzależnienie od twojego prądu
const blackout = n => (n.blackT || 0) > S.time;
function cutPower(id, why) {
  const n = S.nat[id], W = S.pw, j = W.cust.indexOf(id); if (j < 0) return;
  W.cust.splice(j, 1); n.pwOn = false;
  const dur = Math.round(30 + 60 * pwDep(n)); n.blackT = S.time + dur; n.pwCd = S.time + 150; n.pwT = 0;
  if (why === 'cut') { addRel(id, S.pid, -20); log(`Odcinasz prąd: ${nm(n)} ma blackout na ${dur} s. Dochód −50%, wolniejszy przyrost, słabsza obrona`, 'good', 'plant', null, 9); }
  else if (why === 'cap') log(`Za mało elektrowni: ${nm(n)} traci prąd (blackout ${dur} s)`, 'bad', 'plant', null, 8);
}
function reqUI() {
  if (REM()) return;
  const el = $('pwReq'), L = S.bank.req;
  if (!S.pw.req && L && P().alive) {
    const n = S.nat[L.id], can = P().gold >= L.amt;
    el.hidden = false; el.dataset.k = 'loan'; $('pwI').innerHTML = svgI('bank');
    $('pwRT').innerHTML = `${nm(n)} prosi o pożyczkę ${fmt(L.amt)} złota`;
    $('pwRS').textContent = can ? `Odda 2× więcej: ${fmt(L.amt * 2)}, gdy zażądasz zwrotu. Bez złota odda połowę ziemi` : `Brakuje ci ${fmt(L.amt - P().gold)} złota`;
    $('pwY').disabled = !can; $('pwRB').style.width = clamp((L.end - S.time) / LOAN_REQ_T * 100, 0, 100) + '%';
    return;
  }
  pwReqUI();
}
function pwReqUI() {
  if (REM()) return;
  const r = S.pw.req, el = $('pwReq');
  if (!r || !P().alive) { el.hidden = true; return; }
  const n = S.nat[r.id];
  el.hidden = false; el.dataset.k = 'pw'; $('pwI').innerHTML = svgI('plant'); $('pwY').disabled = false;
  $('pwRT').innerHTML = `${nm(n)} prosi o prąd z twoich elektrowni`;
  $('pwRS').textContent = `Stały klient: zgadzasz się raz, a płaci ci ${fmt(pwPrice(n))} złota/s${pwHostile(r.id) ? ' (2× za sankcje lub wojnę)' : ''} co sekundę · wolne łącza: ${pwCap() - S.pw.cust.length}`;
  $('pwRB').style.width = clamp((r.end - S.time) / PW_REQ_T * 100, 0, 100) + '%';
}
function answerPower(ok) {
  const W = S.pw, r = W.req; if (!r) return;
  W.req = null; W.cd = S.time + 40 + rnd() * 30; const n = S.nat[r.id];
  if (ok && n.alive && W.cust.length < pwCap()) {
    W.cust.push(r.id); n.pwOn = true; n.pwT = S.time; addRel(r.id, S.pid, 8); sfx('build');
    log(`${nm(n)} jest teraz stałym klientem twojego prądu: płaci +${fmt(pwPrice(n))} złota/s, dopóki go nie odetniesz`, 'good', 'plant', null, 8);
  } else { n.pwCd = S.time + 300; if (ok !== null) addRel(r.id, S.pid, -4); sfx('click'); }
  reqUI();
}
function stepPower() {
  const W = S.pw, p = P();
  W.cust = W.cust.filter(id => S.nat[id].alive);
  const cap = p.alive ? pwCap() : 0;
  while (W.cust.length > cap) cutPower(W.cust[W.cust.length - 1], 'cap');
  if (W.req) { if (S.time > W.req.end || !S.nat[W.req.id].alive || !p.alive) answerPower(null); else pwReqUI(); return; }
  if (!p.alive || S.bank.req || W.cust.length >= cap || S.time < W.cd) return;
  W.cd = S.time + 6;
  const C = [];
  for (let m = 2; m < S.NN; m++) {
    const n = S.nat[m];
    if (!n.alive || n.isP || n.pwOn || isCust(m) || (n.pwCd || 0) > S.time || blackout(n) || S.adj[S.pid * S.NN + m] <= 0 || rel(m, S.pid) < -40) continue;
    if (S.attacks.some(k => (k.a === S.pid && k.t === m) || (k.a === m && k.t === S.pid))) continue;
    C.push(m);
  }
  if (!C.length) return;
  W.req = { id: C[ri(C.length)], end: S.time + PW_REQ_T }; sfx('ping', .5); reqUI();
}
$('stB').onclick = () => { if (S && S.phase === 'play') { sfx('click'); openDip(S.pid); } };
$('pwY').onclick = () => (S.pw.req ? answerPower(true) : answerLoan(true));
$('pwN').onclick = () => (S.pw.req ? answerPower(false) : answerLoan(false));

/* ---------------- bank i pożyczki ---------------- */
const LOAN_PER = 3, LOAN_WAIT = 45, LOAN_REQ_T = 20;
const loanCap = () => P().cnt.bank * LOAN_PER;
const loanOf = id => S.bank.loans.find(l => l.id === id) || null;
const loanAmt = n => Math.round(clamp(900 + n.cells * .45, 1000, 9000) / 100) * 100;
function stepBank() {
  const B = S.bank, p = P();
  B.loans = B.loans.filter(l => S.nat[l.id].alive);
  if (B.req) { if (S.time > B.req.end || !S.nat[B.req.id].alive || !p.alive) answerLoan(null); else reqUI(); return; }
  if (!p.alive || S.pw.req || B.loans.length >= loanCap() || S.time < B.cd) return;
  B.cd = S.time + 6;
  const C = []; let tw = 0;
  for (let m = 2; m < S.NN; m++) {
    const n = S.nat[m];
    if (!n.alive || n.isP || n.debtTo || loanOf(m) || (n.loanCd || 0) > S.time || rel(m, S.pid) < -30) continue;
    if (S.attacks.some(k => (k.a === S.pid && k.t === m) || (k.a === m && k.t === S.pid))) continue;
    const w = 1 / Math.sqrt(1 + n.cells / 400); C.push([m, w]); tw += w; // mniejsze państwa proszą częściej
  }
  if (!C.length) return;
  let r = rnd() * tw, id = C[0][0]; for (const [m, w] of C) { r -= w; if (r <= 0) { id = m; break; } }
  B.req = { id, amt: loanAmt(S.nat[id]), end: S.time + LOAN_REQ_T }; sfx('ping', .5); reqUI();
}
function answerLoan(ok) {
  const B = S.bank, r = B.req; if (!r) return;
  B.req = null; B.cd = S.time + 45 + rnd() * 35; const n = S.nat[r.id], p = P();
  if (ok && n.alive && p.gold >= r.amt && B.loans.length < loanCap()) {
    p.gold -= r.amt; n.gold += r.amt; B.loans.push({ id: r.id, amt: r.amt, owe: r.amt * 2, t: S.time }); n.debtTo = S.pid; addRel(r.id, S.pid, 10); sfx('build');
    log(`Pożyczasz ${fmt(r.amt)} złota państwu ${nm(n)}. Odda ${fmt(r.amt * 2)}, gdy zażądasz zwrotu`, 'good', 'bank', null, 8);
  } else { n.loanCd = S.time + 300; if (ok !== null) addRel(r.id, S.pid, -3); sfx('click'); }
  reqUI();
}
function debtAlarm(a, t) {
  const l = loanOf(t), n = S.nat[t]; if (!l || a === S.pid || !P().alive || (n.debtAl || 0) > S.time) return;
  n.debtAl = S.time + 45; sfx('alert', .5);
  log(`${nm(S.nat[a])} atakuje twojego dłużnika ${nm(n)}, który jest ci winien ${fmt(l.owe)}. Odzyskaj pieniądze, zanim go podbije: odda złoto albo połowę ziemi`, 'warn', 'dollar',
    [['Odzyskaj pieniądze', 'y', () => { if (loanOf(t)) { demandLoan(t, true); dipSig = ''; } }], ['Czekaj', '', () => {}]], 16);
}
function loanErr(l) { const w = Math.ceil(l.t + LOAN_WAIT - S.time); return w > 0 ? `Zwrotu możesz zażądać za ${w} s` : null; }
function demandLoan(id, force) {
  const l = loanOf(id), n = S.nat[id], p = P(); if (!l || !p.alive || !n.alive) return;
  const e = !force && loanErr(l); if (e) { hint(e, true); return; }
  S.bank.loans.splice(S.bank.loans.indexOf(l), 1); n.debtTo = 0;
  if (n.gold >= l.owe) {
    n.gold -= l.owe; p.gold += l.owe; addRel(id, S.pid, -5); sfx('build');
    log(`${nm(n)} spłaca dług: +${fmt(l.owe)} złota`, 'good', 'bank', null, 9); return;
  }
  // nie ma czym spłacić: oddaje połowę ziemi razem z budynkami (część bliżej ciebie)
  const W = G.W, cx = p.lx, cy = p.ly, capX = n.cap >= 0 ? n.cap % W : -99, capY = n.cap >= 0 ? (n.cap / W) | 0 : -99, cells = [];
  for (let i = 0; i < G.N; i++) if (S.owner[i] === id) { const x = i % W, y = (i / W) | 0; if (Math.abs(x - capX) <= 2 && Math.abs(y - capY) <= 2) continue; cells.push([(x - cx) ** 2 + (y - cy) ** 2, i]); }
  cells.sort((a, b) => a[0] - b[0]);
  const k = Math.floor(n.cells / 2); let bl = 0;
  quietB = true; for (let j = 0; j < k && j < cells.length; j++) { const i = cells[j][1]; if (S.bAt.has(i)) bl++; setOwner(i, S.pid); } quietB = false;
  n.troops *= .5; addRel(id, S.pid, -30); recount(); passes(); S.dirty = true; sfx('build');
  log(`${nm(n)} nie ma ${fmt(l.owe)} złota na spłatę i oddaje ci połowę ziemi: ${fmt(Math.min(k, cells.length))} pól i ${bl} ${bl === 1 ? 'budynek' : bl % 10 >= 2 && bl % 10 <= 4 && (bl % 100 < 10 || bl % 100 >= 20) ? 'budynki' : 'budynków'}`, 'good', 'bank', null, 12);
}

/* ---------------- cuda świata ---------------- */
const WON_T = 240, WON_EVERY = 300, WON_MAX = 3, WON_B = .2, WON_COL = '#ff5fb8';
const WON_NAMES = ['Różowy Kryształ', 'Pałac Jutrzenki', 'Wieża Zorzy'];
const WON_PRE = 20; // tyle sekund wcześniej widać, gdzie wyrośnie cud
function wonderSpot() {
  const W = G.W;
  for (let t = 0; t < 4000; t++) {
    const i = G.landIdx[ri(G.landIdx.length)], x = i % W, y = (i / W) | 0, o = S.owner[i];
    if (G.terr[i] < 2 || G.terr[i] > 5 || S.rad[i] > .1 || HUM(o) || S.bAt.has(i)) continue;
    if (x < 6 || y < 6 || x > W - 7 || y > G.H - 7 || S.won.some(w => Math.hypot(w.x - x, w.y - y) < 45)) continue;
    if (humans().some(h => { const c = S.nat[h].cap; return c >= 0 && Math.hypot(c % W - x, ((c / W) | 0) - y) < 25; })) continue;
    return { i, x, y, name: WON_NAMES[S.won.length % WON_NAMES.length] };
  }
  return null;
}
const wonWhere = i => (S.owner[i] ? `na ziemi ${nm(S.nat[S.owner[i]])}` : 'na ziemi niczyjej');
function showWon(w, soon) {
  if (REM()) { mpEv('won', { i: w.i, x: w.x, y: w.y, name: w.name }, soon); return; }
  const b = $('wonBan'); b.hidden = false; hintOff(); b.dataset.i = w.i;
  $('wonT').innerHTML = soon ? `Za ${WON_PRE} s pojawi się cud świata: <b>${w.name}</b>` : `Pojawił się cud świata: <b>${w.name}</b>`;
  $('wonS').innerHTML = `${wonWhere(w.i)}. Kto zajmie środek różowego kwadratu, zarabia o 20% więcej${soon ? '. Szykuj wojsko!' : '. Zdobądź go!'}`;
  clearTimeout(b._t); b._t = setTimeout(() => { b.hidden = true; }, soon ? WON_PRE * 1000 : 16000);
  sfx(soon ? 'ping' : 'alert', .6);
}
function camTo(x, y) { cam.x = x + .5; cam.y = y + .5; cam.z = Math.max(cam.z, 4); clampCam(); }
function spawnWonder(spot) {
  const w0 = spot && G.terr[spot.i] >= 2 ? spot : wonderSpot(); if (!w0) return null;
  const w = { i: w0.i, x: w0.x, y: w0.y, name: w0.name, o: S.owner[w0.i] };
  S.won.push(w); S.wonPre = null;
  logAll(`Pojawia się cud świata: ${w.name} ${wonWhere(w.i)}. Właściciel zarabia o 20% więcej. Zdobądź go!`, 'event', 'gem', [['Pokaż', '', camAct(w.x, w.y)]], 14);
  forHum(() => { if (P().alive) showWon(w, false); });
  return w;
}
$('wonBan').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !S) return;
  const i = +$('wonBan').dataset.i, x = i % G.W, y = (i / G.W) | 0;
  if (b.id === 'wonX') { $('wonBan').hidden = true; return; }
  camTo(x, y); sfx('click');
  if (b.id === 'wonP') { $('wonBan').hidden = true; if (S.phase === 'play' && P().alive && !(S.mode && S.mode.t === 'para')) setMode('w', 'para'); }
});
function wonderSecond() {
  if (S.nextWon && !S.wonPre && S.time >= S.nextWon - WON_PRE) { S.wonPre = wonderSpot(); if (S.wonPre) { const q = S.wonPre; logAll(`Za ${WON_PRE} s pojawi się cud świata ${wonWhere(q.i)}`, 'event', 'gem', [['Pokaż', '', camAct(q.x, q.y)]], 12); forHum(() => { if (P().alive) showWon(q, true); }); } }
  if (S.nextWon && S.time >= S.nextWon) { S.nextWon = S.won.length + 1 < WON_MAX ? S.time + WON_EVERY : 0; spawnWonder(S.wonPre); }
  for (let k = 1; k < S.NN; k++) S.nat[k].wonN = 0;
  for (const w of S.won) {
    const o = S.owner[w.i];
    if (o !== w.o) {
      if (HUM(o)) onP(o, () => log(`Zdobywasz cud świata ${w.name}: +20% złota`, 'good', 'gem', null, 9));
      if (HUM(w.o)) { const was = w.o; onP(was, () => log(`Tracisz cud świata ${w.name}${o ? ` na rzecz ${nm(S.nat[o])}` : ''}`, 'bad', 'gem', null, 9)); }
      w.o = o;
    }
    if (o) S.nat[o].wonN++;
  }
}
function drawWonArrows(sx, sy, rt) { // strzałki przy krawędzi ekranu do cudów, których nie masz
  const top = 70, bot = VH - (($('bar') && $('bar').offsetHeight) || 150) - 26, L = [...S.won.filter(w => w.o !== S.pid), ...(S.wonPre ? [S.wonPre] : [])];
  for (const w of L) {
    const x = sx(w.x + .5), y = sy(w.y + .5); if (x > 20 && x < VW - 20 && y > top && y < bot) continue;
    const cx = VW / 2, cy = (top + bot) / 2, dx = x - cx, dy = y - cy, k = Math.min((VW / 2 - 30) / Math.abs(dx || 1e-6), ((bot - top) / 2 - 8) / Math.abs(dy || 1e-6));
    const ax = cx + dx * k, ay = cy + dy * k, a = Math.atan2(dy, dx), pulse = .5 + .5 * Math.sin(rt * 4);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.fillStyle = WON_COL; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(10, -8); ctx.lineTo(10, 8); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.shadowColor = WON_COL; ctx.shadowBlur = 6 + 8 * pulse; plate(ax, ay, 24, WON_COL, 6); ctx.restore();
    drawIcon(ctx, 'gem', ax, ay, 16, '#ffd6ee', 2);
  }
}
function drawWonders(sx, sy, z, rt) {
  if (S.wonPre) { // zapowiedź: przerywany różowy kwadrat
    const q = S.wonPre, x = sx(q.x + .5), y = sy(q.y + .5), h = Math.max(4.5 * z, 11);
    ctx.save(); ctx.setLineDash([6, 5]); ctx.lineDashOffset = -rt * 18; ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,95,184,${.55 + .35 * Math.sin(rt * 5)})`;
    ctx.strokeRect(x - h, y - h, h * 2, h * 2); ctx.restore();
    const left = Math.max(0, Math.ceil(S.nextWon - S.time)); ctx.font = `700 ${clamp(z * 3, 12, 22)}px "Barlow Semi Condensed", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,10,14,.8)'; ctx.strokeText(left + ' s', x, y); ctx.fillStyle = '#ffd6ee'; ctx.fillText(left + ' s', x, y);
  }
  for (const w of S.won) {
    const x = sx(w.x + .5), y = sy(w.y + .5); if (!vis(x, y, 60)) continue;
    const h = Math.max(4.5 * z, 11), pulse = .5 + .5 * Math.sin(rt * 3);
    ctx.save();
    ctx.shadowColor = WON_COL; ctx.shadowBlur = 10 + 8 * pulse;
    ctx.fillStyle = `rgba(255,95,184,${.28 + .14 * pulse})`; ctx.fillRect(x - h, y - h, h * 2, h * 2);
    ctx.shadowBlur = 0; ctx.lineWidth = 2; ctx.strokeStyle = WON_COL; ctx.strokeRect(x - h, y - h, h * 2, h * 2);
    ctx.restore();
    const s = clamp(z * 3, 13, 30);
    plate(x, y, s, WON_COL, s * .22); drawIcon(ctx, 'gem', x, y, s * .72, '#ffd6ee', 2);
  }
}

/* ---------------- Rada Świata ---------------- */
const WC_T = 180, WC_BUY = [[1000, 2], [2000, 2], [3000, 3]];
function newWc() { return { next: WC_T, n: 0, ban: 0, truce: 0, boom: 0, emb: 0, embT: 0 }; }
const truceErr = () => (S.wc && S.wc.truce > S.time ? `Rozejm Rady Świata: jeszcze ${Math.ceil(S.wc.truce - S.time)} s` : null);
const wcVotes = n => 1 + Math.floor(n.cells / S.land * 10);
const WC_OPT = {
  emb: { n: 'Embargo na lidera', ic: 'sanction', d: o => `${S.nat[o.t].name}, największe państwo świata, przez 2 minuty zarabia o połowę mniej` },
  cond: { n: 'Potępienie', ic: 'nuke', d: o => `${S.nat[o.t].name} użyło broni jądrowej. Cały świat nakłada na nie sankcje` },
  ban: { n: 'Zakaz broni atomowej', ic: 'nuke', d: () => 'Przez 3 minuty nikt nie odpali atomówki ani bomby H' },
  aid: { n: 'Pomoc dla słabych', ic: 'aid', d: o => `${o.w.map(id => S.nat[id].name).join(', ')} dostają po 2500 złota i posiłki` },
  truce: { n: 'Rozejm światowy', ic: 'ally', d: () => 'Wszystkie wojny stają. Przez 45 s nikt nie atakuje innych państw' },
  lift: { n: 'Zniesienie sankcji', ic: 'release', d: () => 'Znikają wszystkie sankcje na świecie' },
  disarm: { n: 'Rozbrojenie', ic: 'troops', d: () => 'Każde państwo, także twoje, rozpuszcza 25% wojska' },
  boom: { n: 'Światowy boom', ic: 'gold', d: () => 'Przez 2 minuty wszyscy zarabiają o 40% więcej' },
};
let WC = null;
function wcOptions() {
  const live = S.nat.filter(n => n && n.alive), L = [];
  const lead = live.reduce((a, b) => (b.cells > a.cells ? b : a));
  const nuker = live.filter(n => n.nukes && S.time - n.lastNuke < 300).sort((a, b) => b.lastNuke - a.lastNuke)[0];
  if (nuker) L.push({ k: 'cond', t: nuker.id });
  const pool = [{ k: 'emb', t: lead.id }, { k: 'ban' }, { k: 'aid', w: live.slice().sort((a, b) => a.cells - b.cells).slice(0, 3).map(n => n.id) }, { k: 'disarm' }, { k: 'boom' }];
  if (S.attacks.some(k => k.t > 0)) pool.push({ k: 'truce' });
  if (S.sanc.some(v => v)) pool.push({ k: 'lift' });
  while (L.length < 3 && pool.length) L.push(pool.splice(ri(pool.length), 1)[0]);
  return L;
}
function wcPref(n, o, avgT) {
  switch (o.k) {
    case 'emb': case 'cond': return o.t === n.id ? -6 : isAllied(n.id, o.t) ? -2 : 1 + (rel(n.id, o.t) < 0 ? 1 : 0) + (S.nat[o.t].isP ? .8 : 0) + (o.k === 'cond' ? .6 : 0);
    case 'ban': return n.pers === 'hawk' && n.cnt.silo ? -1.5 : .5 + S.tension / 40 + (n.cnt.silo ? -.4 : .3);
    case 'aid': return o.w.includes(n.id) ? 3 : .1;
    case 'truce': { let v = .2; for (const k of S.attacks) { if (k.t === n.id && k.a) v += 1; if (k.a === n.id && k.t) v -= .7; } return v; }
    case 'lift': return n.sancBy ? 2 + n.sancBy * .2 : n.pers === 'trade' ? .6 : -.2;
    case 'disarm': return n.troops < avgT ? 1.3 : -.8;
    case 'boom': return .9 + (n.pers === 'trade' ? 1 : 0);
  }
  return 0;
}
function openCouncil() {
  S.wc.next = S.time + WC_T;
  if (WC || !P().alive || S.over) return;
  S.wc.n++;
  WC = { opts: wcOptions(), buy: 0, pick: -1, res: null, paused: S.paused };
  S.paused = true; if (aim) { for (const q of ptrs.values()) if (q.aim) q.aim = 'x'; aimEnd(); }
  $('council').hidden = false; renderCouncil(); sfx('alert', .5);
}
/* ---------------- zebranie zwołane przez gracza (mini Rada) ---------------- */
const MEET = {
  coal: { n: 'Koalicja wojenna', ic: 'attack', tg: true, d: t => `Kto się zgodzi, przez 3 minuty atakuje ${t} i nie napada na ciebie` },
  sanc: { n: 'Wspólne sankcje', ic: 'sanction', tg: true, d: t => `Kto się zgodzi, nakłada sankcje na ${t}` },
  peace: { n: 'Pakt o nieagresji', ic: 'ally', d: () => 'Kto się zgodzi, przez 4 minuty cię nie zaatakuje i wycofuje obecne ataki na ciebie' },
  aid: { n: 'Prośba o pomoc', ic: 'aid', d: () => 'Kto się zgodzi, przysyła ci część swojego skarbu (do 15%)' },
  lift: { n: 'Zniesienie sankcji', ic: 'release', d: () => 'Kto nakłada na ciebie sankcje i się zgodzi, znosi je' },
};
const MEET_C = 800, MEET_CD = 120, MEET_T = 180;
let MT = null;
function meetLeader(a) { let b = 0, bc = -1; for (const n of S.nat) if (n && n.alive && n.id !== a && !isAllied(a, n.id) && n.cells > bc) { bc = n.cells; b = n.id; } return b; }
function meetErr(a, k, t) {
  const A = S.nat[a];
  if (!MEET[k]) return 'Wybierz sprawę';
  if ((A.meetCd || 0) > S.time) return `Kolejne zebranie za ${Math.ceil(A.meetCd - S.time)} s`;
  if (A.gold < MEET_C) return `Zebranie kosztuje ${fmt(MEET_C)} złota`;
  if (MEET[k].tg) { const T = S.nat[t]; if (!T || !T.alive || t === a || isAllied(a, t)) return 'Wskaż państwo, przeciw któremu ma być decyzja'; }
  if (k === 'lift' && !S.nat.some(n => n && n.alive && n.id !== a && sancOn(n.id, a))) return 'Nikt nie nakłada na ciebie sankcji';
  return null;
}
function meetPref(n, a, k, t) { // >0: zgoda
  const A = S.nat[a], r = rel(n.id, a) / 25 + (isAllied(n.id, a) ? 1.5 : 0) + (hasEmb(a, n.id) ? 1.2 : 0) + (rnd() - .5) * 1.2;
  if (k === 'coal' || k === 'sanc') {
    const T = S.nat[t]; if (isAllied(n.id, t) || n.vas === t) return -9;
    let v = r * .6 - rel(n.id, t) / 25 + T.cells / S.land * 8 + (S.adj[n.id * S.NN + t] > 0 ? .4 : 0) + (T.cells / S.land > .2 ? 1 : 0);
    if (k === 'coal' && n.troops < T.troops * .3) v -= 1;
    return v - (k === 'coal' ? 1.4 : .8);
  }
  if (k === 'peace') return r + (A.troops > n.troops ? .6 : -.3) - (n.pers === 'aggr' ? .8 : 0) - (S.attacks.some(q => q.a === n.id && q.t === a) ? .7 : 0) - 1.1;
  if (k === 'aid') return r * 1.2 - (n.gold < 800 ? 9 : 0) - .9;
  if (k === 'lift') return r - (A.cells / S.land > .3 ? 1 : 0) - .2;
  return -9;
}
function meetApply(n, a, k, t) { // n się zgodził; zwraca przysłane złoto
  const A = S.nat[a];
  if (k === 'coal') { n.coal = { t, end: S.time + MEET_T }; n.pact = { w: a, end: S.time + MEET_T }; addRel(n.id, t, -25); addRel(n.id, a, 8); }
  else if (k === 'sanc') { S.sanc[n.id * S.NN + t] = 1; addRel(n.id, t, -12); addRel(n.id, a, 4); }
  else if (k === 'peace') { n.pact = { w: a, end: S.time + 240 }; for (let j = S.attacks.length - 1; j >= 0; j--) { const q = S.attacks[j]; if (q.a === n.id && q.t === a) endAttack(q, j); } addRel(n.id, a, 6); }
  else if (k === 'aid') { const g = Math.round(Math.min(n.gold * .15, 4000)); n.gold -= g; A.gold += g; addRel(n.id, a, 3); return g; }
  else if (k === 'lift') { S.sanc[n.id * S.NN + a] = 0; addRel(n.id, a, 5); }
  return 0;
}
function meetCall(k, t) {
  const a = S.pid, A = P(); k = String(k); t = t | 0;
  const e = meetErr(a, k, t); if (e) return e;
  if (!MEET[k].tg) t = 0;
  A.gold -= MEET_C; A.meetCd = S.time + MEET_CD;
  const T = t ? S.nat[t] : null, M = MEET[k], what = `${M.n}${T ? ` przeciw ${nm(T)}` : ''}`;
  const list = S.nat.filter(n => n && n.alive && n.id !== a && n.id !== t && (k !== 'lift' || sancOn(n.id, a))).sort((p, q) => q.cells - p.cells);
  const res = []; let yes = 0, gold = 0, bots = 0;
  for (const n of list) {
    if (n.isP) { res.push([n.id, 2]); continue; }
    bots++; const ok = n.vas === a || meetPref(n, a, k, t) > 0;
    if (ok) { yes++; gold += meetApply(n, a, k, t); }
    res.push([n.id, ok ? 1 : 0]);
  }
  calcSanctions();
  const yesN = res.filter(q => q[1] === 1).map(q => nm(S.nat[q[0]]));
  onP(a, () => log(`Zebranie: ${what}. ${yes ? `Zgoda: ${yes} z ${bots} (${yesN.slice(0, 5).join(', ')}${yesN.length > 5 ? '…' : ''})` : 'Nikt się nie zgodził'}${gold ? `. Pomoc: ${fmt(gold)} złota` : ''}`, yes ? 'good' : 'bad', 'meet', null, 12));
  if (T && T.isP) onP(t, () => log(`${nm(A)} zwołuje zebranie przeciw tobie: ${M.n}. ${yes ? `Zgadzają się: ${yesN.slice(0, 5).join(', ')}` : 'Nikt się nie zgodził'}`, yes ? 'bad' : 'dip', 'meet', null, 12));
  for (const n of list) if (n.isP) onP(n.id, () => log(`${nm(A)} zwołuje zebranie: ${what}. ${esc(M.d(T ? T.name : ''))}`, 'dip', 'meet', [
    ['Zgadzam się', 'y', () => { const v = P(); if (!v.alive || !S.nat[a].alive || (T && !T.alive)) return; const g = meetApply(v, a, k, t); calcSanctions(); onP(a, () => log(`${nm(v)} zgadza się: ${M.n}${g ? ` i przysyła ${fmt(g)} złota` : ''}`, 'good', 'meet', null, 9)); }],
    ['Odmawiam', 'n', () => { const v = P(); onP(a, () => log(`${nm(v)} odrzuca twoją propozycję: ${M.n}`, 'bad', 'meet', null, 8)); }]], 25));
  return { res, yes, bots, gold, k, t };
}
function openMeet() {
  if (!S || S.phase !== 'play' || S.over || !P() || !P().alive || MT || !$('council').hidden) return;
  MT = { k: null, t: meetLeader(S.pid), res: null, paused: S.paused, shown: 0 };
  if (!MP.on) S.paused = true;
  if (aim) { for (const q of ptrs.values()) if (q.aim) q.aim = 'x'; aimEnd(); }
  $('meet').hidden = false; renderMeet(); sfx('alert', .4);
}
function closeMeet() { if (!MT) return; clearTimeout(MT.tm); if (!MP.on) S.paused = MT.paused; MT = null; $('meet').hidden = true; }
function renderMeet() {
  const C = MT; if (!C || !S) return;
  const p = P();
  if (C.res) {
    const R = C.res, L = R.res, done = Math.min(C.shown, L.length), T = R.t ? S.nat[R.t] : null;
    const eff = { coal: `Państwa koalicji ruszają na ${T ? esc(T.name) : ''} i przez 3 minuty cię nie zaatakują.`, sanc: `Nakładają sankcje na ${T ? esc(T.name) : ''}.`, peace: 'Przez 4 minuty cię nie zaatakują.', aid: `Dostajesz ${fmt(R.gold)} złota.`, lift: 'Znoszą sankcje wobec ciebie.' }[R.k];
    $('mtN').textContent = 'Głosowanie';
    $('mtP').innerHTML = done < L.length ? `<b>${MEET[R.k].n}${T ? ` przeciw ${esc(T.name)}` : ''}</b>. Państwa decydują…` : !L.length ? 'Nikt nie przyszedł na zebranie.' : R.yes ? `<b>Zgoda: ${R.yes} z ${R.bots}.</b> ${eff}` : '<b>Nikt się nie zgodził.</b> Popraw relacje albo wybierz inną sprawę.';
    $('mtO').innerHTML = ''; $('mtT').innerHTML = '';
    $('mtV').innerHTML = `<div class="mtl">${L.map(([id, v], j) => { const n = S.nat[id], sh = j < done; return `<div class="mtr${sh ? (v === 1 ? ' y' : v === 0 ? ' n' : ' w') : ''}"><i style="background:${n.col}"></i><span>${esc(n.name)}</span><b>${!sh ? '…' : v === 1 ? svgI('ok', 'sm') + 'Za' : v === 0 ? svgI('close', 'sm') + 'Przeciw' : svgI('user', 'sm') + 'Gracz zdecyduje'}</b></div>`; }).join('')}</div>`;
    $('mtGo').textContent = 'Wróć do gry'; $('mtGo').disabled = done < L.length; $('mtX').hidden = true;
    return;
  }
  const cd = (p.meetCd || 0) - S.time;
  $('mtN').textContent = `Koszt ${fmt(MEET_C)} złota · skarb ${fmt(p.gold)}`;
  $('mtP').textContent = (MP.on ? 'Gra toczy się dalej. ' : 'Gra stoi. ') + 'Przedstaw jedną sprawę: każde państwo samo zdecyduje, czy się zgodzi. Chętniej zgadzają się przyjaciele i wrogowie twojego celu. Decyzja wiąże tylko tych, którzy powiedzą tak.';
  $('mtO').innerHTML = Object.entries(MEET).map(([k, m]) => `<button type="button" class="wco${C.k === k ? ' on' : ''}" data-k="${k}">${svgI(m.ic)}<span><b>${m.n}</b><small>${esc(m.d(m.tg ? (S.nat[C.t] ? S.nat[C.t].name : 'wskazane państwo') : ''))}</small></span></button>`).join('');
  const tg = C.k && MEET[C.k].tg ? S.nat.filter(n => n && n.alive && n.id !== S.pid && !isAllied(S.pid, n.id)).sort((a, b) => b.cells - a.cells).slice(0, 12) : [];
  $('mtT').innerHTML = tg.length ? `<div class="mth">Przeciw komu?</div><div class="mtcs">${tg.map(n => `<button type="button" class="mtc${n.id === C.t ? ' on' : ''}" data-t="${n.id}"><i style="background:${n.col}"></i><span>${esc(n.name)}</span><small>${(n.cells / S.land * 100).toFixed(1).replace('.', ',')}%</small></button>`).join('')}</div>` : '';
  $('mtV').innerHTML = cd > 0 ? `<p class="wcg">Kolejne zebranie możesz zwołać za ${Math.ceil(cd)} s</p>` : p.gold < MEET_C ? `<p class="wcg">Brakuje ${fmt(MEET_C - p.gold)} złota</p>` : '';
  $('mtGo').textContent = 'Zwołaj'; $('mtGo').disabled = !C.k || cd > 0 || p.gold < MEET_C; $('mtX').hidden = false;
}
$('mtO').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || !MT || MT.res) return; MT.k = b.dataset.k; sfx('click'); renderMeet(); });
$('mtT').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b || !MT || MT.res) return; MT.t = +b.dataset.t; sfx('click'); renderMeet(); });
$('mtX').onclick = () => { sfx('click'); closeMeet(); };
$('bMeet').onclick = () => openMeet();
$('mtGo').onclick = () => {
  if (!MT) return;
  if (MT.res) { sfx('click'); closeMeet(); return; }
  if (!MT.k) return;
  const r = meetCall(MT.k, MT.t);
  if (MP.c) { closeMeet(); hint('Zebranie zwołane. Odpowiedzi zobaczysz w wiadomościach'); return; }
  if (typeof r === 'string') { hint(r, true); return; }
  if (!r) return;
  MT.res = r; MT.shown = 0;
  const step = () => { if (!MT) return; MT.shown++; renderMeet(); if (MT.shown < r.res.length) { sfx('click', .3); MT.tm = setTimeout(step, 170); } else sfx(r.yes ? 'ping' : 'click'); };
  step();
};
function wcMine(nb) { const p = P(), v = vassals(); return { own: wcVotes(p), vas: v.reduce((c, n) => c + wcVotes(n), 0), buy: WC_BUY.slice(0, nb ?? (WC ? WC.buy : 0)).reduce((c, q) => c + q[1], 0) }; }
function renderCouncil() {
  if (REM()) return;
  const p = P(), C = WC; if (!C) return;
  $('wcN').textContent = `Sesja ${S.wc.n} · ${C.mp && S.wc.sess && !C.res ? `głosowanie kończy się za ${Math.max(0, Math.ceil(S.wc.sess.end - S.time))} s` : fmtT(S.time)}`;
  if (C.res) {
    const R = C.res, max = Math.max(1, ...R.tally);
    $('wcP').innerHTML = R.win >= 0 ? `Przyjęto: <b>${WC_OPT[C.opts[R.win].k].n}</b>. ${esc(WC_OPT[C.opts[R.win].k].d(C.opts[R.win]))}.` : 'Rada się rozeszła bez decyzji.';
    $('wcO').innerHTML = C.opts.map((o, j) => `<div class="wcr${j === R.win ? ' win' : ''}${j === C.pick ? ' me' : ''}"><div class="wcl">${svgI(WC_OPT[o.k].ic)}<b>${WC_OPT[o.k].n}</b><span>${R.tally[j]} gł.</span></div><div class="wcb"><i style="width:${R.tally[j] / max * 100}%"></i></div><div class="wcd">${R.who[j].map(id => `<i title="${esc(S.nat[id].name)}" style="background:${S.nat[id].col}"${id === S.pid ? ' class="p"' : ''}></i>`).join('')}</div></div>`).join('');
    $('wcV').innerHTML = ''; $('wcGo').textContent = 'Wróć do gry'; $('wcGo').disabled = false; $('wcSkip').hidden = true;
    return;
  }
  const m = wcMine(), tot = m.own + m.vas + m.buy;
  $('wcP').textContent = 'Delegaci wszystkich państw zebrali się, by zdecydować o losach świata. Wybierz rezolucję. Każde państwo ma 1 głos i 1 dodatkowy za każde 10% lądu.';
  $('wcO').innerHTML = C.opts.map((o, j) => `<button type="button" class="wco${j === C.pick ? ' on' : ''}" data-o="${j}">${svgI(WC_OPT[o.k].ic)}<span><b>${WC_OPT[o.k].n}</b><small>${esc(WC_OPT[o.k].d(o))}</small></span></button>`).join('');
  const nb = WC_BUY[C.buy];
  $('wcV').innerHTML = `<div class="wcm"><span>Twoje głosy</span><b>${tot}</b><small>kraj ${m.own}${m.vas ? ` · wasale ${m.vas}` : ''}${m.buy ? ` · przekupieni ${m.buy}` : ''}</small></div>
    <div class="wcbuy">${WC_BUY.map((q, j) => `<button type="button" data-buy="${j}" class="${j < C.buy ? 'done' : ''}" ${j !== C.buy || p.gold < q[0] ? 'disabled' : ''}>${svgI(j < C.buy ? 'ok' : 'gold', 'sm')}<span><b>+${q[1]} głosy</b><small>${fmt(q[0])} złota</small></span></button>`).join('')}</div>
    <p class="wcg">Przekup delegatów innych państw, żeby głosowali tak jak ty. Każda kolejna łapówka kosztuje więcej. Skarb: <b>${fmt(p.gold)}</b>${nb ? '' : ' · kupiłeś już wszystkie głosy'}</p>`;
  $('wcGo').textContent = C.pick < 0 ? 'Wybierz rezolucję' : 'Głosuj'; $('wcGo').disabled = C.pick < 0; $('wcSkip').hidden = false;
  if (C.mp) { $('wcP').textContent = 'Głosują wszyscy naraz, gra toczy się dalej. Głos możesz zmienić do końca odliczania. Każde państwo ma 1 głos i 1 dodatkowy za każde 10% lądu.'; $('wcGo').textContent = C.pick < 0 ? 'Zamknij' : 'Gotowe, wróć do gry'; $('wcGo').disabled = false; }
}
function voteCouncil(pick) {
  const C = WC, NN = S.NN, tally = C.opts.map(() => 0), who = C.opts.map(() => []), choice = {};
  const live = S.nat.filter(n => n && n.alive), avgT = live.reduce((c, n) => c + n.troops, 0) / live.length;
  C.pick = pick; if (pick >= 0) choice[S.pid] = pick;
  for (const n of live) if (!n.isP && !n.vas) { let b = 0, bv = -1e9; C.opts.forEach((o, j) => { const v = wcPref(n, o, avgT) + rnd() * 1.2; if (v > bv) { bv = v; b = j; } }); choice[n.id] = b; }
  for (const n of live) { const c = n.vas ? choice[n.vas] : choice[n.id]; if (c == null || c < 0) continue; tally[c] += wcVotes(n); who[c].push(n.id); }
  if (pick >= 0) tally[pick] += wcMine().buy;
  const max = Math.max(...tally), tops = tally.map((v, j) => (v === max ? j : -1)).filter(j => j >= 0);
  const win = max > 0 ? (tops.includes(pick) ? pick : tops[ri(tops.length)]) : -1;
  C.res = { tally, who, win };
  if (win >= 0) { const o = C.opts[win]; wcApply(o); log(`Rada Świata przyjmuje: ${WC_OPT[o.k].n}. ${esc(WC_OPT[o.k].d(o))}`, win === pick ? 'good' : 'dip', 'council', null, 12); }
  sfx(win === pick ? 'ping' : 'click'); renderCouncil();
}
function wcApply(o) {
  const NN = S.NN, W = S.wc;
  if (o.k === 'emb') { W.emb = o.t; W.embT = S.time + 120; for (let m = 1; m < NN; m++) if (m !== o.t && S.nat[m].alive && !isAllied(m, o.t)) addRel(m, o.t, -8); }
  else if (o.k === 'cond') { for (let m = 1; m < NN; m++) if (m !== o.t && S.nat[m].alive && !isAllied(m, o.t)) { S.sanc[m * NN + o.t] = 1; addRel(m, o.t, -15); } calcSanctions(); }
  else if (o.k === 'ban') W.ban = S.time + 180;
  else if (o.k === 'aid') for (const id of o.w) { const n = S.nat[id]; if (n.alive) { n.gold += 2500; n.troops += n.maxT * .3; } }
  else if (o.k === 'truce') { W.truce = S.time + 45; for (let j = S.attacks.length - 1; j >= 0; j--) { const k = S.attacks[j]; if (k.t > 0 && !ownVassal(k.a, k.t)) endAttack(k, j); } lastSig = ''; }
  else if (o.k === 'lift') { S.sanc.fill(0); calcSanctions(); }
  else if (o.k === 'disarm') { for (const n of S.nat) if (n && n.alive) n.troops *= .75; for (const k of S.attacks) k.troops *= .75; }
  else if (o.k === 'boom') W.boom = S.time + 120;
}
function closeCouncil() { if (!WC) return; S.paused = WC.paused; WC = null; $('council').hidden = true; }
function wcSecond() {
  const W = S.wc; if (!W) return;
  const end = (k, txt) => { if (W[k] && S.time >= W[k]) { W[k] = 0; logAll(txt, 'dip', 'council', null, 6); } };
  end('ban', 'Wygasa zakaz broni atomowej Rady Świata'); end('truce', 'Rozejm Rady Świata dobiegł końca'); end('boom', 'Światowy boom dobiegł końca');
  if (W.embT && S.time >= W.embT) { W.embT = 0; W.emb = 0; logAll('Embargo Rady Świata wygasa', 'dip', 'council', null, 6); }
  if (MP.on) mpCouncilStep();
  if (W.next && S.time >= W.next) { if (MP.on) mpCouncilOpen(); else openCouncil(); }
}
$('council').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !WC) return;
  if (b.dataset.o != null && !WC.res) { WC.pick = +b.dataset.o; if (WC.mp) { WC.myPick = WC.pick; WC.pickT = performance.now(); wcVote(WC.pick); } sfx('click'); renderCouncil(); return; }
  if (WC.mp && b.dataset.buy != null && !WC.res) { wcBuy(+b.dataset.buy); sfx('build'); return; }
  if (WC.mp && b.id === 'wcGo') { closeCouncil(); return; }
  if (WC.mp && b.id === 'wcSkip' && !WC.res) { wcVote(-1); closeCouncil(); return; }
  if (b.dataset.buy != null && !WC.res) { const j = +b.dataset.buy, q = WC_BUY[j], p = P(); if (j === WC.buy && p.gold >= q[0]) { p.gold -= q[0]; WC.buy++; sfx('build'); renderCouncil(); } return; }
  if (b.id === 'wcGo') { if (WC.res) closeCouncil(); else if (WC.pick >= 0) voteCouncil(WC.pick); return; }
  if (b.id === 'wcSkip' && !WC.res) voteCouncil(-1);
});

/* lotnictwo (tylko gracz): 5 bombowców startuje z jednego lotniska */
const RAID_N = 5, RAID_CD = 30, RAID_PRIO = ['factory', 'port', 'silo', 'city', 'sam', 'fort'];
const airportsOf = a => S.bld.filter(b => b.owner === a && b.type === 'airport');
const airports = () => airportsOf(S.pid);
function raidErr(o) {
  const p = P(), w = WPN.raid;
  if (!p.cnt.airport) return 'Nalot wymaga lotniska (klawisz 7)';
  if (!o || o === S.pid || !S.nat[o].alive) return 'Wskaż wrogie państwo';
  if (isVassal(o)) return `${S.nat[o].name} to twój wasal`;
  if (isAllied(S.pid, o)) return `${S.nat[o].name} to twój sojusznik`;
  const tr = truceErr(); if (tr) return tr;
  if (p.gold < w.c) return `Nalot kosztuje ${fmt(w.c)} złota, brakuje ${fmt(w.c - p.gold)}`;
  let cd = 1e9; for (const b of airports()) cd = Math.min(cd, b.cd - S.time);
  if (cd > 0) return `Bombowce tankują i biorą bomby: ${Math.ceil(cd)} s`;
  return null;
}
function raidTargets(o, x, y) {
  const n = S.nat[o], W = G.W;
  const T = S.bld.filter(b => b.owner === o && RAID_PRIO.includes(b.type)).map(b => [RAID_PRIO.indexOf(b.type) * 1e4 + Math.hypot(b.x - x, b.y - y), b]).sort((p, q) => p[0] - q[0]).slice(0, RAID_N).map(q => [q[1].x + .5, q[1].y + .5]);
  const far = (i, d) => T.every(q => Math.hypot(q[0] - i % W, q[1] - ((i / W) | 0)) > d);
  if (T.length < RAID_N && n.cap >= 0 && S.owner[n.cap] === o && far(n.cap, 2)) T.push([n.cap % W + .5, ((n.cap / W) | 0) + .5]);
  for (let k = 0; k < 12 && T.length < RAID_N; k++) { const i = sampleOwn(n, j => far(j, 8 - k * .6)); if (i >= 0) T.push([i % W + .5, ((i / W) | 0) + .5]); }
  while (T.length < RAID_N) T.push([n.lx, n.ly]);
  return T;
}
function fireRaid(o, x, y) {
  const e = raidErr(o); if (e) return e;
  const n = S.nat[o], rd = raidCore(S.pid, o, x, y);
  autoSanc(S.pid, o); addRel(S.pid, o, -18); n.lastAtkBy = S.pid; n.hitByP = true; markWar(o);
  const vx = vassalJoin('raid', S.pid, o, x, y, rd);
  sfx('launch', .6); hint(`Nalot: ${RAID_N} bombowców leci na ${n.name}${vx ? `, wasale dokładają ${vx}` : ''}`);
  return null;
}
function planeOut(a, ax, ay, q, wait, rd) { // jeden bombowiec; tarcza wroga w zasięgu celu może go zestrzelić
  const pl = { a, ax, ay, tx: q[0], ty: q[1], wait, t: 0, dur: Math.max(2.4, Math.hypot(q[0] - ax, q[1] - ay) / WPN.raid.v), back: false, rd, down: -1, sam: null, trail: [] };
  for (const b of S.bld) {
    if (b.type !== 'sam' || !b.owner || b.owner === a || isAllied(a, b.owner) || b.cd > S.time) continue;
    if ((b.x - q[0]) ** 2 + (b.y - q[1]) ** 2 <= SAM_R * SAM_R) { b.cd = S.time + 4; if (rnd() < .3) { pl.down = .74 + rnd() * .18; pl.sam = b; } break; }
  }
  S.planes.push(pl); noteStrike(a, rd.o, q[0], q[1]);
}
function raidCore(a, o, x, y) {
  const T = raidTargets(o, x, y), ap = airportsOf(a).filter(b => b.cd <= S.time).sort((q, r) => Math.hypot(q.x - x, q.y - y) - Math.hypot(r.x - x, r.y - y))[0];
  S.nat[a].gold -= WPN.raid.c; ap.cd = S.time + RAID_CD;
  const rd = { a, o, left: RAID_N, bld: 0, down: 0 };
  T.forEach((q, j) => planeOut(a, ap.x + .5, ap.y + .5, q, j * .2, rd));
  return rd;
}
const plPos = q => { const k = clamp(q.t, 0, 1), [x0, y0, x1, y1] = q.back ? [q.tx, q.ty, q.ax, q.ay] : [q.ax, q.ay, q.tx, q.ty]; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, Math.atan2(y1 - y0, x1 - x0)]; };
function stepPlanes(dt) {
  for (let j = S.planes.length - 1; j >= 0; j--) {
    const q = S.planes[j];
    if (q.wait > 0) { q.wait -= dt; continue; }
    q.t += dt / q.dur;
    if (!q.back && q.down > 0 && q.t >= q.down) {
      const [x, y] = plPos(q); S.planes.splice(j, 1);
      S.fx.push({ k: 'air', x, y, h: 0, t: 0, dur: .9 }); sfx('hit', .25);
      q.rd.down++; raidDone(q.rd); continue;
    }
    if (q.t < 1) continue;
    if (q.back) { S.planes.splice(j, 1); continue; }
    detonate({ a: q.a || S.pid, type: 'missile', tx: q.tx, ty: q.ty, o: q.rd.o, sv: q.rd });
    q.back = true; q.t = 0; q.trail = []; raidDone(q.rd);
  }
}
function raidDone(rd) { // jeden meldunek po ostatnim bombowcu
  if (--rd.left > 0) return;
  const n = S.nat[rd.o];
  onP(rd.a || S.pid, () => log(`Nalot na ${nm(n)}${rd.vas ? ` (z ${rd.vas} bombowcami wasali)` : ''}: zniszczone budynki: ${rd.bld}${rd.down ? `, zestrzelone bombowce: ${rd.down}` : ''}`, rd.bld ? 'good' : 'bad', 'bomber', null, 9));
  if (!HUM(rd.a)) onP(rd.o, () => log(`Nalot ${nm(S.nat[rd.a])}: tracisz budynki: ${rd.bld}${rd.down ? `. Tarcze strąciły bombowce: ${rd.down}` : ''}`, rd.bld ? 'bad' : 'good', 'bomber', null, 9));
}
function stepMissiles(dt) {
  for (let j = S.missiles.length - 1; j >= 0; j--) {
    const m = S.missiles[j]; m.t += dt / m.dur;
    if (m.icpt > 0 && m.t >= m.icpt) {
      S.missiles.splice(j, 1);
      const [x, y, h] = mPos(m, m.icpt);
      S.fx.push({ k: 'air', x, y, h, t: 0, dur: .9 });
      sfx('hit', .25);
      if (m.sv) { m.sv.icpt++; salvoDone(m.sv); continue; }
      for (const h of new Set([m.o, m.a, m.sam && m.sam.owner])) if (HUM(h)) onP(h, () => log(`Tarcza ${nm(S.nat[m.sam.owner])} przechwytuje: ${WPN[m.type].n.toLowerCase()} (${nm(S.nat[m.a])})`, 'good', 'sam', null, 8));
      continue;
    }
    if (m.t >= 1) { S.missiles.splice(j, 1); detonate(m); if (m.sv) salvoDone(m.sv); }
  }
}
function mPos(m, t) { return [m.sx + (m.tx - m.sx) * t, m.sy + (m.ty - m.sy) * t, Math.sin(Math.PI * t) * m.h]; }
function detonate(m) {
  if (m.type === 'starve') {
    let o = S.owner[(m.ty | 0) * G.W + (m.tx | 0)]; if (!o || o === m.a) o = m.o;
    const n = S.nat[o];
    S.fx.push({ k: 'boom', x: m.tx, y: m.ty, R: 9, t: 0, dur: 1.6, nuc: false, puffs: null });
    S.shake = Math.max(S.shake, 5); sfx('hit', .8);
    if (!n || !n.alive || o === m.a) return;
    let lost = n.troops * .5; n.troops -= lost;
    for (const k of S.attacks) if (k.a === o) { lost += k.troops * .5; k.troops *= .5; }
    for (const b of S.boats) if (b.a === o) { lost += b.troops * .5; b.troops *= .5; }
    onP(m.a, () => log(`Bomba głodowa: ${nm(n)} traci ${fmt(lost)} żołnierzy`, 'good', 'starve', null, 7));
    if (HUM(o)) onP(o, () => log(`Bomba głodowa ${nm(S.nat[m.a])}: tracisz ${fmt(lost)} żołnierzy`, 'bad', 'starve', null, 8));
    return;
  }
  if (m.type === 'para') {
    const A = S.nat[m.a], R = WPN.para.R; let tr = m.troops;
    S.fx.push({ k: 'ping', x: m.tx, y: m.ty, t: 0, dur: .9 });
    if (!A.alive) return;
    const cells = [];
    for (let y = Math.max(0, Math.floor(m.ty - R)); y <= Math.min(G.H - 1, Math.ceil(m.ty + R)); y++) for (let x = Math.max(0, Math.floor(m.tx - R)); x <= Math.min(G.W - 1, Math.ceil(m.tx + R)); x++) {
      const d = Math.hypot(x + .5 - m.tx, y + .5 - m.ty), i = y * G.W + x, o = S.owner[i];
      if (d > R || G.terr[i] < 2 || o === m.a || (o && isAllied(m.a, o) && !(o === m.o && ownVassal(m.a, o))) || S.rad[i] > .25) continue;
      cells.push([d, i]);
    }
    cells.sort((p, q) => p[0] - q[0]);
    let got = 0;
    for (const [, i] of cells) {
      const o = S.owner[i], tc = TCOST[G.terr[i]]; let cost = tc;
      if (ownVassal(m.a, o)) { const T = S.nat[o]; if (tr < cost) break; T.lastAtkBy = m.a; T.troops -= T.troops / Math.max(1, T.cells); }
      else if (o) { const T = S.nat[o], dens = Math.max(1, T.troops / Math.max(1, T.cells)), f = fortMul(i, o) * (T.isP ? DIFFS[CFG.diff].pd : 1); cost = tc * (1 + dens * 1.5) * f; if (tr < cost) break; T.troops = Math.max(0, T.troops - tc * dens * .42 / f); }
      if (tr < cost) break;
      tr -= cost; setOwner(i, m.a); got++;
    }
    A.troops += tr;
    onP(m.a, () => log(got ? `Desant ląduje i zajmuje ${got} pól` : 'Desant odparty: za silna obrona', got ? 'good' : 'bad', 'para', null, 5));
    if (got && m.o !== m.a && HUM(m.o)) onP(m.o, () => log(`Desant ${nm(A)} na twoim terytorium`, 'bad', 'para', null, 6));
    return;
  }
  if (m.type === 'omega') {
    let o = S.owner[(m.ty | 0) * G.W + (m.tx | 0)]; if (!o || o === m.a) o = m.o;
    const n = S.nat[o];
    S.fx.push({ k: 'boom', x: m.tx, y: m.ty, R: 16, t: 0, dur: 2.4, nuc: false, puffs: null });
    S.flash = Math.max(S.flash, .55); S.shake = Math.max(S.shake, 10); sfx('boom', .8);
    if (!n || !n.alive || o === m.a) return;
    for (let i = 0; i < G.N; i++) if (S.owner[i] === o) setOwner(i, 0, true);
    n.lastAtkBy = m.a; n.troops = 0; n.cells = 0;
    log(`Omega: ${nm(n)} znika z mapy. Ziemia i budynki czekają na zdobywcę.`, 'good', 'omega', null, 12);
    eliminate(n); recount(); S.dirty = true;
    return;
  }
  const w = WPN[m.type], R = w.R, W = G.W, H = G.H, cx = m.tx, cy = m.ty, A = S.nat[m.a];
  const nuclear = m.type !== 'missile';
  const hit = new Map();
  const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R)), y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const d = Math.hypot(x + .5 - cx, y + .5 - cy); if (d > R) continue;
    const i = y * W + x; if (G.terr[i] < 2) continue;
    const o = S.owner[i];
    if (o > 0) hit.set(o, (hit.get(o) || 0) + 1);
    if (nuclear) {
      S.rad[i] = Math.max(S.rad[i], .35 + .65 * (1 - d / R)); S.radAny = true;
      const p = d < R * .55 ? .97 : .97 * (1 - (d - R * .55) / (R * .45));
      if (o > 0 && rnd() < p) setOwner(i, 0);
    }
    const b = S.bAt.get(i);
    if (b && (nuclear || (d <= 2.6 && b.type !== 'airport'))) { if (m.sv && b.owner === m.sv.o) m.sv.bld++; destroyB(b); }
  }
  for (const q of S.ships) { const d = Math.hypot(q.x - cx, q.y - cy); if (d <= R + 1 && q.a !== m.a) { q.hp -= nuclear ? 1e4 : 75; if (q.hp <= 0) q.killed = m.a; } }
  let main = 0, mh = 0;
  for (const [o, c] of hit) {
    const n = S.nat[o]; if (c > mh && o !== m.a) { mh = c; main = o; }
    const dens = n.troops / Math.max(1, n.cells + (nuclear ? c : 0));
    const kill = nuclear ? c * dens * 1.4 + n.troops * .1 * Math.min(1, c / 150) : c * dens * 1.6 + 40;
    n.troops = Math.max(0, n.troops - kill);
  }
  S.fx.push({ k: 'boom', x: cx, y: cy, R, t: 0, dur: nuclear ? (m.type === 'hbomb' ? 4.2 : 3.2) : 1.1, nuc: nuclear, puffs: nuclear ? mkPuffs(R) : null });
  const dcam = Math.hypot(cx - cam.x, cy - cam.y) * cam.z;
  const near = clamp(1 - dcam / Math.max(VW, VH), 0, 1);
  if (nuclear) { S.flash = Math.max(S.flash, .3 + .5 * near); S.shake = Math.max(S.shake, (m.type === 'hbomb' ? 22 : 14) * (.35 + .65 * near)); sfx('boom', (m.type === 'hbomb' ? 1.2 : 1) * (.35 + .65 * near)); }
  else { S.shake = Math.max(S.shake, 4 * near); sfx('hit', .3 + .5 * near); }
  if (nuclear) {
    A.nukes++; A.lastNuke = S.time; onP(m.a, () => S.st.nukes++);
    S.tension = Math.min(100, S.tension + (m.type === 'hbomb' ? 30 : 18));
    const pen = m.type === 'hbomb' ? 34 : 24;
    for (let k = 1; k < S.NN; k++) if (k !== m.a && S.nat[k].alive) addRel(k, m.a, -pen * (isAllied(k, m.a) ? .5 : 1));
    if (main) addRel(main, m.a, -80);
    // świat reaguje sankcjami
    let sc = 0;
    for (let k = 1; k < S.NN; k++) {
      const n = S.nat[k]; if (k === m.a || !n.alive || n.isP || isAllied(k, m.a) || sancOn(k, m.a)) continue;
      if (rel(k, m.a) < -30 || rnd() < .55) { S.sanc[k * S.NN + m.a] = 1; sc++; }
    }
    const tgt = main ? ' w ' + nm(S.nat[main]) : '';
    logAll(`${m.type === 'hbomb' ? 'Bomba wodorowa' : 'Wybuch jądrowy'}: ${nm(A)} uderza${tgt}.${sc ? ` ${sc} ${sc === 1 ? 'państwo nakłada' : sc < 5 ? 'państwa nakładają' : 'państw nakłada'} sankcje.` : ''}`, 'nuke', m.type, null, 16);
    calcSanctions();
  } else if (HUM(main)) onP(main, () => log(`Rakieta ${nm(A)} trafia twoje terytorium`, 'bad', 'missile', null, 7));
}
function mkPuffs(R) { const a = []; for (let k = 0; k < 18; k++) { const an = rnd() * TAU, r = rnd() * R * .5; a.push({ x: Math.cos(an) * r, y: Math.sin(an) * r, r: R * (.18 + rnd() * .22), vx: (rnd() - .5) * .6, vy: -.4 - rnd() * .8 }); } return a; }

/* ---------------- dyplomacja ---------------- */
function calcSanctions() {
  const NN = S.NN;
  for (let b = 1; b < NN; b++) {
    const B = S.nat[b]; let pen = 0, cnt = 0, out = 0;
    for (let a = 1; a < NN; a++) {
      if (a === b) continue; const A = S.nat[a];
      if (!A.alive) { S.sanc[a * NN + b] = 0; continue; }
      if (S.sanc[a * NN + b]) { cnt++; pen += Math.min(.18, .05 + .3 * A.cells / S.land); }
      if (S.sanc[b * NN + a] && S.nat[a].alive) out++;
    }
    B.sancBy = cnt; B.sancOut = out; B.smul = clamp(1 - pen, .3, 1);
  }
}
function setSanc(a, b, v) {
  S.sanc[a * S.NN + b] = v ? 1 : 0;
  addRel(a, b, v ? -18 : 6);
  calcSanctions();
}
function makeAlly(a, b) {
  S.ally[a * S.NN + b] = S.ally[b * S.NN + a] = 1;
  S.sanc[a * S.NN + b] = S.sanc[b * S.NN + a] = 0;
  addRel(a, b, 15);
  endBlocWars();
  calcSanctions();
}
function breakAlly(a, b, betray) {
  S.ally[a * S.NN + b] = S.ally[b * S.NN + a] = 0;
  addRel(a, b, betray ? -45 : -15);
  if (betray) for (let k = 1; k < S.NN; k++) if (k !== a && k !== b) addRel(k, a, -6);
}
function offerAlly(n) {
  n.pending = true; n.offerCd = S.time + 90;
  const el = log(`${nm(n)} proponuje ci sojusz`, 'dip', 'ally', [['Przyjmij', 'y', () => { if (n.alive && P().alive && !n.vas) { makeAlly(S.pid, n.id); log(`Sojusz z ${nm(n)} zawarty`, 'good', 'ally', null, 8); } n.pending = false; }], ['Odrzuć', '', () => { addRel(S.pid, n.id, -8); n.pending = false; }]], 25, () => { n.pending = false; });
  sfx('ping');
  return el;
}
function playerPropose(id) {
  const n = S.nat[id], me = S.pid;
  if (n.isP) { // propozycja dla innego gracza: on decyduje
    if ((n.pend || 0) > S.time) { hint(`${n.name} jeszcze nie odpowiedział na twoją propozycję`, true); return; }
    n.pend = S.time + 30; const M = P();
    onP(id, () => log(`Gracz ${nm(M)} proponuje ci sojusz`, 'dip', 'ally', [['Przyjmij', 'y', () => { n.pend = 0; if (!n.alive || !M.alive || isAllied(me, id)) return; makeAlly(me, id); log(`Sojusz z ${nm(M)} zawarty`, 'good', 'ally', null, 8); onP(me, () => log(`${nm(n)} przyjmuje sojusz`, 'good', 'ally', null, 8)); }], ['Odrzuć', '', () => { n.pend = 0; onP(me, () => log(`${nm(n)} odrzuca propozycję sojuszu`, 'dip', 'unally', null, 8)); }]], 25));
    hint(`Propozycja sojuszu wysłana do ${n.name}`); return;
  }
  if (n.offerCd > S.time) { hint(`${n.name} rozważa twoją poprzednią propozycję`, true); return; }
  n.offerCd = S.time + 30;
  const r = rel(me, id), share = P().cells / S.land;
  const ok = r > (hasEmb(me, id) ? 8 : 22) && share < .38 && allyCount(id) < 3 && !(S.time - P().lastNuke < 120) && !sancOn(id, me);
  setTimeout(() => {
    if (!S || !n.alive || n.vas || !S.nat[me] || !S.nat[me].alive) return;
    onP(me, () => {
      if (ok) { makeAlly(me, id); log(`${nm(n)} przyjmuje sojusz`, 'good', 'ally', null, 8); }
      else { addRel(me, id, -3); log(`${nm(n)} odrzuca propozycję sojuszu`, 'dip', 'unally', null, 8); }
      renderDip();
    });
  }, 700);
}
/* ---------------- wasale i rozkazy ---------------- */
const TRIB = .25, ORD_T = 60, VAS_MAX = 3, VAS_BOT = 2;
const power = id => { let v = S.nat[id].troops; for (const k of S.attacks) if (k.a === id) v += k.troops; for (const b of S.boats) if (b.a === id) v += b.troops; return v; };
const fx1 = v => (v >= 10 ? String(Math.round(v)) : v.toFixed(1)).replace('.', ',');
function surrenderInfo(id) {
  const p = P(), n = S.nat[id], r = power(S.pid) / Math.max(1, power(id));
  if (n.isP) return { r, need: 0, big: false, full: false, owned: true, ok: false, txt: 'Inny gracz nie skapituluje na żądanie. Pokonaj go w walce' };
  if (n.vas && n.vas !== S.pid) return { r, need: 0, big: false, full: false, owned: true, ok: false, txt: `Wasal ${S.nat[n.vas].name}: pokonaj zwierzchnika albo poczekaj na bunt` };
  const nv = vassals().length, full = nv >= VAS_MAX;
  let need = 3 + .5 * nv;
  if (S.attacks.some(k => k.a === S.pid && k.t === id)) need -= .6;
  if (n.cells < n.peak * .5) need -= .6;
  if (n.pers === 'aggr' || n.pers === 'hawk') need += .4; else if (n.pers === 'trade') need -= .3;
  need = Math.max(1.5, need);
  const big = n.cells > p.cells * .6;
  return { r, need, big, full, ok: S.time >= 60 && !full && !big && r >= need, txt: S.time < 60 ? `Możliwe po pierwszej minucie gry (${Math.ceil(60 - S.time)} s)` : full ? `Masz już ${VAS_MAX} wasali. Wciel któregoś albo uwolnij` : big ? 'Kraj jest na to za duży (maks. 60% twojego)' : `Przewaga wojska ${fx1(r)}×, potrzeba ${fx1(need)}×` };
}
function demandSurrender(id) {
  const n = S.nat[id];
  if (!P().alive || !n.alive || isAllied(S.pid, id)) return;
  if (n.demCd > S.time) { hint(`${n.name} odpowie na kolejne żądanie za ${Math.ceil(n.demCd - S.time)} s`, true); return; }
  const c = surrenderInfo(id); if (c.full || c.owned || S.time < 60) { hint(c.txt, true); return; }
  if (c.ok) { makeVassal(n); sfx('ping'); }
  else { n.demCd = S.time + 20; addRel(S.pid, id, -10); log(`${nm(n)} odrzuca żądanie kapitulacji`, 'dip', 'crown', null, 8); }
}
function makeVassal(n, L = S.pid, silent = false) {
  const NN = S.NN, id = n.id, allyWas = {}; for (const h of humans()) allyWas[h] = h !== L && S.ally[h * NN + id] === 1;
  for (const v of vassalsOf(id)) freeVassal(v, false, true); // jego własni wasale odzyskują wolność
  n.vas = L; n.vasT = S.time; n.loy = 70; n.ord = null; n.pending = false; n.lastAtkBy = 0; if (HUM(L)) n.hitByP = false;
  for (let m = 1; m < NN; m++) {
    S.ally[id * NN + m] = S.ally[m * NN + id] = 0;
    if (isAllied(id, m)) { S.sanc[id * NN + m] = S.sanc[m * NN + id] = 0; const v = Math.max(20, rel(id, m)); S.rel[id * NN + m] = S.rel[m * NN + id] = v; }
  }
  S.base[L * NN + id] = S.base[id * NN + L] = 35;
  if (HUM(L)) onP(L, () => { if (S.spies) S.spies = S.spies.filter(q => q.t !== id); });
  buildLut(n); endBlocWars(id); calcSanctions(); S.dirty = true;
  if (!silent) forHum(() => { if (L === S.pid) log(`${nm(n)} kapituluje i zostaje twoim wasalem`, 'good', 'crown', null, 12); else log(`${nm(n)} kapituluje przed ${nm(S.nat[L])}${allyWas[S.pid] ? '. Wasz sojusz wygasa' : ''}`, allyWas[S.pid] ? 'bad' : 'dip', 'crown', null, 7); });
}
function freeVassal(n, revolt, quiet = false) {
  if (HUM(n.vas) && n.vas !== S.pid) return void asP(n.vas, () => freeVassal(n, revolt, quiet));
  const L = n.vas, j = L * S.NN + n.id, j2 = n.id * S.NN + L, own = L === S.pid && findAttack(S.pid, n.id);
  if (own) endAttack(own);
  n.vas = 0; n.ord = null; n.trib = 0; n.demCd = S.time + 60; buildLut(n); S.dirty = true;
  S.rel[j] = S.rel[j2] = revolt ? -45 : 45; S.base[j] = S.base[j2] = revolt ? -25 : 40;
  if (quiet) return;
  if (L !== S.pid) { logAll(`${nm(n)} ${revolt ? 'zrywa wasalstwo wobec' : 'uwalnia się spod władzy'} ${nm(S.nat[L])}`, 'event', 'crown', null, 6); return; }
  log(revolt ? `${nm(n)} zrywa wasalstwo i ogłasza niepodległość` : `${nm(n)} odzyskuje niepodległość`, revolt ? 'bad' : 'dip', revolt ? 'crown' : 'release', null, 12);
}
// wcielenie: lojalny wasal po minucie staje się częścią kraju
const ANX_T = 60, ANX_L = 90;
const annexCost = n => Math.round((1000 + n.cells * 1.5) / 100) * 100;
function annexErr(n) {
  const w = Math.ceil(n.vasT + ANX_T - S.time);
  return w > 0 ? `Możliwe za ${w} s` : n.loy < ANX_L ? `Potrzebna lojalność ${ANX_L}%` : P().gold < annexCost(n) ? `Koszt ${fmt(annexCost(n))} złota` : null;
}
function absorbVassal(n) { // cała ziemia, budynki i część armii przechodzą do zwierzchnika
  const id = n.id, L = S.nat[n.vas], lid = n.vas;
  quietB = true; for (let i = 0; i < G.N; i++) if (S.owner[i] === id) setOwner(i, lid); quietB = false;
  L.troops += power(id) * .6; L.gold += n.gold; n.gold = 0; n.troops = 0; n.lastAtkBy = 0;
  eliminate(n); recount(); passes(); S.dirty = true;
}
function annexVassal(id) {
  const n = S.nat[id], p = P(); if (!p.alive || !n.alive || !isVassal(id)) return;
  const e = annexErr(n); if (e) { hint(e, true); return; }
  p.gold -= annexCost(n); absorbVassal(n); sfx('build');
  log(`${nm(n)} zostaje wcielone do twojego państwa`, 'good', 'annex', null, 12);
}
function stepVassals() {
  for (let k = 2; k < S.NN; k++) {
    const n = S.nat[k]; if (!n.alive || !n.vas) continue;
    const L = S.nat[n.vas], mineP = HUM(n.vas);
    if (!L.alive) { freeVassal(n, false, true); continue; }
    if (mineP && vasTaken(n.id)) continue; // w trakcie przejmowania nie buntuje się
    const r = power(n.vas) / Math.max(1, power(n.id)), l0 = n.loy;
    n.loy = clamp(n.loy + (r < 1 ? -1 : r < 1.3 ? -.4 : r >= 1.8 ? .35 : 0), 0, 100);
    if (mineP && l0 >= 30 && n.loy < 30) onP(n.vas, () => log(`${nm(n)} szykuje bunt: odbuduj armię albo wyślij pomoc`, 'bad', 'crown', null, 10));
    if (n.loy <= 0) { freeVassal(n, true); continue; }
    // bot po kilku minutach wciela lojalnego wasala
    if (!mineP && S.time - n.vasT > 300 && n.loy >= 85 && L.cells < S.land * .3 && L.gold > annexCost(n) && rnd() < .02) { // potęga ponad 30% świata już nie wciela
      const who = nm(n); L.gold -= annexCost(n); absorbVassal(n); logAll(`${nm(L)} wciela ${who} do swojego państwa`, 'event', 'annex', null, 6);
    }
  }
}
// bot podporządkowuje sobie słabszego sąsiada
function botVassal(n) {
  const D = DIFFS[CFG.diff];
  if (n.vas || S.time < 200 || vassalsOf(n.id).length >= VAS_BOT || rnd() > .3 * D.ai) return;
  const pw = power(n.id); let best = 0, bs = 1;
  for (let m = 2; m < S.NN; m++) {
    const M = S.nat[m];
    if (m === n.id || !M.alive || M.isP || M.vas || S.adj[n.id * S.NN + m] <= 0 || M.cells > n.cells * .5 || vassalsOf(m).length) continue;
    let need = 3.2;
    if (findAttack(n.id, m)) need -= .7;
    if (M.cells < M.peak * .5) need -= .5;
    if (M.pers === 'aggr' || M.pers === 'hawk') need += .4;
    if (S.ally[n.id * S.NN + m]) need += .6;
    const v = pw / Math.max(1, power(m)) / need;
    if (v > bs) { bs = v; best = m; }
  }
  if (best) makeVassal(S.nat[best], n.id);
}
function wakeVassals(a) { for (let k = 2; k < S.NN; k++) { const n = S.nat[k]; if (n.alive && n.vas === a) n.nextThink = Math.min(n.nextThink, S.time + .3 + rnd() * .7); } }
// gracz kogoś atakuje: wasale ruszają za nim
function markWar(t) {
  if (hasEmb(S.pid, t)) closeEmbassy(S.pid, t, `${nm(S.nat[t])} wydala twoją ambasadę po twoim ataku`);
  S.nat[t].warT = S.time; (S.nat[t].warBy || (S.nat[t].warBy = {}))[S.pid] = S.time; wakeVassals(S.pid);
}
function flushJoinNews() {
  for (const [t, set] of S.joinNews) {
    const T = S.nat[t], L = [...set].map(id => S.nat[id]).filter(n => n && n.alive && n.vas === S.pid); set.clear();
    if (!T || !T.alive || !L.length || (T.joinCd || 0) > S.time) continue;
    T.joinCd = S.time + 40;
    log(L.length === 1 ? `Wasal ${nm(L[0])} atakuje z tobą ${nm(T)}` : `Wasale (${L.length}) atakują z tobą ${nm(T)}`, 'good', 'crown', null, 6);
  }
  S.joinNews.clear();
}
function nearestCoast(id, cx, cy) {
  let best = -1, bd = 1e9;
  for (const i of G.coastIdx) if (S.owner[i] === id) { const d = Math.hypot(i % G.W - cx, ((i / G.W) | 0) - cy); if (d < bd) { bd = d; best = i; } }
  return best;
}
function strikeAt(n, t, frac) { // atak lądem, a bez wspólnej granicy desant
  if (n.troops < 40) return false;
  if (S.adj[n.id * S.NN + t] > 0 && startAttack(n.id, t, n.troops * frac)) return true;
  if (S.time < n.seaCd || n.boats >= 2 || !(S.coast[n.id] > 0) || !(S.coast[t] > 0)) return false;
  n.seaCd = S.time + 9;
  const L = nearestCoast(t, n.dx ?? n.lx, n.dy ?? n.ly);
  return L >= 0 && !launchBoat(n.id, L, n.troops * Math.min(.45, frac));
}
function warTargets(n) { // z kim walczy zwierzchnik
  const L = new Map(), add = (t, v) => { if (t && t !== n.id && S.nat[t].alive && !isAllied(n.id, t)) L.set(t, Math.max(L.get(t) || 0, v + (S.adj[n.id * S.NN + t] > 0 ? 5 : 0))); };
  for (const k of S.attacks) { if (k.a === n.vas) add(k.t, 3); if (k.t === n.vas) add(k.a, 2); }
  for (const b of S.boats) if (b.a === n.vas) add(b.t, 3);
  if (HUM(n.vas)) for (let m = 1; m < S.NN; m++) if (S.time - ((S.nat[m].warBy || {})[n.vas] ?? -1e9) < 25) add(m, 1);
  return [...L].sort((p, q) => q[1] - p[1]).map(q => q[0]);
}
function pressOn(n, t) { // natarcie na wskazanego wroga + rakiety, jeśli ma silos
  const k = findAttack(n.id, t), tr = n.troops / n.maxT;
  if (n.cnt.silo && n.gold > WPN.missile.c * 1.5 && rnd() < .35) aimAt(n, S.nat[t], 'missile');
  if (!(k ? tr > .5 : tr > .1)) return false;
  if (strikeAt(n, t, .5)) return true;
  // wasal bez drogi do wroga dosyła posiłki do natarcia zwierzchnika
  if (!n.vas || n.ord || k || n.boats || S.time < (n.helpCd || 0) || tr < .3 || S.adj[n.id * S.NN + t] > 0) return false;
  const la = findAttack(n.vas, t); if (!la) return false;
  const x = n.troops * .3; n.helpCd = S.time + 10; n.troops -= x; la.troops += x * .9;
  return true;
}
function ordThink(n) {
  const o = n.ord;
  if (o.k === 'def') {
    if (n.gold > 3000 && n.troops < n.maxT * .5) mobilize(n);
    for (const k of S.attacks) if (k.t === n.id && k.a && k.a !== n.vas) { startAttack(n.id, k.a, Math.min(n.troops * .5, k.troops)); return; }
    return;
  }
  pressOn(n, o.t);
}
function giveOrder(id, k, t = 0) {
  const n = S.nat[id];
  if (!P().alive || !n || !n.alive || n.isP || !isAllied(S.pid, id) || (n.vas && n.vas !== S.pid)) return;
  if (k === 'free') { n.ord = null; hint(n.vas ? `${n.name} znów idzie za tobą` : `${n.name} ma wolną rękę`); return; }
  if (k === 'atk') {
    const T = S.nat[t];
    if (!T || !T.alive || t === id || t === S.pid || isAllied(id, t)) { hint('Wskaż wrogie państwo', true); return; }
    if (!canReach(n, t)) { log(`${nm(n)} nie ma jak dotrzeć do ${nm(T)}`, 'dip', 'order', null, 7); return; }
  }
  if (!n.vas) {
    if (rel(S.pid, id) < (k === 'atk' ? 25 : 10)) { log(`${nm(n)} odmawia wykonania rozkazu: za słabe relacje`, 'dip', 'order', null, 8); return; }
    addRel(S.pid, id, k === 'atk' ? -8 : -2);
  }
  n.ord = { k, t, end: S.time + ORD_T }; n.nextThink = S.time; n.seaCd = 0;
  if (k === 'def') for (let j = S.attacks.length - 1; j >= 0; j--) if (S.attacks[j].a === id) endAttack(S.attacks[j], j);
  log(`${nm(n)} wykonuje rozkaz: ${k === 'atk' ? 'atak na ' + nm(S.nat[t]) : 'obrona kraju'}`, 'good', 'order', null, 7);
}
function canReach(n, t) {
  if (S.adj[n.id * S.NN + t] > 0) return true;
  if (!(S.coast[n.id] > 0) || !(S.coast[t] > 0)) return false;
  const L = nearestCoast(t, n.dx ?? n.lx, n.dy ?? n.ly), path = L >= 0 ? waterPath(n.id, L) : null;
  return !!path && path.length <= 650;
}
function orderTargets(n) {
  const L = [];
  for (let m = 1; m < S.NN; m++) {
    const M = S.nat[m]; if (m === n.id || m === S.pid || !M.alive || isAllied(n.id, m)) continue;
    const land = S.adj[n.id * S.NN + m] > 0; if (!land && !(S.coast[n.id] > 0 && S.coast[m] > 0)) continue;
    const war = S.time - M.warT < 40 || S.attacks.some(k => (k.a === S.pid && k.t === m) || (k.a === m && k.t === S.pid));
    L.push({ m, land, v: (war ? 400 : 0) + (land ? 1000 : 0) - Math.hypot(M.lx - n.lx, M.ly - n.ly) });
  }
  return L.sort((p, q) => q.v - p.v).slice(0, 6);
}
function sendAid(id) {
  const p = P(), amt = Math.floor(p.gold * .25);
  if (amt < 50) { hint('Za mało złota na pomoc', true); return; }
  p.gold -= amt; S.nat[id].gold += amt; addRel(S.pid, id, Math.min(25, amt / 60));
  if (isVassal(id)) S.nat[id].loy = Math.min(100, S.nat[id].loy + Math.min(30, amt / 50));
  log(`Wysłano pomoc dla ${nm(S.nat[id])}: ${fmt(amt)} złota`, 'dip', 'aid', null, 7);
}
function diplomacySecond() {
  const NN = S.NN, adj = S.adj;
  for (let a = 1; a < NN; a++) {
    if (!S.nat[a].alive) continue;
    for (let b = a + 1; b < NN; b++) {
      if (!S.nat[b].alive) continue;
      const j = a * NN + b; let r = S.rel[j];
      r += (S.base[j] - r) * .006;
      const al = isAllied(a, b);
      if (adj[j] > 0 && !al) r -= .05;
      if (al) r += .08;
      S.rel[j] = S.rel[b * NN + a] = clamp(r, -100, 100);
    }
  }
  for (const k of S.attacks) {
    if (!k.t || ownVassal(k.a, k.t)) continue;
    addRel(k.a, k.t, -.5);
    for (const k2 of S.attacks) if (k2.a === k.a && k2.t && k2.t !== k.t) addRel(k.t, k2.t, .25);
  }
  // nieufność wobec lidera
  let lead = 0, ls = 0; for (let k = 1; k < NN; k++) { const n = S.nat[k]; if (n.alive && n.cells > ls) { ls = n.cells; lead = k; } }
  const sh = ls / S.land;
  if (sh > .2) for (let k = 1; k < NN; k++) if (k !== lead && !isAllied(k, lead)) addRel(k, lead, -.22 * sh / .2 * (hasEmb(lead, k) ? .35 : 1)); // ambasada łagodzi nieufność
  if (sh > .28) for (let a = 2; a < NN; a++) { if (a === lead || !S.nat[a].alive || rel(a, lead) > -20) continue; for (let b = a + 1; b < NN; b++) if (b !== lead && S.nat[b].alive && rel(b, lead) < -20) addRel(a, b, .18); }
}
function botDip(n) {
  if (n.vas) return; // wasal nie prowadzi własnej polityki
  botVassal(n);
  const NN = S.NN, id = n.id;
  for (let m = 1; m < NN; m++) {
    if (m === id) continue; const M = S.nat[m];
    if (!M.alive) continue;
    const r = rel(id, m), sc = sancOn(id, m), al = isAllied(id, m);
    if (!sc && !al && (r < -55 || (S.time - M.lastNuke < 60 && rnd() < .4))) {
      setSanc(id, m, 1);
      if (HUM(m)) onP(m, () => S.sancNews.on.push(n));
    } else if (sc && r > -22 && S.time - M.lastNuke > 150) {
      setSanc(id, m, 0);
      if (HUM(m)) onP(m, () => S.sancNews.off.push(n));
    }
    if (M.vas) continue;
    if (al && r < -5) { breakAlly(id, m, false); onP(m, () => log(`${nm(n)} zrywa z tobą sojusz`, 'bad', 'unally', null, 10)); }
    else if (!al && r > (hasEmb(m, id) ? 26 : 36) && allyCount(id) < 2 && allyCount(m) < 3 && rnd() < (hasEmb(m, id) ? .14 : .07)) {
      if (M.isP) onP(m, () => { if (!n.pending && S.time > n.offerCd && P().alive) offerAlly(n); });
      else if (r > 38 && !M.isP) { makeAlly(id, m); }
    }
  }
}

/* ---------------- ekonomia ---------------- */
function economy(dt) {
  const D = DIFFS[CFG.diff], tb = S.tb && S.tb.length === S.NN ? S.tb.fill(0) : (S.tb = new Float64Array(S.NN));
  for (let k = 1; k < S.NN; k++) {
    const n = S.nat[k]; if (!n.alive || n.cells <= 0) continue;
    const c = n.cnt, dm = n.isP ? D.pg : D.g;
    const cp = Math.pow(n.cells, .9), share = n.cells / S.land, ov = n.isP && D.pg > 1 ? 0 : Math.max(0, share - .2);
    n.maxT = (600 + cp * 9 + c.city * 2500 + (n.cap >= 0 ? 1200 : 0)) * (1 - .5 * ov) * (1 + .15 * tl(n, 'army'));
    const fill = 1 - n.troops / n.maxT;
    let g;
    if (fill > 0) g = (6 + cp * .15 + c.city * 9 + n.troops * .02) * Math.pow(fill, .8) * (.55 + .45 * n.smul) * dm * (1 - .9 * ov) * (1 + .15 * (n.resF || 0)) * (1 + .15 * tl(n, 'army'));
    else g = -(n.troops - n.maxT) * .03;
    if (g > 0 && blackout(n)) g *= .6;
    n.growth = g; n.troops = Math.max(0, n.troops + g * dt);
    const inc = (3 + n.cells * .04 + c.factory * 8 + c.city * 3 + (c.port - (n.blk || 0)) * 5 + (n.resO || 0) * 12) * (1 + .2 * tl(n, 'econ')) * n.smul * dm * (n.isP ? 1 : Math.max(.7, 1 - .03 * n.sancOut)) * (S.wc.boom > S.time ? 1.4 : 1) * (S.wc.emb === k && S.wc.embT > S.time ? .5 : 1) * (n.isP ? (c.plant ? 1.15 : 1) : n.pwOn ? (n.pwOff ? .5 : 1.2) : 1) * (blackout(n) ? .5 : 1) * (1 + WON_B * (n.wonN || 0));
    n.trib = n.vas ? inc * TRIB : 0; if (n.vas) tb[n.vas] += n.trib;
    n.income = inc - n.trib; n.gold += n.income * dt;
  }
  forHum(() => { const p = P(); p.pwInc = 0; if (p.alive) for (const id of S.pw.cust) { const n = S.nat[id]; if (!n.alive) continue; const pr = pwPrice(n), pay = Math.min(n.gold, pr * dt); n.pwOff = pay < pr * dt * .999; n.gold -= pay; n.income -= pr; p.gold += pay; p.income += pr; p.pwInc += pr; } });
  for (let k = 1; k < S.NN; k++) { const L = S.nat[k]; L.trib = L.vas ? L.trib : tb[k]; if (tb[k] && L.alive) { L.gold += tb[k] * dt; L.income += tb[k]; } }
}
function mobilize(n) {
  if (n.mobCd > S.time) return 'Mobilizacja trwa';
  const g = Math.floor(n.gold * .5); if (g < 100) return 'Za mało złota';
  const room = n.maxT * 1.25 - n.troops; if (room < 50) return 'Armia jest w pełni zmobilizowana';
  const t = Math.min(room, g * 1.6); n.gold -= t / 1.6; n.troops += t; n.mobCd = S.time + MOBIL_CD;
  if (n.isP) onP(n.id, () => hint(`Mobilizacja: +${fmt(t)} żołnierzy`));
  return null;
}

/* ---------------- przebiegi globalne (sąsiedztwo, etykiety) ---------------- */
function passes() {
  const W = G.W, H = G.H, terr = G.terr, own = S.owner, rad = S.rad;
  // aneksja drobnych enklaw i wcięć w granicy (wygładza fronty)
  for (let y = 1; y < H - 1; y++) for (let x = 1, i = y * W + 1; x < W - 1; x++, i++) {
    if (terr[i] < 2) continue;
    const o = own[i], a = own[i - 1], b = own[i + 1], c = own[i - W], d = own[i + W];
    let cand = a !== o ? a : b !== o ? b : c !== o ? c : d !== o ? d : 0;
    if (!cand) continue;
    const same = (a === cand) + (b === cand) + (c === cand) + (d === cand);
    if (o === 0) { if (same >= 3 && rad[i] <= .25) setOwner(i, cand); }
    else if (same === 4 && !isAllied(o, cand)) setOwner(i, cand);
  }
  passDerive();
}
function passDerive() { // granice, wybrzeża, środki państw (liczy też klient)
  const W = G.W, H = G.H, terr = G.terr, own = S.owner, NN = S.NN, adj = S.adj, co = S.coast, D = S.dist, rad = S.rad;
  adj.fill(0); co.fill(0);
  for (let k = 1; k < NN; k++) { const b = S.nat[k].bb; b.x0 = W; b.y0 = H; b.x1 = -1; b.y1 = -1; }
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const o = own[i];
    if (terr[i] >= 2) {
      if (x < W - 1) { const j = i + 1; if (terr[j] >= 2) { const p = own[j]; if (p !== o && !((!p && rad[j] > .25) || (!o && rad[i] > .25))) { adj[o * NN + p]++; adj[p * NN + o]++; } } else if (o) co[o]++; }
      if (y < H - 1) { const j = i + W; if (terr[j] >= 2) { const p = own[j]; if (p !== o && !((!p && rad[j] > .25) || (!o && rad[i] > .25))) { adj[o * NN + p]++; adj[p * NN + o]++; } } else if (o) co[o]++; }
      if (o && ((x > 0 && terr[i - 1] < 2) || (y > 0 && terr[i - W] < 2))) co[o]++;
    }
    if (!o) { D[i] = 0; continue; }
    const b = S.nat[o].bb; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || own[i - 1] !== o || own[i + 1] !== o || own[i - W] !== o || own[i + W] !== o) D[i] = 3;
    else D[i] = Math.min(D[i - 1] + 3, D[i - W] + 3, own[i - W - 1] === o ? D[i - W - 1] + 4 : 4, own[i - W + 1] === o ? D[i - W + 1] + 4 : 4);
  }
  const best = new Int32Array(NN).fill(-1), bv = new Uint16Array(NN);
  for (let y = H - 1, i = G.N - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) {
    const o = own[i]; if (!o) continue;
    let d = D[i];
    if (d > 3) { d = Math.min(d, D[i + 1] + 3, D[i + W] + 3, own[i + W + 1] === o ? D[i + W + 1] + 4 : 4, own[i + W - 1] === o ? D[i + W - 1] + 4 : 4); D[i] = d; }
    if (d > bv[o]) { bv[o] = d; best[o] = i; }
  }
  for (let k = 1; k < NN; k++) {
    const n = S.nat[k]; if (best[k] < 0) continue;
    n.lx = best[k] % W + .5; n.ly = ((best[k] / W) | 0) + .5; n.lr = bv[k] / 3;
    if (n.dx === null) { n.dx = n.lx; n.dy = n.ly; n.dr = n.lr; }
  }
}

/* ---------------- pętla sekundowa ---------------- */
function flushSancNews() {
  for (const [k, txt1, txtN, cls] of [['on', 'nakłada na ciebie sankcje', 'państwa nakładają na ciebie sankcje', 'bad'], ['off', 'znosi sankcje wobec ciebie', 'państwa znoszą sankcje wobec ciebie', 'good']]) {
    const L = S.sancNews[k].filter(n => n.alive); S.sancNews[k] = [];
    if (L.length === 1) log(`${nm(L[0])} ${txt1}`, cls, 'sanction', null, 6);
    else if (L.length > 1) log(`${L.length} ${L.length < 5 ? txtN : txtN.replace('państwa nakładają', 'państw nakłada').replace('państwa znoszą', 'państw znosi')}`, cls, 'sanction', null, 6);
  }
}
function resCount() {
  for (let k = 1; k < S.NN; k++) { S.nat[k].resO = 0; S.nat[k].resF = 0; }
  for (const r of S.res || []) { const o = S.owner[r.i]; if (o) { if (r.type === 'oil') S.nat[o].resO++; else S.nat[o].resF++; } }
}
function worldEvent() {
  const alive = S.nat.filter(n => n && n.alive && n.cells > 0);
  if (alive.length < 2) return;
  const bots = alive.filter(n => !n.isP), big = bots.slice().sort((a, b) => b.cells - a.cells)[0];
  const r = rnd();
  if (r < .3 && big && big.cells / S.land > .12) {
    // powstanie: część ziemi największego bota staje się wolna
    let c = -1; for (let t = 0; t < 400 && c < 0; t++) { const i = G.landIdx[ri(G.landIdx.length)]; if (S.owner[i] === big.id && S.dist[i] > 6 && i !== big.cap) c = i; }
    if (c < 0) return;
    const cx = c % G.W, cy = (c / G.W) | 0, R = 7 + rnd() * 5;
    for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(G.H - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(G.W - 1, cx + R); x++) { const i = y * G.W + x; if (S.owner[i] === big.id && Math.hypot(x - cx, y - cy) <= R && i !== big.cap) setOwner(i, 0, true); }
    big.troops *= .85; S.fx.push({ k: 'ping', x: cx + .5, y: cy + .5, t: 0, dur: 1.2 });
    logAll(`Powstanie w ${nm(big)}: część kraju ogłasza niezależność`, 'event', 'event', null, 8);
  } else if (r < .55) {
    const n = alive[ri(alive.length)], g = Math.round(800 + n.cells * .6);
    n.gold += g; forHum(() => log(`Gorączka złota: ${n.id === S.pid ? 'twój skarb' : 'skarb ' + nm(n)} +${fmt(g)} złota`, n.id === S.pid ? 'good' : 'event', 'gold', null, 7));
  } else if (r < .75) {
    const n = bots[ri(bots.length)]; if (!n) return;
    n.troops *= .75; logAll(`Epidemia w ${nm(n)}: armia traci 25% żołnierzy`, 'event', 'skull', null, 7);
  } else {
    const hs = humans().filter(h => S.nat[h].alive); if (!hs.length) return;
    onP(pick(hs), () => { const p = P(), t = Math.round(p.maxT * .2); p.troops += t;
      log(`Ochotnicy zgłaszają się do twojej armii: +${fmt(t)} żołnierzy`, 'good', 'troops', null, 7); });
  }
}
/* ---------------- szpiedzy (tylko gracz) ---------------- */
const SPY_C = 1000, SPY_MAX = 3;
function mkSpyNews() { return { gold: 0, oil: 0, bld: 0, caught: 0, back: 0, where: new Set() }; }
const spiesIn = id => (S.spies || []).filter(q => q.t === id).length;
function sendSpy(id) {
  const p = P(), n = S.nat[id];
  if (!p.alive || !n || !n.alive || id === S.pid) return;
  if (spiesIn(id) >= SPY_MAX) { hint(`W ${n.name} działa już ${SPY_MAX} twoich szpiegów`, true); return; }
  if (p.gold < SPY_C) { hint(`Szpieg kosztuje ${fmt(SPY_C)} złota`, true); return; }
  p.gold -= SPY_C;
  (S.spies = S.spies || []).push({ t: id, arrive: S.time + 6, next: S.time + 6, end: S.time + 66 });
  hint(`Szpieg wyrusza do ${n.name}. Działa przez minutę.`); sfx('click'); dipSig = '';
}
function stepSpies() {
  if (!S.spies || !S.spies.length) return;
  const p = P();
  for (let j = S.spies.length - 1; j >= 0; j--) {
    const q = S.spies[j], n = S.nat[q.t];
    if (!p.alive || !n || !n.alive || isAllied(S.pid, q.t)) { S.spies.splice(j, 1); continue; }
    if (S.time < q.arrive) continue;
    if (S.time >= q.end) { S.spies.splice(j, 1); S.spyNews.back++; continue; }
    if (S.time < q.next) continue;
    q.next = S.time + 6;
    S.spyNews.where.add(q.t);
    if (rnd() < .05) { S.spies.splice(j, 1); S.spyNews.caught++; addRel(q.t, S.pid, -15); continue; }
    const r = rnd();
    if (r < .3 && (n.resO || 0) > 0) { // ropa: przechwycona dostawa
      const g = n.resO * 12 * 12 + 250; n.gold = Math.max(0, n.gold - g); p.gold += g; S.spyNews.oil += g; S.spyNews.gold += g;
    } else if (r < .62) { // sabotaż: wyburzenie budynku
      const L = S.bld.filter(b => b.owner === q.t && b.type !== 'airport');
      const pick = L.filter(b => b.type === 'silo' || b.type === 'sam' || b.type === 'factory'); const B = (pick.length ? pick : L)[ri((pick.length ? pick : L).length || 1)];
      if (B) { destroyB(B); recount(); S.spyNews.bld++; S.fx.push({ k: 'ping', x: B.x + .5, y: B.y + .5, t: 0, dur: .8 }); }
      else { const g0 = Math.min(n.gold * .3, 3000), g = g0 + 150; n.gold -= g0; p.gold += g; S.spyNews.gold += g; }
    } else { // kradzież ze skarbca
      const g0 = Math.min(n.gold * .3, 3000), g = g0 + 150; n.gold -= g0; p.gold += g; S.spyNews.gold += g;
    }
  }
}
function flushSpyNews() {
  const N = S.spyNews; if (!N.gold && !N.bld && !N.caught && !N.back) { N.where.clear(); return; }
  const parts = [];
  if (N.gold >= 1) parts.push(`ukradli ${fmt(N.gold)} złota${N.oil >= 1 ? ` (w tym ${fmt(N.oil)} z ropy)` : ''}`);
  if (N.bld) parts.push(`wyburzyli ${N.bld} ${N.bld === 1 ? 'budynek' : N.bld < 5 ? 'budynki' : 'budynków'}`);
  const names = [...N.where].map(id => S.nat[id]).filter(Boolean).map(nm);
  let txt = parts.length ? `Szpiedzy${names.length ? ' w ' + (names.length > 2 ? names.length + ' państwach' : names.join(' i ')) : ''}: ${parts.join(', ')}` : '';
  if (N.caught) txt += `${txt ? '. ' : ''}${N.caught === 1 ? 'Jeden szpieg złapany' : `Złapano ${N.caught} szpiegów`}`;
  if (N.back && !txt) txt = `${N.back === 1 ? 'Szpieg wrócił' : `${N.back} szpiegów wróciło`} do kraju`;
  if (txt) log(txt, N.caught && !parts.length ? 'bad' : 'good', 'spy', null, 6);
  N.gold = N.oil = N.bld = N.caught = N.back = 0; N.where.clear();
}
function bombReports() {
  for (let k = 1; k < S.NN; k++) {
    const n = S.nat[k]; if (!n || !HUM(k) || S.time < (n.bkNext || 0)) continue;
    if (n.bk >= 1 && S.nat[n.bkT]) { const T = S.nat[n.bkT], v = n.bk; onP(k, () => log(`Ostrzał wybrzeża: ${nm(T)} traci ${fmt(v)} żołnierzy`, 'good', 'warship', null, 6)); n.bk = 0; n.bkNext = S.time + 15; }
    if (n.bkIn >= 1 && S.nat[n.bkBy]) { const B = S.nat[n.bkBy], v = n.bkIn; onP(k, () => log(`Okręty ${nm(B)} ostrzeliwują twoje wybrzeże: tracisz ${fmt(v)} żołnierzy. Wyślij swoją flotę, żeby je przegonić`, 'bad', 'warship', null, 8)); n.bkIn = 0; n.bkNext = S.time + 15; }
  }
}
function second() {
  if (G.isles) bombReports();
  if (G.isles) for (let k = 1; k < S.NN; k++) { const n = S.nat[k]; if (n && n.alive) { const was = n.blk || 0; n.blk = S.bld.filter(b => b.owner === k && b.type === 'port' && portBlocked(b)).length; if (n.blk > was && HUM(k)) onP(k, () => log(`Wroga flota blokuje twój port. Port nie zarabia, a desant z niego nie wypłynie`, 'bad', 'warship', null, 8)); } }
  resCount();
  if (S.phase === 'play' && S.nextEv && S.time > S.nextEv) { S.nextEv = S.time + 110 + rnd() * 70; worldEvent(); }
  if (S.phase === 'play' && S.time % 3 < 1) forHum(() => { flushSancNews(); flushJoinNews(); });
  if (S.phase === 'play') { stepVassals(); wcSecond(); forHum(stepPower); forHum(stepBank); wonderSecond(); }
  if (S.phase === 'play') forHum(() => { stepSpies(); if (S.time % 12 < 1) flushSpyNews(); });
  if (S.phase === 'play') forHum(() => { if (S.auto && P().alive) botBuild(P(), PERS.def, true); });
  if (S.phase === 'play') for (const h of humans()) stepUnrest(S.nat[h]);
  if (S.phase === 'play' && S.emb) stepEmbassies();
  if (S.phase === 'play') for (let k = 1; k < S.NN; k++) {
    const n = S.nat[k]; if (!n.alive) continue;
    let busy = 0; for (const q of S.attacks) if (q.a === k || q.t === k) busy++;
    n.fat = Math.round(clamp((n.fat || 0) + Math.min(3, busy) * .5 - .15, 0, 100) * 10) / 10;
    if (n.prop) for (const a in n.prop) { n.prop[a] -= PROP.dec; if (n.prop[a] <= 0 || !S.nat[a] || !S.nat[a].alive) delete n.prop[a]; }
  }
  diplomacySecond();
  calcSanctions();
  if (S.radAny) {
    let any = false; const r = S.rad;
    for (let i = 0; i < r.length; i++) if (r[i] > 0) { r[i] *= .993; if (r[i] < .04) r[i] = 0; else any = true; }
    S.radAny = any; S.dirty = true;
  }
  S.tension = Math.max(0, S.tension - .12);
  for (let k = 1; k < S.NN; k++) {
    const n = S.nat[k]; if (!n.alive) continue;
    if (n.cells <= 0) { eliminate(n); continue; }
    if (n.cells > n.peak) n.peak = n.cells;
    if (n.cap < 0 || S.owner[n.cap] !== k) relocateCapital(n);
  }
  forHum(() => { const p = P(); if (p.alive && p.cells / S.land > S.st.peak) S.st.peak = p.cells / S.land; });
  checkEnd();
}
/* niepokoje: duże państwo bez miast i bunkrów w odległych prowincjach traci je w buncie */
const UNR = { t0: .15, k: 6, cov: 13, mul: { easy: .5, norm: 1, hard: 1.3, brut: 1.6 } };
function unrestPts(n) { // garnizony: miasta, bunkry i stolica
  const pts = []; for (const b of S.bld) if (b.owner === n.id && (b.type === 'city' || b.type === 'fort')) pts.push([b.x, b.y]);
  if (n.cap >= 0 && S.owner[n.cap] === n.id) pts.push([n.cap % G.W, (n.cap / G.W) | 0]);
  return pts;
}
const ptDist = (pts, x, y) => { let d = 1e9; for (const q of pts) { const e = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (e < d) d = e; } return Math.sqrt(d); };
function rebelSeed(n) { // najdalsza od garnizonów prowincja
  const pts = unrestPts(n); let best = -1, bd = UNR.cov;
  for (let k = 0; k < 260; k++) { const i = sampleOwn(n, j => j !== n.cap, 30); if (i < 0) continue; const d = ptDist(pts, i % G.W, (i / G.W) | 0); if (d > bd) { bd = d; best = i; } }
  return best;
}
function stepUnrest(n) {
  if (!n.alive || n.cells <= 0) return;
  const D = DIFFS[CFG.diff], sh = n.cells / S.land, mul = UNR.mul[CFG.diff] || 1;
  if (S.time < D.grace * .5 || sh < UNR.t0) { n.unrest = Math.max(0, (n.unrest || 0) - 1.5); n.unrC = 1; n.unrG = 0; return; }
  if (S.time % 3 < 1 || n.unrC == null) {
    const pts = unrestPts(n); let c = 0, t = 0;
    for (let k = 0; k < 160; k++) { const i = sampleOwn(n, () => true, 25); if (i < 0) continue; t++; if (ptDist(pts, i % G.W, (i / G.W) | 0) <= UNR.cov) c++; }
    n.unrC = t ? c / t : 1;
  }
  let g = (sh - UNR.t0) * UNR.k * mul * (1 - .8 * n.unrC);
  if (n.sancBy) g *= 1.25;
  n.unrG = Math.round(g * 10) / 10;
  n.unrest = clamp((n.unrest || 0) + g, 0, 100);
  if (n.unrest >= 75 && !n.unrWarn) {
    n.unrWarn = true; const i = rebelSeed(n);
    onP(n.id, () => { log(`Niepokoje w prowincjach: ${Math.round(n.unrest)}%. Ziemie daleko od miast i bunkrów mogą ogłosić niepodległość`, 'bad', 'unrest', i >= 0 ? [['Pokaż', '', camAct(i % G.W + .5, ((i / G.W) | 0) + .5)]] : null, 12); sfx('alert'); });
  }
  if (n.unrest < 50) n.unrWarn = false;
  if (n.unrest >= 100) revolt(n);
}
function revolt(n) {
  const seed = rebelSeed(n);
  if (seed < 0) { n.unrest = 55; onP(n.id, () => log('Garnizony tłumią zamieszki: każda prowincja ma blisko miasto lub bunkier', 'good', 'fort', null, 8)); return; }
  const slot = S.nat.find(m => m && !m.alive && !m.isP && m.cells <= 0 && (m.dorm || S.time - m.deadAt > 20));
  if (!slot) { n.unrest = 70; return; }
  const W = G.W, sx = seed % W, sy = (seed / W) | 0, pts = unrestPts(n);
  const maxN = clamp(Math.round(n.cells * .07), 30, 900), Rr = clamp(Math.sqrt(n.cells) * .22, 7, 18), cells = [seed], seen = new Set(cells);
  for (let h = 0; h < cells.length && cells.length < maxN; h++) {
    const i = cells[h];
    for (const j of [i - 1, i + 1, i - W, i + W]) {
      if (j < 0 || j >= G.N || seen.has(j)) continue; seen.add(j);
      const x = j % W, y = (j / W) | 0;
      if (Math.abs(x - i % W) > 1 || S.owner[j] !== n.id || j === n.cap || Math.hypot(x - sx, y - sy) > Rr || ptDist(pts, x, y) < UNR.cov * .6) continue;
      cells.push(j); if (cells.length >= maxN) break;
    }
  }
  if (cells.length < 25) { n.unrest = 60; return; }
  const id = slot.id, NN = S.NN, taken = new Set(S.nat.filter(m => m && m.alive).map(m => m.name)), usedC = new Set(S.nat.filter(m => m && m.alive).map(m => m.col));
  const name = shuffle(NAMES.filter(x => !taken.has(x)))[0] || 'Wolna Prowincja', col = shuffle(NCOL.filter(c => !usedC.has(c)))[0] || '#8a8f98';
  const R = mkNation(id, name, col, false, 'aggr'); S.nat[id] = R;
  R.rebOf = n.id; R.hitByP = true; R.lastAtkBy = 0; R.gold = 600 + Math.round(n.gold * .04);
  for (let m = 1; m < NN; m++) { if (m === id) continue; const v = m === n.id ? -85 : -10 + rnd() * 30; S.rel[id * NN + m] = S.rel[m * NN + id] = v; S.base[id * NN + m] = S.base[m * NN + id] = m === n.id ? -60 : v; S.ally[id * NN + m] = S.ally[m * NN + id] = 0; S.sanc[id * NN + m] = S.sanc[m * NN + id] = 0; }
  const frac = cells.length / Math.max(1, n.cells), tr = n.troops * frac * 1.3 + 300;
  quietB = true; try { for (const j of cells) setOwner(j, id); } finally { quietB = false; }
  R.cap = seed; R.troops = tr; n.troops = Math.max(0, n.troops - n.troops * frac * 1.3);
  n.unrest = 20; n.unrWarn = false; n.revolts = (n.revolts || 0) + 1;
  recount(); S.dirty = true; S.bDirty = true;
  const ax = sx + .5, ay = sy + .5;
  onP(n.id, () => { log(`Bunt! ${cells.length} pól ogłasza niepodległość jako ${nm(R)}. Rebelianci zabierają część twojego wojska`, 'bad', 'unrest', [['Pokaż', '', camAct(ax, ay)]], 14); hint(`Bunt w prowincji: powstaje ${R.name}`, true); sfx('alert'); });
  for (const h of humans()) if (h !== n.id) onP(h, () => log(`W ${nm(n)} wybucha bunt: powstaje ${nm(R)}`, 'dip', 'unrest', [['Pokaż', '', camAct(ax, ay)]], 8));
}
function relocateCapital(n) {
  const had = n.cap >= 0;
  let ni = -1;
  for (const b of S.bld) if (b.owner === n.id && b.type === 'city') { ni = b.i; break; }
  if (ni < 0 && n.dx !== null) { const i = (n.ly | 0) * G.W + (n.lx | 0); if (S.owner[i] === n.id) ni = i; }
  if (ni < 0) return;
  n.cap = ni;
  if (had) {
    n.gold *= .75;
    if (n.isP) onP(n.id, () => log('Stolica upadła. Rząd przenosi się w głąb kraju (−25% skarbu)', 'bad', 'star', null, 10));
    else if (HUM(n.lastAtkBy) && n.vas !== n.lastAtkBy) onP(n.lastAtkBy, () => log(`Zdobywasz stolicę ${nm(n)}`, 'good', 'star', null, 8));
  }
}
function eliminate(n) {
  const lordWas = n.vas, wasV = !n.isP && HUM(lordWas);
  n.alive = false; n.troops = 0; n.deadAt = S.time; n.vas = 0; n.ord = null; n.trib = 0;
  for (const v of S.nat) if (v && v.vas === n.id) { v.vas = 0; v.ord = null; buildLut(v); S.dirty = true; }
  for (let j = S.attacks.length - 1; j >= 0; j--) { const k = S.attacks[j]; if (k.a === n.id || k.t === n.id) endAttack(k, j); }
  const killer = n.lastAtkBy;
  if (n.debtTo) { onP(n.debtTo, () => { const l = loanOf(n.id); if (l) { S.bank.loans.splice(S.bank.loans.indexOf(l), 1); if (killer !== S.pid) log(`Twój dłużnik ${nm(n)} upadł. Dług ${fmt(l.owe)} przepadł`, 'bad', 'dollar', null, 9); } }); n.debtTo = 0; }
  if (killer && S.nat[killer].alive) { S.nat[killer].gold += n.gold * .6; if (HUM(killer)) onP(killer, () => S.st.kills++); }
  n.gold = 0;
  for (let m = 1; m < S.NN; m++) { S.ally[n.id * S.NN + m] = S.ally[m * S.NN + n.id] = 0; S.sanc[n.id * S.NN + m] = 0; S.sanc[m * S.NN + n.id] = 0; }
  if (n.isP) { onP(n.id, () => log('Twoje państwo przestaje istnieć', 'bad', 'skull', null, 30)); }
  else if (HUM(killer)) onP(killer, () => log(wasV && lordWas === killer ? `Przejmujesz całą ziemię wasala ${nm(n)}` : `Pokonujesz ${nm(n)}`, 'good', 'skull', null, 8));
  if (S.sel === n.id) closeDip();
  calcSanctions();
}
function checkEnd() {
  if (MP.on) { mpCheckEnd(); return; }
  if (S.over) return;
  const p = P();
  if (!p.alive) { S.over = true; showEnd(false, 'Twoje państwo upadło', `Przetrwało ${fmtT(S.time - S.st.start)}. Historia zapamięta je jako ${p.peak / S.land > .1 ? 'groźnego rywala' : 'krótki epizod'}.`); return; }
  const alive = S.nat.filter(n => n && n.alive && !n.isP && n.vas !== S.pid), vs = vassals();
  const share = (p.cells + vs.reduce((c, n) => c + n.cells, 0)) / S.land; // ziemia wasali liczy się do zwycięstwa
  if (alive.length === 0 || share >= .9) { S.over = true; showEnd(true, 'Cały świat jest twój', `${esc(p.name)} ${vs.length ? 'z wasalami ' : ''}kontroluje ${Math.round(share * 100)}% lądu świata. ${alive.length ? 'Resztki rywali nie mają już znaczenia.' : 'Nie ma już żadnych rywali.'}`); return; }
}

/* ---------------- sztuczna inteligencja ---------------- */
function botThink(n) {
  const Pp = PERS[n.pers], D = DIFFS[CFG.diff], NN = S.NN, adj = S.adj, row = n.id * NN;
  if (n.cells <= 0) return;
  if (n.retake && S.time >= n.retake.at) { // próba odbicia ziem przejętych propagandą
    const r = n.retake, A = S.nat[r.by]; n.retake = null;
    if (A && A.alive && !isAllied(n.id, r.by) && adj[row + r.by] > 0 && !truceErr()) { startAttack(n.id, r.by, n.troops * .4); onP(r.by, () => log(`${nm(n)} próbuje odbić ziemie, które przeszły na twoją stronę`, 'bad', 'attack', null, 9)); return; }
  }
  botBuild(n, Pp);
  if (n.ord && (S.time > n.ord.end || (n.ord.k === 'atk' && (!S.nat[n.ord.t].alive || isAllied(n.id, n.ord.t))))) n.ord = null;
  if (n.ord) { ordThink(n); return; }
  if (!n.vas) botWeapons(n, Pp);
  const tr = n.troops / n.maxT;
  let myAtk = 0; for (const k of S.attacks) if (k.a === n.id) myAtk++;
  // kontratak
  for (const k of S.attacks) {
    if (k.t !== n.id || !k.a || k.a === n.vas) continue;
    if (n.troops > k.troops * .8 && rnd() < .55 * D.ai) { startAttack(n.id, k.a, Math.min(n.troops * .65, k.troops * 1.4 + 50)); return; }
  }
  if (n.gold > 3000 && tr < .35) mobilize(n);
  if (n.coal && (n.coal.end < S.time || !S.nat[n.coal.t].alive || isAllied(n.id, n.coal.t))) n.coal = null;
  if (!n.vas && n.coal && myAtk < 2 && tr > .2 && pressOn(n, n.coal.t)) return; // koalicja z zebrania
  if (n.vas) { // wasal: bije tych, z którymi walczy zwierzchnik; sam wojen nie zaczyna
    let went = false;
    for (const t of warTargets(n).slice(0, 2)) if (pressOn(n, t)) { went = true; if (HUM(n.vas)) onP(n.vas, () => (S.joinNews.get(t) || S.joinNews.set(t, new Set()).get(t)).add(n.id)); }
    if (!went && myAtk < 2 && adj[row] > 0 && tr > .22) startAttack(n.id, 0, n.troops * .35);
    return;
  }
  if (myAtk >= 2) return;
  if (adj[row] > 0) {
    if (tr > .22 || S.time < 30) startAttack(n.id, 0, n.troops * (.32 + rnd() * .28));
    if (S.time < 100 + rnd() * 80 || adj[row] > 25) return;
  }
  let best = 0, bs = -1e9;
  for (let m = 1; m < NN; m++) {
    const sh = adj[row + m]; if (!sh) continue;
    const M = S.nat[m]; if (!M.alive || isAllied(n.id, m)) continue;
    if (M.isP && S.time < D.grace && !n.hitByP) continue;
    if (n.pact && n.pact.w === m && n.pact.end > S.time) continue; // pakt o nieagresji
    const ratio = n.troops * Pp.atk / (M.troops + 50);
    let s = Math.log(1 + sh) * .4 + Math.min(3, ratio) * 1.5 - rel(n.id, m) / 30 - M.cnt.fort * .15 + rnd() * .6;
    if (M.isP) s += D.pb;
    const msh = M.cells / S.land; if (msh > .16) s += (msh - .16) * 12 * (M.isP ? D.pl : 1);
    for (const k of S.attacks) if (k.t === m && k.a !== n.id) { s += .7; if (isAllied(n.id, k.a)) s += .6; }
    for (let q = 1; q < NN; q++) if (isAllied(n.id, q)) for (const k of S.attacks) if (k.a === m && k.t === q) s += 1;
    if (M.isP && n.hitByP) s += .8;
    if (M.wonN) s += .6 * M.wonN;
    if (s > bs) { bs = s; best = m; }
  }
  if (best) {
    const M = S.nat[best], force = n.troops * Pp.atk * (.8 + rnd() * .4) * Math.min(1.3, D.ai);
    const soft = M.isP && D.pf > 1.1;
    const lead = M.cells / S.land > .25 && !soft ? .6 : 1, need = M.isP ? D.pf : 1.05;
    if ((force > M.troops * need * lead && tr > Pp.res) || (!soft && tr > .93 && force > M.troops * .5)) { startAttack(n.id, best, force); return; }
  }
  if (tr > .7 && n.boats < 1 && S.time > 40 && S.coast[n.id] > 0 && rnd() < (G.isles ? .55 : .35)) botNaval(n);
}
function botNaval(n) {
  if (G.isles && !n.cnt.port) return;
  let best = -1, bs = -1e9;
  const cx = n.dx ?? n.lx, cy = n.dy ?? n.ly;
  for (let t = 0, tries = n.cells > S.land * .3 ? 400 : 60; t < tries; t++) {
    const i = G.coastIdx[ri(G.coastIdx.length)], o = S.owner[i];
    if (o === n.id || isAllied(n.id, o)) continue;
    const x = i % G.W, y = (i / G.W) | 0, d = Math.hypot(x - cx, y - cy);
    if (d > 170) continue;
    let s = -d / 40 + (o === 0 ? 2.5 : 0) + rnd();
    if (o) { const M = S.nat[o]; s += Math.min(2, n.troops / (M.troops + 50)) - rel(n.id, o) / 40; }
    if (s > bs) { bs = s; best = i; }
  }
  if (best >= 0) launchBoat(n.id, best, n.troops * .35);
}
function sampleOwn(n, test, tries = 220) {
  const b = n.bb; if (b.x1 < 0) return -1;
  const W = G.W;
  for (let t = 0; t < tries; t++) {
    const x = b.x0 + ri(b.x1 - b.x0 + 1), y = b.y0 + ri(b.y1 - b.y0 + 1), i = y * W + x;
    if (S.owner[i] === n.id && test(i)) return i;
  }
  return -1;
}
function botBuild(n, Pp, auto = false) {
  const c = n.cnt, want = [];
  let threat = 0;
  for (let m = 1; m < S.NN; m++) if (S.adj[n.id * S.NN + m] > 0 && !isAllied(n.id, m) && S.nat[m].alive && S.nat[m].troops > n.troops * .9) { threat = m; break; }
  if (threat && c.fort < 1 + Math.floor(n.cells / 600) && rnd() < .5) want.push('fort');
  if (c.city < 1 + Math.floor(n.cells / 420)) want.push('city');
  if (c.factory < c.city + (n.pers === 'trade' ? 1 : 0)) want.push('factory');
  if (S.coast[n.id] > 0 && c.port < Math.min(3, 1 + Math.floor(n.cells / 1800))) want.push('port');
  if (G.isles && S.coast[n.id] > 0 && c.port < 1 + (n.cells > 900 ? 1 : 0)) want.unshift('port');
  let enemySilo = false; for (const b of S.bld) if (b.type === 'silo' && b.owner && b.owner !== n.id && !isAllied(n.id, b.owner)) { enemySilo = true; break; }
  if (!auto && S.time > 100 && c.silo < 1 + (n.pers === 'hawk' && n.cells > 1500 ? 1 : 0) && (Pp.nuke > .3 || S.tension > 25 || n.cells > S.land * .06)) want.push('silo');
  if (auto && S.coast[n.id] > 0 && c.port < 1) want.push('port');
  if ((enemySilo || S.tension > 15) && c.sam < Math.floor(n.cells / 1300) + (S.tension > 30 ? 1 : 0)) want.push('sam');
  const bombed = !auto && n.bombT && S.time - n.bombT < 150 ? n.bombed : 0;
  const samCap = Math.min(6, 1 + Math.floor(n.cells / 900) + (bombed >= 4 ? 1 : 0));
  if (bombed && c.sam < samCap) want.unshift('sam'); // pod ostrzałem: najpierw tarcza
  if (!auto && !c.airport && S.time > 200 && n.cells > S.land * .045 && (CFG.diff !== 'easy' || bombed) && (Pp.nuke >= .3 || bombed || n.cells > S.land * .09)) want.push('airport');
  if (!want.length) return;
  const t = bombed && want[0] === 'sam' && rnd() < .8 ? 'sam' : want.includes('airport') && n.gold > bcost(n, 'airport') && rnd() < .5 ? 'airport' : want[ri(Math.min(2, want.length))];
  if (n.gold < bcost(n, t) * 1.02) return;
  let i = -1;
  const D = S.dist;
  if (t === 'port') {
    for (let k = 0; k < 300 && i < 0; k++) { const j = G.coastIdx[ri(G.coastIdx.length)]; if (S.owner[j] === n.id && canPlace(j, n.id, 'port')) i = j; }
  } else if (t === 'fort') {
    i = sampleOwn(n, j => D[j] <= 9 && D[j] >= 3 && nearOwner(j, threat, 4) && canPlace(j, n.id, 'fort'), 400);
  } else {
    const need = t === 'silo' || t === 'sam' || t === 'airport' ? 12 : 8;
    if (t === 'sam' && bombed && n.bombX != null) { const bx = n.bombX, by = n.bombY; i = sampleOwn(n, j => D[j] >= 4 && Math.hypot(j % G.W - bx, ((j / G.W) | 0) - by) < SAM_R * .45 && canPlace(j, n.id, 'sam'), 500); }
    if (i < 0) i = sampleOwn(n, j => D[j] >= need && canPlace(j, n.id, t));
    if (i < 0) i = sampleOwn(n, j => D[j] >= 5 && canPlace(j, n.id, t));
  }
  if (i >= 0) build(n.id, t, i);
}
function nearOwner(i, o, R) {
  const W = G.W, x = i % W, y = (i / W) | 0;
  for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) {
    const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= G.H) continue;
    if (S.owner[yy * W + xx] === o) return true;
  }
  return false;
}
function botStrike(n, M, retal) { // salwa albo nalot bota; null gdy nie może
  if (truceErr() || !M.alive || M.cells <= 0) return false;
  const x = n.dx ?? n.lx, y = n.dy ?? n.ly, D = DIFFS[CFG.diff];
  const canR = n.cnt.airport && n.gold > WPN.raid.c * 1.1 && airportsOf(n.id).some(b => b.cd <= S.time);
  const canS = n.cnt.silo && n.gold > WPN.salvo.c * 1.1 && S.bld.some(b => b.owner === n.id && b.type === 'silo' && b.cd <= S.time);
  if (!canR && !canS) return false;
  const kind = canR && (!canS || rnd() < .55) ? 'raid' : 'salvo';
  const g = kind === 'raid' ? raidCore(n.id, M.id, x, y) : salvoCore(n.id, M.id, x, y);
  const vx = vassalJoin(kind, n.id, M.id, x, y, g);
  autoSanc(n.id, M.id); addRel(n.id, M.id, kind === 'raid' ? -18 : -20); M.lastAtkBy = n.id;
  n.strikeCd = S.time + (retal ? 30 : 55) / Math.max(.6, D.ai);
  const cx = M.cap >= 0 ? M.cap % G.W + .5 : M.lx, cy = M.cap >= 0 ? ((M.cap / G.W) | 0) + .5 : M.ly;
  onP(M.id, () => { log(kind === 'raid' ? `${retal ? 'Odwet! ' : ''}Bombowce ${nm(n)} lecą na twoje państwo (${RAID_N + vx})` : `${retal ? 'Odwet! ' : ''}${nm(n)} odpala salwę ${SALVO_N + vx} rakiet w twoje miasta`, 'bad', kind === 'raid' ? 'bomber' : 'salvo', [['Pokaż', '', camAct(cx, cy)]], 10); sfx('alert'); });
  for (const h of humans()) if (h !== M.id && isAllied(h, M.id)) onP(h, () => log(`${nm(n)} ${kind === 'raid' ? 'bombarduje z powietrza' : 'ostrzeliwuje salwą'} twojego sojusznika ${nm(M)}`, 'bad', kind === 'raid' ? 'bomber' : 'salvo', null, 8));
  return true;
}
function botWeapons(n, Pp) {
  const D = DIFFS[CFG.diff];
  // odwet: kto uderzył rakietami lub bombowcami, dostaje to samo
  if ((n.strikeCd || 0) < S.time && n.strikeBy && S.time - n.strikeT < 45 && n.strikeBy !== n.id) {
    const A = S.nat[n.strikeBy], ok = A && A.alive && !isAllied(n.id, A.id) && A.id !== n.vas;
    if (ok && rnd() < (CFG.diff === 'easy' ? .3 : .7) * D.ai) { if (botStrike(n, A, true)) { n.strikeBy = 0; return; } }
    if (!ok) n.strikeBy = 0;
  }
  if (!n.cnt.silo && !n.cnt.airport || S.time < 120) return;
  let foe = 0, fs = -1e9;
  for (let m = 1; m < S.NN; m++) {
    const M = S.nat[m]; if (m === n.id || !M.alive || isAllied(n.id, m)) continue;
    if (M.isP && ((S.time < D.grace + 60 && !n.hitByP) || (!D.nukeP && !(n.hitByP && M.nukes)))) continue;
    const r = rel(n.id, m); if (r > -35 || (n.pact && n.pact.w === m && n.pact.end > S.time)) continue;
    const s = -r / 20 + M.cells / S.land * 20 + (S.adj[n.id * S.NN + m] > 0 ? 2 : 0) + (M.lastAtkBy === n.id ? 1 : 0) + rnd();
    if (s > fs) { fs = s; foe = m; }
  }
  if (!foe) return;
  const M = S.nat[foe];
  if ((n.strikeCd || 0) < S.time && S.time > 200 && rnd() < (Pp.nuke * .25 + .08) * D.ai && botStrike(n, M, false)) return;
  if (!n.cnt.silo) return;
  const escal = S.tension > 40 ? 1.7 : S.tension > 15 ? 1.2 : 1;
  const desperate = n.troops < M.troops * .5 && S.adj[n.id * S.NN + foe] > 0;
  if (n.gold > WPN.hbomb.c * 1.05 && Pp.nuke >= .45 && rnd() < .12 * Pp.nuke * escal * D.ai && S.time > 360) { aimAt(n, M, 'hbomb'); return; }
  if (n.gold > WPN.nuke.c * 1.05 && rnd() < .07 * Pp.nuke * escal * D.ai * (desperate ? 2.2 : 1) && S.time > 200) { aimAt(n, M, 'nuke'); return; }
  if (n.gold > WPN.missile.c * 2.2 && rnd() < .25 && (S.adj[n.id * S.NN + foe] > 0)) aimAt(n, M, 'missile');
}
function aimAt(n, M, type) {
  let tgt = null;
  const prefer = type === 'missile' ? ['sam', 'silo', 'fort', 'city', 'factory'] : ['city', 'silo', 'factory', 'port'];
  const cx = n.dx ?? n.lx, cy = n.dy ?? n.ly;
  let bs = -1e9;
  for (const b of S.bld) {
    if (b.owner !== M.id) continue;
    const pr = prefer.indexOf(b.type); if (pr < 0) continue;
    const s = (prefer.length - pr) * 2 - Math.hypot(b.x - cx, b.y - cy) / 60 + rnd() * 2;
    if (s > bs) { bs = s; tgt = [b.x + .5, b.y + .5]; }
  }
  if (!tgt) { if (M.cap >= 0) tgt = [M.cap % G.W + .5, ((M.cap / G.W) | 0) + .5]; else tgt = [M.lx, M.ly]; }
  const j = (rnd() - .5) * (type === 'missile' ? 1 : 4);
  if (type !== 'missile') { // nie bombarduj własnej ziemi
    const R = WPN[type].R, tx = tgt[0], ty = tgt[1]; let own = 0, tot = 0;
    for (let y = Math.max(0, Math.floor(ty - R)); y <= Math.min(G.H - 1, ty + R); y += 2) for (let x = Math.max(0, Math.floor(tx - R)); x <= Math.min(G.W - 1, tx + R); x += 2) { const i = y * G.W + x; if (G.terr[i] < 2 || Math.hypot(x - tx, y - ty) > R) continue; tot++; if (S.owner[i] === n.id || isAllied(n.id, S.owner[i])) own++; }
    if (tot && own / tot > .25) { if (type === 'hbomb') aimAt(n, M, 'nuke'); return; }
  }
  launchWeapon(n.id, type, clamp(tgt[0] + j, 0, G.W - 1), clamp(tgt[1] + j, 0, G.H - 1));
}

/* ---------------- start gry ---------------- */
function newGame() {
  setupMap(); blankState();
  S.phase = 'spawn';
  const nb = CFG.bots, names = shuffle(NAMES.slice()), cols = NCOL.filter(c => c !== CFG.col);
  S.nat.push(mkNation(1, CFG.name.trim() || 'Nowa Republika', CFG.col, true, null));
  const pk = Object.keys(PERS);
  for (let k = 0; k < nb; k++) S.nat.push(mkNation(k + 2, names[k % names.length], cols[k % cols.length], false, pk[ri(pk.length)]));
  for (let k = 0; k < REB_N; k++) S.nat.push(mkDorm(nb + 2 + k));
  const NN = S.NN = nb + 2 + REB_N;
  S.adj = new Float32Array(NN * NN); S.coast = new Float32Array(NN);
  S.rel = new Float32Array(NN * NN); S.base = new Float32Array(NN * NN); S.ally = new Uint8Array(NN * NN); S.sanc = new Uint8Array(NN * NN);
  for (let a = 1; a < NN; a++) for (let b = a + 1; b < NN; b++) {
    const v = -25 + rnd() * 75; S.base[a * NN + b] = S.base[b * NN + a] = v;
    const r = v * .6 + (rnd() - .5) * 10; S.rel[a * NN + b] = S.rel[b * NN + a] = r;
  }
  S.minD = Math.sqrt(G.land / (nb + 1)) * .62;
  for (let k = 2; k < NN; k++) {
    if (S.nat[k].isP || S.nat[k].dorm) continue;
    let i = -1, md = S.minD;
    while (i < 0 && md > 3) { i = findSpawn(md); md *= .8; }
    if (i >= 0) claimStart(S.nat[k], i); else S.nat[k].alive = false;
  }
  S.res = [];
  const nRes = Math.round(G.land / 3000) + 6;
  for (let t = 0; t < 6000 && S.res.length < nRes; t++) {
    const i = G.landIdx[ri(G.landIdx.length)], x = i % G.W, y = (i / G.W) | 0;
    if (S.res.some(r => Math.hypot(r.x - x, r.y - y) < 14) || S.bAt.has(i)) continue;
    S.res.push({ i, x, y, type: S.res.length % 2 ? 'food' : 'oil' });
  }
  S.nextEv = 100 + rnd() * 60;
  recount(); passes(); S.dirty = true;
  $('menu').hidden = true; $('spawnHint').hidden = false;
  fitCam();
}
function isleTaken(m) { for (let k = 1; k < S.NN; k++) { const n = S.nat[k]; if (n && n.cap >= 0 && G.mass[n.cap] === m) return true; } return false; }
function islSpawn() { const fr = shuffle(G.isles.filter(q => !isleTaken(q.m) && !S.owner[q.i])); return fr.length ? fr[0].i : -1; }
function findSpawn(md) {
  if (G.isles) { const j = islSpawn(); if (j >= 0) return j; }
  for (let t = 0; t < 3000; t++) {
    const i = G.landIdx[ri(G.landIdx.length)], tt = G.terr[i];
    if (tt === T_MOUNT || tt === T_SNOW || S.owner[i]) continue;
    if (spawnClear(i, md)) return i;
  }
  return -1;
}
function spawnClear(i, md) {
  const x = i % G.W, y = (i / G.W) | 0;
  for (let k = 1; k < S.NN; k++) { const n = S.nat[k]; if (n.cap < 0) continue; const cx = n.cap % G.W, cy = (n.cap / G.W) | 0; if (Math.hypot(cx - x, cy - y) < md) return false; }
  return true;
}
function claimStart(n, i) {
  n.cap = i; const W = G.W, x = i % W, y = (i / W) | 0, R = 4.6;
  for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
    const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= G.H || dx * dx + dy * dy > R * R) continue;
    const j = yy * W + xx; if (G.terr[j] >= 2 && !S.owner[j]) setOwner(j, n.id);
  }
}
function trySpawn(i) {
  if (i < 0 || G.terr[i] < 2) { hint('Stolica musi stać na lądzie', true); return; }
  if (S.owner[i]) { hint('To miejsce jest już zajęte', true); return; }
  if (G.isles && isleTaken(G.mass[i])) { hint('Ta wyspa ma już właściciela. Wybierz wolną wyspę', true); return; }
  if (!G.isles && !spawnClear(i, Math.max(6, S.minD * .45))) { hint('Za blisko innego państwa', true); return; }
  if (MP.on) { const e = mpSpawn(i); if (e) hint(e, true); return; }
  claimStart(P(), i);
  recount(); passes();
  S.phase = 'play'; S.time = 0; S.st.start = 0;
  beginPlayUI();
}
function beginPlayUI() {
  $('spawnHint').hidden = true; $('hud').hidden = false; $('menu').hidden = true;
  $('meName').textContent = P().name; syncMe();
  lastSig = ''; dipSig = ''; layoutBar();
  const n = P(), i = n.cap; if (i >= 0) { cam.x = i % G.W + .5; cam.y = ((i / G.W) | 0) + .5; cam.z = clamp(cam.fit * 2.6, cam.fit, 40); clampCam(); }
  hint('Kliknij ziemię przy swojej granicy, aby ją zająć. Prawy klik na państwie otwiera dyplomację.', false, 9000);
  $('techP').hidden = true; buildTools(); syncTools(); layoutBar();
  const goal = !MP.on ? 'zajmij 90% lądu świata.' : MP.mode === 'coop' ? 'razem z sojusznikami pokonajcie boty albo zajmijcie 90% lądu.' : 'zajmij 90% lądu, zanim zrobi to inny gracz.';
  log(`${nm(n)} ogłasza niepodległość. Cel: ${goal}`, 'good', 'star', null, 14);
  sfx('ping');
}

/* ---------------- mgła wojny: widzisz swoje ziemie, sojuszników i pas wokół nich ---------------- */
const FOG_R = 8, FOGA = [.76, .5, .24];
let FOG = null, FOGD = null, FOGQ = null, fogNext = 0, fogWas = false;
const fogRev = new Map();
const fogOn = () => !!S && !!G && S.phase === 'play' && !S.over && !S.watch && (MP.on ? !!MP.fog : CFG.fog === 'on') && !!P() && P().alive;
const fogSee = i => !fogOn() || !FOG || (i >= 0 && i < FOG.length && FOG[i] > 0);
const fogSeeXY = (x, y) => fogSee(clamp(y | 0, 0, G.H - 1) * G.W + clamp(x | 0, 0, G.W - 1));
const fogKnown = id => !fogOn() || id === S.pid || isAllied(S.pid, id) || hasEmb(S.pid, id) || (!!S.spies && S.spies.some(q => q.t === id));
function fogMix(c, v) { if (v >= 3) return c; const a = FOGA[v], r = c & 255, g = (c >> 8) & 255, b = (c >> 16) & 255; return pack(r + (13 - r) * a, g + (21 - g) * a, b + (29 - b) * a); }
function fogCompute() {
  const N = G.N, W = G.W, H = G.H, own = S.owner, me = S.pid;
  if (!FOG || FOG.length !== N) { FOG = new Uint8Array(N); FOGD = new Uint8Array(N); FOGQ = new Int32Array(N); }
  const mine = new Uint8Array(S.NN); for (let k = 1; k < S.NN; k++) mine[k] = k === me || isAllied(me, k) ? 1 : 0;
  FOGD.fill(255); let qh = 0, qt = 0;
  for (let i = 0; i < N; i++) { const o = own[i]; if (o && mine[o]) { FOGD[i] = 0; FOGQ[qt++] = i; } }
  while (qh < qt) {
    const i = FOGQ[qh++], d = FOGD[i] + 1; if (d > FOG_R) continue;
    const x = i % W;
    if (x > 0 && FOGD[i - 1] > d) { FOGD[i - 1] = d; FOGQ[qt++] = i - 1; }
    if (x < W - 1 && FOGD[i + 1] > d) { FOGD[i + 1] = d; FOGQ[qt++] = i + 1; }
    if (i >= W && FOGD[i - W] > d) { FOGD[i - W] = d; FOGQ[qt++] = i - W; }
    if (i < N - W && FOGD[i + W] > d) { FOGD[i + W] = d; FOGQ[qt++] = i + W; }
  }
  for (let i = 0; i < N; i++) { const d = FOGD[i]; FOG[i] = d === 255 ? 0 : d >= FOG_R ? 1 : d >= FOG_R - 2 ? 2 : 3; }
  const circ = (cx, cy, r) => {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, Math.ceil(cx + r)); x++) {
      const e = Math.hypot(x + .5 - cx, y + .5 - cy); if (e > r) continue;
      const i = y * W + x, v = e > r - 1.2 ? 2 : 3; if (FOG[i] < v) FOG[i] = v;
    }
  };
  const now = performance.now();
  for (const b of S.boats) if (mine[b.a]) { const [x, y] = boatPos(b, b.pos); circ(x, y, 5); }
  for (const q of S.ships) if (mine[q.a]) circ(q.x, q.y, (q.R || shipR(q.a)) + 3);
  for (const m of S.missiles) if (mine[m.a]) fogRev.set(Math.round(m.tx) + ',' + Math.round(m.ty), { x: m.tx, y: m.ty, r: m.type === 'para' ? 8 : 4, t: now + (m.type === 'para' ? 20000 : 6000) });
  for (const q of S.planes) if (mine[q.a]) fogRev.set(Math.round(q.tx) + ',' + Math.round(q.ty), { x: q.tx, y: q.ty, r: 3, t: now + 5000 });
  for (const [k, q] of fogRev) { if (q.t < now) fogRev.delete(k); else circ(q.x, q.y, q.r); }
  for (const e of S.emb || []) if (e.a === me) { const T = S.nat[e.t]; if (T && T.alive && T.cap >= 0) circ(T.cap % W + .5, ((T.cap / W) | 0) + .5, 9); }
  if (S.spies) for (const q of S.spies) { const T = S.nat[q.t]; if (T && T.alive && T.cap >= 0) circ(T.cap % W + .5, ((T.cap / W) | 0) + .5, 6); }
}
function fogFrame() { // co ~0,35 s przelicza mgłę i odświeża mapę
  const on = fogOn();
  if (on !== fogWas) { fogWas = on; if (!on) fogRev.clear(); S.dirty = true; fogNext = 0; }
  if (!on) return;
  const now = performance.now(); if (now < fogNext) return;
  fogNext = now + 350; fogCompute(); S.dirty = true;
}

/* ---------------- render mapy ---------------- */
function renderMap() {
  const W = G.W, H = G.H, terr = G.terr, own = S.owner, rad = S.rad, px = PX, sq = G.sq, lpk = G.lpk, wpk = G.wpk;
  const hov = S.hov, sel = S.sel, nat = S.nat, fg = fogOn() && FOG ? FOG : null;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const t = terr[i];
    if (t < 2) { px[i] = fg ? fogMix(wpk[i], fg[i]) : wpk[i]; continue; }
    if (fg && !fg[i]) { px[i] = fogMix(lpk[i], 0); continue; }
    const o = own[i]; let c;
    if (!o) c = lpk[i];
    else {
      const n = nat[o], k = t * 16 + sq[i];
      const bd = (x > 0 && own[i - 1] !== o && terr[i - 1] >= 2) || (x < W - 1 && own[i + 1] !== o && terr[i + 1] >= 2) || (y > 0 && own[i - W] !== o && terr[i - W] >= 2) || (y < H - 1 && own[i + W] !== o && terr[i + W] >= 2);
      c = bd ? (o === sel ? SELC : n.B[k]) : (o === hov || o === sel ? n.H[k] : n.L[k]);
    }
    const r = rad[i];
    if (r > .03) {
      const cr = c & 255, cg = (c >> 8) & 255, cb = (c >> 16) & 255, a = Math.min(.62, r * .8);
      c = pack(cr + (46 - cr) * a, cg + (44 - cg) * a, cb + (30 - cb) * a);
    }
    px[i] = fg ? fogMix(c, fg[i]) : c;
  }
  mctx.putImageData(IMG, 0, 0);
  if (S.radAny || radDrawn) {
    for (let i = 0; i < rad.length; i++) { const r = rad[i]; RPX[i] = r > .03 && terr[i] >= 2 ? (((Math.min(235, 70 + r * 260)) | 0) << 24) | 0x3ce2ee : 0; }
    rctx.putImageData(RIMG, 0, 0); radDrawn = S.radAny;
  }
}

/* ---------------- kamera ---------------- */
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = window.innerWidth; VH = window.innerHeight;
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  const old = cam.fit; fitCam(true);
  if (old && cam.z < cam.fit * .7) cam.z = cam.fit;
  layoutBar();
}
function fitCam(keep) {
  if (!G) return;
  cam.fit = Math.min(VW / G.W, VH / G.H) * .98;
  if (!keep) { cam.x = G.W / 2; cam.y = G.H / 2; cam.z = S && S.phase === 'menu' ? Math.max(VW / G.W, VH / G.H) * 1.04 : cam.fit; }
}
function clampCam() { cam.z = clamp(cam.z, cam.fit * .7, 48); cam.x = clamp(cam.x, 0, G.W); cam.y = clamp(cam.y, 0, G.H); }
const toMap = (sx, sy) => [(sx - OX) / cam.z, (sy - OY) / cam.z];
function cellAt(sx, sy) { const [mx, my] = toMap(sx, sy); const x = Math.floor(mx), y = Math.floor(my); if (x < 0 || y < 0 || x >= G.W || y >= G.H) return -1; return y * G.W + x; }
function layoutBar() { const b = $('bar'); if (b && !$('hud').hidden) document.documentElement.style.setProperty('--barH', b.offsetHeight + 'px'); }

/* ---------------- rysowanie ---------------- */
function drawRad(z) {
  const w = cv.width, h = cv.height, P = Math.max(6, Math.round(8 * DPR));
  if (!STRIPE || STRIPE_P !== P) {
    const pc = document.createElement('canvas'); pc.width = pc.height = P; const p = pc.getContext('2d');
    p.strokeStyle = '#f0e04a'; p.lineWidth = Math.max(1.5, 2.1 * DPR); p.lineCap = 'square';
    p.beginPath(); for (const o of [-P, 0, P]) { p.moveTo(o - 1, P + 1); p.lineTo(o + P + 1, -1); } p.stroke();
    STRIPE = ctx.createPattern(pc, 'repeat'); STRIPE_P = P;
  }
  if (tcv.width !== w || tcv.height !== h) { tcv.width = w; tcv.height = h; }
  tctx.globalCompositeOperation = 'source-over'; tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, w, h);
  tctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * OX, DPR * OY); tctx.imageSmoothingEnabled = false; tctx.drawImage(rc, 0, 0);
  tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.globalCompositeOperation = 'source-in';
  if (STRIPE.setTransform) STRIPE.setTransform(new DOMMatrix([1, 0, 0, 1, Math.round(DPR * OX) % P, Math.round(DPR * OY) % P]));
  tctx.fillStyle = STRIPE; tctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = .85; ctx.drawImage(tcv, 0, 0); ctx.restore();
}
let hoverCell = -1, mouseX = -1, mouseY = -1, mouseIn = false, touchLast = false;
function draw(rt, dt) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a1d29'; ctx.fillRect(0, 0, cv.width, cv.height);
  if (!G) return;
  let shx = 0, shy = 0;
  if (S.shake > .2) { shx = (rnd() - .5) * S.shake; shy = (rnd() - .5) * S.shake; S.shake *= Math.pow(.015, dt); } else S.shake = 0;
  const z = cam.z; OX = VW / 2 - cam.x * z + shx; OY = VH / 2 - cam.y * z + shy;
  ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * OX, DPR * OY);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(mc, 0, 0);
  if (S.radAny) drawRad(z);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  if (S.phase === 'menu') return;
  const sx = mx => mx * z + OX, sy = my => my * z + OY;
  drawModeRings(sx, sy, z);
  if (S.won.length || S.wonPre) drawWonders(sx, sy, z, rt);
  drawBuildings(sx, sy, z);
  drawLabels(sx, sy, z, dt);
  drawBoats(sx, sy, z); if (S.ships.length) drawShips(sx, sy, z);
  drawMissiles(sx, sy, z, rt);
  if (S.pw.cust.length) drawGrid(sx, sy, z, rt);
  if (S.planes.length) drawPlanes(sx, sy, z, rt);
  drawFx(sx, sy, z, dt);
  if (S.won.length || S.wonPre) drawWonArrows(sx, sy, rt);
  drawCursor(sx, sy, z, rt);
  if (aim) drawAim(sx, sy, z, rt);
  if (S.flash > .01) { ctx.fillStyle = `rgba(255,244,228,${S.flash})`; ctx.fillRect(0, 0, VW, VH); S.flash *= Math.pow(.04, dt); }
}
function vis(x, y, m) { return x > -m && y > -m && x < VW + m && y < VH + m; }
function plate(x, y, s, col, r) {
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - s / 2, y - s / 2, s, s, r) : ctx.rect(x - s / 2, y - s / 2, s, s);
  ctx.fillStyle = 'rgba(9,13,18,.9)'; ctx.fill(); ctx.lineWidth = Math.max(1.2, s * .08); ctx.strokeStyle = col; ctx.stroke();
}
function drawBuildings(sx, sy, z) {
  const big = z >= 4.2;
  const s = clamp(z * 3.3, 15, 32);
  for (const r of S.res || []) {
    const x = sx(r.x + .5), y = sy(r.y + .5); if (!vis(x, y, 40) || !fogSee(r.i)) continue;
    const R = RES[r.type], d = big ? s * .5 : clamp(z * 2.2, 5, 9);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(8,12,16,.85)'; ctx.fillRect(-d - 1.5, -d - 1.5, d * 2 + 3, d * 2 + 3);
    ctx.fillStyle = R.col; ctx.globalAlpha = .28; ctx.fillRect(-d, -d, d * 2, d * 2); ctx.globalAlpha = 1;
    ctx.strokeStyle = R.col; ctx.lineWidth = 1.5; ctx.strokeRect(-d, -d, d * 2, d * 2); ctx.restore();
    drawIcon(ctx, R.ic, x, y, d * 1.5, R.col, 1.8);
  }
  for (const b of S.bld) {
    const x = sx(b.x + .5), y = sy(b.y + .5); if (!vis(x, y, 40) || !fogSee(b.i)) continue;
    const n = S.nat[b.owner], col = n ? n.col : '#6d7378';
    if (!big) { ctx.fillStyle = '#0b1016'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#f0f2f3'; ctx.fillRect(x - 1.8, y - 1.8, 3.6, 3.6); continue; }
    plate(x, y, s, col, s * .22);
    drawIcon(ctx, BLD[b.type].ic, x, y, s * .7, n ? '#eef2f4' : '#c9ced2', 2);
    if (b.cd > S.time && (b.type === 'silo' || b.type === 'sam')) {
      const k = (b.cd - S.time) / (b.type === 'silo' ? 9 : 5);
      ctx.beginPath(); ctx.arc(x, y, s * .62, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, 0, 1)); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  for (const e of S.emb || []) { // ambasady: flaga właściciela obok stolicy gospodarza
    const T = S.nat[e.t], A = S.nat[e.a]; if (!T || !T.alive || T.cap < 0 || !A || !fogSee(T.cap)) continue;
    const h = herbH(z), k = S.emb.filter(q => q.t === e.t).indexOf(e), x = sx(T.cap % G.W + .5) + h * (.85 + k * .75), y = sy(((T.cap / G.W) | 0) + .5) + h * .35;
    if (!vis(x, y, 30)) continue;
    const d = clamp(h * .62, 8, 18);
    plate(x, y, d * 1.25, A.col, d * .25); drawIcon(ctx, 'embassy', x, y, d * .9, '#eef2f4', 1.7);
  }
  for (let k = 1; k < S.NN; k++) {
    const n = S.nat[k]; if (!n.alive || n.cap < 0 || S.owner[n.cap] !== k || !fogSee(n.cap)) continue;
    const x = sx(n.cap % G.W + .5), y = sy(((n.cap / G.W) | 0) + .5); if (!vis(x, y, 30)) continue;
    drawHerb(ctx, n.herb, n.col, x, y, herbH(z));
    if (S.bank.loans.length && loanOf(k)) { const h = herbH(z); coin(x + h * .5, y - h * .45, clamp(h * .55, 9, 16)); }
  }
}
function coin(x, y, d) { // złota moneta z dolarem: twój dłużnik
  ctx.beginPath(); ctx.arc(x, y, d / 2 + 2, 0, TAU); ctx.fillStyle = 'rgba(6,10,14,.75)'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, d / 2, 0, TAU); ctx.fillStyle = '#f2cf6b'; ctx.fill(); ctx.lineWidth = Math.max(1, d * .07); ctx.strokeStyle = '#8a6a1c'; ctx.stroke();
  drawIcon(ctx, 'dollar', x, y, d * .72, '#3a2a06', Math.max(1.6, d * .11));
}
const herbH = z => clamp(6 + z * 3.4, 11, 32);
function drawLabels(sx, sy, z, dt) {
  const a = 1 - Math.exp(-dt * 5);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (let k = 1; k < S.NN; k++) {
    const n = S.nat[k]; if (!n.alive || n.cells <= 0 || n.dx === null) continue;
    n.dx += (n.lx - n.dx) * a; n.dy += (n.ly - n.dy) * a; n.dr += (n.lr - n.dr) * a;
    const x = sx(n.dx), y = sy(n.dy), rr = n.dr * z;
    if (!vis(x, y, 200)) continue;
    if (k !== S.pid && !isAllied(S.pid, k) && !fogSeeXY(n.lx, n.ly)) continue; // mgła wojny
    let fs = Math.min(34, rr * .62);
    if (fs < 7) continue;
    ctx.font = `600 ${fs}px "Barlow Semi Condensed", Barlow, sans-serif`;
    let w = ctx.measureText(n.name).width;
    const maxW = rr * 1.75;
    if (w > maxW) { fs *= maxW / w; if (fs < 7) continue; ctx.font = `600 ${fs}px "Barlow Semi Condensed", Barlow, sans-serif`; }
    let ty = y - fs * .42;
    if (n.cap >= 0 && S.owner[n.cap] === k) { const cx = sx(n.cap % G.W + .5), cy = sy(((n.cap / G.W) | 0) + .5); if (Math.abs(cx - x) < fs * 2.5 && Math.abs(cy - y) < fs * 1.4) { ty = cy + herbH(z) * .5 + fs * .62 + 3; } }
    const ny = ty + fs * .92;
    ctx.lineWidth = Math.max(2, fs * .2); ctx.strokeStyle = 'rgba(6,10,14,.6)';
    ctx.strokeText(n.name, x, ty); ctx.fillStyle = '#ffffff'; ctx.fillText(n.name, x, ty);
    if (n.vas) { const cs = fs * .78, tx = x - ctx.measureText(n.name).width / 2 - cs * .75; drawIcon(ctx, 'crown', tx, ty - fs * .04, cs, 'rgba(6,10,14,.75)', 5); drawIcon(ctx, 'crown', tx, ty - fs * .04, cs, n.vas === S.pid ? '#f2cf6b' : light(S.nat[n.vas].col, .45), 2.4); }
    if (loanOf(k)) coin(x + ctx.measureText(n.name).width / 2 + fs * .62, ty - fs * .04, fs * .82);
    const f2 = fs * .82; ctx.font = `700 ${f2}px "Barlow Semi Condensed", Barlow, sans-serif`;
    const tt = fmt(n.troops);
    ctx.lineWidth = Math.max(2, f2 * .2); ctx.strokeText(tt, x, ny); ctx.fillStyle = 'rgba(255,255,255,.86)'; ctx.fillText(tt, x, ny);
  }
}
function boatPos(b, p) {
  const L = b.path.length - 1, q = clamp(p, 0, L), i0 = Math.floor(q), i1 = Math.min(L, i0 + 1), f = q - i0, W = G.W;
  const x0 = b.path[i0] % W, y0 = (b.path[i0] / W) | 0, x1 = b.path[i1] % W, y1 = (b.path[i1] / W) | 0;
  return [x0 + (x1 - x0) * f + .5, y0 + (y1 - y0) * f + .5];
}
function drawShips(sx, sy, z) {
  const rt = performance.now() / 1000, showR = S.mode && S.mode.k === 'w' && (S.mode.t === 'fleet' || S.mode.t === 'ship');
  for (const q of S.ships) {
    const x = sx(q.x), y = sy(q.y); if (!vis(x, y, 60)) continue;
    const mine = q.a === S.pid, n = S.nat[q.a]; if (!n) continue;
    if (!mine && !isAllied(S.pid, q.a) && !fogSeeXY(q.x, q.y)) continue;
    const R = (q.R || shipR(q.a)) * z, sel = S.shipSel === q.id;
    if (mine && (sel || showR || q.st === 'hold' && z > 3)) {
      ctx.save(); ctx.setLineDash([5, 6]); ctx.lineDashOffset = -rt * 8; ctx.strokeStyle = sel ? 'rgba(255,214,120,.8)' : 'rgba(220,235,255,.28)'; ctx.lineWidth = sel ? 1.6 : 1;
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.restore();
    }
    if (q.fx && Math.sin(rt * 30 + q.id) > -.2) {
      const fx = sx(q.fx[0]), fy = sy(q.fx[1]);
      ctx.strokeStyle = 'rgba(255,220,140,.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(fx + (Math.random() - .5) * 6, fy + (Math.random() - .5) * 6); ctx.stroke();
      ctx.fillStyle = 'rgba(255,190,90,.9)'; ctx.beginPath(); ctx.arc(fx, fy, 2.2 + Math.random() * 2, 0, TAU); ctx.fill();
    }
    const L = clamp(z * 2.2, 8, 20);
    ctx.save(); ctx.translate(x, y); ctx.rotate(q.h || 0);
    ctx.beginPath(); ctx.moveTo(L * 1.1, 0); ctx.lineTo(L * .45, -L * .36); ctx.lineTo(-L * .9, -L * .32); ctx.lineTo(-L * .9, L * .32); ctx.lineTo(L * .45, L * .36); ctx.closePath();
    ctx.fillStyle = '#4b5662'; ctx.fill(); ctx.lineWidth = sel ? 2.2 : 1.4; ctx.strokeStyle = sel ? '#ffd678' : '#081016'; ctx.stroke();
    ctx.fillStyle = n.col; ctx.fillRect(-L * .7, -L * .17, L * 1.05, L * .34);
    ctx.fillStyle = '#2a323b'; ctx.beginPath(); ctx.arc(L * .15, 0, L * .2, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#2a323b'; ctx.lineWidth = Math.max(1.5, L * .1); ctx.beginPath(); ctx.moveTo(L * .15, 0); ctx.lineTo(L * .8, 0); ctx.stroke();
    ctx.restore();
    if (q.cargo > 0) { ctx.font = '600 12px "Barlow Semi Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,10,14,.75)'; ctx.strokeText(fmt(q.cargo), x, y + L + 13); ctx.fillStyle = '#fff'; ctx.fillText(fmt(q.cargo), x, y + L + 13); }
    if (q.hp < q.mhp) {
      const w = L * 1.8, f = clamp(q.hp / q.mhp, 0, 1);
      ctx.fillStyle = 'rgba(6,10,14,.8)'; ctx.fillRect(x - w / 2 - 1, y - L - 7, w + 2, 5);
      ctx.fillStyle = f > .5 ? '#6fcf6a' : f > .25 ? '#e0b04a' : '#e0564a'; ctx.fillRect(x - w / 2, y - L - 6, w * f, 3);
    }
  }
}
function drawBoats(sx, sy, z) {
  for (const b of S.boats) {
    let ax = 0, ay = 0; for (let d = -4; d <= 4; d += 2) { const [x, y] = boatPos(b, b.pos + d); ax += x; ay += y; } ax /= 5; ay /= 5;
    const [fx, fy] = boatPos(b, b.pos + 4), [rx, ry] = boatPos(b, b.pos - 4);
    const x = sx(ax), y = sy(ay); if (!vis(x, y, 40)) continue;
    if (b.a !== S.pid && !isAllied(S.pid, b.a) && !fogSeeXY(ax, ay)) continue;
    const an = Math.atan2(fy - ry, fx - rx), L = clamp(z * 2.4, 7, 18), n = S.nat[b.a];
    ctx.save(); ctx.translate(x, y); ctx.rotate(an);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(-L * (.9 + k * .55), 0, L * (.16 + k * .05), 0, TAU); ctx.fill(); }
    ctx.beginPath(); ctx.moveTo(L, 0); ctx.quadraticCurveTo(L * .35, -L * .42, -L * .8, -L * .36); ctx.lineTo(-L * .8, L * .36); ctx.quadraticCurveTo(L * .35, L * .42, L, 0); ctx.closePath();
    ctx.fillStyle = n.col; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#081016'; ctx.stroke();
    ctx.fillStyle = 'rgba(8,12,16,.55)'; ctx.fillRect(-L * .45, -L * .17, L * .6, L * .34);
    ctx.restore();
    ctx.font = '600 12px "Barlow Semi Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,10,14,.75)';
    ctx.strokeText(fmt(b.troops), x, y - L - 6); ctx.fillStyle = '#fff'; ctx.fillText(fmt(b.troops), x, y - L - 6);
  }
}
function drawMissiles(sx, sy, z, rt) {
  for (const m of S.missiles) {
    const w = WPN[m.type], nuc = m.type === 'nuke' || m.type === 'hbomb';
    // znacznik celu
    const tx = sx(m.tx), ty = sy(m.ty), R = w.R * z, pulse = .5 + .5 * Math.sin(rt * 8);
    ctx.save(); ctx.setLineDash([6, 5]); ctx.lineDashOffset = -rt * 20;
    ctx.strokeStyle = `rgba(255,${nuc ? 80 : 150},${nuc ? 70 : 110},${.5 + .4 * pulse})`; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(tx, ty, Math.max(6, R), 0, TAU); ctx.stroke(); ctx.restore();
    if (nuc) drawIcon(ctx, 'nuke', tx, ty, clamp(R * .5, 12, 30), `rgba(255,90,80,${.45 + .4 * pulse})`);
    // ślad
    const [x, y, h] = mPos(m, Math.min(1, m.t));
    m.trail.push([x, y, h]); if (m.trail.length > 46) m.trail.shift();
    ctx.lineCap = 'round';
    for (let k = 1; k < m.trail.length; k++) {
      const [x0, y0, h0] = m.trail[k - 1], [x1, y1, h1] = m.trail[k];
      ctx.strokeStyle = `rgba(${nuc ? '255,210,170' : '230,236,240'},${(k / m.trail.length) * .55})`;
      ctx.lineWidth = (nuc ? 3 : 2) * (k / m.trail.length);
      ctx.beginPath(); ctx.moveTo(sx(x0), sy(y0) - h0 * z); ctx.lineTo(sx(x1), sy(y1) - h1 * z); ctx.stroke();
    }
    const hx = sx(x), hy = sy(y) - h * z;
    // cień na ziemi
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(sx(x), sy(y), 3, 1.6, 0, 0, TAU); ctx.fill();
    const gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, nuc ? 12 : 7);
    gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(.4, nuc ? 'rgba(255,120,60,.9)' : 'rgba(255,200,140,.8)'); gr.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(hx, hy, nuc ? 12 : 7, 0, TAU); ctx.fill();
    // przechwycenie
    if (m.icpt > 0 && m.t > m.icpt - .22) {
      const k = clamp((m.t - (m.icpt - .22)) / .22, 0, 1), [ix, iy, ih] = mPos(m, m.icpt);
      const s0x = sx(m.sam.x + .5), s0y = sy(m.sam.y + .5), ex = sx(ix), ey = sy(iy) - ih * z;
      const cx = s0x + (ex - s0x) * k, cy = s0y + (ey - s0y) * k;
      ctx.strokeStyle = 'rgba(150,220,255,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s0x + (ex - s0x) * Math.max(0, k - .3), s0y + (ey - s0y) * Math.max(0, k - .3)); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.fillStyle = '#dff4ff'; ctx.beginPath(); ctx.arc(cx, cy, 2.5, 0, TAU); ctx.fill();
    }
  }
}
function drawGrid(sx, sy, z, rt) { // linie przesyłowe: elektrownia → stolica klienta
  const pl = S.bld.filter(b => b.owner === S.pid && b.type === 'plant'); if (!pl.length) return;
  ctx.save(); ctx.lineCap = 'round';
  for (const id of S.pw.cust) {
    const n = S.nat[id]; if (!n.alive) continue;
    const tx = n.cap >= 0 && S.owner[n.cap] === id ? n.cap % G.W + .5 : n.lx, ty = n.cap >= 0 && S.owner[n.cap] === id ? ((n.cap / G.W) | 0) + .5 : n.ly;
    const b = pl.reduce((a, q) => (Math.hypot(q.x - tx, q.y - ty) < Math.hypot(a.x - tx, a.y - ty) ? q : a));
    const x0 = sx(b.x + .5), y0 = sy(b.y + .5), x1 = sx(tx), y1 = sy(ty), hot = pwHostile(id);
    ctx.strokeStyle = 'rgba(8,12,16,.45)'; ctx.lineWidth = 4; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = hot ? 'rgba(255,150,90,.85)' : 'rgba(242,207,107,.8)'; ctx.lineWidth = 1.8; ctx.setLineDash([7, 7]); ctx.lineDashOffset = -rt * 26;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  ctx.restore();
}
const BOMBER = new Path2D(ICONS.bomber[0][0]);
function drawPlanes(sx, sy, z, rt) {
  const s = clamp(z * 2.8, 11, 24);
  for (const q of S.planes) {
    if (q.wait > 0) continue;
    const col = S.nat[q.a] ? light(S.nat[q.a].col, .55) : '#dfe5ea';
    const [x, y, a] = plPos(q), X = sx(x), Y = sy(y);
    if (!q.back) { // cel
      const pulse = .5 + .5 * Math.sin(rt * 8);
      ctx.save(); ctx.setLineDash([4, 4]); ctx.lineDashOffset = -rt * 16; ctx.strokeStyle = `rgba(255,170,110,${.45 + .4 * pulse})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(sx(q.tx), sy(q.ty), Math.max(5, 2.6 * z), 0, TAU); ctx.stroke(); ctx.restore();
    }
    q.trail.push([x, y]); if (q.trail.length > 22) q.trail.shift();
    ctx.lineCap = 'round';
    for (let k = 1; k < q.trail.length; k++) {
      ctx.strokeStyle = `rgba(235,240,244,${(k / q.trail.length) * .32})`; ctx.lineWidth = 1.6 * (k / q.trail.length);
      ctx.beginPath(); ctx.moveTo(sx(q.trail[k - 1][0]), sy(q.trail[k - 1][1])); ctx.lineTo(sx(q.trail[k][0]), sy(q.trail[k][1])); ctx.stroke();
    }
    for (const [ox, oy, fill] of [[s * .28, s * .45, 'rgba(0,0,0,.32)'], [0, 0, col]]) {
      ctx.save(); ctx.translate(X + ox, Y + oy); ctx.rotate(a + Math.PI / 2); ctx.scale(s / 24, s / 24); ctx.translate(-12, -12);
      ctx.fillStyle = fill; ctx.fill(BOMBER);
      if (!ox) { ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(8,12,16,.85)'; ctx.lineJoin = 'round'; ctx.stroke(BOMBER); }
      ctx.restore();
    }
    if (q.down > 0 && !q.back && q.t > q.down - .2) { // pocisk z tarczy
      const k = clamp((q.t - (q.down - .2)) / .2, 0, 1), s0x = sx(q.sam.x + .5), s0y = sy(q.sam.y + .5);
      ctx.strokeStyle = 'rgba(150,220,255,.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s0x + (X - s0x) * Math.max(0, k - .3), s0y + (Y - s0y) * Math.max(0, k - .3)); ctx.lineTo(s0x + (X - s0x) * k, s0y + (Y - s0y) * k); ctx.stroke();
    }
  }
}
function drawFx(sx, sy, z, dt) {
  for (let j = S.fx.length - 1; j >= 0; j--) {
    const f = S.fx[j]; f.t += dt; const k = f.t / f.dur;
    if (k >= 1) { S.fx.splice(j, 1); continue; }
    const x = sx(f.x), y = sy(f.y);
    if (f.k === 'boom') {
      const R = f.R * z;
      if (f.nuc) {
        ctx.fillStyle = `rgba(255,120,60,${.22 * (1 - k)})`; ctx.beginPath(); ctx.arc(x, y, R * 1.05, 0, TAU); ctx.fill();
        for (const p of f.puffs) {
          const px = x + (p.x + p.vx * f.t * 3) * z, py = y + (p.y + p.vy * f.t * 3) * z, pr = p.r * z * (1 + k * .8);
          ctx.fillStyle = `rgba(${70 + 60 * (1 - k)},${55 + 30 * (1 - k)},${50},${.38 * (1 - k)})`;
          ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
        }
      }
      ctx.strokeStyle = `rgba(255,236,214,${(1 - k) * .75})`; ctx.lineWidth = Math.max(1, R * .07 * (1 - k));
      ctx.beginPath(); ctx.arc(x, y, R * (.2 + 2 * Math.sqrt(k)), 0, TAU); ctx.stroke();
      const fr = R * (.35 + .75 * Math.min(1, k * 4)) * (1 - k * .35), a = Math.max(0, 1 - k * 1.3);
      if (a > 0 && fr > 0) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, fr);
        g.addColorStop(0, `rgba(255,252,236,${a})`); g.addColorStop(.35, `rgba(255,196,96,${a * .92})`); g.addColorStop(.7, `rgba(226,76,34,${a * .6})`); g.addColorStop(1, 'rgba(120,20,10,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, fr, 0, TAU); ctx.fill();
      }
    } else if (f.k === 'air') {
      const r = 4 + 16 * k, yy = y - (f.h || 0) * z;
      ctx.strokeStyle = `rgba(190,235,255,${1 - k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, yy, r, 0, TAU); ctx.stroke();
      ctx.fillStyle = `rgba(255,240,210,${(1 - k) * .9})`; ctx.beginPath(); ctx.arc(x, yy, r * .5, 0, TAU); ctx.fill();
    } else if (f.k === 'ping') {
      ctx.strokeStyle = `rgba(255,255,255,${(1 - k) * .8})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 4 + k * 22, 0, TAU); ctx.stroke();
    }
  }
}
function drawModeRings(sx, sy, z) {
  const m = S.mode; if (!m) return;
  ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.3;
  if (m.k === 'b' && (m.t === 'fort' || m.t === 'sam')) {
    const R = (m.t === 'fort' ? FORT_R : SAM_R) * z;
    for (const b of S.bld) if (b.owner === S.pid && b.type === m.t) { ctx.strokeStyle = 'rgba(160,220,255,.45)'; ctx.beginPath(); ctx.arc(sx(b.x + .5), sy(b.y + .5), R, 0, TAU); ctx.stroke(); }
  }
  if (m.k === 'w') {
    for (const b of S.bld) if (b.type === 'sam' && b.owner && b.owner !== S.pid && !isAllied(S.pid, b.owner)) { ctx.strokeStyle = 'rgba(255,120,110,.4)'; ctx.beginPath(); ctx.arc(sx(b.x + .5), sy(b.y + .5), SAM_R * z, 0, TAU); ctx.stroke(); }
  }
  ctx.restore();
}
function drawReticle(x, y, r, col) {
  ctx.strokeStyle = 'rgba(6,10,14,.8)'; ctx.lineWidth = 4;
  for (let p = 0; p < 2; p++) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + dx * r * .55, y + dy * r * .55); ctx.lineTo(x + dx * r * 1.45, y + dy * r * 1.45); }
    ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1.8;
  }
}
function drawTag(x, y, text, col) { // etykieta przy kursorze
  ctx.font = '600 14px "Barlow Semi Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 20; x = clamp(x, w / 2 + 6, VW - w / 2 - 6); y = clamp(y, 20, VH - 20);
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - 14, w, 28, 7) : ctx.rect(x - w / 2, y - 14, w, 28);
  ctx.fillStyle = 'rgba(8,12,17,.94)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = col; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.fillText(text, x, y + .5);
}
function drawSalvoTargets(o, mx, my, sx, sy, z, col) { for (const [tx, ty] of salvoTargets(o, mx, my)) drawReticle(sx(tx), sy(ty), clamp(z * 1.7, 7, 15), col); }
function drawAim(sx, sy, z, rt) {
  const o = aimNation(aim), foe = o && o !== S.pid ? o : 0, err = foe ? salvoErr(foe) : null, [mx, my] = toMap(aim.x, aim.y);
  const col = !foe ? 'rgba(232,236,239,.75)' : err ? 'rgba(170,180,188,.9)' : '#ff6b5e';
  const x0 = sx(aim.mx), y0 = sy(aim.my), x1 = aim.x, y1 = aim.y, d = Math.hypot(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 - Math.min(150, d * .28);
  if (foe && !err) drawSalvoTargets(foe, mx, my, sx, sy, z, col);
  ctx.save(); ctx.lineCap = 'round';
  for (const [w, c, dash] of [[6, 'rgba(6,10,14,.55)', null], [2.6, col, [9, 8]]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.setLineDash(dash || []); ctx.lineDashOffset = -rt * 34; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0, y0, 4.5, 0, TAU); ctx.fill();
  const an = Math.atan2(y1 - cy, x1 - cx); ctx.save(); ctx.translate(x1, y1); ctx.rotate(an); ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-11, -7); ctx.lineTo(-7, 0); ctx.lineTo(-11, 7); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(6,10,14,.8)'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
  drawTag(x1, y1 - (aim.touch ? 64 : 32), !foe ? 'Salwa: wskaż wroga' : err || `${S.nat[foe].name}: 5 rakiet za ${fmt(WPN.salvo.c)}`, col);
}
function drawCursor(sx, sy, z, rt) {
  if (!mouseIn || hoverCell < 0) return;
  const W = G.W, cx = hoverCell % W, cy = (hoverCell / W) | 0;
  if (S.phase === 'spawn') {
    const ok = G.terr[hoverCell] >= 2 && !S.owner[hoverCell] && spawnClear(hoverCell, Math.max(6, S.minD * .45));
    ctx.strokeStyle = ok ? 'rgba(255,255,255,.9)' : 'rgba(255,90,90,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx(cx + .5), sy(cy + .5), 4.6 * z, 0, TAU); ctx.stroke();
    drawIcon(ctx, 'star', sx(cx + .5), sy(cy + .5), clamp(z * 3, 12, 24), ok ? '#fff' : '#ff6b6b');
    return;
  }
  const m = S.mode; if (!m) return;
  if (m.k === 'b') {
    const i = snapPlace(hoverCell, S.pid, m.t), ok = i >= 0 && P().gold >= bcost(P(), m.t);
    const j = i >= 0 ? i : hoverCell, x = sx(j % W + .5), y = sy(((j / W) | 0) + .5), s = clamp(z * 3.3, 18, 34);
    if (m.t === 'fort' || m.t === 'sam') { ctx.save(); ctx.strokeStyle = ok ? 'rgba(160,220,255,.8)' : 'rgba(255,100,100,.7)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, (m.t === 'fort' ? FORT_R : SAM_R) * z, 0, TAU); ctx.stroke(); ctx.restore(); }
    ctx.globalAlpha = .85; plate(x, y, s, ok ? '#e8ecef' : '#e5484d', s * .22); drawIcon(ctx, BLD[m.t].ic, x, y, s * .7, ok ? '#fff' : '#ff8a8a', 2); ctx.globalAlpha = 1;
  } else if (m.k === 'o') {
    const [mx, my] = toMap(mouseX, mouseY), t = nationNear(mx, my, 2), ok = t && t !== S.pid && t !== m.t && !isAllied(m.t, t);
    if (!touchLast) drawReticle(mouseX, mouseY, 11, ok ? '#f2cf6b' : 'rgba(200,206,210,.7)');
  } else if (m.k === 'w' && m.t === 'salvo') {
    const [mx, my] = toMap(mouseX, mouseY), o = nationNear(mx, my, 3), ok = o && !salvoErr(o);
    if (ok) drawSalvoTargets(o, mx, my, sx, sy, z, '#ff6b5e'); else if (!touchLast) drawReticle(mouseX, mouseY, 11, 'rgba(200,206,210,.7)');
  } else if (m.k === 'w') {
    const [mx, my] = toMap(mouseX, mouseY), x = sx(mx), y = sy(my), R = WPN[m.t].R * z;
    ctx.save();
    ctx.fillStyle = 'rgba(229,72,77,.12)'; ctx.strokeStyle = 'rgba(255,110,110,.95)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - R - 8, y); ctx.lineTo(x - R * .35, y); ctx.moveTo(x + R * .35, y); ctx.lineTo(x + R + 8, y); ctx.moveTo(x, y - R - 8); ctx.lineTo(x, y - R * .35); ctx.moveTo(x, y + R * .35); ctx.lineTo(x, y + R + 8); ctx.stroke();
    ctx.restore();
  }
}

/* ---------------- dźwięk (synteza) ---------------- */
let AC = null, NOISE = null, muted = false;
try { muted = localStorage.getItem('hegemon.mute') === '1'; } catch (e) { }
function ac() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); const len = AC.sampleRate * 2; NOISE = AC.createBuffer(1, len, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < len; i++) d[i] = rnd() * 2 - 1; } catch (e) { AC = null; } }
  if (AC && AC.state === 'suspended') AC.resume().catch(() => { });
  return AC;
}
function sfx(kind, vol = 1) {
  if (REM()) { if (!MP.mute) mpEv('sfx', kind, vol); return; }
  if (muted) return; const a = ac(); if (!a) return;
  const t = a.currentTime, g = a.createGain(); g.connect(a.destination);
  const noise = (dur, f0, f1, q = .7, type = 'lowpass') => { const s = a.createBufferSource(); s.buffer = NOISE; const f = a.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); s.connect(f); f.connect(g); s.start(t); s.stop(t + dur); };
  const tone = (type, f0, f1, dur) => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); o.start(t); o.stop(t + dur); };
  if (kind === 'click') { g.gain.setValueAtTime(.06 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .06); tone('triangle', 900, 600, .06); }
  else if (kind === 'attack') { g.gain.setValueAtTime(.22 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .25); noise(.25, 900, 120); tone('sine', 110, 50, .2); }
  else if (kind === 'build') { g.gain.setValueAtTime(.1 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); tone('square', 320, 180, .12); noise(.15, 3000, 800, 2, 'bandpass'); }
  else if (kind === 'launch') { g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.18 * vol, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + 1.3); noise(1.3, 300, 2400, 1.2, 'bandpass'); }
  else if (kind === 'hit') { g.gain.setValueAtTime(.3 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .7); noise(.7, 1600, 90); }
  else if (kind === 'boom') { g.gain.setValueAtTime(.55 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + 3.2); noise(3.2, 1400, 40, .5); tone('sine', 55, 22, 2.6); }
  else if (kind === 'alert') { g.gain.setValueAtTime(.001, t); for (let k = 0; k < 3; k++) { g.gain.setValueAtTime(.08 * vol, t + k * .28); g.gain.setValueAtTime(.001, t + k * .28 + .18); } tone('square', 880, 860, .85); }
  else if (kind === 'ping') { g.gain.setValueAtTime(.08 * vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); tone('sine', 1320, 1250, .5); }
}

/* ---------------- interfejs ---------------- */
function log(html, cls = '', ic = '', acts = null, ttl = 15, onExpire = null) {
  if (REM()) return mpLog(html, cls, ic, acts, ttl, onExpire);
  const box = $('log'); if (!box) return;
  if (!acts) ttl = Math.min(6, ttl * .6);
  const top = box.firstElementChild;
  if (!acts && top && top.dataset.h === html && !top.classList.contains('out')) {
    const c = (+top.dataset.c || 1) + 1; top.dataset.c = c;
    let x = top.querySelector('.cnt'); if (!x) { x = document.createElement('b'); x.className = 'cnt'; top.lastChild.firstChild.append(' ', x); }
    x.textContent = '×' + c; clearTimeout(top._t); top._t = setTimeout(() => fadeMsg(top), ttl * 1000); return top;
  }
  const el = document.createElement('div'); el.className = 'msg ' + cls; el.dataset.h = html;
  el.innerHTML = (ic ? svgI(ic) : '') + `<div><span>${html}</span></div>`;
  if (acts) {
    const row = document.createElement('div'); row.className = 'acts';
    for (const [label, c, fn] of acts) { const b = document.createElement('button'); b.textContent = label; b.className = c; b.onclick = () => { sfx('click'); el.onExpire = null; fn(); el.remove(); }; row.appendChild(b); }
    el.lastChild.appendChild(row);
  }
  box.prepend(el);
  if (acts) el.classList.add('ask');
  const max = innerWidth < 820 ? 2 : 4;
  while (box.children.length > max) { const last = box.lastChild; if (last.onExpire) last.onExpire(); last.remove(); }
  el.onExpire = onExpire;
  el._t = setTimeout(() => fadeMsg(el), ttl * 1000);
  return el;
}
function fadeMsg(el) { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => { if (el.isConnected) { if (el.onExpire) el.onExpire(); el.remove(); } }, 550); }
let hintT = 0;
function renderTech() {
  if (REM()) return;
  const P0 = P(), box = $('techL'); if (!box || !P0) return;
  const sig = JSON.stringify(S.tech) + '|' + Math.floor(P0.gold / 250);
  if (box.dataset.sig === sig) return; box.dataset.sig = sig;
  box.innerHTML = Object.entries(TECH).filter(([k, t]) => !t.isl || G.isles).map(([k, t]) => {
    const l = S.tech[k], c = TECH_C[l], max = l >= 3;
    return `<div class="tr">${svgI(t.ic)}<div class="tx"><b>${t.n}</b><span class="dots">${[0, 1, 2].map(j => `<i class="${j < l ? 'on' : ''}"></i>`).join('')}</span><small>${max ? 'Poziom maksymalny: ' + t.lv[2] : 'Następny: ' + t.lv[l]}</small></div><button class="btn2" data-t="${k}" ${max || P0.gold < c ? 'disabled' : ''}>${max ? 'MAX' : fmt(c)}</button></div>`;
  }).join('');
}
function toggleAuto() { if (!P().alive) return; S.auto = !S.auto; hint(S.auto ? 'Auto-budowa włączona: złoto samo idzie na budynki' : 'Auto-budowa wyłączona'); syncTools(); }
function doMobilize() { const r = mobilize(P()); if (r) hint(r, true); else sfx('build'); }
function setHerbP(h) { P().herb = fixHerb(h); dipSig = ''; }
function buyTech(k) {
  if (!TECH[k] || (TECH[k].isl && !G.isles)) return;
  const p = P(), l = S.tech[k]; if (!p.alive || l >= 3) return;
  const c = TECH_C[l]; if (p.gold < c) { hint(`Brakuje ${fmt(c - p.gold)} złota`, true); return; }
  p.gold -= c; S.tech[k]++; sfx('build'); hint(`${TECH[k].n}: poziom ${S.tech[k]}`); syncTools();
}
function hintOff() { clearTimeout(hintT); $('hint').classList.add('fade'); }
function hint(text, err = false, ms = 2600) {
  if (REM()) { mpEv('hint', text, err, ms); return; }
  const h = $('hint'); h.textContent = text; h.className = err ? 'err' : ''; clearTimeout(hintT);
  hintT = setTimeout(() => h.classList.add('fade'), ms);
  if (err) sfx('click', .6);
}
function buildTools() {
  const b = Object.entries(BLD).map(([k, v]) => `<button class="tb" data-b="${k}" title="${v.n}: ${v.d}">${svgI(v.ic)}<b class="nm">${v.n}</b><small>0</small><kbd>${v.k}</kbd></button>`).join('');
  const w = Object.entries(WPN).filter(([k, v]) => (!v.secret || (S && S.cheat)) && wpnOk(v)).map(([k, v]) => `<button class="tb w" data-w="${k}" title="${v.n}: ${v.d}">${svgI(v.ic)}<b class="nm">${v.n}</b><small>${v.secret ? 'gratis' : fmt(v.c)}</small><kbd>${v.k}</kbd></button>`).join('');
  $('tools').innerHTML = `<div class="grp">${b}</div><div class="grp">${w}</div><div class="grp"><button class="tb" id="tMob" title="Mobilizacja: zamień połowę złota na wojsko (1 złoto = 1,6 żołnierza)">${svgI('mobil')}<b class="nm">Mobilizacja</b><small>50%</small><kbd>M</kbd></button><button class="tb" id="tTech" title="Technologie: ulepszenia armii, gospodarki, obrony i logistyki">${svgI('tech')}<b class="nm">Technologie</b><small>0/12</small><kbd>T</kbd></button><button class="tb" id="tAuto" title="Auto-budowa: złoto samo idzie na miasta, fabryki, porty i bunkry">${svgI('auto')}<b class="nm">Auto-budowa</b><small>wył.</small><kbd>N</kbd></button></div>`;
  $('tools').querySelectorAll('[data-b]').forEach(e => e.onclick = () => setMode('b', e.dataset.b));
  $('tools').querySelectorAll('[data-w]').forEach(e => e.onclick = () => setMode('w', e.dataset.w));
  $('tTech').onclick = () => { if (!S || S.phase !== 'play') return; sfx('click'); $('techP').hidden = !$('techP').hidden; renderTech(); };
  $('tAuto').onclick = () => { if (!S || !P() || !P().alive) return; if (MP.c) S.auto = !S.auto; toggleAuto(); sfx('click'); syncTools(); };
  $('tMob').onclick = () => { if (!P().alive) return; doMobilize(); };
}
function setMode(k, t) {
  if (S.phase !== 'play' || !P().alive) return;
  sfx('click');
  if (S.mode && S.mode.k === k && S.mode.t === t) { S.mode = null; hint('Tryb ataku'); }
  else {
    S.mode = { k, t };
    if (k === 'b') hint(`${BLD[t].n} (${fmt(bcost(P(), t))} złota): kliknij swoje terytorium. ${BLD[t].d}.`, false, 4500);
    else if (t === 'starve') hint(`Bomba głodowa (${fmt(WPN.starve.c)} złota): wskaż państwo, straci połowę wojska.`, false, 4500);
    else if (t === 'para') hint(`Desant (${fmt(WPN.para.c)} złota + 25% wojska): wskaż ląd, także za morzem.`, false, 4500);
    else if (t === 'raid') hint(P().cnt.airport ? `Nalot (${fmt(WPN.raid.c)} złota): wskaż wrogie państwo. 5 bombowców uderzy w jego fabryki, porty i inne budynki.` : 'Nalot: najpierw zbuduj lotnisko (klawisz 7).', !P().cnt.airport, 4500);
    else if (t === 'emb') hint(`Ambasada (${fmt(embCost(S.pid))} złota): wskaż obce państwo. Poprawia relacje, podnosi poparcie dla ciebie i wzmacnia tam propagandę. Masz ${embsOf(S.pid).length}/${EMB_MAX}.`, false, 6000);
    else if (t === 'prop') hint(`Propaganda (${fmt(WPN.prop.c)} złota): wskaż sąsiednie państwo, najlepiej blisko jego miasta przy twojej granicy. Przy 100% poparcia te ziemie przejdą do ciebie. Niskie morale celu przyspiesza sprawę.`, false, 6000);
    else if (t === 'omega') hint('Omega: wskaż państwo, które ma zniknąć z mapy.', false, 4500);
    else if (t === 'ship') hint(P().cnt.port ? `Okręt wojenny (${fmt(shipCost(P()))} złota): wskaż morze. Okręt wypłynie z najbliższego portu i będzie tam patrolować. Masz ${shipsOf(S.pid).length}/${shipCap(P())}.` : 'Okręt: najpierw zbuduj port (klawisz 4).', !P().cnt.port, 6000);
    else if (t === 'fleet') hint(shipsOf(S.pid).length ? `Flota (${shipsOf(S.pid).length} okr.): kliknij WROGI LĄD, a okręty zabiorą ${$('ratio').value}% wojska, popłyną i wysadzą desant. Kliknij MORZE przy wrogiej wyspie, a okręty tam staną, będą ostrzeliwać wybrzeże i zatapiać wrogie statki.` : 'Nie masz jeszcze okrętów (klawisz J).', !shipsOf(S.pid).length, 8000);
    else hint(P().cnt.silo ? `${WPN[t].n} (${fmt(WPN[t].c)} złota): wskaż cel. ${WPN[t].d}.` : `${WPN[t].n}: najpierw zbuduj silos rakietowy (klawisz 5).`, !P().cnt.silo, 4500);
  }
  syncTools();
}
function syncTools() {
  if (REM()) return;
  const p = P(), m = S.mode;
  $('bDrag').hidden = !p.cnt.silo;
  $('tools').querySelectorAll('[data-b]').forEach(e => { const t = e.dataset.b, c = bcost(p, t); e.querySelector('small').textContent = fmt(c); e.classList.toggle('no', p.gold < c); e.classList.toggle('on', !!m && m.k === 'b' && m.t === t); });
  { const e = $('tools').querySelector('[data-w="emb"] small'); if (e) e.textContent = fmt(embCost(S.pid)); }
  { const e = $('tools').querySelector('[data-w="ship"] small'); if (e) e.textContent = fmt(shipCost(p)); }
  { const e = $('tools').querySelector('[data-w="fleet"] small'); if (e) e.textContent = shipsOf(S.pid).length + '/' + shipCap(p); }
  $('tools').querySelectorAll('[data-w]').forEach(e => { const t = e.dataset.w; e.classList.toggle('no', t !== 'omega' && (p.gold < wpnCost(t) || (t === 'raid' ? !p.cnt.airport : t === 'ship' ? !p.cnt.port || shipsOf(S.pid).length >= shipCap(p) : t === 'fleet' ? !shipsOf(S.pid).length : !WPN[t].free && !p.cnt.silo))); e.classList.toggle('on', !!m && m.k === 'w' && m.t === t); });
  const tt = $('tTech'), tsum = Object.values(S.tech || {}).reduce((x, y) => x + y, 0); tt.querySelector('small').textContent = tsum + '/' + (G.isles ? 15 : 12);
  tt.classList.toggle('on', !$('techP').hidden);
  if (!$('techP').hidden) renderTech();
  const au = $('tAuto'); au.classList.toggle('on', !!S.auto); au.querySelector('small').textContent = S.auto ? 'wł.' : 'wył.';
  const mb = $('tMob'); mb.classList.toggle('no', p.mobCd > S.time || p.gold < 100);
  mb.querySelector('small').textContent = p.mobCd > S.time ? Math.ceil(p.mobCd - S.time) + ' s' : '50%';
}
function fitStats() { // pasek statystyk nie może wchodzić pod zegar
  const st = $('stats'), c = $('clock'); st.classList.remove('t1', 't2'); if (innerWidth <= 820) return;
  for (const k of ['t1', 't2']) { if (st.getBoundingClientRect().right <= c.getBoundingClientRect().left - 8) break; st.classList.add(k); }
}
let lastSig = '';
function hud() {
  if (!S || S.phase !== 'play') return;
  const p = P();
  $('sT').textContent = fmt(p.troops); $('sTm').textContent = '/' + fmt(p.maxT);
  const tg = $('sTg'); tg.textContent = (p.growth >= 0 ? '+' : '−') + fmt(Math.abs(p.growth)) + '/s'; tg.classList.toggle('neg', p.growth < 0);
  $('sG').textContent = fmt(p.gold); $('sGi').textContent = '+' + fmt(p.income) + '/s';
  $('sL').textContent = (p.cells / S.land * 100).toFixed(1).replace('.', ',') + '%';
  { const v = vassals().reduce((c, n) => c + n.cells, 0), e = $('sLv'); e.hidden = !v; if (v) e.textContent = '+' + (v / S.land * 100).toFixed(1).replace('.', ',') + '%'; }
  { const u = p.unrest || 0, e = $('stU'); e.hidden = u < 1 && !(p.unrG > 0); if (!e.hidden) { $('sU').textContent = Math.round(u) + '%'; $('sUi').textContent = p.unrG > 0 ? '+' + String(p.unrG).replace('.', ',') + '/s' : ''; e.classList.toggle('hot', u >= 75); e.title = `Niepokoje: przy 100% odległa prowincja ogłasza niepodległość. Rosną, gdy masz ponad 15% lądu świata. Miasta, bunkry i stolica pilnują ziemi w promieniu ${UNR.cov} pól: teraz pilnują ${Math.round((p.unrC ?? 1) * 100)}% twojego terytorium.`; } }
  $('stS').hidden = !p.sancBy; $('sS').textContent = p.sancBy; $('sSp').textContent = '−' + Math.round((1 - p.smul) * 100) + '%';
  const r = +$('ratio').value; $('ratioT').textContent = '= ' + fmt(p.troops * r / 100);
  { const c = p.cnt.plant, e = $('stP'); e.hidden = !c; if (c) { $('sP').textContent = S.pw.cust.length + '/' + pwCap(); $('sPi').textContent = '+' + fmt(p.pwInc || 0) + '/s'; e.title = c === 1 ? 'Elektrownia zasila twój kraj (+15% dochodu). Zbuduj drugą, żeby sprzedawać prąd sąsiadom' : `Prąd: ${S.pw.cust.length} z ${pwCap()} łączy sprzedanych sąsiadom, +${fmt(p.pwInc || 0)} złota/s`; } }
  { const c = p.cnt.bank, e = $('stB'); e.hidden = !c; if (c) { const L = S.bank.loans; $('sB').textContent = L.length + '/' + loanCap(); $('sBi').textContent = L.length ? fmt(L.reduce((a, l) => a + l.owe, 0)) : ''; e.title = L.length ? `Pożyczki: ${L.length}, do odebrania ${fmt(L.reduce((a, l) => a + l.owe, 0))} złota. Kliknij, żeby zażądać zwrotu` : 'Bank: czekasz, aż ktoś poprosi o pożyczkę'; } }
  $('time').textContent = fmtT(S.time);
  fitStats();
  { const w = S.wc, e = $('wcT'); e.querySelector('b').textContent = fmtT(Math.max(0, w.next - S.time)); const act = [w.ban > S.time && 'zakaz atomu', w.truce > S.time && 'rozejm', w.boom > S.time && 'boom', w.embT > S.time && 'embargo'].filter(Boolean); e.classList.toggle('act', !!act.length); e.title = 'Rada Świata zbierze się za ' + fmtT(Math.max(0, w.next - S.time)) + (act.length ? '. Obowiązuje: ' + act.join(', ') : ''); }
  const dc = clamp(5 - Math.floor(S.tension / 20), 1, 5), dcol = ['', '#ff4d4d', '#ff8a3d', '#f0c23a', '#7fc4b8', '#8fa0ad'][dc];
  const de = $('defcon'); if (de.dataset.v !== String(dc)) { de.dataset.v = dc; de.innerHTML = `<i></i><span class="dl">DEFCON</span> ${dc}`; de.style.color = dcol; }
  syncTools();
  // ataki gracza i na gracza
  const mine = S.attacks.filter(k => k.a === S.pid), inc = S.attacks.filter(k => k.t === S.pid);
  const myBoats = S.boats.filter(b => b.a === S.pid);
  const sig = mine.map(k => k.id).join() + '|' + inc.map(k => k.id).join() + '|' + myBoats.length;
  if (sig !== lastSig) {
    lastSig = sig;
    const chip = (k, isIn) => { const o = isIn ? S.nat[k.a] : (k.t ? S.nat[k.t] : null); return `<div class="chip${isIn ? ' in' : ''}">${isIn ? svgI('warn', 'sm') : ''}<i style="background:${o ? o.col : '#8a8f7a'}"></i>${o ? esc(o.name) : 'Ziemia niczyja'}<b data-k="${k.id}">${fmt(k.troops)}</b>${isIn ? '' : `<button data-rt="${k.id}" title="Odwrót (traci 30% oddziałów)" aria-label="Odwrót">${svgI('retreat')}</button>`}</div>`; };
    const boats = myBoats.map((b, j) => `<div class="chip">${svgI('boat', 'sm')}<b data-bt="${j}">${fmt(b.troops)}</b></div>`).join('');
    $('atks').innerHTML = mine.map(k => chip(k, false)).join('') + boats + inc.map(k => chip(k, true)).join('');
    layoutBar();
  } else {
    for (const k of [...mine, ...inc]) { const e = $('atks').querySelector(`[data-k="${k.id}"]`); if (e) e.textContent = fmt(k.troops); }
    myBoats.forEach((b, j) => { const e = $('atks').querySelector(`[data-bt="${j}"]`); if (e) e.textContent = fmt(b.troops); });
  }
}
function rankHud() {
  if (!S || S.phase !== 'play') return;
  const fo = fogOn(), list = S.nat.filter(n => n && (n.alive || n.isP)).sort((a, b) => fo ? (fogKnown(b.id) - fogKnown(a.id)) || (fogKnown(a.id) ? b.cells - a.cells : a.name.localeCompare(b.name)) : b.cells - a.cells || b.troops - a.troops);
  const show = list.slice(0, innerWidth < 900 ? 8 : 10);
  const me = list.findIndex(n => n.id === S.pid);
  if (me >= show.length) show.push(list[me]);
  if (MP.on) for (const n of list) if (n.isP && !show.includes(n)) show.push(n); // w MP zawsze widać wszystkich graczy
  $('rankL').innerHTML = show.map(n => {
    const me1 = n.id === S.pid, pos = fo && !fogKnown(n.id) ? '–' : list.indexOf(n) + 1, vs = !me1 && isVassal(n.id), al = !me1 && !vs && isAllied(S.pid, n.id), sa = !me1 && (sancOn(n.id, S.pid) || sancOn(S.pid, n.id));
    return `<li data-n="${n.id}" class="${n.id === S.pid ? 'me' : n.isP ? 'hum' : ''}${n.alive ? '' : ' dead'}"><span class="r">${pos}</span><i style="background:${n.col}"></i><span>${n.isP && n.id !== S.pid ? svgI('user', 'sm') : ''}${esc(n.name)}</span><span class="fl">${loanOf(n.id) ? `<em class="dbt" title="Twój dłużnik: odda ${fmt(loanOf(n.id).owe)}">${svgI('dollar')}</em>` : ''}${vs ? `<em title="Wasal: ${esc(P().name)}">${svgI('crown')}wasal</em>` : n.vas && !n.isP ? `<em style="color:${light(S.nat[n.vas].col, .45)}" title="Wasal: ${esc(S.nat[n.vas].name)}">${svgI('crown')}</em>` : ''}${al ? svgI('ally', 'al') : ''}${sa ? svgI('sanction', 'sa') : ''}</span><span class="t">${fo && !fogKnown(n.id) ? '?' : (n.cells / S.land * 100).toFixed(1).replace('.', ',') + '%'}</span></li>`;
  }).join('');
}
let dipSig = '', ordOpen = 0;
function renderDip() {
  if (REM()) return;
  const id = S.sel, el = $('dip');
  if (!id || !S.nat[id]) { el.hidden = true; dipSig = ''; $('rank').hidden = false; return; }
  const n = S.nat[id], p = P(), me = id === S.pid;
  const r = me ? 0 : rel(S.pid, id);
  const rl = r < -60 ? 'Wrogie' : r < -20 ? 'Napięte' : r < 20 ? 'Neutralne' : r < 60 ? 'Przyjazne' : 'Bardzo przyjazne';
  const al = isAllied(S.pid, id), myS = sancOn(S.pid, id), theirS = sancOn(id, S.pid);
  const flags = [];
  if (!n.alive) flags.push(`<span class="r">${svgI('skull')}Nie istnieje</span>`);
  const vs = isVassal(id), bv = n.vas && !vs ? S.nat[n.vas] : null;
  if (vs) flags.push(`<span class="y">${svgI('crown')}Twój wasal</span>`);
  else if (bv) flags.push(`<span style="color:${light(bv.col, .45)}">${svgI('crown')}Wasal: ${esc(bv.name)}</span>`);
  if (!vs && al) flags.push(`<span class="g">${svgI('ally')}${bv ? 'Blok twojego sojusznika' : 'Sojusznik'}</span>`);
  if (!me && hasEmb(S.pid, id)) flags.push(`<span class="g">${svgI('embassy')}Twoja ambasada</span>`);
  if (!me && hasEmb(id, S.pid)) flags.push(`<span>${svgI('embassy')}Ma u ciebie ambasadę</span>`);
  if (myS) flags.push(`<span class="r">${svgI('sanction')}Objęte twoimi sankcjami</span>`);
  if (theirS) flags.push(`<span class="r">${svgI('sanction')}Sankcjonuje cię</span>`);
  if (n.sancBy && !me) flags.push(`<span>${svgI('sanction')}Pod sankcjami: ${n.sancBy}</span>`);
  if (isCust(id)) flags.push(`<span class="y">${svgI('bolt')}Kupuje twój prąd: ${fmt(pwPrice(n))}/s${pwHostile(id) ? ' (2×)' : ''} · zależność ${Math.round(pwDep(n) * 100)}%</span>`);
  { const l = loanOf(id); if (l) flags.push(`<span class="y">${svgI('bank')}Dłużnik: odda ${fmt(l.owe)} (pożyczył ${fmt(l.amt)})</span>`); }
  if (n.wonN) flags.push(`<span style="color:${WON_COL}">${svgI('gem')}Cud świata ×${n.wonN}: +${n.wonN * 20}% złota</span>`);
  if (isCust(id) && n.pwOff) flags.push(`<span class="r">${svgI('bolt')}Nie stać go na prąd: miasta stoją, dochód −50%</span>`);
  if (blackout(n)) flags.push(`<span class="r">${svgI('bolt')}Blackout: ${Math.ceil(n.blackT - S.time)} s</span>`);
  if (n.nukes) flags.push(`<span class="r">${svgI('nuke')}Użyło atomu ×${n.nukes}</span>`);
  if (n.cnt.silo) flags.push(`<span>${svgI('silo')}Silosy: ${n.cnt.silo}</span>`);
  if (n.cnt.sam) flags.push(`<span>${svgI('sam')}Tarcze: ${n.cnt.sam}</span>`);
  const allies = []; for (let m = 1; m < S.NN; m++) if (m !== id && S.ally[id * S.NN + m] && S.nat[m].alive) allies.push(esc(S.nat[m].name));
  const vlist = vassalsOf(id).map(v => esc(v.name));
  const canAct = !me && n.alive && p.alive;
  const canOrd = canAct && al && !bv && !n.isP, oT = canOrd && ordOpen === id ? orderTargets(n) : [], oSig = n.ord ? n.ord.k + n.ord.t : '';
  const sig = [id, hasEmb(S.pid, id), hasEmb(id, S.pid), isCust(id), !!n.pwOff, n.wonN || 0, S.bank.loans.map(l => l.id + ':' + Math.ceil(Math.max(0, l.t + LOAN_WAIT - S.time) / (id === S.pid || l.id === id ? 1 : 1e9)) + ':' + Math.round(S.nat[l.id].gold / 200)).join(), blackout(n), Math.round(pwDep(n) * 10), JSON.stringify(n.herb), n.alive, al, vs, myS, theirS, canAct, flags.join(''), allies.join(), vlist.join(), ordOpen === id, oSig, oT.map(q => q.m + (q.land ? 'l' : 's')).join()].join('|');
  if (sig !== dipSig) {
    dipSig = sig;
    const acts = me && p.alive ? `${S.bank.loans.length ? `<div class="loans full"><div class="oh">Pożyczki (${S.bank.loans.length}/${loanCap()})</div>${S.bank.loans.map(l => `<div class="loan"><i style="background:${S.nat[l.id].col}"></i><span><b>${esc(S.nat[l.id].name)}</b><small>odda ${fmt(l.owe)} · ma ${fmt(S.nat[l.id].gold)}</small></span><button class="ob" data-act="dem" data-t="${l.id}" ${loanErr(l) ? 'disabled' : ''}>${loanErr(l) ? Math.ceil(l.t + LOAN_WAIT - S.time) + ' s' : 'Zażądaj zwrotu'}</button></div>`).join('')}</div>` : ''}<button class="ab full" data-act="herb">${svgHerb(n.herb, n.col, 'sm')}Zmień herb</button>` : !canAct ? '' : `
    ${canOrd ? `<button class="ab gold full" data-act="ord" aria-expanded="${ordOpen === id}">${svgI('order')}<span><b>Rozkaz</b><small id="dOrd"></small></span></button>` : ''}
    ${canOrd && ordOpen === id ? `<div class="ords full">
      <div class="oh">Atakuj</div>
      ${oT.map(q => `<button class="ob" data-act="o-atk" data-t="${q.m}"><i style="background:${S.nat[q.m].col}"></i><span>${esc(S.nat[q.m].name)}</span>${q.land ? '' : svgI('boat', 'sm')}</button>`).join('')}
      <button class="ob full" data-act="o-map">${svgI('eye', 'sm')}<span>Wskaż na mapie</span></button>
      <div class="oh">Inne</div>
      <button class="ob" data-act="o-def">${svgI('fort', 'sm')}<span>Broń się</span></button>
      <button class="ob" data-act="o-free">${svgI(vs ? 'crown' : 'troops', 'sm')}<span>${vs ? 'Idź za mną' : 'Wolna ręka'}</span></button></div>` : ''}
    ${vs ? `<button class="ab gold full" data-act="anx">${svgI('annex')}<span><b>Wciel do państwa</b><small id="dAnx"></small></span></button>
    <button class="ab red full" data-act="atk">${svgI('attack')}<span><b>Zajmij siłą</b><small id="dAtk"></small></span></button>` : ''}
    ${al ? '' : `<button class="ab red full" data-act="atk">${svgI('attack')}<span id="dAtk"></span></button>
    <button class="ab gold full" data-act="cap">${svgI('crown')}<span><b>Zażądaj kapitulacji</b><small id="dCap"></small></span></button>`}
    ${vs || bv || (n.isP && al && MP.on && MP.mode === 'coop') ? '' : `<button class="ab" data-act="ally">${svgI(al ? 'unally' : 'ally')}${al ? 'Zerwij sojusz' : 'Zaproponuj sojusz'}</button>`}
    ${al ? '' : `<button class="ab" data-act="sanc">${svgI('sanction')}${myS ? 'Znieś sankcje' : 'Nałóż sankcje'}</button>`}
    <button class="ab" data-act="aid">${svgI('aid')}<span id="dAid"></span></button>
    <button class="ab" data-act="cam">${svgI('eye')}Pokaż na mapie</button>
    ${al ? '' : `<button class="ab full" data-act="spy">${svgI('spy')}<span id="dSpy"></span></button>`}
    ${bv && !me ? `<button class="ab gold full" data-act="bribe">${svgI('crown')}<span><b>Przekup wasala</b><small id="dBribe"></small></span></button>` : ''}
    ${vs || hasEmb(S.pid, id) || (n.isP && MP.on && MP.mode === 'coop') ? '' : `<button class="ab gold full" data-act="emb">${svgI('embassy')}<span><b>Otwórz ambasadę</b><small id="dEmb"></small></span></button>`}
    ${al || (n.isP && MP.on && MP.mode === 'coop') ? '' : `<button class="ab full" data-act="prop">${svgI('prop')}<span id="dProp"></span></button>`}
    ${vs ? `<button class="ab" data-act="rel">${svgI('release')}Uwolnij</button>` : ''}
    ${loanOf(id) ? `<button class="ab gold full" data-act="dem" ${loanErr(loanOf(id)) ? 'disabled' : ''}>${svgI('bank')}<span><b>Zażądaj zwrotu ${fmt(loanOf(id).owe)}</b><small>${loanErr(loanOf(id)) || `Ma ${fmt(n.gold)} złota. ${n.gold >= loanOf(id).owe ? 'Spłaci dług' : 'Nie spłaci: odda połowę ziemi z budynkami'}`}</small></span></button>` : ''}
    ${isCust(id) ? `<button class="ab red full" data-act="cut">${svgI('bolt')}<span><b>Odetnij prąd</b><small>Blackout na ${Math.round(30 + 60 * pwDep(n))} s: dochód −50%, słabsza obrona</small></span></button>` : ''}`;
    el.innerHTML = `<header><i class="hb">${svgHerb(n.herb, n.col)}</i><div><b>${esc(n.name)}</b><small>${me ? 'Twoje państwo' : n.isP ? `Gracz · ${MP.on && MP.mode === 'coop' ? 'twoja drużyna' : 'rywal'}` : `${n.gov} · ${PERS[n.pers].n}`}${allies.length ? ` · sojusze: ${allies.join(', ')}` : ''}${vlist.length ? ` · wasale: ${vlist.join(', ')}` : ''}</small></div><button class="x" data-act="x" aria-label="Zamknij">${svgI('close')}</button></header>
    <div class="kv"><div><span>Wojsko</span><b id="dT"></b></div><div><span>Terytorium</span><b id="dL"></b></div><div><span>Miasta / fabryki</span><b id="dCF"></b></div><div><span>${vs ? 'Danina dla ciebie' : 'Dochód'}</span><b id="dI"></b></div></div>
    ${me ? '' : `<div class="relw"><div class="rell"><span>${vs ? 'Lojalność' : 'Relacje z tobą'}</span><b id="dRelT"></b></div><div class="relbar"><i id="dRel"></i></div></div>`}
    <div class="flags">${flags.join('')}</div><div class="acts">${acts}</div>`;
  }
  const hid = !fogKnown(id); // mgła wojny: dane tylko z ambasady, od szpiega albo sojusznika
  $('dT').textContent = hid ? '?' : fmt(n.troops);
  $('dL').textContent = hid ? '?' : (n.cells / S.land * 100).toFixed(1).replace('.', ',') + '%';
  $('dCF').textContent = hid ? '?' : n.cnt.city + ' / ' + n.cnt.factory;
  $('dI').textContent = hid ? '?' : (vs ? '+' + fmt(n.trib) : fmt(n.income)) + '/s';
  if (vs) { $('dRelT').textContent = `${Math.round(n.loy)}%${n.loy < 30 ? ' (grozi buntem)' : ''}`; $('dRel').style.left = n.loy + '%'; }
  else if (!me) { $('dRelT').textContent = `${rl} (${Math.round(r)})`; $('dRel').style.left = (r + 100) / 2 + '%'; }
  if ($('dOrd')) { const o = n.ord; $('dOrd').textContent = !o ? (vs ? 'Idzie za tobą: atakuje twoich wrogów' : 'Brak: robi, co chce') : `${o.k === 'atk' ? 'Atak na ' + S.nat[o.t].name : 'Broni się'} · ${Math.max(0, Math.ceil(o.end - S.time))} s`; }
  if ($('dAnx')) { const e = annexErr(n); $('dAnx').textContent = e || `Gotowe, koszt ${fmt(annexCost(n))} złota`; $('dAnx').closest('button').classList.toggle('ready', !e); }
  if ($('dCap')) { const c = surrenderInfo(id); $('dCap').textContent = n.demCd > S.time ? `Kolejne żądanie za ${Math.ceil(n.demCd - S.time)} s` : c.txt; $('dCap').closest('button').classList.toggle('ready', c.ok && n.demCd <= S.time); }
  if (canAct && $('dBribe')) { const e = bribeErr(id), b = n.vas && n.vas !== S.pid ? bribeInfo(id) : null; $('dBribe').textContent = e && !/kosztuje/.test(e) ? e : b ? `${fmt(b.cost)} złota · szansa ${Math.round(b.pr * 100)}% · lojalność ${Math.round(n.loy)}%` : ''; $('dBribe').closest('button').classList.toggle('ready', !e); }
  if (canAct && $('dEmb')) { const e = embErr(S.pid, id); $('dEmb').textContent = e && !/kosztuje/.test(e) ? e : `${fmt(embCost(S.pid))} złota · lepsze relacje, poparcie i szansa na sojusz`; $('dEmb').closest('button').classList.toggle('ready', !e); }
  if (canAct && $('dProp')) { const pr = propOf(n, S.pid), mo = moraleOf(n), cd = (p.propCd || 0) - S.time; $('dProp').textContent = `Propaganda (${fmt(WPN.prop.c)})${S.adj[S.pid * S.NN + id] > 0 ? ` · poparcie ${Math.round(pr)}%` : ' · brak granicy'} · morale ${moraleWord(mo)}${cd > 0 ? ` · ${Math.ceil(cd)} s` : ''}`; }
  if (canAct && $('dSpy')) { const c = spiesIn(id); $('dSpy').textContent = `Wyślij szpiega (${fmt(SPY_C)} złota)${c ? ` · działa: ${c}/${SPY_MAX}` : ''}`; }
  if (canAct) { const ratio = +$('ratio').value; if ($('dAtk')) $('dAtk').textContent = vs ? `Wyślij ${ratio}% (${fmt(p.troops * ratio / 100)}). Wasal się nie broni` : `Atakuj (${ratio}% · ${fmt(p.troops * ratio / 100)})`; $('dAid').textContent = `Pomoc: ${fmt(p.gold * .25)} złota`; }
  el.hidden = false; $('rank').hidden = true;
}
$('dip').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled || !S) return;
  const id = S.sel, n = S.nat[id], act = b.dataset.act; if (!n) return;
  if (act === 'x') { closeDip(); return; }
  if (act === 'herb') { openHerb(); return; }
  if (act === 'cut' || act === 'dem') { dipAct(act, id, b.dataset.t ? +b.dataset.t : 0); dipSig = ''; renderDip(); return; }
  sfx('click');
  if (act === 'ord') ordOpen = ordOpen === id ? 0 : id;
  else if (act === 'o-atk') { dipAct(act, id, +b.dataset.t); ordOpen = 0; }
  else if (act === 'o-def' || act === 'o-free') { dipAct(act, id); ordOpen = 0; }
  else if (['atk', 'ally', 'sanc', 'aid', 'spy', 'cap', 'anx', 'rel'].includes(act)) dipAct(act, id, 0, +$('ratio').value);
  else if (act === 'prop' || act === 'emb' || act === 'bribe') { const e = dipAct(act, id); if (e) hint(e, true); else if (act === 'emb') dipSig = ''; }
  else if (act === 'o-map') { ordOpen = 0; S.mode = { k: 'o', t: id }; syncTools(); closeDip(); hint(`Rozkaz dla ${n.name}: kliknij państwo, które ma zaatakować`, false, 9000); return; }
  else if (act === 'cam') { cam.x = n.lx; cam.y = n.ly; cam.z = Math.max(cam.z, cam.fit * 2); clampCam(); }
  renderDip();
});
function dipAct(act, id, t, ratio) { // wszystko, co zmienia świat (u klienta idzie do gospodarza)
  const n = S.nat[id]; if (!n || !P().alive || id === S.pid) return;
  const team = MP.on && MP.mode === 'coop' && n.isP;
  if (act === 'cut') cutPower(id, 'cut');
  else if (act === 'dem') demandLoan(t || id);
  else if (act === 'atk') { if (team) return 'To twój sojusznik z drużyny'; playerAttackNation(id, ratio); }
  else if (act === 'ally') { if (team) return 'W trybie drużynowym sojusz między graczami jest stały'; if (isAllied(S.pid, id)) { const me = P(); breakAlly(S.pid, id, true); log(`Zrywasz sojusz z ${nm(n)}`, 'dip', 'unally', null, 8); if (n.isP) onP(id, () => log(`${nm(me)} zrywa z tobą sojusz`, 'bad', 'unally', null, 10)); } else playerPropose(id); }
  else if (act === 'sanc') { if (team) return; const v = !sancOn(S.pid, id); setSanc(S.pid, id, v); log(v ? `Nakładasz sankcje na ${nm(n)}` : `Znosisz sankcje wobec ${nm(n)}`, 'dip', 'sanction', null, 7); }
  else if (act === 'aid') sendAid(id);
  else if (act === 'spy') { if (team) return; sendSpy(id); }
  else if (act === 'emb') return openEmbassy(S.pid, id);
  else if (act === 'bribe') return bribeVassal(id);
  else if (act === 'prop') { if (team) return 'To twój sojusznik z drużyny'; return propaganda(S.pid, id, n.lx, n.ly); }
  else if (act === 'cap') demandSurrender(id);
  else if (act === 'anx') annexVassal(id);
  else if (act === 'rel') { if (n.vas === S.pid) freeVassal(n, false); }
  else if (act === 'o-atk') giveOrder(id, 'atk', t);
  else if (act === 'o-def' || act === 'o-free') giveOrder(id, act.slice(2));
}
function openDip(id) { if (!id) return; if (S.sel !== id) ordOpen = 0; S.sel = id; S.dirty = true; renderDip(); }
function closeDip() { if (REM()) return; S.sel = 0; S.dirty = true; dipSig = ''; $('dip').hidden = true; $('rank').hidden = false; }
function playerAttackNation(id, ratio = +$('ratio').value) {
  const p = P(), tr = p.troops * clamp(+ratio || 0, 1, 100) / 100;
  if (startAttack(S.pid, id, tr)) { sfx('attack'); if (isVassal(id)) hint(`Zajmujesz ziemię wasala. ${S.nat[id].name} się nie broni`); return; }
  const n = S.nat[id], best = p.cap >= 0 ? nearestCoast(id, p.cap % G.W, (p.cap / G.W) | 0) : nearestCoast(id, p.lx, p.ly);
  if (best < 0) { hint(`Brak wspólnej granicy i dostępu morskiego do ${n.name}`, true); return; }
  const e = launchBoat(S.pid, best, tr); if (e) hint(e, true); else { sfx('attack'); hint(`Desant wypłynął w stronę ${n.name}`); }
}

/* ---------------- obsługa kliknięć ---------------- */
function wonArrowAt(px, py) {
  if (!S || !(S.won && (S.won.length || S.wonPre))) return null;
  const top = 70, bot = VH - (($('bar') && $('bar').offsetHeight) || 150) - 26, z = cam.z, OX = VW / 2 - cam.x * z, OY = VH / 2 - cam.y * z;
  for (const w of [...S.won.filter(w => w.o !== S.pid), ...(S.wonPre ? [S.wonPre] : [])]) {
    const x = (w.x + .5) * z + OX, y = (w.y + .5) * z + OY; if (x > 20 && x < VW - 20 && y > top && y < bot) continue;
    const cx = VW / 2, cy = (top + bot) / 2, dx = x - cx, dy = y - cy, k = Math.min((VW / 2 - 30) / Math.abs(dx || 1e-6), ((bot - top) / 2 - 8) / Math.abs(dy || 1e-6));
    if (Math.hypot(cx + dx * k - px, cy + dy * k - py) < 20) return w;
  }
  return null;
}
function clickMap(sx, sy) {
  if (!S || !G) return;
  { const w = wonArrowAt(sx, sy); if (w) { camTo(w.x, w.y); sfx('click'); return; } }
  ac();
  const i = cellAt(sx, sy);
  if (S.phase === 'spawn') { trySpawn(i); return; }
  if (S.phase !== 'play') return;
  const p = P();
  if (!p.alive) { if (i >= 0 && S.owner[i]) openDip(S.owner[i]); return; }
  const m = S.mode;
  if (m && m.k === 'b') {
    if (i < 0) return;
    const j = snapPlace(i, S.pid, m.t);
    if (j < 0) { hint(m.t === 'port' ? 'Port musi stać na twoim wybrzeżu, z dala od innych budynków' : 'Wybierz wolne miejsce na swoim terytorium', true); return; }
    if (p.gold < bcost(p, m.t)) { hint(`Brakuje ${fmt(bcost(p, m.t) - p.gold)} złota`, true); return; }
    build(S.pid, m.t, j); sfx('build'); S.fx.push({ k: 'ping', x: j % G.W + .5, y: ((j / G.W) | 0) + .5, t: 0, dur: .6 });
    if (!keyShift) { S.mode = null; hintOff(); }
    syncTools(); return;
  }
  if (m && m.k === 'w') {
    const [mx, my] = toMap(sx, sy);
    if (mx < 0 || my < 0 || mx >= G.W || my >= G.H) return;
    if (m.t === 'fleet') { const e = orderShip(0, mx, my, +$('ratio').value); if (e) { hint(e, true); return; } sfx('attack'); if (!keyShift) { S.mode = null; hintOff(); } syncTools(); return; }
    const e = m.t === 'raid' ? fireRaid(nationNear(mx, my, clamp(14 / cam.z, 1, 5)), mx, my) : launchWeapon(S.pid, m.t, mx, my);
    if (e) { hint(e, true); return; }
    if (!keyShift) { S.mode = null; hintOff(); } syncTools(); return;
  }
  if (!m && G.isles) {
    const [mx, my] = toMap(sx, sy), r = Math.max(1.6, 14 / cam.z);
    const q = shipsOf(S.pid).sort((u, v) => Math.hypot(u.x - mx, u.y - my) - Math.hypot(v.x - mx, v.y - my))[0];
    if (q && Math.hypot(q.x - mx, q.y - my) <= r) { S.shipSel = q.id; sfx('click'); hint('Okręt wybrany: kliknij morze, aby tam patrolował, albo wrogi ląd, aby wysadził desant (siła z suwaka). Esc anuluje', false, 6000); return; }
    if (S.shipSel && i >= 0 && S.owner[i] !== S.pid) { const e = orderShip(S.shipSel, mx, my, +$('ratio').value); if (e) hint(e, true); else { sfx('click'); hintOff(); } S.shipSel = 0; return; }
    if (S.shipSel) S.shipSel = 0;
  }
  if (m && m.k === 'o') {
    const [mx, my] = toMap(sx, sy), t = nationNear(mx, my, 2), n = S.nat[m.t];
    if (!n.alive || !isAllied(S.pid, m.t)) { S.mode = null; hintOff(); return; }
    if (!t || t === S.pid || t === m.t || isAllied(m.t, t)) { hint('Wskaż wrogie państwo (Esc anuluje)', true); return; }
    S.mode = null; hintOff(); giveOrder(m.t, 'atk', t); return;
  }
  if (i < 0 || G.terr[i] < 2) return;
  if (S.owner[i] === S.pid) { hint('To twoje terytorium. Kliknij ziemię sąsiada, aby atakować.'); return; }
  S.fx.push({ k: 'ping', x: i % G.W + .5, y: ((i / G.W) | 0) + .5, t: 0, dur: .5 });
  attackCell(i, +$('ratio').value);
}
function attackCell(i, ratio) {
  const p = P(); if (!p.alive || S.phase !== 'play' || !(i >= 0 && i < G.N) || G.terr[i] < 2) return;
  const o = S.owner[i]; if (o === S.pid) return;
  if (o && !isVassal(o) && truceErr()) { hint(truceErr() + '. Możesz zajmować tylko ziemię niczyją', true); return; }
  if (o && isAllied(S.pid, o) && !isVassal(o)) { hint(`${S.nat[o].name} to ${S.nat[o].vas ? 'wasal twojego sojusznika' : 'twój sojusznik'}`, true); return; }
  const tr = p.troops * clamp(+ratio || 0, 1, 100) / 100;
  if (tr < 1) { hint('Brak wojska', true); return; }
  if (startAttack(S.pid, o, tr)) { sfx('attack'); lastSig = ''; if (isVassal(o)) hint(`Zajmujesz ziemię wasala. ${S.nat[o].name} się nie broni`); return; }
  const L = G.isles ? coastFor(i, S.pid) : coastalNear(i, S.pid, 14);
  if (L < 0) { hint('Brak wspólnej granicy, a w pobliżu celu nie ma wybrzeża', true); return; }
  const e = launchBoat(S.pid, L, tr);
  if (e) hint(e, true); else { sfx('attack'); lastSig = ''; }
}
function contextMap(sx, sy) {
  if (!S || S.phase !== 'play') return;
  const i = cellAt(sx, sy); if (i < 0) return;
  const o = S.owner[i];
  if (S.mode) { S.mode = null; hintOff(); syncTools(); return; }
  if (o && !fogSee(i)) { hint('Mgła wojny: nie wiesz, czyje to państwo', true); return; }
  if (o) { sfx('click'); openDip(o); } else closeDip();
}

/* ---------------- salwa przeciągnięciem ---------------- */
let aim = null, dragSalvo = true;
try { dragSalvo = localStorage.getItem('hegemon.drag') !== '0'; } catch (e) { }
function nationNear(mx, my, R) { // państwo pod kursorem, z małym marginesem na palec i wybrzeże
  const x0 = Math.floor(mx), y0 = Math.floor(my), at = (x, y) => (x < 0 || y < 0 || x >= G.W || y >= G.H ? 0 : S.owner[y * G.W + x]);
  const c = at(x0, y0); if (c) return c;
  let best = 0, bd = 1e9; R = Math.ceil(R);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const o = at(x0 + dx, y0 + dy), d = dx * dx + dy * dy; if (o && o !== S.pid && d <= R * R && d < bd) { bd = d; best = o; } }
  return best;
}
const canAim = i => dragSalvo && S && S.phase === 'play' && !S.mode && i >= 0 && P().alive && P().cnt.silo > 0 && S.owner[i] === S.pid;
const aimNation = a => { const [mx, my] = toMap(a.x, a.y); return nationNear(mx, my, clamp(14 / cam.z, 1, 5)); };
function aimMove(q, e) {
  if (!aim) { aim = { id: e.pointerId, mx: q.mx, my: q.my, sx: q.sx, sy: q.sy, touch: e.pointerType !== 'mouse' }; hintOff(); $('tip').hidden = true; document.body.classList.add('aiming'); }
  aim.x = e.clientX; aim.y = e.clientY;
  const o = aimNation(aim), h = o === S.pid ? 0 : o; if (h !== S.hov) { S.hov = h; S.dirty = true; }
}
function aimEnd() { aim = null; document.body.classList.remove('aiming'); if (S && S.hov) { S.hov = 0; S.dirty = true; } }
function aimFire() {
  const a = aim, o = aimNation(a), [mx, my] = toMap(a.x, a.y), onMap = document.elementFromPoint(a.x, a.y) === cv; aimEnd();
  if (!S || S.phase !== 'play' || Math.hypot(a.x - a.sx, a.y - a.sy) < 24 || !onMap) return;
  if (!o || o === S.pid) { hint(`Salwa: puść na wrogim państwie. Mapę przesuwasz ${a.touch ? 'dwoma palcami' : 'prawym przyciskiem myszy'}`, false, 3600); return; }
  const err = fireSalvo(o, mx, my); if (err) hint(err, true);
}
function aimPan(dt) { // przy krawędzi ekranu mapa jedzie sama
  const m = 34, v = 460 * dt / cam.z;
  if (aim.x < m) cam.x -= v; else if (aim.x > VW - m) cam.x += v;
  if (aim.y < m) cam.y -= v; else if (aim.y > VH - m) cam.y += v;
  clampCam();
}

/* ---------------- wejście: wskaźnik, dotyk, klawiatura ---------------- */
const ptrs = new Map(); let pinch = null, longT = 0, keyShift = false;
cv.addEventListener('pointerdown', e => {
  touchLast = e.pointerType !== 'mouse'; if (touchLast) $('tip').hidden = true;
  try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, btn: e.button, long: false, aim: e.button === 0 && canAim(cellAt(e.clientX, e.clientY)), mx: toMap(e.clientX, e.clientY)[0], my: toMap(e.clientX, e.clientY)[1] });
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z };
    for (const q of ptrs.values()) { q.moved = true; q.aim = false; } clearTimeout(longT); aimEnd();
  } else if (e.pointerType !== 'mouse') {
    clearTimeout(longT); const q = ptrs.get(e.pointerId);
    longT = setTimeout(() => { if (!q.moved) { q.long = true; contextMap(q.x, q.y); } }, 480);
  }
});
cv.addEventListener('pointermove', e => {
  mouseX = e.clientX; mouseY = e.clientY; mouseIn = true; touchLast = e.pointerType !== 'mouse';
  const q = ptrs.get(e.pointerId);
  if (q) {
    const dx = e.clientX - q.x, dy = e.clientY - q.y;
    if (!q.moved && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) > 7) { q.moved = true; clearTimeout(longT); }
    q.x = e.clientX; q.y = e.clientY;
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, [wx, wy] = toMap(mx, my);
      cam.z = clamp(pinch.z * d / pinch.d, cam.fit * .7, 48);
      cam.x = wx - (mx - VW / 2) / cam.z; cam.y = wy - (my - VH / 2) / cam.z;
      if (ptrs.size === 2) { cam.x -= dx / 2 / cam.z; cam.y -= dy / 2 / cam.z; }
      clampCam();
    } else if (q.moved && q.aim && !q.long) { if (q.aim !== 'x') aimMove(q, e); }
    else if (q.moved) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; clampCam(); }
  }
  if (e.pointerType === 'mouse' && !aim) updateHover();
});
cv.addEventListener('pointerup', e => {
  const q = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); clearTimeout(longT);
  if (ptrs.size < 2) pinch = null;
  if (aim && aim.id === e.pointerId) { aimFire(); return; }
  if (!q || q.moved || q.long) return;
  if (q.btn === 2) contextMap(e.clientX, e.clientY);
  else if (q.btn === 0) clickMap(e.clientX, e.clientY);
});
cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); pinch = null; clearTimeout(longT); aimEnd(); });
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mouseIn = false; $('tip').hidden = true; if (S && S.hov) { S.hov = 0; S.dirty = true; } } });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => {
  e.preventDefault(); if (!G) return;
  if (e.shiftKey) { stepRatio(e.deltaY > 0 ? -5 : 5); return; }
  const [wx, wy] = toMap(e.clientX, e.clientY);
  cam.z = clamp(cam.z * Math.pow(1.0015, -e.deltaY * (e.deltaMode ? 30 : 1)), cam.fit * .7, 48);
  cam.x = wx - (e.clientX - VW / 2) / cam.z; cam.y = wy - (e.clientY - VH / 2) / cam.z; clampCam();
  updateHover();
}, { passive: false });
function stepRatio(d) { const r = $('ratio'); r.value = clamp(+r.value + d, 5, 100); syncRatio(); }
function syncRatio() { const r = $('ratio'); $('ratioV').textContent = r.value + '%'; r.style.setProperty('--v', ((r.value - 5) / 95 * 100) + '%'); if (S && S.sel) renderDip(); }
function updateHover() {
  if (!S || !G || S.phase === 'menu') return;
  hoverCell = cellAt(mouseX, mouseY);
  const fogged = S.phase === 'play' && hoverCell >= 0 && !fogSee(hoverCell);
  const o = hoverCell >= 0 && G.terr[hoverCell] >= 2 && !fogged ? S.owner[hoverCell] : 0;
  if (o !== S.hov) { S.hov = o; S.dirty = true; }
  const tip = $('tip');
  if (S.phase === 'spawn' && hoverCell >= 0 && G.terr[hoverCell] >= 2 && !ptrs.size) {
    const sz = G.msz[G.mass[hoverCell]] / G.land, t = G.terr[hoverCell];
    const kind = sz > .25 ? 'Kontynent' : sz > .06 ? 'Duża wyspa' : 'Mała wyspa';
    if (G.isles) { const tk = isleTaken(G.mass[hoverCell]); tip.innerHTML = `<b>Wyspa: ${(sz * 100).toFixed(1).replace('.', ',')}% lądu</b><span class="m">${tk ? 'Zajęta, wybierz inną' : 'Wolna, możesz tu postawić stolicę'}</span>`; }
    else tip.innerHTML = `<b>${kind}: ${(sz * 100).toFixed(1).replace('.', ',')}% lądu</b><span class="m">${TNAME[t]}${S.owner[hoverCell] ? ' · zajęte' : ''}</span>`;
    tip.hidden = false; tip.style.left = Math.min(VW - tip.offsetWidth - 8, mouseX + 16) + 'px'; tip.style.top = Math.min(VH - tip.offsetHeight - 8, mouseY + 18) + 'px';
    return;
  }
  if (hoverCell < 0 || S.phase !== 'play' || ptrs.size) { tip.hidden = true; return; }
  if (fogged) { tip.innerHTML = `<b>Mgła wojny</b><span class="m">Nie wiesz, kto tu rządzi ani jak duże jest to państwo. Możesz zaatakować na ślepo albo zrobić desant</span>`; tip.hidden = false; tip.style.left = Math.min(VW - tip.offsetWidth - 8, mouseX + 16) + 'px'; tip.style.top = Math.min(VH - tip.offsetHeight - 8, mouseY + 18) + 'px'; return; }
  const t = G.terr[hoverCell];
  let h;
  if (t < 2) h = `<b>${TNAME[t]}</b>`;
  else if (!o) { const nb = S.bAt.get(hoverCell) || S.bld.find(b => !b.owner && Math.abs(b.x - hoverCell % G.W) <= 1.5 && Math.abs(b.y - ((hoverCell / G.W) | 0)) <= 1.5);
    h = (nb && !nb.owner ? `<span class="bn">${BLD[nb.type].n} bez właściciela</span><br><span class="m">Zajmij tę ziemię, a budynek będzie twój</span><br>` : '') + `<b><i style="background:#8a8f7a"></i>Ziemia niczyja</b><span class="m">${TNAME[t]}${S.rad[hoverCell] > .1 ? ' · skażenie' : ''}</span>`; }
  else {
    const n = S.nat[o];
    const extra = o === S.pid ? 'Twoje państwo' : `Relacje: ${Math.round(rel(S.pid, o))}${isVassal(o) ? ' · twój wasal' : n.vas ? ' · wasal ' + esc(S.nat[n.vas].name) : isAllied(S.pid, o) ? ' · sojusznik' : ''}`;
    let bh = '';
    const hx = hoverCell % G.W, hy = (hoverCell / G.W) | 0;
    for (const b of S.bld) if (Math.abs(b.x - hx) <= 1.5 && Math.abs(b.y - hy) <= 1.5) { bh = `<span class="bn">${BLD[b.type].n}</span> <span class="m">${BLD[b.type].d}</span><br>`; break; }
    if (!bh && S.nat[o].cap === hoverCell) bh = '<span class="bn">Stolica</span><br>';
    h = bh + `<b><i style="background:${n.col}"></i>${esc(n.name)}</b>Wojsko: ${fmt(n.troops)} · ${(n.cells / S.land * 100).toFixed(1).replace('.', ',')}%<br><span class="m">${extra} · ${TNAME[t]}</span>`;
  }
  if (t >= 2) { const hx = hoverCell % G.W, hy = (hoverCell / G.W) | 0, ww = (S.won || []).find(w => Math.abs(w.x - hx) <= 4.5 && Math.abs(w.y - hy) <= 4.5); if (ww) h = `<span class="bn" style="color:${WON_COL}">Cud świata: ${ww.name}</span> <span class="m">+20% złota dla właściciela. Liczy się pole w samym środku. Zdobądź je atakiem albo desantem</span><br>` + h; }
  if (t >= 2) { const hx = hoverCell % G.W, hy = (hoverCell / G.W) | 0, rr = (S.res || []).find(r => Math.abs(r.x - hx) <= 1.5 && Math.abs(r.y - hy) <= 1.5); if (rr) h = `<span class="bn" style="color:${RES[rr.type].col}">${RES[rr.type].n}</span> <span class="m">${RES[rr.type].d}</span><br>` + h; }
  tip.innerHTML = h; tip.hidden = false;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  tip.style.left = Math.min(VW - tw - 8, mouseX + 16) + 'px'; tip.style.top = Math.min(VH - th - 8, mouseY + 18) + 'px';
}
let codeBuf = '';
const CODE = '2137';
function unlockCheat() {
  codeBuf = ''; S.mode = null; hintOff();
  if (S.cheat) { hint('Omega jest już odblokowana (klawisz V)'); return; }
  S.cheat = true; buildTools(); syncTools(); layoutBar(); sfx('build');
  hint('Kod przyjęty: bomba Omega odblokowana (klawisz V)', false, 5000);
  log('Odblokowano tajną broń: Omega. Wskaż państwo, a zniknie z mapy.', 'good', 'omega', null, 12);
}
function askCode() {
  if (MP.on) { hint('W grze wieloosobowej kody są wyłączone', true); return; }
  if (!S || S.phase !== 'play') return;
  const c = $('code'); c.hidden = false; const i = $('codeIn'); i.value = ''; setTimeout(() => i.focus(), 30);
}
addEventListener('keydown', e => {
  keyShift = e.shiftKey;
  if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
  if (!S || !$('herbEd').hidden && e.key !== 'Escape') return;
  if (!$('council').hidden) return;
  const k = e.key.toLowerCase();
  if (!$('meet').hidden) { if (k === 'escape' && MT && !MT.res) closeMeet(); else if (k === 'escape' && MT && MT.res && !$('mtGo').disabled) closeMeet(); return; }
  if (k === 'enter' && MP.on && S.phase !== 'menu') { e.preventDefault(); openChat(); return; }
  if (/^[0-9]$/.test(k) && !MP.on) { codeBuf = (codeBuf + k).slice(-8); if (codeBuf.endsWith(CODE) && S.phase === 'play') { e.preventDefault(); unlockCheat(); return; } }
  if (k === 'escape' && !$('herbEd').hidden) { closeHerb(); return; }
  if (k === 'escape' && S && S.shipSel) { S.shipSel = 0; hintOff(); return; }
  if (k === 'escape') { if (aim) { for (const q of ptrs.values()) if (q.aim) q.aim = 'x'; aimEnd(); return; } if (!$('help').hidden) { $('help').hidden = true; return; } if (!$('techP').hidden) { $('techP').hidden = true; syncTools(); return; } if (S.mode) { S.mode = null; hintOff(); syncTools(); } else closeDip(); return; }
  if (S.phase !== 'play') return;
  if (k === ' ') { e.preventDefault(); if (!MP.on) togglePause(); return; }
  const bk = Object.keys(BLD).find(t => BLD[t].k === k); if (bk) { setMode('b', bk); return; }
  const wk = Object.keys(WPN).find(t => WPN[t].k.toLowerCase() === k && (!WPN[t].secret || S.cheat) && wpnOk(WPN[t])); if (wk) { setMode('w', wk); return; }
  if (k === 'm') { $('tMob').click(); return; }
  if (k === 'n') { $('tAuto').click(); return; }
  if (k === 't') { $('tTech').click(); return; }
  if (k === 'k') { openMeet(); return; }
  if (k === 'l') { $('bLog').click(); return; }
  if (k === 'q') { stepRatio(-5); return; } if (k === 'e') { stepRatio(5); return; }
  const pan = 60 / cam.z;
  if (k === 'w' || k === 'arrowup') cam.y -= pan; else if (k === 's' || k === 'arrowdown') cam.y += pan;
  else if (k === 'a' || k === 'arrowleft') cam.x -= pan; else if (k === 'd' || k === 'arrowright') cam.x += pan;
  else if (k === '+' || k === '=') cam.z *= 1.25; else if (k === '-') cam.z /= 1.25;
  else return;
  clampCam();
});
addEventListener('keyup', e => { keyShift = e.shiftKey; });
function togglePause() { S.paused = !S.paused; const b = $('bPause'); b.innerHTML = svgI(S.paused ? 'play' : 'pause'); b.classList.toggle('on', S.paused); hint(S.paused ? 'Pauza' : 'Gra wznowiona'); }

/* ---------------- menu ---------------- */
let previewT = 0;
function menuUI() {
  $('fName').value = CFG.name;
  $('fCol').innerHTML = PCOL.map(c => `<button type="button" data-c="${c}" style="background:${c}" aria-label="Kolor ${c}" class="${c === CFG.col ? 'on' : ''}"></button>`).join('');
  $('fCol').querySelectorAll('button').forEach(b => b.onclick = () => { CFG.col = b.dataset.c; saveCfg(); menuUI(); });
  $('fHerbI').innerHTML = svgHerb(CFG.herb, CFG.col);
  const seg = (id, obj, key, regen) => {
    $(id).innerHTML = Object.entries(obj).map(([k, v]) => `<button type="button" data-k="${k}" class="${CFG[key] === k ? 'on' : ''}">${v.n}</button>`).join('');
    $(id).querySelectorAll('button').forEach(b => b.onclick = () => { CFG[key] = b.dataset.k; saveCfg(); menuUI(); if (regen) preview(); });
  };
  seg('fGm', GMS, 'gm', true); seg('fGmMp', GMS, 'mpGm');
  $('fMapF').hidden = CFG.gm === 'isl';
  seg('fFog', FOGS, 'fog'); seg('fFogMp', FOGS, 'mpFog');
  seg('fDiff', DIFFS, 'diff'); seg('fMap', Object.fromEntries(Object.entries(MAPT).filter(([k, v]) => !v.hide)), 'map', true); seg('fSize', SIZES, 'size', true);
  $('fBots').value = CFG.bots; $('fBotsV').textContent = CFG.bots; $('fSeed').value = CFG.seed;
}
function preview() { clearTimeout(previewT); previewT = setTimeout(() => { setupMap(); blankState(); fitCam(); S.dirty = true; }, 30); }
$('fName').addEventListener('input', e => { CFG.name = e.target.value.slice(0, 22); saveCfg(); });
$('fBots').addEventListener('input', e => { CFG.bots = +e.target.value; $('fBotsV').textContent = CFG.bots; saveCfg(); });
$('fSeed').addEventListener('change', e => { const v = parseInt(e.target.value.replace(/\D/g, ''), 10); CFG.seed = clamp(v || 1, 1, 9999999); saveCfg(); menuUI(); preview(); });
$('fRoll').onclick = () => { CFG.seed = 10000 + ri(89999); saveCfg(); menuUI(); preview(); sfx('click'); };
$('go').onclick = () => { ac(); sfx('click'); CFG.name = ($('fName').value || '').trim().slice(0, 22) || 'Nowa Republika'; saveCfg(); newGame(); };
const openHelp = () => { $('help').hidden = false; };
$('mHelp').onclick = openHelp; $('bHelp').onclick = openHelp; $('helpX').onclick = () => { $('help').hidden = true; };
$('helpIcs').innerHTML = [...Object.values(BLD), ...Object.values(WPN).filter(v => !v.secret)].map(v => `<div>${svgI(v.ic)}<span><b>${v.n} · ${v.k}</b>${v.d}</span></div>`).join('') + `<div>${svgI('mobil')}<span><b>Mobilizacja · M</b>Połowa złota zamienia się w wojsko</span></div><div>${svgI('sanction')}<span><b>Sankcje</b>Każde państwo, które cię sankcjonuje, obcina twój dochód</span></div>`;
$('endNew').onclick = () => { $('end').hidden = true; if (MP.on) mpQuit(); toMenu(); };
$('endWatch').onclick = () => { $('end').hidden = true; S.watch = true; hint('Obserwujesz dalszy przebieg wojny. Kliknij państwo, aby zobaczyć szczegóły.', false, 6000); $('bar').hidden = true; };
$('ratio').addEventListener('input', syncRatio);
$('atks').addEventListener('click', e => { const b = e.target.closest('[data-rt]'); if (!b || !S) return; const k = S.attacks.find(q => q.id === +b.dataset.rt); if (k) { retreatId(k.id); sfx('click'); } lastSig = ''; });
$('bPause').onclick = () => { if (S && S.phase === 'play') togglePause(); };
document.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => { if (!S) return; S.speed = +b.dataset.sp; document.querySelectorAll('[data-sp]').forEach(q => q.classList.toggle('on', q === b)); if (S.paused) togglePause(); });
$('bSnd').onclick = () => { muted = !muted; try { localStorage.setItem('hegemon.mute', muted ? '1' : '0'); } catch (e) { } $('bSnd').innerHTML = svgI(muted ? 'mute' : 'snd'); if (!muted) { ac(); sfx('click'); } };
$('mobRank').onclick = () => $('rank').classList.toggle('open');
$('me').onclick = () => { if (S && S.phase === 'play') { const p = P(); if (p.cap >= 0) { cam.x = p.cap % G.W + .5; cam.y = ((p.cap / G.W) | 0) + .5; } openDip(S.pid); } };
$('rankL').addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (!li) return; const n = S.nat[+li.dataset.n]; if (!n) return; openDip(n.id); if (n.alive) { cam.x = n.lx; cam.y = n.ly; } });
function showEnd(win, title, text) {
  if (REM()) { mpEv('end', win, title, text); return; }
  $('techP').hidden = true;
  const p = P();
  $('endH').innerHTML = svgHerb(p.herb, p.col);
  $('endT').textContent = title; $('endT').style.color = win ? '#7fd1a8' : '#ff8a8a';
  $('endP').innerHTML = text;
  $('endS').innerHTML = [['Czas gry', fmtT(S.time)], ['Szczyt terytorium', (S.st.peak * 100).toFixed(1).replace('.', ',') + '%'], ['Pokonane państwa', S.st.kills], ['Zbudowane obiekty', S.st.built], ['Użyte głowice', S.st.nukes], ['Przetrwali rywale', S.nat.filter(n => n && n.alive && !n.isP).length]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
  $('endWatch').hidden = win; $('endNew').textContent = MP.on ? 'Wyjdź do menu' : 'Nowa gra';
  $('end').hidden = false;
  sfx(win ? 'ping' : 'alert');
}
function toMenu() {
  ordOpen = 0; aimEnd();
  $('techP').hidden = true;
  $('hud').hidden = true; $('bar').hidden = false; $('spawnHint').hidden = true; $('end').hidden = true; $('dip').hidden = true; $('log').innerHTML = ''; $('tip').hidden = true;
  CFG.seed = 10000 + ri(89999); saveCfg();
  menuUI(); setupMap(); blankState(); fitCam(); $('menu').hidden = false;
}

/* ---------------- edytor herbu ---------------- */
const inGame = () => S && (S.phase === 'play' || S.phase === 'spawn') && P();
function syncMe() { const n = inGame() ? P() : null; $('meSw').innerHTML = svgHerb(n ? n.herb : CFG.herb, n ? n.col : CFG.col); }
function openHerb() { renderHerbEd(); $('herbEd').hidden = false; sfx('click'); }
function closeHerb() { $('herbEd').hidden = true; }
function setHerb(h) {
  CFG.herb = fixHerb(h); saveCfg();
  if (inGame()) { P().herb = { ...CFG.herb }; if (MP.on) setHerbP(CFG.herb); dipSig = ''; if (S.sel) renderDip(); }
  syncMe(); if (!$('menu').hidden) $('fHerbI').innerHTML = svgHerb(CFG.herb, CFG.col); renderHerbEd();
}
function renderHerbEd() {
  const h = CFG.herb, col = inGame() ? P().col : CFG.col;
  $('hePrev').innerHTML = svgHerb(h, col); $('heName').textContent = inGame() ? P().name : (CFG.name || 'Nowa Republika');
  $('heDiv').innerHTML = Object.entries(HDIV).map(([k, v]) => `<button type="button" data-d="${k}" class="${h.d === k ? 'on' : ''}">${svgHerb({ ...h, d: k }, col)}<span>${v[0]}</span></button>`).join('');
  $('heCh').innerHTML = Object.entries(HCH).map(([k, v]) => `<button type="button" data-ch="${k}" class="${h.ch === k ? 'on' : ''}">${svgHerb({ ...h, ch: k }, col)}<span>${v[0]}</span></button>`).join('');
  const L = [['nat', 'Barwa państwa'], ...TINCT];
  for (const key of ['c1', 'c2', 'c3']) $('he' + key.toUpperCase()).innerHTML = L.map(([c, n]) => `<button type="button" data-k="${key}" data-c="${c}" title="${n}" aria-label="${n}" style="background:${c === 'nat' ? col : c}" class="${h[key] === c ? 'on' : ''}">${c === 'nat' ? svgI('star') : ''}</button>`).join('');
}
$('herbEd').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target === $('herbEd')) closeHerb(); return; }
  const h = { ...CFG.herb };
  if (b.dataset.d) h.d = b.dataset.d; else if (b.dataset.ch) h.ch = b.dataset.ch; else if (b.dataset.k) h[b.dataset.k] = b.dataset.c;
  else if (b.id === 'heRnd') Object.assign(h, randHerb(inGame() ? P().col : CFG.col));
  else if (b.id === 'heOk') { closeHerb(); sfx('click'); return; }
  else return;
  sfx('click'); setHerb(h);
});
$('fHerb').onclick = openHerb;

/* ---------------- zapis stanu przy przeładowaniu ---------------- */
function serialize() {
  if (MP.on) return { cfg: CFG };
  if (!S || S.phase !== 'play' || S.over) return { cfg: CFG };
  const own = S.owner, rl = []; let v = own[0], c = 1;
  for (let i = 1; i < own.length; i++) { if (own[i] === v) c++; else { rl.push(v, c); v = own[i]; c = 1; } }
  rl.push(v, c);
  const rad = []; for (let i = 0; i < S.rad.length; i++) if (S.rad[i] > .03) rad.push(i, Math.round(S.rad[i] * 100));
  const back = {}; for (const k of S.attacks) back[k.a] = (back[k.a] || 0) + k.troops; for (const b of S.boats) back[b.a] = (back[b.a] || 0) + b.troops;
  return {
    v: 1, cfg: CFG, time: S.time, tension: S.tension, rl, rad,
    nat: S.nat.slice(1).map(n => ({ id: n.id, name: n.name, col: n.col, isP: n.isP, pers: n.pers, gov: n.gov, alive: n.alive, troops: Math.round(n.troops + (back[n.id] || 0)), gold: Math.round(n.gold), cap: n.cap, nukes: n.nukes, lastNuke: n.lastNuke, peak: n.peak, vas: n.vas, loy: Math.round(n.loy), vasT: n.vasT || 0, ord: n.ord, herb: n.herb, blackT: n.blackT || 0, pwT: n.pwT || 0 })),
    bld: S.bld.map(b => [b.type, b.owner, b.i]), res: (S.res || []).map(r => [r.type, r.i]), nextEv: S.nextEv || 0,
    rel: Array.from(S.rel, x => Math.round(x)), base: Array.from(S.base, x => Math.round(x)), ally: Array.from(S.ally), sanc: Array.from(S.sanc), st: S.st, cheat: !!S.cheat, auto: !!S.auto, tech: S.tech, spies: S.spies || [], ships: S.ships.map(q => [q.a, r1(q.x), r1(q.y), Math.round(q.hp), Math.round(q.mhp)]), wc: S.wc, pw: { cust: S.pw.cust, cd: S.pw.cd }, loans: S.bank.loans, won: S.won, emb: S.emb, nextWon: S.nextWon, cam: [cam.x, cam.y, cam.z],
  };
}
function restore(d) {
  CFG = Object.assign(defCfg(), d.cfg || {});
  if (!d.v) return false;
  setupMap(); blankState();
  const NN = d.nat.length + 1; S.NN = NN;
  for (const q of d.nat) { const n = mkNation(q.id, q.name, q.col, q.isP, q.pers); Object.assign(n, { gov: q.gov, alive: q.alive, troops: q.troops, gold: q.gold, cap: q.cap, nukes: q.nukes, lastNuke: q.lastNuke, peak: q.peak, vas: q.vas || 0, loy: q.loy ?? 70, vasT: q.vasT || 0, ord: q.ord || null, herb: q.herb ? fixHerb(q.herb) : q.isP ? { ...CFG.herb } : randHerb(q.col), blackT: q.blackT || 0, pwT: q.pwT || 0 }); S.nat[q.id] = n; }
  for (const n of S.nat) if (n && n.vas) buildLut(n);
  let i = 0; for (let k = 0; k < d.rl.length; k += 2) { const v = d.rl[k], c = d.rl[k + 1]; for (let j = 0; j < c; j++, i++) S.owner[i] = v; }
  for (let j = 0; j < S.owner.length; j++) if (S.owner[j]) S.nat[S.owner[j]].cells++;
  for (let k = 0; k < d.rad.length; k += 2) { S.rad[d.rad[k]] = d.rad[k + 1] / 100; S.radAny = true; }
  S.res = (d.res || []).map(([type, i]) => ({ type, i, x: i % G.W, y: (i / G.W) | 0 })); S.nextEv = d.nextEv || S.time + 120;
  for (const [type, owner, ci] of d.bld) { const b = { type, owner, i: ci, x: ci % G.W, y: (ci / G.W) | 0, cd: 0, t: 0 }; S.bld.push(b); S.bAt.set(ci, b); }
  S.adj = new Float32Array(NN * NN); S.coast = new Float32Array(NN);
  S.rel = Float32Array.from(d.rel); S.base = Float32Array.from(d.base); S.ally = Uint8Array.from(d.ally); S.sanc = Uint8Array.from(d.sanc);
  S.time = d.time; S.tension = d.tension; S.st = d.st; S.cheat = !!d.cheat; S.auto = !!d.auto; S.tech = Object.assign({ army: 0, econ: 0, def: 0, log: 0, nav: 0 }, d.tech || {}); S.spies = d.spies || []; S.emb = d.emb || []; S.ships = (d.ships || []).map(([a, x, y, hp, mhp]) => ({ id: ++S.shipId, a, x, y, hp, mhp, h: 0, st: 'hold', path: null, pos: 0, tx: x, ty: y, fx: null })); S.wc = Object.assign(newWc(), d.wc || { next: d.time + 60 }); S.pw = { cust: (d.pw && d.pw.cust) || [], cd: d.time + 20, req: null }; for (const id of S.pw.cust) if (S.nat[id]) S.nat[id].pwOn = true; $('pwReq').hidden = true; S.bank = { loans: (d.loans || []).filter(l => S.nat[l.id]), cd: d.time + 30, req: null }; S.won = d.won || []; S.wonPre = null; S.nextWon = d.nextWon ?? Math.max(d.time + 60, WON_T); S.phase = 'play'; buildTools();
  recount(); passes(); calcSanctions(); S.dirty = true;
  [cam.x, cam.y, cam.z] = d.cam;
  $('menu').hidden = true; $('hud').hidden = false;
  log('Gra przywrócona po aktualizacji', 'good', 'shield', null, 6);
  return true;
}

/* ---------------- pętla główna ---------------- */
let last = performance.now(), acc = 0, hudT = 0, rankT = 0, dipT = 0;
function frame(now) {
  const dt = Math.min(.25, (now - last) / 1000); last = now;
  try {
    if (MP.c) mpClientFrame(dt);
    else if (MP.h) { /* świat liczy pętla gospodarza (startHostLoop) */ }
    else if (S && S.phase === 'play' && !S.paused) {
      acc += dt * S.speed; let n = 0;
      while (acc >= TICK && n < 16) { tick(TICK); acc -= TICK; n++; }
      if (n >= 16) acc = 0;
    }
    if (S && G && S.phase === 'play') fogFrame();
    if (S && S.dirty && G) { renderMap(); S.dirty = false; }
    if (aim) aimPan(dt);
    if (S) draw(now / 1000, dt);
    if (now - hudT > 200) { hudT = now; hud(); if (mouseIn && !touchLast && !aim) updateHover(); }
    if (now - rankT > 1000) { rankT = now; rankHud(); if (MP.on) mpSecondUI(); }
    if (S && S.sel && now - dipT > 700) { dipT = now; renderDip(); }
  } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
function tick(dt) {
  S.time += dt;
  economy(dt);
  for (let j = S.attacks.length - 1; j >= 0; j--) if (S.attacks[j]) stepAttack(S.attacks[j], j);
  stepBoats(dt); stepShips(dt); if (S.salvoQ.length) stepSalvo(); stepMissiles(dt); if (S.planes.length) stepPlanes(dt);
  if (S.bDirty) recount();
  S.t5 += dt; if (S.t5 >= .5) { S.t5 -= .5; passes(); }
  S.t1 += dt; if (S.t1 >= 1) { S.t1 -= 1; second(); }
  const th = DIFFS[CFG.diff].th;
  for (let k = 2; k < S.NN; k++) {
    const n = S.nat[k]; if (!n.alive || n.isP) continue;
    if (S.time >= n.nextThink) { n.nextThink = S.time + th * (.7 + rnd() * .6); botThink(n); if (G.isles && rnd() < .4) botNavy(n); }
    if (S.time >= n.nextDip) { n.nextDip = S.time + 3 + rnd() * 2; botDip(n); }
  }
}

/* ---------------- start ---------------- */
document.querySelectorAll('[data-ic]').forEach(e => { if (e.tagName === 'SPAN') e.outerHTML = svgI(e.dataset.ic); else e.innerHTML = svgI(e.dataset.ic); });
$('bSnd').innerHTML = svgI(muted ? 'mute' : 'snd');
$('tools').addEventListener('wheel', e => { const t = $('tools'); if (t.scrollWidth > t.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { t.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
$('techL').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b && !b.disabled) buyTech(b.dataset.t); });
$('techX').onclick = () => { $('techP').hidden = true; syncTools(); };
let logOff = false; try { logOff = localStorage.getItem('hegemon.nolog') === '1'; } catch (e) { }
const syncLog = () => { document.body.classList.toggle('nolog', logOff); $('bLog').classList.toggle('off', logOff); $('bLog').title = logOff ? 'Pokaż wiadomości (L)' : 'Ukryj wiadomości (L)'; };
$('bLog').innerHTML = svgI('msgs'); syncLog();
$('bLog').onclick = () => { logOff = !logOff; try { localStorage.setItem('hegemon.nolog', logOff ? '1' : '0'); } catch (e) { } syncLog(); hint(logOff ? 'Wiadomości ukryte (zostają tylko propozycje sojuszu)' : 'Wiadomości włączone'); };
const syncDrag = () => { $('bDrag').innerHTML = `${svgI(dragSalvo ? 'salvo' : 'hand')}<span>Przeciąganie: ${dragSalvo ? 'salwa' : 'mapa'}</span>`; $('bDrag').classList.toggle('off', !dragSalvo); $('bDrag').title = dragSalvo ? 'Przeciąganie ze swojej ziemi: salwa rakiet. Kliknij, aby zawsze przesuwało mapę' : 'Przeciąganie: przesuwa mapę. Kliknij, aby ze swojej ziemi odpalało salwę'; };
syncDrag();
$('bDrag').onclick = () => { dragSalvo = !dragSalvo; try { localStorage.setItem('hegemon.drag', dragSalvo ? '1' : '0'); } catch (e) { } syncDrag(); hint(dragSalvo ? 'Przeciągnięcie ze swojej ziemi na wroga odpala salwę (potrzebny silos)' : 'Przeciąganie tylko przesuwa mapę. Salwa dalej działa z przycisku', false, 4500); };
buildTools();
{ // kod na telefonie: 5 szybkich stuknięć w zegar
  let taps = [];
  $('time').addEventListener('click', () => { const t = performance.now(); taps = taps.filter(x => t - x < 2500); taps.push(t); if (taps.length >= 5) { taps = []; askCode(); } });
  const sub = () => { const v = $('codeIn').value.trim(); $('code').hidden = true; if (v === CODE) unlockCheat(); else if (v) hint('Nieprawidłowy kod', true); };
  $('codeOk').onclick = sub; $('codeX').onclick = () => { $('code').hidden = true; };
  $('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') sub(); if (e.key === 'Escape') $('code').hidden = true; e.stopPropagation(); });
}
addEventListener('resize', resize);
if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--statH', $('stats').offsetHeight + 'px')).observe($('stats'));
function boot(data) {
  CFG = loadCfg();
  resize();
  let ok = false;
  try { if (data && data.v) ok = restore(data); } catch (e) { console.error(e); ok = false; }
  if (!ok) { if (data && data.cfg) CFG = Object.assign(defCfg(), data.cfg); menuUI(); setupMap(); blankState(); fitCam(); $('menu').hidden = false; }
  $('meName').textContent = CFG.name; syncMe();
  syncRatio();
  requestAnimationFrame(frame);
}
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) { try { hot.snapshot(() => serialize()); } catch (e) { } }
if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data ? hot.data : {});
if (document.fonts && document.fonts.load) document.fonts.load('600 16px "Barlow Semi Condensed"').then(() => { }).catch(() => { });


/* =========================================================
   GRA WIELOOSOBOWA
   Gospodarz liczy cały świat (boty, ataki, gospodarkę) i co 0,1 s
   wysyła zmiany. Pozostali gracze tylko rysują i wysyłają rozkazy.
   ========================================================= */
const PROTO = 5, MP_MAXB = 16, MP_SPAWN = 25;
const modeStr = () => MP.mode + (MP.isl ? 'i' : '') + (MP.fog ? 'f' : '');
function setModeStr(x) { x = String(x || 'coop'); MP.fog = x.endsWith('f'); if (MP.fog) x = x.slice(0, -1); MP.isl = x.endsWith('i'); if (MP.isl) x = x.slice(0, -1); MP.mode = x === 'ffa' ? 'ffa' : 'coop'; }
const modeName = () => (MP.mode === 'coop' ? 'Razem przeciw botom' : 'Każdy na każdego') + (MP.isl ? ' · wyspy' : '') + (MP.fog ? ' · mgła wojny' : '');
const MPQ = { map: 'cont', size: 'm', bots: 10, diff: 'norm' };
const N_SKIP = new Set(['rgb', 'bb', 'forts', 'cities', 'cnt', 'lx', 'ly', 'lr', 'dx', 'dy', 'dr', 'nextThink', 'nextDip', 'L', 'B', 'H', 'offerCd', 'pending', 'seaCd', 'pend']);
const BT = Object.keys(BLD);
const MP_DUMMY = { remove() { }, classList: { add() { }, remove() { }, contains() { return false; } }, dataset: {}, isConnected: false };
const MP_ERR = {
  offline: 'Brak połączenia z internetem.',
  noapi: 'Tu nie działa serwer gry wieloosobowej. Zagraj na stronie wdrożonej na Vercel albo uruchom lokalnie: npm run dev.',
  nokv: 'Serwer nie ma bazy do dobierania graczy. Dodaj Upstash Redis w zakładce Storage projektu na Vercel i wdroż ponownie.',
  server: 'Serwer gry nie odpowiada. Spróbuj za chwilę.',
  none: 'Nie ma pokoju o takim kodzie.',
  closed: 'W tym pokoju gra już trwa.',
  full: 'Pokój jest pełny: grają już 4 osoby.',
  busy: 'Nie udało się dołączyć do gry. Spróbuj jeszcze raz.',
  timeout: 'Gospodarz pokoju nie odpowiedział.',
  p2p: 'Nie udało się połączyć z drugim graczem: sieć blokuje bezpośrednie połączenie. Spróbuj innej sieci albo dodaj serwer TURN.',
  ver: 'Gospodarz ma inną wersję gry. Odświeżcie obaj stronę.',
  gone: 'Pokój wygasł.',
};

/* ---------- interfejs zdalnego gracza (gospodarz zbiera, klient wyświetla) ---------- */
function mpEv(...a) { const id = S.pid; let L = MP.ev.get(id); if (!L) MP.ev.set(id, (L = [])); if (L.length < 300) L.push(a); }
function mpLog(html, cls, ic, acts, ttl, onExpire) {
  const pid = S.pid; let A = null, g = 0;
  if (acts) {
    g = ++MP.cbN; const t = performance.now();
    A = acts.map(([label, c, fn]) => { if (fn && fn.ui) return [label, c, fn.ui]; const k = ++MP.cbN; MP.cbs.set(k, { pid, fn, g, t }); return [label, c, k]; });
    if (onExpire) MP.cbs.set('x' + g, { pid, fn: onExpire, g, t });
  }
  mpEv('log', html, cls, ic, A, ttl, g);
  return MP_DUMMY;
}
function mpRunCb(nid, k, expire) {
  const e = MP.cbs.get(expire ? 'x' + k : k); if (!e || e.pid !== nid) return;
  for (const [key, q] of MP.cbs) if (q.g === e.g) MP.cbs.delete(key);
  if (S.nat[nid] && S.nat[nid].isP) asP(nid, () => { try { e.fn(); } catch (err) { console.error(err); } });
}
function mpSend(m) { if (MP.c) HNet.send('host', m); }

/* ---------- rozkazy klienta ---------- */
function chat(t) {
  t = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 140); if (!t) return;
  const n = P(), now = performance.now(); if (n._chat && now - n._chat < 700) return; n._chat = now;
  logAll(`<b style="color:${light(n.col, .4)}">${esc(n.name)}</b>: ${esc(t)}`, 'chat', 'chat', null, 16);
}
function wcVote(j) { const ss = S.wc.sess; if (!ss || ss.res || !P().alive) return; ss.votes[S.pid] = j >= 0 && j < ss.opts.length ? j : -1; mpCouncilEarly(); }
function wcBuy(j) {
  const ss = S.wc.sess; if (!ss || ss.res || !P().alive) return;
  const b = ss.buys[S.pid] || 0, q = WC_BUY[j]; if (j !== b || !q) return;
  if (P().gold < q[0]) return `Brakuje ${fmt(q[0] - P().gold)} złota`;
  P().gold -= q[0]; ss.buys[S.pid] = b + 1;
}
const num = v => (Number.isFinite(+v) ? +v : 0);
const HCMD = {
  trySpawn: i => mpSpawn(num(i) | 0),
  attackCell: (i, r) => attackCell(num(i) | 0, num(r)),
  build: (_, t, i) => {
    const p = P(); i = num(i) | 0; if (!BLD[t] || !p.alive || S.phase !== 'play') return;
    if (snapPlace(i, S.pid, t) !== i) return 'Wybierz wolne miejsce na swoim terytorium';
    if (p.gold < bcost(p, t)) return `Brakuje ${fmt(bcost(p, t) - p.gold)} złota`;
    build(S.pid, t, i);
  },
  launchWeapon: (_, t, x, y) => (WPN[t] && !WPN[t].secret && t !== 'raid' && P().alive ? launchWeapon(S.pid, t, num(x), num(y)) : null),
  fireSalvo: (o, x, y) => (P().alive ? fireSalvo(num(o) | 0, num(x), num(y)) : null),
  fireRaid: (o, x, y) => (P().alive ? fireRaid(num(o) | 0, num(x), num(y)) : null),
  giveOrder: (id, k, t) => giveOrder(num(id) | 0, ['atk', 'def', 'free'].includes(k) ? k : 'def', num(t) | 0),
  doMobilize: () => doMobilize(),
  buyTech: k => buyTech(String(k)),
  toggleAuto: () => toggleAuto(),
  dipAct: (act, id, t, r) => dipAct(String(act), num(id) | 0, num(t) | 0, num(r)),
  answerPower: ok => answerPower(!!ok),
  answerLoan: ok => answerLoan(!!ok),
  retreatId: id => retreatId(num(id) | 0),
  setHerbP: h => setHerbP(h && typeof h === 'object' ? h : {}),
  wcVote: j => wcVote(num(j) | 0),
  wcBuy: j => wcBuy(num(j) | 0),
  chat: t => chat(t),
  meetCall: (k, t) => (P().alive && S.phase === 'play' ? meetCall(String(k), num(t) | 0) : null),
  orderShip: (id, x, y, r) => (P().alive && S.phase === 'play' ? orderShip(num(id) | 0, num(x), num(y), num(r)) : null),
};
{ // u klienta te funkcje nie zmieniają świata, tylko wysyłają rozkaz do gospodarza
  const O = { trySpawn, attackCell, build, launchWeapon, fireSalvo, fireRaid, giveOrder, doMobilize, buyTech, toggleAuto, dipAct, answerPower, answerLoan, retreatId, setHerbP, wcVote, wcBuy, chat, orderShip, meetCall };
  const W = n => (...a) => { if (!MP.c) return O[n](...a); mpSend({ t: 'c', n, a }); };
  trySpawn = W('trySpawn'); attackCell = W('attackCell'); build = W('build'); launchWeapon = W('launchWeapon'); fireSalvo = W('fireSalvo'); fireRaid = W('fireRaid');
  giveOrder = W('giveOrder'); doMobilize = W('doMobilize'); buyTech = W('buyTech'); toggleAuto = W('toggleAuto'); dipAct = W('dipAct'); answerPower = W('answerPower');
  answerLoan = W('answerLoan'); retreatId = W('retreatId'); setHerbP = W('setHerbP'); wcVote = W('wcVote'); wcBuy = W('wcBuy'); chat = W('chat'); meetCall = W('meetCall'); orderShip = W('orderShip');
}
function mpCmd(nid, m) {
  const f = HCMD[m.n]; if (!f || !S || S.phase === 'menu' || !S.nat[nid] || !S.nat[nid].isP) return;
  const a = Array.isArray(m.a) ? m.a.slice(0, 5) : [];
  asP(nid, () => { try { const r = f(...a); if (typeof r === 'string' && r) hint(r, true); } catch (err) { console.error(err); } });
}

/* ---------- nowa gra wieloosobowa (gospodarz) ---------- */
function mpPer() { return { pw: { cust: [], cd: 60, req: null }, bank: { loans: [], cd: 50, req: null }, tech: { army: 0, econ: 0, def: 0, log: 0, nav: 0 }, st: { nukes: 0, kills: 0, peak: 0, peakT: 0, built: 0, start: 0 }, spies: [], auto: false, spyNews: mkSpyNews(), sancNews: { on: [], off: [] }, joinNews: new Map() }; }
function mpNewGame(pl) {
  setupMap(); blankState();
  S.phase = 'spawn';
  const H = pl.length, nb = CFG.bots, names = shuffle(NAMES.filter(x => !pl.some(q => q.name === x))), used = pl.map(q => q.col), cols = NCOL.filter(c => !used.includes(c));
  pl.forEach((q, j) => { const n = mkNation(j + 1, q.name, q.col, true, null); n.herb = fixHerb(q.herb || {}); S.nat.push(n); });
  const pk = Object.keys(PERS);
  for (let k = 0; k < nb; k++) S.nat.push(mkNation(H + 1 + k, names[k % names.length], cols[k % cols.length], false, pk[ri(pk.length)]));
  for (let k = 0; k < REB_N; k++) S.nat.push(mkDorm(H + nb + 1 + k));
  const NN = S.NN = H + nb + 1 + REB_N;
  S.adj = new Float32Array(NN * NN); S.coast = new Float32Array(NN);
  S.rel = new Float32Array(NN * NN); S.base = new Float32Array(NN * NN); S.ally = new Uint8Array(NN * NN); S.sanc = new Uint8Array(NN * NN);
  for (let a = 1; a < NN; a++) for (let b = a + 1; b < NN; b++) {
    let v = -25 + rnd() * 75, r = v * .6 + (rnd() - .5) * 10;
    if (a <= H && b <= H) { v = MP.mode === 'coop' ? 80 : 0; r = v; if (MP.mode === 'coop') S.ally[a * NN + b] = S.ally[b * NN + a] = 1; }
    S.base[a * NN + b] = S.base[b * NN + a] = v; S.rel[a * NN + b] = S.rel[b * NN + a] = r;
  }
  S.minD = Math.sqrt(G.land / (nb + H)) * .62;
  for (let k = H + 1; k < NN; k++) {
    if (S.nat[k].dorm) continue;
    let i = -1, md = S.minD;
    while (i < 0 && md > 3) { i = findSpawn(md); md *= .8; }
    if (i >= 0) claimStart(S.nat[k], i); else S.nat[k].alive = false;
  }
  S.res = [];
  const nRes = Math.round(G.land / 3000) + 6;
  for (let t = 0; t < 6000 && S.res.length < nRes; t++) {
    const i = G.landIdx[ri(G.landIdx.length)], x = i % G.W, y = (i / G.W) | 0;
    if (S.res.some(r => Math.hypot(r.x - x, r.y - y) < 14) || S.bAt.has(i)) continue;
    S.res.push({ i, x, y, type: S.res.length % 2 ? 'food' : 'oil' });
  }
  S.nextEv = 100 + rnd() * 60;
  S.per = {}; for (let j = 1; j <= H; j++) S.per[j] = mpPer();
  S.pid = 1;
  recount(); passes(); S.dirty = true;
  fitCam();
}
function mpSpawn(i) { // gracz wybiera stolicę (u gospodarza, w imieniu S.pid)
  if (S.phase !== 'spawn') return;
  const n = P(); if (n.cap >= 0) return 'Stolica jest już wybrana. Czekamy na pozostałych graczy';
  if (!(i >= 0 && i < G.N) || G.terr[i] < 2) return 'Stolica musi stać na lądzie';
  if (S.owner[i]) return 'To miejsce jest już zajęte';
  if (G.isles && isleTaken(G.mass[i])) return 'Ta wyspa ma już właściciela. Wybierz wolną wyspę';
  if (!G.isles && !spawnClear(i, Math.max(6, S.minD * .45))) return 'Za blisko innego państwa';
  claimStart(n, i); recount(); passes(); sfx('ping');
  hint('Stolica wybrana. Gra ruszy, gdy wszyscy wybiorą miejsce', false, 5000);
  if (humans().every(h => S.nat[h].cap >= 0)) MP.spawnEnd = Math.min(MP.spawnEnd, performance.now() + 1200);
  MP.force = true;
}
function mpBegin() {
  for (const h of humans()) {
    const n = S.nat[h]; if (n.cap >= 0) continue;
    let i = -1, md = S.minD; while (i < 0 && md > 3) { i = findSpawn(md); md *= .8; }
    if (i >= 0) { claimStart(n, i); onP(h, () => hint('Czas minął: stolica wybrana za ciebie', false, 5000)); } else n.alive = false;
  }
  recount(); passes();
  S.phase = 'play'; S.time = 0; MP.acc = 0;
  forHum(() => { S.st.start = 0; if (REM()) mpEv('begin'); });
  MP.force = true;
  beginPlayUI();
}
function botify(n) { // gracz wyszedł: jego państwem kieruje komputer
  const id = n.id, q = S.per && S.per[id];
  if (q) { for (const c of q.pw.cust) if (S.nat[c]) S.nat[c].pwOn = false; for (const l of q.bank.loans) if (S.nat[l.id]) S.nat[l.id].debtTo = 0; delete S.per[id]; }
  n.isP = false; n.pers = 'def'; n.nextThink = S.time + 1; n.nextDip = S.time + 4; n.offerCd = S.time + 60;
}

/* ---------- koniec gry ---------- */
function mpShare(h) { const n = S.nat[h]; return (n.cells + vassalsOf(h).reduce((c, v) => c + v.cells, 0)) / S.land; }
function mpCheckEnd() {
  if (S.over || S.phase !== 'play') return;
  const H = humans(), live = H.filter(h => S.nat[h].alive), pct = v => Math.min(99.9, Math.floor(v * 1000) / 10).toString().replace('.', ',');
  for (const h of H) if (!S.nat[h].alive && !MP.lost.has(h)) {
    MP.lost.add(h);
    if (live.length) onP(h, () => showEnd(false, 'Twoje państwo upadło', `Przetrwało ${fmtT(S.time - S.st.start)}. ${MP.mode === 'coop' ? 'Twoja drużyna walczy dalej. Możesz kibicować.' : 'Pozostali gracze walczą dalej.'}`));
  }
  const bots = S.nat.filter(n => n && n.alive && !n.isP && !HUM(n.vas));
  const fin = (fn) => { S.over = true; MP.force = true; forHum(fn); };
  if (!live.length) { fin(() => showEnd(false, 'Boty przejęły świat', 'Żadne państwo graczy nie przetrwało. Następnym razem trzymajcie się razem.')); return; }
  if (MP.mode === 'coop') {
    const team = live.reduce((c, h) => c + mpShare(h), 0);
    if (!bots.length || team >= .9) fin(() => showEnd(true, 'Wspólne zwycięstwo', `${live.map(h => esc(S.nat[h].name)).join(' i ')} ${live.length > 1 ? 'kontrolują' : 'kontroluje'} ${pct(team)}% lądu świata. ${bots.length ? 'Resztki botów nie mają już znaczenia.' : 'Nie został żaden bot.'}`));
    return;
  }
  const others = h => S.nat.filter(n => n && n.alive && n.id !== h && n.vas !== h).length;
  const w = live.find(h => mpShare(h) >= .9 || !others(h));
  if (w) { const W = S.nat[w], sh = pct(mpShare(w)); fin(() => (S.pid === w ? showEnd(true, 'Cały świat jest twój', `${esc(W.name)} kontroluje ${sh}% lądu świata i wygrywa z innymi graczami.`) : showEnd(false, `${W.name} wygrywa`, `Gracz ${esc(W.name)} zajął ${sh}% lądu świata.`))); }
}

/* ---------- Rada Świata w MP: wszyscy głosują naraz, gra trwa ---------- */
function mpCouncilOpen() {
  const W = S.wc; W.next = S.time + WC_T; if (S.over || W.sess) return;
  W.n++; W.sess = { id: W.n, opts: wcOptions(), end: S.time + 25, votes: {}, buys: {}, res: null, rEnd: 0 };
  logAll('Rada Świata zbiera się. Masz 25 s na oddanie głosu', 'dip', 'council', null, 8);
}
function mpCouncilEarly() { const ss = S.wc.sess; if (ss && humans().every(h => !S.nat[h].alive || ss.votes[h] != null) && ss.end - S.time > 3) ss.end = S.time + 3; }
function mpCouncilStep() {
  const W = S.wc, ss = W.sess; if (!ss) return;
  if (ss.res) { if (S.time >= ss.rEnd) W.sess = null; return; }
  if (S.time < ss.end) return;
  const C = ss.opts, tally = C.map(() => 0), who = C.map(() => []), choice = {};
  const live = S.nat.filter(n => n && n.alive), avgT = live.reduce((c, n) => c + n.troops, 0) / Math.max(1, live.length);
  for (const n of live) if (n.isP && ss.votes[n.id] >= 0) choice[n.id] = ss.votes[n.id];
  for (const n of live) if (!n.isP && !n.vas) { let b = 0, bv = -1e9; C.forEach((o, j) => { const v = wcPref(n, o, avgT) + rnd() * 1.2; if (v > bv) { bv = v; b = j; } }); choice[n.id] = b; }
  for (const n of live) { const c = n.vas ? choice[n.vas] : choice[n.id]; if (c == null || c < 0) continue; tally[c] += wcVotes(n); who[c].push(n.id); }
  for (const h in choice) if (S.nat[h].isP) tally[choice[h]] += WC_BUY.slice(0, ss.buys[h] || 0).reduce((c, q) => c + q[1], 0);
  const max = Math.max(...tally), tops = tally.map((v, j) => (v === max ? j : -1)).filter(j => j >= 0);
  const win = max > 0 ? tops[ri(tops.length)] : -1;
  ss.res = { tally, who, win }; ss.rEnd = S.time + 10;
  if (win >= 0) { const o = C[win]; wcApply(o); forHum(() => log(`Rada Świata przyjmuje: ${WC_OPT[o.k].n}. ${esc(WC_OPT[o.k].d(o))}`, choice[S.pid] === win ? 'good' : 'dip', 'council', null, 12)); }
  else logAll('Rada Świata rozeszła się bez decyzji', 'dip', 'council', null, 8);
}
function mpCouncilUI() {
  const ss = S.wc && S.wc.sess;
  if (ss && ss.id !== MP.wcId && !ss.res) { MP.wcId = ss.id; if (P() && P().alive && !S.over && S.phase === 'play') { WC = { mp: true, opts: ss.opts, buy: 0, pick: -1, res: null, paused: false }; $('council').hidden = false; MP.wcSig = ''; sfx('alert', .5); } }
  if (!WC || !WC.mp) return;
  if (!ss || ss.id !== MP.wcId) { if (!WC.res) closeCouncil(); return; }
  WC.buy = ss.buys[S.pid] || 0;
  const v = ss.votes[S.pid]; if (v != null && !(WC.pickT && performance.now() - WC.pickT < 1500)) WC.pick = v;
  if (ss.res && !WC.res) WC.res = ss.res;
  if ($('council').hidden) return;
  const sig = [WC.pick, WC.buy, !!WC.res, Math.floor(P().gold / 250)].join();
  if (sig !== MP.wcSig) { MP.wcSig = sig; renderCouncil(); }
  else if (!WC.res) $('wcN').textContent = `Sesja ${S.wc.n} · głosowanie kończy się za ${Math.max(0, Math.ceil(ss.end - S.time))} s`;
}

/* ---------- synchronizacja: gospodarz -> klienci ---------- */
function mpFlush() {
  const tk = ++MP.tk, full = MP.force; MP.force = false;
  const u = { tm: Math.round(S.time * 100) / 100, ph: S.phase };
  if (MP.dc.length) {
    const st = MP.dcs || (MP.dcs = new Uint32Array(G.N)), o = [];
    for (const i of MP.dc) if (st[i] !== tk) { st[i] = tk; o.push(i, S.owner[i]); }
    MP.dc.length = 0; u.o = o;
  }
  if (full) { const own = S.owner, rl = []; let v = own[0], c = 1; for (let i = 1; i < own.length; i++) { if (own[i] === v) c++; else { rl.push(v, c); v = own[i]; c = 1; } } rl.push(v, c); u.rl = rl; u.NN = S.NN; }
  if (S.phase === 'spawn') u.sl = Math.max(0, Math.ceil((MP.spawnEnd - performance.now()) / 1000));
  // efekty
  if (S.fx.length > 400) S.fx.splice(0, S.fx.length - 400); // karta gospodarza w tle: nikt nie rysuje i nie sprząta efektów
  const fx = []; for (const f of S.fx) if (!f._s) { f._s = 1; fx.push(f); } if (fx.length) u.fx = fx;
  if (S.flash > (MP.fl || 0) + .02) u.fl = S.flash; MP.fl = S.flash;
  if (S.shake > (MP.sh || 0) + .5) u.sh = S.shake; MP.sh = S.shake;
  // łodzie, rakiety, samoloty: nowe w całości, potem tylko położenie
  u.b = []; for (const b of S.boats) { if (!b._u) b._u = ++MP.uid; if (!b._s || full) { b._s = 1; (u.bn || (u.bn = [])).push({ u: b._u, a: b.a, path: Array.from(b.path), spd: b.spd, pos: r1(b.pos), troops: Math.round(b.troops) }); } else u.b.push(b._u, r1(b.pos), Math.round(b.troops)); }
  u.m = []; for (const m of S.missiles) { if (!m._u) m._u = ++MP.uid; if (!m._s || full) { m._s = 1; (u.mn || (u.mn = [])).push({ u: m._u, a: m.a, type: m.type, sx: m.sx, sy: m.sy, tx: m.tx, ty: m.ty, dur: m.dur, h: m.h, icpt: m.icpt, sam: m.sam ? { x: m.sam.x, y: m.sam.y } : null, t: m.t }); } else u.m.push(m._u, Math.round(m.t * 1000) / 1000); }
  u.pl = []; for (const q of S.planes) { if (!q._u) q._u = ++MP.uid; if (!q._s || full) { q._s = 1; (u.pn || (u.pn = [])).push({ u: q._u, a: q.a, ax: q.ax, ay: q.ay, tx: q.tx, ty: q.ty, dur: q.dur, down: q.down, sam: q.sam ? { x: q.sam.x, y: q.sam.y } : null, wait: q.wait, t: q.t, back: q.back }); } else u.pl.push(q._u, Math.round(q.t * 1000) / 1000, q.back ? 1 : 0, r1(q.wait)); }
  u.k = S.attacks.map(k => [k.id, k.a, k.t, Math.round(k.troops)]);
  // państwa: tylko zmienione pola
  if (full || tk % 2 === 0) {
    const nd = {}; let any = false;
    for (let k = 1; k < S.NN; k++) {
      const n = S.nat[k], last = MP.ns[k] || (MP.ns[k] = {}), d = {}; let has = false;
      for (const key in n) {
        if (N_SKIP.has(key) || key[0] === '_') continue;
        let v = n[key]; if (typeof v === 'function') continue;
        if (typeof v === 'number') v = r1(v);
        const js = v && typeof v === 'object' ? JSON.stringify(v) : v;
        if (!full && last[key] === js) continue;
        last[key] = js; d[key] = v; has = true;
      }
      if (has) { nd[k] = d; any = true; }
    }
    if (any) u.n = nd;
    const g = { te: r1(S.tension), wc: S.wc, won: S.won, wp: S.wonPre, nw: r1(S.nextWon), ov: S.over, em: S.emb, sh: S.ships.map(q => [q.id, q.a, r1(q.x), r1(q.y), Math.round(q.hp), Math.round(q.mhp), q.st === 'hold' ? 1 : 0, r1(q.h), q.fx ? r1(q.fx[0]) : -1, q.fx ? r1(q.fx[1]) : -1, shipR(q.a), Math.round(q.cargo || 0)]) };
    const gj = JSON.stringify(g); if (full || gj !== MP.gj) { MP.gj = gj; u.g = g; }
  }
  // budynki: przy każdej zmianie i co sekundę (czas odnowienia)
  { let h = S.bld.length; for (const b of S.bld) h = (h * 31 + b.i * 7 + b.owner * 13 + BT.indexOf(b.type)) | 0;
    if (full || h !== MP.bh || tk % 10 === 0) { MP.bh = h; const L = []; for (const b of S.bld) L.push(BT.indexOf(b.type), b.owner, b.i, r1(b.cd), r1(b.t)); u.bl = L; } }
  if (full || tk % 5 === 0) {
    const rel = Array.from(S.rel, x => Math.round(x)), rj = rel.join() + '|' + S.ally.join() + '|' + S.sanc.join();
    if (full || rj !== MP.rj) { MP.rj = rj; u.rel = rel; u.al = Array.from(S.ally); u.sa = Array.from(S.sanc); }
    const res = (S.res || []).map(r => [r.type, r.i]), rs = JSON.stringify(res); if (full || rs !== MP.rs) { MP.rs = rs; u.res = res; }
  }
  if (S.radAny || MP.radW) { if (full || tk % 10 === 0 || fx.some(f => f.k === 'boom' && f.nuc)) { const rad = []; for (let i = 0; i < S.rad.length; i++) if (S.rad[i] > .03) rad.push(i, Math.round(S.rad[i] * 100)); u.rad = rad; MP.radW = S.radAny; } }
  const base = JSON.stringify(u);
  for (const [cid, q] of MP.peers) {
    const nid = q.nid, P0 = S.per[nid]; let s = '{"t":"u","u":' + base;
    if (P0 && (full || tk % 2 === 0)) { const pj = JSON.stringify({ pw: P0.pw, bank: P0.bank, tech: P0.tech, st: P0.st, spies: P0.spies || [], auto: !!P0.auto }); if (full || pj !== q.pj) { q.pj = pj; s += ',"p":' + pj; } }
    const ev = MP.ev.get(nid); if (ev && ev.length) s += ',"e":' + JSON.stringify(ev);
    HNet.send(cid, s + '}');
  }
  MP.ev.clear();
  if (tk % 50 === 0) { const t = performance.now(); for (const [k, e] of MP.cbs) if (t - e.t > 180000) MP.cbs.delete(k); }
}
function mpHostStep() {
  if (!MP.h || !S) return;
  const now = performance.now(); let dt = (now - MP.lastT) / 1000; MP.lastT = now; if (dt > 1) dt = 1;
  let ticked = false;
  if (S.phase === 'spawn') { if (now >= MP.spawnEnd) mpBegin(); }
  else if (S.phase === 'play') { MP.acc += dt; let n = 0; while (MP.acc >= TICK && n < 10) { tick(TICK); MP.acc -= TICK; n++; } if (n >= 10) MP.acc = 0; ticked = n > 0; }
  if (ticked || MP.force || MP.ev.size || (S.phase === 'spawn' && now - (MP.lastF || 0) > 250)) { MP.lastF = now; mpFlush(); }
  if (now - (MP.chk || 0) > 1000) { MP.chk = now; for (const pid of HNet.stale(12000)) { HNet.drop(pid); mpPeerLeft(pid); } }
}
function startHostLoop() {
  stopHostLoop(); MP.lastT = performance.now(); MP.acc = 0;
  const step = () => { try { mpHostStep(); } catch (err) { console.error(err); } };
  try { // wątek w tle: gra toczy się dalej, nawet gdy karta gospodarza jest schowana
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' })));
    w.onmessage = step; w.onerror = () => { if (MP.wk === w) { w.terminate(); MP.wk = setInterval(step, 50); MP.wkI = true; } };
    MP.wk = w; MP.wkI = false;
  } catch (e) { MP.wk = setInterval(step, 50); MP.wkI = true; }
}
function stopHostLoop() { if (!MP.wk) return; if (MP.wkI) clearInterval(MP.wk); else MP.wk.terminate(); MP.wk = null; MP.wkI = false; }

/* ---------- klient: odbiór stanu ---------- */
function mpInit(m) {
  MP.on = MP.c = true; MP.h = false; MP.me = m.me; setModeStr(m.mode); MP.NN = m.NN; MP.lost.clear(); MP.wcId = 0;
  if (!MP.saveCfg) MP.saveCfg = CFG;
  CFG = Object.assign({}, MP.saveCfg, m.cfg);
  setupMap(); blankState();
  S.pid = m.me; S.NN = 1; S.phase = 'spawn'; S.res = [];
  const NN = m.NN;
  S.adj = new Float32Array(NN * NN); S.coast = new Float32Array(NN); S.rel = new Float32Array(NN * NN); S.base = new Float32Array(NN * NN); S.ally = new Uint8Array(NN * NN); S.sanc = new Uint8Array(NN * NN);
  mpGameUI();
}
function mpApply(m) {
  const u = m.u; if (!u || !S || !MP.c) return;
  if (u.rl) { let i = 0; for (let k = 0; k < u.rl.length; k += 2) { const v = u.rl[k], c = u.rl[k + 1]; for (let j = 0; j < c; j++, i++) S.owner[i] = v; } S.dirty = true; }
  if (u.o) { const o = u.o; for (let j = 0; j < o.length; j += 2) S.owner[o[j]] = o[j + 1]; S.dirty = true; }
  if (u.n) {
    for (const k in u.n) {
      const d = u.n[k]; let n = S.nat[k];
      if (!n) { n = S.nat[k] = mkNation(+k, d.name, d.col, d.isP, d.pers); n.dx = null; }
      const vch = 'vas' in d && d.vas !== n.vas; Object.assign(n, d);
      if ('col' in d) { n.rgb = hex2rgb(n.col); buildLut(n); S.dirty = true; } else if (vch) { buildLut(n); S.dirty = true; }
      if ('herb' in d && +k === S.pid) syncMe();
    }
    if (S.NN === 1) { for (let k = 1; k < MP.NN; k++) if (!S.nat[k]) S.nat[k] = mkNation(k, '?', '#888888', false, 'def'); S.NN = MP.NN; }
  }
  if (u.bl) {
    S.bld = []; S.bAt = new Map(); const L = u.bl;
    for (let j = 0; j < L.length; j += 5) { const i = L[j + 2], b = { type: BT[L[j]], owner: L[j + 1], i, x: i % G.W, y: (i / G.W) | 0, cd: L[j + 3], t: L[j + 4] }; S.bld.push(b); S.bAt.set(i, b); }
    if (S.NN > 1) recount();
  }
  if (u.rel) { S.rel = Float32Array.from(u.rel); S.ally = Uint8Array.from(u.al); S.sanc = Uint8Array.from(u.sa); }
  if (u.res) S.res = u.res.map(([type, i]) => ({ type, i, x: i % G.W, y: (i / G.W) | 0 }));
  if (u.rad) { S.rad.fill(0); for (let k = 0; k < u.rad.length; k += 2) S.rad[u.rad[k]] = u.rad[k + 1] / 100; S.radAny = u.rad.length > 0; S.dirty = true; }
  if (u.g) { const g = u.g; S.tension = g.te; S.wc = g.wc; S.won = g.won || []; S.emb = g.em || []; S.ships = (g.sh || []).map(z => ({ id: z[0], a: z[1], x: z[2], y: z[3], hp: z[4], mhp: z[5], st: z[6] ? 'hold' : 'move', h: z[7], fx: z[8] >= 0 ? [z[8], z[9]] : null, R: z[10], cargo: z[11] || 0 })); S.wonPre = g.wp; S.nextWon = g.nw; S.over = g.ov; }
  if (u.sl != null) MP.sl = u.sl;
  if (S.fx.length > 400) S.fx.splice(0, S.fx.length - 400);
  if (u.fx) for (const f of u.fx) { S.fx.push(f); if (f.k === 'boom') sfx(f.nuc ? 'boom' : 'hit', f.nuc ? .8 : .35); }
  if (u.fl) S.flash = Math.max(S.flash, u.fl);
  if (u.sh) S.shake = Math.max(S.shake, u.sh);
  { // łodzie
    const old = new Map(S.boats.map(b => [b.u, b])), L = [];
    for (const q of u.bn || []) L.push(q);
    for (let j = 0; j < u.b.length; j += 3) { const b = old.get(u.b[j]); if (!b) continue; if (Math.abs(b.pos - u.b[j + 1]) > 1.5) b.pos = u.b[j + 1]; b.troops = u.b[j + 2]; L.push(b); }
    S.boats = L;
  }
  { // rakiety
    const old = new Map(S.missiles.map(q => [q.u, q])), L = [];
    for (const q of u.mn || []) { q.trail = []; L.push(q); }
    for (let j = 0; j < u.m.length; j += 2) { const q = old.get(u.m[j]); if (!q) continue; if (Math.abs(q.t - u.m[j + 1]) > .06) q.t = u.m[j + 1]; L.push(q); }
    S.missiles = L;
  }
  { // bombowce
    const old = new Map(S.planes.map(q => [q.u, q])), L = [];
    for (const q of u.pn || []) { q.trail = []; L.push(q); }
    for (let j = 0; j < u.pl.length; j += 4) { const q = old.get(u.pl[j]); if (!q) continue; const bk = !!u.pl[j + 2]; if (bk !== q.back) { q.back = bk; q.trail = []; q.t = u.pl[j + 1]; } else if (Math.abs(q.t - u.pl[j + 1]) > .06) q.t = u.pl[j + 1]; q.wait = u.pl[j + 3]; L.push(q); }
    S.planes = L;
  }
  S.attacks = u.k.map(([id, a, t, troops]) => ({ id, a, t, troops }));
  if (Math.abs(S.time - u.tm) > .3) S.time = u.tm; else S.time += (u.tm - S.time) * .2;
  if (m.p) { Object.assign(S, m.p); if (S.phase === 'play') reqUI(); }
  if (u.rl || (u.n && S.NN > 1 && !MP.ready)) { MP.ready = true; recount(); passDerive(); S.dirty = true; }
  const ph = u.ph; if (ph && ph !== S.phase) S.phase = ph;
  for (const e of m.e || []) mpEvent(e);
}
function mpEvent([k, ...a]) {
  if (k === 'log') {
    const [html, cls, ic, acts, ttl, g] = a;
    const A = acts && acts.map(([l, c, x]) => [l, c, Array.isArray(x) ? () => camTo(x[1], x[2]) : () => mpSend({ t: 'cb', k: x })]);
    log(html, cls, ic, A, ttl, A && g ? () => mpSend({ t: 'cbx', g }) : null);
  } else if (k === 'hint') hint(...a);
  else if (k === 'sfx') sfx(...a);
  else if (k === 'won') showWon(...a);
  else if (k === 'end') showEnd(...a);
  else if (k === 'begin') beginPlayUI();
}
function mpClientFrame(dt) {
  if (!S || S.phase !== 'play' || S.NN < 2) return;
  S.time += dt;
  for (const b of S.boats) b.pos = Math.min(b.pos + b.spd * dt, b.path.length - 1);
  for (const m of S.missiles) m.t = Math.min(m.icpt > 0 ? m.icpt : 1, m.t + dt / m.dur);
  for (const q of S.planes) { if (q.wait > 0) q.wait -= dt; else q.t = Math.min(1, q.t + dt / q.dur); }
  MP.pd = (MP.pd || 0) + dt; if (MP.pd >= .5) { MP.pd = 0; passDerive(); }
}

/* ---------- wiadomości sieciowe ---------- */
function mpMsg(pid, m) {
  if (!m || typeof m !== 'object') return;
  if (MP.h || (MP.host && !MP.on)) { // gospodarz
    if (m.t === 'hello') return lobHello(pid, m);
    const q = MP.peers.get(pid); if (!q) return;
    if (m.t === 'c') mpCmd(q.nid, m);
    else if (m.t === 'cb') mpRunCb(q.nid, m.k, false);
    else if (m.t === 'cbx') mpRunCb(q.nid, m.g, true);
    return;
  }
  if (pid !== 'host') return;
  if (m.t === 'u') { try { mpApply(m); } catch (err) { console.error(err); } }
  else if (m.t === 'lobby') lobRender(m);
  else if (m.t === 'init') { try { mpInit(m); } catch (err) { console.error(err); mpFail('server'); } }
  else if (m.t === 'full' || m.t === 'ver' || m.t === 'closed') mpFail(m.t === 'ver' ? 'ver' : m.t === 'full' ? 'full' : 'closed');
}
function mpPeerLeft(pid) {
  if (!MP.on) { if (MP.host) { MP.lob = MP.lob.filter(q => q.cid !== pid); MP.peers.delete(pid); lobBroadcast(); } return; }
  if (!MP.h) return;
  const q = MP.peers.get(pid); if (!q) return; MP.peers.delete(pid);
  const n = S.nat[q.nid];
  if (n && n.isP) { botify(n); logAll(`Gracz ${nm(n)} opuścił grę. Jego państwem kieruje teraz komputer`, 'bad', 'user', null, 10); MP.force = true; }
}
function mpHostLost() {
  if (MP.dead) return; MP.dead = true;
  const inG = MP.on;
  mpQuit();
  if (inG) { $('mpMsgT').textContent = 'Gospodarz opuścił grę'; $('mpMsgP').textContent = 'Połączenie z graczem, który liczył świat, zostało zerwane. Gra nie może toczyć się dalej.'; $('mpMsg').hidden = false; }
  else { lobClose(); mpErr('timeout'); }
}
function mpFail(code) { mpQuit(); lobClose(); toMenuIfGame(); mpErr(code); }
function toMenuIfGame() { if (S && S.phase !== 'menu') toMenu(); }
function mpQuit() {
  stopHostLoop(); clearInterval(MP.lobI); MP.lobI = 0;
  try { HNet.leave(); } catch (e) { }
  MP.on = MP.h = MP.c = MP.host = false; MP.peers = new Map(); MP.ev.clear(); MP.cbs.clear(); MP.dc.length = 0; MP.lob = []; MP.ready = false; MP.ns = {}; MP.lost.clear(); MP.gj = MP.rj = MP.rs = ''; MP.bh = 0; MP.wcId = 0;
  if (MP.saveCfg) { CFG = MP.saveCfg; MP.saveCfg = null; }
  document.body.classList.remove('mp'); $('chatW').hidden = true;
  if (WC) { WC = null; $('council').hidden = true; }
}
HNet.on.msg = (pid, m) => { try { mpMsg(pid, m); } catch (err) { console.error(err); } };
HNet.on.leave = pid => { if (pid === 'host') mpHostLost(); else mpPeerLeft(pid); };
HNet.on.peer = pid => { if (pid === 'host') { MP.dead = false; HNet.send('host', { t: 'hello', name: CFG.name, col: CFG.col, herb: CFG.herb, v: PROTO }); lobStatus('Połączono. Czekamy na start gry'); } };
HNet.on.room = r => {
  MP.host = r.host; setModeStr(r.mode); MP.code = r.code;
  if (r.host) { MP.lob = [{ cid: 'host', name: CFG.name, col: CFG.col, herb: CFG.herb }]; MP.peers = new Map(); MP.lobStart = 0; lobRender(lobState('host')); }
  else lobStatus('Łączenie z gospodarzem pokoju…');
  lobCode();
};
HNet.on.error = e => { if (!MP.on) { lobClose(); mpErr(e); } };

/* ---------- poczekalnia ---------- */
function lobState(cid) {
  return { t: 'lobby', code: MP.code, mode: modeStr(), quick: MP.quick, cd: MP.lobStart ? Math.max(0, Math.ceil((MP.lobStart - performance.now()) / 1000)) : null, you: cid, w: lobWorld(), pl: MP.lob.map(q => ({ cid: q.cid, name: q.name, col: q.col, herb: q.herb })) };
}
function lobWorld() { const c = MP.quick ? MPQ : CFG; return `${MP.isl ? 'Wyspy' : MAPT[c.map].n} · świat ${SIZES[c.size].n.toLowerCase()} · ${Math.min(c.bots, MP_MAXB)} botów · ${DIFFS[c.diff].n.toLowerCase()}`; }
function lobBroadcast() { if (!MP.host || MP.on) return; for (const q of MP.lob) if (q.cid !== 'host') HNet.send(q.cid, lobState(q.cid)); lobRender(lobState('host')); }
function lobHello(pid, m) {
  if (MP.on || MP.lob.length >= 4) { HNet.send(pid, { t: MP.on ? 'closed' : 'full' }); setTimeout(() => HNet.drop(pid), 500); return; }
  if (m.v !== PROTO) { HNet.send(pid, { t: 'ver' }); setTimeout(() => HNet.drop(pid), 500); return; }
  if (MP.lob.some(q => q.cid === pid)) return;
  let name = String(m.name || 'Gracz').replace(/[<>]/g, '').trim().slice(0, 22) || 'Gracz';
  while (MP.lob.some(q => q.name === name)) name = name.slice(0, 18) + ' II';
  let col = PCOL.includes(m.col) ? m.col : PCOL[0];
  if (MP.lob.some(q => q.col === col)) col = PCOL.find(c => !MP.lob.some(q => q.col === c)) || col;
  MP.lob.push({ cid: pid, name, col, herb: fixHerb(m.herb && typeof m.herb === 'object' ? m.herb : {}) });
  MP.peers.set(pid, { nid: 0, name });
  sfx('ping', .6);
  if (MP.quick && MP.lob.length >= 2 && !MP.lobStart) MP.lobStart = performance.now() + 10000;
  if (MP.lob.length >= 4) MP.lobStart = Math.min(MP.lobStart || Infinity, performance.now() + 3000);
  lobBroadcast();
}
function lobTimer() {
  if (MP.on) return;
  if (MP.host) {
    if (MP.lobStart && MP.lob.length < 2) MP.lobStart = 0;
    if (MP.lobStart && performance.now() >= MP.lobStart) { mpStart(); return; }
    MP.lt = (MP.lt || 0) + 1; if (MP.lt % 4 === 0) lobBroadcast(); else lobRender(lobState('host'));
    for (const pid of HNet.stale(10000)) { HNet.drop(pid); mpPeerLeft(pid); }
  } else if (HNet.peers.has('host')) {
    MP.lt = (MP.lt || 0) + 1; if (MP.lt % 8 === 0) HNet.send('host', { t: 'ping' });
    if (HNet.stale(9000).includes('host')) mpHostLost();
  }
}
function mpStart() {
  if (!MP.host || MP.on || MP.lob.length < 2) return;
  HNet.lock(); clearInterval(MP.lobI); MP.lobI = 0;
  const pl = MP.lob.slice(0, 4), c = MP.quick ? MPQ : CFG;
  MP.saveCfg = CFG; CFG = Object.assign({}, CFG, { map: MP.isl ? 'isl' : c.map, size: c.size, diff: c.diff, bots: Math.min(c.bots, MP_MAXB), seed: 10000 + ri(89999) });
  MP.on = MP.h = true; MP.c = false; MP.me = 1; MP.ns = {}; MP.lost.clear(); MP.wcId = 0; MP.tk = 0; MP.uid = 0; MP.dc.length = 0; MP.ev.clear(); MP.cbs.clear();
  mpNewGame(pl);
  MP.peers = new Map(); pl.forEach((q, j) => { if (j) MP.peers.set(q.cid, { nid: j + 1, name: q.name }); });
  const cfg = { map: CFG.map, size: CFG.size, seed: CFG.seed, diff: CFG.diff, bots: CFG.bots };
  for (const [cid, q] of MP.peers) HNet.send(cid, { t: 'init', me: q.nid, mode: modeStr(), cfg, NN: S.NN });
  MP.spawnEnd = performance.now() + MP_SPAWN * 1000; MP.force = true;
  mpGameUI();
  startHostLoop();
}
function mpGameUI() {
  lobClose(); $('menu').hidden = true; $('end').hidden = true; $('hud').hidden = true; $('spawnHint').hidden = false;
  document.body.classList.add('mp'); $('log').innerHTML = '';
  MP.dead = false; mpSpawnUI(); fitCam();
}
function mpSpawnUI() {
  const e = $('spawnMp'); if (!e) return;
  const H = humans(), sl = MP.h ? Math.max(0, Math.ceil((MP.spawnEnd - performance.now()) / 1000)) : MP.sl ?? MP_SPAWN;
  const done = H.filter(h => S.nat[h] && S.nat[h].cap >= 0).length, mine = P() && P().cap >= 0;
  e.innerHTML = `${svgI(MP.mode === 'coop' ? 'ally' : 'attack', 'sm')}<span>${modeName()}</span><b>${mine ? 'Twoja stolica stoi' : `Start za ${sl} s`}</b><span>stolice: ${done}/${H.length || '?'}</span>`;
}
function mpSecondUI() {
  if (!MP.on || !S) return;
  if (S.phase === 'spawn') mpSpawnUI();
  if (S.phase === 'play') mpCouncilUI();
  if (MP.c) { MP.pg = (MP.pg || 0) + 1; if (MP.pg % 2 === 0) HNet.send('host', { t: 'ping' }); if (HNet.stale(9000).includes('host') || !HNet.peers.has('host')) mpHostLost(); if (S.phase === 'play') { reqUI(); if (S.sel) renderDip(); } }
}

/* ---------- ekran poczekalni ---------- */
function lobOpen(title) {
  $('lobby').hidden = false; $('lbT').textContent = title; $('lbSlots').innerHTML = ''; $('lbS').textContent = ''; $('lbCodeW').hidden = true; $('lbGo').hidden = true; $('lbW').textContent = '';
  $('lbMode').innerHTML = `${svgI(MP.mode === 'coop' ? 'ally' : 'attack', 'sm')}${MP.mode === 'coop' ? 'Razem przeciw botom' : 'Każdy na każdego'}`;
  clearInterval(MP.lobI); MP.lobI = setInterval(() => { try { lobTimer(); } catch (err) { console.error(err); } }, 250);
}
function lobClose() { $('lobby').hidden = true; clearInterval(MP.lobI); MP.lobI = 0; }
function lobStatus(t) { $('lbS').textContent = t; }
function lobCode() { const c = MP.code; $('lbCodeW').hidden = !c; $('lbCode').textContent = c || ''; }
function lobRender(st) {
  if ($('lobby').hidden) return;
  MP.code = st.code; setModeStr(st.mode); lobCode();
  $('lbMode').innerHTML = `${svgI(MP.mode === 'coop' ? 'ally' : 'attack', 'sm')}${modeName()}`;
  const n = st.pl.length;
  $('lbT').textContent = n < 2 ? 'Czekamy na graczy' : st.cd != null ? `Start za ${st.cd} s` : 'Gracze gotowi';
  let h = st.pl.map((q, j) => `<li class="${q.cid === st.you ? 'me' : ''}"><i class="hb">${svgHerb(q.herb || CFG.herb, q.col)}</i><b>${esc(q.name)}</b><span>${j === 0 ? 'gospodarz' : ''}${q.cid === st.you ? (j === 0 ? ' · ty' : 'ty') : ''}</span></li>`).join('');
  for (let j = n; j < 4; j++) h += `<li class="free"><i class="hb"></i><b>Wolne miejsce</b><span>${j === n ? '<em class="dots"><i></i><i></i><i></i></em>' : ''}</span></li>`;
  $('lbSlots').innerHTML = h;
  $('lbW').textContent = `Świat: ${st.w}`;
  const host = st.you === 'host';
  $('lbS').textContent = n < 2 ? (st.quick ? 'Szukamy drugiego gracza. Gra ruszy, gdy dołączy co najmniej jedna osoba.' : 'Wyślij znajomym kod albo link. Gra ruszy, gdy w pokoju będą co najmniej 2 osoby.')
    : st.cd != null ? 'Za chwilę wybór stolic. Inni mogą jeszcze dołączyć.' : host ? 'Możesz zaczynać. Do pokoju zmieszczą się jeszcze ' + (4 - n) + ' osoby.' : 'Czekamy, aż gospodarz zacznie grę.';
  $('lbGo').hidden = !host; $('lbGo').disabled = n < 2; $('lbGo').textContent = n < 2 ? 'Czekamy na graczy…' : 'Zacznij teraz';
}

/* ---------- menu: zakładki i przyciski ---------- */
function mpErr(code) { const e = $('mpErr'); e.textContent = MP_ERR[code] || 'Coś poszło nie tak. Spróbuj jeszcze raz.'; e.hidden = false; }
function setTab(t) {
  document.querySelectorAll('#mTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  $('soloP').hidden = t !== 'solo'; $('mpP').hidden = t !== 'mp';
}
function mpModeUI() { document.querySelectorAll('#mpMode button').forEach(b => b.classList.toggle('on', b.dataset.m === (CFG.mpMode || 'coop'))); }
async function mpGo(kind) {
  ac(); sfx('click');
  CFG.name = ($('fName').value || '').trim().slice(0, 22) || 'Nowa Republika'; saveCfg();
  $('mpErr').hidden = true; MP.quick = kind === 'quick'; MP.mode = CFG.mpMode || 'coop'; MP.fog = CFG.mpFog === 'on'; MP.isl = CFG.mpGm === 'isl'; MP.code = null; MP.host = false; MP.lob = [];
  let code = '';
  if (kind === 'join') { code = $('mpCode').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length < 4) { mpErr('none'); return; } }
  lobOpen(kind === 'quick' ? 'Szukamy gry' : kind === 'create' ? 'Tworzymy pokój' : 'Dołączanie');
  lobStatus(kind === 'join' ? `Łączenie z pokojem ${code}…` : 'Łączenie z serwerem…');
  try { if (kind === 'quick') await HNet.quick(modeStr()); else if (kind === 'create') await HNet.create(modeStr()); else await HNet.join(code); }
  catch (e) { if (e.message === 'cancel') return; mpQuit(); lobClose(); mpErr(e.message); }
}
$('mTabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) { setTab(b.dataset.tab); sfx('click'); } });
$('mpMode').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (!b) return; CFG.mpMode = b.dataset.m; saveCfg(); mpModeUI(); sfx('click'); });
$('mpQuick').onclick = () => mpGo('quick');
$('mpCreate').onclick = () => mpGo('create');
$('mpJoin').onclick = () => mpGo('join');
$('mpCode').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') mpGo('join'); });
$('mpCode').addEventListener('input', () => { const v = $('mpCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (v !== $('mpCode').value) $('mpCode').value = v; });
$('lbLeave').onclick = () => { sfx('click'); mpQuit(); lobClose(); };
$('lbGo').onclick = () => { sfx('click'); mpStart(); };
$('lbCopy').onclick = () => {
  const url = `${location.origin}${location.pathname}?room=${MP.code}`;
  const ok = () => { $('lbCopy').innerHTML = `${svgI('ok', 'sm')}Skopiowano`; setTimeout(() => { $('lbCopy').innerHTML = `${svgI('copy', 'sm')}Kopiuj link`; }, 1800); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, () => hint(url, false, 8000)); else hint(url, false, 8000);
};
$('mpMsgOk').onclick = () => { $('mpMsg').hidden = true; toMenuIfGame(); };
$('bQuit').onclick = () => {
  if (!MP.on) return;
  if (!MP.qa || performance.now() - MP.qa > 3000) { MP.qa = performance.now(); hint(MP.h ? 'Kliknij jeszcze raz, aby wyjść. Jesteś gospodarzem: gra skończy się dla wszystkich' : 'Kliknij jeszcze raz, aby wyjść z gry', true, 3000); return; }
  mpQuit(); toMenu();
};
/* czat */
function openChat() { const w = $('chatW'); w.hidden = false; $('chatIn').value = ''; $('chatIn').focus(); }
$('chatIn').addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.key === 'Enter') { const v = $('chatIn').value; if (v.trim()) chat(v); $('chatW').hidden = true; $('chatIn').blur(); }
  if (e.key === 'Escape') { $('chatW').hidden = true; $('chatIn').blur(); }
});
$('chatIn').addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== $('chatIn')) $('chatW').hidden = true; }, 150));
$('bChat').onclick = () => { if (MP.on) openChat(); };
{ // link z kodem pokoju
  const m = /[?&]room=([A-Za-z0-9]{4,8})/.exec(location.search);
  if (m) { $('mpCode').value = m[1].toUpperCase(); setTab('mp'); }
}
mpModeUI();

/* hak testowy (headless) */
window.__heg = { get MP() { return MP; }, fleetOrder, get orderShip() { return orderShip; }, nearWater, snapPlace, buildShip, moveFleet, shipsOf, portBlocked, botNavy, get SHIP() { return SHIP; }, bribeVassal, bribeInfo, fogOn, fogSee, get FOG() { return FOG; }, openEmbassy, hasEmb, embCost, propaganda, moraleOf, meetCall, openMeet, closeMeet, get MT() { return MT; }, setOwner, offerAlly, humans, mpFlush, attackCell, dipAct, chat, wcVote, wcBuy, asP, serialize, restore, ICONS, svgI, get S() { return S; }, get G() { return G; }, get cam() { return cam; }, newGame, trySpawn, tick, startAttack, launchWeapon, build, setMode, clickMap, openHerb, setHerb, detonate, wonArrowAt, answerPower, cutPower, answerLoan, demandLoan, stepBank, spawnWonder, wonderSecond, loanCap, stepPower, pwCap, pwPrice, fireRaid, raidErr, openCouncil, voteCouncil, closeCouncil, wcApply, get WC() { return WC; }, svgHerb, randHerb, botVassal, vassalsOf, fireSalvo, salvoErr, demandSurrender, surrenderInfo, makeVassal, annexVassal, annexErr, giveOrder, isAllied, openDip, serialize, get aim() { return aim; } };
}
