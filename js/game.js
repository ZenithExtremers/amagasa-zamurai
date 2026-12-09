// 進行・主人公・弾・天気・描画
import * as D from './data.js';
import * as A from './draw.js';
import { makeTown } from './town.js';
import { spawnFoe, spawnBoss, stepFoe } from './foes.js';
import { sfx, music, rain } from './audio.js';
const { GY, H, DT, P, UMB, WEATHER, PAPER, INK, RED } = D, { POSE } = A;
export const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v, to = (v, g, s) => v < g ? Math.min(g, v + s) : Math.max(g, v - s);
export const G = { phase: 'title', W: 780, t: 0, foes: [], shots: [], fx: [], coins: [], items: [], bolts: [], cam: 0, camY: 0, insetL: 0, insetR: 0, on: {}, meta: { coins: 0, own: { ban: 1 }, load: ['ban', null] }, wind: 0, wx: 'kosame' };
export const inp = () => ({ x: 0, y: 0, a: false, o: false, s: false, j: false, w: false });
const FONT = '"Yuji","Hiragino Mincho ProN","Noto Serif JP",serif';

// ---------- はじめ・町 ----------
export function start(save) {
  Object.assign(G, { kos: 0, bosses: 0, crits: 0, parries: 0, past: 0, order: [], over: 0, earned: 0, maxAir: 0 }, save?.run); const load = G.meta.load;
  G.p = { x: 120, y: GY, vx: 0, vy: 0, dir: 1, hp: P.hp, max: P.hp, st: 'free', t: 0, open: 0, openT: 9, over: false, air: 0, gnd: true, inv: 0, flash: 0, pose: [...POSE.idle], ph: 0, u: 0, gd: load.map(k => k ? guardMax(k) : 0), flip: [0, 0], water: 2, combo: 0, comboT: 0, sp: 0, ua: -.6, inp: inp(), prev: inp(), buf: { a: 0, s: 0, j: 0 }, safe: 120, jumps: 0, airX: 0, hurtLock: 0 };
  if (save) { G.p.hp = save.hp; } town(save?.town || 1);
}
export const saveData = () => ({ v: 1, town: G.town, hp: Math.ceil(G.p.hp), run: { kos: G.kos, bosses: G.bosses, crits: G.crits, parries: G.parries, past: G.past, order: G.order, earned: G.earned, maxAir: G.maxAir } });
export function town(n) {
  const p = G.p; G.town = n; G.T = makeTown(n, G.W, G.meta.own); Object.assign(G, { phase: 'play', foes: [], shots: [], fx: [], coins: G.T.coinsAt.map(c => ({ ...c, st: 1 })), items: G.T.items, bolts: [], cam: 0, far: 0, camY: 0, boss: null, lock: null, stop: 0, shake: 0, slow: 0, clearT: 0, boltT: 3, banner: null });
  Object.assign(p, { x: 120, y: GY, vx: 0, vy: 0, dir: 1, st: 'free', t: 0, open: 0, safe: 120, inv: 1, flip: [0, 0] }); p.gd = G.meta.load.map(k => k ? guardMax(k) : 0); if (!G.meta.load[p.u]) p.u = 0; setWx('kosame', 1); G.wxT = R(20, 28); G.wind = 12; say(D.kan(n) + 'の町　' + D.TOWNS[(n - 1) % D.TOWNS.length], n === 1 ? '右へ進め' : ''); music('play');
}
export const guardMax = k => UMB[k].guard * D.lvMul(G.meta.own[k] || 1);
export const dist = () => Math.floor((G.past + Math.min(G.far || 0, G.T?.len || 0)) / 20);
export const umb = () => UMB[G.meta.load[G.p.u]]; const lv = () => D.lvMul(G.meta.own[G.meta.load[G.p.u]] || 1);
export function say(a, b = '') { G.banner = { a, b, t: 0 }; }
export function setWx(k, quiet) { G.wx = k; rain(WEATHER[k].rain); G.gust = 0; G.windDir = k === 'kyofu' ? (Math.random() < .8 ? 1 : -.45) : Math.random() < .7 ? 1 : -1; if (!quiet) say(WEATHER[k].name, WEATHER[k].say); }

// ---------- 床 ----------
export const platY = (q, x) => q.arc ? q.y - Math.sin(clamp((x - q.x) / q.w, 0, 1) * Math.PI) * q.arc : q.y;
export const onGround = x => G.T.ground.some(([a, b]) => x > a && x < b);
// 上から下へ動いたときに乗る床。なければ null
export function floor(x, y0, y1, drop) {
  let best = null; for (const q of G.T.plats) if (x > q.x - 4 && x < q.x + q.w + 4) { const y = platY(q, x); if (y0 <= y + (q.arc ? 9 : 2) && y1 >= y && (!drop || q.solid) && (best === null || y < best)) best = y; }
  if (onGround(x) && y1 >= GY && y0 <= GY + 12 && (best === null || GY < best)) best = GY; return best;
}
export const hasFloor = (x, y) => floor(x, y - 3, y + 8) !== null;

// ---------- 演出 ----------
const add = f => { if (G.fx.length < 260) G.fx.push({ t: 0, ...f }); };
export const text = (x, y, s, col = INK, size = 18) => add({ k: 'txt', x, y, s, col, size, d: .9 });
export function splat(x, y, n = 8, v = 170, col = INK) { for (let i = 0; i < n; i++) { const a = R(6.3), s = R(.3, 1) * v; add({ k: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 50, r: R(1.5, 6), col, g: 520, d: R(.3, .7) }); } }
export function spray(x, y, n, a0, a1, v, col = '#f2fbff') { for (let i = 0; i < n; i++) { const a = R(a0, a1), s = R(.5, 1) * v; add({ k: 'drop', x: x + R(-3, 3), y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col, g: 700, d: R(.25, .5) }); } }
export const ring = (x, y, r, col = INK, w = 5) => add({ k: 'ring', x, y, r, col, w, d: .3 });
export const slash = (x, y, a, l, col) => add({ k: 'line', x, y, a, l, col, d: .16 });
export const shake = v => G.shake = Math.max(G.shake, v); export const stop = v => G.stop = Math.max(G.stop, v);
export function dropCoins(x, y, n) { n = Math.round(n * (WEATHER[G.wx].coin || 1)); for (let i = 0; i < n; i++)G.coins.push({ x, y: y - 10, vx: R(-110, 110), vy: R(-300, -120), t: 0 }); }

