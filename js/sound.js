// 効果音とBGM。音源ファイルは使わず Web Audio で合成する。
const BGM = {
  step: 0.2, // 1音（8分音符）の秒数
  volume: 0.32,
  // 音の高さは MIDI 番号、null は休み。C - Am - F - G を2周する
  melody: [
    76, null, 79, null, 76, 72, null, 74, 76, null, 72, null, 69, null, 72, null,
    77, null, 81, null, 77, 72, null, 74, 74, null, 71, null, 67, null, 71, null,
    76, null, 79, null, 84, 79, null, 76, 76, null, 72, null, 76, null, 81, null,
    77, 76, 74, null, 72, null, 69, null, 71, null, 74, null, 79, null, null, null,
  ],
  bass: [
    48, null, 55, null, 48, null, 55, null, 45, null, 52, null, 45, null, 52, null,
    41, null, 48, null, 41, null, 48, null, 43, null, 50, null, 43, null, 50, null,
    48, null, 55, null, 48, null, 55, null, 45, null, 52, null, 45, null, 52, null,
    41, null, 48, null, 41, null, 48, null, 43, null, 50, null, 43, null, 47, null,
  ],
};

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

// 1音鳴らす。to を指定すると、その高さまで滑らかに変える
function tone(ctx, out, { type, from, to = from, at, length, volume }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
  return osc;
}

// 正解: 「ポコン♪」と上がる
function hitSound(ctx, out, at) {
  tone(ctx, out, { type: 'sine', from: 260, to: 620, at, length: 0.1, volume: 0.5 });
  tone(ctx, out, { type: 'triangle', from: hz(84), at: at + 0.07, length: 0.14, volume: 0.32 });
  tone(ctx, out, { type: 'triangle', from: hz(91), at: at + 0.14, length: 0.26, volume: 0.32 });
}

// ミス: 「ブブゥ」と震えながら下がる
function missSound(ctx, out, at) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  filter.connect(out);
  for (const [delay, from, to, length] of [[0, 150, 120, 0.13], [0.15, 135, 68, 0.38]]) {
    const osc = tone(ctx, filter, { type: 'sawtooth', from, to, at: at + delay, length, volume: 0.55 });
    const wobble = ctx.createOscillator();
    const depth = ctx.createGain();
    wobble.frequency.value = 27;
    depth.gain.value = 18;
    wobble.connect(depth).connect(osc.frequency);
    wobble.start(at + delay);
    wobble.stop(at + delay + length + 0.02);
  }
}

// カウントダウン: 3・2・1 で「ポッ」
function countSound(ctx, out, at) {
  tone(ctx, out, { type: 'triangle', from: hz(72), at, length: 0.16, volume: 0.45 });
}

// スタート: 1オクターブ上で「ポーン」
function goSound(ctx, out, at) {
  tone(ctx, out, { type: 'triangle', from: hz(84), at, length: 0.5, volume: 0.45 });
}

function bgmStep(ctx, out, index, at) {
  const melody = BGM.melody[index];
  const bass = BGM.bass[index];
  if (melody !== null) tone(ctx, out, { type: 'triangle', from: hz(melody), at, length: BGM.step * 1.5, volume: 0.3 });
  if (bass !== null) tone(ctx, out, { type: 'sine', from: hz(bass), at, length: BGM.step * 1.7, volume: 0.42 });
}

// ゲームから使う窓口。音を出せない環境では何もしない
const Sound = (() => {
  const KEY = 'unchi-katawase:muted';
  const AHEAD = 0.25; // この秒数先まで BGM を予約しておく
  let ctx = null;
  let master = null;
  let bgm = null; // { out, timer }
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch { /* 保存領域が使えない */ }

  // ブラウザの制限で、最初の音はタップなどの操作の中で準備する必要がある
  function unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return false;
    if (!ctx) {
      try { ctx = new Context(); } catch { return false; }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.7;
      master.connect(ctx.destination);
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
    return true;
  }

  function effect(play) {
    if (unlock()) play(ctx, master, ctx.currentTime);
  }

  function stopBgm() {
    if (!bgm) return;
    clearInterval(bgm.timer);
    const { out } = bgm;
    bgm = null;
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    setTimeout(() => out.disconnect(), 400);
  }

  function startBgm() {
    stopBgm();
    if (!unlock()) return;
    const out = ctx.createGain();
    out.gain.value = BGM.volume;
    out.connect(master);
    let index = 0;
    let next = ctx.currentTime + 0.05;
    const schedule = () => {
      // 処理が遅れたときは、たまった音を一度に鳴らさず今から続ける
      if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
      while (next < ctx.currentTime + AHEAD) {
        bgmStep(ctx, out, index, next);
        index = (index + 1) % BGM.melody.length;
        next += BGM.step;
      }
    };
    schedule();
    bgm = { out, timer: setInterval(schedule, 60) };
  }

  function setMuted(value) {
    muted = value;
    try { localStorage.setItem(KEY, value ? '1' : '0'); } catch { /* 今回だけ有効 */ }
    if (unlock()) master.gain.setTargetAtTime(value ? 0 : 0.7, ctx.currentTime, 0.01);
  }

  // 画面を隠している間は、ゲームの時計と一緒に音も止める
  function onVisibility() {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else unlock();
  }

  return {
    hit: () => effect(hitSound),
    miss: () => effect(missSound),
    count: () => effect(countSound),
    go: () => effect(goSound),
    startBgm,
    stopBgm,
    setMuted,
    isMuted: () => muted,
    unlock,
    onVisibility,
  };
})();

if (typeof module !== 'undefined') module.exports = { BGM };
