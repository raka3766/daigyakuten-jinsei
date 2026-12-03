/* 大逆転人生 — 能力ステータス・サイコロ屋・逆転チャンス・追加イベント
   ・能力は6つ（頭脳・運動・美貌・愛嬌・運・根性。1〜10、平均5）。生まれたときに運で決まり、成長マスや出来事で変わる
   ・ルーレットの「よい結果」「悪い結果」の確率が、関係する能力で上下する（統計の確率に、その人らしさを足す）
   ・逆転チャンス（⚡）は順位が低いほど大当たりしやすい。ここはゲームならではの要素
   data.js・kids.js のあとに読み込む */
(function () {
'use strict';
const JD = window.JD;
const { fm, JOBS, DICE, DICE_SHOP, FAMILY } = JD;
const pct = x => Math.max(0, Math.min(100, x));
const r1 = x => Math.round(x * 10) / 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pick = (arr, H) => arr[Math.floor(H.rnd() * arr.length)];

Object.assign(JD.SRC, {
  harass: { t: '厚生労働省「職場のハラスメントに関する実態調査」（2023年度）', u: '' },
  matchapp: { t: 'こども家庭庁「若者のライフデザインや出会いに関する意識調査」（2023年度）', u: '' },
  koshien: { t: '日本高等学校野球連盟「部員数統計」・日本野球機構「ドラフト会議」', u: '' },
  seiho: { t: '厚生労働省「被保護者調査」', u: 'https://www.mhlw.go.jp/toukei/list/74-16.html' },
  iju: { t: '内閣府 地方創生推進室「移住支援金」', u: '' },
  nenga: { t: '日本郵便「お年玉付郵便はがき」', u: '' },
  ishitsu: { t: '警視庁「遺失物取扱状況」', u: '' },
  kakei: JD.SRC.kakei || { t: '総務省「家計調査」', u: '' },
});

/* ───────── 能力ステータス ───────── */
const STATS = {
  brain: { n: '頭脳', icon: '🧠' }, sport: { n: '運動', icon: '💪' }, looks: { n: '美貌', icon: '✨' },
  charm: { n: '愛嬌', icon: '😊' }, luck: { n: '運', icon: '🍀' }, grit: { n: '根性', icon: '🔥' },
};
const SK = Object.keys(STATS);
const st = (p, k) => (p && p.stats && p.stats[k]) || 5;
function statUp(p, k, dv, H, quiet) {
  if (!p.stats) return;
  const v0 = p.stats[k], v = clamp(v0 + dv, 1, 10);
  p.stats[k] = v;
  if (v !== v0 && !quiet && H) H.log(p, `${STATS[k].icon}${STATS[k].n} ${v0}→${v}`);
  return v - v0;
}
const statLine = p => SK.map(k => `${STATS[k].icon}${st(p, k)}`).join(' ');
const statView = p => SK.map(k => ({ k, n: STATS[k].n, icon: STATS[k].icon, v: st(p, k) }));
const topStat = (p, H) => { let best = -1, ks = []; SK.forEach(k => { const v = st(p, k); if (v > best) { best = v; ks = [k]; } else if (v === best) ks.push(k); }); return pick(ks, H); };

// 生まれ持ったもの（0歳）。正規分布（平均5・ばらつき1.8）を1〜10に丸める
function nStats(p, H) {
  const roll = () => clamp(Math.round(5 + 1.8 * H.gauss()), 1, 10);
  p.stats = {}; SK.forEach(k => { p.stats[k] = roll(); });
  if (p.kid && p.kid.lbw) p.stats.sport = Math.max(1, p.stats.sport - 1);
  if (p.kid && p.kid.early) p.stats.sport = Math.max(1, p.stats.sport - 1);
  // 子ども時代の学力・運動（偏差値）の出発点にする
  if (p.kid) { p.kid.acad += (p.stats.brain - 5) * 1.2; p.kid.sport += (p.stats.sport - 5) * 1.2; }
  const hi = SK.filter(k => p.stats[k] >= 8).map(k => STATS[k].n), lo = SK.filter(k => p.stats[k] <= 2).map(k => STATS[k].n);
  if (p.stats.luck >= 8) giveDie(p, 'gold', H, true);
  return { cat: 'birth', icon: '🌟', title: '0歳：生まれ持ったもの', src: ['game'], info: true, img: 'ev/x_stats', stats: statView(p),
    text: `6つの能力（1〜10・平均5）が運で決まりました。${hi.length ? `とくに「${hi.join('・')}」に恵まれた。` : ''}${lo.length ? `「${lo.join('・')}」は苦手。` : ''}能力は、関係するできごとの「よい結果・悪い結果」の出やすさを変えます。成長マス🌱でのばせます。${p.stats.luck >= 8 ? '運が強いので、黄金のサイコロを持って生まれた！' : ''}（能力はゲームならではの要素です）` };
}

// できごとのカテゴリーごとに、関係する能力と重み
const CAT_STATS = {
  love: [['looks', 1], ['charm', 1]], family: [['charm', 1], ['grit', .4]], work: [['brain', 1], ['grit', .6], ['charm', .5]],
  edu: [['brain', 1], ['grit', .5]], health: [['sport', 1], ['grit', .3]], money: [['luck', .8], ['brain', .5]],
  chance: [['luck', .7], ['brain', .5]], life: [['luck', .8], ['charm', .4]], disaster: [['luck', 1]], comeback: [['luck', 1]],
  goal: [['sport', .7], ['grit', .5]],
};
const TITLE_STATS = [[/生き抜/, [['sport', 1], ['grit', .5]], .035], [/の健康/, [['sport', 1], ['grit', .4]], .04], [/結婚|出会い/, [['looks', 1], ['charm', 1.2]], .06], [/夫婦/, [['charm', 1], ['grit', .5]], .05]];
function applyStats(n, p) {
  if (!p || !p.stats || !n || !n.out || n.statDone || n.stat === false) return;
  n.statDone = true;
  let spec = n.stat, pow = n.statPow;
  if (!spec) for (const [re, sp, pw] of TITLE_STATS) if (re.test(n.title || '')) { spec = sp; pow = pow ?? pw; break; }
  spec = spec || CAT_STATS[n.cat]; if (!spec) return;
  const goods = n.out.filter(o => o.tone === 'good' && o.p > 0), bads = n.out.filter(o => o.tone === 'bad' && o.p > 0);
  if (!goods.length && !bads.length) return;
  let z = 0, w = 0; spec.forEach(([k, wt]) => { z += (st(p, k) - 5) * wt; w += wt; }); z /= w;
  const f = Math.exp((pow ?? .06) * z);
  if (Math.abs(f - 1) < .015) return;
  const tot0 = n.out.reduce((s, o) => s + (+o.p || 0), 0);
  goods.forEach(o => o.p *= f); bads.forEach(o => o.p /= f);
  // ふつうの結果で合計をそろえる（ふつうがなければ全体を縮める）
  const neu = n.out.filter(o => o.tone !== 'good' && o.tone !== 'bad' && o.p > 0);
  const tot1 = n.out.reduce((s, o) => s + (+o.p || 0), 0);
  if (neu.length) { const nt = neu.reduce((s, o) => s + o.p, 0), want = nt + (tot0 - tot1); if (want > 0) neu.forEach(o => o.p *= want / nt); }
  const names = spec.filter(([, wt]) => wt >= .5).map(([k]) => `${STATS[k].icon}${STATS[k].n}${st(p, k)}`).join('・');
  n.mods = (n.mods || []).concat([`${names}：${f > 1 ? 'よい結果' : '悪い結果'}が出やすい（×${(f > 1 ? f : 1 / f).toFixed(2)}）`]);
}
// 能力が年収に与える影響（ゲーム上の目安：頭脳 1点1.5%、美貌・愛嬌 1点1%）
const statPay = p => p && p.stats ? 1 + .015 * (st(p, 'brain') - 5) + .01 * (st(p, 'looks') - 5) + .01 * (st(p, 'charm') - 5) : 1;

/* ───────── サイコロ ───────── */
function giveDie(p, id, H, quiet) {
  p.dice = p.dice || [];
  if (p.dice.length >= 3) p.dice.shift();
  p.dice.push(id);
  if (!quiet && H) H.log(p, `サイコロ：${DICE[id].n}`);
}
function shopPick(H, not) {
  const items = DICE_SHOP.filter(([k]) => k !== not);
  const tot = items.reduce((s, x) => s + x[1], 0); let r = H.rnd() * tot;
  for (const [k, w] of items) { r -= w; if (r <= 0) return k; }
  return items[0][0];
}
function evShop(p, H) {
  const a = H.age(p), d1 = shopPick(H), d2 = shopPick(H, d1);
  const kid = a < 18;
  return { cat: 'chance', icon: '🎲', title: kid ? 'ふしぎなサイコロ屋さん' : 'サイコロ屋', src: ['game'], img: 'ev/x_dice', stat: false,
    text: `好きなサイコロを1つもらえます（手持ちは3個まで。使うとなくなる）。大きいサイコロは早く進める＝その間のマスを飛ばす。小さいサイコロはじっくり。えらべるサイコロで⚡逆転チャンスを狙うのも手。いま：${(p.dice || []).map(k => DICE[k].n).join('・') || 'なし'}`,
    choice: [
      { label: `${DICE[d1].icon} ${DICE[d1].n}`, sub: DICE[d1].d, w: 3, go: () => { giveDie(p, d1, H); return null; } },
      { label: `${DICE[d2].icon} ${DICE[d2].n}`, sub: DICE[d2].d, w: 3, go: () => { giveDie(p, d2, H); return null; } },
      kid ? { label: 'お菓子をもらう', sub: '幸福 +1', w: 1, go: () => { H.happy(p, 1); return null; } }
          : { label: 'お金にかえる', sub: '+10万円', w: 1, go: () => { H.money(p, 10, 'サイコロを売った'); return null; } },
    ] };
}

/* ───────── 成長マス（🌱） ───────── */
const GROW_KID = [
  { k: 'brain', label: '勉強をがんばる', sub: '頭脳 +1', fx: () => {} },
  { k: 'sport', label: '部活・外遊びに熱中', sub: '運動 +1・健康 +2', fx: (p, H) => { p.kid.sport += 2; H.health(p, 2); } },
  { k: 'looks', label: 'おしゃれに目覚める', sub: '美貌 +1', fx: () => {} },
  { k: 'charm', label: '友だちと遊びまくる', sub: '愛嬌 +1・幸福 +1', fx: (p, H) => H.happy(p, 1) },
  { k: 'luck', label: '神社でお願いする', sub: '運 +1（50%）', luck: true, fx: () => {} },
  { k: 'grit', label: '苦手なことに挑戦', sub: '根性 +1', fx: () => {} },
];
const GROW_ADULT = [
  { k: 'brain', label: '資格・語学の勉強', sub: '頭脳 +1・-10万円', fx: (p, H) => H.money(p, -10, '勉強代') },
  { k: 'sport', label: 'ジムに通う', sub: '運動 +1・健康 +3・-10万円', fx: (p, H) => { H.money(p, -10, 'ジム'); H.health(p, 3); } },
  { k: 'looks', label: '美容・ファッションに投資', sub: '美貌 +1・-20万円', fx: (p, H) => H.money(p, -20, '美容') },
  { k: 'charm', label: '人脈づくり・飲み会', sub: '愛嬌 +1・-5万円', fx: (p, H) => H.money(p, -5, '交際費') },
  { k: 'luck', label: 'パワースポット巡り', sub: '運 +1（50%）・-5万円', luck: true, fx: (p, H) => H.money(p, -5, '旅費') },
  { k: 'grit', label: 'フルマラソンに挑戦', sub: '根性 +1・健康 +2', fx: (p, H) => H.health(p, 2) },
];
const GROW_IMG = { brain: 'x_study', sport: 'x_gym', looks: 'x_beauty', charm: 'x_party', luck: 'x_shrine', grit: 'x_marathon' };
const GROW_KID_IMG = { brain: 'x_kidstudy', sport: 'x_kidplay', looks: 'x_kidfashion', charm: 'x_kidplay', luck: 'x_shrine', grit: 'x_kidchallenge' };
function evGrow(p, H) {
  const a = H.age(p), kid = a < 18, pool = (kid ? GROW_KID : GROW_ADULT).slice();
  const opts = [];
  while (opts.length < 3 && pool.length) opts.push(pool.splice(Math.floor(H.rnd() * pool.length), 1)[0]);
  const old = a >= 60;
  const lead = opts[0].k;
  return { cat: 'edu', icon: '🌱', title: kid ? '成長のチャンス' : old ? '生涯学習のチャンス' : '自分みがき', src: ['game'], img: 'ev/' + (kid ? GROW_KID_IMG : GROW_IMG)[lead], stat: false,
    text: (kid ? '子どもの力は、学び・遊び・人づきあいの中で育ちます。' : old ? '60代からでも筋力や記憶力は鍛えると伸びることがわかっています。' : '社会人になっても、学び直しや運動で自分をのばせます。') + `どれかひとつ選んでください。いま：${statLine(p)}`,
    choice: opts.map(o => ({ label: `${STATS[o.k].icon} ${o.label}`, sub: o.sub + (st(p, o.k) >= 10 ? '（すでに最大）' : ''), w: 11 - st(p, o.k),
      go: () => {
        o.fx(p, H);
        if (o.luck) return { cat: 'chance', icon: '⛩️', title: 'お願いは届く？', src: ['game'], img: 'ev/x_shrine', stat: false,
          out: [{ p: 50, label: '運気アップ！', desc: '運 +1', tone: 'good', fx: () => statUp(p, 'luck', 1, H) }, { p: 50, label: '気持ちがすっきり', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) }] };
        statUp(p, o.k, 1, H); return null;
      } })) };
}

/* ───────── 順位（逆転チャンスで使う） ───────── */
// H.rankOf(p) → {rank, n, rr:0(1位)〜1(最下位), top, last}
const rrOf = (p, H) => (H.rankOf ? H.rankOf(p) : { rank: 1, n: 1, rr: .5, top: p, last: p });
const rankTxt = R => R.n > 1 ? `いま${R.n}人中${R.rank}位。順位が低いほど大当たりしやすい。` : '';

/* ───────── 逆転チャンス（⚡）：ゲームならではの大逆転 ───────── */
const Z = {
  roulette(p, H) {
    const R = rrOf(p, H), rr = R.rr;
    const gap = R.top && R.top !== p ? Math.max(0, H.nw(R.top) - H.nw(p)) : 0;
    const big = Math.round(clamp(gap * .35, 800, 6000));
    return { cat: 'comeback', icon: '🎡', title: '人生大逆転ルーレット', src: ['game'], img: 'ev/z_roulette', mods: [rankTxt(R)].filter(Boolean),
      text: '人生、何が起こるかわからない！ ゲームならではの大逆転のチャンス。1位との差が大きいほど、大当たりの額も大きくなります。',
      out: [
        { p: 6 + 30 * rr, label: `大当たり！ +${fm(big)}`, desc: '人生がひっくり返った！', tone: 'good', fx: () => { H.money(p, big, '大逆転ルーレット'); H.happy(p, 5); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
        { p: 28, label: '当たり +200万円', desc: '', tone: 'good', fx: () => H.money(p, 200, '逆転ルーレット') },
        { p: 24, label: '才能が開花', desc: 'いちばん低い能力 +2', tone: 'good', fx: () => { const k = SK.slice().sort((a, b) => st(p, a) - st(p, b))[0]; statUp(p, k, 2, H); } },
        { p: 10 + 22 * (1 - rr), label: 'ねたまれた…', desc: '最下位の人に50万円わたす', tone: 'bad', fx: () => { const L = R.last; if (L && L !== p) { H.money(p, -50, 'ねたまれた'); H.money(L, 50, `${p.name}さんから`); } else H.happy(p, -1); } },
      ] };
  },
  buzz(p, H) {
    const R = rrOf(p, H), rr = R.rr;
    return { cat: 'comeback', icon: '📱', title: 'SNSに投稿した動画が…', src: ['game'], img: 'ev/z_buzz', stat: [['charm', 1], ['looks', .8], ['luck', .6]], statPow: .09, mods: [rankTxt(R)].filter(Boolean),
      text: '何気ない投稿が、ある日とつぜん何百万回も再生されることがあります。',
      out: [
        { p: 3 + 9 * rr, label: '大バズり！企業案件が殺到', desc: '+800万円・愛嬌 +1', tone: 'good', fx: () => { H.money(p, 800, '企業案件'); statUp(p, 'charm', 1, H); H.happy(p, 4); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
        { p: 25, label: 'ちょっとバズった', desc: '+30万円', tone: 'good', fx: () => { H.money(p, 30, '広告収入'); H.happy(p, 2); } },
        { p: 55, label: 'いつもどおり', desc: '', tone: 'neutral' },
        { p: 10, label: '炎上した…', desc: '幸福 -3・愛嬌 -1', tone: 'bad', fx: () => { H.happy(p, -3); statUp(p, 'charm', -1, H); } },
      ] };
  },
  kura(p, H) {
    const R = rrOf(p, H), rr = R.rr;
    return { cat: 'comeback', icon: '🏺', title: '実家の蔵から古いつぼが出てきた', src: ['game'], img: 'ev/z_treasure', mods: [rankTxt(R)].filter(Boolean),
      text: '専門家に鑑定してもらうことに。本物なら一気に大金持ち？',
      out: [
        { p: 4 + 14 * rr, label: '本物の名品！', desc: '+1500万円', tone: 'good', fx: () => { H.money(p, 1500, '骨董品'); H.happy(p, 4); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
        { p: 25, label: 'そこそこの値打ち', desc: '+50万円', tone: 'good', fx: () => H.money(p, 50, '骨董品') },
        { p: 71, label: 'よくできたニセモノ', desc: '', tone: 'neutral', fx: () => H.happy(p, 1) },
      ] };
  },
  robin(p, H) {
    const R = rrOf(p, H), top = R.top;
    if (!top || top === p || R.n < 2) return Z.noblesse(p, H);
    const amt = Math.round(clamp(Math.max(0, top.cash) * .1, 30, 3000));
    return { cat: 'comeback', icon: '🎁', title: `${top.name}さんの気まぐれ`, src: ['game'], img: 'ev/z_robin', stat: [['charm', 1], ['luck', .7]], statPow: .08, mods: [rankTxt(R)].filter(Boolean),
      text: `いちばん順調な${top.name}さんが、なぜか太っ腹な気分に。お金を分けてもらえるかも？（ほかのプレイヤーにも関わる、ゲームならではのマス）`,
      out: [
        { p: 25 + 45 * R.rr, label: `${fm(amt)}もらえた！`, desc: `${top.name}さんの現金の1割`, tone: 'good', fx: () => { H.money(top, -amt, `${p.name}さんに分けた`); H.money(p, amt, `${top.name}さんから`); H.happy(top, 1); } },
        { p: 40, label: 'ごちそうしてもらった', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) },
        { p: 15, label: '気が変わったらしい', desc: '', tone: 'bad' },
      ] };
  },
  noblesse(p, H) {
    const R = rrOf(p, H), last = R.last;
    if (!last || last === p) return Z.kura(p, H);
    const amt = Math.round(clamp(Math.max(0, p.cash) * .1, 30, 3000));
    return { cat: 'comeback', icon: '🤲', title: 'あなたはいま絶好調', src: ['game'], img: 'ev/z_robin',
      text: `いちばん順調なあなた。苦労している${last.name}さんに手をさしのべますか？ 寄付は幸福度につながるという研究もあります。`,
      choice: [
        { label: `${last.name}さんに${fm(amt)}あげる`, sub: '幸福 +5', w: 1, go: () => { H.money(p, -amt, `${last.name}さんに寄付`); H.money(last, amt, `${p.name}さんから`); H.happy(p, 5); return null; } },
        { label: 'やめておく', sub: '幸福 -1', w: 2, go: () => { H.happy(p, -1); return null; } },
      ] };
  },
  scout(p, H) {
    const R = rrOf(p, H), a = H.age(p);
    if (a >= 35) return Z.invent(p, H);
    const q = 2 + 6 * R.rr + Math.max(0, st(p, 'looks') - 6) * 1.5 + Math.max(0, st(p, 'sport') - 6) * 1.5 + (p.flags.childStar || p.flags.athlete ? 6 : 0);
    return { cat: 'comeback', icon: '🌟', title: 'スカウトされた！', src: ['koshien', 'game'], img: 'ev/z_scout', stat: [['looks', 1], ['sport', 1], ['charm', .7]], statPow: .08, mods: [rankTxt(R)].filter(Boolean),
      text: `街で芸能事務所に、あるいは試合でプロのスカウトに声をかけられた。プロ野球のドラフトで指名されるのは毎年約120人、高校の硬式野球部員は約13万人（目安）。成功すれば大金を稼げるが、続くかは別。`,
      out: [
        { p: q, label: 'プロ・芸能界デビュー！', desc: '芸能人・プロ選手に（年収が大きく変わる）', tone: 'good', fx: () => { H.setJob(p, 'star', true); H.happy(p, 6); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
        { p: 30, label: '副業でモデル・コーチ', desc: '年 +30万円', tone: 'good', fx: () => { p.side = (p.side || 0) + 30; H.happy(p, 2); } },
        { p: 70 - q, label: '丁重にお断り', desc: '', tone: 'neutral' },
      ] };
  },
  invent(p, H) {
    const R = rrOf(p, H);
    return { cat: 'comeback', icon: '💡', title: 'すごいアイデアを思いついた', src: ['game'], img: 'ev/z_invent', stat: [['brain', 1], ['grit', .6]], statPow: .09, mods: [rankTxt(R)].filter(Boolean),
      text: '日本の特許の出願は年30万件ほど。ほとんどはお金にならないが、まれに大ヒットが生まれます。',
      out: [
        { p: 3 + 10 * R.rr, label: '特許が大ヒット！', desc: '毎年 +200万円の収入', tone: 'good', fx: () => { p.side = (p.side || 0) + 200; H.happy(p, 5); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
        { p: 22, label: '会社で表彰された', desc: '+30万円・頭脳 +1', tone: 'good', fx: () => { H.money(p, 30, '報奨金'); statUp(p, 'brain', 1, H); } },
        { p: 75, label: '誰かがもう作っていた', desc: '', tone: 'neutral' },
      ] };
  },
  wish(p, H) {
    const R = rrOf(p, H), mul = 1 + 2 * R.rr;
    const low = SK.slice().sort((a, b) => st(p, a) - st(p, b))[0];
    return { cat: 'comeback', icon: '🌠', title: '流れ星に願いを', src: ['game'], img: 'ev/z_star', mods: [rankTxt(R)].filter(Boolean),
      text: '夜空に大きな流れ星。ひとつだけ願いがかなう（順位が低いほど、お金の願いが大きくかなう）。',
      choice: [
        { label: 'お金がほしい', sub: `+${fm(300 * mul)}`, w: 1 + R.rr * 2, go: () => { H.money(p, 300 * mul, '流れ星'); return null; } },
        { label: '健康でいたい', sub: '健康 +20', w: 1, go: () => { H.health(p, 20); return null; } },
        { label: `${STATS[low].n}をのばしたい`, sub: `${STATS[low].icon}${STATS[low].n} +2`, w: 1, go: () => { statUp(p, low, 2, H); return null; } },
        { label: 'しあわせになりたい', sub: '幸福 +6', w: 1, go: () => { H.happy(p, 6); return null; } },
      ] };
  },
  crypto(p, H) {
    const R = rrOf(p, H), liquid = Math.max(0, p.cash + p.invest), bet = Math.round(clamp(liquid * .3, 20, 3000));
    return { cat: 'comeback', icon: '🪙', title: '一発逆転の大勝負', src: ['game'], img: 'ev/z_crypto', stat: false, mods: [rankTxt(R)].filter(Boolean),
      text: `値動きの激しい新しいコインが話題に。手持ちの3割（${fm(bet)}）を賭けますか？ 4分の1で4倍、4分の3でゼロ（期待値はトントン。現実の投資ではおすすめしません）。`,
      choice: [
        { label: `${fm(bet)}を賭ける`, sub: '25%で4倍', w: .5 + R.rr * 2, go: () => ({ cat: 'comeback', icon: '🪙', title: 'コインの行方', src: ['game'], img: 'ev/z_crypto', stat: false,
          out: [{ p: 25, label: `4倍！ +${fm(bet * 3)}`, desc: '', tone: 'good', fx: () => { H.money(p, bet * 3, 'コイン'); H.happy(p, 3); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
                { p: 75, label: '紙くずに…', desc: `-${fm(bet)}`, tone: 'bad', fx: () => { H.money(p, -bet, 'コイン'); H.happy(p, -2); } }] }) },
        { label: '堅実にいく', sub: '', w: 2, go: () => null },
      ] };
  },
  inherit(p, H) {
    const R = rrOf(p, H);
    return { cat: 'comeback', icon: '📜', title: '知らない弁護士から手紙', src: ['game'], img: 'ev/z_inherit', mods: [rankTxt(R)].filter(Boolean),
      text: '会ったこともない遠い親戚の遺産について、とのこと。本当？ それとも…',
      out: [
        { p: 5 + 15 * R.rr, label: '本当に遺産が！', desc: '+2000万円', tone: 'good', fx: () => { H.money(p, 2000, '遠い親戚の遺産'); H.happy(p, 2); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
        { p: 20, label: '形見の品が届いた', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) },
        { p: 75 - 15 * R.rr, label: '詐欺の手紙だった（無視して正解）', desc: '', tone: 'neutral' },
      ] };
  },
  lucky(p, H) {
    const R = rrOf(p, H), d = shopPick(H);
    return { cat: 'comeback', icon: '🍀', title: 'なんだかツイてる日', src: ['game'], img: 'ev/z_lucky', mods: [rankTxt(R)].filter(Boolean),
      text: '朝から信号は全部青、くじも当たる。こんな日もある。',
      out: [
        { p: 30 + 30 * R.rr, label: `${DICE[d].n}と人生カード`, desc: '', tone: 'good', fx: () => { giveDie(p, d, H); H.drawCard(p); } },
        { p: 30, label: '人生カードを1枚', desc: '', tone: 'good', fx: () => H.drawCard(p) },
        { p: 40 - 30 * R.rr, label: '運 +1', desc: '', tone: 'neutral', fx: () => statUp(p, 'luck', 1, H) },
      ] };
  },
};
// 子ども時代の逆転チャンス
const ZK = {
  athlete(p, H) {
    const R = rrOf(p, H);
    return { cat: 'comeback', icon: '🏅', title: 'スポーツの才能を見出された？', src: ['koshien'], img: 'ev/k_athlete', stat: [['sport', 1], ['grit', .6]], statPow: .1, mods: [rankTxt(R)].filter(Boolean),
      text: '大会でコーチの目にとまるかも。強化選手やスポーツ推薦の道が開けることも。',
      out: [
        { p: 6 + 10 * R.rr, label: '強化選手に選ばれた！', desc: '運動 +2・スポーツ推薦の道', tone: 'good', fx: () => { statUp(p, 'sport', 2, H); p.flags.athlete = true; p.kid.sport += 5; H.happy(p, 3); } },
        { p: 30, label: '地区大会で活躍', desc: '運動 +1', tone: 'good', fx: () => statUp(p, 'sport', 1, H) },
        { p: 64 - 10 * R.rr, label: '楽しく参加できた', desc: '', tone: 'neutral', fx: () => H.happy(p, 1) },
      ] };
  },
  contest(p, H) {
    const R = rrOf(p, H);
    return { cat: 'comeback', icon: '🏆', title: 'コンクールに応募', src: ['game'], img: 'ev/k_contest', stat: [['brain', 1], ['grit', .8]], statPow: .1, mods: [rankTxt(R)].filter(Boolean),
      text: '作文・自由研究・絵のコンクール。全国で入賞すると、推薦入試の実績にもなります。',
      out: [
        { p: 5 + 10 * R.rr, label: '全国で入賞！', desc: '頭脳 +1・学力 +2・推薦に有利', tone: 'good', fx: () => { statUp(p, 'brain', 1, H); p.kid.acad += 2; p.flags.prize = true; H.happy(p, 3); } },
        { p: 30, label: '学校で表彰', desc: '根性 +1', tone: 'good', fx: () => statUp(p, 'grit', 1, H) },
        { p: 65 - 10 * R.rr, label: '参加賞', desc: '', tone: 'neutral' },
      ] };
  },
  childstar(p, H) {
    const R = rrOf(p, H);
    return { cat: 'comeback', icon: '📸', title: '子役・キッズモデルに誘われた', src: ['game'], img: 'ev/k_childstar', stat: [['looks', 1], ['charm', 1]], statPow: .1, mods: [rankTxt(R)].filter(Boolean),
      text: '家族で出かけた先で、事務所の人に声をかけられた。',
      out: [
        { p: 5 + 10 * R.rr, label: 'CMに出演！', desc: '美貌 +1・愛嬌 +1・将来スカウトされやすい', tone: 'good', fx: () => { statUp(p, 'looks', 1, H); statUp(p, 'charm', 1, H); p.flags.childStar = true; H.happy(p, 3); } },
        { p: 25, label: '雑誌に1回だけ載った', desc: '愛嬌 +1', tone: 'good', fx: () => statUp(p, 'charm', 1, H) },
        { p: 70 - 10 * R.rr, label: '親が断った', desc: '', tone: 'neutral' },
      ] };
  },
  parentup(p, H) {
    const R = rrOf(p, H), up = { low: 'mid', mid: 'upper', upper: 'rich' }[p.family];
    if (!up) return ZK.contest(p, H);
    return { cat: 'comeback', icon: '📈', title: '親の仕事に転機', src: ['game'], img: 'ev/k_parentup', stat: [['luck', 1]], mods: [rankTxt(R)].filter(Boolean),
      text: '親の転職や昇進で、家の暮らしが変わることがあります。家庭の豊かさは、塾・習い事・大学の学費に影響します。',
      out: [
        { p: 12 + 25 * R.rr, label: '家の収入がアップ！', desc: `${FAMILY[up].n}に`, tone: 'good', fx: () => { H.setFamily(p, up, true); H.happy(p, 2); H.log(p, `家庭が${FAMILY[up].n}に`); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
        { p: 60, label: 'いつもどおり', desc: '', tone: 'neutral' },
        { p: 28 - 25 * R.rr, label: '親が忙しくなった', desc: '幸福 -1', tone: 'bad', fx: () => H.happy(p, -1) },
      ] };
  },
  nenga(p, H) {
    return { cat: 'comeback', icon: '🧧', title: 'お年玉付き年賀はがき', src: ['nenga'], img: 'ev/k_nenga',
      text: '1等（現金30万円）は100万本に1本、3等（切手シート）は100本に2本ほど（目安）。もらった年賀状をチェック！',
      out: [
        { p: .0001 * 20, label: '1等 30万円！', desc: '', tone: 'good', fx: () => { H.money(p, 30, '年賀はがき'); H.happy(p, 5); } },
        { p: 2 * 20, label: '切手シート', desc: '運 +1', tone: 'good', fx: () => statUp(p, 'luck', 1, H) },
        { p: 100 - 40, label: 'はずれ', desc: '', tone: 'neutral' },
      ] };
  },
};
const Z_ADULT = ['roulette', 'roulette', 'buzz', 'kura', 'robin', 'scout', 'invent', 'wish', 'crypto', 'inherit', 'lucky'];
const Z_KID = ['athlete', 'contest', 'childstar', 'parentup', 'nenga', 'parentup'];
function evZ(p, H) {
  const a = H.age(p);
  if (a < 18) return ZK[pick(Z_KID, H)](p, H);
  const pool = a >= 65 ? ['roulette', 'wish', 'kura', 'inherit', 'robin', 'lucky', 'roulette'] : Z_ADULT;
  return Z[pick(pool, H)](p, H);
}

/* ───────── 定年のあとの「人生最後の大勝負」（ゲームならでは） ───────── */
function finalBet(p, H) {
  const R = rrOf(p, H), liquid = Math.max(0, p.cash + p.invest);
  if (liquid < 100) return null;
  const s1 = Math.round(liquid * .3), s2 = Math.round(liquid * .5);
  const res = (stake, win, mul) => ({ cat: 'comeback', icon: '🎰', title: '大勝負の結果', src: ['game'], img: 'ev/z_gamble', stat: false,
    out: [{ p: win, label: `${mul}倍！ +${fm(stake * (mul - 1))}`, desc: '大逆転！', tone: 'good', fx: () => { H.money(p, stake * (mul - 1), '人生最後の大勝負'); H.happy(p, 4); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
          { p: 100 - win, label: `負け… -${fm(stake)}`, desc: '', tone: 'bad', fx: () => { H.money(p, -stake, '人生最後の大勝負'); H.happy(p, -2); } }] });
  return { cat: 'comeback', icon: '🎰', title: '人生最後の大勝負', src: ['game'], img: 'ev/z_gamble', mods: [rankTxt(R)].filter(Boolean),
    text: 'ゲームならではの、最後の大逆転チャンス。手持ちの財産を賭けて勝負しますか？（どれも期待値はトントン）',
    choice: [
      { label: '堅実に守る', sub: '', w: 3 - 2 * R.rr, go: () => null },
      { label: `3割（${fm(s1)}）を賭ける`, sub: '50%で2倍', w: 1, go: () => res(s1, 50, 2) },
      { label: `5割（${fm(s2)}）を賭ける`, sub: '20%で5倍', w: .3 + 2.5 * R.rr, go: () => res(s2, 20, 5) },
    ] };
}

/* ───────── 追加のイベント（大人） ───────── */
const NW = {
  pitch(p, H) {
    return { cat: 'work', icon: '📊', title: '大事なプレゼン', src: ['game'], img: 'ev/n_pitch', stat: [['brain', 1], ['charm', 1]], statPow: .09,
      text: '会社の命運を左右する大きな商談。準備の質と、相手の心をつかむ力が試される。',
      out: [{ p: 30, label: '大成功！', desc: '年収 +8%', tone: 'good', fx: () => { H.payUp(p, 1.08); H.happy(p, 2); } },
            { p: 50, label: 'まずまず', desc: '', tone: 'neutral' },
            { p: 20, label: '大失敗', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) }] };
  },
  boss(p, H) {
    return { cat: 'work', icon: '👔', title: '新しい上司がやってきた', src: ['harass'], img: 'ev/n_boss', stat: [['luck', 1], ['charm', .6]],
      text: '過去3年間に職場でパワハラを受けたと答えた人は19.3%（2023年度調査）。上司との相性は運しだい。',
      out: [{ p: 30, label: '尊敬できる上司', desc: '昇進しやすくなる（年収 +3%）', tone: 'good', fx: () => { H.payUp(p, 1.03); H.happy(p, 2); } },
            { p: 51, label: 'ふつうの上司', desc: '', tone: 'neutral' },
            { p: 19, label: 'パワハラ上司…', desc: '幸福 -4・健康 -3', tone: 'bad', fx: () => { H.happy(p, -4); H.health(p, -3); } }] };
  },
  headhunt(p, H) {
    return { cat: 'work', icon: '🎯', title: 'ヘッドハンターから連絡', src: ['roudou'], img: 'ev/n_headhunt', stat: [['brain', 1], ['charm', .8]],
      text: '転職して賃金が増えた人は約4割、減った人は約3割（目安）。条件の良い話か見きわめよう。',
      choice: [
        { label: '話を受けて転職', sub: '年収アップの可能性', w: 1, go: () => ({ cat: 'work', icon: '🎯', title: '転職の結果', src: ['roudou'], img: 'ev/n_headhunt', stat: [['brain', 1], ['charm', .8]], statPow: .08,
          out: [{ p: 40, label: '年収20%アップ！', desc: '', tone: 'good', fx: () => { H.payUp(p, 1.2); H.happy(p, 2); p.flags.changes = (p.flags.changes || 0) + 1; } },
                { p: 35, label: 'ほぼ同じ', desc: '', tone: 'neutral', fx: () => { p.flags.changes = (p.flags.changes || 0) + 1; } },
                { p: 25, label: '入ってみたら合わなかった', desc: '年収 -10%', tone: 'bad', fx: () => { H.payUp(p, .9); H.happy(p, -3); p.flags.changes = (p.flags.changes || 0) + 1; } }] }) },
        { label: '今の会社に残る', sub: '', w: 2, go: () => null },
      ] };
  },
  mistake(p, H) {
    return { cat: 'work', icon: '😱', title: '仕事で大きなミス', src: ['game'], img: 'ev/n_mistake', stat: [['grit', 1], ['charm', .6]],
      text: '誰にでも失敗はある。そのあとどう動くかで評価が変わる。',
      out: [{ p: 30, label: '立て直して逆に評価アップ', desc: '根性 +1', tone: 'good', fx: () => statUp(p, 'grit', 1, H) },
            { p: 50, label: '反省して乗り切った', desc: '', tone: 'neutral', fx: () => H.happy(p, -1) },
            { p: 20, label: '左遷された', desc: '年収 -5%', tone: 'bad', fx: () => { H.payUp(p, .95); H.happy(p, -3); } }] };
  },
  reskill(p, H) {
    return { cat: 'work', icon: '💻', title: 'リスキリング講座', src: ['game'], img: 'ev/n_reskill',
      text: 'AIやデータの講座を受けて仕事の幅を広げる人が増えています。国の給付金で受講料の一部が戻る講座も（教育訓練給付）。',
      choice: [
        { label: '受講する', sub: '-20万円・頭脳 +1・年収 +3%', w: 1, go: () => { H.money(p, -20, '受講料'); statUp(p, 'brain', 1, H); H.payUp(p, 1.03); return null; } },
        { label: '忙しいのでパス', sub: '', w: 2, go: () => null },
      ] };
  },
  remote(p, H) {
    return { cat: 'work', icon: '🏠', title: '在宅勤務になった', src: ['game'], img: 'ev/n_remote', stat: [['grit', 1]],
      text: '通勤がなくなり時間ができる一方、運動不足や孤独を感じる人も。',
      out: [{ p: 45, label: '時間ができて快適', desc: '幸福 +3', tone: 'good', fx: () => H.happy(p, 3) },
            { p: 35, label: 'ふつう', desc: '', tone: 'neutral' },
            { p: 20, label: '運動不足に', desc: '健康 -3・運動 -1', tone: 'bad', fx: () => { H.health(p, -3); statUp(p, 'sport', -1, H); } }] };
  },
};
const NF = {
  app(p, H) {
    if (p.married) return NF.inlaw(p, H);
    return { cat: 'love', icon: '📲', title: 'マッチングアプリを始める？', src: ['matchapp'], img: 'ev/n_app',
      text: '最近結婚した人の約4人に1人がマッチングアプリで出会ったという調査があります（2023年度）。',
      choice: [
        { label: '始める', sub: '恋人ができるかも（美貌・愛嬌が大事）', w: 1.5, go: () => ({ cat: 'love', icon: '📲', title: 'アプリの結果', src: ['matchapp'], img: 'ev/n_app', stat: [['looks', 1.2], ['charm', 1]], statPow: .1,
          out: [{ p: 30, label: '素敵な人と出会えた！', desc: '恋人ができた（結婚 +15%）', tone: 'good', fx: () => { p.partner = true; H.happy(p, 4); } },
                { p: 50, label: '何人かと食事しただけ', desc: '', tone: 'neutral' },
                { p: 20, label: '疲れてやめた', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) }] }) },
        { label: '自然な出会いを待つ', sub: '', w: 1, go: () => null },
      ] };
  },
  inlaw(p, H) {
    if (!p.married) return NF.app(p, H);
    return { cat: 'family', icon: '🏡', title: '義理の実家に帰省', src: ['game'], img: 'ev/n_inlaw', stat: [['charm', 1.2]], statPow: .09,
      text: 'お盆や正月の帰省。義理の家族との関係は、夫婦関係にも響きます。',
      out: [{ p: 40, label: '大歓迎された', desc: '幸福 +3', tone: 'good', fx: () => H.happy(p, 3) },
            { p: 45, label: '気をつかって疲れた', desc: '', tone: 'neutral', fx: () => H.happy(p, -1) },
            { p: 15, label: 'ぎくしゃくした', desc: '幸福 -3', tone: 'bad', fx: () => H.happy(p, -3) }] };
  },
  kidsport(p, H) {
    if (!p.kids.length) return NF.app(p, H);
    return { cat: 'family', icon: '🏃', title: '子どもの運動会', src: ['game'], img: 'ev/n_kidsport', stat: [['sport', 1]],
      text: '保護者リレーに出ることに。',
      out: [{ p: 35, label: 'ぶっちぎりで1位！', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
            { p: 50, label: 'がんばった', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) },
            { p: 15, label: '転んで肉離れ', desc: '健康 -4', tone: 'bad', fx: () => { H.health(p, -4); H.happy(p, 1); } }] };
  },
  reunion(p, H) {
    return { cat: 'love', icon: '💌', title: '昔の恋人から連絡が', src: ['game'], img: 'ev/n_reunion', stat: [['charm', 1], ['grit', .5]],
      text: '「久しぶり、元気？」',
      choice: p.married
        ? [{ label: '軽く近況を話す', sub: '', w: 3, go: () => { H.happy(p, 1); return null; } }, { label: '会いに行く', sub: '危険な香り…', w: .3, go: () => ({ cat: 'love', icon: '💔', title: '秘密の再会', src: ['game'], out: [{ p: 70, label: '思い出話で終わった', desc: '', tone: 'neutral' }, { p: 30, label: '配偶者にばれた', desc: '幸福 -6', tone: 'bad', fx: () => { H.happy(p, -6); if (H.rnd() < .5) H.divorce(p); } }] }) }]
        : [{ label: '会ってみる', sub: '恋人に戻るかも', w: 2, go: () => ({ cat: 'love', icon: '💌', title: '再会', src: ['game'], out: [{ p: 35, label: 'よりを戻した', desc: '恋人ができた', tone: 'good', fx: () => { p.partner = true; H.happy(p, 3); } }, { p: 65, label: 'いい思い出のまま', desc: '', tone: 'neutral' }] }) },
           { label: '返事をしない', sub: '', w: 1, go: () => null }] };
  },
};
const NM = {
  points(p, H) {
    return { cat: 'money', icon: '💳', title: 'ポイ活・節約にハマる', src: ['game'], img: 'ev/n_points', stat: [['brain', 1], ['grit', .8]],
      text: 'キャッシュレス決済のポイント還元や、通信費・保険の見直しで固定費が下がることも。',
      out: [{ p: 35, label: '家計がスリムに', desc: '生活費 -年8万円', tone: 'good', fx: () => { p.living += 8; } },
            { p: 50, label: 'ちょっとおトク', desc: '+3万円', tone: 'neutral', fx: () => H.money(p, 3, 'ポイント') },
            { p: 15, label: 'ポイント目当てに買いすぎた', desc: '-10万円', tone: 'bad', fx: () => H.money(p, -10, '買いすぎ') }] };
  },
  gacha(p, H) {
    return { cat: 'money', icon: '🎮', title: 'スマホゲームのガチャ', src: ['game'], img: 'ev/n_gacha', stat: [['grit', 1]],
      text: '期間限定のキャラが出た！ 確率0.5%…',
      choice: [
        { label: '出るまで回す', sub: 'いくらかかるか…', w: 1, go: () => ({ cat: 'money', icon: '🎮', title: 'ガチャの結果', src: ['game'], img: 'ev/n_gacha', stat: [['luck', 1]],
          out: [{ p: 20, label: 'すぐ出た！', desc: '-1万円・幸福 +3', tone: 'good', fx: () => { H.money(p, -1, 'ガチャ'); H.happy(p, 3); } },
                { p: 55, label: 'それなりにかかった', desc: '-6万円', tone: 'neutral', fx: () => H.money(p, -6, 'ガチャ') },
                { p: 25, label: '天井まで…', desc: '-30万円', tone: 'bad', fx: () => { H.money(p, -30, 'ガチャ'); H.happy(p, -2); } }] }) },
        { label: 'がまんする', sub: '根性 +1（30%）', w: 2, go: () => { if (H.rnd() < .3) statUp(p, 'grit', 1, H); return null; } },
      ] };
  },
  price(p, H) {
    return { cat: 'money', icon: '🛒', title: '値上げラッシュ', src: ['kakei'], img: 'ev/n_price', stat: [['brain', 1]],
      text: '食品や電気代の値上げが続き、家計を見直す世帯が増えています。',
      out: [{ p: 25, label: '上手にやりくり', desc: '', tone: 'good' },
            { p: 55, label: '出費が増えた', desc: '-10万円', tone: 'neutral', fx: () => H.money(p, -10, '値上げ') },
            { p: 20, label: '大きく苦しくなった', desc: '-25万円', tone: 'bad', fx: () => H.money(p, -25, '値上げ') }] };
  },
};
const NH = {
  sleep(p, H) {
    return { cat: 'health', icon: '😴', title: '睡眠不足が続く', src: ['game'], img: 'ev/n_sleep', stat: [['grit', 1], ['sport', .5]],
      text: '日本人の睡眠時間は世界でも短いほう。6時間未満の人は4割近く（目安）。',
      out: [{ p: 30, label: '生活を見直した', desc: '健康 +3', tone: 'good', fx: () => H.health(p, 3) },
            { p: 50, label: 'なんとかなった', desc: '健康 -1', tone: 'neutral', fx: () => H.health(p, -1) },
            { p: 20, label: '体調をくずした', desc: '健康 -5', tone: 'bad', fx: () => H.health(p, -5) }] };
  },
  teeth(p, H) {
    return { cat: 'health', icon: '🦷', title: '歯医者に行く？', src: ['game'], img: 'ev/n_teeth',
      text: '歯周病は成人の多くが持っているといわれ、歯を失う大きな原因。定期検診で予防できます。',
      choice: [
        { label: '定期検診に通う', sub: '-2万円・健康 +2', w: 2, go: () => { H.money(p, -2, '歯科'); H.health(p, 2); return null; } },
        { label: '痛くなってから', sub: '', w: 1, go: () => ({ cat: 'health', icon: '🦷', title: '歯の行方', src: ['game'], img: 'ev/n_teeth', out: [{ p: 60, label: 'まだ大丈夫', desc: '', tone: 'neutral' }, { p: 40, label: '治療に通うことに', desc: '-10万円・健康 -2', tone: 'bad', fx: () => { H.money(p, -10, '歯科'); H.health(p, -2); } }] }) },
      ] };
  },
};
const NL = {
  quiz(p, H) {
    return { cat: 'life', icon: '❓', title: 'クイズ番組に出場！', src: ['game'], img: 'ev/n_quiz', stat: [['brain', 1.2], ['luck', .5]], statPow: .1,
      text: '応募したら当選。賞金100万円をかけて挑戦！',
      out: [{ p: 12, label: '優勝！100万円', desc: '頭脳 +1', tone: 'good', fx: () => { H.money(p, 100, 'クイズ賞金'); statUp(p, 'brain', 1, H); H.happy(p, 3); } },
            { p: 48, label: '健闘した', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) },
            { p: 40, label: '1問目で敗退', desc: '', tone: 'bad', fx: () => H.happy(p, -1) }] };
  },
  wallet(p, H) {
    return { cat: 'life', icon: '👛', title: '財布を落とした！', src: ['ishitsu'], img: 'ev/n_wallet', stat: [['luck', 1]],
      text: '日本では落とし物の現金も多くが持ち主に戻ります（東京で届けられた現金の約7割が返還されたという集計もある・目安）。',
      out: [{ p: 65, label: '交番に届いていた', desc: 'お礼に1割', tone: 'good', fx: () => { H.money(p, -1, 'お礼'); H.happy(p, 2); } },
            { p: 35, label: '戻ってこなかった', desc: '-5万円', tone: 'bad', fx: () => { H.money(p, -5, '落とし物'); H.happy(p, -2); } }] };
  },
  karaoke(p, H) {
    return { cat: 'life', icon: '🎤', title: 'のど自慢大会', src: ['game'], img: 'ev/n_karaoke', stat: [['charm', 1], ['looks', .5], ['grit', .5]], statPow: .09,
      text: '町内ののど自慢大会に出ることに。',
      out: [{ p: 15, label: '優勝！', desc: '愛嬌 +1・幸福 +3', tone: 'good', fx: () => { statUp(p, 'charm', 1, H); H.happy(p, 3); } },
            { p: 60, label: '会場がわいた', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) },
            { p: 25, label: '鐘ひとつ', desc: '', tone: 'bad', fx: () => H.happy(p, -1) }] };
  },
};
const NO = {
  rural(p, H) {
    if (p.retired || p.flags.rural) return NO.univ(p, H);   // 移住支援金・生活費の軽減は一度だけ
    return { cat: 'chance', icon: '🌾', title: '地方に移住する？', src: ['iju'], img: 'ev/n_rural',
      text: '東京圏から地方へ移住して就業・起業すると、移住支援金（最大100万円、子ども1人につき最大100万円の加算）が出る制度があります（要件あり）。',
      choice: [
        { label: '移住する', sub: `+${fm(100 + Math.min(2, p.kids.filter(b => H.age(p) - b < 18).length) * 100)}・給料 ×0.9・生活費 -30万円/年`, w: .5, go: () => { H.money(p, 100 + Math.min(2, p.kids.filter(b => H.age(p) - b < 18).length) * 100, '移住支援金'); p.reg = (p.reg || 1) * .9; p.livAdj = (p.livAdj || 0) - 30; p.flags.rural = true; H.happy(p, 3); return null; } },
        { label: '今の場所で暮らす', sub: '', w: 3, go: () => null },
      ] };
  },
  univ(p, H) {
    return { cat: 'chance', icon: '🎓', title: '大人になってから大学で学ぶ', src: ['game'], img: 'ev/n_reskill',
      text: '社会人入試や放送大学など、大人になってから学ぶ道もあります。',
      choice: [
        { label: '入学する', sub: '-60万円・頭脳 +1・幸福 +3', w: .6, go: () => { H.money(p, -60, '学費'); statUp(p, 'brain', 1, H); H.happy(p, 3); return null; } },
        { label: '今はいい', sub: '', w: 2, go: () => null },
      ] };
  },
};
// 子ども時代の追加
const NK = {
  relay(p, H) {
    return { cat: 'edu', icon: '🏃', title: 'リレーの選手を決める', src: ['game'], img: 'ev/c_race', stat: [['sport', 1.3]], statPow: .12,
      text: '運動会のクラス対抗リレー。足の速さは運動の得意さしだい。',
      out: [{ p: 25, label: 'アンカーに選ばれた！', desc: '運動 +1・幸福 +2', tone: 'good', fx: () => { statUp(p, 'sport', 1, H); H.happy(p, 2); } },
            { p: 50, label: '応援団でがんばった', desc: '愛嬌 +1（30%）', tone: 'neutral', fx: () => { if (H.rnd() < .3) statUp(p, 'charm', 1, H); } },
            { p: 25, label: 'かけっこでビリ', desc: '幸福 -1', tone: 'bad', fx: () => H.happy(p, -1) }] };
  },
  valentine(p, H) {
    const f = p.sex === 'f';
    return { cat: 'love', icon: '🍫', title: f ? 'バレンタインに手作りチョコ' : 'バレンタインデー', src: ['game'], img: 'ev/t_confess', stat: [['looks', 1], ['charm', 1]], statPow: .1,
      text: f ? '好きな子にチョコを渡す？' : 'げた箱を開けると…',
      out: [{ p: 25, label: f ? '両思いだった！' : '本命チョコが入っていた！', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
            { p: 55, label: '友チョコ・義理チョコ', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) },
            { p: 20, label: f ? '渡せなかった' : '何もなかった', desc: '幸福 -1', tone: 'bad', fx: () => H.happy(p, -1) }] };
  },
  test(p, H) {
    return { cat: 'edu', icon: '📝', title: '定期テストの結果', src: ['gakuryoku'], img: 'ev/k_homework', stat: [['brain', 1], ['grit', .8]], statPow: .1,
      text: '毎日の家庭学習の時間は、学力調査の結果と強く関係しています。',
      out: [{ p: 25, label: '学年で上位！', desc: '学力 +2', tone: 'good', fx: () => { p.kid.acad += 2; H.happy(p, 2); } },
            { p: 55, label: 'まずまず', desc: '', tone: 'neutral' },
            { p: 20, label: '赤点…', desc: '学力 -2', tone: 'bad', fx: () => { p.kid.acad -= 2; H.happy(p, -1); } }] };
  },
};
const NEW_BY_KIND = {
  w: a => a < 65 ? ['pitch', 'boss', 'headhunt', 'mistake', 'reskill', 'remote'].map(k => NW[k]) : [],
  f: a => [NF.app, NF.inlaw, NF.reunion].concat(a >= 30 && a < 60 ? [NF.kidsport] : []),
  m: a => [NM.points, NM.gacha, NM.price],
  h: a => [NH.sleep, NH.teeth],
  l: a => [NL.quiz, NL.wallet, NL.karaoke],
  o: a => a < 65 ? [NO.rural, NO.univ] : [NO.univ],
};

/* ───────── 12歳：得意ダイス ───────── */
function nMyDie(p, H) {
  if (p.myDie || !p.stats) return null;
  const k = topStat(p, H); p.myDie = 'm_' + k;
  const d = DICE[p.myDie];
  H.log(p, `得意ダイス：${d.n}`);
  return { cat: 'edu', icon: d.icon, title: `得意なこと：${STATS[k].n}`, src: ['game'], info: true, img: 'ev/x_dice', stat: false,
    text: `いちばん高い能力「${STATS[k].n}」から、自分だけの「${d.n}」（${d.d}）をもらった。ふつうのサイコロのかわりに、何度でも使えます。`, card: { icon: d.icon, n: d.n, d: `出る目：${d.f.join('・')}` } };
}

/* ───────── あとから足す（前のできごとに続けて出す） ───────── */
function then(n, mk) {
  if (!n) return mk();
  const add = r => { const x = mk(); return [].concat(r || [], x ? [x] : []); };
  if (n.choice) n.choice.forEach(c => { const g = c.go; c.go = () => add(g ? g() : null); });
  else if (n.out) n.out.forEach(o => { const f = o.fx; o.fx = () => add(f ? f() : null); });
  else { const f = n.fx; n.fx = () => add(f ? f() : null); }
  return n;
}
// 年齢による能力の変化（10年のふりかえりで）
function ageStats(p, H) {
  if (!p.stats) return;
  const a = H.age(p), ch = [];
  const f = (k, dv, q) => { if (H.rnd() < q && statUp(p, k, dv, H, true)) ch.push(`${STATS[k].n}${dv > 0 ? '+' : ''}${dv}`); };
  if (a >= 40) f('sport', -1, a >= 60 ? .8 : .55);
  if (a >= 50) f('looks', -1, .45);
  if (a >= 30 && a < 60) f('charm', 1, .3);
  if (a >= 70) f('brain', -1, .45);
  if (a >= 30 && a < 60) f('grit', 1, .2);
  if (ch.length) H.log(p, `年齢とともに：${ch.join('・')}`);
}

const baseEventFor = JD.eventFor;
JD.eventFor = function (p, sq, H) {
  const a = sq.age;
  switch (sq.k) {
    case 'z': return evZ(p, H);
    case 's': return evGrow(p, H);
    case 'q': return evShop(p, H);
  }
  // 子ども時代：頭脳・運動の素質が、少しずつ学力・運動に表れる
  if ('EMXY'.includes(sq.k) && p.kid && p.stats) { p.kid.acad += (st(p, 'brain') - 5) * .3; p.kid.sport += (st(p, 'sport') - 5) * .3; }
  if (sq.k === 'M') return then(baseEventFor(p, sq, H), () => nMyDie(p, H));
  if (sq.k === 'Y' && p.flags.prize) { const n = baseEventFor(p, sq, H); n.mods = (n.mods || []).concat(['コンクール入賞：推薦で合格しやすい']); return n; }
  if (sq.k === 'D') {
    ageStats(p, H);
    const R = rrOf(p, H);
    const n = baseEventFor(p, sq, H);
    if (R.n >= 3 && R.rank === R.n) return then(n, () => { const d = shopPick(H); giveDie(p, d, H); return { cat: 'comeback', icon: '🆘', title: '最下位の救済', src: ['game'], info: true, img: 'ev/x_dice', stat: false, text: `いま最下位のあなたに、${DICE[d].n}（${DICE[d].d}）をプレゼント。逆転を狙おう！` }; });
    return n;
  }
  if (sq.k === 'R') return then(baseEventFor(p, sq, H), () => finalBet(p, H));
  if (a < 18 && sq.k === 'k' && H.rnd() < .3) return pick([NK.relay, NK.valentine, NK.test].filter((f, i) => i !== 1 || a >= 10), H)(p, H);
  if (a >= 18 && NEW_BY_KIND[sq.k] && !p.student && H.rnd() < .4) { const pool = NEW_BY_KIND[sq.k](a); if (pool.length) return pick(pool, H)(p, H); }
  return baseEventFor(p, sq, H);
};
// 入試：コンクール入賞・強化選手は推薦で合格しやすい
const basePass = JD.HOOK.pass;
JD.HOOK.pass = (p, id, d) => { let v = basePass(p, id, d); if (p.flags && (p.flags.prize || p.flags.athlete) && id !== 'med') v = Math.min(95, v + 5); return v; };

/* ───────── 絵の割り当て（追加分） ───────── */
const baseImg = JD.imgFor;
JD.imgFor = n => baseImg(n) || '';

Object.assign(JD, { STATS, SK, st, statUp, statLine, statView, applyStats, statPay, giveDie, nStats, evZ, finalBet });
})();
