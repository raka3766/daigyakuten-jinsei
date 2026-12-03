/* 大逆転人生 — 派手な演出（ホストと友達の画面で共通）
   カットイン・フラッシュ・画面ゆれ・紙ふぶき・浮かぶ数字・大逆転バナー */
(function () {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
let layer = null;
function L() {
  if (layer && layer.isConnected) return layer;
  layer = document.createElement('div'); layer.className = 'fxl'; document.body.appendChild(layer); return layer;
}
function add(cls, html, ms) {
  const e = document.createElement('div'); e.className = cls; e.innerHTML = html || '';
  L().appendChild(e); setTimeout(() => e.remove(), ms); return e;
}
// 斜めの帯が飛びこんでくるカットイン
let busyUntil = 0;
function cutin(o) {
  const now = Date.now(), wait = Math.max(0, busyUntil - now), ms = o.ms || 1300;
  if (wait > 2600) return;                       // 詰まりすぎたら省く
  busyUntil = now + wait + ms * .8;
  if (wait) return setTimeout(() => cutin1(o, ms), wait);
  cutin1(o, ms);
}
function cutin1(o, ms) {
  const col = o.col || '#ff2d7a';
  add('fx-cut' + (o.big ? ' big' : ''), `<div class="fx-band" style="--c:${col}"><div class="fx-stripes"></div>${o.img ? `<img class="fx-face" src="${esc(o.img)}" alt="" onerror="this.remove()">` : ''}<div class="fx-txt"><b>${esc(o.title)}</b>${o.sub ? `<i>${esc(o.sub)}</i>` : ''}</div></div>`, ms);
}
function flash(col) { if (!calm()) add('fx-flash', '', 450).style.background = col || '#fff'; }
function shake(el) {
  if (calm()) return;
  const t = el || document.getElementById('app') || document.body;
  t.classList.remove('fx-shake'); void t.offsetWidth; t.classList.add('fx-shake');
  setTimeout(() => t.classList.remove('fx-shake'), 520);
}
function confetti(n) {
  if (calm()) return;
  const cols = ['#ff2d7a', '#ffe14d', '#2de2ff', '#ffffff', '#9b5cff', '#3dff8a'];
  let h = '';
  for (let i = 0; i < (n || 70); i++) {
    const x = Math.random() * 100, d = 1.6 + Math.random() * 1.6, dl = Math.random() * .5, r = Math.random() * 720 - 360, w = 6 + Math.random() * 8;
    h += `<i style="left:${x}%;width:${w}px;height:${w * .45}px;background:${cols[i % cols.length]};animation-duration:${d}s;animation-delay:${dl}s;--r:${r}deg;--dx:${(Math.random() * 30 - 15).toFixed(1)}vw"></i>`;
  }
  add('fx-conf', h, 3800);
}
// 真ん中にドーンと出る大きな文字
function banner(text, sub, col) {
  add('fx-ban', `<div class="fx-rays" style="--c:${col || '#ff2d7a'}"></div><b>${esc(text)}</b>${sub ? `<i>${esc(sub)}</i>` : ''}`, 1900);
}
// 要素の上にふわっと浮かぶ数字
function float(el, text, good) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const e = add('fx-num ' + (good ? 'up' : 'down'), esc(text), 1600);
  e.style.left = (r.left + r.width / 2) + 'px'; e.style.top = (r.top + r.height * .3) + 'px';
}
function fmDiff(d) {
  const a = Math.abs(Math.round(d));
  return (d < 0 ? '−' : '+') + (a >= 10000 ? (a / 10000).toFixed(1).replace(/\.0$/, '') + '億' : a.toLocaleString()) + '万';
}

/* ─── 場面ごとの演出（renderNodeCard に渡す v を見る） ─── */
let lastNode = '', lastNp = '';
const S = n => { if (window.SND) window.SND.se(n); };   // 効果音（sound.js）
function onEvent(v, mine) {
  if (!v) { lastNode = ''; lastNp = ''; return; }
  const sig = (v.actor ? v.actor.id : 'all') + '|' + v.title;
  const first = sig !== lastNode;
  if (!first && v.np === lastNp) return;
  lastNode = sig; lastNp = v.np;
  const who = v.actor ? v.actor.name : 'みんな';
  const col = v.actor ? v.actor.col : '#ff2d7a';
  if (first) {
    if (v.cat === 'comeback') { cutin({ title: '大逆転チャンス!!', sub: who + 'に 運命の風が吹く', col: '#ffe14d', big: true }); flash('#fff6a0'); }
    else if (v.cat === 'disaster') { cutin({ title: '緊急事態!!', sub: v.title, col: '#ff3b3b' }); shake(); }
    else if (v.cat === 'decade') { cutin({ title: '時は流れる──', sub: v.title, col: '#9b5cff' }); S('turn'); }
    if (/^一斉公開/.test(v.title)) { cutin({ title: '一斉公開!!', sub: v.title.replace(/^一斉公開！?\s*/, ''), col: '#ff2d7a', big: true }); S('vote'); }
    else if (v.vote) S('reveal');
    // ふつうの選択・ルーレットの前には帯を出さない（読む文章を隠さない）。大きな演出は結果の見せ場に集める
  }
  if (v.np === 'spinning') { S('spin'); if (v.big !== false) { add('fx-vig', '', 3000); bigWheel(v, col); } else flash('#bfefff'); }
  if (v.np === 'result' && v.out && v.result != null) {
    const o = v.out[v.result] || {};
    const rare = o.p < 10;
    if (o.tone === 'good') { flash('#fff3a8'); confetti(rare ? 110 : 50); S(rare ? 'big' : 'good'); if (rare) banner('奇跡!!', o.label, '#ffe14d'); }
    else if (o.tone === 'bad') { flash('#ff3355'); shake(); S('bad'); if (rare) banner('絶望…!!', o.label, '#ff3355'); }
    else { flash('#bfefff'); if (/\+\d/.test(o.desc || '')) S('coin'); }
    if (v.hits && v.hits.length) setTimeout(() => { S('score'); cutin({ title: '予想的中!!', sub: v.hits.map(x => x.name).join('・'), col: '#9b5cff', ms: 1100 }); }, 700);
  }
  if (v.np === 'choose' && mine) flash('#bfefff');
}

// 全画面の大ルーレット：回って止まり、結果をドンと出す（確率で決まるときは必ずこれ）
function bigWheel(v, col) {
  if (!window.wheelHtml || !v.out || v.result == null) return;
  document.querySelectorAll('.bigwheel').forEach(e => e.remove());
  const o = v.out[v.result] || {}, el = document.createElement('div');
  el.className = 'bigwheel';
  el.innerHTML = `<div class="bw"><div class="ttl" style="background:${col || '#ff2d7a'}">${esc(v.title)}</div>${window.wheelHtml(v.out, v.result, v.spinPos, { labels: true, bulbs: true, go: true, cls: 'spin' })}<div class="res">${esc(o.label)}${o.desc ? `<em>${esc(o.desc)}</em>` : ''}${o.p != null ? `<small>確率 ${o.p >= 10 ? Math.round(o.p) : o.p >= 1 ? o.p.toFixed(1) : o.p.toFixed(2)}%</small>` : ''}</div></div>`;
  document.body.appendChild(el);
  // E03：表示中は下のカードを押せない（見えている画面と操作をずらさない）。押すと結果を出してすぐ閉じる
  const T = [setTimeout(() => { el.classList.add('done', 't-' + (o.tone || 'neutral')); }, 3000),
    setTimeout(() => el.classList.add('out'), 4300), setTimeout(() => el.remove(), 4700)];
  el.addEventListener('click', e => { e.stopPropagation(); T.forEach(clearTimeout); el.classList.add('done', 't-' + (o.tone || 'neutral'), 'out'); setTimeout(() => el.remove(), 350); });
}

/* ─── 手番の始まり ─── */
let lastTurn = '';
function turn(key, name, col, img, mine) {
  if (key === lastTurn) return; lastTurn = key;
  S('turn');
  cutin({ title: mine ? 'あなたのターン!!' : name + 'のターン!', sub: mine ? 'サイコロを振れ！' : '', col, img, ms: 1000 });
}

/* ─── サイコロ ─── */
function dice(total, zoro) {
  flash('#ffffff'); shake(); S('dice');
  if (zoro) setTimeout(() => banner('ゾロ目!!', '', '#ffe14d'), 500);
}

/* ─── 順位とお金の変化 ─── */
let lastLead = null, lastVal = {};
let lastBan = 0;
function ranks(list, live) {
  // list: [{id, name, score, nw, el}]  live: 順位の入れかわりを発表してよいとき（2周目から）
  if (!list.length) return;
  const top = list.slice().sort((a, b) => b.score - a.score)[0];
  if (live && lastLead != null && top.id !== lastLead && list.length > 1 && Date.now() - lastBan > 20000) { lastBan = Date.now(); setTimeout(() => banner('大逆転!!', top.name + 'がトップに！', '#ff2d7a'), 300); }
  lastLead = top.id;
  list.forEach(p => {
    const prev = lastVal[p.id];
    if (prev != null && p.el) {
      const d = p.nw - prev;
      if (Math.abs(d) >= Math.max(30, Math.abs(prev) * .03)) float(p.el, fmDiff(d) + '円', d > 0);
    }
    lastVal[p.id] = p.nw;
  });
}
function reset() { revT.forEach(clearTimeout); revT = []; document.querySelectorAll('.bigwheel').forEach(e => e.remove()); lastBan = 0; lastLead = null; lastVal = {}; lastTurn = ''; lastNode = ''; lastNp = ''; revealed = false; }

/* ─── 結果発表：下の順位から1人ずつ ─── */
let revealed = false, revT = [];
function reveal(container) {
  const again = revealed; revealed = true;
  const rows = [...container.querySelectorAll('.orow')];
  const n = rows.length;
  if (again) return;
  // 下の順位から1人ずつ：ふつうの点 → 目標 → ボーナス → 合計と順位（B07）。スマホでは発表中の人を画面の真ん中に出す（E04）
  const GAP = 3, end = (n - 1) * GAP + 3.4;
  rows.forEach((r, i) => { const d = (n - 1 - i) * GAP + .4; r.classList.add('fx-rev'); r.style.animationDelay = d + 's'; r.style.setProperty('--rowd', d + 's');
    revT.push(setTimeout(() => { if (r.isConnected) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); S('reveal'); }, d * 1000));
    revT.push(setTimeout(() => S('score'), (d + 2.3) * 1000)); });
  // ボーナス賞の一覧は最後に（先に受賞者がわからないように）
  const aw = container.querySelector('.aw'); const awp = aw && aw.closest('.panel');
  if (awp) { awp.classList.add('fx-rev'); awp.style.animationDelay = end + 's'; }
  container.querySelectorAll('.decide').forEach(e => { e.classList.add('fx-rev'); e.style.animationDelay = (end + .6) + 's'; });
  revT.push(setTimeout(() => { confetti(140); S('big'); banner('優勝!!', (rows[0] && rows[0].querySelector('.orh b') || {}).textContent || '', '#ffe14d'); if (rows[0] && rows[0].isConnected) rows[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); }, end * 1000 - 500));
}

window.FX = { bigWheel, cutin, flash, shake, confetti, banner, float, onEvent, turn, dice, ranks, reset, reveal };
})();
