# うんち型合わせ

うんちをドラッグして、同じ形の型にはめるゲームです。1回15秒〜1分で遊べます。

**▶ 遊ぶ: https://work-furukawa.github.io/unchi-insert/**

| <img src="assets/icon-pc.svg" width="72" alt=""> | <img src="assets/icon-phone.svg" width="72" alt=""> |
|:---:|:---:|
| PC | スマホ |

PCでもスマホでも、ブラウザだけで遊べます。インストールは不要です。

## 遊び方

- 難易度(easy / normal / hard / super / hell)を選ぶと、カウントダウンのあとに始まります
- 手札のうんちを、同じ形の型までドラッグして離すと1点です
- 違う型にはめるとミスです。得点は減りませんが、1秒間手札を動かせません
- 合う形がないときは「リセット」で型を総入れ替えできます。何度でも使えます
- タイトルの「設定」で、背景を変えられます
- 自己ベストは難易度ごとに、遊んでいるブラウザに保存されます

## 開発

ビルドは不要です。外部ライブラリも使っていません。

```sh
python3 -m http.server   # http://localhost:8000 で開く
node --test              # テスト(Node.jsが必要)
```

難易度と判定の数値は `js/game.js`、うんちの形は `js/shapes.js`、音は `js/sound.js` で調整できます。
