/* 備料雷達｜期末展演 v3（深色粒子舞台，純 2D，離線可用）
   一場只按一次：→／空白鍵 下一場，← 上一場，R 重播本場，F 全螢幕，N 講稿，T 計時 */
(function () {
'use strict';
const D = window.SHOW_DATA;
const $ = s => document.querySelector(s);
const ui = $('#ui');
if (!D) { ui.innerHTML = '<div class="err">找不到 data.js，請確認整個「期末展演」資料夾完整。</div>'; return; }
const R = D.results, TE = D.test, IT = D.items, ST = D.story, TN = TE.actual.length;
const fmt = n => Math.round(n).toLocaleString('en-US');
const f1 = n => (Math.round(n * 10) / 10).toFixed(1);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x, 0, 1); return 1 - Math.pow(1 - x, 3); };
const lerp = (a, b, t) => a + (b - a) * t;
const hsh = (i, s) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
const K = { bg: '#0C1319', ink: '#F4EFE6', soft: '#C3CDD3', muted: '#8697A2', gold: '#FFA94D', goldD: '#F08A24', blue: '#5BB6E0', red: '#FF5A4A', line: 'rgba(255,255,255,.12)', dimbar: '#4A5A66' };
const GOLD = [255, 169, 77], BLUE = [91, 182, 224], RED = [255, 90, 74], PALE = [170, 190, 205], WHITE = [244, 239, 230];
function zOf(p) {
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924],
    b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857],
    c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878],
    d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
  const q = p - 0.5; if (Math.abs(q) <= 0.425) { const r = q * q; return q * (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  const r = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p)); const x = (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1); return p < 0.5 ? x : -x;
}

