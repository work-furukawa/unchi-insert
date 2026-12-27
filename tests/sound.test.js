const test = require('node:test');
const assert = require('node:assert/strict');
const { BGM } = require('../js/sound.js');

test('BGM: メロディとベースが同じ長さで、小節（8音）単位でループする', () => {
  assert.equal(BGM.melody.length, BGM.bass.length);
  assert.equal(BGM.melody.length % 8, 0);
});

test('BGM: 音は休みか、聞こえる範囲の高さ', () => {
  for (const n of [...BGM.melody, ...BGM.bass]) assert.ok(n === null || (n >= 36 && n <= 96), String(n));
});
