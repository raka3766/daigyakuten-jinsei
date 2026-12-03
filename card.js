/* 大逆転人生 — イベントのカード（ホストと友達の画面で共通） */
(function () {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TONE = { good: ['#ffe14d', '#3dff8a', '#ffc400', '#a6ff4d', '#00d97e'], bad: ['#ff2d55', '#9b1b4b', '#ff6b3d', '#5b1a6e', '#ff4d9d'], neutral: ['#2de2ff', '#9b5cff', '#ff8fc7', '#5b8cff', '#c9a8ff'] };
function outColors(out) {
  const c = { good: 0, bad: 0, neutral: 0 };
  return out.map(o => { const t = o.tone || 'neutral'; return TONE[t][c[t]++ % 5]; });
}
function renderNodeCard(v, opt) {
  // opt: {canChoose, canPredict, myPred, canNext, me}
  const pctTxt = p => p >= 10 ? p.toFixed(0) + '%' : p >= 1 ? p.toFixed(1) + '%' : p >= .01 ? p.toFixed(2) + '%' : p.toPrecision(1) + '%';
  const CI = { comeback: 'chance', birth: 'family', edu: 'edu', work: 'work', love: 'love', family: 'family', health: 'health', money: 'money', disaster: 'disaster', decade: 'decade', chance: 'chance', card: 'card', society: 'society', life: 'life', goal: 'life' };
  const ci = CI[v.cat];
  let h = v.portrait ? `<div class="evban pt"><img src="${esc(v.portrait)}" alt=""></div>` : v.img ? `<div class="evban"><img src="img/${esc(v.img)}.jpg" alt="" onerror="this.parentNode.remove()"></div>` : '';
  h += `<div class="evh"><span class="evi">${ci ? `<img src="img/ev_${ci}.jpg" alt="" onerror="this.replaceWith(document.createTextNode('${v.icon || '🎲'}'))">` : (v.icon || '🎲')}</span><div><b class="evt">${esc(v.title)}</b>${v.actor ? `<span class="eva" style="--pc:${v.actor.col}">${esc(v.actor.name)}の運命</span>` : '<span class="eva">全員の運命</span>'}</div></div>`;
  if (v.text) h += `<p class="evx">${esc(v.text)}</p>`;
  if (v.mods.length) h += `<div class="mods">${v.mods.map(m => `<span>${esc(m)}</span>`).join('')}</div>`;
  if (v.choice) {
    if (v.secret && v.choice.every(c => c.label === '？？？')) h += `<p class="secretnote">🤫 ${esc(v.actor ? v.actor.name : '')}さんが自分の画面でこっそり選んでいます</p>`;
    h += `<div class="chs">${v.choice.map((c, i) => `<button class="ch" data-a="choose" data-i="${i}" ${opt.canChoose && !c.off ? '' : 'disabled'}><b>${esc(c.label)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ''}</button>`).join('')}</div>`;
    if (!opt.canChoose && v.actor) h += `<p class="small ctr">${esc(v.actor.name)}が決断中…</p>`;
  }
  if (v.out) {
    const cols = outColors(v.out);
    // ルーレット：小さすぎる区画も見えるよう、最低3度を確保
    const vis = v.out.map(o => Math.max(o.p > 0 ? 3 : 0, o.p * 3.6));
    const tot = vis.reduce((a, b) => a + b, 0);
    let acc = 0; const stops = vis.map((x, i) => { const a0 = acc / tot * 360; acc += x; return `${cols[i]} ${a0.toFixed(2)}deg ${(acc / tot * 360).toFixed(2)}deg`; });
    let rot = 0;
    if (v.result != null) {
      let a0 = 0; for (let i = 0; i < v.result; i++) a0 += vis[i] / tot * 360;
      const w = vis[v.result] / tot * 360;
      const target = a0 + w * (.3 + .4 * v.spinPos);
      rot = 360 * 6 - target;
    }
    const spinning = v.np === 'spinning';
    h += `<div class="rl"><div class="wheel-w"><div class="ptr">▼</div><div class="wheel${spinning ? ' go' : ''}" style="background:conic-gradient(${stops.join(',')});--rot:${rot}deg;${v.np === 'result' ? `transform:rotate(${rot}deg)` : ''}"></div></div>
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
    if (v.np === 'result' && v.hits.length) h += `<p class="hits">🔮 予想的中!! ${v.hits.map(x => `${esc(x.name)} +${x.pts}点`).join('、')}</p>`;
  }
  if (v.stats) h += `<div class="stbars big">${v.stats.map(s => `<span>${s.icon}${esc(s.n)}<i style="--v:${s.v * 10}%"></i><b>${s.v}</b></span>`).join('')}</div>`;
  if (v.card) h += `<div class="drawn"><span>${v.card.icon}</span><b>${esc(v.card.n)}</b><p>${esc(v.card.d)}</p></div>`;
  if ((v.np === 'info' || v.np === 'result') && opt.canNext) h += `<button class="go nx" data-a="next">つぎへ ▶</button>`;
  if (v.src.length) h += `<details class="src"><summary>出典・根拠</summary>${v.src.map(s => `<div>${esc(s.t)}${s.u ? ` <a href="${esc(s.u)}" target="_blank" rel="noopener">リンク</a>` : ''}</div>`).join('')}</details>`;
  return h;
}
window.renderNodeCard = renderNodeCard;
})();
