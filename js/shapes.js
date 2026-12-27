// うんちの形データ。座標は 100x100。
// parts: { d } は塗りつぶし、{ t, w } は太さ w の丸い線。
// face: [x, y, 倍率]。lines: 表面の模様。
// 難易度は先頭から使うので、後ろほど前の形に似たものを置いている。
const ball = (x, y, r) => ({ d: `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z` });
const tube = (t, w) => ({ t, w });

const SHAPES = [
  // --- easy: 1-10
  { name: 'まきうんち', face: [50, 72, 1], parts: [tube('M24 80H76', 24), tube('M34 60H66', 22), tube('M44 41H56', 19), tube('M50 34Q50 20 62 15', 11)], lines: 'M26 69H60M37 50H58' },
  { name: 'いっぽん', face: [50, 50, 1], parts: [tube('M24 76L76 24', 27)] },
  { name: 'ころころ', face: [50, 29, 0.8], parts: [ball(50, 29, 18), ball(28, 70, 18), ball(72, 70, 18)] },
  { name: 'バナナ', face: [41, 64, 0.9], parts: [tube('M22 24Q22 76 78 76', 25)] },
  { name: 'ハート', face: [50, 47, 1.1], parts: [{ d: 'M50 88C20 66 8 50 10 34C12 14 38 8 50 28C62 8 88 14 90 34C92 50 80 66 50 88Z' }] },
  { name: 'ほし', face: [50, 52, 1], parts: [{ d: 'M50 10L62 37L92 40L69 60L76 90L50 74L24 90L31 60L8 40L38 37Z' }] },
  { name: 'ドーナツ', face: [50, 78, 0.75], parts: [tube('M50 22A28 28 0 1 1 49.9 22Z', 22)] },
  { name: 'にょろり', face: [27, 41, 0.7], parts: [tube('M14 58C22 24 40 28 50 50S78 76 86 42', 19)] },
  { name: 'べちゃ', face: [50, 50, 1], parts: [ball(50, 50, 24), tube('M50 50L20 24', 13), tube('M50 50L82 28', 12), tube('M50 50L86 64', 14), tube('M50 50L46 88', 14), tube('M50 50L13 60', 12)] },
  { name: 'ばってん', face: [50, 50, 0.9], parts: [tube('M22 22L78 78', 22), tube('M78 22L22 78', 22)] },
  // --- normal: 11-15
  { name: 'ひらまき', face: [50, 68, 1], parts: [tube('M22 74H78', 28), tube('M40 50H60', 23), tube('M50 42Q50 32 60 28', 11)], lines: 'M30 61H62' },
  { name: 'ふたまた', face: [50, 56, 0.8], parts: [tube('M50 84V54', 22), tube('M50 54L24 22', 20), tube('M50 54L76 22', 20)] },
  { name: 'おにぎり', face: [50, 60, 1.1], parts: [{ d: 'M39 20Q50 6 61 20L90 70Q96 88 76 88H24Q4 88 10 70Z' }] },
  { name: 'はてな', face: [55, 23, 0.65], parts: [tube('M29 34C29 12 73 12 71 36C70 50 50 48 50 64', 17), ball(50, 87, 9)] },
  { name: 'ほね', face: [50, 50, 0.8], parts: [tube('M24 50H76', 22), ball(20, 36, 13), ball(20, 64, 13), ball(80, 36, 13), ball(80, 64, 13)] },
  // --- hard: 16-20
  { name: 'にほん', face: [31, 48, 0.75], parts: [tube('M31 24V76', 23), tube('M69 24V76', 23)] },
  { name: 'うずまき', face: [50, 82, 0.55], parts: [tube('M50 50C54 42 64 48 60 58C54 70 34 66 33 48C32 28 56 20 70 32C88 48 82 82 50 83C30 84 16 72 13 56', 11)] },
  { name: 'みかづき', face: [27, 53, 0.8], parts: [{ d: 'M66 9C30 6 8 28 8 52C8 78 32 96 62 91C72 89 80 83 85 76C56 80 40 66 40 48C40 30 50 18 66 9Z' }] },
  { name: 'ソフトクリーム', face: [50, 80, 0.8], parts: [tube('M34 85H66', 19), tube('M36 69H64', 18), tube('M40 53H60', 17), tube('M44 38H56', 16), tube('M50 31Q49 16 57 11', 10)], lines: 'M37 77H60M40 61H59M44 46H56' },
  { name: 'だんご', face: [50, 50, 0.75], parts: [ball(20, 80, 16), ball(50, 50, 16), ball(80, 20, 16)] },
  // --- super: 21-25
  { name: 'ずんぐり', face: [50, 50, 1.2], parts: [tube('M40 60L60 40', 48)] },
  { name: 'さんだん', face: [50, 50, 0.7], parts: [tube('M24 19H76', 20), tube('M24 50H76', 20), tube('M24 81H76', 20)] },
  { name: 'よっつ', face: [29, 29, 0.75], parts: [ball(29, 29, 17), ball(71, 29, 17), ball(29, 71, 17), ball(71, 71, 17)] },
  { name: 'にょろにょろ', face: [23, 34, 0.55], parts: [tube('M12 64C14 22 32 22 36 50S56 84 62 50S84 20 88 62', 14)] },
  { name: 'ユーじ', face: [50, 74, 0.8], parts: [tube('M23 24V48A27 27 0 0 0 77 48V24', 23)] },
  // --- hell: 26-30
  { name: 'さかさまき', face: [50, 24, 1], parts: [tube('M24 22H76', 24), tube('M34 42H66', 22), tube('M44 61H56', 19), tube('M50 68Q50 82 62 87', 11)], lines: 'M28 34H60M39 53H58' },
  { name: 'むしめがね', face: [50, 66, 0.6], parts: [tube('M50 16A19 19 0 1 1 49.9 16Z', 15), tube('M50 60V86', 18)] },
  { name: 'おはな', face: [50, 50, 1], parts: [ball(50, 50, 22), ball(50, 23, 15), ball(76, 42, 15), ball(66, 73, 15), ball(34, 73, 15), ball(24, 42, 15)] },
  { name: 'ぎゃくいっぽん', face: [50, 50, 1], parts: [tube('M24 24L76 76', 27)] },
  { name: 'ツノまき', face: [50, 74, 1], parts: [tube('M24 78H76', 28), tube('M40 56H60', 24), tube('M40 48Q34 32 15 26', 13), tube('M60 48Q66 32 85 26', 13)], lines: 'M30 66H62' },
];