// ---------- 落雷 ----------
export const boltAt = (x, wait = .85, d = 18, boss) => { G.bolts.push({ x, t: 0, wait, d, boss, seed: R(999) }); };
function bolts() {
  for (const b of G.bolts) {
    const o = b.t; b.t += DT; if (o < b.wait && b.t >= b.wait) {
      sfx('thunder'); shake(7); const p = G.p; b.hit = GY; if (Math.abs(p.x - b.x) < 24) { const r = hurt(b.d, { x: b.x, y: p.y - 200, top: 1, bolt: 1 }); if (r === 'guard' || r === 'parry') { b.hit = p.y - 62; p.water = P.water; text(p.x, p.y - 86, '受け流し', RED, 22); ring(p.x, p.y - 56, 60, '#7b5cff'); G.parries++; if (G.boss?.k === 'raijin' && !G.boss.dead) { const f = G.boss; G.fx.push({ k: 'arc', t: 0, d: .3, x: p.x, y: p.y - 60, x2: f.x, y2: f.y - 50 }); f.zap = 1; hitFoe(f, 34, { pure: 1 }); } } }
      for (const f of G.foes) if (!f.F.reward && !f.dead && Math.abs(f.x - b.x) < 24) hitFoe(f, 26, { pure: 1 }); splat(b.x, b.hit, 8, 200);
    }
  } G.bolts = G.bolts.filter(b => b.t < b.wait + .22);
}

// ---------- 当たり ----------
// 主人公が受ける。返り値：none / hit / guard / parry
export function hurt(d, src, heavy = 1) {
  const p = G.p; if (p.inv > 0 || p.st === 'ko' || p.st === 'sink' || G.boss?.dead) return 'none'; const fr = (src.x - p.x) * p.dir > -6, ok = p.open > .4 && !p.flip[p.u] && (p.over ? src.top || src.y < p.y - 62 : fr && !src.top);
  if (ok) {
    const par = p.openT < .2, x = p.over ? p.x : p.x + p.dir * 28, y = p.over ? p.y - 66 : p.y - 28; if (par) { G.parries++; sfx('parry'); stop(.09); ring(x, y, 46, umb().color, 7); text(x, y - 22, 'はじき', umb().color, 20); p.water = Math.min(P.water, p.water + .5); } else { p.gd[p.u] -= d * .95 * heavy; sfx('guard'); p.vx -= p.dir * 60 * heavy; }
    spray(x, y, par ? 16 : 8, p.over ? -2.9 : p.dir > 0 ? -1.4 : 1.8, p.over ? -.2 : p.dir > 0 ? 1.2 : 4.5, 230); if (p.gd[p.u] <= 0) { p.gd[p.u] = 0; p.flip[p.u] = P.flip; p.inv = .5; sfx('flip'); text(p.x, p.y - 84, 'おちょこ！', RED, 22); shake(5); } return par ? 'parry' : 'guard';
  }
  p.hp -= d; p.inv = 1; p.flash = .12; p.st = 'hurt'; p.t = 0; p.vx = src.x > p.x ? -150 : 150; p.vy = -170; p.gnd = false; p.open = 0; sfx('hurt'); shake(6); stop(.07); splat(p.x, p.y - 30, 7); text(p.x, p.y - 66, '-' + Math.round(d), RED, 17); if (p.hp <= 0) { p.hp = 0; p.st = 'ko'; G.over = 2.2; G.slow = 1.2; sfx('over'); music(null); } return 'hit';
}
// 敵に当てる。o：crit急所 spin回す kx飛ぶ向き pure防げない
export function hitFoe(f, d, o = {}) {
  if (f.dead || f.F.safe) return 0; if (f.sink > .5) return 0; const from = o.x ?? G.p.x, front = (from - f.x) * f.dir > 0;
  if (f.guard && !o.pure) { if (o.spin) { f.guard = 0; f.stun = 1.7; text(f.x, f.y - 84, '崩した', RED, 22); sfx('flip'); } else if (front) { sfx('guard'); spray(f.x + f.dir * 24, f.y - 30, 6, 0, 6.3, 160); f.counter = 1; return 0; } }
  if (f.F.armor && front && !o.crit && !f.stun) d *= .5; if (f.stun > 0) d *= 1.3; if (o.crit) { d *= 2.1; G.crits++; } f.hp -= d; f.flash = .09; text(f.x + R(-8, 8), f.y - f.F.h - 8, Math.round(d) + '', o.crit ? '#b36b00' : INK, o.crit ? 24 : 16); if (o.crit) { sfx('crit'); stop(.07); shake(4); splat(f.x + f.F.wp[0] * f.dir, f.y - f.F.wp[1], 7, 190, D.WEAK); } else { sfx('hit'); stop(.025); splat(f.x, f.y - f.F.h * .55, 4, 130); }
  if (o.crit && f.k === 'gunner') { ring(f.x, f.y - 24, 64, RED, 8); sfx('cannon'); f.hp = 0; for (const g of G.foes) if (g !== f && Math.hypot(g.x - f.x, g.y - f.y) < 74) hitFoe(g, 22, { pure: 1 }); }
  if (f.hp <= 0) { f.dead = 1; f.t = 0; f.vx = (o.kx || Math.sign(f.x - from) || 1) * R(120, 190); f.vy = f.F.reward ? -160 : -240; f.sink = 0; sfx('ko'); splat(f.x, f.y - 30, 14, 240); G.kos++; G.p.water = Math.min(P.water, G.p.water + .5); dropCoins(f.x, f.y - 20, f.F.coin || 45); if (!f.F.reward && Math.random() < .07) G.items.push({ k: 'oni', x: f.x, y: f.y, vy: -200 }); if (f.F.reward) { G.slow = 1.6; G.clearT = 3.6; G.bosses++; G.shots = []; G.bolts = []; G.T.ups = []; music(null); sfx('clear'); shake(10); say(f.F.name + '、討ち取ったり'); } return 1; }
  if (f.F.reward) { f.zapd = 0; if (f.zap) { f.zap = 0; f.stun = 2.8; } } else if (!f.F.armor || o.crit || f.stun > 0) { f.stun = Math.max(f.stun, o.heavy || o.crit ? .5 : .24); f.vx = (o.kx || Math.sign(f.x - from) || 1) * (o.heavy ? 190 : 80); if (!f.F.fly && o.heavy) f.vy = -130; } return 1;
}
const segD = (x, y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - x0 - dx * t, y - y0 - dy * t); };
function poke(x0, y0, x1, y1, d, hits, o) {
  let n = 0; for (const f of G.foes) { if (f.dead || hits.has(f)) continue; const w = f.F.wp, crit = segD(f.x + w[0] * f.dir, f.y - w[1], x0, y0, x1, y1) < w[2] + 6 && !(f.k === 'yojinbo' && (G.p.x - f.x) * f.dir > 0 && G.p.y > f.y - 60); let h = crit; for (let i = 0; i <= 5 && !h; i++) { const x = x0 + (x1 - x0) * i / 5, y = y0 + (y1 - y0) * i / 5; h = Math.abs(x - f.x) < f.F.w + 8 && y > f.y - f.F.h - 7 && y < f.y + 7; } if (h) { hits.add(f); n += hitFoe(f, d, { ...o, crit }); } } return n;
}

