// 町並みのパーツと、自動で組み合わせるルール
import { GY, ROAD, townLen } from './data.js';
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const PART = {
  house: [(T, x) => { T.deco.push({ k: 'house', x, w: 170, h: 96 }); T.plats.push({ x, w: 170, y: GY - 96 }); box(T, x - 34); T.spot(x + 90, GY - 96, .45); T.spot(x + 120, GY, .6); return 200; }, 5],
  two: [(T, x) => { T.deco.push({ k: 'two', x, w: 210, h: 164 }); T.plats.push({ x, w: 210, y: GY - 90 }, { x: x + 28, w: 154, y: GY - 164 }); box(T, x - 34); T.spot(x + 110, GY - 164, .6); T.spot(x + 30, GY - 90, .25); T.spot(x + 150, GY, .5); T.coins(x + 60, GY - 190, 4, 24, 0); return 250; }, 4],
  kura: [(T, x) => { T.deco.push({ k: 'kura', x, w: 126, h: 122 }); T.plats.push({ x, w: 126, y: GY - 122 }); box(T, x - 36, 2); T.spot(x + 60, GY - 122, .5); T.treasure(x + 64, GY - 122); return 170; }, 3],
  fence: [(T, x) => { T.deco.push({ k: 'fence', x, w: 200, h: 58 }); T.plats.push({ x, w: 200, y: GY - 58 }); T.spot(x + 60, GY, .6); T.spot(x + 150, GY - 58, .5); return 226; }, 3],
  stall: [(T, x) => { T.deco.push({ k: 'stall', x, w: 110, h: 64 }); T.plats.push({ x, w: 110, y: GY - 64 }); T.spot(x + 140, GY, .7); return 190; }, 3],
  willow: [(T, x) => { T.deco.push({ k: 'willow', x: x + 40, w: 130, h: 170 }); T.spot(x + 60, GY, .6); T.spot(x + 160, GY, .6); T.air(x + 110, GY - 100, .4); return 210; }, 3],
  torii: [(T, x) => { T.deco.push({ k: 'torii', x, w: 130, h: 116 }); T.plats.push({ x, w: 130, y: GY - 116 }); T.spot(x + 65, GY, .7); T.coins(x + 20, GY - 140, 4, 28, 0); return 180; }, 2],
  yagura: [(T, x) => { T.deco.push({ k: 'yagura', x, w: 84, h: 238 }); for (const h of [78, 156, 238]) T.plats.push({ x, w: 84, y: GY - h }); T.treasure(x + 42, GY - 238); T.coins(x + 110, GY - 220, 9, 34, 17); T.spot(x + 42, GY - 156, .4); return 110; }, 2],
  canal: [(T, x) => { const w = R(112, 150); T.gap(x, w); T.coins(x + 16, GY - 80, 4, w / 4, 0, 18); T.air(x + w / 2, GY - 110, .35); T.kappa(x + w + 40); return w + 80; }, 3],
  wide: [(T, x) => { T.gap(x, 350); T.plats.push({ x: x + 140, w: 74, y: GY + 4, boat: 1 }); T.ups.push({ x: x + 10, w: 120 }, { x: x + 222, w: 110 }); T.coins(x + 30, GY - 130, 9, 34, 0, 34); T.air(x + 175, GY - 120, .5); T.kappa(x + 400); return 430; }, 2],
  bridge: [(T, x) => { T.gap(x, 220); T.plats.push({ x: x - 6, w: 232, y: GY, arc: 30, solid: 1 }); T.deco.push({ k: 'bridge', x: x - 6, w: 232, h: 30 }); T.spot(x + 120, GY - 30, .8); return 270; }, 3],
};
function box(T, x, n = 1) { T.deco.push({ k: 'box', x, w: 32, h: 34 * n, n }); T.plats.push({ x, w: 32, y: GY - 34 * n }); }
export function makeTown(t, W, owned) {
  const T = { len: townLen(t), ground: [], plats: [], deco: [], ups: [], spawns: [], coinsAt: [], items: [], gaps: [] }, spots = [], dens = Math.min(1.5, .84 + t * .07);
  T.gap = (x, w) => T.gaps.push([x, x + w]);
  T.spot = (x, y, p) => { if (x > 420 && Math.random() < p * dens) T.spawns.push({ x, y }); };
  T.air = (x, y, p) => { if (x > 420 && Math.random() < p * dens) T.spawns.push({ x, y, air: 1 }); };
  T.kappa = x => { if (x > 420 && Math.random() < .5) T.spawns.push({ x, y: GY, wet: 1 }); };
  T.treasure = (x, y) => spots.push({ x, y });
  T.coins = (x, y, n, dx, dy, arc = 0) => { for (let i = 0; i < n; i++)T.coinsAt.push({ x: x + i * dx, y: y + i * dy - Math.sin(i / (n - 1) * Math.PI) * arc }); };
  let x = 330, last = '', hist = {}; const wet = k => k === 'canal' || k === 'wide' || k === 'bridge';
  T.deco.push({ k: 'willow', x: 90, w: 130, h: 170 });
  while (x < T.len - 160) {
    let k; if (last === 'yagura') k = pick(['canal', 'wide', 'wide']);     // 櫓の次は必ず水路。飛び降りて傘で越える
    else {
      const c = Object.keys(PART).filter(k => k !== last && !(wet(k) && wet(last)) && !(k === 'yagura' && (x > T.len - 800)) && !(wet(k) && x > T.len - 600)); let s = 0; const ws = c.map(k => s += PART[k][1] / (1 + (hist[k] || 0) * .7)), r = Math.random() * s; k = c[ws.findIndex(v => v >= r)];
      if (x > T.len * .35 && !hist.yagura && x < T.len - 900) k = 'yagura';
    }
    hist[k] = (hist[k] || 0) + 1; x += PART[k][0](T, x) + (wet(k) ? 0 : R(10, 60)); last = k;
  }
  T.len = x + 120; T.end = T.len + W + 400; let g = -600; for (const [a, b] of T.gaps) { T.ground.push([g, a]); g = b; } T.ground.push([g, T.end]);
  const far = spots.filter(s => s.x > 500), s = pick(far.length ? far : [{ x: T.len * .5, y: GY }]), miss = ROAD.filter(k => !owned[k]); T.items.push({ k: 'umb', id: miss.length ? pick(miss) : null, x: s.x, y: s.y }); T.items.push({ k: 'oni', x: solidX(T, T.len * .62), y: GY });
  return T;
}
export function solidX(T, x) { for (const [a, b] of T.gaps) if (x > a - 24 && x < b + 24) return b + 34; return x; }