/* ---------- 畫布（虛擬寬 1600） ---------- */
const cv = $('#gl'), g = cv.getContext('2d');
let VH = 900, DPR = 1, SCL = 1, now = 0, st = 0;
function resize() { DPR = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(window.innerWidth * DPR); cv.height = Math.round(window.innerHeight * DPR); SCL = window.innerWidth / 1600; VH = window.innerHeight / SCL; }
window.addEventListener('resize', resize); resize();
const FONT = '"Microsoft JhengHei","Noto Sans TC","PingFang TC",sans-serif';
function rr(x, y, w, h, r, fill) { r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = fill; g.fill(); }
function tx(s, x, y, size, color, align, weight) { g.font = (weight || 500) + ' ' + size + 'px ' + FONT; g.fillStyle = color || K.ink; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
function num(s, x, y, size, color, align) { g.font = '800 ' + size + 'px "Segoe UI",Arial,' + FONT; g.fillStyle = color || K.ink; g.textAlign = align || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
function glow(color, blur) { g.shadowColor = color; g.shadowBlur = blur * SCL * DPR; }
function noglow() { g.shadowBlur = 0; }
function circle(x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }

/* ---------- 粒子系統：2,400 顆，每顆代表約 100 筆交易 ---------- */
const PN = 2400, P = [];
for (let i = 0; i < PN; i++) P.push({ x: hsh(i, 1) * 1600, y: hsh(i, 2) * 900, tx: 0, ty: 0, w: 3, h: 3, tw: 3, th: 3, r: 170, g: 190, b: 205, tr: 170, tg: 190, tb: 205, a: 0, ta: 0.2, t0: 0, ph: hsh(i, 3) * 6.28, wob: 4, twob: 4, gl: 1 });
function tgt(i, x, y, w, h, col, a, delay, wob, gl) { const p = P[i]; p.tx = x; p.ty = y; p.tw = w; p.th = h; p.tr = col[0]; p.tg = col[1]; p.tb = col[2]; p.ta = a; p.t0 = now + (delay || 0); p.twob = wob || 0; p.gl = gl === undefined ? 1 : gl; }
function updParticles(dt) {
  const a = 1 - Math.exp(-dt * 3.6), c = 1 - Math.exp(-dt * 5);
  for (let i = 0; i < PN; i++) { const p = P[i]; if (now < p.t0) continue; p.x += (p.tx - p.x) * a; p.y += (p.ty - p.y) * a; p.w += (p.tw - p.w) * c; p.h += (p.th - p.h) * c; p.r += (p.tr - p.r) * c; p.g += (p.tg - p.g) * c; p.b += (p.tb - p.b) * c; p.a += (p.ta - p.a) * c; p.wob += (p.twob - p.wob) * c; }
}
function drawParticles() {
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < PN; i++) {
    const p = P[i]; if (p.a < 0.012) continue;
    const x = p.x + Math.sin(now * 0.9 + p.ph) * p.wob, y = p.y + Math.cos(now * 0.7 + p.ph * 1.3) * p.wob;
    g.fillStyle = 'rgb(' + (p.r | 0) + ',' + (p.g | 0) + ',' + (p.b | 0) + ')';
    if (p.gl > 0) { g.globalAlpha = p.a * 0.13; g.fillRect(x - p.w * 1.6, y - p.h * 1.6, p.w * 3.2, p.h * 3.2); }
    g.globalAlpha = p.a; g.fillRect(x - p.w / 2, y - p.h / 2, p.w, p.h);
  }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function formAmbient(alpha) { for (let i = 0; i < PN; i++) tgt(i, hsh(i, 5) * 1600, hsh(i, 6) * VH, 3, 3, PALE, (alpha === undefined ? 0.16 : alpha) * (0.4 + hsh(i, 7)), hsh(i, 8) * 0.5, 14); }
const txtCv = document.createElement('canvas');
function formText(str, cy, px, col) {
  txtCv.width = 1600; txtCv.height = Math.ceil(px * 1.5); const c = txtCv.getContext('2d'); c.clearRect(0, 0, 1600, txtCv.height);
  c.font = '900 ' + px + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText(str, 800, txtCv.height / 2);
  const im = c.getImageData(0, 0, 1600, txtCv.height).data, pts = [], stp = 4;
  for (let y = 0; y < txtCv.height; y += stp) for (let x = 0; x < 1600; x += stp) if (im[(y * 1600 + x) * 4 + 3] > 120) pts.push([x, y]);
  if (!pts.length) { formAmbient(); return; }
  for (let i = 0; i < PN; i++) { const pt = pts[Math.floor(hsh(i, 9) * pts.length)]; tgt(i, pt[0] + (hsh(i, 10) - 0.5) * 3, cy - txtCv.height / 2 + pt[1] + (hsh(i, 11) - 0.5) * 3, 4.2, 4.2, col || GOLD, 0.95, hsh(i, 12) * 0.9, 1.2); }
}
const BC = 60, BSP = 11;
const blockPos = i => [800 - BC * BSP / 2 + (i % BC) * BSP + 5, VH * 0.62 - 20 * BSP + Math.floor(i / BC) * BSP];
function formBlock() { for (let i = 0; i < PN; i++) { const b = blockPos(i); tgt(i, b[0], b[1], 7.5, 7.5, PALE, 0.62, hsh(i, 13) * 1.1, 0, 0); } }
const pKind = new Array(PN).fill(0); (function () { let idx = 7; [[12, 1], [13, 2], [200, 3]].forEach(([n, k]) => { for (let j = 0; j < n; j++) { idx = (idx + 97) % PN; while (pKind[idx]) idx = (idx + 1) % PN; pKind[idx] = k; } }); })();
function formClean() { for (let i = 0; i < PN; i++) if (pKind[i]) { const b = blockPos(i), ang = hsh(i, 14) * 6.28, d = 500 + hsh(i, 15) * 500; tgt(i, b[0] + Math.cos(ang) * d, b[1] + Math.sin(ang) * d * 0.7 + 200, 7.5, 7.5, pKind[i] === 3 ? GOLD : RED, 0, 0.9 + hsh(i, 16) * 1.2, 0); const p = P[i]; p.tr = pKind[i] === 3 ? 255 : 255; p.r = 255; p.g = pKind[i] === 3 ? 169 : 90; p.b = pKind[i] === 3 ? 77 : 74; } }
/* 日曆 */
const DN = D.daily.date.length, dayMs = 86400000, tDate = D.daily.date.map(s => Date.parse(s + 'T00:00:00Z'));
const t0wk = tDate[0] - ((new Date(tDate[0]).getUTCDay() + 6) % 7) * dayMs, tWeek = tDate.map(t => Math.floor((t - t0wk) / (7 * dayMs))), WN = tWeek[DN - 1] + 1;
const testStart = Date.parse(D.test_start + 'T00:00:00Z'), wOf = ms => Math.floor((ms - t0wk) / (7 * dayMs));
const HX = 130, HW = 14.6, HH = 46, WDN = ['一', '二', '三', '四', '五', '六', '日'];
const HY = () => VH * 0.40;
function heatCol(v) { const c = clamp((v - 100) / 380, 0, 1), e = c * c * 0.6 + c * 0.4; return [lerp(60, 255, e), lerp(44, 186, e), lerp(34, 92, e)]; }
let calMode = 'heat';
function formCalendar(mode, delay) {
  calMode = mode;
  for (let i = 0; i < PN; i++) {
    const d = Math.min(DN - 1, Math.floor(i / 4)), main = i % 4 === 0 && Math.floor(i / 4) < DN, w = tWeek[d], dw = D.daily.dow[d], m = D.daily.month[d];
    let col = heatCol(D.daily.tickets[d]), a = 1;
    if (mode === 'summer' && !(m === 7 || m === 8)) a = 0.16;
    if (mode === 'sunday' && dw !== 6) a = 0.16;
    if (mode === 'wed') { if (dw === 2) col = BLUE; else a = 0.16; }
    if (mode === 'split') col = tDate[d] >= testStart ? GOLD : [86, 124, 150];
    tgt(i, HX + w * HW + HW / 2, HY() + dw * HH + HH / 2, HW - 3, HH - 6, col, main ? a : 0, delay ? (w * 0.012 + hsh(i, 17) * 0.4) : 0, 0, 0);
  }
}
function drawCalendarLabels() {
  const al = ease((st - 1.2) / 0.8); if (al <= 0) return; g.globalAlpha = al;
  WDN.forEach((d, k) => tx('週' + d, HX - 16, HY() + k * HH + HH / 2, 19, (calMode === 'sunday' && k === 6) ? K.gold : (calMode === 'wed' && k === 2) ? K.blue : K.muted, 'right', 700));
  if (calMode !== 'split') for (let y = 2021; y <= 2022; y++) for (let m = 1; m <= 12; m += 2) { const ms = Date.UTC(y, m - 1, 1); if (ms < tDate[0] - 20 * dayMs || ms > tDate[DN - 1]) continue; tx((m === 1 ? y + ' 年 ' : '') + m + ' 月', HX + wOf(ms) * HW, HY() + 7 * HH + 22, 18, K.muted, 'left'); }
  if (calMode === 'summer') [2021, 2022].forEach(y => { const x = HX + wOf(Date.UTC(y, 7, 1)) * HW; glow(K.gold, 18); tx(y + ' 夏天', x, HY() - 44, 26, K.gold, 'center', 800); noglow(); });
  if (calMode === 'split') { const xs = HX + wOf(testStart) * HW; tx('學習：前 ' + R.split.train[2] + ' 天', HX + (xs - HX) / 2, HY() - 44, 26, '#8FB8D4', 'center', 800); glow(K.gold, 18); tx('考試：最後 ' + R.split.test[2] + ' 天', (xs + HX + WN * HW) / 2, HY() - 44, 26, K.gold, 'center', 800); noglow(); }
  g.globalAlpha = 1;
}

/* ---------- 情境：麵包店的一天 ---------- */
const UNIT = 5;
function makeDay(s, stock) {
  const ev = []; let remaining = stock, open = null, close = null;
  s.hours.forEach((h, k) => { const q = s.sold[k]; if (q > 0) { if (open === null) open = h; close = h + 1; const n = Math.max(1, Math.round(q / UNIT)); for (let j = 0; j < n; j++) { const th = h + (j + 0.5) / n, served = remaining > 0; if (served) remaining = Math.max(0, remaining - q / n); ev.push({ th, served, q: q / n }); } } });
  const fm = ev.find(e => !e.served);
  return { ev, open, close, stock, actual: s.actual, soldOutAt: fm ? fm.th : null, lost: Math.max(0, s.actual - stock), left: Math.max(0, stock - s.actual) };
}
const hhmm = h => String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0');
let day = null, dayT0 = 0, dayDur = 8, bk = { loaves: 0, people: [], clock: '', left: 0, sold: 0, miss: 0, stock: 0, flash: -9, was: false, label: '' };
function still(stock, label) { day = null; bk.loaves = Math.ceil(stock / UNIT); bk.people = []; bk.stock = stock; bk.left = stock; bk.sold = 0; bk.miss = 0; bk.clock = '07:00'; bk.label = label; bk.was = false; }
function play(d, dur, label) { day = d; dayT0 = now; dayDur = dur; bk.stock = d.stock; bk.label = label; bk.was = false; }
function updDay() {
  if (!day) return;
  const span = day.close - day.open, t = clamp((now - dayT0) / dayDur, 0, 1.1), h = day.open + span * t, walk = span * 1.7 / dayDur;
  let served = 0, missed = 0, n = 0; bk.people = [];
  for (const e of day.ev) {
    const p = (h - e.th) / walk + 0.5; if (p >= 0.5) { if (e.served) served += e.q; else missed += e.q; }
    n++; if (p < 0 || p > 1) continue;
    const zj = hsh(n, 20) - 0.5, stop = 800 + zj * 760;
    bk.people.push({ x: p < 0.5 ? lerp(1700, stop, ease(p / 0.5)) : lerp(stop, -100, Math.pow((p - 0.5) / 0.5, 1.6)), y: VH * 0.74 + hsh(n, 21) * 34, st: p < 0.5 ? 0 : (e.served ? 1 : 2) });
  }
  const done = t >= 1, sold = Math.min(served, day.stock, day.actual);
  bk.left = done ? day.left : Math.max(0, day.stock - sold); bk.sold = done ? Math.min(day.stock, day.actual) : sold; bk.miss = done ? day.lost : Math.min(missed, day.lost);
  bk.loaves = Math.ceil(bk.left / UNIT); bk.clock = hhmm(Math.min(h, day.close));
  if (!bk.was && bk.left <= 0 && day.lost > 0) { bk.was = true; bk.flash = now; }
}
function drawBakery() {
  const sy = VH * 0.36, fl = now - bk.flash, shake = fl < 0.5 ? Math.sin(fl * 60) * 7 * (1 - fl / 0.5) : 0;
  g.save(); g.translate(shake, 0);
  for (let r = 0; r < 3; r++) rr(350, sy + r * 92 + 68, 900, 5, 2.5, 'rgba(255,255,255,.16)');
  glow(K.gold, 14);
  for (let i = 0; i < Math.min(bk.loaves, 96); i++) { const r = Math.floor(i / 32), j = i % 32; rr(372 + j * 27.5, sy + r * 92, 13, 64, 6.5, '#FFB866'); }
  noglow();
  if (bk.loaves === 0 && bk.stock > 0 && (day || bk.was)) { g.globalAlpha = 0.5 + Math.sin(now * 5) * 0.25; tx('賣完了', 800, sy + 130, 64, K.red, 'center', 800); g.globalAlpha = 1; }
  rr(120, VH * 0.74 + 52, 1360, 3, 1.5, 'rgba(255,255,255,.10)');
  bk.people.forEach(p => { const c = p.st === 0 ? '#9FB1BD' : p.st === 1 ? K.gold : K.red; glow(c, p.st ? 16 : 6); circle(p.x, p.y, 13, c); if (p.st === 1) rr(p.x + 10, p.y - 26, 7, 30, 3.5, '#FFD9A6'); noglow(); });
  g.restore();
  num(bk.clock, 110, sy + 60, 96, K.ink, 'left'); tx(bk.label, 112, sy + 136, 22, K.soft, 'left', 700);
  const by = VH - 108, col = (lab, v, c, x) => { tx(lab, x, by - 34, 20, K.muted, 'left', 700); num(fmt(v), x, by + 12, 54, c, 'left'); };
  col('備了', bk.stock, K.ink, 380); col('架上還有', bk.left, K.gold, 620); col('賣出', bk.sold, K.blue, 880); col('買不到', bk.miss, K.red, 1100);
  if (fl < 0.6) { g.fillStyle = 'rgba(255,60,40,' + (0.28 * (1 - fl / 0.6)).toFixed(3) + ')'; g.fillRect(0, 0, 1600, VH); }
}

/* ---------- 圖表 ---------- */
const AXC = 'rgba(255,255,255,.38)', GRC = 'rgba(255,255,255,.075)';
function axes(x0, y0, x1, y1, o) {
  (o.yt || []).forEach(([py, l]) => { rr(x0, py - 0.5, x1 - x0, 1, 0, GRC); rr(x0 - 6, py - 0.75, 6, 1.5, 0, AXC); tx(l, x0 - 12, py, 17, K.muted, 'right'); });
  (o.xt || []).forEach(([px, l]) => { if (o.vgrid) rr(px - 0.5, y0, 1, y1 - y0, 0, GRC); rr(px - 0.75, y1, 1.5, 6, 0, AXC); tx(l, px, y1 + 21, 17, K.muted, 'center'); });
  if (!o.noY) rr(x0 - 0.75, y0, 1.5, y1 - y0, 0, AXC); rr(x0, y1 - 0.75, x1 - x0, 1.5, 0, AXC);
  if (o.xl) tx(o.xl, (x0 + x1) / 2, y1 + (o.xlDy || 50), 18, K.soft, 'center', 700);
  if (o.yl) { g.save(); g.translate(x0 - (o.ylDx || 64), (y0 + y1) / 2); g.rotate(-Math.PI / 2); tx(o.yl, 0, 0, 18, K.soft, 'center', 700); g.restore(); }
}
function legend(x, y, items) { items.forEach(([c, l, kind]) => { if (kind === 'line') rr(x, y - 2, 26, 4, 2, c); else if (kind === 'dash') { rr(x, y - 1.5, 10, 3, 1, c); rr(x + 16, y - 1.5, 10, 3, 1, c); } else rr(x + 4, y - 8, 18, 16, 4, c); tx(l, x + 34, y, 18, K.soft, 'left', 600); g.font = '600 18px ' + FONT; x += 34 + g.measureText(l).width + 30; }); }
const EV = R.eval_tickets;
const RACE = [['線性迴歸', EV['線性迴歸'].MAE, '最簡單'], ['隨機森林', EV['Random Forest'].MAE, ''], ['梯度提升', EV['HistGradientBoosting'].MAE, ''], ['Ridge', EV['Ridge'].MAE, ''], ['照上週備（經驗法）', EV['經驗法（上週同日）'].MAE, '']];
function drawRace() {
  const y0 = VH * 0.36, rowH = 74, x0 = 470, sc = 20;
  RACE.forEach(([n, v, note], i) => {
    const e = ease((st - 0.6 - i * 0.12) / 2.6), win = i === 0, hi = st > 4.2, y = y0 + i * rowH, cur = v * e;
    tx(n, x0 - 26, y + 22, 27, (hi && !win) ? K.muted : K.ink, 'right', 700);
    if (win && hi) glow(K.gold, 26); rr(x0, y, cur * sc, 44, 10, win ? K.gold : (i === 4 ? '#6C8696' : K.dimbar)); noglow();
    num(f1(cur), x0 + cur * sc + 16, y + 23, 30, (hi && !win) ? K.muted : K.ink, 'left');
    if (win && hi) { g.globalAlpha = ease((st - 4.2) / 0.5); tx('最準', x0 + v * sc + 96, y + 23, 28, K.gold, 'left', 800); g.globalAlpha = 1; }
  });
  const yb = y0 + 5 * rowH - 8; axes(x0, y0 - 16, x0 + 50 * sc, yb, { xt: [0, 10, 20, 30, 40, 50].map(v => [x0 + v * sc, String(v)]), vgrid: true, xl: '平均絕對誤差 MAE（張單／天，越短越好）' });
}
const ex = TE.date.indexOf('2022-08-15');
const BLK = [['平常的量', TE['c_基準'][ex], '#5E707C'], ['8 月旺季', TE['c_月份'][ex], K.gold], ['最近生意好', TE['c_近期銷量'][ex], '#FFC98A'], ['國定假日', TE['c_假日'][ex], K.red], ['天氣等', TE.lr[ex] - TE['c_基準'][ex] - TE['c_月份'][ex] - TE['c_近期銷量'][ex] - TE['c_假日'][ex], K.blue]];
function drawBlocks() {
  const base = VH - 150, sc = (base - VH * 0.34) / 500, x0 = 520, w = 230, xa = 880;
  axes(300, base - 520 * sc, xa + w + 40, base, { yt: [0, 100, 200, 300, 400, 500].map(v => [base - v * sc, String(v)]), yl: '每日來客（張單）', ylDx: 58 });
  let y = base, sum = 0;
  BLK.forEach(([n, v, c], i) => {
    const t = st - 1 - i * 1.25; if (t < 0) return; const h = Math.max(4, v * sc), e = ease(t / 0.7), drop = (1 - e) * -360;
    g.globalAlpha = ease(t / 0.3); if (i > 0) glow(c, 16); rr(x0, y - h + drop + 2, w, h - 4, 9, c); noglow();
    if (h > 34) num((i ? '+' : '') + fmt(v), x0 + w / 2, y - h / 2 + drop, 32, i === 0 || i === 2 ? '#0C1319' : '#0C1319', 'center');
    if (h > 34) tx(n, x0 - 24, y - h / 2, 26, K.ink, 'right', 700); else tx(n + ' +' + fmt(v), x0 + w + 20, y - h / 2 - 4, 22, K.soft, 'left', 700); g.globalAlpha = 1; y -= h; sum += v * e;
  });
  const ah = TE.actual[ex] * sc; g.strokeStyle = 'rgba(244,239,230,.75)'; g.lineWidth = 3; g.setLineDash([10, 8]); g.strokeRect(xa, base - ah, w, ah); g.setLineDash([]);
  tx('實際來客', xa + w / 2, base - ah / 2 - 26, 24, K.soft, 'center', 700); num(fmt(TE.actual[ex]), xa + w / 2, base - ah / 2 + 22, 56, K.ink, 'center');
  tx('模型的預測', x0 + w / 2, base + 30, 22, K.muted, 'center', 700);
  if (st > 1) { glow(K.gold, 20); num(fmt(sum), x0 + w / 2, y - 40, 60, K.gold, 'center'); noglow(); }
}
const dIdx = TE.date.indexOf('2022-07-21');
const ITB = IT.map(o => ({ o, p90: Math.max(0, o.lr[dIdx] + 1.2816 * o.sd) }));
function drawItems() {
  const base = VH - 190, unit = 170, ph = st < 2.6 ? 1 : st < 5.2 ? 2 : 3;
  axes(110, base - 2.1 * unit, 1490, base, { yt: [[base, '0'], [base - unit, '1 倍'], [base - 2 * unit, '2 倍']], yl: '備料量 ÷ 實際賣出', ylDx: 62 });
  if (ph >= 3) { g.strokeStyle = 'rgba(244,239,230,.6)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(110, base - unit); g.lineTo(1490, base - unit); g.stroke(); g.setLineDash([]); }
  ITB.forEach((b, i) => {
    const gx = 150 + i * 170, a = Math.max(1, b.o.actual[dIdx]), hh = (v, t) => clamp(v / a * unit, 4, 340) * ease(t / 0.8);
    rr(gx, base - hh(b.o.naive[dIdx], st - 0.4 - i * 0.07), 36, hh(b.o.naive[dIdx], st - 0.4 - i * 0.07), 7, '#6C8696');
    if (ph >= 2) { glow(K.gold, 14); const h2 = hh(b.p90, st - 2.6 - i * 0.07); rr(gx + 42, base - h2, 36, h2, 7, K.gold); noglow(); }
    if (ph >= 3) { const h3 = hh(a, st - 5.2 - i * 0.07); rr(gx + 84, base - h3, 36, h3, 7, K.ink); }
    tx(b.o.zh, gx + 60, base + 32, 22, K.ink, 'center', 700);
    num(fmt(b.o.naive[dIdx]), gx + 18, base + 66, 19, '#9FB8C8', 'center'); if (ph >= 2) num(fmt(b.p90), gx + 60, base + 66, 19, K.gold, 'center'); if (ph >= 3) num(fmt(a), gx + 102, base + 66, 19, K.ink, 'center');
  });
  const ly = VH * 0.30; rr(150, ly - 9, 22, 18, 4, '#6C8696'); tx('照上週備', 180, ly, 21, K.soft, 'left', 700);
  if (ph >= 2) { rr(310, ly - 9, 22, 18, 4, K.gold); tx('我們的建議', 340, ly, 21, K.gold, 'left', 700); }
  if (ph >= 3) { rr(490, ly - 9, 22, 18, 4, K.ink); tx('實際賣出', 520, ly, 21, K.ink, 'left', 700); }
}
function drawReplay() {
  const base = VH - 250, sc = 0.72, x = i => 110 + i * 11.75;
  const mode = st < 1.6 ? 0 : st < 8.2 ? 1 : 2, t1 = mode === 1 ? st - 1.6 : st - 8.2, sweep = mode === 0 ? 0 : clamp(t1 / 4.6, 0, 1) * TN;
  axes(104, base - 520 * sc, 1500, base, { yt: [0, 100, 200, 300, 400, 500].map(v => [base - v * sc, String(v)]), yl: '每日來客（張單）', ylDx: 56 });
  let shorts = 0;
  for (let i = 0; i < TN; i++) {
    const stock = mode === 1 ? TE.naive[i] : TE.lr[i] + 1.2816 * D.sigma, on = mode > 0 && i < sweep, short = on && TE.actual[i] > stock, h = TE.actual[i] * sc * ease((st - i * 0.006) / 0.8);
    if (short) { shorts++; glow(K.red, 12); } rr(x(i), base - h, 8.6, h, 3, short ? K.red : K.dimbar); noglow();
    if (on) { g.fillStyle = mode === 1 ? '#9FB8C8' : K.gold; g.fillRect(x(i) - 1.6, base - stock * sc - 2.5, 11.8, 5); }
  }
  ['06', '07', '08', '09'].forEach(m => { const i = TE.date.findIndex(d => d.slice(5, 7) === m); if (i >= 0) tx(+m + ' 月', x(i), base + 26, 19, K.muted, 'left'); });
  if (mode > 0) {
    const c = mode === 1 ? K.red : K.gold; glow(c, 26); num(String(shorts), 1500, VH * 0.34, 150, c, 'right'); noglow();
    tx(mode === 1 ? '天不夠賣（照上週備）' : '天不夠賣（照模型備）', 1500, VH * 0.34 + 92, 24, K.soft, 'right', 700);
    legend(110, base + 62, [[K.dimbar, '實際來客'], [K.red, '不夠賣的日子'], [mode === 1 ? '#9FB8C8' : K.gold, mode === 1 ? '照上週備的量' : '模型建議的量（P90）', 'line']]);
    if (mode === 2) { g.globalAlpha = 0.5; num('58', 1260, VH * 0.34, 80, K.red, 'right'); tx('→', 1300, VH * 0.34, 50, K.soft, 'center', 700); g.globalAlpha = 1; }
  }
}
function costCalc(q, m) { let p = 0, nv = 0; IT.forEach(o => { for (let i = 0; i < TN; i++) { const s = Math.max(0, o.lr[i] + zOf(q) * o.sd), a = o.actual[i]; p += o.price * Math.min(s, a) - o.price * (1 - m) * s; nv += o.price * Math.min(o.naive[i], a) - o.price * (1 - m) * o.naive[i]; } }); return [p, nv]; }
const CQ = [], CP = []; let CNV = 0, CBEST = 0; for (let q = 0.30; q <= 0.981; q += 0.01) { const r = costCalc(q, 0.6); CQ.push(q); CP.push(r[0]); CNV = r[1]; } CP.forEach((v, i) => { if (v > CP[CBEST]) CBEST = i; });
function drawCost() {
  const x0 = 200, x1 = 1400, y0 = VH * 0.36, y1 = VH - 190, pmin = Math.min(...CP, CNV) - 400, pmax = Math.max(...CP) + 500;
  const X = q => x0 + (x1 - x0) * (q - 0.30) / 0.68, Y = v => y1 - (y1 - y0) * (v - pmin) / (pmax - pmin);
  const yts = []; for (let v = Math.ceil(pmin / 2000) * 2000; v <= pmax; v += 2000) yts.push([Y(v), '€' + fmt(v)]);
  axes(x0, y0, x1, y1, { xt: [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map(q => [X(q), 'P' + Math.round(q * 100)]), yt: yts, vgrid: true, xl: '備料的服務水準（分位數）', yl: '118 天毛利', ylDx: 92 });
  tx('← 備得少（常常賣完）', x0, y1 + 50, 18, K.muted, 'left', 600); tx('備得多（常常剩下）→', x1, y1 + 50, 18, K.muted, 'right', 600);
  g.strokeStyle = '#9FB8C8'; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(x0, Y(CNV)); g.lineTo(x1, Y(CNV)); g.stroke(); g.setLineDash([]); tx('照上週備：賺 €' + fmt(CNV), x0 + 12, Y(CNV) + 26, 22, '#9FB8C8', 'left', 700);
  const prog = clamp((st - 0.8) / 5, 0, 1), upto = Math.floor(prog * (CQ.length - 1));
  glow(K.gold, 18); g.strokeStyle = K.gold; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= upto; i++) { i ? g.lineTo(X(CQ[i]), Y(CP[i])) : g.moveTo(X(CQ[i]), Y(CP[i])); } g.stroke(); noglow();
  const k = st < 5.8 ? upto : Math.round(lerp(upto, CBEST, ease((st - 5.8) / 1.2)));
  glow(K.gold, 26); circle(X(CQ[k]), Y(CP[k]), 13, '#FFE2BD'); noglow();
  num('€' + fmt(CP[k]), X(CQ[k]), Y(CP[k]) - 44, 40, K.gold, 'center');
  if (st > 7.2) { g.globalAlpha = ease((st - 7.2) / 0.6); tx('最賺的備法', X(CQ[CBEST]), Y(CP[CBEST]) - 92, 26, K.ink, 'center', 800); g.globalAlpha = 1; }
  tx('8 種熱賣麵包合計', x0, y0 - 30, 21, K.muted, 'left', 700);
  if (st > 7.6) { g.globalAlpha = ease((st - 7.6) / 0.6); tx('原理（報童模型）：最賺的服務水準 ＝ 毛利 ÷（毛利＋成本）', x1, y0 - 30, 21, K.soft, 'right', 700); g.globalAlpha = 1; }
}

/* ---------- 封面：雷達 ---------- */
const RCX = 1150, RCY = () => VH * 0.5, RR = 350;
function formRadar() {
  for (let i = 0; i < PN; i++) {
    if (i % 3 === 0) { const ring = (Math.floor(i / 3) % 4) + 1, a = hsh(i, 30) * 6.2832, r = RR * ring / 4; tgt(i, RCX + Math.cos(a) * r, RCY() + Math.sin(a) * r, 2.6, 2.6, ring === 4 ? GOLD : PALE, 0.55, hsh(i, 31) * 1.2, 0.6); }
    else tgt(i, hsh(i, 5) * 1600, hsh(i, 6) * VH, 3, 3, PALE, 0.12 * (0.4 + hsh(i, 7)), hsh(i, 8) * 0.5, 14);
  }
}
const RBL = ITB.map((b, i) => ({ zh: b.o.zh, v: b.p90, a: -2.3 + i * 0.83 + hsh(i, 40) * 0.25, r: RR * (0.34 + hsh(i, 41) * 0.52) }));
function drawRadar() {
  const cx = RCX, cy = RCY(), a0 = st * 0.9 - 1.2, show = ease((st - 0.4) / 1.2);
  g.globalAlpha = show;
  g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx - RR, cy); g.lineTo(cx + RR, cy); g.moveTo(cx, cy - RR); g.lineTo(cx, cy + RR); g.stroke();
  g.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 60; k++) { g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, RR, a0 - (k + 1) * 0.028, a0 - k * 0.028 + 0.004); g.closePath(); g.fillStyle = 'rgba(255,169,77,' + (0.20 * Math.pow(1 - k / 60, 1.6)).toFixed(3) + ')'; g.fill(); }
  g.globalCompositeOperation = 'source-over';
  glow(K.gold, 22); g.strokeStyle = K.gold; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * RR, cy + Math.sin(a0) * RR); g.stroke(); circle(cx, cy, 7, K.gold); noglow();
  RBL.forEach(b => {
    const d = ((a0 - b.a) % 6.2832 + 6.2832) % 6.2832, seen = a0 > b.a, lit = seen ? clamp(1 - d / 5.6, 0.22, 1) : 0, pop = seen && d < 0.5 ? 1 + (0.5 - d) * 1.2 : 1;
    if (lit <= 0) return; const x = cx + Math.cos(b.a) * b.r, y = cy + Math.sin(b.a) * b.r;
    g.globalAlpha = show * lit; glow(K.gold, 24); circle(x, y, 8 * pop, '#FFE2BD'); noglow();
    tx(b.zh, x + 18, y - 9, 20, K.ink, 'left', 700); num(fmt(b.v), x + 18, y + 15, 19, K.gold, 'left');
  });
  g.globalAlpha = 1;
}

