// DOM に依存しないゲームのルール。うんちは SHAPES の添字で表す。
const DIFFICULTIES = {
  easy: { kinds: 10, hand: 3, molds: 3, seconds: 15 },
  normal: { kinds: 15, hand: 3, molds: 3, seconds: 30 },
  hard: { kinds: 20, hand: 4, molds: 4, seconds: 45 },
  super: { kinds: 25, hand: 4, molds: 5, seconds: 60 },
  hell: { kinds: 30, hand: 5, molds: 6, seconds: 60 },
};

// 0..kinds-1 から exclude を除いて、重複なしで count 個選ぶ
function draw(kinds, count, exclude, rng) {
  const pool = [];
  for (let i = 0; i < kinds; i++) if (!exclude.includes(i)) pool.push(i);
  const out = [];
  while (out.length < count) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

function createGame(key, rng = Math.random) {
  const { kinds, hand, molds } = DIFFICULTIES[key];
  return { kinds, score: 0, hand: draw(kinds, hand, [], rng), molds: draw(kinds, molds, [], rng) };
}

// 合えば1点を加え、使った手札と型だけを別の形に替えて true を返す
function tryPlace(game, handIdx, moldIdx, rng = Math.random) {
  if (game.hand[handIdx] !== game.molds[moldIdx]) return false;
  game.score++;
  game.hand[handIdx] = draw(game.kinds, 1, game.hand, rng)[0];
  game.molds[moldIdx] = draw(game.kinds, 1, game.molds, rng)[0];
  return true;
}

// 型を総入れ替えする。手札とのペアが必ず1組以上できる
function resetMolds(game, rng = Math.random) {
  const old = game.molds;
  const fresh = game.hand.filter((id) => !old.includes(id));
  const candidates = fresh.length ? fresh : game.hand;
  const pair = candidates[Math.floor(rng() * candidates.length)];
  const molds = draw(game.kinds, old.length - 1, [...old, pair], rng);
  molds.splice(Math.floor(rng() * old.length), 0, pair);
  game.molds = molds;
}

const AREA_REACH = 0.9; // 型のエリアが中心から届く範囲（1マス = 1）。隣とは中間で分ける

// 指の位置 [x, y] がどの型のエリアにあるかを返す。どこでもなければ -1
function areaAt([x, y], centers, size) {
  const distances = centers.map(([cx, cy]) => Math.max(Math.abs(cx - x), Math.abs(cy - y)) / size);
  const nearest = distances.indexOf(Math.min(...distances));
  return distances[nearest] < AREA_REACH ? nearest : -1;
}

if (typeof module !== 'undefined') module.exports = { DIFFICULTIES, createGame, tryPlace, resetMolds, areaAt };
