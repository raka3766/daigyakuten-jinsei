/* 大逆転人生 — 音（BGM と効果音）
   ・音の素材は ComfyUI（BGM：ACE-Step 1.5／効果音：Stable Audio 3）で作った snd/*.mp3（元の候補は art/audio/candidates）
   ・ブラウザは最初に画面を触るまで音を出せないので、最初のタップで鳴らしはじめる
   ・左下のボタンで「🔊 BGM＋効果音 → 🔔 効果音だけ → 🔇 消音」を切りかえ（端末ごとに覚える）
   ・ホスト（index.html）は画面に合わせて BGM を切りかえる。スマホ（guest.html）は最初は効果音だけ */
(function () {
'use strict';
const isGuest = /guest\.html/.test(location.pathname);
const KEY = 'jo-snd';
const MODES = ['all', 'se', 'off'], ICON = { all: '🔊', se: '🔔', off: '🔇' }, NAME = { all: 'BGM＋効果音', se: '効果音だけ', off: '消音' };
let mode = 'all';
try { mode = localStorage.getItem(KEY) || (isGuest ? 'se' : 'all'); } catch (e) { mode = isGuest ? 'se' : 'all'; }
if (!MODES.includes(mode)) mode = 'all';
let unlocked = false, cur = null, want = '';
const VOL = { dice: .7, click: .35, decide: .55, spin: .45, good: .7, bad: .7, big: .8, turn: .5, coin: .6, reveal: .7, score: .6, vote: .75 };
const pool = {};
function se(n) {
  if (mode === 'off' || !unlocked || !VOL[n]) return;
  try {
    const a = (pool[n] = pool[n] || new Audio('snd/' + n + '.mp3')).cloneNode();
    a.volume = VOL[n]; a.play().catch(() => {});
  } catch (e) { }
}
function fadeOut(a) {
  if (!a) return; const t = setInterval(() => { try { a.volume = Math.max(0, a.volume - .04); if (a.volume <= 0.01) { clearInterval(t); a.pause(); } } catch (e) { clearInterval(t); } }, 60);
}
function bgm(n) {
  want = n || '';
  if (mode !== 'all' || !unlocked || !want) { if (cur) { fadeOut(cur); cur = null; } return; }
  if (cur && cur.dataset.n === want) return;
  fadeOut(cur);
  try {
    const a = new Audio('snd/' + want + '.mp3'); a.dataset.n = want; a.loop = want !== 'bgm_result'; a.volume = .32;
    a.play().catch(() => {}); cur = a;
  } catch (e) { cur = null; }
}
function setMode(m) { mode = m; try { localStorage.setItem(KEY, m); } catch (e) { } btn && (btn.textContent = ICON[m], btn.title = '音：' + NAME[m]); bgm(want); }
// 最初のタップで音を解禁
function unlock() { if (unlocked) return; unlocked = true; bgm(want); }
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, unlock, { once: true, capture: true }));
// 押せるもの（選択・つぎへ・サイコロなど）を押したときの音
document.addEventListener('click', e => {
  const b = e.target.closest('button, [data-a]'); if (!b || b.disabled || b.id === 'sndBtn') return;
  const a = b.dataset && b.dataset.a;
  se(a === 'choose' || a === 'pred' || a === 'roll' || a === 'go' ? 'decide' : 'click');
}, true);
// 音の切りかえボタン（左下）
let btn = null;
function addBtn() {
  btn = document.createElement('button'); btn.id = 'sndBtn'; btn.type = 'button';
  btn.textContent = ICON[mode]; btn.title = '音：' + NAME[mode]; btn.setAttribute('aria-label', '音の切りかえ');
  btn.onclick = () => { setMode(MODES[(MODES.indexOf(mode) + 1) % MODES.length]); if (window.FX && FX.toastSnd) FX.toastSnd(NAME[mode]); };
  document.body.appendChild(btn);
}
if (document.body) addBtn(); else document.addEventListener('DOMContentLoaded', addBtn);
// ホスト：画面に合わせて BGM（タイトル・部屋 → title／ゲーム中 → game／結果 → result）
if (!isGuest) setInterval(() => {
  const vis = id => { const e = document.getElementById(id); return e && !e.hidden; };
  bgm(vis('over') ? 'bgm_result' : vis('game') ? 'bgm_game' : 'bgm_title');
}, 600);
else setInterval(() => {   // スマホ：BGM を選んだときだけ
  const vis = id => { const e = document.getElementById(id); return e && !e.hidden; };
  bgm(vis('vOver') ? 'bgm_result' : vis('vGame') ? 'bgm_game' : '');
}, 800);
window.SND = { se, bgm, setMode, get mode() { return mode; } };
})();