// ---------- 主人公 ----------
function player() {
  const p = G.p, U = umb(), i = p.inp, v = p.prev, W = WEATHER[G.wx]; p.t += DT; p.inv = Math.max(0, p.inv - DT); p.flash -= DT; p.comboT -= DT; for (const k of ['a', 's', 'j']) { p.buf[k] = i[k] && !v[k] ? .14 : p.buf[k] - DT; } if (i.w && !v.w) swap(); Object.assign(v, i);
  p.water = Math.min(P.water, p.water + W.water * DT); for (const k of [0, 1]) { const id = G.meta.load[k]; if (!id) continue; if (p.flip[k] > 0) { p.flip[k] = Math.max(0, p.flip[k] - DT); if (!p.flip[k]) p.gd[k] = guardMax(id) * .5; } else p.gd[k] = Math.min(guardMax(id), p.gd[k] + (k === p.u && p.open > .4 ? 3 : 15) * DT); }
  if (p.st === 'sink') { if (p.t > .7) { const g = G.T.gaps.find(([a, b]) => p.x > a - 40 && p.x < b + 40); p.falls = g && p.fell === g ? p.falls + 1 : 1; p.fell = g; if (g && p.falls >= 2) { p.safe = g[1] + 36; p.falls = 0; } else if (g) say('水路は、跳んで傘を開く', 'スティック下＋「突く」なら、もっと高く跳べる'); p.st = 'free'; p.x = p.safe; p.y = GY; p.vx = p.vy = 0; p.gnd = true; p.inv = 1.4; } return; }
  const lock = p.st === 'hurt' || p.st === 'ko'; if (p.st === 'hurt' && p.t > .32) p.st = 'free';
  const free = p.st === 'free', want = i.o && !lock && p.st !== 'dive' && p.st !== 'thrust' && p.st !== 'spin', was = p.open; p.over = !p.gnd || i.y < -.45; if (want && !p.flip[p.u]) { if (was < .05) { p.openT = 0; sfx('open'); spray(p.x, p.y - 46, 8, -3, 0, 170); } p.open = Math.min(1, p.open + DT * 11); } else { if (was > .9) sfx('close'); p.open = Math.max(0, p.open - DT * 11); } p.openT += DT; const op = p.open > .4;
  // 左右
  if (!lock) {
    const mv = p.st === 'thrust' && p.gnd ? .15 : p.st === 'spin' ? .75 : 1; if (p.gnd) { p.vx = to(p.vx, i.x * (op ? P.openSpeed : P.speed) * mv, 1500 * DT); if (op && Math.abs(G.wind) > 60) p.x += G.wind * .28 * U.wind * DT; } else { const gl = op && p.vy > -60, t = i.x * (gl ? P.glideX : P.speed) + (gl ? G.wind * U.wind : 0); p.vx = to(p.vx, t, (p.vault > 0 ? 260 : 800) * DT); } p.vault -= DT; if (Math.abs(i.x) > .25 && p.st !== 'thrust' && p.st !== 'dive') p.dir = Math.sign(i.x);
  } else if (p.gnd) p.vx = to(p.vx, 0, 600 * DT);
  // 跳ぶ・突く・回す
  p.air = p.gnd ? .1 : p.air - DT; if (!lock && p.buf.j > 0 && p.air > 0 && p.st !== 'dive') { p.buf.j = 0; p.air = 0; if (i.y > .55 && !onGroundLevel(p)) { p.drop = .2; p.gnd = false; } else { p.vy = -P.jump * (U.hop || 1); p.gnd = false; p.cut = true; sfx('jump'); spray(p.x, p.y, 5, -2.6, -.5, 110); } } if (p.cut && !i.j && p.vy < -140 && p.st !== 'dive') { p.vy *= .55; p.cut = false; } if (p.vy > 0) p.cut = false;
  if ((free || (p.st === 'spin' && p.t > .35)) && (p.buf.a > 0 || (i.a && p.st === 'free'))) {
    if (i.y > .55) { if (p.buf.a > 0) { p.buf.a = 0; p.hits = new Set(); if (p.gnd) vault(); else { p.st = 'dive'; p.t = 0; p.vy = Math.max(p.vy, 380); p.vx *= .6; sfx('thrust'); } } }
    else { p.buf.a = 0; p.st = 'thrust'; p.t = 0; p.combo = p.comboT > 0 ? (p.combo + 1) % 3 : 0; p.up = i.y < -.4; p.hits = new Set(); p.shot = 0; sfx('thrust'); if (Math.abs(i.x) > .25) p.dir = Math.sign(i.x); if (p.gnd) p.vx = p.dir * (p.combo === 2 ? 190 : 80); else if (p.vy > 0) p.vy *= .4; }
  }
  if (free && p.st === 'free' && p.buf.s > 0) { p.buf.s = 0; p.st = 'spin'; p.t = 0; p.wet = p.water >= 1; p.tick = 0; if (p.wet) p.water--; sfx('spin'); if (!p.gnd && p.vy > -80) p.vy = -90; }
  // 突き
  if (p.st === 'thrust') {
    const T = .25 / U.rate * (p.combo === 2 ? 1.35 : 1), a = p.t / T, hv = p.combo === 2, x0 = p.x, y0 = p.y - 30, an = p.up ? -.95 : 0, L = U.reach + (hv ? 12 : 0), x1 = x0 + Math.cos(an) * L * p.dir, y1 = y0 + Math.sin(an) * L;
    if (a > .18 && a < .7) { if (!p.shot) { p.shot = 1; slash(x0, y0, Math.atan2(y1 - y0, x1 - x0), L + 12, U.color); if (U.gun) { G.shots.push({ k: 'bullet', ally: 1, x: x1, y: y1, vx: Math.cos(an) * 460 * p.dir, vy: Math.sin(an) * 460, r: 5, d: 5 * lv(), color: U.color, life: .7 }); sfx('gun'); } } const n = poke(x0, y0, x1, y1, U.dmg * lv() * (hv ? 1.7 : 1), p.hits, { heavy: hv, kx: p.dir }); if (n) { p.water = Math.min(P.water, p.water + .08); if (U.bolt && hv && !p.zap) { p.zap = 1; const f = [...p.hits][0]; G.fx.push({ k: 'zap', t: 0, d: .25, x: f.x, y: f.y, seed: R(99) }); sfx('thunder'); for (const g of G.foes) if (Math.abs(g.x - f.x) < 50 && !g.dead) hitFoe(g, 14 * lv(), { pure: 1 }); } } }
    if (a >= 1) { p.st = 'free'; p.comboT = .32; p.zap = 0; }
  }
  if (p.st === 'spin') {
    p.sp += DT * 26; const r = U.spinR, cy = p.y - 46; p.tick -= DT; if (p.tick <= 0 && p.t < .5) { p.tick = .17; for (const f of G.foes) if (!f.dead && Math.abs(f.x - p.x) < r + f.F.w && f.y > cy - r && f.y - f.F.h < cy + r) hitFoe(f, U.spin * lv() * (p.wet ? .75 : .45), { spin: 1 }); if (p.wet) { const n = 6 * (U.drops || 1); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + p.t * 5; G.shots.push({ k: 'drop', ally: 1, x: p.x + Math.cos(a) * 30, y: cy + Math.sin(a) * 12, vx: Math.cos(a) * 330, vy: Math.sin(a) * 250 - 40, g: 260, r: 5, d: 3.4 * lv(), life: .55, quiet: 1 }); } } }
    for (const s of G.shots) if (!s.ally && s.r < 12 && Math.hypot(s.x - p.x, s.y - cy) < r) { s.life = 0; spray(s.x, s.y, 5, 0, 6.3, 150); } spray(p.x + R(-32, 32), cy, 2, 0, 6.3, 260); if (p.t > .5) p.st = 'free';
  }
  // 落ちる・飛ぶ
  if (!p.gnd) {
    const y0 = p.y, lift = G.T.ups.some(u => p.x > u.x - 8 && p.x < u.x + u.w + 8) && p.y > 30; p.vy += P.g * DT * (p.st === 'dive' ? 1.4 : 1); if (op) { if (lift) { p.vy = to(p.vy, -P.lift * (.55 + U.wind * .45), 2300 * DT); if (Math.random() < .3) spray(p.x + R(-28, 28), p.y - 50, 1, -2, -1, 160); } else { const m = U.fall * (W.lift || 1); if (p.vy > m) p.vy = to(p.vy, m, 3600 * DT); } p.airX += Math.abs(p.vx) * DT; } else p.airX = 0; p.vy = Math.min(p.vy, 640); p.y += p.vy * DT; p.drop = (p.drop || 0) - DT;
    if (p.st === 'dive') { if (poke(p.x, p.y - 22, p.x + p.dir * 5, p.y + 24, U.dmg * lv() * 1.6, p.hits, { heavy: 1 })) { p.vy = -P.jump * 1.05 * (U.hop || 1); p.st = 'free'; p.vault = .1; ring(p.x, p.y + 8, 30, U.color); sfx('vault'); p.y -= 4; } }
    if (p.vy >= 0) { const f = floor(p.x, y0, p.y, p.drop > 0); if (f !== null) { p.y = f; const d = p.st === 'dive'; if (p.airX > G.maxAir) G.maxAir = p.airX; p.airX = 0; if (d) vault(.86); else { p.gnd = true; if (p.vy > 250) spray(p.x, p.y, 8, -3, -.1, 140); p.vy = 0; } } }
    if (p.y > GY + 34 && p.st !== 'ko') { p.st = 'sink'; p.t = 0; sfx('splash'); spray(p.x, GY + 24, 24, -2.5, -.6, 330); p.hp = Math.max(1, p.hp - 12); text(p.x, GY, '-12', RED, 17); p.open = 0; }
  } else { const f = floor(p.x, p.y - 10, p.y + 10); if (f === null) { p.gnd = false; p.vy = 0; } else p.y = f; if (f === GY && onGround(p.x - 30) && onGround(p.x + 30)) p.safe = p.x; }
  p.x += p.vx * DT; p.x = clamp(p.x, (G.lock ?? Math.max(0, G.far - G.W * .9)) + 14, G.lock != null ? G.lock + G.AW - 8 : G.T.end);
  // 姿勢
  const spd = Math.abs(p.vx); p.ph += spd * DT * .085; let q, ua; if (p.st === 'ko') { q = POSE.ko; ua = .3; } else if (p.st === 'hurt') { q = POSE.hurt; ua = -1.2; } else if (p.st === 'thrust') { const w = p.t < .045 / U.rate; q = w ? POSE.wind : p.up ? POSE.lungeUp : POSE.lunge; ua = p.up ? -.95 : 0; } else if (p.st === 'dive') { q = POSE.down; ua = 1.57; } else if (p.st === 'spin') { q = p.gnd ? POSE.spin : POSE.glide; ua = -1.57; } else if (!p.gnd) { q = op ? POSE.glide : p.vy < 0 ? POSE.jump : POSE.fall; ua = op ? -1.57 + p.vx * .0009 * p.dir : p.vy < 0 && p.vault > 0 ? 1.9 : -.5; } else if (op) { q = [...(p.over ? POSE.over : POSE.guard)]; if (spd > 15) { const r = A.runPose(p.ph); for (let k = 2; k < 6; k++)q[k] = r[k] * .7; } ua = p.over ? -1.57 : -.12; } else if (spd > 25) { q = A.runPose(p.ph); ua = -2.45; } else { q = POSE.idle; ua = -.75 + Math.sin(G.t * 2) * .03; } if (p.flip[p.u] && p.st === 'free') ua = -1.3;
  const k = p.st === 'thrust' ? .6 : .34; for (let n = 0; n < 10; n++)p.pose[n] += (q[n] - p.pose[n]) * k; p.ua += (ua - p.ua) * (p.st === 'thrust' ? .75 : .4);
}
const onGroundLevel = p => p.y >= GY - 1;
function vault(k = 1) { const p = G.p; p.st = 'free'; p.vy = -P.vault * k * Math.sqrt(umb().hop || 1); p.vx = (Math.abs(p.inp.x) > .2 ? Math.sign(p.inp.x) : p.dir) * P.vaultX * (k < 1 ? .7 : 1); p.gnd = false; p.vault = .45; p.cut = false; p.air = 0; sfx('vault'); ring(p.x, p.y, 34, umb().color); spray(p.x, p.y, 12, -2.8, -.3, 200); poke(p.x, p.y - 20, p.x + p.dir * 18, p.y - 2, umb().dmg * lv(), new Set(), { heavy: 1 }); }
export function swap() { const p = G.p, n = 1 - p.u; if (!G.meta.load[n] || p.st === 'ko') return; p.u = n; p.open = 0; sfx('swap'); text(p.x, p.y - 78, umb().name, umb().color === '#8fdcf2' ? '#2e7d94' : umb().color, 18); }

