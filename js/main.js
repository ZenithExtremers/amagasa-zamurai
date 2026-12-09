import * as D from './data.js';
import { G, start, town, update, render, dist, saveData, hero, inp, setWx, guardMax } from './game.js';
import { POSE, umbrella } from './draw.js';
import { unlock, suspend, sfx, music, toggleSound, soundOn } from './audio.js';
const $ = s => document.querySelector(s), app = $('#app'), cv = $('#cv'), c = cv.getContext('2d'), pad = $('#pad'), panel = $('#panel'), pauseB = $('#pause'), { UMB } = D;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('amagasa-' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { v === null ? localStorage.removeItem('amagasa-' + k) : localStorage.setItem('amagasa-' + k, JSON.stringify(v)); } catch { } } };
const debug = /[?&]debug/.test(location.search); Object.assign(G.meta, store.get('meta', {})); const keep = G.on.save = () => store.set('meta', G.meta); let aw = 800, ah = 360, port = false, Q = 1, paused = false, reloadReady = false, safe = {};

// ---------- 画面。縦に持っていても横向きに描く（画面の回転を止めていても遊べる） ----------
function resize() {
  const w = innerWidth, h = innerHeight; port = h > w; aw = port ? h : w; ah = port ? w : h; app.style.width = aw + 'px'; app.style.height = ah + 'px'; app.style.transform = port ? `translateX(${w}px) rotate(90deg)` : ''; app.classList.toggle('port', port);
  const s = getComputedStyle($('#safe')), n = k => parseFloat(s['padding' + k]) || 0; safe = port ? { l: n('Top'), r: n('Bottom'), b: n('Left') } : { l: n('Left'), r: n('Right'), b: n('Bottom') }; for (const k of ['l', 'r', 'b']) app.style.setProperty('--s' + k, safe[k] + 'px');
  const k = Math.min(ah / 360, aw / 620); G.W = aw / k; const dpr = Math.min(devicePixelRatio || 1, 2.5); Q = k * dpr; cv.width = Math.round(aw * dpr); cv.height = Math.round(360 * k * dpr); cv.style.width = aw + 'px'; cv.style.height = 360 * k + 'px'; cv.style.top = Math.max(0, (ah - 360 * k) * .3) + 'px';
  G.insetL = safe.l / k; G.insetR = safe.r / k; pauseB.style.cssText = `left:${aw - 54 - safe.r}px;top:2px`; layout(); draw();
}
const local = e => port ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];