/* ---------- 方法與原理（新增場次用的動畫） ---------- */
const PIPE = [['蒐集', '23 萬筆交易＋天氣＋假日'], ['清理', '去重、退貨、離群值'], ['探索', '季節、星期、時段'], ['檢定', 't-test、ANOVA'], ['選模型', '5 種方法'], ['訓練調參', '時序交叉驗證'], ['評估', '誤差＋缺貨天數']];
function drawPipeline() {
  const y = VH * 0.52, x = i => 170 + i * 210, prog = clamp((st - 0.6) / 4.2, 0, 1);
  rr(170, y - 2, 1260, 4, 2, 'rgba(255,255,255,.10)');
  glow(K.gold, 16); rr(170, y - 2.5, 1260 * prog, 5, 2.5, K.gold); noglow();
  PIPE.forEach(([n, d], i) => {
    const on = prog >= i / 6 - 0.001, e = ease((st - 0.6 - i * 0.7) / 0.5);
    if (on) glow(K.gold, 22); circle(x(i), y, on ? 30 + 6 * (1 - e) : 26, on ? K.gold : '#2A3843'); noglow();
    num(String(i + 1), x(i), y + 1, 28, on ? '#0C1319' : K.muted, 'center');
    g.globalAlpha = on ? 1 : 0.35; tx(n, x(i), y + 70, 30, K.ink, 'center', 800); tx(d, x(i), y + 108, 18, K.soft, 'center', 500); g.globalAlpha = 1;
  });
}
const FX = TE.naive, FY = TE.actual, FMX = FX.reduce((a, b) => a + b, 0) / TN, FMY = FY.reduce((a, b) => a + b, 0) / TN;
const FB = FX.reduce((s, v, i) => s + (v - FMX) * (FY[i] - FMY), 0) / FX.reduce((s, v) => s + (v - FMX) * (v - FMX), 0);
function drawFit() {
  const x0 = 1010, x1 = 1500, y0 = VH * 0.34, y1 = VH - 180, X = v => x0 + (x1 - x0) * (v - 120) / 400, Y = v => y1 - (y1 - y0) * (v - 120) / 400;
  axes(x0, y0, x1, y1, { xt: [200, 300, 400, 500].map(v => [X(v), String(v)]), yt: [200, 300, 400, 500].map(v => [Y(v), String(v)]), vgrid: true, xl: '上週同一天的來客（張）', yl: '當天實際來客（張）', ylDx: 54 });
  const k = ease((st - 1.4) / 3.2), b = FB * k, a = FMY - b * FMX; let sse = 0;
  g.strokeStyle = 'rgba(255,90,74,.55)'; g.lineWidth = 1.5;
  for (let i = 0; i < TN; i++) { const p = a + b * FX[i]; sse += (FY[i] - p) * (FY[i] - p); if (st > 0.8) { g.beginPath(); g.moveTo(X(FX[i]), Y(FY[i])); g.lineTo(X(FX[i]), Y(p)); g.stroke(); } }
  for (let i = 0; i < TN; i++) { g.globalAlpha = ease((st - i * 0.006) / 0.5); circle(X(FX[i]), Y(FY[i]), 4, '#C3CDD3'); } g.globalAlpha = 1;
  if (st > 0.8) { glow(K.gold, 16); g.strokeStyle = K.gold; g.lineWidth = 4; g.beginPath(); g.moveTo(X(130), Y(a + b * 130)); g.lineTo(X(500), Y(a + b * 500)); g.stroke(); noglow(); tx('誤差（紅線）平方和', x1, y0 + 4, 18, K.muted, 'right'); num(fmt(sse / 1000) + ' 千', x1, y0 + 34, 30, K.red, 'right'); }
}
function drawFolds() {
  const x0 = 110, w = 700, y0 = VH * 0.37, rowH = 62;
  tx('2021/01', x0, y0 - 24, 17, K.muted, 'left'); tx('訓練期 469 天', x0 + w / 2, y0 - 24, 17, K.muted, 'center'); tx('2022/06', x0 + w, y0 - 24, 17, K.muted, 'right');
  for (let f = 0; f < 5; f++) {
    const t = st - 0.6 - f * 0.7; if (t < 0) break; const e = ease(t / 0.6), tr = w * (f + 1) / 6, va = w / 6, y = y0 + f * rowH;
    rr(x0, y, w, 38, 8, 'rgba(255,255,255,.05)'); rr(x0, y, tr * e, 38, 8, '#567C96');
    if (e > 0.6) { glow(K.gold, 14); rr(x0 + tr + 3, y, va * ease((t - 0.4) / 0.5) - 3, 38, 8, K.gold); noglow(); }
    tx('第 ' + (f + 1) + ' 次', x0 - 14, y + 20, 19, K.muted, 'right', 700);
  }
  rr(x0, y0 + 5 * rowH + 14, 22, 16, 4, '#567C96'); tx('用過去的資料學習', x0 + 32, y0 + 5 * rowH + 22, 19, K.soft, 'left', 700);
  rr(x0 + 250, y0 + 5 * rowH + 14, 22, 16, 4, K.gold); tx('用接下來的一段驗證', x0 + 282, y0 + 5 * rowH + 22, 19, K.soft, 'left', 700);
}
const MP = D.models_pred || {}, ORD = TE.actual.map((v, i) => i).sort((a, b) => TE.actual[a] - TE.actual[b]);
const smo = arr => ORD.map((_, k) => { let s = 0, n = 0; for (let j = Math.max(0, k - 6); j <= Math.min(TN - 1, k + 6); j++) { s += arr[ORD[j]]; n++; } return s / n; });
const XA = smo(TE.actual), XL = smo(MP['線性迴歸'] || TE.lr), XR = smo(MP['Random Forest'] || TE.lr), XH = smo(MP['HistGradientBoosting'] || TE.lr);
function drawExtrap() {
  const x0 = 170, x1 = 1330, y0 = VH * 0.34, y1 = VH - 170, X = k => x0 + (x1 - x0) * k / (TN - 1), Y = v => y1 - (y1 - y0) * (v - 150) / 360;
  axes(x0, y0, x1, y1, { yt: [200, 300, 400, 500].map(v => [Y(v), String(v)]), xt: [1, 30, 60, 90, 118].map(k => [X(k - 1), '第 ' + k + ' 天']), xl: '考試期 118 天，依實際來客由少到多排序', yl: '每日來客（張，13 日平滑）', ylDx: 58 });
  g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(x0, Y(R.train_max)); g.lineTo(x1, Y(R.train_max)); g.stroke(); g.setLineDash([]);
  tx('去年看過的最高紀錄：' + fmt(R.train_max) + ' 張', x0 + 6, Y(R.train_max) - 16, 19, K.soft, 'left', 700);
  const upto = Math.floor(clamp((st - 0.8) / 4, 0, 1) * (TN - 1));
  const line = (arr, c, w, gl) => { if (gl) glow(c, 14); g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); for (let k = 0; k <= upto; k++) k ? g.lineTo(X(k), Y(arr[k])) : g.moveTo(X(k), Y(arr[k])); g.stroke(); noglow(); };
  line(XA, K.ink, 3.5); line(XR, '#6FA8C9', 4); line(XH, '#4E86A8', 3); line(XL, K.gold, 4.5, true);
  if (upto >= TN - 2) { const k = TN - 1; tx('實際', X(k) + 12, Y(XA[k]), 22, K.ink, 'left', 800); tx('線性迴歸', X(k) + 12, Y(XL[k]) + 2, 22, K.gold, 'left', 800); tx('隨機森林', X(k) + 12, Y(XR[k]) + 4, 20, '#6FA8C9', 'left', 700); tx('梯度提升', X(k) + 12, Y(XH[k]) + 28, 20, '#4E86A8', 'left', 700); }
}
const erf = x => { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
function drawBell() {
  const cx = 800, base = VH - 210, sx = 150, hh = VH * 0.36, zc = 1.2816 * ease((st - 1.6) / 3.2), Yz = z => base - hh * Math.exp(-z * z / 2);
  g.beginPath(); g.moveTo(cx - 3.4 * sx, base); for (let z = -3.4; z <= zc + 0.001; z += 0.04) g.lineTo(cx + z * sx, Yz(z)); g.lineTo(cx + zc * sx, base); g.closePath(); g.fillStyle = 'rgba(255,169,77,.28)'; g.fill();
  glow(K.gold, 14); g.strokeStyle = K.gold; g.lineWidth = 4; g.beginPath(); for (let z = -3.4; z <= 3.4; z += 0.04) z === -3.4 ? g.moveTo(cx + z * sx, Yz(z)) : g.lineTo(cx + z * sx, Yz(z)); g.stroke(); noglow();
  axes(cx - 3.5 * sx, base - hh, cx + 3.5 * sx, base, { noY: true, xt: [-3, -2, -1, 0, 1, 2, 3].map(z => [cx + z * sx, (z > 0 ? '+' : z < 0 ? '−' : '') + Math.abs(Math.round(z * D.sigma))]) });
  tx('實際 − 預測（張）', cx + 3.5 * sx + 14, base + 21, 17, K.muted, 'left');
  rr(cx - 1, base - hh, 2, hh, 1, 'rgba(255,255,255,.35)'); tx('模型的預測', cx, base + 54, 22, K.soft, 'center', 700);
  if (st > 1.6) { rr(cx + zc * sx - 1.5, Yz(zc) - 26, 3, base - Yz(zc) + 26, 1.5, K.ink); tx('建議備貨量', cx + Math.max(zc, 0.95) * sx, base + 54, 22, K.gold, 'left', 800); tx('預測 + ' + (zc * D.sigma).toFixed(0) + ' 張', cx + Math.max(zc, 0.95) * sx, base + 82, 20, K.soft, 'left'); }
  glow(K.gold, 22); num((50 * (1 + erf(zc / Math.SQRT2))).toFixed(0) + '%', cx - 60, base - hh * 0.42, 84, K.gold, 'center'); noglow(); tx('的日子夠賣', cx - 60, base - hh * 0.42 + 62, 22, K.soft, 'center', 700);
}

/* ---------- Ridge／隨機森林／梯度提升 的原理（數字為示意） ---------- */
function drawAlgos() {
  const top = VH * 0.33, bot = VH - 150, BL = '#6FA8C9';
  const panel = (x, w, title, sub, t0) => { const e = ease((st - t0) / 0.6); g.globalAlpha = e; rr(x, top, w, bot - top, 18, 'rgba(255,255,255,.035)'); tx(title, x + 28, top + 40, 32, K.gold, 'left', 800); tx(sub, x + 28, top + 78, 20, K.soft, 'left', 500); g.globalAlpha = 1; return e; };
  /* 1. Ridge：把每個係數往 0 縮 */
  if (panel(70, 440, 'Ridge', '線性迴歸，再加一個「煞車」', 0.4) > 0.2) {
    const k = 1 - 0.38 * ease((st - 1.6) / 2.2), rows = [['八月', 300], ['週日', 250], ['假日', 215], ['上週銷量', 170], ['氣溫', 80]];
    rows.forEach(([n, w], i) => { const y = top + 128 + i * 50; tx(n, 190, y + 14, 20, K.soft, 'right', 600); rr(204, y, w, 28, 6, 'rgba(255,255,255,.10)'); glow(K.gold, 10); rr(204, y, w * k, 28, 6, K.gold); noglow(); });
    tx('灰：線性迴歸算出的影響', 98, bot - 62, 18, K.muted, 'left'); tx('金：Ridge 把每個影響都縮小一點', 98, bot - 34, 18, K.muted, 'left');
  }
  /* 2. 隨機森林：一棵樹問問題，很多棵樹取平均 */
  if (panel(580, 440, '隨機森林', '很多棵決策樹，各猜各的再平均', 4.6) > 0.2) {
    const t = st - 5.2, cx = 800, y0 = top + 112, node = (x, y, s, on, w) => { rr(x - (w || 62), y, (w || 62) * 2, 36, 9, on ? K.gold : '#2A3843'); tx(s, x, y + 19, 19, on ? '#0C1319' : K.soft, 'center', 800); };
    const ln = (x1, y1, x2, y2, on) => { g.strokeStyle = on ? K.gold : 'rgba(255,255,255,.22)'; g.lineWidth = on ? 3 : 1.5; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const a = t > 0.6, b = t > 1.3, c = t > 2;
    ln(cx, y0 + 36, cx - 105, y0 + 64, a); ln(cx, y0 + 36, cx + 105, y0 + 64, false);
    ln(cx - 105, y0 + 100, cx - 160, y0 + 128, b); ln(cx - 105, y0 + 100, cx - 50, y0 + 128, false); ln(cx + 105, y0 + 100, cx + 50, y0 + 128, false); ln(cx + 105, y0 + 100, cx + 160, y0 + 128, false);
    node(cx, y0, '是夏天嗎？', t > 0, 72); node(cx - 105, y0 + 64, '是週日嗎？', a, 66); node(cx + 105, y0 + 64, '是週日嗎？', false, 66);
    [[-160, 410], [-50, 330], [50, 260], [160, 200]].forEach(([dx, v], i) => node(cx + dx, y0 + 128, String(v), i === 0 && b, 44));
    if (c) { const votes = [410, 385, 398, 372, 405]; tx('其他的樹問不同的問題：', 608, y0 + 204, 18, K.muted, 'left');
      votes.forEach((v, i) => { const e = ease((t - 2 - i * 0.35) / 0.4); g.globalAlpha = e; rr(612 + i * 78, y0 + 222, 66, 34, 8, i ? '#2A3843' : K.gold); tx(String(v), 645 + i * 78, y0 + 240, 19, i ? K.soft : '#0C1319', 'center', 800); g.globalAlpha = 1; });
      if (t > 4) { g.globalAlpha = ease((t - 4) / 0.5); tx('平均', 760, bot - 36, 22, K.soft, 'right', 700); glow(K.gold, 16); num('394', 775, bot - 36, 40, K.gold, 'left'); noglow(); tx('張', 860, bot - 34, 20, K.soft, 'left'); g.globalAlpha = 1; } }
  }
  /* 3. 梯度提升：一棵接一棵，補上還差的部分 */
  if (panel(1090, 440, '梯度提升', '一棵接一棵，補上還差的部分', 10.4) > 0.2) {
    const t = st - 11, x0 = 1130, base = bot - 70, H = bot - top - 220, Y = v => base - H * v / 420, steps = [240, 320, 365, 385, 392];
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.setLineDash([8, 7]); g.beginPath(); g.moveTo(x0, Y(394)); g.lineTo(x0 + 370, Y(394)); g.stroke(); g.setLineDash([]);
    tx('實際 394', x0, Y(394) - 16, 19, K.ink, 'left', 700);
    steps.forEach((v, i) => { const e = ease((t - i * 0.8) / 0.6); if (e <= 0) return; const prev = i ? steps[i - 1] : 0, x = x0 + i * 74;
      rr(x, Y(prev), 56, base - Y(prev), 6, '#3A5567'); glow(K.gold, 10); rr(x, Y(prev + (v - prev) * e), 56, Y(prev) - Y(prev + (v - prev) * e), 6, K.gold); noglow();
      g.globalAlpha = e; tx(i ? '+' + (v - prev) : String(v), x + 28, Y(v) - 16, 19, K.gold, 'center', 800); tx('第' + (i + 1) + '棵', x + 28, base + 22, 17, K.muted, 'center'); g.globalAlpha = 1; });
    if (t > 4.6) { g.globalAlpha = ease((t - 4.6) / 0.5); tx('金色＝這一棵補上的量，越補越接近', x0, bot - 14, 18, K.muted, 'left'); g.globalAlpha = 1; }
  }
}
/* ---------- 場次（每場進場後自動播放） ---------- */
function cap(html) { const el = $('#cap'); if (!el) return; el.classList.remove('on'); setTimeout(() => { el.innerHTML = html; el.classList.add('on'); }, 240); }
const shell = (eb, fn, body) => `<div class="eb">${eb}</div><h1 id="cap"></h1>${body || '<div class="sp"></div>'}${fn ? `<div class="fn">${fn}</div>` : ''}`;
const cmp = (t, nm, a, av, b, bv, ok, verdict) => `<div class="cmp" data-t="${t}"><div class="nm">${nm}</div><div class="bars"><div class="bar" style="--w:${av / Math.max(av, bv) * 78}%"><span>${a}</span></div><div class="bar s" style="--w:${bv / Math.max(av, bv) * 78}%"><span>${b}</span></div></div><div class="vd ${ok ? 'g' : 'm'}">${verdict}</div></div>`;
function storyCues(key, d1, d2) {
  const s = ST[key], dn = makeDay(s, Math.round(s.naive)), dm = makeDay(s, Math.round(s.p90)), short = key === 'short', date = +s.date.slice(5, 7) + '/' + +s.date.slice(8);
  return [
    [0, () => { cap(short ? `${date} 國慶日。上週同一天賣 ${fmt(s.naive)} 條長棍，<br>老闆照樣備了 <b class="g">${fmt(s.naive)} 條</b>。` : `${date}。上週同一天賣了 ${fmt(s.naive)} 條，<br>老闆照樣備了 <b class="g">${fmt(s.naive)} 條</b>。`); still(dn.stock, '照上週的量備'); }],
    [2.6, () => play(dn, d1, '照上週的量備')],
    [2.6 + d1 + 0.4, () => cap(short ? `<b class="r">${hhmm(dn.soldOutAt)}</b> 就賣完了。後面 <b class="r">${fmt(dn.lost)} 條</b>的生意，沒做到。` : `打烊了，還剩 <b class="r">${fmt(dn.left)} 條</b>賣不掉。`)],
    [2.6 + d1 + 4.6, () => { cap(`如果照我們的預測，備 <b class="g">${fmt(dm.stock)} 條</b>呢？`); still(dm.stock, '照模型的預測備'); }],
    [2.6 + d1 + 6.6, () => play(dm, d2, '照模型的預測備')],
    [2.6 + d1 + 6.6 + d2 + 0.4, () => cap(short ? `幾乎撐到打烊，只差 <b class="g">${fmt(dm.lost)} 條</b>。` : `只剩 <b class="g">${fmt(dm.left)} 條</b>，少了一半以上。`)]
  ];
}
const CL = R.clean_log, simRow = n => R.sim.find(s => s['策略'] === n), NVD = simRow('經驗法：照上週同日')['缺貨天數'], P90D = simRow('線性迴歸 P90')['缺貨天數'];
const LRm = EV['線性迴歸'], NVm = EV['經驗法（上週同日）'], NW = R.newsvendor, tst = k => R.tests.find(t => t['假設（H1）'].includes(k));
const bagL = ITB.filter(b => /BAGUETTE|BANETTE/.test(b.o.key)).reduce((s, b) => s + b.p90, 0), bagV = ITB.filter(b => /CROISSANT|CHOCOLAT/.test(b.o.key)).reduce((s, b) => s + b.p90, 0);
const bagS = ITB.filter(b => /SPECIAL/.test(b.o.key)).reduce((s, b) => s + b.p90, 0), bagM = ITB.filter(b => /SANDWICH/.test(b.o.key)).reduce((s, b) => s + b.p90, 0);
const nBetter = R.items.filter(r => r['線性迴歸 WAPE(%)'] < r['經驗法 WAPE(%)']).length;

const S = [
  { tag: '', html: () => `<div class="eb">資料科學實務｜期末報告</div><div class="sp"></div><div style="font-size:8rem;font-weight:800;line-height:1.05;letter-spacing:-.02em" data-t="0.2">備料雷達</div><div class="line" data-t="1" style="max-width:34rem;margin-top:1rem">預測明天每種麵包賣幾個，<br><span class="g">備料準了，耗材自然就準。</span></div><div class="sp"></div><div class="fn" data-t="1.8" style="font-size:1.2rem">組長 <b>柯智薰 D1309307</b><br>組員 <b>魏士斌 D1349715</b>・<b>洪佳欣 D1349919</b>・<b>黃彥程 D1349358</b></div>`,
    form: formRadar, draw: drawRadar,
    say: '大家好，我是柯智薰，今天代表我們這組來報告，我們的題目叫做「備料雷達」。那我們想解決的事情其實很單純，就是幫麵包店預測，明天每一種麵包大概會賣幾個。' },
  { tag: '情境', html: () => shell('一個真實的日子｜備太少'), form: () => formAmbient(0.10), cues: storyCues('short', 8, 8), upd: updDay, draw: drawBakery,
    say: '那在開始之前，我想先帶大家看一個真實發生的日子。這天是法國的國慶日，老闆就照上禮拜的量，備了 219 條長棍，結果呢，才十點多就賣光了，後面等於有兩百多條的生意都沒做到。那如果當初是照我們的預測，備 451 條的話，其實幾乎可以撐到打烊。' },
  { tag: '情境', html: () => shell('另一個真實的日子｜備太多'), form: () => formAmbient(0.10), cues: storyCues('over', 6, 6), upd: updDay, draw: drawBakery,
    say: '那反過來，備太多其實也會出事。像這一天，老闆一樣照上禮拜的量備了 455 條，結果只賣掉 196 條，就剩下兩百多條。那如果照我們的預測來備的話，剩下來的量可以少一半以上。' },
  { tag: '目標', html: () => `<div class="eb">所以我們想做的事</div><div class="sp"></div><div class="line m" data-t="0.3">備太少，客人買不到。　備太多，只能丟掉。</div><div class="big" data-t="1.6">預測明天<span class="g">每種麵包</span>賣幾個</div><div class="line" data-t="3.2">期中老師的建議：<span class="g">餐點預測準了，耗材自然就準。</span></div><div class="sp"></div>`,
    form: () => formAmbient(0.22),
    say: '所以說，備太少客人買不到，備太多又只能丟掉，兩邊都是損失。那我們的目標其實就很簡單，就是去預測明天每一種麵包會賣幾個。然後期中的時候老師也有提醒我們，說只要餐點預測準了，耗材自然就會準，所以期末我們就專心把餐點預測這件事做好。' },
  { tag: '資料探索與前處理 20%', html: () => shell('資料從哪裡來', `資料來源：<b>Kaggle French Bakery Daily Sales</b>（2021/01–2022/09，149 種品項）｜外部資料：<b>Open-Meteo 天氣 API</b>、<b>法國國定假日與宵禁期間</b>｜Notebook 會自動下載，結果可重現`, `<div class="sp"></div><div class="row" style="justify-content:space-between;align-items:flex-end"><div class="col" data-t="2.4"><span class="chip">日期・時間</span><span class="chip">單號</span><span class="chip">品名・數量・單價</span></div><div class="col" data-t="4" style="align-items:flex-end"><span class="chip g">＋ 每天的天氣</span><span class="chip g">＋ 國定假日</span></div></div>`),
    form: formBlock, cues: [[0, () => cap(`一家法國麵包店，<span class="g">234,005 筆</span>真實交易`)], [4, () => cap(`再加上兩樣外部資料：<span class="g">天氣</span>和<span class="g">假日</span>`)]],
    say: '那先講資料。我們用的是一家法國麵包店 21 個月的真實交易紀錄，總共大概 23 萬筆，畫面上每一個亮點就代表 100 筆。然後我們另外還加了兩樣資料進來，一個是每天的天氣，另一個是國定假日。這份資料是從 Kaggle 上面取得的公開資料集，時間是從 2021 年 1 月到 2022 年 9 月。它的欄位其實很單純，就是日期、時間、發票號碼、品名、數量，還有單價，所以每一筆就是客人買了一樣東西。那天氣的部分，我們是從品項裡面的地方甜點，去推測這家店大概在法國西部的南特，然後再用天氣的 API 把當地每天的最高溫跟降雨量抓回來。' },
  { tag: '資料探索與前處理 20%', html: () => shell('資料清理', `刪除完全重複 <b>${fmt(CL['刪除完全重複列'])}</b> 筆、數量 ≤ 0 的退貨 <b>${fmt(CL['刪除數量 ≤ 0（退貨／更正）'])}</b> 筆、切麵包服務 <b>${fmt(CL['刪除 COUPE（切麵包服務，非商品）'])}</b> 筆｜價格字串轉數值｜離群值截尾於 99.9 百分位（${R.qty_capped_rows} 筆）｜星期、月份 One-hot 編碼（drop first）`),
    form: () => { formBlock(); P.forEach(p => { p.t0 = now; p.x = p.tx; p.y = p.ty; p.a = 0.62; p.w = p.h = 7.5; p.wob = 0; }); },
    cues: [[0, () => cap('先把重複的、退貨的、不是商品的挑掉')], [1, formClean], [3.4, () => cap(`<span class="r">挑掉 ${fmt(CL['原始筆數'] - CL['清理後筆數'])} 筆</span>，剩下 <span class="g">${fmt(CL['清理後筆數'])} 筆</span>乾淨的資料`)]],
    say: '資料拿到之後，第一步當然就是清理。像是重複的紀錄、退貨，還有「切麵包」這種其實不算商品的項目，這些我們都把它挑掉。那總共挑掉了大概兩萬兩千筆，最後剩下 21 萬筆乾淨的資料。細一點來講的話，重複的有一千兩百多筆，退貨大概一千三百筆，那最多的其實是「切麵包」這個服務，就佔了快兩萬筆。另外我們也處理了離群值，就是有少數幾筆一次買非常多的訂單，我們把它壓在一個上限，這樣才不會因為一兩張大單，就把整天的數字拉歪。' },
  { tag: '資料探索與前處理 20%', html: () => shell('探索性分析（EDA）', `每一格是一個營業日，共 <b>${R.open_days}</b> 天；亮度＝當天來客數（交易單數）`),
    form: () => formCalendar('heat', true),
    cues: [[0, () => cap('把 600 天排成一張日曆：<span class="g">越亮，客人越多</span>')], [4.2, () => { formCalendar('summer'); cap(`每年 7、8 月，客人是平常的 <span class="g">${R.summer_ratio} 倍</span>`); }], [8.2, () => { formCalendar('sunday'); cap('一週裡面，<span class="g">週日</span>最忙'); }], [11.6, () => { formCalendar('wed'); cap(`<span class="b">週三</span>常常沒開：${R.closed_days} 個公休日有 ${R.closed_wed} 天是週三`); }]],
    draw: drawCalendarLabels,
    say: '接下來是探索。我們把 600 個營業日排成一張日曆，越亮就代表那天客人越多。那從這張圖其實可以看到三件事：第一個是每年七、八月特別亮，客人大概是平常的 1.8 倍；第二個是一個禮拜裡面，禮拜天最忙；然後第三個，禮拜三常常是公休。用數字來講的話，週末平均一天是 261 張單，平日是 211 張，差了大概兩成多。另外我們也看了氣溫，天氣越熱客人是會越多沒錯，不過這個關係其實不算強，主要還是季節在影響。' },
  { tag: '資料探索與前處理 20%', html: () => shell('統計檢定', `方法：兩組比較用 <b>Welch t-test</b>，多組比較用 <b>ANOVA</b>，顯著水準 0.05｜週末 p = ${tst('週末')['p 值']}、月份 F = ${tst('月份')['統計量']}、假日 p = ${tst('國定假日')['p 值']}、雨天 p = ${tst('雨天')['p 值']}`,
      `<div class="sp"></div>${cmp(0.8, '週末 vs 平日', '週末 261 張', 261, '平日 211 張', 211, 1, '有差')}${cmp(1.8, '假日 vs 一般日', '假日 312 張', 312, '一般 224 張', 224, 1, '有差')}${cmp(2.8, '夏天 vs 其他月', '7–8 月', 1.8, '其他月份', 1, 1, '有差')}${cmp(3.8, '雨天 vs 晴天', '雨天 187 張', 187, '沒下雨 195 張', 195, 0, '沒差')}<div class="sp"></div>`),
    form: () => formAmbient(0.10), cues: [[0, () => cap('這些差別是真的，還是剛好？')], [5.2, () => cap('週末、假日、季節<span class="g">真的有影響</span>；下雨<span class="m">其實沒差</span>')]],
    say: '不過這些差別到底是真的，還是只是剛好而已？所以我們就用統計檢定來確認。那結果是，週末、假日、季節這幾個都有顯著的差異；比較意外的是，下雨其實沒什麼影響。所以到這邊，我們大概就知道模型應該要看哪些因素了。舉幾個數字：假日平均一天 312 張，非假日是 224 張，這個差距非常明顯。那下雨天是 187 張、沒下雨是 195 張，看起來有差，可是檢定出來其實不顯著，也就是說這個差距很可能只是剛好。另外還有一個我們猜錯的地方，我們原本以為疫情宵禁的時候生意會比較差，結果資料顯示那段時間反而比較好，所以我們就照資料把說法改過來。這也提醒我們，直覺不一定對，還是要先檢定過再說。' },
  { tag: '模型選擇與訓練 20%', html: () => shell('怎麼訓練、怎麼考試', `依時間切分 80／20（不隨機切，避免資料洩漏）｜特徵 10 個：星期、月份、氣溫、降雨、假日、假日前一天、宵禁、7／14 天前與前一週平均銷量｜調參：<b>GridSearchCV × TimeSeriesSplit(5)</b>`,
      `<div class="sp"></div><div class="row" data-t="5.4" style="justify-content:center;flex-wrap:wrap"><span class="chip">照上週備</span><span class="chip">線性迴歸</span><span class="chip">Ridge</span><span class="chip">隨機森林</span><span class="chip">梯度提升</span></div>`),
    form: () => formCalendar('split'), cues: [[0, () => cap(`用前 ${R.split.train[2]} 天<span class="b">學習</span>，拿最後 ${R.split.test[2]} 天<span class="g">考試</span>`)], [5, () => cap('讓 <span class="g">5 種方法</span>來比賽，看誰猜得最準')]], draw: drawCalendarLabels,
    say: '那我們要怎麼知道模型到底準不準呢？我們的做法是，讓模型先用前面的 469 天去學習，然後再拿它完全沒看過的最後 118 天來考試，這樣才不會偷看到答案。接著我們就讓五種方法來比賽，從最簡單的「照上週備」，一直到比較複雜的隨機森林跟梯度提升。這邊要補充一下，為什麼我們不用一般常見的隨機切分？因為這是有時間順序的資料，如果隨機切的話，模型就等於可以拿未來的資料去猜過去，那成績會好看，可是實際上線的時候根本做不到。所以我們是照時間切，前面八成學習、後面兩成考試。' },
  { tag: '評估與調參 10%', html: () => shell('比賽結果（考試期 118 天）', `每日來客 <b>MAPE ${f1(NVm['MAPE(%)'])}% → ${f1(LRm['MAPE(%)'])}%</b>、<b>R² ${LRm['R²'].toFixed(2)}</b>｜滾動式評估（每週重新訓練）後排名不變，線性迴歸 MAE ${f1(R.rolling.find(r => r['模型'] === '線性迴歸')['滾動式 MAE'])}｜訓練期最高 ${fmt(R.train_max)} 張／天，測試期 ${fmt(R.test_max)} 張`),
    form: () => formAmbient(0.10), cues: [[0, () => cap('誰猜得最準？')], [4.4, () => cap(`最準的是<span class="g">最簡單的線性迴歸</span>：每天只差 ${fmt(LRm.MAE)} 張單`)], [9, () => cap(`照上週備是每天差 ${fmt(NVm.MAE)} 張：<span class="g">誤差少了三分之一</span>`)]], draw: drawRace,
    say: '好，那結果出來其實有點出乎我們的意料，最準的反而是最簡單的線性迴歸，平均每天只差 28 張單。那如果是照上週備的話，是差 43 張。所以等於說，誤差少了大概三分之一。' },
  { tag: '創新性與主題設計 30%', html: () => shell('創新一｜模型會說為什麼', `線性迴歸的預測＝各因子貢獻相加；例：2022/08/15（週一，聖母升天節）`),
    form: () => formAmbient(0.10), cues: [[0, () => cap('8/15 是假日。模型猜會來幾位客人？')], [7.6, () => cap(`模型猜 <span class="g">${fmt(TE.lr[ex])}</span>，實際 <span class="g">${fmt(TE.actual[ex])}</span>。而且它說得出<span class="g">為什麼</span>`)]], draw: drawBlocks,
    say: '而且線性迴歸還有一個好處，就是它說得出為什麼。我們拿 8 月 15 號這個假日來當例子：平常的量是 165；然後因為是八月旺季，加 143；最近生意又不錯，再加 89；最後因為是國定假日，再加 57。這樣加起來是 459，那實際上是 447。所以老闆一看就知道，這天為什麼要多備。這一點我們覺得蠻重要的，因為如果模型只丟一個數字出來，老闆其實不太敢照著做；可是如果它可以講出原因，老闆就可以用自己的經驗去判斷合不合理。' },
  { tag: '創新性與主題設計 30%', html: () => shell('創新二｜預測每一種麵包', `銷量前 8 名品項（佔總銷量 ${R.top_share}%）；示範日 2022/07/21，前一週為國慶假日｜整個測試期 WAPE：傳統長棍 ${f1(R.items[0]['經驗法 WAPE(%)'])}% → ${f1(R.items[0]['線性迴歸 WAPE(%)'])}%；例外為日均僅 12.5 個的穀物長棍`),
    form: () => formAmbient(0.10), cues: [[0, () => cap('7/21：照上週（假日）的量備，<span class="m">每一種都備太多</span>')], [2.6, () => cap('<span class="g">我們的建議量</span>')], [5.2, () => cap('跟<b>實際賣出</b>的量比一比')], [8.4, () => cap(`8 種熱賣麵包，有 <span class="g">${nBetter} 種</span>我們比較準`)]], draw: drawItems,
    say: '那同樣的方法，我們也拿來預測每一種麵包。畫面上灰色的是照上週備的量，因為上禮拜剛好是假日，所以每一種都備太多了。金色的是我們的建議，白色的是實際賣出去的量，那可以看到金色其實貼近很多。整個考試期算下來，八種最熱賣的麵包裡面，有七種是我們比較準。像賣最好的傳統長棍，誤差就從 25% 降到 18%。那唯一比較不準的是穀物長棍，因為它賣的量比較少、每天的波動又比較大。順便提一下，這八種麵包加起來就佔了全店大概七成的銷量，所以把這八種顧好，其實就顧到大部分了。' },
  { tag: '創新性與主題設計 30%', html: () => shell('創新三｜把 118 天重播一次（驗證）', `建議備貨量＝預測＋1.28σ（P90，σ＝${f1(D.sigma)} 張）；測試期 ${f1(R.coverage['線性迴歸＋常態'].P90)}% 的日子夠用（目標 90%）｜對照：經驗法多備兩成缺 ${simRow('經驗法＋20%')['缺貨天數']} 天，但每天多備 ${f1(simRow('經驗法＋20%')['平均多備(張單)'])} 張（模型 ${f1(simRow('線性迴歸 P90')['平均多備(張單)'])} 張）`),
    form: () => formAmbient(0.08), cues: [[0, () => cap('考試期的 118 天，每天實際來了多少客人')], [1.6, () => cap('照上週的量備：<span class="r">紅色</span>是不夠賣的日子')], [8.2, () => cap('換成照我們的模型備')], [13.4, () => cap(`不夠賣的日子：<span class="r">${NVD} 天</span> → <span class="g">${P90D} 天</span>`)]], draw: drawReplay,
    say: `那我們就把考試的這 118 天重播一次給大家看。如果照上週的量來備，紅色的就是不夠賣的日子，總共有 ${NVD} 天，也就是說差不多每兩天就有一天會賣完。那如果換成我們的模型，就只剩下 ${P90D} 天。那可能有人會想說，那老闆每天多備兩成不就好了？我們也有算過。每天固定多備兩成的話，不夠賣的日子會降到 13 天，可是平均每天要多備 65 張單的量；那我們的模型是 11 天，每天只要多備 51 張。也就是說缺貨比較少，浪費也比較少，因為模型知道哪幾天才需要多備。` },
  { tag: '創新性與主題設計 30%', html: () => shell('創新四｜到底該備多少最划算', `報童模型：最適備料分位數 q* ＝ 毛利率；毛利率 60% 為假設｜依 P60 備料毛利 €${fmt(NW.profit_qstar)}，經驗法 €${fmt(NW.profit_naive)}｜未計入客人撲空的長期損失`),
    form: () => formAmbient(0.10), cues: [[0, () => cap('備少會賣完，備多會剩下。哪裡最賺？')], [7.4, () => cap(`最賺的備法：118 天<span class="g">多賺約 €${fmt(Math.round((CP[CBEST] - CNV) / 100) * 100)}</span>`)]], draw: drawCost,
    say: '那最後一個問題是，到底備多少才最划算？因為備少了會賣完，備多了又會剩下，所以中間其實會有一個最賺的點。那我們就把每一種備法的利潤都算出來，找到最高的那個點，118 天下來，比照上週備可以多賺三千多歐元。不過這邊要說明一下，毛利率六成是我們自己假設的。這個方法在作業研究裡面叫做報童模型。它算出來的結果其實蠻有意思的，最賺的備法並不是剛剛講的九成，而是大概六成左右，因為備太滿的話，剩下的麵包會把賺到的吃掉。另外我們也算了，如果每天都可以猜得完全準，最多可以賺到四萬六千多歐元，所以其實還有進步的空間。' },
  { tag: '創新性與主題設計 30%', html: () => shell('回應期中建議', `換算係數為示意（例如可頌、巧克力麵包 2 個一袋），可依店家調整；耗材的誤差＝餐點的誤差`,
      `<div class="sp"></div><div class="flow" data-t="1"><div>長棍類　<span class="g">${fmt(bagL)} 條</span></div><div class="ar">→</div><div class="rt">長棍紙袋　<span class="g">${fmt(bagL)} 個</span></div></div><div class="flow" data-t="1.8"><div>可頌＋巧克力麵包　<span class="g">${fmt(bagV)} 個</span></div><div class="ar">→</div><div class="rt">酥皮紙袋　<span class="g">${fmt(bagV / 2)} 個</span></div></div><div class="flow" data-t="2.6"><div>特製麵包　<span class="g">${fmt(bagS)} 個</span></div><div class="ar">→</div><div class="rt">麵包紙袋　<span class="g">${fmt(bagS)} 個</span></div></div><div class="flow" data-t="3.4"><div>三明治套餐　<span class="g">${fmt(bagM)} 份</span></div><div class="ar">→</div><div class="rt">餐盒＋餐巾　<span class="g">${fmt(bagM)} 組</span></div></div><div class="sp"></div>`),
    form: () => formAmbient(0.10), cues: [[0, () => cap('<span class="g">麵包準了，袋子就準了</span>')]],
    say: '最後我們回到老師期中給的建議。畫面左邊是模型建議的麵包備料量，那右邊的紙袋跟餐盒，其實就不需要另外再預測了，直接換算就可以。所以說，麵包準了，袋子自然就準了。這也是我們期末跟期中最大的不一樣。期中的時候我們是想直接去預測耗材，等於繞了一圈；那現在是先把餐點預測做好，耗材就只是最後一步的換算而已。' },
  { tag: '問題反思與結論', html: () => `<div class="eb">結論與反思</div><h1 id="cap"></h1><div class="row" style="margin-top:1rem"><div class="card" data-t="0.6"><div class="k">每天猜錯的幅度</div><div class="v"><span class="m">${f1(NVm['MAPE(%)'])}%</span> → <span class="g">${f1(LRm['MAPE(%)'])}%</span></div></div><div class="card" data-t="1.4"><div class="k">不夠賣的日子</div><div class="v"><span class="m">${NVD}</span> → <span class="g">${P90D} 天</span></div></div><div class="card" data-t="2.2"><div class="k">8 種熱賣麵包</div><div class="v"><span class="g">${nBetter} 種</span>更準</div></div></div><div class="row" data-t="4"><div class="card"><div class="k">我們學到的</div><p>資料不多時，簡單的模型反而穩；驗證的方式要對準想預測的季節。</p></div><div class="card"><div class="k">還沒解決的</div><p>只有一家店、只有 21 個月；賣完的日子其實需求更高；毛利率是假設。</p></div></div><div class="sp"></div><div class="fn">前處理：去重、退貨、非商品、離群值、One-hot、EDA、統計檢定｜模型：5 種方法、依時間切分｜評估與調參：GridSearchCV × TimeSeriesSplit、MAE／MAPE／R²、滾動式評估｜創新：外部資料、預測拆解、品項備料、備貨模擬、報童模型、耗材換算</div>`,
    form: () => formAmbient(0.22), cues: [[0, () => cap('簡單、說得出原因、直接告訴你備多少')]],
    say: '那最後做個總結。我們的方法其實很簡單，而且說得出原因，然後可以直接告訴老闆要備多少。每天猜錯的幅度從 15.5% 降到 10.2%，不夠賣的日子從 58 天降到 11 天。那我們自己也學到一件事，就是資料不多的時候，簡單的模型反而比較穩。當然還是有沒解決的地方：第一個是我們只有一家店的資料；第二個是，賣完的那些日子，真正的需求其實會比紀錄上的還要高。那未來如果要繼續做的話，我們會想拿更多店家的資料來驗證這個方法，然後也想辦法把賣完那些日子真正的需求還原回來，最後是把它接到店家的收銀系統，讓老闆每天早上打開就可以直接看到建議。' },
  { tag: '', html: () => `<div class="eb">謝謝聆聽</div><div class="sp"></div><div style="font-size:6.4rem;font-weight:800;line-height:1.15;letter-spacing:-.02em" data-t="0.2">讓備料從<span class="m">憑感覺</span>，<br>變成<span class="g">看數據</span>。</div><div class="sp"></div>`,
    form: formRadar, draw: drawRadar, say: '所以我們想做的事情，說到底就是讓備料這件事，從憑感覺，變成看數據。以上是我們的報告，謝謝大家。' }
];

/* ---------- 引擎 ---------- */
let si = 0, sT0 = 0, cueI = 0, timed = [], timer0 = null, showTimer = false, last = performance.now(), ff = 0;
const clock = () => { const t = Math.floor((performance.now() - timer0) / 1000); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const pgText = () => (si + 1) + ' / ' + S.length + (showTimer && timer0 ? '　・　' + clock() : '');
function go(i) {
  si = clamp(i, 0, S.length - 1); const s = S[si];
  ui.innerHTML = s.html(); $('#tag').textContent = s.tag || ''; $('#note').textContent = s.say || '';
  sT0 = now; st = 0; cueI = 0; day = null; bk.people = []; bk.flash = -9; timed = Array.from(ui.querySelectorAll('[data-t]'));
  if (s.form) s.form();
  $('#pg').textContent = pgText(); $('#bar').style.width = ((si + 1) / S.length * 100) + '%';
  try { history.replaceState(null, '', '#' + (si + 1)); } catch (e) { }
  { const pe = $('#pair'); if (pe) pe.style.display = si === 0 ? '' : 'none'; }
  emitState();
}
window.addEventListener('keydown', e => {
  const k = e.key;
  if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); if (!timer0) timer0 = performance.now(); if (si < S.length - 1) go(si + 1); }
  else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { e.preventDefault(); if (si > 0) go(si - 1); }
  else if (k === 'r' || k === 'R') go(si);
  else if (k === 'Home') go(0); else if (k === 'End') go(S.length - 1);
  else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { }); }
  else if (k === 'n' || k === 'N') document.body.classList.toggle('notes');
  else if (k === 't' || k === 'T') { showTimer = !showTimer; $('#pg').textContent = pgText(); }
  else if (k === 'h' || k === 'H') $('#help').style.display = $('#help').style.display === 'none' ? '' : 'none';
});
window.addEventListener('click', () => { if (REMOTE) return; if (!timer0) timer0 = performance.now(); if (si < S.length - 1) go(si + 1); });
function tick(dt) {
  const s = S[si]; st = now - sT0;
  while (s.cues && cueI < s.cues.length && st >= s.cues[cueI][0]) { s.cues[cueI][1](); cueI++; }
  timed.forEach(el => { if (!el.classList.contains('on') && st >= +el.dataset.t) el.classList.add('on'); });
  if (s.upd) s.upd(); updParticles(dt);
}
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000); last = t; now = t / 1000 + ff; tick(dt);
  g.setTransform(DPR * SCL, 0, 0, DPR * SCL, 0, 0); g.globalAlpha = 1; g.fillStyle = K.bg; g.fillRect(0, 0, 1600, VH + 2);
  const gr = g.createRadialGradient(800, VH * 0.5, 100, 800, VH * 0.5, 1000); gr.addColorStop(0, 'rgba(40,58,72,.55)'); gr.addColorStop(1, 'rgba(12,19,25,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1600, VH);
  drawParticles(); if (S[si].draw) S[si].draw();
  if (showTimer && timer0) $('#pg').textContent = pgText();
  requestAnimationFrame(frame);
}
/* ---------- 手機遙控（線上版才有；離線開啟時自動略過） ---------- */
const NAMES = ['封面', '情境一：備太少', '情境二：備太多', '我們的目標', '資料從哪裡來', '資料清理', '探索：600 天的日曆', '統計檢定', '怎麼訓練、怎麼考試', '比賽結果', '創新一：模型會說為什麼', '創新二：預測每一種麵包', '創新三：118 天重播', '創新四：怎麼備最划算', '麵包準了，袋子就準了', '結論與反思', '謝謝聆聽'];
/* ---------- 新增的方法與原理場次（插入到指定場次之後） ---------- */
function addAfter(prev, name, scene) { const k = NAMES.indexOf(prev); S.splice(k + 1, 0, scene); NAMES.splice(k + 1, 0, name); }
const cvRow = n => R.cv.find(c => c.model === n) || { cv_mae: 0, params: {} }, rollRow = n => R.rolling.find(r => r['模型'] === n);
const ptxt = p => Object.entries(p).filter(e => e[0] !== 'n_estimators' && e[0] !== 'max_iter').map(e => ({ alpha: 'alpha', max_depth: '樹深', min_samples_leaf: '葉節點最少樣本', max_features: '特徵抽樣比例', learning_rate: '學習率', l2_regularization: 'L2' }[e[0]] || e[0]) + ' ' + (e[1] === null ? '不限' : e[1])).join('、') || '（沒有要調的參數）';
addAfter('我們的目標', '研究流程', { tag: '研究方法', html: () => shell('研究方法｜資料科學七階段', '依課程要求的流程進行：Gathering → Cleaning → EDA → Statistical Testing → Choosing a Model → Training → Evaluation；全部步驟都在 Jupyter Notebook，可重現'),
  form: () => formAmbient(0.10), cues: [[0, () => cap('我們照<span class="g">七個步驟</span>，一步一步做')], [5.6, () => cap('最後不只看誤差，還看<span class="g">店家會缺貨幾天</span>')]], draw: drawPipeline,
  say: '那在研究方法的部分，我們基本上是照課程教的七個階段來走，就是蒐集資料、清理、探索、統計檢定，然後選擇模型、訓練調參，最後是評估。那比較特別的是最後一步，我們不是只看誤差而已，我們還去模擬店家實際上會缺貨幾天。' });
