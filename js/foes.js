// 敵とボスの動き。1体ごとに function* で台本を書く（yield 1回＝1コマ）
import * as D from './data.js';
import { POSE, runPose } from './draw.js';
import { G, R, pick, clamp, floor, hasFloor, onGround, hurt, boltAt, sfx0, spray, splat, ring, shake, text } from './api.js';
const { GY, DT, FOES, BOSSES, WEATHER } = D, sfx = sfx0;
const HUMAN = ['ronin', 'ronin', 'ninja', 'gunner', 'yojinbo'], YOKAI = ['karakasa', 'karakasa', 'chochin', 'kappa'];
const base = (k, F, x, y) => ({ k, F, x, y, vx: 0, vy: 0, dir: -1, hp: F.hp, max: F.hp, t: 0, stun: 0, flash: 0, warn: 0, pose: [...POSE.idle], want: POSE.idle, ph: R(6), touch: 0, hitT: 0, pw: 1 });
export function spawnFoe(s) {
  const y = Math.random() < (WEATHER[G.wx].yokai || .1); let k = s.air ? (y ? 'chochin' : Math.random() < .5 ? 'chochin' : null) : s.wet ? (y || Math.random() < .5 ? 'kappa' : 'ninja') : pick(y ? YOKAI.filter(k => k !== 'kappa' || s.y === GY) : HUMAN.filter(k => k !== 'yojinbo' || (s.y === GY && G.town > 1))); if (!k) return; if (s.y < GY && k === 'ronin' && Math.random() < .6) k = 'gunner'; make(k, s.x, s.y);
}
export function make(k, x, y) { const f = base(k, FOES[k], x, k === 'chochin' && y === GY ? GY - 90 : y), q = D.scale(G.town), w = WEATHER[G.wx].power || 1; f.hp = f.max = f.F.hp * q.hp * w; f.pw = q.d * w; f.home = f.y; f.ai = AI[k](f); if (k === 'kappa') f.sink = 1; G.foes.push(f); return f; }
export function spawnBoss() {
  if (!G.order.length) { const a = ['raijin', 'teppo', 'gama'].sort(() => Math.random() - .5); G.order = [...a, 'kuro']; } const k = G.order.shift(), F = BOSSES[k], f = base(k, F, G.lock + G.AW - 90, F.fly ? -80 : GY), q = D.scale(G.town); f.hp = f.max = F.hp * q.hp; f.pw = q.d; f.ai = AI[k](f); G.foes.push(f); return f;
}
const dmg = f => f.F.d * f.pw, face = f => f.dir = G.p.x > f.x ? 1 : -1, dx = f => Math.abs(G.p.x - f.x), rage = f => f.hp < f.max * .5 ? .72 : 1;
function* W(f, t, fn) { for (let i = 0; i < t; i += DT) { fn && fn(i / t); yield; } }
function shoot(f, k, a, v, o = {}) { const s = { k, x: f.x + (o.ox ?? 20) * f.dir, y: f.y - (o.oy ?? 34), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 6, d: dmg(f), life: 4, from: f, ...o }; G.shots.push(s); return s; }
const aimP = (f, oy = 34) => Math.atan2(G.p.y - 28 - (f.y - oy), G.p.x - (f.x + 20 * f.dir));
// 前方への一撃。はじかれると、ふらつく
function strike(f, reach, hgt, d = dmg(f), heavy = 1, back = 10) { const p = G.p, a = (p.x - f.x) * f.dir; if (a > -back && a < reach && p.y > f.y - hgt && p.y - 52 < f.y + 6) { const r = hurt(d, { x: f.x, y: f.y - 30 }, heavy); if (r === 'parry') { f.stun = f.F.reward ? 1.5 : 1.3; f.want = POSE.hurt; } return r; } }
const lob = (f, x, T, g = 700, oy = 50) => { const sx = f.x + 10 * f.dir, sy = f.y - oy; return { vx: (x - sx) / T, vy: (GY - 30 - sy - g * T * T / 2) / T, g, ox: 10, oy }; };

