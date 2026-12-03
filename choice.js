/* 大逆転人生 — 分かれ道（自分で選ぶできごと）と、年収・幸福度のステータス表示
   ・🔀分かれ道マスに止まると、必ず「どうする？」の選択肢が出る。ふつうのマスでもときどき出る
   ・選択肢の中には、年収・幸福度・能力・お金が足りないと選べないものがある（ステータスが効く）
   ・数値はゲーム用の目安（出典なしのものは「ゲームならでは」）
   extra.js のあとに読み込む */
(function () {
'use strict';
// 住む場所の生活費：選び直しても重ならないよう、前の場所の分を戻してから新しい場所の分を足す
const AREA_LIV = { '': 0, city: -20, sub: 15 };
function area(p, k) { p.living += AREA_LIV[k] - AREA_LIV[p.flags.area || '']; p.flags.area = k; }
const JD = window.JD;
const { fm, STATS, st, statUp, giveDie } = JD;
const pick = (arr, H) => arr[Math.floor(H.rnd() * arr.length)];

/* ───────── 年収・幸福度・健康（ステータス表示用） ───────── */
// 6つの能力とは別に、人生の状態をあらわす3つ
JD.lifeView = (p, H) => [
  { k: 'pay', n: '年収', icon: '💴', t: fm(H.salary(p)) },
  { k: 'happy', n: '幸福度', icon: '😊', t: String(p.happy) },
  { k: 'health', n: '健康', icon: '❤️', t: String(p.health) },
];
JD.lifeLine = (p, H) => JD.lifeView(p, H).map(x => `${x.icon}${x.t}`).join(' ');

/* ───────── 選択肢の小物 ───────── */
// 条件つきの選択肢：足りないと押せない（理由を表示）
const need = (ok, why, c) => ok ? c : Object.assign(c, { off: true, sub: `🔒${why}` });
const roul = (p, o) => Object.assign({ src: ['game'] }, o);
const pay = (p, H) => H.salary(p);
const wealth = (p, H) => H.nw(p);

/* ───────── 大人の分かれ道 ───────── */
const XA = {
  // 休日の過ごし方
  holiday(p, H) {
    return { cat: 'life', icon: '🔀', title: '分かれ道：休日どう過ごす？', src: ['game'], img: 'ev/x_party',
      text: `いまのあなた：${JD.lifeLine(p, H)}。限られた休日をどう使う？`,
      choice: [
        { label: '副業でかせぐ', sub: '+40万円・幸福 -1', w: 1, go: () => { H.money(p, 40, '副業'); H.happy(p, -1); return null; } },
        { label: '家族や友だちと過ごす', sub: '幸福 +3・愛嬌 +1(50%)', w: 1.5, go: () => { H.happy(p, 3); if (H.rnd() < .5) statUp(p, 'charm', 1, H); return null; } },
        { label: 'ジムで体をきたえる', sub: '健康 +4・運動 +1(50%)', w: 1, go: () => { H.health(p, 4); if (H.rnd() < .5) statUp(p, 'sport', 1, H); return null; } },
      ] };
  },
  // ボーナスの使い道（年収で金額が変わる）
  bonus(p, H) {
    const b = Math.max(10, Math.round(pay(p, H) * .15 / 10) * 10);
    return { cat: 'money', icon: '💰', title: `分かれ道：ボーナス${fm(b)}の使い道`, src: ['game'], img: 'ev/n_points',
      text: `年収 ${fm(pay(p, H))} のあなたに、ボーナス ${fm(b)}。どう使う？`,
      choice: [
        { label: 'ぜんぶ貯金', sub: `現金 +${fm(b)}`, w: 1.5, go: () => { H.money(p, b, 'ボーナス貯金'); return null; } },
        { label: '投資に回す', sub: '増えるかは運しだい', w: 1, go: () => roul(p, { cat: 'money', icon: '📈', title: '投資の結果', img: 'ev/z_crypto', stat: [['luck', 1], ['brain', .6]],
          out: [{ p: 35, label: '値上がり！', desc: `+${fm(Math.round(b * 1.5))}`, tone: 'good', fx: () => { p.invest += Math.round(b * 1.5); H.happy(p, 1); } },
                { p: 45, label: 'ほぼそのまま', desc: `投資 +${fm(b)}`, tone: 'neutral', fx: () => { p.invest += b; } },
                { p: 20, label: '値下がり…', desc: `投資 +${fm(Math.round(b * .5))}`, tone: 'bad', fx: () => { p.invest += Math.round(b * .5); H.happy(p, -1); } }] }) },
        { label: '旅行でパーッと', sub: '幸福 +4', w: 1, go: () => { H.happy(p, 4); return null; } },
      ] };
  },
  // 昇進試験
  promo(p, H) {
    if (!p.job || p.retired || JD.JOBS[p.job].self) return XA.holiday(p, H);
    return { cat: 'work', icon: '📋', title: '分かれ道：昇進試験を受ける？', src: ['game'], img: 'ev/a_promo',
      text: '受かれば管理職。責任と残業も増える。頭脳と根性が合否を左右する。',
      choice: [
        { label: '受ける', sub: '合格で年収 +12%', w: 1.2, go: () => roul(p, { cat: 'work', icon: '📋', title: '昇進試験の結果', img: 'ev/t_exam', stat: [['brain', 1], ['grit', .8]], statPow: .1,
          out: [{ p: 45, label: '合格！管理職に', desc: '年収 +12%・幸福 -1（忙しい）', tone: 'good', fx: () => { H.payUp(p, 1.12); H.happy(p, -1); } },
                { p: 55, label: '不合格', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) }] }) },
        { label: '今のままでいい', sub: '幸福 +1', w: 1, go: () => { H.happy(p, 1); return null; } },
      ] };
  },
  // 起業（お金と根性が必要）
  startup(p, H) {
    if (!p.job || p.retired || JD.JOBS[p.job].self) return XA.bonus(p, H);
    return { cat: 'work', icon: '🚀', title: '分かれ道：起業する？', src: ['game'], img: 'ev/z_invent',
      text: `アイデアを形にするチャンス。開業資金300万円が必要。いま現金 ${fm(p.cash)}・根性 ${st(p, 'grit')}。`,
      choice: [
        need(p.cash >= 300 && st(p, 'grit') >= 5, '現金300万円以上・根性5以上で選べる',
          { label: '会社をやめて起業', sub: '-300万円・大成功か失敗か', w: .5, go: () => { H.money(p, -300, '開業資金'); return roul(p, { cat: 'work', icon: '🚀', title: '起業の結果', img: 'ev/z_invent', stat: [['brain', 1], ['grit', 1], ['luck', .7]], statPow: .12,
            out: [{ p: 15, label: '大成功！会社が急成長', desc: '社長に（年収大幅アップ）', tone: 'good', fx: () => { H.setJob(p, 'self', true); H.payUp(p, 2.5); H.happy(p, 6); p.flags.zwin = (p.flags.zwin || 0) + 1; } },
                  { p: 40, label: 'なんとか続いている', desc: '自営業に', tone: 'neutral', fx: () => { H.setJob(p, 'self', true); H.happy(p, 2); } },
                  { p: 45, label: '1年でたたんだ', desc: '再就職（年収 -15%）・幸福 -4', tone: 'bad', fx: () => { H.payUp(p, .85); H.happy(p, -4); } }] }); } }),
        { label: '週末だけ小さく始める', sub: '+20万円/年ほど（副業）', w: 1, go: () => { p.side += 20; H.happy(p, 1); return null; } },
        { label: 'やめておく', sub: '', w: 1.5, go: () => null },
      ] };
  },
  // 車を買う（年収で選べるものが変わる）
  car(p, H) {
    return { cat: 'money', icon: '🚗', title: '分かれ道：車を買いかえる？', src: ['game'], img: 'ev/a_shop',
      text: `年収 ${fm(pay(p, H))}。どの車にする？`,
      choice: [
        need(pay(p, H) >= 800, '年収800万円以上で選べる', { label: '高級車', sub: '-500万円・幸福 +5・美貌 +1(30%)', w: .6, go: () => { H.money(p, -500, '高級車'); H.happy(p, 5); if (H.rnd() < .3) statUp(p, 'looks', 1, H); return null; } }),
        { label: '中古の軽自動車', sub: '-80万円・幸福 +1', w: 1.2, go: () => { H.money(p, -80, '中古車'); H.happy(p, 1); return null; } },
        { label: '車はいらない', sub: '+10万円/年（節約）', w: 1, go: () => { if (!p.flags.noCar) { p.flags.noCar = true; p.living += 10; } return null; } },   // 車なしの節約は一度だけ
      ] };
  },
  // 友人の保証人
  guarantor(p, H) {
    return { cat: 'money', icon: '🤝', title: '分かれ道：友人に保証人をたのまれた', src: ['game'], img: 'ev/n_reunion',
      text: '古い友人が事業の借金の連帯保証人になってほしいと言ってきた。',
      choice: [
        { label: '引き受ける', sub: '友情は深まるが…', w: .6, go: () => roul(p, { cat: 'money', icon: '🤝', title: '保証人の結末', img: 'ev/n_reunion', stat: [['luck', 1]],
          out: [{ p: 65, label: '事業は順調。感謝された', desc: '幸福 +2・愛嬌 +1', tone: 'good', fx: () => { H.happy(p, 2); statUp(p, 'charm', 1, H); } },
                { p: 35, label: '友人が返せなくなった…', desc: '-400万円・幸福 -5', tone: 'bad', fx: () => { H.money(p, -400, '保証の肩代わり'); H.happy(p, -5); } }] }) },
        { label: 'ことわる', sub: '幸福 -1', w: 1.5, go: () => { H.happy(p, -1); return null; } },
      ] };
  },
  // 親の介護（40代〜）
  care(p, H) {
    return { cat: 'family', icon: '👵', title: '分かれ道：親の介護が必要に', src: ['game'], img: 'ev/a_care',
      text: '親が倒れて、日常の世話が必要になった。どうする？',
      choice: [
        { label: '仕事をへらして自分で介護', sub: '年収 -15%・幸福 -2・根性 +1', w: 1, go: () => { if (!p.retired) H.payUp(p, .85); H.happy(p, -2); statUp(p, 'grit', 1, H); return null; } },
        need(wealth(p, H) >= 500, '純資産500万円以上で選べる', { label: '介護施設にお願いする', sub: '-300万円・幸福 -1', w: 1, go: () => { H.money(p, -300, '介護施設'); H.happy(p, -1); return null; } }),
        { label: 'きょうだいと話し合う', sub: '愛嬌しだい', w: 1, go: () => roul(p, { cat: 'family', icon: '👪', title: '話し合いの結果', img: 'ev/a_care', stat: [['charm', 1.2]], statPow: .1,
          out: [{ p: 45, label: 'うまく分担できた', desc: '幸福 +1', tone: 'good', fx: () => H.happy(p, 1) },
                { p: 55, label: 'もめて結局自分が…', desc: '幸福 -4・-100万円', tone: 'bad', fx: () => { H.happy(p, -4); H.money(p, -100, '介護費'); } }] }) },
      ] };
  },
  // 健診で再検査
  recheck(p, H) {
    return { cat: 'health', icon: '🩺', title: '分かれ道：健康診断で「要再検査」', src: ['game'], img: 'ev/a_diagnosis',
      text: `いまの健康 ${p.health}。仕事も忙しいけれど…`,
      choice: [
        { label: 'すぐ病院へ行く', sub: '-3万円・健康 +3', w: 1.5, go: () => { H.money(p, -3, '再検査'); H.health(p, 3); return null; } },
        { label: '忙しいので様子見', sub: '運まかせ', w: 1, go: () => roul(p, { cat: 'health', icon: '🩺', title: '様子見の結果', img: 'ev/l_hospital', stat: [['luck', 1], ['sport', .6]],
          out: [{ p: 70, label: '何ともなかった', desc: '', tone: 'neutral' },
                { p: 30, label: '悪化して入院', desc: '健康 -10・-50万円', tone: 'bad', fx: () => { H.health(p, -10); H.money(p, -50, '入院'); } }] }) },
      ] };
  },
  // 心が疲れた（幸福度で選べるものが変わる）
  tired(p, H) {
    return { cat: 'health', icon: '😮‍💨', title: '分かれ道：心が疲れてきた', src: ['game'], img: 'ev/n_sleep',
      text: `毎日がしんどい。いまの幸福度 ${p.happy}。`,
      choice: [
        { label: '思いきって休む', sub: '幸福 +5・年収 -5%', w: 1, go: () => { H.happy(p, 5); if (!p.retired) H.payUp(p, .95); return null; } },
        { label: '気合いで乗り切る', sub: '根性しだい', w: 1, go: () => roul(p, { cat: 'health', icon: '🔥', title: '乗り切れるか', img: 'ev/x_marathon', stat: [['grit', 1.2]], statPow: .12,
          out: [{ p: 50, label: '乗り切って自信がついた', desc: '根性 +1', tone: 'good', fx: () => statUp(p, 'grit', 1, H) },
                { p: 50, label: '体をこわした', desc: '健康 -8・幸福 -3', tone: 'bad', fx: () => { H.health(p, -8); H.happy(p, -3); } }] }) },
        need(p.happy >= 20, '幸福度20以上で選べる（心に余裕がある人）', { label: '新しい趣味を始める', sub: '幸福 +4・運 +1(30%)', w: 1, go: () => { H.happy(p, 4); if (H.rnd() < .3) statUp(p, 'luck', 1, H); return null; } }),
      ] };
  },
  // 寄付・ボランティア
  give(p, H) {
    const d = Math.max(5, Math.round(pay(p, H) * .03));
    return { cat: 'life', icon: '🎗️', title: '分かれ道：だれかの役に立つ？', src: ['game'], img: 'ev/l_volunteer',
      text: '災害の被災地への支援を呼びかけるニュース。あなたにできることは？',
      choice: [
        { label: `寄付する（${fm(d)}）`, sub: '幸福 +2', w: 1, go: () => { H.money(p, -d, '寄付'); H.happy(p, 2); return null; } },
        need(st(p, 'sport') >= 4 && p.health >= 50, '運動4以上・健康50以上で選べる', { label: 'ボランティアに行く', sub: '幸福 +3・愛嬌 +1・健康 -2', w: 1, go: () => { H.happy(p, 3); statUp(p, 'charm', 1, H); H.health(p, -2); return null; } }),
        { label: '今回は見送る', sub: '', w: 1, go: () => null },
      ] };
  },
  // 投資の誘い
  invest(p, H) {
    return { cat: 'money', icon: '📈', title: '分かれ道：お金をどう増やす？', src: ['game'], img: 'ev/z_crypto',
      text: `いま現金 ${fm(p.cash)}・投資 ${fm(p.invest)}。友人から「絶対もうかる話」も来ている。`,
      choice: [
        { label: '毎月コツコツ積み立て', sub: '毎年 +12万円を投資へ', w: 1.5, go: () => { p.yearly += 12; return null; } },
        need(p.cash >= 100, '現金100万円以上で選べる', { label: '「絶対もうかる話」に乗る', sub: '-100万円・一発勝負', w: .4, go: () => { H.money(p, -100, 'もうけ話'); return roul(p, { cat: 'money', icon: '🎰', title: 'もうけ話の結果', img: 'ev/z_gamble', stat: [['luck', 1], ['brain', .8]], statPow: .1,
          out: [{ p: 15, label: '本当にもうかった！', desc: '+400万円', tone: 'good', fx: () => { H.money(p, 400, 'もうけ話'); H.happy(p, 3); } },
                { p: 85, label: '詐欺だった…', desc: '100万円は戻らない・幸福 -3', tone: 'bad', fx: () => H.happy(p, -3) }] }); } }),
        { label: '何もしない', sub: '', w: 1, go: () => null },
      ] };
  },
  // 住まいを変える？
  move(p, H) {
    return { cat: 'life', icon: '🏘️', title: '分かれ道：住む場所を変える？', src: ['game'], img: 'ev/b_move',
      text: '会社の近くの都会か、自然の多い郊外か。暮らしのお金と幸せが変わる。',
      choice: [
        need(pay(p, H) >= 500, '年収500万円以上で選べる', { label: '便利な都心へ', sub: '支出 +20万円/年・幸福 +2・年収 +3%', w: .8, go: () => { area(p, 'city'); H.happy(p, 2); if (!p.retired && !p.flags.cityPay) { p.flags.cityPay = true; H.payUp(p, 1.03); } return null; } }),
        { label: '自然の多い郊外へ', sub: '支出 -15万円/年・健康 +2', w: 1, go: () => { area(p, 'sub'); H.health(p, 2); return null; } },
        { label: '今のまま', sub: '', w: 1.5, go: () => null },
      ] };
  },
  // 結婚記念日（既婚）／告白（独身）
  love(p, H) {
    if (p.married) return { cat: 'family', icon: '💐', title: '分かれ道：結婚記念日', src: ['game'], img: 'ev/a_wedding',
      text: '大切な記念日。どうお祝いする？',
      choice: [
        need(pay(p, H) >= 600, '年収600万円以上で選べる', { label: '高級レストランへ', sub: '-10万円・幸福 +4', w: 1, go: () => { H.money(p, -10, '記念日ディナー'); H.happy(p, 4); return null; } }),
        { label: '手料理と手紙', sub: '愛嬌しだいで幸福アップ', w: 1, go: () => roul(p, { cat: 'family', icon: '💌', title: '手料理と手紙', img: 'ev/a_wedding', stat: [['charm', 1]],
          out: [{ p: 60, label: 'とても喜ばれた', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
                { p: 40, label: 'ふつうに喜ばれた', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) }] }) },
        { label: 'うっかり忘れる', sub: '幸福 -3', w: .3, go: () => { H.happy(p, -3); return null; } },
      ] };
    return { cat: 'love', icon: '💘', title: '分かれ道：気になる人がいる', src: ['game'], img: 'ev/t_confess',
      text: `美貌 ${st(p, 'looks')}・愛嬌 ${st(p, 'charm')}。思いきって気持ちを伝える？`,
      choice: [
        { label: '告白する', sub: '美貌・愛嬌しだい', w: 1, go: () => roul(p, { cat: 'love', icon: '💘', title: '告白の結果', img: 'ev/t_confess', stat: [['looks', 1], ['charm', 1.2]], statPow: .12,
          out: [{ p: 40, label: 'OK！付き合うことに', desc: '恋人ができた', tone: 'good', fx: () => { p.partner = true; H.happy(p, 4); } },
                { p: 60, label: 'ごめんなさい…', desc: '幸福 -2・根性 +1(50%)', tone: 'bad', fx: () => { H.happy(p, -2); if (H.rnd() < .5) statUp(p, 'grit', 1, H); } }] }) },
        { label: '自分みがきをする', sub: '美貌 +1・-10万円', w: 1, go: () => { H.money(p, -10, '自分みがき'); statUp(p, 'looks', 1, H); return null; } },
        { label: '今は仕事に集中', sub: '年収 +2%', w: 1, go: () => { if (!p.retired) H.payUp(p, 1.02); return null; } },
      ] };
  },
};
// 老後の分かれ道
const XO = {
  hobby(p, H) {
    return { cat: 'life', icon: '🌳', title: '分かれ道：老後の時間をどう使う？', src: ['game'], img: 'ev/l_garden',
      text: `年金生活。いま ${JD.lifeLine(p, H)}`,
      choice: [
        { label: '趣味と旅行を楽しむ', sub: '-50万円・幸福 +4', w: 1, go: () => { H.money(p, -50, '旅行'); H.happy(p, 4); return null; } },
        { label: 'シルバー人材で少し働く', sub: '+40万円・健康 +2', w: 1, go: () => { H.money(p, 40, 'シルバー人材'); H.health(p, 2); return null; } },
        need(p.kids.length > 0, '子どもがいると選べる', { label: '孫の世話をする', sub: '幸福 +3・愛嬌 +1', w: 1, go: () => { H.happy(p, 3); statUp(p, 'charm', 1, H); return null; } }),
      ] };
  },
  will(p, H) {
    return { cat: 'life', icon: '📜', title: '分かれ道：財産をどうする？', src: ['game'], img: 'ev/l_will',
      text: `純資産 ${fm(wealth(p, H))}。元気なうちに考えておこう。`,
      choice: [
        need(wealth(p, H) >= 1000, '純資産1000万円以上で選べる', { label: '子どもや社会に生前贈与', sub: '-300万円・幸福 +4', w: 1, go: () => { H.money(p, -300, '生前贈与'); H.happy(p, 4); return null; } }),
        { label: '自分のために使い切る', sub: '-100万円・幸福 +3', w: 1, go: () => { H.money(p, -100, '老後の楽しみ'); H.happy(p, 3); return null; } },
        { label: '大事にとっておく', sub: '', w: 1, go: () => null },
      ] };
  },
};
// 子どもの分かれ道
const XK = {
  afterschool(p, H) {
    return { cat: 'edu', icon: '🏫', title: '分かれ道：放課後なにする？', src: ['game'], img: 'ev/x_kidplay', stat: false,
      text: `頭脳 ${st(p, 'brain')}・運動 ${st(p, 'sport')}・愛嬌 ${st(p, 'charm')}。`,
      choice: [
        { label: '塾に通う', sub: '学力 +2・家のお金を使う', w: 1, go: () => { p.kid.acad += 2; p.kid.famCost = (p.kid.famCost || 0) + 30; return null; } },
        { label: '部活・スポーツ', sub: '運動 +1・健康 +2', w: 1, go: () => { statUp(p, 'sport', 1, H); H.health(p, 2); p.kid.sport += 1; return null; } },
        { label: '友だちと遊ぶ', sub: '愛嬌 +1・幸福 +2', w: 1, go: () => { statUp(p, 'charm', 1, H); H.happy(p, 2); return null; } },
      ] };
  },
  research(p, H) {
    return { cat: 'edu', icon: '🔬', title: '分かれ道：夏休みの自由研究', src: ['game'], img: 'ev/x_kidchallenge',
      text: 'せっかくの夏休み。どこまで本気を出す？',
      choice: [
        { label: '本気でやる', sub: '入賞すれば進路で有利', w: 1, go: () => roul(p, { cat: 'edu', icon: '🔬', title: '自由研究の結果', img: 'ev/k_contest', stat: [['brain', 1], ['grit', 1]], statPow: .12,
          out: [{ p: 20, label: 'コンクールで入賞！', desc: '学力 +2・推薦で有利', tone: 'good', fx: () => { p.kid.acad += 2; p.flags.prize = true; H.happy(p, 2); } },
                { p: 80, label: 'よくできました', desc: '頭脳 +1(30%)', tone: 'neutral', fx: () => { if (H.rnd() < .3) statUp(p, 'brain', 1, H); } }] }) },
        { label: 'ほどほどに', sub: '幸福 +1', w: 1.5, go: () => { H.happy(p, 1); return null; } },
      ] };
  },
  allowance(p, H) {
    return { cat: 'money', icon: '🪙', title: '分かれ道：おこづかいの使い道', src: ['game'], img: 'ev/k_otoshidama', stat: false,
      text: 'ためたおこづかい。どうする？',
      choice: [
        { label: 'ゲームを買う', sub: '幸福 +2', w: 1, go: () => { H.happy(p, 2); return null; } },
        { label: '本を買う', sub: '頭脳 +1(50%)', w: 1, go: () => { if (H.rnd() < .5) statUp(p, 'brain', 1, H); return null; } },
        { label: 'ふしぎなサイコロを買う', sub: 'サイコロ屋の品をひとつ', w: .7, go: () => { const d = pick(['d8', 'dd', 'pick', 'gold'], H); giveDie(p, d, H); return null; } },
      ] };
  },
};

function crossroad(p, sq, H) {
  const a = sq.age;
  if (a < 18) {
    if (!p.kid) return null;
    const pool = a >= 9 ? [XK.afterschool, XK.research, XK.allowance] : [XK.afterschool, XK.allowance];
    return pick(pool, H)(p, H);
  }
  if (p.retired || a >= 66) return pick([XO.hobby, XO.will, XA.recheck, XA.give, XA.invest], H)(p, H);
  const pool = [XA.holiday, XA.bonus, XA.promo, XA.startup, XA.car, XA.guarantor, XA.recheck, XA.invest, XA.move, XA.love, XA.give];
  if (p.happy < 15) pool.push(XA.tired, XA.tired);
  if (a >= 42) pool.push(XA.care);
  return pick(pool, H)(p, H);
}
JD.crossroad = crossroad;
JD.XA = XA;   // テスト用（tools/regress.js）

const prevEventFor = JD.eventFor;
JD.eventFor = function (p, sq, H) {
  if (sq.k === 'x') { const n = crossroad(p, sq, H); if (n) return n; }
  // ふつうのマスでも、ときどき分かれ道（学生のあいだはなし）
  if ('wfmhlo'.includes(sq.k) && !p.student && sq.age >= 18 && H.rnd() < .12) { const n = crossroad(p, sq, H); if (n) return n; }
  return prevEventFor(p, sq, H);
};
})();