addAfter('統計檢定', '模型看哪些線索', { tag: '模型選擇與訓練 20%', html: () => shell('特徵工程', '類別特徵（星期、月份）以 <b>One-hot 編碼</b>並去掉一個基準（避免虛擬變數陷阱）；數值特徵標準化；落後特徵（lag）一律 ≥ 7 天，避免<b>資料洩漏</b>',
    `<div class="sp"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:1.2rem"><div class="card" data-t="0.8"><div class="k">日曆</div><div class="v" style="font-size:2.2rem">星期・月份</div><p>週日最忙、夏天最旺</p></div><div class="card" data-t="1.6"><div class="k">天氣</div><div class="v" style="font-size:2.2rem">最高溫・降雨</div><p>來自天氣 API</p></div><div class="card" data-t="2.4"><div class="k">特殊日子</div><div class="v" style="font-size:2.2rem">假日・假日前一天・宵禁</div><p>來自政府公告</p></div><div class="card" data-t="3.2" style="border-color:var(--gold)"><div class="k">最近的生意</div><div class="v g" style="font-size:2.2rem">7 天前・14 天前・前一週平均</div><p>代表最近的熱度</p></div></div><div class="sp"></div>`),
  form: () => formAmbient(0.10), cues: [[0, () => cap('模型預測時，看 <span class="g">10 條線索</span>')], [5, () => cap('「最近的生意」只用 <span class="g">7 天以前</span>的：老闆是提前一週規劃的')]],
  say: '那模型在預測的時候，它其實是看十條線索，我們把它分成四類：日曆上的星期跟月份、天氣、特殊日子，還有就是最近的生意狀況。這邊要特別講一下，「最近的生意」我們只用七天以前的數字，因為老闆其實是提前一個禮拜在規劃的，他預測的當下不可能知道昨天賣了多少，所以這樣做才不會變成偷看未來。那技術上的話，像星期跟月份這種類別的資料，我們是用 One-hot 編碼把它轉成零跟一；數值的資料像氣溫，我們會先做標準化，這樣不同單位的東西才能放在一起比。' });