// ---------- 操作 ----------
let L = null; const touches = new Map(), keys = {}, BT = { a: '突く', j: '跳ぶ', o: '開く', s: '回す', w: '替える' };
// ボタンの大きさと配置は設定で変えられる。位置は画面の幅・高さに対する割合で保存する
const SIZES = [['標準', 1], ['大', 1.3], ['特大', 1.6], ['最大', 1.9]], ctl = () => { const c = store.get('ctl', {}); return { size: c.size || 1.3, pos: c.pos || {} }; }; let editing = null;
function layout() {
  pad.innerHTML = ''; touches.clear(); const C = ctl(), r = Math.min(38, ah * .092) * C.size, sr = 52 * Math.min(C.size, 1.5), R = aw - safe.r - 12, B = ah - safe.b - 8, el = (cls, t = '') => { const d = document.createElement('div'); d.className = cls; d.textContent = t; pad.append(d); return d; };
  L = { r, sr, home: [safe.l + sr + 24, B - sr - 10], s: el('st'), k: el('kn'), b: { j: [R - r, B - r], a: [R - r * 3.15, B - r], o: [R - r, B - r * 3.15], s: [R - r * 3.15, B - r * 3.15], w: [R - r * 5.1, B - r * .8, .74] } };
  for (const k in L.b) { const [x, y, z = 1] = L.b[k], e = L.b[k].el = el('bt ' + k, BT[k]); if (k === 'a') e.classList.add('k'); Object.assign(e.style, { left: x + 'px', top: y + 'px', width: r * 2 * z + 'px', height: r * 2 * z + 'px', fontSize: r * (z < 1 ? .4 : .55) + 'px' }); } Object.assign(L.s.style, { width: sr * 2 + 'px', height: sr * 2 + 'px' }); Object.assign(L.k.style, { width: sr * .9 + 'px', height: sr * .9 + 'px' }); for (const k in C.pos) { const q = C.pos[k], P = k === 'st' ? L.home : L.b[k]; if (!P) continue; const m = k === 'st' ? sr : r; P[0] = Math.min(aw - m, Math.max(m, q[0] * aw)); P[1] = Math.min(ah - m, Math.max(m, q[1] * ah)); if (P.el) Object.assign(P.el.style, { left: P[0] + 'px', top: P[1] + 'px' }); } stick(L.home, L.home); labels(1); if (editing) pad.classList.add('edit'); else pad.classList.remove('edit');
}
function stick(o, k) { L.s.style.left = o[0] + 'px'; L.s.style.top = o[1] + 'px'; L.k.style.left = k[0] + 'px'; L.k.style.top = k[1] + 'px'; }
const onBtn = (x, y) => { for (const k in L.b) if (!L.b[k].el.hidden && Math.hypot(x - L.b[k][0], y - L.b[k][1]) < L.r * (L.b[k][2] || 1) * 1.15) return k; };
const near = (x, y) => { let b = null, m = L.r * 2.1; for (const k in L.b) { const d = Math.hypot(x - L.b[k][0], y - L.b[k][1]) / (L.b[k][2] ? .85 : 1); if (d < m) { m = d; b = k; } } return b; };
pad.addEventListener('pointerdown', e => { e.preventDefault(); unlock(); const [x, y] = local(e); try { pad.setPointerCapture(e.pointerId); } catch { } if (editing) return grab(e.pointerId, x, y); const hit = onBtn(x, y); if (!hit && x < aw * .46) { for (const [id, t] of touches) if (t.o) touches.delete(id); const o = [Math.max(x, safe.l + L.sr * .7), Math.min(y, ah - L.sr * .7)]; touches.set(e.pointerId, { o, x, y }); stick(o, [x, y]); } else touches.set(e.pointerId, { b: hit || near(x, y) }); input(); });
pad.addEventListener('pointermove', e => { if (editing) return drag(e); const t = touches.get(e.pointerId); if (!t) return; const [x, y] = local(e); if (t.o) { const dx = x - t.o[0], dy = y - t.o[1], d = Math.hypot(dx, dy), m = L.sr; if (d > m * 1.25) { t.o[0] += dx * (1 - m * 1.25 / d); t.o[1] += dy * (1 - m * 1.25 / d); } t.x = x; t.y = y; stick(t.o, [x, y]); } else t.b = near(x, y) || t.b; input(); });  // 「跳ぶ」から「開く」へ指をすべらせてもいい
for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(k, e => { if (editing) return drop(e); const t = touches.get(e.pointerId); if (!t) return; touches.delete(e.pointerId); if (t.o) stick(L.home, L.home); input(); });
const KEY = { a: ['KeyJ', 'KeyZ'], o: ['KeyK', 'KeyX'], s: ['KeyL', 'KeyC'], j: ['Space'], w: ['KeyQ', 'ShiftLeft'] };
function input() {
  if (!G.p || !L) return; let x = 0, y = 0; const o = inp(); for (const t of touches.values()) { if (t.o) { x = (t.x - t.o[0]) / L.sr; y = (t.y - t.o[1]) / L.sr; } else if (t.b) o[t.b] = true; } x += (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); y += (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); for (const k in KEY) o[k] ||= KEY[k].some(q => keys[q]);
  const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (Math.abs(x) < .2) x = 0; else if (Math.abs(x) > .6) x = Math.sign(x); o.x = x; o.y = y; Object.assign(G.p.inp, o); for (const k in L.b) L.b[k].el.classList.toggle('on', o[k]);
}
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' && G.phase === 'play') return paused ? resume() : pause(); keys[e.code] = true; if (G.phase === 'play' && !paused) { if (/Arrow|Space/.test(e.code)) e.preventDefault(); unlock(); } input(); });
addEventListener('keyup', e => { keys[e.code] = false; input(); });
let lb = ''; function labels(force) { if (!G.p || !L) return; const p = G.p, s = [p.u, p.water >= 1, !!G.meta.load[1], p.inp.y > .55].join(); if (s === lb && !force) return; lb = s; const U = UMB[G.meta.load[p.u]] || UMB.ban; L.b.a.el.style.setProperty('--c', U.clear ? '#2e7d94' : U.color); L.b.a.el.textContent = p.inp.y > .55 ? '跳び突き' : '突く'; L.b.a.el.style.fontSize = L.r * (p.inp.y > .55 ? .42 : .55) + 'px'; L.b.s.el.classList.toggle('off', p.water < 1); L.b.w.el.hidden = !G.meta.load[1]; }

