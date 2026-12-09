// 数値は全部ここ。公開のたびに VERSION と sw.js の VER を上げる
export const VERSION = '1.0.2';
export const INK = '#17171a', PAPER = '#ebe6da', WEAK = '#ffb200', RED = '#d8262c';
export const H = 360, GY = 264, DT = 1 / 60;
export const P = { hp: 100, speed: 168, openSpeed: 82, g: 1150, jump: 412, vault: 590, vaultX: 235, glideX: 155, lift: 200, flip: 2.6, water: 3 };
// dmg突き rate速さ reach届く長さ guard丈夫さ fall落ちる速さ(小さいほど飛べる) wind風の受けやすさ spin回す威力 spinR範囲
export const UMB = {
  ban: { name: '番傘', color: '#d8262c', text: '師匠の形見。くせがない', get: 'はじめから', dmg: 10, rate: 1, reach: 62, guard: 60, fall: 62, wind: 1, spin: 8, spinR: 62 },
  vinyl: { name: 'ビニール傘', color: '#8fdcf2', text: '軽くてよく飛ぶ。すぐ裏返る', get: '道ばた', dmg: 8, rate: 1.15, reach: 60, guard: 34, fall: 34, wind: 1.6, spin: 7, spinR: 60, clear: 1 },
  iron: { name: '鉄骨の傘', color: '#e0662a', text: '重い一撃と、頑丈な盾', get: '道ばた', dmg: 18, rate: .68, reach: 66, guard: 130, fall: 92, wind: .45, spin: 14, spinR: 58 },
  fold: { name: '折りたたみ傘', color: '#1f6fe5', text: '短いが、突きがとても速い', get: '道ばた', dmg: 7, rate: 1.75, reach: 48, guard: 46, fall: 70, wind: 1, spin: 6, spinR: 50 },
  janome: { name: '蛇の目傘', color: '#c2185b', text: '回すと雨粒が倍になる', get: '道ばた', dmg: 8, rate: 1, reach: 60, guard: 52, fall: 58, wind: 1.1, spin: 13, spinR: 82, drops: 2 },
  kaminari: { name: '雷傘', color: '#7b5cff', text: '3発目の突きで雷が落ちる', get: '雷神', dmg: 10, rate: 1.1, reach: 62, guard: 62, fall: 60, wind: 1, spin: 9, spinR: 64, bolt: 1 },
  shikomi: { name: '仕込み傘', color: '#0f9d76', text: '突きと同時に弾を撃つ', get: '大筒の鉄砲頭', dmg: 9, rate: .85, reach: 60, guard: 64, fall: 70, wind: .9, spin: 8, spinR: 60, gun: 1 },
  hasu: { name: '蓮の葉傘', color: '#5fae2e', text: '高く跳べて、ふわりと降りる', get: '大ガマ', dmg: 9, rate: 1, reach: 58, guard: 56, fall: 42, wind: 1.2, spin: 9, spinR: 66, hop: 1.22 },
  kuro: { name: '黒い傘', color: '#3a3a42', rim: '#ff2d6f', text: 'はじき返しの威力が倍', get: '黒い傘の侍', dmg: 13, rate: 1.1, reach: 66, guard: 72, fall: 56, wind: 1, spin: 12, spinR: 70, parry: 2 },
};
export const ROAD = ['vinyl', 'fold', 'janome', 'iron'];
export const LV_MAX = 5, LV_COST = [0, 60, 120, 200, 320], lvMul = l => 1 + (l - 1) * .16;
export const ONIGIRI = { cost: 30, heal: 40 };
export const WEATHER = {
  kosame: { name: '小雨', say: '小雨になった', rain: 70, wind: 12, water: .16 },
  kyofu: { name: '強風', say: '風が出てきた。傘を開けば遠くへ', rain: 80, wind: 120, water: .14, lift: .5 },
  gou: { name: '豪雨', say: '豪雨。妖怪が目を覚ます', rain: 210, wind: 34, water: .5, power: 1.3, yokai: .8, coin: 1.5, dark: .2 },
  raiu: { name: '雷雨', say: '雷雨。上に傘を開いて身を守れ', rain: 140, wind: 22, water: .34, bolt: 1, yokai: .45, coin: 1.25, dark: .14 },
};
// wp：急所 [前後, 高さ, 半径]
export const FOES = {
  ronin: { name: '浪人', hp: 30, d: 13, w: 10, h: 54, coin: 4, wp: [2, 52, 8], speed: 62 },
  ninja: { name: '忍者', hp: 22, d: 10, w: 9, h: 50, coin: 4, wp: [0, 41, 8], speed: 120 },
  gunner: { name: '鉄砲足軽', hp: 20, d: 15, w: 10, h: 52, coin: 5, wp: [-6, 25, 8], speed: 40 },
  yojinbo: { name: '用心棒', hp: 84, d: 22, w: 17, h: 74, coin: 10, wp: [-19, 46, 11], speed: 44, armor: 1 },
  karakasa: { name: 'から傘お化け', yokai: 1, hp: 26, d: 12, w: 13, h: 50, coin: 5, wp: [4, 28, 9], speed: 90 },
  chochin: { name: '提灯お化け', yokai: 1, hp: 18, d: 11, w: 14, h: 36, coin: 5, wp: [4, 12, 8], speed: 46, fly: 1 },
  kappa: { name: '河童', yokai: 1, hp: 34, d: 13, w: 12, h: 46, coin: 7, wp: [0, 46, 10], speed: 70 },
};
export const BOSSES = {
  raijin: { name: '雷神', hint: '落雷は、上に傘を開いて受け流せ', hp: 330, d: 16, w: 26, h: 78, wp: [0, 92, 13], weather: 'gou', reward: 'kaminari', fly: 1 },
  teppo: { name: '大筒の鉄砲頭', hint: '砲弾は、傘で跳ね返せ', hp: 360, d: 18, w: 26, h: 80, wp: [-26, 40, 12], weather: 'kosame', reward: 'shikomi' },
  gama: { name: '大ガマ', hint: '跳んだら、傘で風に乗ってよけろ', hp: 400, d: 20, w: 50, h: 70, wp: [20, 74, 13], weather: 'gou', reward: 'hasu' },
  kuro: { name: '黒い傘の侍', hint: '師匠の仇。閉じこもったら、回して崩せ', hp: 380, d: 16, w: 11, h: 58, wp: [2, 54, 9], weather: 'kyofu', reward: 'kuro' },
};
// 町ごとの敵の強さ。はじめの2つの町はやさしい
export const scale = t => ({ hp: t === 1 ? .78 : t === 2 ? .9 : 1 + (t - 3) * .13, d: t === 1 ? .6 : t === 2 ? .78 : .92 + (t - 3) * .08 });
export const townLen = t => Math.min(5600, 3400 + t * 300);
export const TOWNS = ['傘張り長屋', '柳の河岸', '火の見の辻', '鐘撞き門前', '米蔵通り', '狐坂', '瓦町', '濡れ橋', '行灯横丁', '染物町'];
export const KAN = '〇一二三四五六七八九十';
export const kan = n => n <= 10 ? KAN[n] : n < 20 ? '十' + KAN[n - 10] : n < 100 ? KAN[n / 10 | 0] + '十' + (n % 10 ? KAN[n % 10] : '') : '' + n;
