# うんち型合わせ Implementation Plan

**Goal:** 設計書どおりのドラッグ型合わせゲームを静的ファイルだけで作る。
**Architecture:** `js/shapes.js`（形データとSVG生成）、`js/game.js`（DOM非依存のルール）、`js/main.js`（画面・ドラッグ・時計）。通常の script で読み込み、`file://` でも動く。
**Tech Stack:** HTML/CSS/JS、SVG、`node --test`（依存なし）
**Spec:** `docs/superpowers/specs/2026-12-27-unchi-katawase-design.md`

## Review Focus
- 2本指で同時にドラッグ → 1つ目だけ有効
- ドラッグ中に時間切れ → 得点にならず結果画面へ
- タブを隠す → 時計が止まる
- localStorage が使えない・値が壊れている → ベスト0として遊べる
- 小さい画面（320x568）や横向き → 全要素が画面内に収まる

## Tasks
- [x] **1. 形** `SHAPES: {name, parts, face}[]`(30)、`pieceSvg(id)`、`moldSvg(id)`。テスト: 30件、名前と形状が重複しない。一覧画像で目視確認。
- [x] **2. ルール** `DIFFICULTIES`、`createGame(key, rng) -> {hand, molds, score}`、`tryPlace(game, handIdx, moldIdx, rng) -> boolean`、`resetMolds(game, rng)`。テスト: 難易度表、重複なし、正解で該当枠だけ交換、ミスで不変、リセット後にペアあり。
- [x] **3. 画面** タイトル、カウントダウン、プレイ、結果、ロゴ、自己ベスト。ブラウザで全難易度と Review Focus を確認。