// ---------- 画面の切り替え ----------
function show(html, cls = 'dim') { panel.className = cls; panel.innerHTML = html; pauseB.hidden = pad.hidden = true; touches.clear(); for (const k in keys) keys[k] = false; input(); }
const on = (s, f) => panel.querySelectorAll(s).forEach((b, i) => b.addEventListener('click', () => { unlock(); sfx('ui'); f(b, i); }));
function play() { panel.innerHTML = ''; panel.className = ''; pauseB.hidden = pad.hidden = false; paused = false; resize(); last = performance.now(); acc = 0; }
const snd = b => { b.textContent = '音：' + (toggleSound() ? 'オン' : 'オフ'); }, sndB = () => `<button class="b s" data-k="snd">音：${soundOn() ? 'オン' : 'オフ'}</button>`;
function title() {
  if (reloadReady) return location.reload(); check(); paused = false; start(); Object.assign(G, { phase: 'title', banner: null, foes: [], items: [], coins: [], cam: 40 }); setWx('gou', 1); G.wind = 60; music('title'); const sv = store.get('save'), b = store.get('best', {});
  show(`<h1 aria-label="雨傘侍">雨<b>傘</b>侍</h1><p>師匠の形見の赤い傘。娘侍は、雨の城下町をゆく</p><div class="row">${sv ? `<button class="b r" data-k="cont">つづき（${D.kan(sv.town)}の町）</button>` : ''}<button class="b ${sv ? '' : 'r'}" data-k="go">はじめから</button></div><div class="row"><button class="b s" data-k="kasa">傘をえらぶ</button><button class="b s" data-k="help">遊び方</button><button class="b s" data-k="ctl">ボタン設定</button>${sndB()}</div>${b.dist ? `<p>最高記録　${b.dist}間（${D.kan(b.town)}の町）</p>` : ''}<span class="ver">v${D.VERSION}</span>`, 'title');
  on('button', b => ({ cont: () => { start(sv); play(); }, go: begin, kasa: () => kasa(title), help: () => help(title), ctl: () => setup(title), snd: () => snd(b) })[b.dataset.k]()); draw();
}
function begin() { start(); store.set('save', saveData()); play(); if (!store.get('seen')) { store.set('seen', 1); paused = true; help(play); } }
function help(back) {
  show(`<h2>遊び方</h2><div class="help"><dl><dt>突く</dt><dd>3発目が重い。押しっぱなしで連続突き。スティック上で、ななめ上を突く</dd><dt>開く</dt><dd>押している間、前を守る盾。弾は跳ね返る。スティック上で、頭の上を守る。当たる直前に開くと「はじき」</dd><dt>飛ぶ</dt><dd>空中で「開く」を押し続けると、ゆっくり降りる。風の筋に入ると、上へ運ばれる</dd><dt>跳び突き</dt><dd>スティック下＋「突く」。地面に突き立てて高く跳ぶ。空中なら真下を突き、敵を踏み台にできる</dd><dt>回す</dt><dd>まわりをなぎ払う。しずくが1つあれば雨粒も飛ぶ。しずくは雨でたまり、豪雨ほど早い</dd><dt>急所</dt><dd>敵の黄色く光る所。突くと威力が倍になる</dd><dt>おちょこ</dt><dd>受けすぎると傘が裏返り、しばらく開けない。「替える」でもう1本に持ち替える</dd><dt>天気</dt><dd>強風は遠くまで飛べるが流される。豪雨は妖怪が出て敵が強く、銭も多い。雷雨は赤い線に雷が落ちる</dd><dt>傘集め</dt><dd>町に1本、落とし物の傘がある。ボスも傘を持っている。傘と銭は、倒れても残る</dd><dt>降りる</dt><dd>屋根の上で、スティック下＋「跳ぶ」</dd><dt>キーボード</dt><dd>移動：WASDか矢印　突く：J　開く：K　回す：L　跳ぶ：スペース　替える：Q</dd></dl></div><button class="b k s" id="back">閉じる</button>`); on('#back', back);
}
const stat = (n, v, m) => `<dt>${n}</dt><dd><i style="width:${Math.min(100, v / m * 100)}%"></i></dd>`;
let sel = 'ban'; function kasa(back, shop) {
  const M = G.meta, ids = Object.keys(UMB), U = UMB[sel], own = M.own[sel], m = D.lvMul(own || 1), cost = D.LV_COST[own], slot = M.load.indexOf(sel), full = own >= D.LV_MAX;
  show(`<div class="bar"><h2>${shop ? '傘屋' : '傘をえらぶ'}</h2><span class="mon">銭 ${M.coins}</span><div class="row">${shop ? `<button class="b s" id="oni" ${M.coins < D.ONIGIRI.cost || G.p.hp >= G.p.max ? 'disabled' : ''}>おにぎり ${D.ONIGIRI.cost}銭（体力 ${Math.ceil(G.p.hp)}）</button>` : ''}<button class="b s ${shop ? 'r' : 'k'}" id="back">${shop ? '次の町へ' : 'もどる'}</button></div></div><div class="kasa"><div class="grid">${ids.map(k => `<button data-u="${k}" aria-pressed="${k === sel}" aria-label="${M.own[k] ? UMB[k].name : 'まだ持っていない傘'}">${M.own[k] ? '<canvas width="140" height="140"></canvas>' : '？'}${M.load.includes(k) ? `<i>${D.kan(M.load.indexOf(k) + 1)}</i>` : ''}</button>`).join('')}</div><div class="info">${own ? `<h2>${U.name}<small>${D.kan(own)}段</small></h2><p>${U.text}</p><dl>${stat('突き', U.dmg * U.rate * m, 21)}${stat('盾', U.guard * m, 214)}${stat('飛ぶ', 130 - U.fall, 100)}${stat('回す', U.spin * (U.drops || 1) * m, 34)}</dl><div class="row">${[0, 1].map(i => `<button class="b s" data-s="${i}" ${slot === i || (slot === 0 && !M.load[1]) ? 'disabled' : ''}>${D.kan(i + 1)}本目に持つ</button>`).join('')}</div><button class="b s k" id="up" ${full || M.coins < cost ? 'disabled' : ''}>${full ? 'これ以上は強くならない' : `強くする　${cost}銭`}</button>` : `<h2>？？？</h2><p>${D.ROAD.includes(sel) ? '町のどこかに落ちている' : `${U.get}を倒すと手に入る`}</p>`}</div></div>`);
  panel.querySelectorAll('.grid button').forEach(b => { const k = b.querySelector('canvas'); if (k) { const x = k.getContext('2d'); x.scale(1.75, 1.75); umbrella(x, 30, 62, -1.05, 1, UMB[b.dataset.u], { s: 1 }); } });
  const re = () => { keep(); kasa(back, shop); }; on('.grid button', b => { sel = b.dataset.u; kasa(back, shop); }); on('[data-s]', b => { const i = +b.dataset.s, o = M.load[i]; if (slot >= 0) M.load[slot] = o; M.load[i] = sel; re(); }); on('#up', () => { M.coins -= cost; M.own[sel]++; sfx('get'); re(); }); on('#oni', () => { M.coins -= D.ONIGIRI.cost; G.p.hp = Math.min(G.p.max, G.p.hp + D.ONIGIRI.heal); sfx('heal'); re(); }); on('#back', () => { keep(); back(); });
}
G.on.shop = id => { G.p.hp = Math.min(G.p.max, G.p.hp + 25); sel = id || G.meta.load[G.p.u]; const n = G.town + 1; record(n); store.set('save', { ...saveData(), town: n }); keep(); music('title'); kasa(() => { town(n); store.set('save', saveData()); play(); }, 1); panel.querySelectorAll('button:not(:disabled)').forEach(b => { b.disabled = true; setTimeout(() => b.disabled = false, 500); }); };  // 連打での押し間違いを防ぐ
function pause() { if (paused || G.phase !== 'play') return; paused = true; keep(); pauseMenu(); suspend(); }
function grab(id, x, y) { let b = null, m = 1e9; for (const k of [...Object.keys(L.b), 'st']) { const P = k === 'st' ? L.home : L.b[k], d = Math.hypot(x - P[0], y - P[1]); if (d < m) { m = d; b = k; } } if (m < Math.max(L.r, L.sr) * 1.6) { editing.d = { id, k: b, ox: (b === 'st' ? L.home : L.b[b])[0] - x, oy: (b === 'st' ? L.home : L.b[b])[1] - y }; sfx('ui'); } }
function drag(e) { const d = editing.d; if (!d || d.id !== e.pointerId) return; const [x, y] = local(e), st = d.k === 'st', P = st ? L.home : L.b[d.k], m = st ? L.sr : L.r; P[0] = Math.min(aw - m, Math.max(m, x + d.ox)); P[1] = Math.min(ah - m, Math.max(m, y + d.oy)); if (st) stick(P, P); else Object.assign(P.el.style, { left: P[0] + 'px', top: P[1] + 'px' }); }
function drop(e) { const d = editing.d; if (!d || d.id !== e.pointerId) return; editing.d = null; const P = d.k === 'st' ? L.home : L.b[d.k], c = ctl(); c.pos[d.k] = [P[0] / aw, P[1] / ah]; store.set('ctl', c); }
function setup(back) {
  editing = {}; const C = ctl(); panel.className = 'edit'; panel.innerHTML = `<div class="tool"><span>ボタンの大きさ</span>${SIZES.map(([n, v]) => `<button class="b s ${v === C.size ? 'k' : ''}" data-z="${v}">${n}</button>`).join('')}<button class="b s" data-k="reset">配置を元に戻す</button><button class="b s r" data-k="ok">決定</button></div><p class="tip">ボタンとスティックは、指で好きな場所へ動かせます</p>`;
  pauseB.hidden = true; pad.hidden = false; layout(); for (const k in L.b) L.b[k].el.hidden = false;
  on('[data-z]', b => { const c = ctl(); c.size = +b.dataset.z; store.set('ctl', c); setup(back); }); on('[data-k=reset]', () => { const c = ctl(); c.pos = {}; store.set('ctl', c); setup(back); }); on('[data-k=ok]', () => { editing = null; layout(); back(); });
}
function pauseMenu() { show(`<h2>雨やどり</h2><div class="row"><button class="b r" data-k="go">続ける</button><button class="b s" data-k="help">遊び方</button><button class="b s" data-k="ctl">ボタン設定</button>${sndB()}<button class="b s" data-k="quit">やめる</button></div><p>やめても、この町のはじめから「つづき」で遊べます</p>`); on('button', b => ({ go: resume, help: () => help(pauseMenu), ctl: () => setup(pauseMenu), snd: () => snd(b), quit: () => { record(G.town); title(); } })[b.dataset.k]()); }
function resume() { unlock(); play(); }
pauseB.addEventListener('click', pause);
function record(t) { const b = store.get('best', {}), d = dist(), n = d > (b.dist || 0); if (n) store.set('best', { dist: d, town: t }); return n; }
G.on.over = () => {
  const prev = store.get('best', {}).dist || 0, n = record(G.town); store.set('save', null); keep(); show(`<h2>${n && prev ? '新記録' : '雨に散る'}</h2><p class="big">${dist()}間</p><div class="stats"><span>町<b>${D.kan(G.town)}</b></span><span>倒した数<b>${G.kos}</b></span><span>急所<b>${G.crits}</b></span><span>はじき<b>${G.parries}</b></span><span>集めた銭<b>${G.earned}</b></span><span>最高記録<b>${Math.max(prev, dist())}間</b></span></div><div class="row"><button class="b r" data-k="re" disabled>もう一度</button><button class="b s" data-k="kasa" disabled>傘をえらぶ</button><button class="b s" data-k="t" disabled>タイトルへ</button></div>`); setTimeout(() => panel.querySelectorAll('button').forEach(b => b.disabled = false), 500); on('button', b => b.dataset.k === 're' && !reloadReady ? begin() : b.dataset.k === 'kasa' ? kasa(title) : title());
};

