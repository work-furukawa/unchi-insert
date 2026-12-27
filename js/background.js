// 背景の一覧。見た目は css/background.css の [data-bg="キー"] で定義する
const BACKGROUNDS = { dots: 'みずたま', toilet: 'トイレ', factory: '工場', matsuri: '祭り' };

// 保存値が壊れていたり、なくなった背景だったりしたら、最初の背景に戻す
const validBackground = (key) => (Object.hasOwn(BACKGROUNDS, key ?? '') ? key : 'dots');

const Background = {
  KEY: 'unchi-katawase:background',
  load() {
    try { return validBackground(localStorage.getItem(this.KEY)); } catch { return 'dots'; }
  },
  save(key) {
    try { localStorage.setItem(this.KEY, key); } catch { /* 今回だけ有効 */ }
  },
};

if (typeof module !== 'undefined') module.exports = { BACKGROUNDS, validBackground };
