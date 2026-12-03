/* 大逆転人生 — 絵のマップ（ホストと友達の画面で共通）
   ・8枚の背景（img/map_1〜8.jpg、下から上へ：赤ちゃん→老後）を縦につなげる
   ・マスは曲がりくねった道の上に等間隔に並べる。18歳で「進学ルート」「就職ルート」に分かれる
   ・JMap.render(箱, {board, kind, tokens, focus}) で描く。箱はスクロールできる要素 */
(function () {
'use strict';
const SW = 720, SH = 1080, NS = 8;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function stageOf(b) {
  const a = b.age;
  if (b.k === 'E') return 0; if (b.k === 'M') return 1; if (b.k === 'Y') return 2; if (b.k === 'J') return 3;
  return a < 6 ? 0 : a < 12 ? 1 : a < 18 ? 2 : a < 22 ? 3 : a < 35 ? 4 : a < 50 ? 5 : a < 65 ? 6 : 7;
}
// 曲線にそって等間隔に置く
function along(n, y0, y1, fx) {
  const S = 200, pts = [];
  for (let i = 0; i <= S; i++) { const t = i / S; pts.push([fx(t), y0 + (y1 - y0) * t]); }
  const L = [0]; for (let i = 1; i <= S; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const out = [];
  for (let k = 0; k < n; k++) {
    const want = n === 1 ? L[S] / 2 : L[S] * k / (n - 1);
    let j = 1; while (j < S && L[j] < want) j++;
    const f = (want - L[j - 1]) / ((L[j] - L[j - 1]) || 1);
    out.push([pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * f, pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * f]);
  }
  return out;
}
// 背景の絵に描かれた道の中心（絵の上から下へ、幅に対する割合）。8枚とも同じ形の道（絵から測った値）
const ROAD = [0.561, 0.55, 0.54, 0.531, 0.514, 0.501, 0.492, 0.488, 0.491, 0.498, 0.508, 0.521, 0.535, 0.548, 0.56, 0.568, 0.572, 0.572, 0.566, 0.556, 0.542, 0.524, 0.504, 0.483, 0.462, 0.442, 0.424, 0.41, 0.4, 0.393, 0.39, 0.391, 0.397, 0.406, 0.419, 0.435, 0.452, 0.472, 0.491, 0.51, 0.527, 0.542, 0.555, 0.566, 0.574, 0.579, 0.583, 0.584, 0.583, 0.58, 0.573, 0.565, 0.554, 0.542, 0.528, 0.512, 0.494, 0.477, 0.459, 0.442, 0.426, 0.411, 0.398, 0.388, 0.38, 0.374, 0.37, 0.368, 0.369, 0.373, 0.379, 0.387, 0.397, 0.409, 0.422, 0.436, 0.45, 0.464, 0.478, 0.49, 0.501, 0.512, 0.52, 0.528, 0.533, 0.537, 0.539, 0.54, 0.541, 0.541];
const roadX = f => { f = Math.max(0, Math.min(1, f)) * (ROAD.length - 1); const i = Math.floor(f), t = f - i; return ROAD[i] + ((ROAD[i + 1] ?? ROAD[i]) - ROAD[i]) * t; };
let LAYOUT = null;
// マスの絵（img/tile_*.png）。Windows で大文字小文字がぶつからないよう、大文字の種類は u を付ける
const tileOf = (k, s0) => k === 'S' ? (s0 ? 'start' : 'uS') : (/[A-Z]/.test(k) ? 'u' + k : k);
function layout(board) {
  if (LAYOUT && LAYOUT.n === board.length && LAYOUT.ver === board.ver) return LAYOUT;
  const pos = new Array(board.length);
  const s0 = board.some(b => b.k === 'J') ? 0 : 4;   // パーティーモード（22歳から）は大人の4枚だけ使う
  const bot = s => (NS - s) * SH - SH * .04, top = s => (NS - 1 - s) * SH + SH * .04;
  for (let s = s0; s < NS; s++) {
    const A = SW * .25, ph = s * Math.PI;
    if (s === 3) {   // 分かれ道
      [1, 2].forEach(lane => {
        const ids = board.filter(b => b.lane === lane).map(b => b.i);
        const cx = lane === 1 ? .3 : .7;
        const p = along(ids.length, bot(s) - SH * .06, top(s) + SH * .2, t => SW * (cx + .06 * Math.sin(t * Math.PI * 2 * (lane === 1 ? 1 : -1))));
        ids.forEach((id, k) => pos[id] = p[k]);
      });
      const j = board.find(b => b.k === 'J'); pos[j.i] = [SW * .5, top(s) + SH * .02];
      continue;
    }
    const ids = board.filter(b => b.lane === 0 && b.k !== 'J' && stageOf(b) === s).map(b => b.i);
    if (!ids.length) continue;
    const y0 = s === 4 ? bot(s) - SH * .02 : s === 0 ? bot(s) - SH * .06 : bot(s), y1 = s === 7 ? top(s) + SH * .06 : top(s);
    const p = along(ids.length, y0, y1, t => SW * roadX((y0 + (y1 - y0) * t - (NS - 1 - s) * SH) / SH));   // 絵の道の上にマスを置く
    ids.forEach((id, k) => pos[id] = p[k]);
  }
  LAYOUT = { n: board.length, ver: board.ver, pos, H: (NS - s0) * SH, s0 };
  return LAYOUT;
}
function build(el, o) {
  const { board, kind } = o, L = layout(board);
  const W = el.clientWidth || 360, sc = W / SW;
  el._jm = { W, sc, ver: board.ver, n: board.length };
  const seg = [];
  board.forEach(b => b.next.forEach(n => { const a = L.pos[b.i], c = L.pos[n]; seg.push(`M${(a[0] * sc).toFixed(1)} ${(a[1] * sc).toFixed(1)}L${(c[0] * sc).toFixed(1)} ${(c[1] * sc).toFixed(1)}`); }));
  const sz = Math.max(34, Math.min(62, W * .11));
  const nodes = board.map(b => {
    const K = kind[b.k] || {}, [x, y] = L.pos[b.i];
    const big = K.stop || b.k === 'S';
    const lab = big ? `<b class="ml">${esc(b.k === 'S' ? (L.s0 ? 'スタート' : '誕生') : K.n)}</b>` : '';
    const lane = board[b.i - 1] && board[b.i - 1].lane !== b.lane && b.lane ? `<b class="ml lane">${b.lane === 1 ? '🎓 進学ルート' : '💼 就職ルート'}</b>` : '';
    return `<div class="mn${big ? ' big' : ''} k-${b.k}" data-i="${b.i}" style="left:${(x * sc).toFixed(1)}px;top:${(y * sc).toFixed(1)}px;--kc:${K.col || '#888'};--sz:${big ? sz * 1.35 : sz}px"><img class="mt" src="img/tile_${tileOf(b.k, L.s0)}.png" alt="" draggable="false" onerror="this.remove()"><span class="mi">${K.icon || ''}</span><i class="ma">${Math.floor(b.age)}</i>${lab}${lane}</div>`;
  }).join('');
  const bgs = Array.from({ length: NS }, (_, s) => s < L.s0 ? '' : `<img class="mbg" src="img/map_${s + 1}.jpg" alt="" style="top:${((NS - 1 - s) * SH * sc).toFixed(1)}px;height:${(SH * sc).toFixed(1)}px" draggable="false">`).join('');
  el.innerHTML = `<div class="mapc" style="height:${(L.H * sc).toFixed(0)}px">${bgs}
    <svg class="mpath" width="${W}" height="${(L.H * sc).toFixed(0)}" ><path d="${seg.join('')}" class="p0" stroke-width="${(sz * .3 + 6).toFixed(1)}"/><path d="${seg.join('')}" class="p1" stroke-width="${(sz * .3).toFixed(1)}"/><path d="${seg.join('')}" class="p2"/></svg>
    ${nodes}<div class="mtk"></div><div class="mgoal" style="top:${(L.pos[board.length - 1][1] * sc - sz * 1.9).toFixed(0)}px">🏁 ゴール</div></div>`;
}
function render(el, o) {
  if (!el) return;
  const W = el.clientWidth || 360;
  if (!el._jm || el._jm.W !== W || el._jm.ver !== o.board.ver || el._jm.n !== o.board.length || !el.querySelector('.mapc')) build(el, o);
  const L = layout(o.board), sc = el._jm.sc;
  // コマ（同じマスに複数いるときは少しずらす）
  const at = {};
  const tk = el.querySelector('.mtk');
  const have = new Map([...tk.children].map(c => [c.dataset.id, c]));
  (o.tokens || []).forEach((t, k) => {
    const n = (at[t.pos] = (at[t.pos] || 0) + 1) - 1;
    const [x, y] = L.pos[Math.max(0, Math.min(o.board.length - 1, t.pos))];
    const ang = n * 2.1, r = n ? 16 : 0;
    let e = have.get(String(t.id));
    if (!e) { e = document.createElement('div'); e.className = 'mtok'; e.dataset.id = t.id; tk.appendChild(e); }
    have.delete(String(t.id));
    const key = t.img + '|' + t.col + '|' + (t.fin ? 1 : 0);
    if (e.dataset.key !== key) { e.dataset.key = key; e.innerHTML = t.img ? `<img src="${esc(t.img)}" alt="">` : `<span>${t.emo || '👶'}</span>`; e.style.setProperty('--pc', t.col); }
    e.classList.toggle('now', !!t.now); e.classList.toggle('fin', !!t.fin); e.classList.toggle('me', !!t.me);
    e.style.left = (x * sc + Math.cos(ang) * r).toFixed(1) + 'px';
    e.style.top = (y * sc + Math.sin(ang) * r - 6).toFixed(1) + 'px';
    e.style.zIndex = t.now ? 30 : 20 + k;
  });
  have.forEach(e => e.remove());
  el.querySelectorAll('.mn.hl').forEach(e => e.classList.remove('hl'));
  if (o.focus != null) {
    const f = el.querySelector(`.mn[data-i="${o.focus}"]`); if (f) f.classList.add('hl');
    const y = L.pos[o.focus][1] * sc, want = Math.max(0, y - el.clientHeight * .55);
    const far = Math.abs(el.scrollTop - want) > el.clientHeight * 1.5;   // 遠いときは一瞬で、近いときはなめらかに
    if (o.follow !== false && Math.abs(el.scrollTop - want) > 4) { if (o.instant || far) el.scrollTop = want; else el.scrollTo({ top: want, behavior: 'smooth' }); }
  }
}
window.JMap = { tileOf, render, layout, stageOf };
})();