// ---------- 描画と時間 ----------
let last = performance.now(), acc = 0; const demo = { x: 0, y: 0, dir: -1, vx: -60, vy: 0, st: '', inv: 0, open: 1, over: true, flip: [0, 0], u: 0, ua: -2.05, sp: 0, pose: [.04, 26, 7, 0, -6, 0, 11, 5, 8, 9] };
function draw() { if (!G.T) return; const t = G.phase === 'title'; if (t) { G.t = performance.now() / 1000; G.cam = 40 + G.t * 6 % 600; } render(c, Q, t); if (!t) return; c.setTransform(Q, 0, 0, Q, 0, 0); const b = G.t; demo.sp = b * .8; demo.U = UMB[G.meta.load[0]]; demo.dir = -1; c.save(); c.translate(G.W * .8, 300 + Math.sin(b * 1.6)); c.scale(2.7, 2.7); hero(c, demo, b); c.restore(); }
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; if (G.phase === 'play' && !paused) { acc += dt; while (acc >= D.DT) { update(); acc -= D.DT; if (G.phase !== 'play') { acc = 0; break; } } labels(); } if (G.phase === 'title' || (G.phase === 'play' && !paused)) draw(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); document.addEventListener('contextmenu', e => e.preventDefault()); for (const k of ['gesturestart', 'dblclick']) document.addEventListener(k, e => e.preventDefault());
let hy = 0; document.addEventListener('touchstart', e => { hy = local(e.touches[0])[1]; }, { passive: true }); document.addEventListener('touchmove', e => { const h = e.target.closest('.help'); if (h && port) { const y = local(e.touches[0])[1]; h.scrollTop += hy - y; hy = y; } if (!h || port) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); suspend(); keep(); } else check(); }); document.addEventListener('pointerdown', () => { if (!paused) unlock(); });

// ---------- 更新が確実に届く仕組み ----------
let check = () => { };
if ('serviceWorker' in navigator && !debug) {
  const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { check = () => r.update().catch(() => { }); check(); }).catch(() => { });
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) return; reloadReady = true; if (G.phase === 'title') location.reload(); });  // 遊んでいる途中では読み込み直さない
}
title(); resize(); requestAnimationFrame(frame); document.fonts?.load('20px Yuji', '雨傘侍').then(() => draw()).catch(() => { });
if (debug) window.AZ = { G, D, update, start, town, play, draw, title, store, kasa, pauseLoop: v => paused = v };