addAfter('怎麼訓練、怎麼考試', '五種方法的原理', { tag: '模型選擇與訓練 20%', html: () => shell('選擇模型', '任務類型：<b>迴歸</b>（預測連續的數量）；由簡到繁比較 5 種方法。右圖為真實資料：每一點是考試期的一天',
    `<div class="row" style="margin-top:.6rem"><div style="flex:1.6"><table style="font-size:1.3rem"><tr><th>方法</th><th>它怎麼猜</th><th>為什麼選它</th></tr>
    <tr data-t="0.6"><td><b>照上週備</b></td><td>直接抄上週同一天</td><td>老闆現在的做法，當比較基準</td></tr>
    <tr data-t="1.4" class="win"><td><b>線性迴歸</b></td><td>各因素的影響相加</td><td>說得出每個因素影響多少</td></tr>
    <tr data-t="2.2"><td><b>Ridge</b></td><td>線性迴歸＋限制係數</td><td>氣溫和月份重疊時較穩</td></tr>
    <tr data-t="3.0"><td><b>隨機森林</b></td><td>很多棵決策樹投票</td><td>能抓「假日＋週日」的組合</td></tr>
    <tr data-t="3.8"><td><b>梯度提升</b></td><td>一棵棵修正前面的錯</td><td>表格資料上通常最準</td></tr></table></div><div style="flex:1"></div></div><div class="sp"></div>`),
  form: () => formAmbient(0.08), cues: [[0, () => cap('五種方法，從最簡單到最複雜')], [5.4, () => cap('線性迴歸的原理：找一條線，讓<span class="r">誤差</span>加起來最小')]], draw: drawFit,
  say: '這五種方法我簡單介紹一下，基本上是由簡單到複雜。第一個「照上週備」，其實就是老闆現在的做法，我們拿它來當比較的基準。再來是線性迴歸，它就是把每個因素的影響加起來，那右邊這個動畫就是它的原理：找一條線，讓所有的點到這條線的誤差，加起來最小。然後 Ridge 算是它的改良版。那最後的隨機森林跟梯度提升，是用很多棵決策樹，所以可以抓到比較複雜的組合。那為什麼要選這麼多種？因為我們事先其實不知道哪一種最適合這份資料，所以最公平的做法，就是簡單的跟複雜的都放進來，用同一份考卷來比。' });