const COLORS = ['#a9683a', '#8f5230', '#bd7d42', '#9c5f45'];

function layer(shape, color, grow) {
  return shape.parts.map((p) => p.d
    ? `<path d="${p.d}" fill="${color}" stroke="${color}" stroke-width="${grow}"/>`
    : `<path d="${p.t}" fill="none" stroke="${color}" stroke-width="${p.w + grow}"/>`).join('');
}

const svg = (body) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

function pieceSvg(id) {
  const s = SHAPES[id];
  const [x, y, k] = s.face;
  const face = `<g transform="translate(${x} ${y}) scale(${k})"><circle cx="-8" cy="-2" r="4.6" fill="#fff"/><circle cx="8" cy="-2" r="4.6" fill="#fff"/><circle cx="-7.4" cy="-1.4" r="2.5" fill="#3a1c10"/><circle cx="7.4" cy="-1.4" r="2.5" fill="#3a1c10"/><path d="M-4 5Q0 9.5 4 5" fill="none" stroke="#3a1c10" stroke-width="2"/></g>`;
  const lines = s.lines ? `<path d="${s.lines}" fill="none" stroke="#3a1c10" stroke-opacity=".35" stroke-width="2.4"/>` : '';
  return svg(layer(s, '#3a1c10', 5) + layer(s, COLORS[id % COLORS.length], 0) + lines + face);
}

function moldSvg(id) {
  const s = SHAPES[id];
  return svg(`<g transform="translate(0 2)">${layer(s, '#d9a273', 6)}</g>${layer(s, '#34180d', 5)}`);
}

if (typeof module !== 'undefined') module.exports = { SHAPES, pieceSvg, moldSvg };
