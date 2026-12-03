/* 大逆転人生 — テスト用パネル（index.html?test=1 のときだけ出る）
   ChatGPT などに画面を見ながら試してもらうための道具。ふだんの遊び方には何も影響しない。
   ・準備：パーティーモードの部屋を自動で作る（ホスト＋CPU2人）。スマホ役の画面も同じブラウザで開ける
   ・速さ：待ち時間を1倍・3倍・10倍
   ・場面へジャンプ：秘密の目標／一日カフェ／10年のまとめ／結果画面
   ・状態の表示：いまの場面・イベント番号・エラーを画面に出す（スクリーンショットで読める） */
(function () {
'use strict';
const q = new URLSearchParams(location.search);
if (!q.has('test')) return;
const JC = window.JC, JD = window.JD, $ = s => document.querySelector(s);
const errs = [];
window.addEventListener('error', e => errs.push(String(e.message || e)));
window.addEventListener('unhandledrejection', e => errs.push('promise: ' + String(e.reason)));
const W = ms => new Promise(r => setTimeout(r, ms));

// 速さ（ゲームの待ち時間を短くする）
const rawST = window.setTimeout.bind(window);
let speed = +(q.get('speed') || 1) || 1;
window.setTimeout = (f, ms, ...a) => rawST(f, (ms || 0) / speed, ...a);

const box = document.createElement('div');
box.id = 'testPanel';
box.innerHTML = `<style>
#testPanel{position:fixed;right:6px;top:6px;z-index:9999;width:210px;max-height:92vh;overflow:auto;background:rgba(255,255,255,.96);border:3px solid #111;box-shadow:4px 4px 0 #ff2d7a;font:12px/1.35 sans-serif;color:#111;padding:6px}
#testPanel.left{right:auto;left:6px}
#testPanel.min>*:not(h4){display:none}
#testPanel h4{margin:0 0 4px;font-size:13px;cursor:pointer}
#testPanel .g2{display:grid;grid-template-columns:1fr 1fr;gap:3px}#testPanel .g2 button{margin:0}
#testPanel button{display:block;width:100%;margin:2px 0;padding:3px 5px;border:2px solid #111;background:#fff6a0;font:inherit;cursor:pointer;text-align:left}
#testPanel button.on{background:#ff2d7a;color:#fff}
#testPanel .row{display:flex;gap:4px}#testPanel .row button{text-align:center}
#testPanel pre{white-space:pre-wrap;background:#f3f4f6;border:1px solid #999;padding:4px;margin:4px 0;font-size:12px;max-height:200px;overflow:auto}
#testPanel b.t{display:block;margin-top:6px}
</style>
<h4 id="tpHead">🧪 テスト用パネル（ここを押すと小さくなる）</h4>
<button id="tpSide">パネルを左／右へ動かす</button>
<b class="t">1. 準備</b>
<button id="tpRoom">① パーティーモードの部屋を作る（CPU2人）</button>
<button id="tpGuest">② スマホ役の画面を別タブで開く（任意）</button>
<button id="tpStart">③ ゲーム開始</button>
<button id="tpAuto">ホストも自動で進める：オフ</button>
<b class="t">2. 速さ</b>
<div class="row"><button data-sp="1">1倍</button><button data-sp="3">3倍</button><button data-sp="10">10倍</button></div>
<b class="t">3. 場面へジャンプ（ゲーム中）</b>
<div class="g2"><button data-jump="goal">秘密の目標</button>
<button data-jump="coop">一日カフェ</button>
<button data-jump="decade">10年のまとめ</button>
<button data-jump="over">結果画面</button></div>
<b class="t">4. いまの状態</b>
<pre id="tpState"></pre>
<button id="tpCopy">状態をくわしく表示（報告用）</button>
<pre id="tpDump" hidden></pre>`;
document.body.appendChild(box);
$('#tpHead').onclick = () => box.classList.toggle('min');
$('#tpSide').onclick = () => box.classList.toggle('left');

const hostP = () => JC.G && JC.G.players.find(p => p.host);
const click = el => { if (el) el.click(); return !!el; };

$('#tpRoom').onclick = async () => {
  if (!$('#setup') || $('#setup').hidden) click($('#bParty'));
  await W(300);
  click(document.querySelector('.seg[data-k=len] button[data-v=party]'));
  const add = [...document.querySelectorAll('#setup button')].find(b => b.textContent.trim() === '＋ CPU');
  const cpus = () => (window.__JO.setupPlayers() || []).filter(p => p.cpu).length;
  while (add && cpus() < 2) { add.click(); await W(100); }
};
$('#tpGuest').onclick = () => { const u = window.__JO.PT.qrUrl; if (u) window.open(u, '_blank'); else alert('先に①で部屋を作ってください'); };
$('#tpStart').onclick = () => click($('#bStart'));
let auto = false;
$('#tpAuto').onclick = () => {
  auto = !auto; $('#tpAuto').textContent = 'ホストも自動で進める：' + (auto ? 'オン' : 'オフ'); $('#tpAuto').classList.toggle('on', auto);
  const h = hostP(); if (h) { h.cpu = auto; if (auto) kick(); }
};
// 自動にしたとき、いま止まっている操作を1回だけ動かす
function kick() {
  const g = JC.G; if (!g) return; const h = hostP();
  if (g.phase === 'roll' && JC.curP() === h) JC.doRoll(h.id, 'd6');
  const n = g.node; if (!n || JC.actorOf(n) !== h) return;
  if (n.np === 'choose') JC.choose(g.seq, JC.cpuChoice(n, h));
  else if (n.np === 'info' || n.np === 'result') JC.nodeNext(g.seq);
}
// 自動のとき：「全員」向けの説明カード（ホストが「つぎへ」を押すもの）も少し待って進める
let infoSeen = '';
setInterval(() => {
  const g = JC.G; if (!auto || !g || !g.node) return;
  const n = g.node, key = g.seq + ':' + n.np;
  if (!JC.actorOf(n) && (n.np === 'info' || n.np === 'result')) { if (infoSeen === key) JC.nodeNext(g.seq); else infoSeen = key; }
}, 2500);
document.querySelectorAll('#testPanel [data-sp]').forEach(b => b.onclick = () => { speed = +b.dataset.sp; mark(); });
function mark() { document.querySelectorAll('#testPanel [data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === speed)); }
mark();

// 場面へジャンプ：いまのできごとを片づけて、その場面のカードを出す
function jumpTo(n) {
  const g = JC.G; clearTimeout(g.predT);
  g.phase = 'ev'; g.queue = [JC.tagN(n, n.pid ? null : hostP())]; g.node = null; g.preds = {};
  JC.nextNode();
}
document.querySelectorAll('#testPanel [data-jump]').forEach(b => b.onclick = () => {
  const g = JC.G; if (!g || g.phase === 'over') return alert('ゲーム中に使ってください（③で開始）');
  const h = hostP(), k = b.dataset.jump;
  if (k === 'over') { g.players.forEach(p => { if (!p.finished) JC.H.finish(p, Math.max(80, JC.ageInt(p))); }); return JC.gameOver(); }
  if (g.cfg.len !== 'party' && k !== 'over') return alert('この場面はパーティーモード用です');
  if (k === 'goal') jumpTo(JD.party.goalNode(h, JC.H));
  if (k === 'coop') jumpTo(JD.party.evCoop(h, JC.H));
  if (k === 'decade') {
    const sq = JD.BOARD.find(s => s.k === 'D' && s.age > JC.ageOf(h)) || JD.BOARD.find(s => s.k === 'D');
    h.pos = sq.i; JC.UI.renderBoard(); jumpTo(JD.eventFor(h, sq, JC.H));
  }
});

// いまの状態（画面に出しておく）
function state() {
  const g = JC.G;
  if (!g) return `画面：${[...document.querySelectorAll('.screen')].find(s => !s.hidden)?.id || '?'}\nゲーム：まだ始まっていない\n速さ：${speed}倍${errs.length ? `\n⚠ エラー ${errs.length}件：${errs.slice(-2).join(' / ')}` : '\nエラー：なし'}`;
  const n = g.node, a = n && JC.actorOf(n);
  return [`モード：${g.cfg.len}　${g.round}周目　速さ：${speed}倍`, `段階：${g.phase}${n ? `　できごと#${n.eid}（${n.np}）` : ''}`,
    n ? `「${n.title}」${a ? a.name + 'の運命' : '全員'}` : '',
    ...g.players.map(p => `${p.name}${p.cpu ? '(CPU)' : p.remote ? '(スマホ)' : ''} ${JC.ageInt(p)}歳 🏆${Math.round(JC.quickScore(p))}${p.finished ? ' 済' : ''}`),
    errs.length ? `⚠ エラー ${errs.length}件：${errs.slice(-2).join(' / ')}` : 'エラー：なし'].filter(Boolean).join('\n');
}
setInterval(() => { $('#tpState').textContent = state(); }, 500);
$('#tpCopy').onclick = () => {
  const g = JC.G, d = $('#tpDump');
  const o = g ? { url: location.href, len: g.cfg.len, phase: g.phase, round: g.round, turns: g.turns,
    node: g.node && { eid: g.node.eid, title: g.node.title, np: g.node.np, actor: (JC.actorOf(g.node) || {}).name },
    players: g.players.map(p => ({ name: p.name, age: JC.ageInt(p), nw: Math.round(JC.netWorth(p)), happy: p.happy, pred: p.predPts, goal: p.goal, alive: p.alive, fin: p.finished })),
    log: g.log.slice(0, 10).map(x => `${x.n}: ${x.t}`), errors: errs } : { url: location.href, errors: errs };
  d.textContent = JSON.stringify(o, null, 1); d.hidden = false;
  try { navigator.clipboard.writeText(d.textContent); } catch (e) {}
};
})();