addAfter('五種方法的原理', '另外三種方法的原理', { tag: '模型選擇與訓練 20%', html: () => shell('選擇模型｜另外三種方法怎麼猜', '圖中數字為示意，用來說明原理｜<b>Ridge</b>：在線性迴歸的誤差上加入係數大小的懲罰（L2 正則化，強度 alpha）｜<b>Random Forest</b>：每棵樹用隨機抽樣的資料與特徵訓練，預測取平均（Bagging）｜<b>Gradient Boosting</b>：每棵樹學前面所有樹的殘差，乘上學習率後累加'),
  form: () => formAmbient(0.06), cues: [[0, () => cap('Ridge：幫線性迴歸<span class="g">踩煞車</span>，不讓任何一個因素影響太大')], [4.6, () => cap('隨機森林：很多棵決策樹<span class="g">各猜各的，再取平均</span>')], [10.4, () => cap('梯度提升：一棵接一棵，<span class="g">修正前面還差多少</span>')], [17, () => cap('樹模型的答案，只能是<span class="b">它看過的數字</span>的平均')]], draw: drawAlgos,
  say: '那另外三種方法，我也簡單講一下它們是怎麼猜的。第一個是 Ridge，它其實就是線性迴歸，只是多加了一個煞車，會把每個因素的影響都稍微縮小一點，這樣就不會因為少數幾天的資料特別極端，就被帶偏。第二個是隨機森林。它的基本單位是決策樹，決策樹就是一直問問題，像是「是不是夏天」、「是不是週日」，一路問下去，最後給一個數字。那隨機森林就是種很多棵這樣的樹，每一棵看到的資料都不太一樣、問的問題也不太一樣，最後把大家的答案平均起來，所以會比單獨一棵樹穩定。第三個是梯度提升，它也是用很多棵樹，可是做法不一樣：第一棵先猜一個大概，第二棵專門去補第一棵還差的部分，第三棵再補前面兩棵還差的，就這樣一棵接一棵，越補越接近。那這兩種樹模型有一個共同的特性，就是它們給的答案，一定是它們看過的數字的平均，這一點等一下會變得很重要。' });
