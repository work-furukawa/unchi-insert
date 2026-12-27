const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { BACKGROUNDS, validBackground } = require('../js/background.js');

const cssDir = path.join(__dirname, '../css');
const css = fs.readFileSync(path.join(cssDir, 'background.css'), 'utf8');

test('背景: 4種類あり、それぞれ見た目が定義されている', () => {
  assert.deepEqual(BACKGROUNDS, { dots: 'みずたま', toilet: 'トイレ', factory: '工場', matsuri: '祭り' });
  for (const key of Object.keys(BACKGROUNDS)) assert.ok(css.includes(`[data-bg="${key}"] {`), key);
});

test('背景: 使っている画像がすべて存在する', () => {
  const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(urls.length > 0);
  for (const url of urls) assert.ok(fs.existsSync(path.join(cssDir, url)), url);
});

test('背景: 保存値がない・知らない値なら最初の背景にする', () => {
  assert.equal(validBackground('toilet'), 'toilet');
  for (const bad of [null, '', 'space', 'toString']) assert.equal(validBackground(bad), 'dots');
});
