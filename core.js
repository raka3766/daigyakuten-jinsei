/* 大逆転人生 — ゲームのルール本体（画面なし）
   ブラウザ版（index.html）と Unity 版（Jint で実行）の両方で使う。
   画面・通信・保存は JC.UI のフックで外から差しこむ（何も入れなければ何もしない）。
   data.js・kids.js・extra.js・choice.js のあとに読み込む */
(function () {
'use strict';
const root = typeof window !== 'undefined' ? window : globalThis;
const JD = root.JD;
const { BOARD, KIND, JOBS, EDU, FAMILY, CARDS, CARD_IDS, GOALS, SRC, fm } = JD;
const noop = () => {};
const UI = { toast: noop, show: noop, render: noop, renderBoard: noop, renderStrip: noop, renderOver: noop, sync: noop, diceFx: noop, ptEnsure: noop,
  store: { get: () => null, set: noop, del: noop } };
const MAX = 6;
const AVATARS = ['av1', 'av2', 'av3', 'av4', 'av5', 'av6', 'av7', 'av8'];
const AV_EMO = { av1: '🧑', av2: '👩', av3: '🧔', av4: '👧', av5: '👨‍🦱', av6: '👩‍🦰', av7: '🧑‍🎤', av8: '👨‍💼' };
const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899'];
const CPU_NAMES = ['ハルト', 'ミオ', 'ソウタ', 'ユイ', 'リク', 'アオイ'];
const SAVE_KEY = 'jinsei-odds-save-v1';
let rng = Math.random;
const rnd = () => rng();
const yen = v => Math.round(v * 10000) / 10000;   // 金額の単位は万円。1円（0.0001万円）まで正確に持つ


const pimg = p => JD.portrait(p, ageOf(p));
const sexEmo = s => s === 'f' ? '👧' : '👦';
const ageOf = p => p.lifespan && p.finished && !p.alive ? p.lifespan : BOARD[Math.min(p.pos, BOARD.length - 1)].age;
const ageInt = p => Math.floor(ageOf(p));


/* ═════════ 状態 ═════════ */
let G = null;          // 今のゲーム
// 遅れて動く処理は、作ったときのゲームが続いているときだけ動かす（終了・新しいゲーム・再開で古い処理が混ざらない）
function later(f, ms) { const g = G; return setTimeout(() => { if (G === g && g) f(); }, ms); }
const cfg = { len: 'normal', death: 'soft', pred: 1 };

function newPlayer(o) {
  return Object.assign({ id: Math.random().toString(36).slice(2, 8), name: '', img: 'av1', sex: 'm', remote: null, cpu: false, local: false, host: false,
    pos: 0, cash: 0, debt: 0, job: '', student: true, edu: '', family: 'mid', payMul: 1, yearsAtJob: 0, side: 0, yearly: 0, invest: 0,
    married: false, marriedAt: 0, partner: false, divorced: 0, spouse: 0, kids: [], house: 'rent', loan: { left: 0, pay: 0 }, houseVal: 0,
    health: 75, happy: 10, smoke: false, insCancer: false, quakeIns: false, cards: [], goal: '', flags: {}, alive: true, finished: false,
    lifespan: 0, retired: false, skip: 0, predPts: 0, predHit: 0, living: 0, log: [], char: '', kid: null, reg: 1, livAdj: 0, stats: null, dice: [], myDie: '', bad: 0, lowNW: null, diceUsed: 0, album: [] }, o);
}

/* ═════════ ゲームの道具（data.js に渡す H） ═════════ */
const H = {
  rnd,
  age: p => ageOf(p),
  party: () => !!(G && G.cfg && G.cfg.len === 'party'),   // パーティーモード（約20分・大人から）
  allowDeath: p => !H.party() && (cfg.death === 'real' || ageOf(p) >= 65),   // パーティーモードでは途中で亡くならない
  album(p, icon, t, imp = 1, kind = '') {   // 人生アルバム（最後に発表）。imp＝大事さ。あふれたら大事さのいちばん低いものを消す
    const al = p.album = p.album || [];
    if (!kind) kind = /結婚|子ども|出産|カフェ|恋|出会い|プロポーズ|孫/.test(t) ? 'people' : 'event';
    al.push({ a: ageInt(p), icon, t, imp, kind });
    if (al.length > 24) { let k = 1; for (let i = 2; i < al.length - 1; i++) if ((al[i].imp ?? 1) < (al[k].imp ?? 1)) k = i; al.splice(k, 1); }
  },
  minDeathAge: () => cfg.death === 'real' ? 0 : 65,   // 「65歳未満では亡くならない」設定の下限
  money(p, v, why) { v = yen(v); p.cash = yen(p.cash + v); if (why) plog(p, `${why} ${v >= 0 ? '+' : ''}${fm(v)}`); },
  happy(p, v) { if (v < 0 && p.stats) v *= 1 - .05 * (JD.st(p, 'grit') - 5); p.happy = Math.round(p.happy + v); },   // 根性があると落ち込みにくい
  nw: p => netWorth(p),
  players: () => G.players,
  rankOf(p) {
    const ps = G.players.filter(q => !q.finished || q === p).slice().sort((a, b) => quickScore(b) - quickScore(a));
    const n = ps.length, rank = ps.indexOf(p) + 1;
    return { rank, n, rr: n > 1 ? (rank - 1) / (n - 1) : .5, top: ps[0], last: ps[n - 1] };
  },
  health(p, v) { p.health = Math.max(0, Math.min(100, Math.round(p.health + v))); },
  salary: p => salaryOf(p),
  setFamily(p, k, change) { if (change) { p.family = k; return; } p.family = k; p.cash += FAMILY[k].cash; },
  log: (p, t) => plog(p, t),
  gauss: () => gauss(),
  setEdu(p, e) { p.edu = e; p.student = e !== 'high'; plog(p, `進路：${EDU[e].n}`); },
  setJob(p, j, change) {
    const was = p.job;
    p.job = j; p.student = false; if (change || was) p.yearsAtJob = 0;
    if (j !== 'self') p.payMul = 1;
    plog(p, `仕事：${JOBS[j].n}`);
  },
  payUp(p, k) { p.payMul = +(p.payMul * k).toFixed(3); },
  cardBonus: (p, c) => p.cards.includes(c) ? 15 : 0,
  hasCard: (p, c) => p.cards.includes(c),
  useCard(p, c) { const i = p.cards.indexOf(c); if (i >= 0) p.cards.splice(i, 1); },
  drawCard(p) {
    const c = CARD_IDS[Math.floor(rnd() * CARD_IDS.length)];
    if (p.cards.length >= 4) p.cards.shift();
    p.cards.push(c); plog(p, `カード：${CARDS[c].n}`);
    return c;
  },
  marry(p) {
    p.married = true; p.marriedAt = ageOf(p); p.partner = false; H.happy(p, 12);
    const r = rnd();
    // 配偶者の働き方（共働き世帯は夫婦世帯の約7割）
    p.spouse = p.sex === 'f' ? (r < .8 ? 450 : r < .9 ? 150 : 0) : (r < .38 ? 350 : r < .7 ? 110 : 0);
    plog(p, `結婚！（配偶者の年収 ${fm(p.spouse)}）`);
    gifts(p, 3, 'ご祝儀');
  },
  divorce(p) {
    p.married = false; p.divorced++; p.spouse = 0; H.happy(p, -10);
    const half = Math.max(0, Math.round((p.cash + p.invest) / 2));
    const fromCash = Math.min(Math.max(p.cash, 0), half); p.cash -= fromCash; const fromInv = Math.min(p.invest, half - fromCash); p.invest -= fromInv; p.invIn = (p.invIn || 0) - fromInv;
    plog(p, `離婚（財産分与 -${fm(half)}）`);
  },
  addKid(p) {
    p.kids.push(ageOf(p)); H.happy(p, 8); plog(p, `子どもが生まれた（${p.kids.length}人目）`); gifts(p, 1, '出産祝い');
    if (p.kids.length === 1 && !p.retired && p.job && !JOBS[p.job].self) G.queue.unshift(workAfterBirth(p));
  },
  buyHouse(p, price) {
    // 住宅ローンは年収の7倍ほどまで（世帯の収入で上限）
    const hh = salaryOf(p) + (p.married ? p.spouse : 0), cap = Math.max(1200, Math.round(hh * 7 / 100) * 100);
    if (price > cap) { plog(p, `予算に合わせて${fm(cap)}の家に`); price = cap; }
    H.money(p, -price * .1, '頭金'); p.house = 'own'; p.houseVal = price; p.houseAt = ageOf(p);
    p.loan = { left: Math.round(price * .9 * 1.15), pay: Math.round(price * .9 / 35 * 1.15) };
    H.happy(p, 5);
  },
  retire(p) { p.retired = true; p.yearly = 0; plog(p, '定年退職'); },
  skip(p, n) { p.skip += n; },
  die(p, age) {
    p.alive = false; p.finished = true; p.lifespan = Math.max(Math.round(age), 18);
    plog(p, `${p.lifespan}歳で亡くなった`);
    G.queue = G.queue.filter(q => q.pid !== p.id);
  },
  finish(p, age) { p.finished = true; p.lifespan = age; plog(p, `${age}歳まで生きた`); },
  society(k) {
    const ps = G.players.filter(p => !p.finished);
    ps.forEach(p => {
      if (k === 'quake') { if (p.house === 'own') { const loss = 600; H.money(p, -(p.quakeIns ? loss / 2 : loss), p.quakeIns ? '地震の被害（保険で半分）' : '地震の被害'); } else H.money(p, -50, '地震の被害'); H.happy(p, -3); }
      if (k === 'crash') { p.invest = Math.round(p.invest * .65); if (['sme', 'self', 'free', 'blue', 'cook', 'beauty'].includes(p.job) && !p.retired && rnd() < .25) { H.payUp(p, .85); plog(p, '不況で収入減'); } }
      if (k === 'pand') { H.health(p, -5); H.happy(p, -3); }
      if (k === 'infl') H.money(p, -30, '物価高');
      if (k === 'boom') { p.invest = Math.round(p.invest * 1.3); if (!p.retired) H.payUp(p, 1.03); }
    });
  },
};
// ほかのプレイヤーからのお祝い（結婚のご祝儀は友人なら3万円が相場）
function gifts(p, v, why) {
  if (!G) return;
  const os = G.players.filter(q => q !== p && !q.finished);
  if (!os.length) return;
  os.forEach(q => { q.cash -= v; });
  p.cash += v * os.length; plog(p, `みんなから${why} +${fm(v * os.length)}`);
}
// 順位の目安（お金・幸福・予想）
function quickScore(q) { const nw = netWorth(q); return (nw > 0 ? 12 * Math.log2(1 + nw / 1000) : nw / 1000 * 5) + q.happy + q.predPts; }
function workAfterBirth(p) {
  if (p.sex === 'f') return { pid: p.id, cat: 'work', icon: '🍼', title: '出産後の働き方', src: ['shussho', 'ikukyu'],
    text: '第1子の出産後も仕事を続ける女性は約7割（2015〜19年）。育児休業の取得率は女性84.1%。',
    choice: [{ label: '育休をとって続ける', w: 7, sub: '年収 -5%（時短）', go: () => { H.payUp(p, .95); H.happy(p, 1); return null; } },
             { label: '退職して育児に専念', w: 3, sub: 'のちにパートで復帰', go: () => { H.setJob(p, 'free', true); H.payUp(p, .6); H.happy(p, 2); return null; } }] };
  return { pid: p.id, cat: 'work', icon: '🍼', title: '育休をとる？', src: ['ikukyu'],
    text: '男性の育児休業取得率は30.1%（2023年度）。取得期間は2週間未満が多い。',
    choice: [{ label: '育休をとる', sub: '幸福 +3・年収 -2%', go: () => { H.happy(p, 3); H.payUp(p, .98); return null; } },
             { label: 'とらない', sub: '', go: () => null }] };
}

/* ═════════ お金の計算（1年あたり・万円） ═════════ */
function salaryOf(p) {
  if (isChild(p)) return 0;
  if (p.retired) return p.flags.work70 && ageOf(p) < 70 ? 120 : 0;
  if (p.student) return p.edu === 'high' ? 0 : 60;   // 学生はアルバイト
  const j = JOBS[p.job]; if (!j) return 0;
  const a = ageOf(p);
  let s;
  if (a <= j.pkAge) s = j.s + (j.pk - j.s) * Math.pow(Math.max(0, a - 22) / (j.pkAge - 22), .9);
  else if (a < 60) s = j.pk;
  else s = j.pk * .65;   // 役職定年・再雇用
  if (a < 22) s = j.s * .85;
  if (j.fade && a > j.fade) s = j.pk * .35;   // 芸能・プロスポーツは旬が短い
  return Math.round(s * p.payMul * (p.reg || 1) * JD.statPay(p));
}
function takeHome(g) { return g <= 0 ? 0 : g <= 500 ? g * .8 : g <= 1000 ? 400 + (g - 500) * .7 : 750 + (g - 1000) * .6; }
function pensionOf(p) {
  if (!p.retired) return 0;
  const j = JOBS[p.job] || JOBS.free;
  const emp = !['self', 'free', 'beauty', 'star'].includes(p.job);
  let v = 68 + (emp ? j.pk * .18 : p.job === 'free' ? j.pk * .09 : 0);   // パート・アルバイトも厚生年金に入る人が増えている（目安で半分）
  if (p.married) v += 68 + (p.spouse >= 300 ? p.spouse * .18 : 0);   // 配偶者の基礎年金（会社員なら厚生年金も）
  return Math.round(v);
}
const isChild = p => !p.edu && !p.job;
function flowOf(p) {
  if (isChild(p)) return { inc: 0, out: 0, save: 0, kids: 0, house: 0, tuition: 0 };   // 子どものうちは親が払う
  const a = ageOf(p), fam0 = FAMILY[p.family] || FAMILY.mid;
  const fam = Object.assign({}, fam0, { pay: Math.max(0, fam0.pay - Math.min(.4, ((p.kid && p.kid.famCost) || 0) / 1000)) });   // 塾・習い事・私立にお金を使った家は、大学の支援が減る
  const inc = takeHome(salaryOf(p)) + p.side * .8 + (p.married ? takeHome(a < 60 ? p.spouse : 0) : 0) + pensionOf(p);
  let liv = p.student ? 120 * (1 - fam.pay * .5) : p.retired ? (p.married ? 290 : 180) : (p.married ? 250 : 150);
  if (!p.student && !p.retired) liv += Math.max(0, inc - 350) * .45;   // 収入が多いほど支出も増える
  liv -= p.living;
  if (!p.student) liv += p.livAdj || 0;
  // 節約・移住を重ねても、生活費はここより下がらない（家賃・保険料などは別に払う）
  liv = Math.max(liv, p.student ? 60 : p.retired ? (p.married ? 220 : 140) : (p.married ? 170 : 100));
  // 子ども1人あたりの費用：収入が少ない家ほど少なめ（年50〜110万円）。18歳までは児童手当（年約12万円）を差し引く
  const kidCost = Math.max(50, Math.min(110, 40 + .12 * inc));
  let kids = Math.round(p.kids.filter(b => a - b < 22).reduce((s, b) => s + kidCost - (a - b < 18 ? 12 : 0), 0));
  let house = 0;
  if (p.house === 'own') house = (p.loan.left > 0 ? p.loan.pay : 0) + 30;
  else house = p.student ? 0 : p.married || p.kids.length ? 120 : 80;
  if (p.house !== 'own' && p.retired && inc < 250) house = p.married ? 80 : 55;   // 年金が少ない高齢者は公営住宅など家賃の安い住まいへ
  if (p.house !== 'own' && !p.student && !p.married && !p.kids.length && inc < 260) house = 50;   // 安いアパート・実家暮らし
  const tuition = p.student ? (EDU[p.edu] || EDU.univ).tuition * (1 - fam.pay) : 0;
  const prem = (p.insCancer ? 5 : 0) + (p.quakeIns ? 2 : 0) + (p.smoke ? 20 : 0);
  // 収入が足りないときは生活を切り詰める（下限あり）
  let fixed = kids + house + tuition + prem;
  // 足りないときは、まず教育費・習い事を抑える（最大4割）
  if (!p.student && !p.retired && kids > 0 && inc < liv + fixed) { const cut = Math.min(kids * .4, liv + fixed - inc); kids -= cut; fixed -= cut; }
  if (!p.student && inc < liv + fixed) liv = Math.max(p.retired ? (p.married ? 220 : 140) : (p.married ? 170 : 100), inc - fixed);
  return { inc: Math.round(inc), out: Math.round(liv + kids + house + tuition + prem), save: p.retired ? 0 : p.yearly, kids, house, tuition };
}
function passYears(p, dy) {
  if (dy <= 0 || isChild(p)) return;
  const a0 = ageOf(p);
  const f = flowOf(p);
  p.cash += (f.inc - f.out - f.save) * dy;
  p.invest += f.save * dy; p.invIn = (p.invIn || 0) + f.save * dy;   // ふりかえりで「積み立てた分」と「値動き」を分けて見せる
  if (p.house === 'own' && p.loan.left > 0) p.loan.left = Math.max(0, p.loan.left - p.loan.pay * dy);
  if (p.invest > 0) { const z = gauss(); p.invest = Math.round(p.invest * Math.exp((.06 - .0162) * dy + .18 * Math.sqrt(dy) * z)); }
  if (!p.student && p.job) p.yearsAtJob += dy;
  if (p.student && p.cash < 0) { p.debt += -p.cash; p.cash = 0; }       // 奨学金
  if (!p.student && p.debt > 0) { const r = Math.min(p.debt, 20 * dy); p.debt -= r; p.cash -= r; }
  if (p.cash < 0 && p.invest > 0) { const s = Math.min(p.invest, -p.cash); p.invest -= s; p.invIn = (p.invIn || 0) - s; p.cash += s; }   // 取り崩した分
  if (p.cash < -300 && p.retired && p.house === 'own') {   // 生活保護の前に、家を売って住みかえる
    const hv = Math.round(p.houseVal * Math.max(.4, .9 - .015 * (a0 - (p.houseAt || a0)))) - p.loan.left;
    p.cash += hv; p.house = 'rent'; p.loan = { left: 0, pay: 0 }; p.houseVal = 0; plog(p, `家を売って住みかえ（+${fm(hv)}）`);
  }
  if (p.cash < -300 && p.retired) { if (!p.flags.welfare) { p.flags.welfare = true; plog(p, '生活保護を受けることに'); } p.cash = Math.max(p.cash, p.welfareFloor ?? (p.welfareFloor = p.cash)); }
  else if (p.cash < 0) p.cash *= Math.pow(1.03, dy);                     // 借金の利息
  // 年齢による健康の衰え
  const a = ageOf(p); if (a > 40) H.health(p, -(a > 65 ? .9 : .4) * dy * (1 - .06 * (JD.st(p, 'sport') - 5)));   // 運動が得意な人は衰えにくい
  if (a >= 25) { const nw = netWorth(p); p.lowNW = p.lowNW == null ? nw : Math.min(p.lowNW, nw); }
  if (p.smoke) H.health(p, -.4 * dy);
  p.cash = yen(p.cash);
  if (a <= 60 && netWorth(p) >= 5000) p.flags.fire = true;
  if (JOBS[p.job]?.self && salaryOf(p) >= 1000) p.flags.bossWin = true;
}
function gauss() { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function netWorth(p) {
  const hv = p.house === 'own' ? p.houseVal * Math.max(.4, .9 - .015 * (ageOf(p) - (p.houseAt || ageOf(p)))) : 0;   // 建物は年々価値が下がる
  return yen(p.cash + p.invest + hv - (p.house === 'own' ? p.loan.left : 0) - p.debt);
}
function plog(p, t) { p.log.push(`${Math.floor(ageOf(p))}歳 ${t}`); if (p.log.length > 40) p.log.shift(); if (G) { G.log.unshift({ n: p.name, c: COLORS[G.players.indexOf(p)] || '#888', t }); G.log.length = Math.min(G.log.length, 30); } }

/* ═════════ ゲームの進行 ═════════ */
function startGame(setupPlayers) {
  const ps = setupPlayers.map((s, i) => newPlayer({ name: s.name, img: s.img, sex: s.sex, remote: s.remote || null, cpu: !!s.cpu, local: !!s.local, host: !!s.host }));
  const goals = Object.keys(GOALS).sort(() => rnd() - .5);
  ps.forEach((p, i) => { p.goal = goals[i % goals.length]; p.cards = [CARD_IDS[Math.floor(rnd() * CARD_IDS.length)]]; });
  const party = cfg.len === 'party' && !!JD.party;
  JD.buildBoard(party ? 'party' : cfg.len);
  const aw = BONUS.map((_, i) => i).sort(() => rnd() - .5).slice(0, 4);
  G = { bonusAw: aw, players: ps, cur: 0, round: 1, turns: 0, phase: 'setup', queue: [], node: null, np: '', seq: 1, log: [], dice: 0, preds: {}, predN: {}, cfg: Object.assign({}, cfg, party ? {} : { len: cfg.len === 'party' ? 'normal' : cfg.len }), started: Date.now() };
  if (party) {
    // パーティーモード：勝ち方の説明 → 各自のプロフィール・生き方・秘密の目標（ボーナス賞は2つだけ公開）
    G.bonusPub = aw.slice(0, 2);
    G.queue.push(tagN(JD.party.rulesNode(G.bonusPub.map(i => BONUS[i][0]), H), null));
    ps.forEach(p => { p.goal = ''; p.album.push({ a: 22, icon: '🎂', t: '22歳、人生のスタート' }); JD.party.startNodes(p, H).forEach(n => G.queue.push(tagN(n, p))); });
  }
  // スタート：0歳。全員の「生まれ」（場所・家庭・きょうだい・誕生・顔）
  else ps.forEach(p => JD.birthNodes(p, H).forEach(n => G.queue.push(tagN(n, p))));
  UI.show('game'); UI.renderBoard(); G.phase = 'ev'; nextNode();
}
const tagN = (n, p) => (n && (n.pid = n.pid || (p ? p.id : null)), n);   // 共同企画のお誘いなど、決まった相手がいるノードはそのまま
const curP = () => G.players[G.cur];
const pById = id => G.players.find(p => p.id === id);

function startTurn() {
  if (G.players.every(p => p.finished)) return gameOver();
  let guard = 0;
  while (G.players[G.cur].finished && guard++ < 10) advanceCur();
  const p = curP();
  if (p.skip > 0) { p.skip--; UI.toast(`${p.name}さんは療養中のため1回休み`); plog(p, '1回休み'); return endTurn(); }
  G.phase = 'roll'; G.node = null; G.dice = 0; bump(); UI.render();
  save();
  if (p.cpu) later(() => doRoll(p.id, cpuDie(p)), 900);
}
function diceOpts(p) { return ['d6'].concat(p.myDie ? [p.myDie] : [], [...new Set(p.dice || [])]); }
function cpuDie(p) {
  if ((p.dice || []).length && rnd() < .5) return p.dice[Math.floor(rnd() * p.dice.length)];
  if (p.myDie && rnd() < .5) return p.myDie;
  return 'd6';
}
// えらべるサイコロ：k マス進んだら、どのマスに着くか
function landAt(p, k) { let pos = p.pos; for (let i = 0; i < k; i++) { pos = JD.nextOf(pos, p); if (KIND[BOARD[pos].k].stop) break; } return pos; }
function cpuPick(p) {
  const pref = { z: 5, q: 3, s: 3, o: 2, c: 2 };
  let best = 6, bs = -1;
  for (let k = 1; k <= 6; k++) { const v = (pref[BOARD[landAt(p, k)].k] || 0) + k * .1; if (v > bs) { bs = v; best = k; } }
  return best;
}
function rollFaces(D) { const f = []; for (let i = 0; i < (D.c || 1); i++) f.push(D.f[Math.floor(rnd() * D.f.length)]); return f; }
function advanceCur() {
  G.cur = (G.cur + 1) % G.players.length;
  if (G.cur === 0) G.round++;
}
function doRoll(pid, die) {
  const p = curP();
  if (G.phase !== 'roll' || p.id !== pid) return;
  if (!diceOpts(p).includes(die)) die = 'd6';
  const D = JD.DICE[die];
  if (die !== 'd6' && die !== p.myDie) { p.dice.splice(p.dice.indexOf(die), 1); p.diceUsed = (p.diceUsed || 0) + 1; plog(p, `${D.n}を使った`); }
  G.die = die;
  if (D.pick) { G.phase = 'pick'; bump(); UI.render(); if (p.cpu) later(() => pickNum(pid, cpuPick(p)), 900); return; }
  showRoll(p, rollFaces(D));
}
function showRoll(p, faces) {
  const D = JD.DICE[G.die] || JD.DICE.d6;
  G.dice = faces.reduce((a, b) => a + b, 0); G.faces = faces; G.phase = 'rolled'; G.zoro = false;
  if (faces.length > 1 && faces.every(f => f === faces[0])) {   // ゾロ目ボーナス
    G.zoro = true; const k = JD.SK[Math.floor(rnd() * 6)];
    H.money(p, 30 * faces.length, 'ゾロ目ボーナス'); JD.statUp(p, k, 1, H); UI.toast(`ゾロ目！ ${p.name}さんに +${30 * faces.length}万円と${JD.STATS[k].n}+1`);
  }
  if (G.die === 'm_grit' && faces[0] === 1) JD.statUp(p, 'grit', 1, H);
  bump(); UI.render(); UI.diceFx(faces, D);
  if (!p.cards.includes('reroll') || p.cpu) later(() => goMove(p.id), 1100);
}
function pickNum(pid, k) {
  const p = curP(); if (G.phase !== 'pick' || p.id !== pid) return;
  k = Math.max(1, Math.min(6, Math.round(+k) || 1));
  showRoll(p, [k]);
}
function reroll(pid) {
  const p = curP(); if (G.phase !== 'rolled' || p.id !== pid || !p.cards.includes('reroll')) return;
  H.useCard(p, 'reroll'); const D = JD.DICE[G.die] || JD.DICE.d6;
  if (D.pick) { G.phase = 'pick'; bump(); UI.render(); return; }
  showRoll(p, rollFaces(D));
}
function goMove(pid) {
  const p = curP(); if (G.phase !== 'rolled' || p.id !== pid) return;
  G.phase = 'move'; bump(); UI.render();
  let left = G.dice;
  const step = () => {
    const from = p.pos;
    p.pos = JD.nextOf(p.pos, p);
    passYears(p, BOARD[p.pos].age - BOARD[from].age);
    left--;
    UI.renderBoard(); UI.renderStrip(); UI.sync();
    const sq = BOARD[p.pos];
    if (left > 0 && !KIND[sq.k].stop) return later(step, 260);
    later(() => land(p), 380);
  };
  later(step, 150);
}
function land(p) {
  const sq = BOARD[p.pos];
  const n = JD.eventFor(p, sq, H);
  G.phase = 'ev';
  if (n) { if (KIND[sq.k].stop || sq.k === 'z') n.big = true; G.queue.unshift(tagN(n, p)); }
  nextNode();
}
function endTurn() {
  G.node = null; G.turns++;
  const before = G.round;
  advanceCur();
  // 3周ごとに社会のできごと
  if (G.round !== before && (G.round - 1) % 3 === 0 && G.players.some(p => !p.finished)) {
    G.phase = 'ev'; G.soc = true; G.queue.push(tagN(JD.evSociety(H, 8), null)); return nextNode();
  }
  // パーティーモード：決まった周に「全員が同時に選ぶ」できごと
  if (G.round !== before && G.cfg.len === 'party' && JD.party && JD.party.voteFor && G.players.filter(p => !p.finished).length > 1) {
    const v = JD.party.voteFor(G.round, H); if (v) { G.phase = 'ev'; G.soc = true; G.queue.push(tagN(v, null)); return nextNode(); }
  }
  startTurn();
}

/* ─── イベント（ノード）の処理 ─── */
function nextNode() {
  const n = G.queue.shift();
  if (!n) { G.node = null; return afterEvents(); }
  const p = n.pid ? pById(n.pid) : null;
  if (p && p.finished && n.cat !== 'life') return nextNode();
  if (p) JD.applyStats(n, p);   // 能力でよい結果・悪い結果の出やすさが変わる
  prepNode(n);
  n.eid = G.eidN = (G.eidN || 0) + 1;   // 予想などの操作は、このイベント番号で受けつける
  G.node = n; G.preds = {};
  if (n.vote) {   // 全員が同時に選ぶ（D05）：予想と同じしくみで集めて、そろったら一斉に公開
    n.np = 'predict'; n.predictors = G.players.filter(p => !p.finished).map(p => p.id);
    const shared = G.players.filter(x => (x.host || x.local) && !x.finished).length, ms = 16000 + 4000 * Math.max(0, shared - 1);
    n.deadline = Date.now() + ms; clearTimeout(G.predT); G.predT = later(() => endPredict(n), ms); cpuPredict(n);
    bump(); UI.render(); return;
  }
  if (n.choice) { n.np = 'choose'; }
  else if (n.out) {
    const many = n.out.filter(o => o.p > 0).length > 1;
    const predictors = predictorsFor(n);
    let predOk = G.cfg.pred && (G.cfg.len !== 'short' || n.big);   // 短いゲームでは大事な場面だけ予想
    // パーティーモード：大事な場面だけ。健康・寿命・災害は予想しない。1人の運命につき最大4回
    if (G.cfg.len === 'party') predOk = predOk && n.big && !['health', 'life', 'disaster', 'birth'].includes(n.cat) && (G.predN[n.pid] || 0) < 4;
    n.np = many && predOk && predictors.length && n.cat !== 'birth' ? 'predict' : 'spin';   // 生まれは予想なしでテンポよく
    if (n.np === 'predict') {
      if (G.predN) G.predN[n.pid] = (G.predN[n.pid] || 0) + 1;
      const shared = predictors.filter(x => x.host || x.local).length, ms = 9000 + 4000 * Math.max(0, shared - 1);   // 1台の画面で順番に押す人がいる分だけ長く
      n.deadline = Date.now() + ms; n.predictors = predictors.map(x => x.id); clearTimeout(G.predT); G.predT = later(() => endPredict(n), ms); cpuPredict(n);
    }
  } else n.np = 'info';
  bump(); UI.render();
  if (n.np === 'spin') later(() => spin(n), 700);
  const a = actorOf(n);
  const sq = G.seq;
  if (a && a.cpu && n.np === 'choose') later(() => choose(sq, cpuChoice(n, a)), 1600);
  if (a && a.cpu && n.np === 'info') later(() => nodeNext(sq), 2200);
  if (!a && n.np === 'info' && G.players.every(p => p.cpu)) later(() => nodeNext(sq), 2200);   // 全員CPUなら説明カードも自動で進む
}
function afterEvents() {
  if (G.phase !== 'ev') return;
  // ゲーム開始直後（全員の進路が決まった）
  if (!G.begun) { G.begun = true; G.cur = 0; return startTurn(); }
  // 社会のできごとのあとは、その周の手番へ
  if (G.soc) { G.soc = false; return startTurn(); }
  endTurn();
}
function prepNode(n) {
  if (n.out) {
    let s = 0; n.out.forEach(o => { o.p = Math.max(0, +o.p || 0); s += o.p; });
    if (s <= 0) n.out[0].p = 100, s = 100;
    n.out.forEach(o => o.p = o.p * 100 / s);
  }
}
const actorOf = n => n.pid ? pById(n.pid) : null;
function predictorsFor(n) {
  // 予想するのは、その運命の本人以外の「人間」（CPUも予想に参加）
  // 同じ端末で遊ぶ人も、スマホの人も、ホストも同じ条件で予想できる
  return G.players.filter(p => p.id !== n.pid && p.id !== n.pid2);   // 共同企画の相手も当事者なので予想しない
}
function cpuPredict(n) {
  G.players.filter(p => p.cpu && n.predictors.includes(p.id)).forEach((p, k) => later(() => {
    if (G.node !== n || n.np !== 'predict') return;
    // CPUは確率どおりに選ぶ（同時に選ぶイベントは、その人に合う選択の重み w(p)）
    const ws = n.out.map(o => n.vote ? (typeof o.w === 'function' ? o.w(p) : o.w ?? 1) : o.p), tw = ws.reduce((a, b) => a + b, 0);
    let r = rnd() * tw, i = 0; for (; i < n.out.length - 1; i++) { r -= ws[i]; if (r < 0) break; }
    predict(p.id, i);
  }, 1200 + k * 700 + rnd() * 2000));
}
function predict(pid, i) {
  const n = G.node; if (!n || n.np !== 'predict' || !n.predictors.includes(pid) || !Number.isInteger(i) || i < 0 || i >= n.out.length) return false;
  G.preds[pid] = i; bump(); UI.render();
  if (n.predictors.every(id => G.preds[id] != null)) endPredict(n);
  return true;
}
function endPredict(n) {
  if (G.node !== n || n.np !== 'predict') return;
  if (n.vote) return endVote(n);
  clearTimeout(G.predT); n.np = 'spin'; bump(); UI.render(); later(() => spin(n), 300);
}
function endVote(n) {
  clearTimeout(G.predT);
  const picks = {};   // 時間内に選ばなかった人は、最後の選択肢（ふつうは「休む」など損の少ないもの）
  n.predictors.forEach(id => { picks[id] = G.preds[id] != null ? G.preds[id] : n.out.length - 1; });
  n.np = 'voted'; n.picks = picks;
  const info = n.voteFx ? n.voteFx(picks, pById) : null;
  if (info) G.queue.unshift(tagN(info, null));
  bump(); UI.render(); later(() => { if (G.node === n) nextNode(); }, 400);
}
function spin(n) {
  if (G.node !== n || n.np !== 'spin') return;
  let r = rnd() * 100, i = 0;
  for (; i < n.out.length - 1; i++) { r -= n.out[i].p; if (r < 0) break; }
  while (n.out[i].p <= 0 && i > 0) i--;
  n.result = i; n.spinAt = Date.now(); n.spinPos = rnd();
  n.np = 'spinning'; bump(); UI.render();
  later(() => resolve(n), 3000);
}
function resolve(n) {
  if (G.node !== n) return;
  const o = n.out[n.result];
  const p = actorOf(n);
  // 予想の得点：当たりにくいほど高い
  n.hits = [];
  Object.entries(G.preds).forEach(([pid, k]) => {
    if (k !== n.result) return;
    const q = pById(pid); if (!q) return;
    let pts = Math.max(1, Math.min(5, Math.round(Math.log2(100 / Math.max(o.p, .1)))));
    if (G.cfg.len === 'party') pts = Math.max(0, Math.min(pts, 15 - q.predPts));   // パーティーモード：予想は1人最大15点
    if (!pts) return;
    q.predPts += pts; q.predHit++; n.hits.push({ name: q.name, pts });
  });
  if (p) { plog(p, `${n.title}：${o.label}`); if (o.tone === 'bad') p.bad = (p.bad || 0) + 1; }
  const s0 = snap(p);
  const more = o.fx ? o.fx() : null;
  pushMore(more, p);
  if (p) albumBig(p, n, o, s0);
  if (p) { const t = diffText(s0, snap(p)); if (t) { n.delta = t; G.flash = { k: (G.flash ? G.flash.k : 0) + 1, pid: p.id, name: p.name, t: `${o.label} → ${t}` }; } }
  n.np = 'result'; bump(); UI.render(); UI.renderStrip();
  const sq = G.seq;
  if (!p || p.cpu) later(() => nodeNext(sq), p ? 2600 : 4500);
}
function pushMore(more, p) {
  if (!more || typeof more !== 'object') return;
  const big = G.node && G.node.big && G.cfg.len !== 'short';
  const arr = (Array.isArray(more) ? more : [more]).filter(x => x && typeof x === 'object' && (x.out || x.choice || x.title)).map(x => { if (big && x.big == null) x.big = true; return tagN(x, p); });
  G.queue.unshift(...arr);
}
// 選んだ・出た直後に「何が変わったか」を短く出す（E1）
function snap(p) { return p ? { al: (p.album || []).length, nw: netWorth(p), pay: salaryOf(p), happy: p.happy, health: p.health, job: JOBS[p.job]?.n || '', house: p.house, married: !!p.married, kids: p.kids.length } : null; }
function diffText(a, b) {
  if (!a || !b) return '';
  const t = [], d = b.nw - a.nw, sg = x => (x > 0 ? '+' : '');
  if (Math.abs(d) >= 1) t.push(`純資産 ${sg(d)}${fm(d)}`);
  if (b.pay !== a.pay && Math.abs(b.pay - a.pay) >= 1) t.push(a.pay < 1 ? `年収 ${fm(b.pay)}` : `年収 ${fm(a.pay)}→${fm(b.pay)}`);
  if (b.job !== a.job && b.job) t.push(`仕事：${b.job}`);
  if (b.happy !== a.happy) t.push(`幸福 ${sg(b.happy - a.happy)}${Math.round(b.happy - a.happy)}`);
  if (Math.abs(b.health - a.health) >= 1) t.push(`健康 ${sg(b.health - a.health)}${Math.round(b.health - a.health)}`);
  if (b.house !== a.house && b.house === 'own') t.push('🏠 持ち家に');
  if (b.married && !a.married) t.push('💍 結婚');
  if (b.kids > a.kids) t.push('👶 子ども+' + (b.kids - a.kids));
  return t.join('・');
}
// ルーレットの大きな結果をアルバムへ（お金・幸福の変化、まれな結果、大逆転）
function albumBig(p, n, o, s0) {
  const d = netWorth(p) - s0.nw, dh = p.happy - s0.happy;
  if ((p.album || []).length > s0.al) return;   // イベント側で記録ずみ
  const rare = o.p < 10 && o.tone !== 'neutral', cb = n.cat === 'comeback' && o.tone === 'good';
  if (!(Math.abs(d) >= 300 || Math.abs(dh) >= 3 || rare || cb)) return;
  if (o.tone === 'neutral' && Math.abs(d) < 300) return;
  const imp = Math.abs(d) / 100 + Math.abs(dh) * .6 + (o.tone !== 'neutral' ? 2 : 0) + (rare ? 2 : 0) + (cb ? 3 : 0);
  const icon = o.tone === 'good' ? (cb ? '⚡' : '🎉') : o.tone === 'bad' ? '💥' : (n.icon || '📌');
  H.album(p, icon, `${n.title.replace(/^\d+代の/, '')}：${o.label}${Math.abs(d) >= 1 ? `（${d > 0 ? '+' : ''}${fm(d)}）` : ''}`, imp);
}
function showFlash(p, head, a) {
  const t = diffText(a, snap(p)); if (!t) return;
  G.flash = { k: (G.flash ? G.flash.k : 0) + 1, pid: p.id, name: p.name, t: `${head} → ${t}` };
  UI.toast(`${p.name}：${G.flash.t}`);
}
function choose(seq, i) {
  const n = G.node; if (!n || n.np !== 'choose' || seq !== G.seq) return;
  const c = n.choice[i]; if (!c || c.off) return;
  const p = actorOf(n);
  if (p && !n.secret) plog(p, `${n.title} → ${c.label}`);
  n.np = 'done';
  const s0 = snap(p);
  pushMore(c.go ? c.go() : null, p);
  if (p && !n.secret) { showFlash(p, c.label, s0); const d = netWorth(p) - s0.nw; if (Math.abs(d) >= 500) H.album(p, n.icon || '🧭', `${n.title.replace(/^\d+代の/, '')}：${c.label}（${d > 0 ? '+' : ''}${fm(d)}）`, Math.abs(d) / 100 + 1); }
  UI.renderStrip(); nextNode();
}
function nodeNext(seq) {
  const n = G.node; if (!n || seq !== G.seq) return;
  if (n.np === 'info') { n.np = 'done'; pushMore(n.fx ? n.fx() : null, actorOf(n)); UI.renderStrip(); return nextNode(); }
  if (n.np === 'result') { n.np = 'done'; return nextNode(); }
}
function cpuChoice(n, p) {
  // かんたんな考え方：成功率の高い・お金が減らない選択肢を少しだけ好む
  const opts = n.choice.map((c, i) => ({ c, i })).filter(x => !x.c.off);
  if (opts.some(x => x.c.w != null)) {   // 重みがあれば、実際の割合に近い選び方
    let tot = opts.reduce((s, x) => s + (x.c.w ?? 1), 0), r = rnd() * tot;
    for (const x of opts) { r -= x.c.w ?? 1; if (r <= 0) return x.i; }
    return opts[opts.length - 1].i;
  }
  const score = x => { const m = (x.c.sub || '').match(/(\d+)%/); return (m ? +m[1] : 50) + rnd() * 60 - (/-\d/.test(x.c.sub || '') ? 15 : 0); };
  opts.sort((a, b) => score(b) - score(a));
  return opts[0].i;
}
function useCardNow(pid, c) {
  const p = pById(pid); if (!p || !p.cards.includes(c) || !CARDS[c].now) return;
  if (G.phase !== 'roll' || curP().id !== pid) return;
  H.useCard(p, c);
  if (c === 'gym') H.health(p, 12);
  if (c === 'save') p.living += 10;
  if (c === 'insure') { p.insCancer = true; p.quakeIns = true; }
  plog(p, `カードを使った：${CARDS[c].n}`); UI.toast(`${p.name}：${CARDS[c].n}`);
  bump(); UI.render();
}

/* ─── 終了と得点 ─── */
// 秘密の目標を今の時点で満たしているか（ゲーム中の確認用）
function goalNow(p) { const g = GOALS[p.goal]; return !!(g && g.ok(Object.assign(p, { netWorth: netWorth(p) }), G.players)); }
function goalView(p) {
  const g = GOALS[p.goal]; if (!g) return { n: '', d: '', ok: false };
  const f = JD.GOAL_PROG && JD.GOAL_PROG[p.goal];
  let pr = null; try { pr = f ? f(Object.assign(Object.create(p), { netWorth: netWorth(p), ageNow: ageOf(p) }), G.players) : null; } catch (e) { pr = null; }
  const ok = goalNow(p);
  return { n: g.n, d: g.d, pts: g.pts || 15, ok, prog: pr ? pr.t : '', r: pr ? Math.max(0, Math.min(1, ok && !pr.keep ? 1 : pr.r)) : 0, hint: pr && (!ok || pr.keep) ? pr.h : '', keep: !!(pr && pr.keep) };
}
function scoreOf(p) {
  const nw = netWorth(p);
  const money = nw > 0 ? Math.round(12 * Math.log2(1 + nw / 1000)) : -Math.round(-nw / 1000 * 5);
  const life = Math.round(((p.lifespan || ageOf(p)) - 75) * .8);
  const goal = GOALS[p.goal] && GOALS[p.goal].ok(Object.assign(p, { netWorth: nw }), G.players) ? (GOALS[p.goal].pts || 15) : 0;
  return { nw, money, happy: p.happy, life, goal, pred: p.predPts, bonus: 0, total: money + p.happy + life + goal + p.predPts };
}
// ボーナス賞：ゲーム開始時にランダムで4つ選ばれ、最後に発表（各+10点）
const BONUS = [
  ['最長寿', p => p.lifespan || 0, v => `${v}歳`],
  ['いちばん幸せ', p => p.happy, v => `幸福${v}`],
  ['運命の予言者', p => p.predPts, v => `予想${v}点`],
  ['子だくさん', p => p.kids.length, v => `${v}人`],
  ['どん底からの逆転', p => p.lowNW == null ? 0 : netWorth(p) - p.lowNW, v => `+${fm(v)}`],
  ['苦労人', p => p.bad || 0, v => `悪い結果${v}回`],
  ['サイコロマスター', p => p.diceUsed || 0, v => `${v}回使用`],
  ['人気者', p => JD.st(p, 'charm') + JD.st(p, 'looks'), v => `美貌＋愛嬌${v}`],
  ['天才', p => JD.st(p, 'brain'), v => `頭脳${v}`],
  ['逆転の申し子', p => p.flags.zwin || 0, v => `大当たり${v}回`],
  ['転職の達人', p => p.flags.changes || 0, v => `${v}回`],
  ['健康長者', p => p.health, v => `健康${v}`],
];
function gameOver() {
  G.phase = 'over'; G.node = null;
  G.result = G.players.map(p => ({ p, s: scoreOf(p) }));
  G.awards = awards();
  G.awards.forEach(a => a.win.forEach(p => { const r = G.result.find(x => x.p === p); r.s.bonus += 10; r.s.total += 10; }));
  G.result.sort((a, b) => b.s.total - a.s.total);
  G.result.forEach(r => { r.rank = 1 + G.result.filter(x => x.s.total > r.s.total).length; });   // 同点は同じ順位
  G.awards = G.awards.map(a => ({ t: a.t, n: a.win.map(p => p.name).join('・'), v: a.v }));
  UI.store.del(SAVE_KEY);
  bump(); UI.renderOver(); UI.show('over'); UI.sync();
}
function awards() {
  const ps = G.players;
  return (G.bonusAw || [0, 1, 2, 3]).map(i => {
    const [t, f, fmt] = BONUS[i], v = ps.map(f), m = Math.max(...v);
    return { t: t + ' +10点', win: m > 0 ? ps.filter((p, k) => v[k] === m) : [], v: m > 0 ? fmt(m) : '該当なし' };
  });
}

/* ═════════ 保存（手番の切れ目だけ） ═════════ */
function save() {
  UI.store.set(SAVE_KEY, JSON.stringify({ v: 2, bonusAw: G.bonusAw, bonusPub: G.bonusPub, predN: G.predN, cfg: G.cfg, players: G.players.map(p => Object.assign({}, p, { remote: p.remote })), cur: G.cur, round: G.round, turns: G.turns, log: G.log }));
}
function loadSave() { try { return JSON.parse(UI.store.get(SAVE_KEY) || 'null'); } catch (e) { return null; } }
function resume() {
  const d = loadSave(); if (!d) return;
  Object.assign(cfg, d.cfg); JD.buildBoard(cfg.len || 'normal');
  G = { bonusAw: d.bonusAw, players: d.players.map(p => newPlayer(p)), cur: d.cur, round: d.round, turns: d.turns, phase: 'roll', queue: [], node: null, np: '', seq: 1, log: d.log || [], dice: 0, preds: {}, cfg: d.cfg, begun: true, predN: d.predN || {}, bonusPub: d.bonusPub };
  UI.show('game'); UI.renderBoard(); startTurn();
  UI.ptEnsure();
}


function statusOf(p) {
  const parts = [];
  const a = ageOf(p);
  if (isChild(p)) { parts.push(a < 6 ? '未就学' : a < 12 ? '小学生' : a < 15 ? '中学生' : '高校生'); if (p.kid && p.kid.pref) parts.push(p.kid.pref.replace(/[都府県]$/, '')); }
  else parts.push(p.student ? (p.edu ? EDU[p.edu].n + 'の学生' : '高校3年生') : p.retired ? '年金生活' : JOBS[p.job]?.n || '');
  if (p.married) parts.push('既婚'); if (p.kids.length) parts.push(`子${p.kids.length}`);
  if (p.house === 'own') parts.push('持ち家');
  return parts.filter(Boolean).join('・');
}

// 次の止まるマス（10年のまとめ・定年・ゴール）まで何マスか
function toStop(p) { let pos = p.pos, k = 0; while (k < 60) { const nx = JD.nextOf(pos, p); if (nx === pos) return k; pos = nx; k++; if (KIND[BOARD[pos].k].stop) return k; } return k; }
const pickTargets = p => [1, 2, 3, 4, 5, 6].map(k => { const b = BOARD[landAt(p, k)]; return { k, icon: KIND[b.k].icon, n: KIND[b.k].n }; });

// E01：全画面の大ルーレットは「重要」「人生の転機」だけ。日常の小さな抽選はカードの中のルーレットだけにする
function bigOf(n) {
  if (!n.out) return false;
  if (/^(comeback|disaster|decade|birth|edu)$/.test(n.cat || '')) return true;
  const txt = n.title + ' ' + n.out.map(o => o.label + ' ' + (o.desc || '')).join(' ');
  if (/結婚|離婚|ゴール|亡く|幕が下り|力尽き|がん|脳卒中|独立|起業|内定|合格|転職|昇進|相続|宝くじ|億|カフェ|共同|授か|生まれ/.test(txt)) return true;
  if (n.out.some(o => ((o.desc || '') + o.label).match(/\d[\d,]*万円/g)?.some(x => +x.replace(/[^\d]/g, '') >= 100))) return true;
  return n.out.some(o => o.p > 0 && o.p < 5);
}
function nodeView(n, viewer) {
  const a = actorOf(n);
  const hide = !!(n.secret && a && viewer !== a.id);   // 秘密の目標などは、本人の画面だけに選択肢を出す
  return {
    seq: G.seq, eid: n.eid || 0, cat: n.cat, icon: n.icon, title: n.title, text: n.text || '', mods: n.mods || [], np: n.np,
    src: (n.src || []).map(k => SRC[k]).filter(Boolean).map(s => ({ t: s.t, u: s.u })),
    choice: n.choice ? n.choice.map(c => hide ? { label: '？？？', sub: '', off: true } : { label: c.label, sub: c.sub || '', off: !!c.off }) : null, secret: !!n.secret,
    out: n.out ? n.out.map(o => ({ p: o.p, label: o.label, desc: o.desc || '', tone: o.tone || 'neutral' })) : null,
    result: n.np === 'spinning' || n.np === 'result' ? n.result : null, spinPos: n.spinPos || 0,
    actor: a ? { id: a.id, name: a.name, img: a.img, col: COLORS[G.players.indexOf(a)] } : null,
    vote: !!n.vote, voted: n.vote ? n.predictors.filter(id => G.preds[id] != null).map(id => pById(id)?.name || '') : null,
    preds: n.vote ? [] : Object.entries(G.preds).map(([pid, k]) => { const q = pById(pid); return { name: q.name, k, col: COLORS[G.players.indexOf(q)] }; }),
    predictors: n.predictors || [], deadline: n.deadline || 0, hits: n.hits || [], delta: n.np === 'result' ? n.delta || '' : '',
    duo: n.duo ? n.duo.map(d => { const q = pById(d.id); return q ? { name: q.name, img: pimg(q), col: COLORS[G.players.indexOf(q)], role: d.role } : null; }).filter(Boolean) : null,
    wallet: n.choice && a && !n.secret ? (() => { const f = flowOf(a); return { cash: Math.round(a.cash), spare: Math.round(f.inc - f.out - f.save) }; })() : null,
    big: bigOf(n), wheels: n.wheels || null, card: n.card || null, img: JD.imgFor(n) || '', portrait: n.portrait || '', stats: n.stats || null,
  };
}

function bump() { if (G) G.seq++; }

function ptView(c) {
  const me = G.players.findIndex(p => p.remote === c.token), p = G.players[me];
  const n = G.node, a = n && actorOf(n);
  const f = flowOf(p);
  return {
    seq: G.seq, phase: G.phase, round: G.round, cur: G.cur, me, dice: G.dice, faces: G.faces || [], len: G.cfg.len || 'normal', die: G.die || 'd6', zoro: !!G.zoro,
    players: G.players.map((q, k) => ({ id: q.id, name: q.name, img: pimg(q), sex: q.sex, col: COLORS[k], age: ageInt(q), pos: q.pos, nw: netWorth(q), happy: q.happy, pay: salaryOf(q), health: q.health, score: Math.round(quickScore(q) * 10) / 10, st: statusOf(q), fin: q.finished, alive: q.alive, life: q.lifespan, cpu: q.cpu })),
    my: { salary: salaryOf(p), inc: f.inc, out: f.out, cash: p.cash, invest: p.invest, yearly: p.yearly, debt: p.debt, loan: p.loan.left, health: p.health, happy: p.happy, smoke: p.smoke, insC: p.insCancer, insQ: p.quakeIns,
      stats: p.stats ? JD.statView(p) : null, life: JD.lifeView(p, H), dice: diceOpts(p).map(k => ({ k, n: JD.DICE[k].n, d: JD.DICE[k].d, icon: JD.DICE[k].icon })),
      cards: p.cards.map(k => ({ k, n: CARDS[k].n, d: CARDS[k].d, icon: CARDS[k].icon, now: !!CARDS[k].now })), goal: goalView(p), log: p.log.slice(-12), skip: p.skip },
    focus: curP().pos,
    ev: n && n.np !== 'done' ? nodeView(n, p.id) : null, flash: G.flash || null, toStop: toStop(p), party: G.cfg.len === 'party',
    canRoll: G.phase === 'roll' && curP() === p, canPick: G.phase === 'pick' && curP() === p, picks: G.phase === 'pick' && curP() === p ? pickTargets(p) : null, canGo: G.phase === 'rolled' && curP() === p && p.cards.includes('reroll'),
    canChoose: !!(n && n.np === 'choose' && a === p), canNext: !!(n && (n.np === 'info' || n.np === 'result') && a === p),
    canPredict: !!(n && n.np === 'predict' && n.predictors.includes(p.id)), myPred: G.preds[p.id] ?? null,
    log: G.log.slice(0, 8),
  };
}

// 人生アルバム：はじめ・いちばんの思い出（共同企画など）・終わりの3枚
// 人生アルバム：人生の分かれ道・いちばんの大事件・人との思い出・終わり（大事件を優先。「何もなし」は選ばない）
function albumOf(p) {
  const al = (p.album || []).slice(); if (!al.length) return [];
  const gok = GOALS[p.goal] && GOALS[p.goal].ok(Object.assign(p, { netWorth: netWorth(p) }), G.players);
  const last = { a: p.lifespan || ageInt(p), icon: p.alive ? '🏁' : '🕊️', t: (p.alive ? `${p.lifespan || ageInt(p)}歳まで元気に生きた` : `${p.lifespan}歳で人生を終えた`) + (gok ? `（🎯 ${GOALS[p.goal].n}を達成）` : '') };
  const calm = x => /なし|変わらず|特に|いつもどおり|平穏/.test(x.t);
  const turn = al.find(x => x.icon === '🧭') || al[0];
  const rest = al.filter(x => x !== turn && x !== al[0] && !calm(x));
  const big = rest.filter(x => x.kind !== 'people').sort((a, b) => (b.imp ?? 1) - (a.imp ?? 1))[0];
  const ppl = rest.filter(x => x.kind === 'people' && x !== big).sort((a, b) => (b.imp ?? 1) - (a.imp ?? 1))[0];
  const mids = [big, ppl].filter(Boolean).sort((a, b) => a.a - b.a);
  if (!mids.length) { const m = al.find(x => x !== turn && !calm(x)); if (m) mids.push(m); }
  return [turn].concat(mids, [last]);
}
// 「勝敗を分けたもの」（Unity の結果画面用。ブラウザは card.js の decideLine と同じ文）
function decideOf() {
  const r = G.result || []; if (r.length < 2) return '';
  const a = r[0], b = r[1], d = a.s.total - b.s.total;
  if (d === 0) return `🤝 ${a.p.name}と${b.p.name}は${a.s.total}点で同点！`;
  const K = [['money', 'お金'], ['happy', '幸福'], ['life', '寿命'], ['goal', '秘密の目標'], ['pred', '予想'], ['bonus', 'ボーナス賞']];
  const df = K.map(([k, n]) => [n, (a.s[k] || 0) - (b.s[k] || 0)]);
  const plus = df.filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]), minus = df.filter(x => x[1] < 0).sort((x, y) => x[1] - y[1]);
  let t = `🏆 勝敗を分けたもの：${a.p.name}は${plus.slice(0, 2).map(x => `${x[0]}（+${x[1]}点）`).join('と') || '点の合計'}で${b.p.name}を上回った。`;
  t += minus.length ? `${b.p.name}も${minus[0][0]}で${-minus[0][1]}点追い上げたが、${d}点差で${a.p.name}の勝ち。` : `${d}点差で逃げ切り。`;
  return t;
}
function overMsg() {
  return { t: 'over', rows: G.result.map(r => ({ name: r.p.name, img: pimg(r.p), sex: r.p.sex, col: COLORS[G.players.indexOf(r.p)], s: r.s, life: r.p.lifespan, alive: r.p.alive, st: statusOf(r.p), goal: (GOALS[r.p.goal] || { n: '（未選択）' }).n, goalD: (GOALS[r.p.goal] || { d: '' }).d, log: r.p.log, rank: r.rank || 1, album: albumOf(r.p) })), awards: G.awards, party: G.cfg.len === 'party', decide: decideOf() };
}

const JC = {
  UI, setRng(f) { rng = f; },
  get G() { return G; }, set G(v) { G = v; },
  bigOf, AVATARS, AV_EMO, BONUS, COLORS, CPU_NAMES, H, MAX, SAVE_KEY, actorOf, advanceCur, afterEvents, ageInt, ageOf, albumOf, awards, bump, cfg, choose, cpuChoice, cpuDie, cpuPick, cpuPredict, curP, diceOpts, doRoll, endPredict, endTurn, flowOf, gameOver, gauss, gifts, goMove, goalNow, goalView, later, isChild, land, landAt, loadSave, netWorth, newPlayer, nextNode, nodeNext, nodeView, overMsg, pById, passYears, pensionOf, pickNum, pickTargets, pimg, plog, predict, predictorsFor, prepNode, ptView, pushMore, quickScore, reroll, resolve, resume, rnd, rollFaces, salaryOf, save, scoreOf, sexEmo, showRoll, spin, startGame, startTurn, statusOf, tagN, takeHome, toStop, useCardNow, workAfterBirth,
};
root.JC = JC;
})();