// ---------- 弾・銭・物 ----------
function shots() {
  const p = G.p; for (const s of G.shots) {
    s.vy += (s.g || 0) * DT; s.x += s.vx * DT; s.y += s.vy * DT; s.life -= DT; if (s.ally) { for (const f of G.foes) { if (f.dead || s.life <= 0 || f.sink > .5 || f === s.skip) continue; const w = f.F.wp, crit = !s.quiet && Math.hypot(s.x - f.x - w[0] * f.dir, s.y - f.y + w[1]) < w[2] + s.r; if (crit || (Math.abs(s.x - f.x) < f.F.w + s.r && s.y > f.y - f.F.h - s.r && s.y < f.y + s.r)) { s.life = 0; if (s.ball && f.k === 'teppo') { f.stun = 2; text(f.x, f.y - 96, 'お返し', RED, 24); ring(f.x, f.y - 40, 80, RED, 9); sfx('cannon'); } hitFoe(f, s.d, { crit, x: s.x - s.vx, kx: Math.sign(s.vx), pure: s.ball }); } } }
    else {
      const op = p.open > .4 && !p.flip[p.u], m = s.r + (op ? 15 : 0), top = p.y - (op && p.over ? 68 : 52); if (Math.abs(s.x - p.x) < 8 + m && s.y > top - s.r && s.y < p.y + s.r && p.st !== 'sink') {
        const r = hurt(s.d, { x: s.x - s.vx * .06, y: s.y - s.vy * .06, top: s.vy > Math.abs(s.vx) * .9 }, s.r > 11 ? 1.2 : 1); if (r === 'guard' || r === 'parry') { const k = r === 'parry' ? (umb().parry || 1) * 2.6 : 1.5, v = Math.hypot(s.vx, s.vy) * 1.3 + 80, o = s.from && !s.from.dead ? s.from : null; let a = Math.atan2(-Math.abs(s.vy) * .5, -s.vx); if (o) a = Math.atan2(o.y - o.F.h * .5 - s.y, o.x - s.x); Object.assign(s, { ally: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0, d: s.d * k, life: 1.6, color: umb().color }); } else if (r === 'hit') s.life = 0;
      }
    }
    if (s.life > 0 && s.y > GY - s.r && (s.g || s.vy > 0) && onGround(s.x)) { s.life = 0; if (s.r > 9) { ring(s.x, GY - 4, 34); sfx('stomp'); splat(s.x, GY - 4, 8); if (Math.abs(p.x - s.x) < 34 && p.y > GY - 24 && !s.ally) hurt(s.d * .7, { x: s.x, y: GY }); } else spray(s.x, GY, 3, -2.6, -.5, 90); }
  } G.shots = G.shots.filter(s => s.life > 0 && s.x > G.cam - 120 && s.x < G.cam + G.W + 120 && s.y < GY + 60);
}
function pickups() {
  const p = G.p; for (const c of G.coins) { const dx = p.x - c.x, dy = p.y - 28 - c.y, d = Math.hypot(dx, dy); if (c.st) { if (d < 34) c.got = 1; } else { c.t += DT; if (d < 90 && c.t > .4) { c.x += dx / d * 420 * DT; c.y += dy / d * 420 * DT; } else { const y0 = c.y; c.vy += 800 * DT; c.x += c.vx * DT; c.y += c.vy * DT; const f = c.vy > 0 && floor(c.x, y0 + 7, c.y + 7); if (f) { c.y = f - 7; c.vy *= -.4; c.vx *= .6; } } if (d < 24 && c.t > .25) c.got = 1; if (c.y > GY + 60 || c.t > 14) c.lost = 1; } if (c.got) { G.meta.coins++; G.earned++; sfx('coin'); } } G.coins = G.coins.filter(c => !c.got && !c.lost);
  for (const i of G.items) { if (i.vy !== undefined) { const y0 = i.y; i.vy += 800 * DT; i.y += i.vy * DT; const f = i.vy > 0 && floor(i.x, y0, i.y); if (f) { i.y = f; delete i.vy; } } if (Math.abs(i.x - p.x) < 24 && Math.abs(i.y - p.y) < 40 && p.st !== 'ko') { if (i.k === 'oni') { if (p.hp >= p.max) continue; p.hp = Math.min(p.max, p.hp + 30); text(p.x, p.y - 70, '体力 +30', '#3c7a1c', 18); sfx('heal'); } else if (i.id && !G.meta.own[i.id]) gain(i.id); else { text(p.x, p.y - 70, '銭 +40', INK, 20); dropCoins(i.x, i.y - 30, 40); } i.got = 1; } } G.items = G.items.filter(i => !i.got && i.y < GY + 80);
}
export function gain(id) { G.meta.own[id] = 1; say('「' + UMB[id].name + '」を手に入れた', UMB[id].text); sfx('get'); if (!G.meta.load[1]) { G.meta.load[1] = id; G.p.gd[1] = guardMax(id); } G.on.save?.(); }

