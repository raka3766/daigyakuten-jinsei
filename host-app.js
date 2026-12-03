/* 大逆転人生 — Unity 版ホスト用のつなぎ（画面なし）
   core.js のあとに Jint で読み込む。Unity（C#）とのやりとり：
   ・C# → JS：  HOST.act(json)  ホストの操作 / HOST.net(cid, raw) 友達からの通信 / HOST.close(cid) / HOST.tick()
   ・JS → C#：  Native.send(cid, text) / Native.dirty() 画面の更新 / Native.toast(text) / Native.save(key, text) / Native.load(key)
   ・C# は HOST.view() の JSON で画面を作る
   通信の形式は guest.html と同じ（index.html の「友達と遊ぶ」と同じ動き） */
(function () {
'use strict';
const root = typeof window !== 'undefined' ? window : globalThis;
const JD = root.JD, JC = root.JC, N = root.Native;
const { BOARD, KIND, CARDS, GOALS, fm } = JD;
const { H, cfg, COLORS, AVATARS, CPU_NAMES, MAX, curP, pById, actorOf, ageInt, pimg, sexEmo, netWorth, quickScore, salaryOf, flowOf, statusOf, nodeView, ptView, overMsg, diceOpts, pickTargets, rnd, goalView } = JC;
const G = () => JC.G;

let setup = [];        // 部屋の参加者
let screen = 'home';
const PT = { clients: {}, syncT: 0 };
let toastText = '', toastAt = 0;

// ── 画面フック（core.js から呼ばれる）
Object.assign(JC.UI, {
  toast(t) { toastText = t; toastAt = Date.now(); N.toast(t); },
  show(id) { screen = id; N.dirty(); },
  render() { N.dirty(); sync(); },
  renderBoard() { N.dirty(); },
  renderStrip() { N.dirty(); },
  renderOver() { N.dirty(); },
  sync: () => sync(),
  diceFx(faces) { N.dirty(); },
  ptEnsure() {},
  store: { get: k => N.load(k) || null, set: (k, v) => N.save(k, v), del: k => N.save(k, '') },
});

/* ───────── 通信 ───────── */
function sendRaw(cid, obj) { N.send(cid, JSON.stringify(obj)); }
function sendTo(token, obj) { const c = PT.clients[token]; if (c && c.cid && c.alive) sendRaw(c.cid, obj); }
function hello(c) {
  const g = G();
  if (g && g.phase === 'over' && g.players.some(p => p.remote === c.token)) return sendTo(c.token, overMsg());
  if (g && g.players.some(p => p.remote === c.token)) return sendTo(c.token, { t: 'state', v: ptView(c) });
  sendTo(c.token, { t: 'room', joined: c.joined, started: !!g, players: setup.map((p, i) => ({ name: p.name, img: '', sex: p.sex, col: COLORS[i], cpu: !!p.cpu })) });
}
function broadcastRoom() { const g = G(); Object.values(PT.clients).forEach(c => { if (!g || !g.players.some(p => p.remote === c.token)) hello(c); }); }
function refreshSetup() {
  // 参加した友達を部屋に反映
  Object.values(PT.clients).filter(c => c.joined).forEach(c => { if (!G() && !setup.some(p => p.remote === c.token)) setup.push({ remote: c.token, name: c.name, img: c.img, sex: c.sex, key: c.token }); });
  setup.forEach(p => { if (p.remote) { const c = PT.clients[p.remote]; if (c) Object.assign(p, { name: c.name, img: c.img, sex: c.sex }); } });
  setup = setup.filter(p => !p.remote || (PT.clients[p.remote] && PT.clients[p.remote].joined));
  if (setup.length > MAX) setup.length = MAX;
  broadcastRoom(); N.dirty();
}
function onNet(cid, raw) {
  let m; try { m = JSON.parse(raw); } catch (e) { return; }
  if (!m || typeof m.token !== 'string') return;
  let c = PT.clients[m.token];
  if (!c) {
    if (m.t !== 'hello' && m.t !== 'join') return;
    c = PT.clients[m.token] = { token: m.token, cid, name: '', img: 'av1', sex: 'm', joined: false, alive: true, seen: Date.now() };
  }
  const wasOff = !c.alive;
  c.cid = cid; c.alive = true; c.seen = Date.now();
  if (wasOff && c.joined) { hello(c); refreshSetup(); }
  if (m.t === 'hello') return hello(c);
  if (m.t === 'ping') return sendRaw(cid, { t: 'pong' });
  if (m.t === 'bye') return onClose(cid);
  const g = G();
  if (m.t === 'join') {
    const name = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10) || 'ゲスト';
    const playing = g && g.phase !== 'over';
    if (!c.joined) {
      if (playing && !g.players.some(p => p.remote === c.token)) { c.joined = true; Object.assign(c, { name, img: AVATARS.includes(m.img) ? m.img : 'av1', sex: m.sex === 'f' ? 'f' : 'm' }); sendTo(c.token, { t: 'room', joined: true, started: true, wait: true }); return; }
      if (setup.length >= MAX) return sendRaw(cid, { t: 'full' });
      c.joined = true; JC.UI.toast(`${name}さんが参加しました`);
    }
    Object.assign(c, { name, img: AVATARS.includes(m.img) ? m.img : 'av1', sex: m.sex === 'f' ? 'f' : 'm' });
    refreshSetup(); return hello(c);
  }
  if (!g) return;
  const p = g.players.find(x => x.remote === c.token);
  if (!p) return;
  // 予想は「どのイベントへの予想か（eid）」で受けつける。ほかの人の予想で画面番号（seq）が進んでも取りこぼさない
  if (m.t === 'pred') return sendTo(c.token, Object.assign({ t: 'ack', a: 'pred' }, predAck(g, p, m)));
  if (m.seq !== g.seq) return;   // それ以外の操作は、古い画面からなら無視
  doAct(p, m);
}
// 予想の受けつけ：同じイベント・予想の時間内なら受理。結果を本人に返す
function predAck(g, p, m) {
  const n = g.node;
  if (m.eid == null && n && m.seq === g.seq) m.eid = n.eid;   // 古い参加ページ（eid なし）にも対応
  if (!n || n.eid !== m.eid) return { ok: false, why: 'このできごとの予想は終わりました' };
  if (n.np !== 'predict') return { ok: false, why: '予想の時間は終わりました' };
  if (g.preds[p.id] === +m.i) return { ok: true, dup: true };
  return JC.predict(p.id, +m.i) ? { ok: true } : { ok: false, why: '予想できませんでした' };
}
function onClose(cid) { const c = Object.values(PT.clients).find(x => x.cid === cid); if (!c) return; c.alive = false; if (!c.joined) delete PT.clients[c.token]; refreshSetup(); }
function sync() {
  if (!G()) return;
  clearTimeout(PT.syncT);
  PT.syncT = setTimeout(() => {
    const g = G(); if (!g) return;
    Object.values(PT.clients).forEach(c => {
      if (!g.players.some(p => p.remote === c.token)) return;
      sendTo(c.token, g.phase === 'over' ? overMsg() : { t: 'state', v: ptView(c) });
    });
  }, 120);
}
function tick() {   // 2秒ごと：切れた友達を見つける
  const now = Date.now(); let ch = false;
  Object.values(PT.clients).forEach(c => { if (c.alive && now - c.seen > 14000) { c.alive = false; ch = true; } });
  if (ch) { refreshSetup(); N.dirty(); }
}

/* ───────── 操作（ホスト・友達共通） ───────── */
function doAct(p, m) {
  const g = G();
  if (m.t === 'roll' && curP() === p) JC.doRoll(p.id, typeof m.die === 'string' ? m.die : 'd6');
  if (m.t === 'pick' && curP() === p) JC.pickNum(p.id, +m.k);
  if (m.t === 'go' && curP() === p) JC.goMove(p.id);
  if (m.t === 'reroll' && curP() === p) JC.reroll(p.id);
  if (m.t === 'choose' && g.node && actorOf(g.node) === p) JC.choose(g.seq, +m.i);
  if (m.t === 'next' && g.node && actorOf(g.node) === p) JC.nodeNext(g.seq);
  if (m.t === 'card' && typeof m.c === 'string') JC.useCardNow(p.id, m.c);
}
const canHostAct = p => p && (p.host || p.local || (p.remote && !(PT.clients[p.remote] || {}).alive));
// ホスト（Unity の画面）からの操作
function act(json) {
  let m; try { m = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { return; }
  const g = G();
  switch (m.t) {
    case 'party': {   // 部屋を開く
      if (!setup.some(p => p.host)) setup.unshift({ host: true, name: N.load('jo-name') || 'ホスト', img: 'av1', sex: N.load('jo-sex') || 'm', key: 'host' });
      screen = 'setup'; refreshSetup(); return;
    }
    case 'home': screen = 'home'; JC.G = null; broadcastRoom(); N.dirty(); return;
    case 'addCpu': { if (setup.length >= MAX) return; const used = setup.map(p => p.name); setup.push({ cpu: true, name: CPU_NAMES.find(n => !used.includes(n)) || 'CPU', img: AVATARS[(setup.length * 3) % 8], sex: rnd() < .5 ? 'm' : 'f', key: 'c' + Math.random().toString(36).slice(2, 6) }); refreshSetup(); return; }
    case 'addLocal': { if (setup.length >= MAX) return; setup.push({ local: true, name: 'プレイヤー' + (setup.length + 1), img: AVATARS[setup.length % 8], sex: 'm', key: 'l' + Math.random().toString(36).slice(2, 6) }); refreshSetup(); return; }
    case 'sex': { const p = setup.find(x => x.key === m.key); if (!p) return; p.sex = p.sex === 'f' ? 'm' : 'f'; if (p.host) N.save('jo-sex', p.sex); if (p.remote && PT.clients[p.remote]) PT.clients[p.remote].sex = p.sex; refreshSetup(); return; }
    case 'name': { const p = setup.find(x => x.key === m.key); if (!p) return; p.name = String(m.v || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 10) || 'ホスト'; if (p.host) N.save('jo-name', p.name); refreshSetup(); return; }
    case 'del': { const p = setup.find(x => x.key === m.key); if (!p || p.host) return; setup = setup.filter(x => x !== p); if (p.remote && PT.clients[p.remote]) { sendTo(p.remote, { t: 'kicked' }); delete PT.clients[p.remote]; } refreshSetup(); return; }
    case 'cfg': cfg[m.k] = m.v; N.dirty(); return;
    case 'start': if (setup.length >= 2) JC.startGame(setup); return;
    case 'resume': JC.resume(); return;
  }
  if (!g) return;
  if (m.t === 'pred') {   // この端末の人（ホスト・同じ端末で遊ぶ人）の予想。pid がなければホスト
    const q = m.pid ? pById(m.pid) : g.players.find(x => x.host);
    if (q && (q.host || q.local) && (!m.eid || (g.node && g.node.eid === m.eid))) JC.predict(q.id, +m.i);
    return;
  }
  if (m.t === 'choose' || m.t === 'next') {   // ホストはいつでも代わりに選べる
    const sa = g.node && actorOf(g.node);
    if (m.t === 'choose' && g.node && g.node.secret && sa && !canHostAct(sa)) return;   // 秘密の目標は本人のスマホで選ぶ（つながっていないときだけ代わりに）
    if (m.t === 'choose') JC.choose(g.seq, +m.i); else JC.nodeNext(g.seq); return;
  }
  const p = g.phase !== 'over' ? curP() : null;
  if (p) doAct(p, m);
}

/* ───────── ホストの画面用データ ───────── */
// マスの位置は map.js と同じ計算（幅720・高さ1080×8枚の絵の上の座標）
let bvCache = null;
function boardView() {
  const key = BOARD.ver + ':' + BOARD.length;
  if (bvCache && bvCache.key === key) return bvCache.v;
  const L = root.JMap ? root.JMap.layout(BOARD) : null;
  const v = BOARD.map(b => ({ i: b.i, k: b.k, age: b.age, lane: b.lane, next: b.next, icon: KIND[b.k].icon, n: KIND[b.k].n, col: KIND[b.k].col, stop: !!KIND[b.k].stop,
    x: L ? Math.round(L.pos[b.i][0]) : 0, y: L ? Math.round(L.pos[b.i][1]) : 0 }));
  bvCache = { key, v };
  return v;
}
function view() {
  const g = G();
  const base = { screen, toast: Date.now() - toastAt < 2600 ? toastText : '', cfg: Object.assign({}, cfg), hasSave: !!N.load(JC.SAVE_KEY) };
  if (screen === 'setup' || !g) return Object.assign(base, {
    setup: setup.map((p, i) => ({ key: p.key, name: p.name, sex: p.sex, col: COLORS[i], host: !!p.host, cpu: !!p.cpu, local: !!p.local, remote: !!p.remote, online: !!(p.remote && PT.clients[p.remote] && PT.clients[p.remote].alive) })),
  });
  const cp = g.phase !== 'over' ? curP() : null;
  const n = g.node, a = n && actorOf(n);
  const hostPl = g.players.find(p => p.host);
  const canAct = cp && !cp.cpu && canHostAct(cp);
  const v = Object.assign(base, {
    seq: g.seq, phase: g.phase, round: g.round, cur: g.cur, dice: g.dice, faces: g.faces || [], die: g.die || 'd6', zoro: !!g.zoro, len: g.cfg.len,
    boardVer: BOARD.ver + ':' + BOARD.length,
    mapS0: root.JMap ? (root.JMap.layout(BOARD).s0 || 0) : 0,   // 絵の何枚目から使うか（パーティーモードは大人の4枚だけ）
    board: boardView(),
    players: g.players.map((q, k) => ({ id: q.id, name: q.name, img: pimg(q), sex: q.sex, col: COLORS[k], age: ageInt(q), pos: q.pos, nw: fm(netWorth(q)), nwv: Math.round(netWorth(q)), score: Math.round(quickScore(q) * 10) / 10, pay: fm(salaryOf(q)), happy: q.happy, health: q.health,
      st: statusOf(q), stats: q.stats ? JD.statLine(q) : '', life: JD.lifeView(q, H), fin: q.finished, alive: q.alive, lifespan: q.lifespan, cpu: q.cpu, remote: !!q.remote, now: q === cp })),
    canRoll: g.phase === 'roll' && !!canAct, diceOpts: cp ? diceOpts(cp).map(k => ({ k, n: JD.DICE[k].n, d: JD.DICE[k].d, icon: JD.DICE[k].icon })) : [],
    canPick: g.phase === 'pick' && !!canAct, picks: g.phase === 'pick' && cp ? pickTargets(cp) : [],
    canGo: g.phase === 'rolled' && !!canAct && cp.cards.includes('reroll'),
    cards: cp && (cp.host || cp.local) && g.phase === 'roll' ? cp.cards.filter(c => CARDS[c].now).map(c => ({ c, n: CARDS[c].n, icon: CARDS[c].icon })) : [],
    ev: n && n.np !== 'done' ? nodeView(n, a && canHostAct(a) ? a.id : (hostPl ? hostPl.id : '')) : null,
    toStop: cp ? JC.toStop(cp) : 0, party: g.cfg.len === 'party',
    canChoose: !!(n && n.np === 'choose' && (!a || canHostAct(a) || a.remote)),
    canPredict: !!(n && n.np === 'predict' && hostPl && n.predictors.includes(hostPl.id) && !(a && a.host)), myPred: hostPl ? (g.preds[hostPl.id] ?? null) : null,
    // この端末で予想する人たち（ホスト＋同じ端末で遊ぶ人）。画面で「だれの予想か」を切りかえて押す
    predWho: n && n.np === 'predict' ? g.players.filter(q => (q.host || q.local) && n.predictors.includes(q.id)).map(q => ({ id: q.id, name: q.name, col: COLORS[g.players.indexOf(q)], k: g.preds[q.id] ?? null })) : [],
    // この端末の人の秘密の情報（目標・手札）。共有画面では「自分の情報」ボタンを押したときだけ見せる
    mine: g.players.filter(q => q.host || q.local).map(q => ({ id: q.id, name: q.name, col: COLORS[g.players.indexOf(q)], goal: goalView(q), cards: q.cards.map(c => ({ c, n: CARDS[c].n, d: CARDS[c].d, icon: CARDS[c].icon, now: !!CARDS[c].now })) })),
    canNext: !!(n && (n.np === 'info' || n.np === 'result') && (!a || !a.cpu)),
    log: g.log.slice(0, 12),
  });
  if (g.phase === 'over') v.over = overMsg();
  return v;
}

root.HOST = { act, net: onNet, close: onClose, tick, view: () => JSON.stringify(view()), get screen() { return screen; } };
})();
