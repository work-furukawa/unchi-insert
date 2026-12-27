(() => {
  const $ = (id) => document.getElementById(id);
  const app = $('app');
  const play = document.querySelector('.play-screen');
  const LOCK_MS = 1000;

  let level = 'easy';
  let game = null;
  let phase = 'idle'; // idle | countdown | playing
  let left = 0; // 現在の phase の残り ms
  let lockLeft = 0;
  let last = 0;
  let frame = 0; // 予約中の requestAnimationFrame
  let drag = null;
  let size = 0;

  // --- 自己ベスト（保存できない環境ではページを開いている間だけ保持）
  const memory = {};
  const keyOf = (lv) => `unchi-katawase:best:${lv}`;
  function getBest(lv) {
    let saved = 0;
    try { saved = Number.parseInt(localStorage.getItem(keyOf(lv)), 10); } catch { /* 保存領域が使えない */ }
    return Math.max(memory[lv] || 0, saved > 0 ? saved : 0);
  }
  function setBest(lv, score) {
    memory[lv] = score;
    try { localStorage.setItem(keyOf(lv), String(score)); } catch { /* memory だけで続ける */ }
  }

  // --- 画面
  function renderLevels() {
    $('levels').replaceChildren(...Object.entries(DIFFICULTIES).map(([key, d]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'level';
      b.innerHTML = `<strong>${key}</strong><small>${d.kinds}種類・${d.seconds}秒</small><span>自己ベスト<b>${getBest(key)}点</b></span>`;
      b.addEventListener('click', () => start(key));
      return b;
    }));
  }

  function showTitle() {
    phase = 'idle';
    cancelDrag();
    renderLevels();
    app.dataset.screen = 'title';
  }

  function slot(id, html) {
    const el = document.createElement('div');
    el.className = 'slot pop';
    el.innerHTML = html(id);
    return el;
  }
  const renderMolds = () => $('molds').replaceChildren(...game.molds.map((id) => slot(id, moldSvg)));
  const renderHand = () => $('hand').replaceChildren(...game.hand.map((id) => slot(id, pieceSvg)));

  // 手札と型を同じ大きさにして、画面に収まる最大サイズを選ぶ
  function layout() {
    if (app.dataset.screen !== 'play') return;
    cancelDrag();
    const board = $('board');
    const w = board.clientWidth - 26;
    const h = board.clientHeight - 60;
    const gap = 10;
    let best = { size: 0, empty: 0 };
    for (let mc = 1; mc <= game.molds.length; mc++) {
      for (let hc = 1; hc <= game.hand.length; hc++) {
        const moldRows = Math.ceil(game.molds.length / mc);
        const handRows = Math.ceil(game.hand.length / hc);
        const rows = moldRows + handRows;
        const s = Math.min((w + gap) / Math.max(mc, hc) - gap, (h - gap * (rows - 2)) / rows, 150);
        const empty = mc * moldRows - game.molds.length + hc * handRows - game.hand.length;
        // 同じ大きさなら空きマスの少ない並びを使う
        if (s > best.size || (s === best.size && empty <= best.empty)) best = { size: s, empty, mc, hc };
      }
    }
    size = Math.floor(best.size);
    play.style.setProperty('--size', `${size}px`);
    $('molds').style.setProperty('--cols', best.mc);
    $('hand').style.setProperty('--cols', best.hc);
  }

  // --- 進行
  function start(key) {
    level = key;
    game = createGame(key);
    phase = 'countdown';
    left = 3000;
    lockLeft = 0;
    $('hand').classList.remove('locked');
    $('score').textContent = '0';
    app.dataset.screen = 'play';
    play.classList.add('counting');
    showTime(DIFFICULTIES[key].seconds * 1000);
    renderMolds();
    renderHand();
    layout();
    last = performance.now();
    cancelAnimationFrame(frame); // すぐ再開したときに二重に進めない
    frame = requestAnimationFrame(tick);
  }

  function showTime(ms) {
    const text = String(Math.ceil(ms / 1000));
    if ($('time').textContent !== text) $('time').textContent = text;
    $('bar').style.transform = `scaleX(${ms / (DIFFICULTIES[level].seconds * 1000)})`;
    play.classList.toggle('hurry', ms <= 5000);
  }

  function tick(now) {
    if (phase === 'idle') return;
    // タブを隠すと呼ばれなくなる。戻ったときの大きな差分は捨てて一時停止扱いにする
    const dt = Math.max(0, now - last);
    last = now;
    if (dt < 1000) left -= dt;

    if (phase === 'countdown') {
      const text = left > 0 ? String(Math.ceil(left / 1000)) : '';
      if ($('countdown').textContent !== text) $('countdown').textContent = text;
      if (left <= 0) {
        phase = 'playing';
        left = DIFFICULTIES[level].seconds * 1000;
        play.classList.remove('counting');
      }
    } else {
      if (lockLeft > 0 && dt < 1000) {
        lockLeft -= dt;
        if (lockLeft <= 0) $('hand').classList.remove('locked');
      }
      showTime(Math.max(0, left));
      if (left <= 0) return finish();
    }
    frame = requestAnimationFrame(tick);
  }

  function finish() {
    phase = 'idle';
    cancelDrag();
    document.querySelectorAll('.ghost').forEach((g) => g.remove());
    const before = getBest(level);
    const isNew = game.score > before;
    if (isNew) setBest(level, game.score);
    $('result-level').textContent = level;
    $('result-score').textContent = game.score;
    $('result-art').innerHTML = pieceSvg(isNew ? 5 : 0);
    $('result-best').textContent = isNew ? '自己ベスト更新！' : `自己ベスト ${before}点`;
    $('result-best').classList.toggle('new', isNew);
    app.dataset.screen = 'result';
  }

  // --- ドラッグ
  const center = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  function cancelDrag() {
    if (!drag) return;
    drag.el.classList.remove('drag');
    drag.el.style.transform = '';
    drag = null;
    highlight(-1);
  }

  // 指があるエリアの型。手札の上にいる間はどの型でもない
  function targetOf(e) {
    const r = $('hand').getBoundingClientRect();
    const overHand = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (overHand) return -1;
    return areaAt([e.clientX, e.clientY], [...$('molds').children].map(center), size);
  }

  function highlight(target) {
    [...$('molds').children].forEach((m, i) => m.classList.toggle('target', i === target));
  }

  function celebrate(id, moldEl) {
    const r = moldEl.getBoundingClientRect();
    const g = document.createElement('div');
    g.className = 'ghost';
    g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    g.innerHTML = `${pieceSvg(id)}<b>+1</b>`;
    g.addEventListener('animationend', () => g.remove());
    document.body.append(g);
  }

  $('hand').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.slot');
    if (!el || drag || phase !== 'playing' || lockLeft > 0 || e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    el.classList.remove('pop');
    el.classList.add('drag');
    const [x, y] = center(el);
    drag = { el, pointer: e.pointerId, x, y };
    moveTo(e);
  });

  // どこをつかんでも、うんちの中心を指に合わせる
  function moveTo(e) {
    drag.el.style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px)`;
    highlight(targetOf(e));
  }

  $('hand').addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.pointer) moveTo(e);
  });

  $('hand').addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const { el } = drag;
    const h = [...$('hand').children].indexOf(el);
    const id = game.hand[h];
    const m = targetOf(e);
    cancelDrag();
    if (m < 0) return;

    if (tryPlace(game, h, m)) {
      const moldEl = $('molds').children[m];
      celebrate(id, moldEl);
      moldEl.replaceWith(slot(game.molds[m], moldSvg));
      el.replaceWith(slot(game.hand[h], pieceSvg));
      $('score').textContent = game.score;
    } else {
      lockLeft = LOCK_MS;
      $('hand').classList.add('locked');
    }
  });

  for (const type of ['pointercancel', 'lostpointercapture']) {
    $('hand').addEventListener(type, (e) => {
      if (drag && e.pointerId === drag.pointer) cancelDrag();
    });
  }

  $('reset').addEventListener('click', () => {
    if (phase !== 'playing') return;
    resetMolds(game);
    renderMolds();
  });
  $('quit').addEventListener('click', showTitle);
  $('to-title').addEventListener('click', showTitle);
  $('again').addEventListener('click', () => start(level));
  window.addEventListener('resize', layout);
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('.hand')) e.preventDefault(); });

  renderLevels();
})();
