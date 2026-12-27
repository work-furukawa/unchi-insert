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

// 判定の範囲。うんちと型の中心のずれを、1マス = 1 で表す
const HIT_RANGE = 0.75; // 正解の型: これ未満なら、違う型に近くても正解
const TOUCH_RANGE = 1; // 正解の型: 端が触れる程度でも、違う型にしっかり重なっていなければ正解
const MISS_RANGE = 0.35; // 違う型: これ未満ならしっかり重なっているとみなしてミス

// 離した位置から対象の型を選ぶ。どれでもなければ -1（手札に戻す）
// distances: うんちの中心から各型の中心までの距離、answer: 正解の型、pointed: 指の下の型（なければ -1）
function pickMold(distances, answer, pointed) {
  const toAnswer = answer >= 0 ? distances[answer] : Infinity;
  if (toAnswer < HIT_RANGE || (answer >= 0 && pointed === answer)) return answer;
  const nearest = distances.indexOf(Math.min(...distances));
  if (distances[nearest] < MISS_RANGE) return nearest;
  return toAnswer < TOUCH_RANGE ? answer : -1;
}

if (typeof module !== 'undefined') module.exports = { DIFFICULTIES, createGame, tryPlace, resetMolds, pickMold };
