/* 大逆転人生 — イベントのカード（ホストと友達の画面で共通） */
(function () {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TONE = { good: ['#ffe14d', '#3dff8a', '#ffc400', '#a6ff4d', '#00d97e'], bad: ['#ff2d55', '#9b1b4b', '#ff6b3d', '#5b1a6e', '#ff4d9d'], neutral: ['#2de2ff', '#9b5cff', '#ff8fc7', '#5b8cff', '#c9a8ff'] };
function outColors(out) {
  const c = { good: 0, bad: 0, neutral: 0 };
  return out.map(o => { const t = o.tone || 'neutral'; return TONE[t][c[t]++ % 5]; });
}
// ルーレットの円盤（区画の色・文字・止まる角度）。カード・全画面の演出・10年のまとめで共通
function wheelHtml(out, result, spinPos, o = {}) {
  const cols = outColors(out);
  const vis = out.map(x => Math.max(x.p > 0 ? 3 : 0, x.p * 3.6));   // 小さすぎる区画も見えるよう最低3度
  const tot = vis.reduce((a, b) => a + b, 0) || 1;
  let acc = 0; const segs = vis.map((x, i) => { const a0 = acc / tot * 360; acc += x; return { a0, a1: acc / tot * 360, c: cols[i] }; });
  let rot = 0;
  if (result != null && segs[result]) { const sg = segs[result]; rot = 360 * (o.turns || 6) - (sg.a0 + (sg.a1 - sg.a0) * (.3 + .4 * (spinPos || .5))); }
  const labs = o.labels ? segs.map((sg, i) => sg.a1 - sg.a0 < 22 ? '' : `<b class="wl" style="--a:${((sg.a0 + sg.a1) / 2).toFixed(1)}deg">${esc(String(out[i].label).replace(/[（(].*$/, '').slice(0, 9))}</b>`).join('') : '';
  const bulbs = o.bulbs ? `<i class="wbulbs">${Array.from({ length: 16 }, (_, k) => `<i style="--a:${k * 22.5}deg"></i>`).join('')}</i>` : '';
  return `<div class="wheel-w${o.cls ? ' ' + o.cls : ''}" style="${o.delay ? `--dl:${o.delay}s;` : ''}"><div class="ptr">▼</div>${bulbs}<div class="wheel${o.go ? ' go' : ''}" style="background:conic-gradient(${segs.map(sg => `${sg.c} ${sg.a0.toFixed(2)}deg ${sg.a1.toFixed(2)}deg`).join(',')});--rot:${rot}deg;${o.stop ? `transform:rotate(${rot}deg)` : ''}">${labs}</div></div>`;
}
window.wheelHtml = wheelHtml;
function renderNodeCard(v, opt) {
  // opt: {canChoose, canPredict, myPred, canNext, me}
  const pctTxt = p => p >= 10 ? p.toFixed(0) + '%' : p >= 1 ? p.toFixed(1) + '%' : p >= .01 ? p.toFixed(2) + '%' : p.toPrecision(1) + '%';
  const CI = { comeback: 'chance', birth: 'family', edu: 'edu', work: 'work', love: 'love', family: 'family', health: 'health', money: 'money', disaster: 'disaster', decade: 'decade', chance: 'chance', card: 'card', society: 'society', life: 'life', goal: 'life' };
  const ci = CI[v.cat];
  let h = v.portrait ? `<div class="evban pt"><img src="${esc(v.portrait)}" alt=""></div>` : v.img ? `<div class="evban sq" style="--bg:url('img/${esc(v.img)}.jpg')"><img src="img/${esc(v.img)}.jpg" alt="" onerror="this.parentNode.remove()"></div>` : '';
  h += `<div class="evh"><span class="evi">${ci ? `<img src="img/ev_${ci}.jpg" alt="" onerror="this.replaceWith(document.createTextNode('${v.icon || '🎲'}'))">` : (v.icon || '🎲')}</span><div><b class="evt">${esc(v.title)}</b>${v.actor ? `<span class="eva" style="--pc:${v.actor.col}">${esc(v.actor.name)}の運命</span>` : '<span class="eva">全員の運命</span>'}</div></div>`;
  if (v.text) h += `<p class="evx">${esc(v.text)}</p>`;
  if (v.duo && v.duo.length > 1) h += `<div class="duo">${v.duo.map(d => `<div class="dp" style="--pc:${d.col}">${d.img ? `<img src="${esc(d.img)}" alt="">` : '🙂'}<b>${esc(d.name)}</b><span>${esc(d.role)}</span></div>`).join('<i>×</i>')}</div>`;
  if (v.wheels && v.wheels.length) {   // 10年のまとめ：裏で決まった結果も、小さなルーレットで順に見せる
    h += `<div class="mwheels">${v.wheels.map((w, k) => `<div class="mw t-${w.out[w.i] ? w.out[w.i].tone : 'neutral'}">${wheelHtml(w.out, w.i, .5, { go: true, turns: 4, delay: (k * .7).toFixed(1), cls: 'mini' })}<span style="--dl:${(k * .7 + 1.6).toFixed(1)}s"><small>${esc(w.icon || '')} ${esc(w.t)}</small>${esc((w.out[w.i] || {}).label || '')}${(w.out[w.i] || {}).p != null ? `<em>${Math.round(w.out[w.i].p) || '1未満'}%</em>` : ''}</span></div>`).join('')}</div>`;
  }
  if (v.mods.length) h += `<div class="mods">${v.mods.map(m => `<span>${esc(m)}</span>`).join('')}</div>`;
  if (v.choice) {
    if (v.wallet && v.choice.some(ch => /-\d|万円/.test(ch.sub || ''))) h += `<p class="wallet">👛 ${v.actor ? esc(v.actor.name) + 'の' : ''}手元の現金 ${fmW(v.wallet.cash)}・1年の余り ${v.wallet.spare >= 0 ? '+' : ''}${fmW(v.wallet.spare)}</p>`;   // D03：選ぶ前に残りのお金を見せる
    if (v.secret && v.choice.every(c => c.label === '？？？')) h += `<p class="secretnote">🤫 ${esc(v.actor ? v.actor.name : '')}さんが自分の画面でこっそり選んでいます</p>`;
    h += `<div class="chs">${v.choice.map((c, i) => `<button class="ch" data-a="choose" data-i="${i}" ${opt.canChoose && !c.off ? '' : 'disabled'}><b>${esc(c.label)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ''}</button>`).join('')}</div>`;
    if (!opt.canChoose && v.actor) h += `<p class="small ctr">${esc(v.actor.name)}が決断中…</p>`;
  }
  if (v.out && v.vote) {   // 全員が同時に選ぶ：だれが何を選んだかは、そろうまで見せない
    h += `<div class="chs vote">${v.out.map((o, i) => `<button class="ch${opt.myPred === i ? ' my' : ''}" ${opt.canPredict && v.np === 'predict' ? `data-a="pred" data-i="${i}"` : 'disabled'}><b>${esc(o.label)}${opt.myPred === i ? '　✔ 選択中' : ''}</b>${o.desc ? `<span>${esc(o.desc)}</span>` : ''}</button>`).join('')}</div>`;
    if (v.np === 'predict' && opt.who && opt.who.length > 1) h += `<div class="pwho">選ぶ人：${opt.who.map(w => `<button class="${w.on ? 'on' : ''}" data-a="predwho" data-id="${esc(w.id)}" style="--pc:${w.col}">${esc(w.name)}${w.k != null ? ' ✓' : ''}</button>`).join('')}</div>`;
    if (v.np === 'predict') h += `<p class="predbar">🗳️ ${opt.canPredict ? 'こっそり選んでください（全員そろったら公開）' : 'みんながこっそり選んでいます…'}　選んだ人：${(v.voted || []).map(esc).join('・') || 'まだ'} <b class="cd" data-dl="${v.deadline}">${Math.max(0, Math.ceil((v.deadline - Date.now()) / 1000))}</b></p>`;
    else h += `<p class="predbar">📣 そろった！ 一斉に公開…</p>`;
  } else if (v.out) {
    const cols = outColors(v.out);
    h += `<div class="rl">${wheelHtml(v.out, v.result, v.spinPos, { labels: true, bulbs: true, go: v.np === 'spinning', stop: v.np === 'result', cls: v.np === 'spinning' ? 'spin' : '' })}
      <div class="outs">${v.out.map((o, i) => {
        const res = v.np === 'result' && v.result === i, dim = v.np === 'result' && v.result !== i;
        const pr = v.preds.filter(x => x.k === i).map(x => `<i style="--pc:${x.col}" title="${esc(x.name)}">${esc(x.name.slice(0, 1))}</i>`).join('');
        const can = opt.canPredict;
        return `<${can ? 'button' : 'div'} class="out${res ? ' res' : ''}${dim ? ' dim' : ''}${opt.myPred === i ? ' my' : ''}" ${can ? `data-a="pred" data-i="${i}"` : ''}><span class="sw" style="background:${cols[i]}"></span><b>${esc(o.label)}</b><span class="pp">${pctTxt(o.p)}</span>${pr ? `<span class="prd">${pr}</span>` : ''}${res && o.desc ? `<span class="od">${esc(o.desc)}</span>` : ''}</${can ? 'button' : 'div'}>`;
      }).join('')}</div></div>`;
    if (v.np === 'predict' && opt.who && opt.who.length > 1) {   // 1台の画面で何人か予想するとき：だれの予想かを切りかえる
      h += `<div class="pwho">予想する人：${opt.who.map(w => `<button class="${w.on ? 'on' : ''}" data-a="predwho" data-id="${esc(w.id)}" style="--pc:${w.col}">${esc(w.name)}${w.k != null ? ' ✓' : ''}</button>`).join('')}</div>`;
    }
    if (v.np === 'predict') {
      const left = Math.max(0, Math.ceil((v.deadline - Date.now()) / 1000));
      const whoOn = opt.who && opt.who.length > 1 ? opt.who.find(w => w.on) : null;
      h += `<p class="predbar">${opt.canPredict ? `🔮 ${whoOn ? esc(whoOn.name) + 'の予想：' : ''}運命を予想せよ！（当たりにくいほど高得点）` : '🔮 みんなが運命を予想中…'} <b class="cd" data-dl="${v.deadline}">${left}</b></p>`;
    }
    if (v.np === 'result' && v.delta) h += `<p class="delta">📊 ${esc(v.actor ? v.actor.name : '')}：${esc(v.delta)}</p>`;
    if (v.np === 'result' && v.hits.length) h += `<p class="hits">🔮 予想的中!! ${v.hits.map(x => `${esc(x.name)} +${x.pts}点`).join('、')}</p>`;
  }
  if (v.stats) h += `<div class="stbars big">${v.stats.map(s => `<span>${s.icon}${esc(s.n)}<i style="--v:${s.v * 10}%"></i><b>${s.v}</b></span>`).join('')}</div>`;
  if (v.card) h += `<div class="drawn"><span>${v.card.icon}</span><b>${esc(v.card.n)}</b><p>${esc(v.card.d)}</p></div>`;
  if ((v.np === 'info' || v.np === 'result') && opt.canNext) h += `<button class="go nx" data-a="next">つぎへ ▶</button>`;
  if (v.src.length) h += `<details class="src"><summary>出典・根拠</summary>${v.src.map(s => `<div>${esc(s.t)}${s.u ? ` <a href="${esc(s.u)}" target="_blank" rel="noopener">リンク</a>` : /^ゲーム上/.test(s.t) ? '' : ' <i class="small">（URL確認中）</i>'}</div>`).join('')}<div class="small">※確率はこれらの統計をもとにしたゲーム上の目安（演出用の調整を含む）</div></details>`;
  return h;
}
// 秘密の目標：名前・進み具合のバー・次にできること（F3）。cover=true なら押すまで隠す（みんなで見る画面用）
// 結果画面の「勝敗を分けたもの」1行（E04）：1位と2位の点の内わけの差から、事実だけで作る
function decideLine(list) {
  if (!list || list.length < 2) return '';
  const a = list[0], b = list[1], d = a.s.total - b.s.total;
  if (d === 0) return `🤝 ${a.name}と${b.name}は${a.s.total}点で同点！`;
  const K = [['money', 'お金'], ['happy', '幸福'], ['life', '寿命'], ['goal', '秘密の目標'], ['pred', '予想'], ['bonus', 'ボーナス賞']];
  const df = K.map(([k, n]) => [n, (a.s[k] || 0) - (b.s[k] || 0)]);
  const plus = df.filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]), minus = df.filter(x => x[1] < 0).sort((x, y) => x[1] - y[1]);
  let t = `🏆 勝敗を分けたもの：${a.name}は${plus.slice(0, 2).map(x => `${x[0]}（+${x[1]}点）`).join('と') || '点の合計'}で${b.name}を上回った。`;
  t += minus.length ? `${b.name}も${minus[0][0]}で${-minus[0][1]}点追い上げたが、${d}点差で${a.name}の勝ち。` : `${d}点差で逃げ切り。`;
  return t;
}
window.decideLine = decideLine;
const fmW = v => (window.JD && JD.fm ? JD.fm(v) : v + '万円');
function goalHtml(g, cover) {
  if (!g || !g.n) return '<span class="small">まだ選んでいません（自分の番に3つから選びます）</span>';
  const body = `<b>${esc(g.n)}</b> — ${esc(g.d)}（達成で+${g.pts || 15}点）<div class="gprog"><i style="--v:${Math.round((g.r || 0) * 100)}%"></i><span>${g.ok && !g.keep ? '✅ 達成中' : esc(g.prog || '未達成')}</span></div>${g.hint ? `<div class="small">👉 次は：${esc(g.hint)}</div>` : ''}`;
  return cover ? `<button class="gcover" onclick="this.outerHTML=this.dataset.b" data-b="${esc(body)}">🙈 ほかの人は見ないで（押すと表示）</button>` : body;
}
window.goalHtml = goalHtml;
window.renderNodeCard = renderNodeCard;
})();