// ---------- 1コマ進める ----------
export function update() {
  if (G.stop > 0) { G.stop -= DT; return; } if (G.slow > 0) { G.slow -= DT; G.skip = !G.skip; if (G.skip) return; } G.t += DT; const p = G.p, W = WEATHER[G.wx];
  const g = Math.sin(G.t * .7) * .25 + Math.sin(G.t * 1.9) * .15 + .85; G.wind += (W.wind * G.windDir * g - G.wind) * .02; if (!G.lock && !G.over) { G.wxT -= DT; if (G.wxT <= 0) { setWx(pick(Object.keys(WEATHER).filter(k => k !== G.wx))); G.wxT = R(26, 38); } } if (W.bolt && G.lock == null) { G.boltT -= DT; if (G.boltT <= 0) { G.boltT = R(1.8, 3.4); boltAt(p.x + p.vx * .7 + R(-70, 90), 1, 15); sfx('warn'); } }
  player(); for (const s of G.T.spawns) if (!s.done && s.x < G.cam + G.W + 50 && G.lock == null) { s.done = 1; spawnFoe(s); } for (const f of G.foes) stepFoe(f); G.foes = G.foes.filter(f => !f.gone && (f.F.reward || f.x > G.cam - 260)); shots(); bolts(); pickups();
  for (const f of G.fx) { f.t += DT; if (f.vx !== undefined) { f.vy += f.g * DT; f.x += f.vx * DT; f.y += f.vy * DT; } } G.fx = G.fx.filter(f => f.t < f.d); G.shake = Math.max(0, G.shake - DT * 22); if (G.banner && (G.banner.t += DT) > 3) G.banner = null; if (p.open > .8 && Math.random() < W.rain / 260) spray(p.x + (p.over ? R(-30, 30) : p.dir * 26), p.y - (p.over ? 62 : R(8, 50)), 1, -2.8, -.3, 110);
  if (G.lock == null && p.x > G.T.len + G.W * .22 && p.gnd && !G.over) { G.lock = Math.max(G.cam, G.T.len - 60); G.AW = G.W - 104; G.T.deco.push({ k: 'kura', x: G.lock + G.AW + 8, w: 126, h: 122 }); G.foes = []; G.shots = []; G.bolts = []; G.boss = spawnBoss(); setWx(G.boss.F.weather, 1); music('boss'); sfx('boss'); say(G.boss.F.name, G.boss.F.hint); }
  G.far = Math.max(G.far, p.x); const tx = G.lock ?? clamp(p.x - G.W * .31 + p.dir * 24, 0, G.T.end - G.W); G.cam += (tx - G.cam) * (G.lock != null ? .06 : .1); G.camY += (Math.min(0, p.y - 150) - G.camY) * .09;
  if (G.clearT > 0 && !G.over) { G.clearT -= DT; p.inv = 1; if (G.clearT <= 0) { G.past += G.T.len; G.far = 0; const r = G.boss.F.reward, nw = !G.meta.own[r]; if (nw) gain(r); else G.meta.coins += 60; G.phase = 'shop'; G.on.shop?.(nw ? r : null); } } if (G.over > 0) { G.over -= DT; if (G.over <= 0) { G.phase = 'over'; G.on.over?.(); } }
}

