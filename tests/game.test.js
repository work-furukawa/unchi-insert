const test = require('node:test');
const assert = require('node:assert/strict');
const { SHAPES } = require('../js/shapes.js');
const { DIFFICULTIES, createGame, tryPlace, resetMolds, areaAt, trackArea, judgeDrop } = require('../js/game.js');

const unique = (a) => new Set(a).size === a.length;
const paired = (g) => g.hand.some((id) => g.molds.includes(id));

test('形は30種類で重複しない', () => {
  assert.equal(SHAPES.length, 30);
  assert.ok(unique(SHAPES.map((s) => s.name)));
  assert.ok(unique(SHAPES.map((s) => JSON.stringify(s.parts))));
});

test('難易度表が仕様どおり', () => {
  const rows = Object.entries(DIFFICULTIES).map(([k, d]) => [k, d.kinds, d.hand, d.molds, d.seconds]);
  assert.deepEqual(rows, [
    ['easy', 10, 3, 3, 15], ['normal', 15, 3, 3, 30], ['hard', 20, 4, 4, 45],
    ['super', 25, 4, 5, 60], ['hell', 30, 5, 6, 60],
  ]);
});

for (const key of Object.keys(DIFFICULTIES)) {
  test(`${key}: 長く遊んでも枚数・範囲・重複なしを保つ`, () => {
    const d = DIFFICULTIES[key];
    const seen = new Set();
    for (let n = 0; n < 300; n++) {
      const g = createGame(key);
      for (let i = 0; i < 20; i++) {
        assert.equal(g.hand.length, d.hand);
        assert.equal(g.molds.length, d.molds);
        assert.ok(unique(g.hand) && unique(g.molds));
        for (const id of [...g.hand, ...g.molds]) {
          assert.ok(id >= 0 && id < d.kinds);
          seen.add(id);
        }
        const h = g.hand.findIndex((id) => g.molds.includes(id));
        if (h < 0) {
          const old = g.molds;
          resetMolds(g);
          assert.ok(paired(g), 'リセット後はペアがある');
          assert.ok(!g.molds.some((id) => old.includes(id)), '全部の型が替わる');
        } else {
          tryPlace(g, h, g.molds.indexOf(g.hand[h]));
        }
      }
    }
    assert.equal(seen.size, d.kinds);
  });
}

test('正解: 1点、使った枠だけが別の形になる', () => {
  const g = { kinds: 10, score: 0, hand: [1, 2, 3], molds: [4, 2, 5] };
  assert.equal(tryPlace(g, 1, 1), true);
  assert.equal(g.score, 1);
  assert.deepEqual([g.hand[0], g.hand[2], g.molds[0], g.molds[2]], [1, 3, 4, 5]);
  assert.notEqual(g.hand[1], 2);
  assert.notEqual(g.molds[1], 2);
});

test('ミス: 得点も盤面も変わらない', () => {
  const g = { kinds: 10, score: 3, hand: [1, 2, 3], molds: [4, 2, 5] };
  assert.equal(tryPlace(g, 0, 1), false);
  assert.deepEqual(g, { kinds: 10, score: 3, hand: [1, 2, 3], molds: [4, 2, 5] });
});

test('手札が全部ペアのときのリセットでもペアが残る', () => {
  for (let i = 0; i < 200; i++) {
    const g = { kinds: 10, score: 0, hand: [1, 2, 3], molds: [3, 1, 2] };
    resetMolds(g);
    assert.ok(paired(g) && unique(g.molds));
  }
});

test('エリア: マスの隅でも、隣との中間までその型のエリア', () => {
  const centers = [[100, 100], [210, 100], [100, 210]]; // 1マス100、すき間10
  assert.equal(areaAt([100, 100], centers, 100), 0);
  assert.equal(areaAt([52, 148], centers, 100), 0);
  assert.equal(areaAt([154, 100], centers, 100), 0);
  assert.equal(areaAt([156, 100], centers, 100), 1);
  assert.equal(areaAt([100, 156], centers, 100), 2);
});

test('エリア: トレイの少し外は含み、離れた場所と空きマスは含まない', () => {
  const centers = [[100, 100], [210, 100], [100, 210]];
  assert.equal(areaAt([100, 20], centers, 100), 0);
  assert.equal(areaAt([100, 400], centers, 100), -1);
  assert.equal(areaAt([210, 210], centers, 100), -1);
});

test('ずれ: とどまったエリアからの一瞬の小さなずれは無視する', () => {
  const lit = { target: 0, since: 0, leftAt: null };
  const slipped = trackArea(lit, 1, 0.65, 500);
  assert.equal(slipped.target, 0);
  assert.equal(trackArea(slipped, 1, 0.65, 560).target, 0);
  assert.equal(trackArea(slipped, 1, 0.65, 621).target, 1);
  assert.equal(trackArea(slipped, 0, 0.5, 560).leftAt, null);
});

test('ずれ: 大きく動いたときと、通過中はすぐ切り替わる', () => {
  assert.equal(trackArea({ target: 0, since: 0, leftAt: null }, 1, 0.8, 500).target, 1);
  assert.equal(trackArea({ target: 0, since: 450, leftAt: null }, 1, 0.6, 500).target, 1);
  assert.equal(trackArea({ target: -1, since: 0, leftAt: null }, 1, Infinity, 500).target, 1);
});

test('判定: 正解の型は隣のマスに入り込んでいても正解', () => {
  const centers = [[100, 100], [210, 100]];
  assert.equal(judgeDrop([175, 100], centers, 100, { answer: 0, target: 1, raw: 1 }), 0);
  assert.equal(judgeDrop([5, 100], centers, 100, { answer: 0, target: 0, raw: 0 }), 0);
});

test('判定: 違う型は中心近くだけミス、端なら手札に戻す', () => {
  const centers = [[100, 100], [210, 100]];
  assert.equal(judgeDrop([200, 100], centers, 100, { answer: 0, target: 1, raw: 1 }), 1);
  assert.equal(judgeDrop([210, 100], centers, 100, { answer: -1, target: 1, raw: 1 }), 1);
  assert.equal(judgeDrop([260, 100], centers, 100, { answer: 0, target: 1, raw: 1 }), -1);
  assert.equal(judgeDrop([100, 178], centers, 100, { answer: 0, target: -1, raw: -1 }), -1);
});

test('エリア: 範囲を広げると、空きマスや離れた場所でも一番近い型になる', () => {
  const centers = [[100, 100], [210, 100], [100, 210]];
  assert.equal(areaAt([205, 215], centers, 100, Infinity), 2);
  assert.equal(areaAt([100, 400], centers, 100, Infinity), 2);
});
