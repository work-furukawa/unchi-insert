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

const AREA_REACH = 1.05; // 型のエリアが中心から届く範囲（1マス = 1）。隣とは中間で分ける
const HIT_REACH = 0.8; // 正解の型は、隣のエリアに入っていてもここまでなら正解
const MISS_REACH = 0.45; // 違う型は、ここまで中心に近いときだけミス
const SLIP_REACH = 0.75; // 指がずれても、ここまでなら元のエリアにとどまれる
const SETTLE_MS = 100; // これだけ同じエリアにいたら、とどまったとみなす（通過中は対象外）
const SLIP_MS = 120; // ずれを無視する時間。過ぎたら新しいエリアに切り替える

// 型の中心からの距離（1マス = 1、縦横の大きいほう）
const areaDistance = ([x, y], [cx, cy], size) => Math.max(Math.abs(cx - x), Math.abs(cy - y)) / size;

// 指の位置 [x, y] がどの型のエリアにあるかを返す。どこでもなければ -1
function areaAt(point, centers, size, reach = AREA_REACH) {
  const distances = centers.map((c) => areaDistance(point, c, size));
  const nearest = distances.indexOf(Math.min(...distances));
  return distances[nearest] < reach ? nearest : -1;
}

// 光らせるエリアを更新する。離す瞬間などの小さなずれでは切り替えない
// prev: { target, since, leftAt }、raw: 今の指の位置のエリア、distance: 指から prev.target の中心までの距離
function trackArea(prev, raw, distance, now) {
  if (raw === prev.target) return { ...prev, leftAt: null };
  const leftAt = prev.leftAt ?? now;
  const settled = prev.target >= 0 && leftAt - prev.since >= SETTLE_MS;
  if (settled && distance < SLIP_REACH && now - leftAt < SLIP_MS) return { ...prev, leftAt };
  return { target: raw, since: now, leftAt: null };
}

// 離したときの判定。はめる型を返す。どれでもなければ -1（手札に戻す）
// answer: 正解の型、target: 光っているエリア、raw: 指の真下のエリア（どれも、なければ -1）
function judgeDrop(point, centers, size, { answer, target, raw }) {
  if (answer >= 0) {
    if (target === answer || raw === answer) return answer;
    if (raw >= 0 && areaDistance(point, centers[answer], size) < HIT_REACH) return answer;
  }
  return target >= 0 && areaDistance(point, centers[target], size) < MISS_REACH ? target : -1;
}

if (typeof module !== 'undefined') module.exports = { DIFFICULTIES, createGame, tryPlace, resetMolds, areaDistance, areaAt, trackArea, judgeDrop };