addAfter('另外三種方法的原理', '調參', { tag: '評估與調參 10%', html: () => shell('訓練與調參', '<b>GridSearchCV</b> 逐一嘗試參數組合，以 <b>TimeSeriesSplit(n_splits=5)</b> 做時序交叉驗證，評分標準為 MAE；只使用訓練集的 469 天',
    `<div class="sp"></div><div class="row"><div style="flex:1.15"></div><div style="flex:1" data-t="4.4"><table><tr><th>模型</th><th>調出來的最佳設定</th><th class="n">驗證誤差</th></tr>
    ${['Ridge', 'Random Forest', 'HistGradientBoosting', '線性迴歸'].map(n => `<tr><td><b>${{ 'Random Forest': '隨機森林', 'HistGradientBoosting': '梯度提升' }[n] || n}</b></td><td style="font-size:1.2rem">${ptxt(cvRow(n).params)}</td><td class="n">${f1(cvRow(n).cv_mae)}</td></tr>`).join('')}</table></div></div><div class="sp"></div>`),
  form: () => formAmbient(0.08), cues: [[0, () => cap('每一組設定，都用「<span class="b">過去學</span>、<span class="g">未來考</span>」測 5 次')], [4.6, () => cap('平均誤差最小的那組設定，就是最佳參數')]], draw: drawFolds,
  say: '然後呢，每個模型其實都有一些可以調整的設定。那我們的做法是，每一組設定都去測五次，每一次都是用過去的資料學習、然後用接下來的那一段來驗證，這個方法叫做時序交叉驗證。那五次平均下來誤差最小的那一組，就是我們要的最佳參數。右邊這張表就是每個模型調出來的結果。這邊有一個蠻有趣的發現：在驗證的階段，其實 Ridge 的成績是最好的，線性迴歸反而是最後一名；可是到了真正考試的時候，排名剛好反過來。我們去看了原因，主要是出在第二次驗證：那時候模型只學了大概 150 天，還沒看過夏天，就要它去猜夏天，線性迴歸在這種情況下會猜得很離譜。所以我們最後還是以沒看過的考試期成績為準。' });
addAfter('比賽結果', '成績單', { tag: '評估與調參 10%', html: () => shell('評估指標（考試期 118 天）', '<b>MAE</b>：平均每天差幾張單｜<b>RMSE</b>：大錯會被放大｜<b>MAPE</b>：平均差幾成｜<b>R²</b>：模型解釋了多少比例的變化（越接近 1 越好）｜滾動式：每週用最新資料重新訓練',
    `<table style="margin-top:1.4rem;font-size:2rem"><tr><th>方法</th><th class="n">MAE</th><th class="n">RMSE</th><th class="n">MAPE</th><th class="n">R²</th><th class="n">每週重新訓練後的 MAE</th></tr>
    ${[['線性迴歸', '線性迴歸'], ['Random Forest', '隨機森林'], ['HistGradientBoosting', '梯度提升'], ['Ridge', 'Ridge'], ['經驗法（上週同日）', '照上週備']].map(([k, zh], i) => `<tr data-t="${0.5 + i * 0.5}" class="${i === 0 ? 'win' : ''}"><td><b>${zh}</b></td><td class="n">${f1(EV[k].MAE)}</td><td class="n">${f1(EV[k].RMSE)}</td><td class="n">${f1(EV[k]['MAPE(%)'])}%</td><td class="n">${EV[k]['R²'].toFixed(2)}</td><td class="n">${rollRow(k) ? f1(rollRow(k)['滾動式 MAE']) : '—'}</td></tr>`).join('')}</table><div class="sp"></div>`),
  form: () => formAmbient(0.14), cues: [[0, () => cap('完整成績單：四個指標，<span class="g">線性迴歸都是第一</span>')], [4.2, () => cap('每週用最新資料重新訓練，<span class="g">排名還是一樣</span>')]],
  say: '那這一頁是完整的成績單。我們總共看四個指標：MAE 就是平均每天差幾張單；RMSE 的話，它會把大的錯誤放大；MAPE 是平均差了幾成；然後 R 平方是說模型解釋了多少的變化。那可以看到，這四個指標線性迴歸通通都是第一名。另外最右邊這一欄，是我們每個禮拜用最新的資料重新訓練一次的結果，那排名其實還是一樣的。換成比較好懂的講法：照上週備的話，平均每天會猜錯 15.5%，那我們的模型是 10.2%。然後 R 平方從 0.63 提高到 0.83，意思就是每天客人為什麼變多變少，模型可以解釋八成以上。' });
addAfter('成績單', '為什麼複雜的模型輸了', { tag: '評估與調參 10%', html: () => shell('找原因', `最旺的 20% 日子平均少估：線性迴歸 ${f1(R.peak_bias.find(p => p['模型'] === '線性迴歸')['固定切分：旺日平均偏誤'])} 張、隨機森林 ${f1(R.peak_bias.find(p => p['模型'] === 'Random Forest')['固定切分：旺日平均偏誤'])} 張、梯度提升 ${f1(R.peak_bias.find(p => p['模型'] === 'HistGradientBoosting')['固定切分：旺日平均偏誤'])} 張｜滾動式評估後梯度提升縮小到 ${f1(R.peak_bias.find(p => p['模型'] === 'HistGradientBoosting')['滾動式：旺日平均偏誤'])} 張，但排名不變`),
  form: () => formAmbient(0.08), cues: [[0, () => cap('為什麼複雜的模型反而輸？')], [5.2, () => cap(`越熱鬧的日子，樹模型<span class="b">越跟不上</span>：<br>它猜不出比「看過的最高紀錄」更高的數字`)]], draw: drawExtrap,
  say: '那大家可能會想問，為什麼複雜的模型反而輸了？我們有去找原因。這張圖是把考試的 118 天，從最冷清排到最熱鬧。白色的線是實際的來客，金色的是線性迴歸，藍色的是那兩個樹模型。那可以看到，越熱鬧的日子，藍色的線就越跟不上。原因其實是，樹模型它猜不出比它看過的最高紀錄還要更高的數字，而今年夏天又剛好比去年更旺。那線性迴歸因為可以把季節跟最近的熱度加在一起，所以它就跟得上。用數字來看的話，在最熱鬧的那兩成日子裡面，線性迴歸平均少估了 39 張，可是樹模型少估了大概 60 張。那偏偏最熱鬧的日子，就是最容易賣完、最需要估準的日子，所以這個差距影響很大。' });
addAfter('創新二：預測每一種麵包', '備貨量怎麼算', { tag: '創新性與主題設計 30%', html: () => shell('創新三｜從預測到備貨量', `建議備貨量 ＝ 預測 ＋ z × σ；σ ＝ 訓練誤差的標準差 ${f1(D.sigma)} 張，z ＝ 1.28 對應 90% 服務水準（P90）｜實測：考試期有 <b>${f1(R.coverage['線性迴歸＋常態'].P90)}%</b> 的日子夠賣，與理論值 90% 相符`),
  form: () => formAmbient(0.08), cues: [[0, () => cap('預測一定有誤差。只備「預測的量」，<span class="r">有一半的日子會不夠</span>')], [5, () => cap(`多備 <span class="g">${fmt(1.2816 * D.sigma)} 張</span>，就有 <span class="g">90%</span> 的日子夠賣`)]], draw: drawBell,
  say: '好，那有了預測之後，到底要備多少？因為預測一定會有誤差嘛，如果你只備剛剛好預測的量，其實大概有一半的日子會不夠賣。所以一定要多備一點。那要多備多少呢？我們去量了模型平常的誤差，算出來只要多備 48 張，就有九成的日子夠賣。然後我們實際拿考試期來驗證，結果是 90.7%，跟理論上的九成幾乎一樣。這個「多備多少」是可以調整的。如果老闆覺得九成太保守、怕剩太多，就可以調成八成，那多備的量就會少一點；反過來如果是很重要的節日、完全不想缺貨，也可以往上調。' });
