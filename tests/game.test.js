const test = require('node:test');
const assert = require('node:assert/strict');
const { SHAPES } = require('../js/shapes.js');
const { DIFFICULTIES, createGame, tryPlace, resetMolds, pickMold } = require('../js/game.js');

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

// distances は型の中心までの距離（1マス = 1）。隣の型とは約1.1離れている
test('判定: 正解の型に重なっていれば、隣の型のほうが近くても正解', () => {
  assert.equal(pickMold([0.2, 0.9], 0, -1), 0);
  assert.equal(pickMold([0.7, 0.4], 0, -1), 0);
});

test('判定: 指が正解の型の上なら、うんちの中心が離れていても正解', () => {
  assert.equal(pickMold([0.95, 1.4], 0, 0), 0);
});

test('判定: 違う型にしっかり重ねたときだけミス', () => {
  assert.equal(pickMold([1.1, 0.1], 0, 1), 1);
  assert.equal(pickMold([1.5, 0.55], 0, 1), -1);
  assert.equal(pickMold([1.5, 0.2, 0.9], -1, -1), 1);
  assert.equal(pickMold([1.5, 2], 0, -1), -1);
});

test('判定: 正解の型に端が触れていれば正解、違う型にしっかり重ねたらミス', () => {
  assert.equal(pickMold([0.95, 1.6], 0, -1), 0);
  assert.equal(pickMold([0.8, 0.4], 0, -1), 0);
  assert.equal(pickMold([0.9, 0.2], 0, -1), 1);
  assert.equal(pickMold([1.5, 0.4], 0, 1), -1);
});
