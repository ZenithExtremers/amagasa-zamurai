// 音は全部その場で合成する（三味線ふうの弦、太鼓、雨音）
let ac, out, musicG, nb, rainG, on = true, step = 0, next = 0, mode = null, rainV = 0; const strings = {};
try { on = localStorage.getItem('amagasa-mute') !== '1'; } catch { }
export const soundOn = () => on;
export function toggleSound() { on = !on; try { localStorage.setItem('amagasa-mute', on ? '0' : '1'); } catch { } if (out) out.gain.value = on ? .8 : 0; return on; }
export function unlock() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); const cp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = on ? .8 : 0; out.connect(cp).connect(ac.destination);
    musicG = ac.createGain(); musicG.gain.value = .5; musicG.connect(out); nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), q = ac.createBiquadFilter(), h = ac.createBiquadFilter(); s.buffer = nb; s.loop = true; q.type = 'lowpass'; q.frequency.value = 5200; h.type = 'highpass'; h.frequency.value = 900; rainG = ac.createGain(); rainG.gain.value = rainV; s.connect(q).connect(h).connect(rainG).connect(out); s.start(); setInterval(sched, 60);
  }
  if (ac.state !== 'running') ac.resume().catch(() => { });
}
export const suspend = () => ac && ac.suspend().catch(() => { });
export function rain(n) { rainV = n / 210 * .1; if (rainG) rainG.gain.setTargetAtTime(rainV, ac.currentTime, .8); }
function tone(f, f2, t, d, type, v, to = out) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .02); }
function noise(t, d, v, f, type = 'lowpass', to = out) { const s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = nb; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + d + .02); }
const hz = n => 440 * 2 ** ((n - 69) / 12);
function pluck(n, t, v) {
  if (!strings[n]) { const sr = ac.sampleRate, L = Math.round(sr / hz(n)), b = ac.createBuffer(1, sr * .9 | 0, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++)d[i] = i < L ? (Math.random() * 2 - 1) * (i < L / 3 ? 1 : .5) : (d[i - L] * .52 + d[i - L + 1 > 0 ? i - L + 1 : 0] * .47); strings[n] = b; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = strings[n]; g.gain.value = v; s.connect(g).connect(musicG); s.start(t);
}
export function sfx(k) {
  if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, r = .92 + Math.random() * .16;
  ({
    thrust: () => noise(t, .08, .22, 3000, 'bandpass'), open: () => { noise(t, .11, .5, 700); tone(170, 90, t, .09, 'triangle', .35); }, close: () => noise(t, .06, .22, 1200),
    spin: () => { noise(t, .4, .3, 1800, 'bandpass'); noise(t + .08, .35, .25, 5200, 'highpass'); }, jump: () => tone(220, 420, t, .11, 'triangle', .2), vault: () => { tone(150, 560, t, .2, 'triangle', .35); noise(t, .06, .5, 500); },
    hit: () => { noise(t, .08, .6, 1500); tone(190 * r, 60, t, .1, 'triangle', .6); }, crit: () => { noise(t, .14, .7, 2200); tone(150, 40, t, .22, 'sine', .9); tone(1180 * r, 1150, t, .3, 'triangle', .2); },
    guard: () => { noise(t, .07, .5, 900); tone(330 * r, 250, t, .08, 'triangle', .35); }, parry: () => { [1320, 1980, 2640].forEach((f, i) => tone(f, f * .99, t, .4 - i * .08, 'triangle', .2)); noise(t, .08, .5, 3200); },
    flip: () => { tone(500, 120, t, .3, 'sawtooth', .2); noise(t, .25, .5, 1200); }, hurt: () => { noise(t, .1, .5, 900); tone(240, 80, t, .16, 'sawtooth', .22); }, ko: () => { noise(t, .22, .6, 800); tone(110, 36, t, .24, 'sine', .9); },
    coin: () => { tone(1568 * r, 1568 * r, t, .05, 'square', .05); tone(2093 * r, 2093 * r, t + .05, .1, 'square', .05); }, heal: () => [523, 587, 784].forEach((f, i) => tone(f, f, t + i * .07, .18, 'triangle', .28)), get: () => [62, 63, 67, 69, 74].forEach((n, i) => tone(hz(n), hz(n), t + i * .09, .35, 'triangle', .28)),
    splash: () => { noise(t, .4, .7, 1500); noise(t + .05, .3, .3, 5000, 'highpass'); }, gun: () => { noise(t, .18, .8, 2200); tone(140, 40, t, .12, 'sine', .6); }, cannon: () => { noise(t, .5, 1, 900); tone(90, 26, t, .45, 'sine', 1); }, warn: () => tone(880, 880, t, .07, 'square', .06),
    thunder: () => { noise(t, .12, .9, 5000, 'highpass'); noise(t, .9, .9, 600); tone(70, 24, t, .7, 'sine', .9); }, stomp: () => { noise(t, .35, .9, 420); tone(70, 26, t, .4, 'sine', 1); }, croak: () => { tone(92, 70, t, .16, 'sawtooth', .4); tone(98, 72, t + .18, .22, 'sawtooth', .4); },
    boss: () => { [0, .28, .5, .66, .78, .86].forEach(d => tone(120, 44, t + d, .3, 'sine', .9)); }, clear: () => [62, 67, 69, 74, 75, 79].forEach((n, i) => tone(hz(n), hz(n), t + i * .12, .5, 'triangle', .3)), over: () => [62, 58, 57, 51, 50].forEach((n, i) => tone(hz(n), hz(n), t + i * .26, .6, 'triangle', .34)), ui: () => tone(700, 900, t, .05, 'triangle', .16), swap: () => { noise(t, .05, .25, 2000); tone(400, 600, t, .08, 'triangle', .2); },
  })[k]?.();
}
// 陰旋法（レ・ミ♭・ソ・ラ・シ♭）の旋律
const LEAD = [[62, 0, 63, 62, 0, 0, 57, 0], [58, 57, 0, 55, 57, 0, 0, 0], [62, 0, 67, 0, 69, 67, 63, 0], [62, 63, 62, 58, 57, 0, 0, 0], [69, 0, 70, 69, 0, 67, 0, 63], [67, 0, 63, 62, 0, 0, 58, 57], [55, 57, 58, 62, 63, 0, 67, 63], [62, 0, 0, 62, 62, 0, 0, 0]], LOW = [38, 38, 43, 38, 45, 43, 39, 38];
export function music(m) { if (m === mode) return; mode = m; step = 0; if (ac) next = ac.currentTime + .05; }
function sched() {
  if (!ac || ac.state !== 'running' || !mode) return; if (next < ac.currentTime) next = ac.currentTime + .05; const e = 60 / (mode === 'boss' ? 164 : mode === 'title' ? 78 : 128) / 2, B = mode === 'boss', T = mode === 'title';
  while (next < ac.currentTime + .2) {
    const i = step % 8, bar = (step >> 3) % 8, t = next, n = LEAD[bar][i]; if (n) { pluck(n, t, .6); if (B) pluck(n + 12, t + e / 2, .28); } if (i === 0 || (!T && i === 4) || (B && i % 2 === 0)) pluck(LOW[bar], t, .6);
    const d = (v, f = 105) => { tone(f, 42, t, .24, 'sine', v, musicG); noise(t, .04, v * .4, 700, 'lowpass', musicG); }; if (T) { if (i === 0 && bar % 2 === 0) d(.6); } else if (i === 0 || i === 3 || i === 6) d(i ? .5 : .85); else if (B) d(.28, 150);
    if (!T && i % 4 === 2) tone(1900, 1850, t, .03, 'square', .07, musicG); next += e; step++;
  }
}
// さわらなくても鳴らす：開いたらすぐ音を用意する（ホーム画面に追加したAndroidなど、許される端末ではそのまま鳴る）。
// 鳴らせない端末では、画面のどこを最初にさわっても鳴りはじめる（スマホは「指を離したとき」しか音を許さないので pointerup・touchend も見る）
{ const EV = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown', 'click'], go = () => { if (document.hidden) return; try { unlock(); } catch { } if (ac && ac.state === 'running') EV.forEach(e => removeEventListener(e, go, true)); }; EV.forEach(e => addEventListener(e, go, { capture: true, passive: true })); go(); }