/* ---------- 重點標籤：動畫播完後，講稿補充的重點會依序出現在標題下方 ---------- */
const PTS = {
  '資料從哪裡來': [9, '6 個欄位：日期・時間・發票號碼・品名・數量・單價', '2021/01 → 2022/09', '天氣：由地方甜點推測在<b>南特</b>，用 API 抓回'],
  '資料清理': [8, '重複 <b>1,210</b> 筆', '退貨 <b>1,284</b> 筆', '「切麵包」服務 <b>19,537</b> 筆', '離群值：單筆數量設上限（146 筆）'],
  '探索：600 天的日曆': [11, '週末 <b>261</b> 張／天　平日 <b>211</b> 張／天', '氣溫與來客相關係數 <b>0.34</b>：有關，但不強'],
  '統計檢定': [9, '假日 <b>312</b>　非假日 <b>224</b>　顯著', '雨天 187　晴天 195　<b>不顯著</b>（p = 0.29）', '宵禁：原本猜會變差，資料顯示<b>反而較高</b>'],
  '模型看哪些線索': [8, '星期、月份 → <b>One-hot 編碼</b>', '氣溫等數值 → <b>標準化</b>', '只用 7 天以前的銷量 → <b>不偷看未來</b>'],
  '怎麼訓練、怎麼考試': [9, '不隨機切：否則等於<b>拿未來猜過去</b>', '照時間切：前 80% 學習，後 20% 考試'],
  '五種方法的原理': [9, '事先不知道哪種最適合', '簡單的、複雜的都放進來，用<b>同一份考卷</b>比'],
  '調參': [8, '驗證時 <b>Ridge 第一</b>、線性迴歸最後', '考試時排名<b>反過來</b>', '原因：第 2 次驗證時只學了約 150 天，<b>還沒看過夏天</b>就要猜夏天'],
  '成績單': [7, '每天猜錯 15.5% → <b>10.2%</b>', 'R² 0.63 → <b>0.83</b>：能解釋八成以上的變化'],
  '為什麼複雜的模型輸了': [9, '最旺的兩成日子：線性迴歸少估 <b>39</b> 張', '樹模型少估約 <b>60</b> 張', '最旺的日子最容易賣完，最需要估準'],
  '創新一：模型會說為什麼': [11, '只給一個數字，老闆不敢照做', '說得出原因，老闆才能用經驗判斷'],
  '創新二：預測每一種麵包': [10, '傳統長棍誤差 25% → <b>18%</b>', '唯一較差：穀物長棍（量少、波動大）', '這 8 種佔全店約<b>七成</b>銷量'],
  '備貨量怎麼算': [8, '想省一點：調成 <b>80%</b>，多備的量變少', '重要節日：往上調，幾乎不缺貨'],
  '創新三：118 天重播': [12, '每天固定多備兩成：缺 13 天、每天多備 65 張', '模型：缺 <b>11</b> 天、每天只多備 <b>51</b> 張', '模型知道<b>哪幾天</b>才需要多備'],
  '創新四：怎麼備最划算': [11, '最賺的不是 90%，而是約 <b>60%</b>', '每天完全猜準的上限：<b>€46,718</b>，還有進步空間'],
  '麵包準了，袋子就準了': [5, '期中：直接預測耗材，繞了一圈', '期末：先把餐點預測做好，耗材<b>只是換算</b>'],
  '結論與反思': [8, '未來：更多店家驗證', '還原賣完日子的真正需求', '接上收銀系統，每天早上自動給建議'],
};
S.forEach((sc, k) => { const p = PTS[NAMES[k]]; if (!p) return; const h = sc.html;
  const row = `<div class="pts">${p.slice(1).map((x, j) => `<span data-t="${p[0] + j * 1.6}">${x}</span>`).join('')}</div>`;
  sc.html = () => h().replace('</h1>', '</h1>' + row); });
const REMOTE = /remote/.test(location.hash) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 700);
let room = null, netNav = false, ver = 0;   // ver：場次的版本號，誰的比較新就聽誰的，避免多台裝置互相拉扯
const MYID = Math.random().toString(36).slice(2, 10), newer = d => d && d.v > ver && d.id !== MYID;
function emitState() { if (REMOTE) return; if (room) room.emit('state', { i: si }).catch(() => { }); if (typeof LOCAL !== 'undefined' && LOCAL) api('state', { i: si }).catch(() => { }); if (typeof mqPub === 'function') { if (!netNav) ver = Math.max(Date.now(), ver + 1); mqPub('state', { i: si, v: ver, id: MYID }); } }
function useRoom(fn) { if (window.claude && typeof window.claude.use === 'function') window.claude.use('room').then(r => { if (r) { room = r; fn(r); } }).catch(() => { }); }
const okIdx = d => d && Number.isInteger(d.i) && d.i >= 0 && d.i < S.length;
const LOCAL = location.protocol === 'http:';
/* 公開網址版：筆電與手機透過公開的 MQTT 轉發服務同步「第幾場」，只傳場次編號 */
const HOSTED = (location.protocol === 'https:' && !/claude/.test(location.hostname)) || /relay=1/.test(location.search);
/* 4 碼配對碼：展示端自動產生並顯示在封面左下角；遙控器輸入同一組碼才會連到這場展演。
   其他展示端按 P 輸入同一組碼，就會一起被控制。網址加 ?c=1234 也可以直接指定。 */
const CODE_KEY = 'blradar-code';
const getCode = () => { const m = location.search.match(/[?&]c=(\d{4})(?!\d)/); let c = m ? m[1] : null; try { if (c) localStorage.setItem(CODE_KEY, c); else c = localStorage.getItem(CODE_KEY); } catch (e) { } return /^\d{4}$/.test(c || '') ? c : null; };
const setCode = c => { try { localStorage.setItem(CODE_KEY, c); } catch (e) { } const u = location.pathname + location.search.replace(/([?&])c=\d+&?/, '$1').replace(/[?&]$/, '') + location.hash; location.replace(u); location.reload(); };
const askCode = msg => { const c = (prompt(msg, '') || '').trim(); if (/^\d{4}$/.test(c)) setCode(c); else if (c) alert('配對碼是 4 個數字'); };
let PAIR = getCode();
const MQ_BASE = 'blradar/502c653b50d1', MQ_T = () => MQ_BASE + '/' + PAIR, MQ_URLS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
let mq = null;
function useMqtt(onMsg, onConn) {
  if (!HOSTED || !window.mqtt || !PAIR) return;
  let k = 0, ever = false;
  const start = () => {
    const c = window.mqtt.connect(MQ_URLS[k % MQ_URLS.length], { clientId: 'r' + Math.random().toString(16).slice(2, 12), connectTimeout: 7000, reconnectPeriod: 2500, keepalive: 30 });
    mq = c;
    c.on('connect', () => { ever = true; c.subscribe(MQ_T() + '/#'); onConn(true); });
    c.on('close', () => { onConn(false); if (!ever) { try { c.end(true); } catch (e) { } k++; setTimeout(start, 400); } });
    c.on('error', () => { });
    c.on('message', (t, p) => { try { onMsg(t.slice(MQ_T().length + 1), JSON.parse(p.toString())); } catch (e) { } });
  };
  start();
}
const mqPub = (sub, obj, retain) => { if (mq && mq.connected) mq.publish(MQ_T() + '/' + sub, JSON.stringify(obj), { retain: !!retain }); };
const api = (path, body) => fetch('/api/' + path, body ? { method: 'POST', body: JSON.stringify(body) } : { cache: 'no-store' }).then(r => r.json());
if (REMOTE) {
  document.body.classList.add('remote');
  const rm = document.createElement('div'); rm.id = 'rm';
  rm.innerHTML = '<div id="rm-top"><span id="rm-pg"></span><span id="rm-conn">連線中…</span><span id="rm-time">0:00</span></div><div id="rm-name"></div><div id="rm-say"></div><div id="rm-nextname"></div><div id="rm-btns"><button id="rm-prev">◀ 上一場</button><button id="rm-re">↻ 重播</button></div><button id="rm-next">下一場 ▶</button>';
  document.body.appendChild(rm);
  let ri = 0, lastTap = 0, t0 = null;
  const setConn = c => { $('#rm-conn').textContent = c ? '已連線' : '連線中斷'; $('#rm-conn').className = c ? 'ok' : ''; };
  const render = () => { $('#rm-pg').textContent = (ri + 1) + ' / ' + S.length; $('#rm-name').textContent = NAMES[ri] || ''; $('#rm-say').textContent = S[ri].say || ''; $('#rm-say').scrollTop = 0; $('#rm-nextname').textContent = ri < S.length - 1 ? '下一場：' + NAMES[ri + 1] : '最後一場'; $('#rm-next').disabled = ri >= S.length - 1; };
  const send = replay => { lastTap = Date.now(); if (!t0) t0 = Date.now(); render(); if (room) room.emit('nav', { i: ri, r: replay ? Date.now() : 0 }).catch(() => { }); if (LOCAL) api('nav', { i: ri, r: replay ? 1 : 0 }).then(() => setConn(true)).catch(() => setConn(false)); ver = Math.max(Date.now(), ver + 1); mqPub('nav', { i: ri, v: ver, id: MYID, r: replay ? 1 : 0 }); if (navigator.vibrate) navigator.vibrate(15); };
  $('#rm-next').addEventListener('click', () => { if (ri < S.length - 1) { ri++; send(); } });
  $('#rm-prev').addEventListener('click', () => { if (ri > 0) { ri--; send(); } });
  $('#rm-re').addEventListener('click', () => send(true));
  setInterval(() => { if (t0) { const t = Math.floor((Date.now() - t0) / 1000); $('#rm-time').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); } }, 500);
  render();
  useRoom(r => {
    r.on('state', m => { if (okIdx(m.data) && m.data.i !== ri && Date.now() - lastTap > 1500) { ri = m.data.i; render(); } });
    r.onConnection(c => { $('#rm-conn').textContent = c ? '已連線' : '連線中…'; $('#rm-conn').className = c ? 'ok' : ''; });
  });
  const beat = () => { if (ver) mqPub('nav', { i: ri, v: ver, id: MYID, r: 0 }); };
  useMqtt((sub, d) => {
    if ((sub === 'state' || sub === 'nav') && okIdx(d) && newer(d)) { ver = d.v; ri = d.i; if (!t0) t0 = Date.now(); render(); }
    if (sub === 'hello') beat();   // 新開的裝置：告訴它現在第幾場
  }, c => { setConn(c); if (c) mqPub('hello', { id: MYID }); });
  setInterval(beat, 3000);   // 每 3 秒重送目前場次（版本號不變，已同步的裝置不會有反應）
  if (HOSTED) {
    $('#rm-conn').textContent = PAIR ? '連線中…' : '尚未配對';
    const pb = document.createElement('button'); pb.id = 'rm-pair'; pb.textContent = PAIR ? '配對碼 ' + PAIR + '（點此更換）' : '輸入配對碼';
    pb.addEventListener('click', () => askCode('請輸入投影畫面封面左下角的 4 碼配對碼'));
    rm.insertBefore(pb, rm.children[1]);
    if (!PAIR) setTimeout(() => askCode('請輸入投影畫面封面左下角的 4 碼配對碼'), 300);
  }
  else if (LOCAL && !(window.claude && window.claude.use)) setInterval(() => api('state').then(d => { setConn(true); if (okIdx(d) && d.i !== ri && Date.now() - lastTap > 1500) { ri = d.i; render(); } }).catch(() => setConn(false)), 1000);
  else if (!(window.claude && window.claude.use)) $('#rm-conn').textContent = '離線（無法遙控）';
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(() => { }); } catch (e) { }
} else {
  // 網址 #場次 可直接跳到指定場；?ff=秒 供測試快轉（逐格模擬到指定秒數）
  const hm = location.hash.match(/^#(\d+)/), fm = location.search.match(/ff=([\d.]+)/);
  now = performance.now() / 1000; go(hm ? +hm[1] - 1 : 0); ver = 0;   // 開場那一次不算換場，才會跟上別台
  if (fm) { const T = +fm[1], base = now; for (let x = 0; x < T; x += 1 / 30) { now = base + x; tick(1 / 30); } ff = T; sT0 = base; }
  requestAnimationFrame(frame);
  useRoom(r => {
    r.on('nav', m => { if (okIdx(m.data) && (m.data.i !== si || m.data.r)) { if (!timer0) timer0 = performance.now(); go(m.data.i); } });
    r.onPeers(ch => { if (ch.joined && ch.joined.length) emitState(); });
    setInterval(emitState, 4000); emitState();
  });
  if (HOSTED) {
    if (!PAIR) { PAIR = String(1000 + Math.floor(Math.random() * 9000)); try { localStorage.setItem(CODE_KEY, PAIR); } catch (e) { } }
    const pe = document.createElement('div'); pe.id = 'pair'; pe.innerHTML = '遙控配對碼 <b>' + PAIR + '</b>'; document.body.appendChild(pe); pe.style.display = si === 0 ? '' : 'none';
    window.addEventListener('keydown', e => { if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey) askCode('輸入要加入的 4 碼配對碼（和另一台展示端相同，就會一起被遙控）'); });
  }
  const netGo = i => { if (!timer0) timer0 = performance.now(); netNav = true; try { go(i); } finally { netNav = false; } };
  useMqtt((sub, d) => {
    if ((sub === 'nav' || sub === 'state') && okIdx(d) && newer(d)) { ver = d.v; if (d.i !== si || d.r) netGo(d.i); }
    if (sub === 'hello' && d && d.id !== MYID && ver) mqPub('state', { i: si, v: ver, id: MYID });
  }, c => { if (c) mqPub('hello', { id: MYID }); });
  if (LOCAL && !HOSTED && !(window.claude && window.claude.use)) {
    let seq = -1;
    setInterval(() => api('cmd').then(d => { if (seq < 0) { seq = d.n; return; } if (d.n !== seq) { seq = d.n; if (okIdx(d) && (d.i !== si || d.r)) { if (!timer0) timer0 = performance.now(); go(d.i); } } }).catch(() => { }), 250);
    api('info').then(d => { if (d && d.url) { const el = $('#help'); el.textContent = '手機遙控：' + d.url + '　｜　' + el.textContent; } }).catch(() => { });
    emitState();
  }
}
})();