// ---------- 描く ----------
const T = (c, s, x, y, size, col, al = 'left', o = PAPER, w = 4) => { c.font = `600 ${size}px ${FONT}`; c.textAlign = al; c.lineJoin = 'round'; if (o) { c.strokeStyle = o; c.lineWidth = w; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); };
export function render(c, q, title) {
  const W = G.W, w = WEATHER[G.wx], p = G.p, t = G.t; c.setTransform(q, 0, 0, q, 0, 0); G.dark = (G.dark || 0) + ((w.dark || 0) - (G.dark || 0)) * .03; A.backdrop(c, W, G.cam, G.camY, q, G.dark); const sx = G.shake ? R(-1, 1) * G.shake * .6 : 0, sy = G.shake ? R(-1, 1) * G.shake * .6 : 0, cx = Math.round((G.cam + sx) * q) / q, cy = Math.round((G.camY + sy) * q) / q, x0 = G.cam - 20, x1 = G.cam + W + 20; c.save(); c.translate(-cx, -cy); c.lineCap = c.lineJoin = 'round';
  for (const d of G.T.deco) if (d.x + d.w + 30 > x0 && d.x - 30 < x1) A.deco(c, d, q); A.ground(c, G.T, x0, x1, t, q); for (const b of G.T.plats) if (b.boat && b.x < x1 && b.x + b.w > x0) A.boat(c, b, t); for (const u of G.T.ups) if (u.x < x1 && u.x + u.w > x0) A.updraft(c, u, t);
  for (const i of G.items) { if (i.k === 'oni') A.onigiri(c, i.x, i.y + Math.sin(t * 3) * 2); else { const U = UMB[i.id] || { color: '#b9b4a8' }; c.globalAlpha = .35; c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(i.x, i.y - 34, 34 + Math.sin(t * 4) * 3, 0, 7); c.fill(); c.globalAlpha = 1; A.umbrella(c, i.x, i.y - 12, -1.57 + Math.sin(t * 2) * .12, 1, U); } } for (const k of G.coins) if (k.x > x0 && k.x < x1) A.coin(c, k.x, k.y, t);
  for (const b of G.bolts) if (b.t < b.wait) { const k = b.t / b.wait; c.globalAlpha = .25 + k * .4; c.fillStyle = RED; c.fillRect(b.x - 1.5, G.camY, 3, GY - G.camY); c.beginPath(); c.ellipse(b.x, GY, 26 * (1.5 - k * .5), 5, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
  for (const f of G.foes) { if (f.x < x0 - 80 || f.x > x1 + 80) continue; if (f.dead) c.globalAlpha = clamp(1.6 - f.t * (f.F.reward ? .6 : 1.8), 0, 1); if (f.aim) { c.strokeStyle = RED; c.lineWidth = f.aim > .75 ? 2.4 : 1; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(f.x + f.dir * 22, f.y - 34); c.lineTo(f.x + Math.cos(f.aa) * 620, f.y - 34 + Math.sin(f.aa) * 620); c.stroke(); c.setLineDash([]); } if (f.mark) { c.globalAlpha = .4; c.fillStyle = RED; c.beginPath(); c.ellipse(f.x, GY + 1, 66, 8, 0, 0, 7); c.fill(); c.globalAlpha = 1; } A.foe(c, f, t); if (f.warn > 0 && !f.dead) T(c, '！', f.x, f.y - f.F.h - 18, 26, RED, 'center'); if (f.stun > .6 && !f.dead) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; c.fillStyle = INK; c.beginPath(); c.arc(f.x + Math.cos(a) * 20, f.y - f.F.h - 14 + Math.sin(a) * 5, 3.4, 0, 7); c.fill(); } c.globalAlpha = 1; }
  if (p && !title && p.st !== 'sink' && !(p.inv > 0 && p.st !== 'ko' && p.st !== 'hurt' && G.clearT <= 0 && (t * 18 | 0) % 2)) hero(c, p, t);
  for (const s of G.shots) A.shot(c, s, t);
  for (const b of G.bolts) if (b.t >= b.wait) A.bolt(c, b.x, G.camY - 10, b.hit ?? GY, b.seed);
  for (const f of G.fx) { const k = f.t / f.d; switch (f.k) { case 'dot': c.globalAlpha = 1 - k * k; c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - k * .4), 0, 7); c.fill(); break; case 'drop': { const a = Math.atan2(f.vy, f.vx); c.globalAlpha = 1 - k; c.strokeStyle = '#4d7f96'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - Math.cos(a) * 6, f.y - Math.sin(a) * 6); c.stroke(); c.strokeStyle = f.col; c.lineWidth = 1.8; c.stroke(); break; } case 'ring': c.globalAlpha = 1 - k; c.strokeStyle = f.col; c.lineWidth = f.w * (1 - k); c.beginPath(); c.arc(f.x, f.y, f.r * (.35 + k * .65), 0, 7); c.stroke(); break; case 'line': { c.globalAlpha = 1 - k; c.save(); c.translate(f.x, f.y); c.rotate(f.a); c.fillStyle = f.col; c.beginPath(); c.moveTo(16, -5 * (1 - k)); c.lineTo(f.l + 10, 0); c.lineTo(16, 5 * (1 - k)); c.fill(); c.restore(); break; } case 'zap': c.globalAlpha = 1 - k; A.bolt(c, f.x, G.camY - 10, f.y, f.seed, '#b9a6ff'); break; case 'arc': c.globalAlpha = 1 - k; c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(f.x, f.y); for (let i = 1; i < 6; i++)c.lineTo(f.x + (f.x2 - f.x) * i / 6 + R(-12, 12), f.y + (f.y2 - f.y) * i / 6 + R(-12, 12)); c.lineTo(f.x2, f.y2); c.stroke(); c.strokeStyle = '#d9d0ff'; c.lineWidth = 4; c.stroke(); break; case 'txt': c.globalAlpha = k > .6 ? (1 - k) / .4 : 1; T(c, f.s, f.x, f.y - 26 * (1 - (1 - k) ** 3), f.size, f.col, 'center'); } } c.globalAlpha = 1; c.restore();
  if (G.dark > .01) { c.fillStyle = `rgba(30,32,42,${G.dark * .9})`; c.fillRect(0, 0, W, H); }
  // 雨
  const n = Math.min(400, w.rain * W / 780), sl = .26 * (G.windDir || 1) + G.wind * .0034, tt = performance.now() / 1000; for (const k of [0, 1]) { c.strokeStyle = k ? 'rgba(255,255,255,.75)' : 'rgba(50,52,60,.4)'; c.lineWidth = k ? 1.5 : 1.2; c.beginPath(); for (let i = k; i < n; i += 2) { const l = 13 + i % 5 * 4, y = (RA[i * 2] * 400 + tt * (560 + i % 7 * 50)) % (H + 40) - 30, x = ((RA[i * 2 + 1] * (W + 60) - G.cam * (.5 + i % 3 * .25) + y * sl) % (W + 60) + W + 60) % (W + 60) - 30; c.moveTo(x, y); c.lineTo(x + sl * l, y + l); } c.stroke(); } c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < n / 7; i++) { const k = (tt * 2.2 + i * .37) % 1, x = ((i * 211 + Math.floor(tt * 2.2 + i * .37) * 97 - G.cam) % W + W) % W, y = GY - G.camY + 3 + i * 7 % 20; if (!onGround(x + G.cam)) continue; c.moveTo(x + 2 + k * 7, y); c.ellipse(x, y, 2 + k * 7, (2 + k * 7) * .3, 0, 0, Math.PI * 2); } c.globalAlpha = .6; c.stroke(); c.globalAlpha = 1;
  if (!title) hud(c, W);
}
export function hero(c, p, t) { const U = p.U || umb(); A.figure(c, { x: p.x, y: p.y, dir: p.dir, pose: p.pose, flash: p.flash > 0, t, vx: p.vx, vy: p.vy, tail: 1, held: (c, h) => A.umbrella(c, h[0], h[1], p.ua, p.st === 'spin' || p.flip[p.u] ? 1 : p.open, U, { sp: p.sp, flip: p.flip[p.u] > 0 }) }); }
const RA = Array.from({ length: 900 }, Math.random);
function bar(c, x, y, w, h, k, col) { c.fillStyle = INK; c.beginPath(); c.moveTo(x - 3, y - 2); c.lineTo(x + w + 5, y - 3); c.lineTo(x + w + 1, y + h + 3); c.lineTo(x - 4, y + h + 2); c.fill(); c.fillStyle = '#77767a'; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(k, 0, 1), h); }
function hud(c, W) {
  const p = G.p, U = umb(), x = 16 + G.insetL, id = G.meta.load[p.u]; bar(c, x, 14, 150, 11, p.hp / p.max, p.hp < 30 ? RED : '#fbf7ee'); T(c, Math.ceil(p.hp) + '', x + 162, 25, 16, INK); bar(c, x, 33, 100, 6, p.flip[p.u] ? 1 - p.flip[p.u] / P.flip : p.gd[p.u] / guardMax(id), p.flip[p.u] ? '#b9b4a8' : U.rim || U.color); T(c, U.name, x + 110, 41, 13, INK);
  for (let i = 0; i < 3; i++) { const k = clamp(p.water - i, 0, 1), a = x + 8 + i * 19, d = () => { c.beginPath(); c.moveTo(a, 48); c.quadraticCurveTo(a + 11, 63, a, 66); c.quadraticCurveTo(a - 11, 63, a, 48); }; d(); c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fill(); c.save(); d(); c.clip(); c.fillStyle = k >= 1 ? '#59c3ea' : '#8fa5ae'; c.fillRect(a - 8, 66 - 18 * k, 16, 18); c.restore(); } A.coin(c, x + 72, 58, 0); T(c, G.meta.coins + '', x + 84, 63, 15, INK);
  const r = W - 64 - G.insetR; T(c, WEATHER[G.wx].name, r, 26, 18, INK, 'right'); T(c, dist() + '間', r, 45, 14, INK, 'right'); const wd = G.wind; if (Math.abs(wd) > 40) { c.strokeStyle = INK; c.lineWidth = 2.6; const a = r - 74, s = Math.sign(wd), l = Math.abs(wd) * .16 + 8; c.beginPath(); c.moveTo(a - s * l, 20); c.lineTo(a + s * l, 20); c.lineTo(a + s * (l - 6), 14); c.moveTo(a + s * l, 20); c.lineTo(a + s * (l - 6), 26); c.stroke(); }
  if (G.lock == null && G.T) { const w = 150, a = W / 2 - w / 2, k = clamp(p.x / G.T.len, 0, 1); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(a, 16); c.lineTo(a + w, 16); c.stroke(); c.fillStyle = U.color; c.beginPath(); c.arc(a + w * k, 16, 6, 0, 7); c.fill(); c.lineWidth = 2; c.stroke(); T(c, '主', a + w + 14, 22, 16, INK, 'center'); } const f = G.boss; if (f && !f.dead) { const w = Math.min(280, W - 470); bar(c, W / 2 - w / 2, 14, w, 10, f.hp / f.max, RED); T(c, f.F.name, W / 2, 43, 16, INK, 'center'); }
  const b = G.banner; if (b) { const k = Math.min(1, b.t * 5, (3 - b.t) * 3); c.globalAlpha = Math.max(0, k); T(c, b.a, W / 2, 92, 32, INK, 'center', PAPER, 7); if (b.b) T(c, b.b, W / 2, 117, 16, INK, 'center', PAPER, 5); c.globalAlpha = 1; } if (p.hp > 0 && p.hp < 30) { c.strokeStyle = `rgba(216,38,44,${.35 + .2 * Math.sin(G.t * 6)})`; c.lineWidth = 10; c.strokeRect(0, 0, W, H); }
}