export function stepFoe(f) {
  f.t += DT; f.flash -= DT; f.warn -= DT; f.hitT -= DT; if (f.dead) { f.vy += 620 * DT; f.x += f.vx * DT; f.y += f.vy * DT; f.rot = (f.rot || 0) + (f.F.reward ? -.01 : f.vx * .0012); if (f.F.reward && f.y > GY) { f.y = GY; f.vx = f.vy = 0; f.rot = 0; f.want = POSE.ko; } for (let i = 0; i < 10; i++)f.pose[i] += ((f.F.reward ? POSE.ko : POSE.hurt)[i] - f.pose[i]) * .2; if (f.t > (f.F.reward ? 2.6 : .9)) { if (!f.gone && f.F.reward) splat(f.x, f.y - 20, 20, 200); f.gone = 1; } return; }
  f.touch = 0; if (f.stun > 0) { f.stun -= DT; f.want = POSE.hurt; f.aim = 0; f.guard = 0; f.tongue = 0; f.mark = 0; f.hot = 0; f.open = 0; f.sink = 0; f.grav = undefined; if (f.sq) f.sq = 1; if (f.k === 'gama') G.T.ups = []; if (f.F.reward) f.vx = 0; if (f.F.fly && f.F.reward && f.y < GY - 10) f.y += 300 * DT; if (f.stun <= 0) { f.arm = undefined; f.ai = AI[f.k](f, 1); } } else if (G.over > 0 && G.p.st === 'ko') { f.vx = 0; f.want = POSE.idle; f.aim = 0; } else if (f.x < G.cam + G.W + 30) f.ai.next();
  if (!f.F.fly) { const y0 = f.y; if (!f.gnd || f.vy < 0) { f.vy += (f.grav ?? 1000) * DT; f.y += f.vy * DT; f.gnd = false; if (f.vy > 0) { const q = floor(f.x, y0, f.y); if (q !== null) { f.y = q; f.vy = 0; f.gnd = true; } } if (f.y > GY + 40 && !f.F.reward) { spray(f.x, GY + 22, 14, -2.5, -.6, 260); f.gone = 1; } } else { const q = floor(f.x, f.y - 10, f.y + 10); if (q === null) f.gnd = false; else f.y = q; if (f.vx && !f.F.reward && !hasFloor(f.x + Math.sign(f.vx) * 12, f.y)) f.vx = 0; if (f.stun > 0) f.vx *= .9; } }
  f.x += f.vx * DT; if (f.F.reward) f.x = clamp(f.x, G.lock + 40, G.lock + G.AW - 40); const p = G.p; if (f.touch && f.hitT <= 0 && Math.abs(p.x - f.x) < f.F.w + 10 && p.y > f.y - f.F.h && p.y - 50 < f.y) { const r = hurt(f.touch, { x: f.x, y: f.y - 30 }); if (r !== 'none') { f.hitT = .6; if (r !== 'hit') { f.vx *= -.7; if (r === 'parry') f.stun = 1.2; } } }
  f.ph += Math.abs(f.vx) * DT * .085; const w = f.want === 'run' ? runPose(f.ph, .8) : f.want; for (let i = 0; i < 10; i++)f.pose[i] += (w[i] - f.pose[i]) * (f.snap || .28);
}
function* walk(f, near, max = 3, sp = f.F.speed) { for (let i = 0; i < max && dx(f) > near; i += DT) { face(f); f.vx = f.dir * sp; f.want = Math.abs(f.vx) > 1 && hasFloor(f.x + f.dir * 12, f.y) ? 'run' : POSE.idle; yield; } f.vx = 0; f.want = POSE.idle; }
const AI = {
  *ronin(f) { for (; ;) { f.arm = -.5; yield* walk(f, 58); if (dx(f) > 70 || Math.abs(G.p.y - f.y) > 70) { yield* W(f, .3); continue; } face(f); f.want = POSE.raise; f.arm = -2.1; f.warn = .45; sfx('warn'); yield* W(f, .48); f.want = POSE.slash; f.vx = f.dir * 210; sfx('thrust'); let h; yield* W(f, .14, k => { f.arm = -2 + k * 2.7; if (!h && k > .4) h = strike(f, 56, 64); }); f.vx = 0; yield* W(f, .75); f.want = POSE.idle; yield* W(f, R(.2, .5)); } },
  *ninja(f) { for (; ;) { face(f); f.want = POSE.crouch; yield* W(f, R(.35, .6)); f.vy = -R(350, 440); f.gnd = false; const away = dx(f) < 130; let vx = f.dir * (away ? -120 : 120); if (!onGround(f.x + vx * .8)) vx = 0; f.vx = vx; f.want = POSE.jump; yield* W(f, .34); f.warn = .2; f.want = POSE.throw; const a = aimP(f), n = G.town > 3 ? 3 : 1; for (let i = 0; i < n; i++)shoot(f, 'shuri', a + (i - (n - 1) / 2) * .24, 250); sfx('thrust'); while (!f.gnd) yield; f.vx = 0; f.want = POSE.crouch; yield* W(f, .5); if (dx(f) < 60) { f.warn = .3; f.want = POSE.wind; yield* W(f, .32); f.want = POSE.lunge; f.vx = f.dir * 180; yield* W(f, .1); strike(f, 46, 56); f.vx = 0; yield* W(f, .6); } } },
  *gunner(f) { for (; ;) { face(f); f.want = POSE.aim; if (dx(f) > 560) { yield; continue; } f.aa = aimP(f); yield* W(f, .95, k => { if (k < .7) { face(f); f.aa += (aimP(f) - f.aa) * .12; if (f.dir > 0 ? Math.abs(f.aa) > 1.6 : Math.abs(f.aa) < 1.5) f.aa = aimP(f); } f.aim = k || .01; f.arm = f.dir > 0 ? f.aa : Math.PI - f.aa; }); f.aim = 0; shoot(f, 'bullet', f.aa, 430, { r: 5 }); sfx('gun'); splat(f.x + f.dir * 34, f.y - 36, 5, 90, '#85858a'); f.vx = -f.dir * 50; yield* W(f, .1); f.vx = 0; f.arm = .5; f.want = POSE.idle; yield* W(f, R(1.3, 1.8)); } },
  *yojinbo(f) { for (; ;) { f.arm = -1; yield* walk(f, 66); if (dx(f) > 80) { yield* W(f, .2); continue; } face(f); f.want = POSE.raise; f.arm = -2.2; f.warn = .7; sfx('warn'); yield* W(f, .72); f.want = POSE.slash; yield* W(f, .1, k => f.arm = -2.2 + k * 3); strike(f, 84, 80, dmg(f), 1.7); shake(5); sfx('stomp'); ring(f.x + f.dir * 54, f.y, 40); yield* W(f, 1.15); } },
  *karakasa(f) { f.sq = 1; for (; ;) { yield* W(f, .3, k => f.sq = 1 - k * .28); face(f); f.sq = 1.18; f.vy = -R(290, 400); f.gnd = false; f.vx = f.dir * (dx(f) < 30 ? 20 : R(90, 130)); if (!hasFloor(f.x + f.vx * .7, f.y) && !onGround(f.x + f.vx * .7)) f.vx = 0; yield; while (!f.gnd) { if (f.vy > 0) f.touch = dmg(f); yield; } f.vx = 0; f.sq = .75; spray(f.x, f.y, 5, -2.8, -.3, 100); yield* W(f, R(.25, .6), k => f.sq = .75 + k * .25); } },
  *chochin(f) { const y = f.y; for (; ;) { yield* W(f, R(1.3, 2), () => { face(f); const d = dx(f), g = d > 210 ? f.dir : d < 120 ? -f.dir : 0; f.vx += (g * f.F.speed + G.wind * .12 - f.vx) * .05; f.y += (Math.min(y, GY - 60) + Math.sin(f.t * 2) * 14 - f.y) * .06; }); if (dx(f) > 400) continue; f.warn = .5; yield* W(f, .5, () => { f.vx *= .9; face(f); }); const a = aimP(f, 12); for (let i = 0; i < (G.town > 4 ? 3 : 1); i++)shoot(f, 'fire', a + (i ? (i - 1.5) * .6 : 0), 165, { r: 8, oy: 12, ox: 8 }); sfx('spin'); } },
  *kappa(f, up) {
    if (up) f.sink = 0; for (; ;) {
      if (f.sink) { while (dx(f) > 210) yield; face(f); sfx('splash'); spray(f.x, f.y, 14, -2.4, -.7, 230); yield* W(f, .25, k => f.sink = 1 - k); f.sink = 0; } for (let i = 0; i < 2; i++) { face(f); f.want = POSE.raise; f.warn = .4; yield* W(f, .42); f.want = POSE.throw; if (dx(f) > 55) shoot(f, 'fire', 0, 0, { ...lob(f, G.p.x + G.p.vx * .4, .85), r: 8 }); else strike(f, 46, 56); sfx('thrust'); yield* W(f, .7); } yield* walk(f, 50, 1.2); f.want = POSE.crouch; yield* W(f, .25, k => f.sink = k); f.sink = 1; const x = f.x + f.dir * R(40, 110); if (onGround(x - 20) && onGround(x + 20)) f.x = x; yield* W(f, .9);
    }
  },
  // ---------- ボス ----------
  *raijin(f) {
    const L = G.lock, hi = GY - 74, fly = (x, y, s) => { f.x += clamp(x - f.x, -s * DT, s * DT); f.y += (y + Math.sin(f.t * 2.2) * 6 - f.y) * .07; }; f.want = POSE.drum; yield* W(f, 1.2, () => { face(f); fly(f.x, hi, 0); });
    for (; ;) {
      const k = rage(f), m = pick(['bolt', 'bolt', 'ball', 'dash']); face(f); if (m === 'bolt') { const n = k < 1 ? 6 : 4; for (let i = 0; i < n; i++) { f.want = i % 2 ? POSE.drum : POSE.drum2; sfx('warn'); boltAt(clamp(i % 2 && n > 4 ? G.p.x + R(-140, 140) : G.p.x + G.p.vx * .3, L + 20, L + G.AW - 20), .9, dmg(f)); yield* W(f, .5 * k, () => { face(f); fly(L + G.AW * (.5 + .34 * Math.sin(f.t)), hi, 90); }); } yield* W(f, 1.1, () => fly(f.x, hi, 0)); }
      else if (m === 'ball') { for (let i = 0; i < 3; i++) { f.want = POSE.raise; f.warn = .35; yield* W(f, .42 * k, () => { face(f); fly(f.x, hi, 0); }); f.want = POSE.throw; shoot(f, 'fire', aimP(f, 50) + R(-.1, .1), 215, { r: 10, oy: 50 }); sfx('spin'); yield* W(f, .24); } }
      else { const s = G.p.x > L + G.AW / 2 ? L + 60 : L + G.AW - 60; yield* W(f, 1, () => { face(f); fly(s, GY - 12, 620); }); f.dir = s < L + G.AW / 2 ? 1 : -1; f.want = POSE.wind; f.warn = .5; sfx('warn'); yield* W(f, .5); f.want = POSE.lunge; const e = L + G.AW - (s - L); let n = 0; while (Math.abs(f.x - e) > 12 && n++ < 150) { f.touch = dmg(f); f.x += f.dir * 440 * DT; spray(f.x, GY, 1, -2.6, -.4, 150); yield; } f.want = POSE.sit; yield* W(f, 1.25); }
      f.want = POSE.drum; yield* W(f, .5 * k, () => { face(f); fly(f.x, hi, 0); });
    }
  },
  *teppo(f) {
    f.want = POSE.aim; yield* W(f, 1.2, () => face(f));
    for (; ;) {
      const k = rage(f), m = dx(f) < 74 ? 'kick' : pick(['ball', 'ball', 'rain', 'fan']); face(f); f.want = POSE.aim; f.arm = 0;
      if (m === 'kick') { f.want = POSE.wind; f.warn = .4; yield* W(f, .42); f.want = POSE.slash; sfx('thrust'); strike(f, 92, 80, dmg(f), 1.4, 30); yield* W(f, .4); const b = G.p.x < f.x ? 1 : -1; f.vx = b * 170; f.vy = -260; f.gnd = false; yield; while (!f.gnd) yield; f.vx = 0; continue; }
      if (m === 'ball') for (let i = 0; i < (k < 1 ? 2 : 1); i++) { f.warn = .7; sfx('warn'); yield* W(f, .75 * k, () => face(f)); shoot(f, 'ball', f.dir > 0 ? 0 : Math.PI, 255, { r: 13, ox: 56, oy: 38, ball: 1 }); sfx('cannon'); shake(6); splat(f.x + f.dir * 62, f.y - 40, 10, 160, '#85858a'); f.vx = -f.dir * 130; yield* W(f, .18); f.vx = 0; yield* W(f, .35); }
      if (m === 'rain') { yield* W(f, .5, q => f.arm = -q * 1.3); const n = k < 1 ? 7 : 5; for (let i = 0; i < n; i++) { sfx('gun'); const x = clamp(i % 2 ? G.p.x + R(-120, 120) : G.p.x + G.p.vx * .5, G.lock + 20, G.lock + G.AW - 20); G.shots.push({ k: 'ball', x, y: -160 - i * 10, vx: 0, vy: 250, r: 10, d: dmg(f) * .85, life: 4, from: f }); G.fx.push({ k: 'ring', t: 0, d: 1.5, x, y: GY, r: 30, col: D.RED, w: 6 }); yield* W(f, .34 * k); } f.arm = 0; }
      if (m === 'fan') { f.warn = .55; sfx('warn'); yield* W(f, .6 * k); for (let i = -2; i < 3; i++)shoot(f, 'bullet', (f.dir > 0 ? 0 : Math.PI) + i * .15, 330, { r: 5, ox: 56, oy: 38, d: dmg(f) * .6 }); sfx('gun'); shake(4); yield* W(f, .3); }
      f.hot = 1; f.want = POSE.sit; f.arm = .5; yield* W(f, 1.25 * k); f.hot = 0; f.want = 'run'; f.arm = 0; face(f); const d = dx(f) > 330 ? f.dir : pick([-1, 1]); f.vx = d * 70; yield* W(f, .6); f.vx = 0;
    }
  },
  *gama(f) {
    f.sq = 1; sfx('croak'); yield* W(f, 1.2, q => f.sq = 1 + Math.sin(q * 12) * .05);
    for (; ;) {
      const k = rage(f), m = pick(['jump', 'jump', 'tongue', 'spit']); face(f);
      if (m === 'jump') for (let n = 0; n < (k < 1 ? 2 : 1); n++) { f.warn = .5; sfx('croak'); yield* W(f, .5, q => f.sq = 1 - q * .3); f.sq = 1.2; f.gnd = false; f.grav = 0; f.vy = -720; const u = { x: G.lock, w: G.AW }; G.T.ups.push(u); sfx('vault'); yield* W(f, .6); f.vy = 0; f.mark = 1; yield* W(f, .75 * k, () => { f.x += clamp(G.p.x - f.x, -300 * DT, 300 * DT); }); yield* W(f, .22); f.grav = 2600; f.vy = 500; f.gnd = false; yield; while (!f.gnd) { f.touch = dmg(f) * 1.2; yield; } f.mark = 0; f.grav = 1000; G.T.ups = G.T.ups.filter(q => q !== u); shake(12); sfx('stomp'); ring(f.x, GY, 150, D.INK, 10); spray(f.x, GY, 30, -3, -.1, 320); if (G.p.y > GY - 14 && dx(f) < 210) hurt(dmg(f), { x: G.p.x, y: GY + 99 }); yield* W(f, .25, q => f.sq = .7 + q * .3); f.sq = 1; }
      if (m === 'tongue') { f.warn = .5; yield* W(f, .55 * k, q => { face(f); f.sq = 1 - q * .12; }); sfx('thrust'); let h; yield* W(f, .18, q => { f.tongue = q * 240; if (!h || h === 'none') h = strike(f, 64 + f.tongue, 60, dmg(f) * .9, 1.2, 0); }); yield* W(f, .25); yield* W(f, .2, q => f.tongue = 240 * (1 - q)); f.tongue = 0; f.sq = 1; }
      if (m === 'spit') { for (let i = 0; i < (k < 1 ? 6 : 4); i++) { yield* W(f, .28, q => f.sq = 1 - Math.sin(q * 3.1) * .1); face(f); shoot(f, 'fire', 0, 0, { ...lob(f, G.p.x + R(-70, 70), R(.9, 1.2), 600, 60), ox: 50, r: 10, d: dmg(f) * .7 }); sfx('spin'); } }
      yield* W(f, 1.35 * k, q => f.sq = 1 + Math.sin(q * 9) * .03);
    }
  },
  *kuro(f) {
    f.want = POSE.over; f.ua = -1.57; f.open = 1; f.guard = 0; f.sp = 0; f.snap = .34; yield* W(f, 1.3, () => face(f));
    for (; ;) {
      const k = rage(f), m = pick(['thrust', 'thrust', 'guard', 'dive', 'glide']); f.open = 0; f.ua = -.6; f.want = POSE.idle; f.guard = 0; f.counter = 0; face(f);
      if (m === 'thrust') { yield* walk(f, 92, 1.6, 170); for (let i = 0; i < 3; i++) { face(f); f.want = POSE.wind; f.ua = 0; if (!i) { f.warn = .38; sfx('warn'); } yield* W(f, (i ? .2 : .4) * k); f.want = POSE.lunge; f.vx = f.dir * (i === 2 ? 330 : 190); sfx('thrust'); let h; yield* W(f, .13, () => { if (!h || h === 'none') h = strike(f, 70, 60, dmg(f) * (i === 2 ? 1.2 : .8)); }); f.vx = 0; if (f.stun > 0) return; } yield* W(f, .85 * k); }
      else if (m === 'guard') { f.open = 1; f.ua = -.1; f.want = POSE.guard; f.guard = 1; sfx('open'); for (let t = 0; t < 2 && !f.counter; t += DT) { face(f); f.vx = f.dir * (dx(f) > 70 ? 60 : 0); yield; } f.vx = 0; if (f.counter) { f.guard = 0; f.open = 0; f.want = POSE.lunge; f.ua = 0; f.vx = f.dir * 240; f.warn = .2; yield* W(f, .2); sfx('thrust'); strike(f, 78, 60); yield* W(f, .1); f.vx = 0; yield* W(f, .6); } f.guard = 0; }
      else if (m === 'dive') { f.want = POSE.crouch; f.ua = 1.5; f.warn = .35; yield* W(f, .35); f.vy = -600; f.gnd = false; f.vx = clamp((G.p.x - f.x) / .9, -330, 330); f.want = POSE.jump; sfx('vault'); yield* W(f, .6); f.vx = clamp((G.p.x - f.x) * 3, -160, 160); f.want = POSE.down; f.ua = 1.57; f.warn = .2; yield* W(f, .14); f.vy = 520; while (!f.gnd) { f.touch = dmg(f) * 1.1; yield; } f.vx = 0; sfx('stomp'); shake(6); ring(f.x, f.y, 60); yield* W(f, .95 * k); }
      else { f.vy = -540; f.gnd = false; f.vx = f.dir * 60; f.want = POSE.glide; f.ua = -1.57; sfx('vault'); yield* W(f, .45); f.open = 1; f.grav = 60; f.vy = 10; for (let i = 0; i < 3; i++) { sfx('spin'); yield* W(f, .5 * k, () => { f.sp += .45; f.vx += ((G.p.x > f.x ? 90 : -90) - f.vx) * .04; f.vy = Math.min(f.vy, 24); }); for (let j = 0; j < 7; j++)shoot(f, 'drop', .35 + j * .41, 215, { ox: 0, oy: 62, r: 5, d: dmg(f) * .6, g: 120 }); } f.grav = 1000; f.open = 0; while (!f.gnd) yield; f.vx = 0; yield* W(f, .8 * k); }
      yield* W(f, .25);
    }
  },
};
