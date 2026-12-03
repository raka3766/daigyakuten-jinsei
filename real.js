/* 大逆転人生 — 大人のリアル（皮肉まじりの、ありがちな現実のできごと）
   ・ふつうのマス（仕事・お金・家族・健康・できごと・チャンス）に止まったとき、ときどきこちらが出る
   ・数字は公的な調査の値をもとにした「ゲーム上の目安」。出典があるものは src に書く
   choice.js のあと・party.js の前に読み込む */
(function () {
'use strict';
const JD = window.JD;
const { fm, st, statUp, SRC } = JD;
const pick = (arr, H) => arr[Math.floor(H.rnd() * arr.length)];
const working = p => p.job && !p.retired && !p.student;
const self = p => !!(JD.JOBS[p.job] || {}).self;

// このファイルで使う出典（data.js にないもの）。同じ名前がすでにあれば上書きせずに止める（B06）
const ADD_SRC = {
  rougo:   { t: '金融審議会 市場ワーキング・グループ報告書「高齢社会における資産形成・管理」（2019年）', u: '' },
  rishokuK:{ t: '総務省「就業構造基本調査」（2022年）介護・看護のための離職者', u: '' },
  akiya:   { t: '総務省「住宅・土地統計調査」（2023年）空き家', u: '' },
  rikonLong: { t: '厚生労働省「人口動態統計」離婚（同居期間別）', u: '' },
  yukyu:   { t: '厚生労働省「就労条件総合調査」（年次有給休暇の取得率）', u: '' },
};
Object.keys(ADD_SRC).forEach(k => { if (SRC[k]) throw new Error('出典の名前が重なっています: ' + k); SRC[k] = ADD_SRC[k]; });
// 子どもの年齢（kids には生まれたときの親の年齢が入っている）
const kidAges = (p, H) => p.kids.map(b => H.age(p) - b);
// 大きな病気・長い休職の記録（data.js の sickFx と同じ扱い：「病院知らず」は失敗になる）（B04）
const sickRecord = p => { p.flags.bigSick = true; p.flags.black = false; };
// D03：お金で幸せを買うと、回数を重ねるほど効きにくくなる（同じ幸福 +5 でも、3回目には +3 に）
const joyG = (p, hp) => Math.max(1, Math.round(hp / (1 + .3 * (p.flags.joyN || 0))));
const joy = (p, H, cost, hp, why) => { const g = joyG(p, hp); H.money(p, -cost, why); H.happy(p, g); p.flags.joyN = (p.flags.joyN || 0) + 1; return g; };
const joyNote = p => (p.flags.joyN ? `（お金で買う幸せは${p.flags.joyN + 1}回目：少し効きにくい）` : '');

const R = {
  /* ───── 仕事 ───── */
  overtime(p, H) {
    if (!working(p) || self(p)) return null;
    return { cat: 'work', icon: '🕖', title: '定時で帰りにくい空気', src: ['game'], img: 'ev/r_teiji',
      text: '仕事は終わった。でも上司はまだ席にいる。「お先に失礼します」の一言が、なぜかこんなに重い。',
      choice: [
        { label: '堂々と定時で帰る', sub: '幸福 +1〜2・年収が少し下がることも（ルーレット）', w: 1, go: () => ({ cat: 'work', icon: '🚪', title: '翌日の空気', src: ['game'], img: 'ev/r_teiji', stat: [['charm', 1], ['brain', .5]],
          out: [{ p: 55, label: '意外と何も言われない', desc: '幸福 +2', tone: 'good', fx: () => H.happy(p, 2) },
                { p: 45, label: '「最近の若い人は…」と言われた', desc: '幸福 +1・今の仕事の年収 -1%', tone: 'bad', fx: () => { H.happy(p, 1); H.payUp(p, .99); } }] }) },
        { label: 'なんとなく残る（サービス残業）', sub: '健康 -3・幸福 -2・「頑張ってる人」の評価（年収 +2%）', w: 1.5, go: () => { H.health(p, -3); H.happy(p, -2); H.payUp(p, 1.02); return null; } },
        { label: '残業代が出る仕事を作って残る', sub: '+15万円・健康 -2', w: .8, go: () => { H.money(p, 15, '残業代'); H.health(p, -2); return null; } },
      ] };
  },
  harass(p, H) {
    if (!working(p) || self(p)) return null;
    return { cat: 'work', icon: '😤', title: '新しい上司がパワハラ気味', src: ['harass'], img: 'ev/r_pawahara',
      text: '「昔はもっと厳しかったんだぞ」。過去3年にパワハラを受けた人は約2割という調査も。武勇伝は今日も止まらない。',
      choice: [
        { label: '耐える（そのうち異動するはず）', sub: '幸福 -3・健康 -3', w: 1.3, go: () => { H.happy(p, -3); H.health(p, -3); return null; } },
        { label: '記録をとって相談窓口へ', sub: '頭脳しだい', w: 1, go: () => ({ cat: 'work', icon: '📝', title: '相談の結果', src: ['harass'], img: 'ev/r_pawahara', stat: [['brain', 1], ['grit', .6]],
          out: [{ p: 45, label: '上司が異動になった', desc: '幸福 +3', tone: 'good', fx: () => H.happy(p, 3) },
                { p: 40, label: 'うやむやにされた', desc: '幸福 -2', tone: 'neutral', fx: () => H.happy(p, -2) },
                { p: 15, label: 'なぜか自分が異動に', desc: '年収 -3%・幸福 -3', tone: 'bad', fx: () => { H.payUp(p, .97); H.happy(p, -3); } }] }) },
        { label: '転職サイトに登録する', sub: p.flags.reskill ? '年収はルーレット（学び直しの専門性で有利）' : '年収はルーレット', w: 1, go: () => ({ cat: 'work', icon: '💼', title: '転職の結果', src: ['rishoku'], img: 'ev/a_interview', stat: [['brain', .8], ['charm', .8]],
          mods: p.flags.reskill ? ['🎓 学び直した専門性：ホワイト企業 +15%'] : [],
          out: [{ p: 40 + (p.flags.reskill ? 15 : 0), label: 'ホワイト企業に転職！', desc: '年収 +8%・幸福 +4', tone: 'good', fx: () => { H.payUp(p, 1.08); H.happy(p, 4); } },
                { p: 45 - (p.flags.reskill ? 10 : 0), label: '年収は少し下がったが平和', desc: '年収 -5%・幸福 +3', tone: 'neutral', fx: () => { H.payUp(p, .95); H.happy(p, 3); } },
                { p: 15, label: '転職先もブラックだった', desc: '幸福 -3', tone: 'bad', fx: () => H.happy(p, -3) }] }) },
      ] };
  },
  daiko(p, H) {
    if (!working(p) || self(p) || H.age(p) < 30) return null;
    return { cat: 'work', icon: '📞', title: '部下が退職代行で辞めた', src: ['rishoku'], img: 'ev/r_daiko',
      text: '朝いちばん、知らない番号から電話。「○○さんの退職のご連絡です。本人とは連絡を取らないでください」。新人の約3割は3年以内に辞めるという。',
      out: [
        { p: 50, label: '仕事が自分に回ってきた', desc: '健康 -3・幸福 -2', tone: 'bad', fx: () => { H.health(p, -3); H.happy(p, -2); } },
        { p: 35, label: '職場を見直すきっかけに', desc: '幸福 +1・愛嬌 +1', tone: 'neutral', fx: () => { H.happy(p, 1); statUp(p, 'charm', 1, H); } },
        { p: 15, label: '「自分も使おうかな」と調べた', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) },
      ] };
  },
  meeting(p, H) {
    if (!working(p) || self(p)) return null;
    return { cat: 'work', icon: '🗓️', title: '会議のための会議', src: ['game'], img: 'ev/r_kaigi', info: true,
      text: '「次の会議の進め方を決める会議」の事前打ち合わせ。結論は「持ち帰って検討」。今日も一日が溶けた。',
      mods: ['😑 幸福 -1', '📈 ただし「調整力」がついた（愛嬌 +1・50%）'],
      fx: () => { H.happy(p, -1); if (H.rnd() < .5) statUp(p, 'charm', 1, H); return null; } };
  },
  yakushoku(p, H) {
    if (!working(p) || self(p) || H.age(p) < 52) return null;
    return { cat: 'work', icon: '🪑', title: '役職定年', src: ['game'], img: 'ev/r_yakushoku', info: true,
      text: '55歳を前に、昨日までの部下が上司に。名刺から肩書きが消え、給料も下がる。会社は「豊富な経験に期待」と言う。',
      mods: ['💴 年収 -15%', '😐 幸福 -2'], fx: () => { H.payUp(p, .85); H.happy(p, -2); return null; } };
  },
  ai(p, H) {
    if (!working(p) || H.age(p) > 58) return null;
    return { cat: 'work', icon: '🤖', title: 'AIで自分の仕事が変わる？', src: ['game'], img: 'ev/r_ai',
      text: '会社が生成AIを導入。「人の仕事はなくなりません」と社長。でも、その説明資料もAIが作っていた。',
      choice: [
        { label: '学び直す（オンライン講座）', sub: '-30万円・頭脳 +1・年収 +5%・「専門性」が記録され、のちの転職で効く', w: 1, go: () => { H.money(p, -30, '学び直し'); statUp(p, 'brain', 1, H); H.payUp(p, 1.05); p.flags.reskill = true; return null; } },
        { label: 'AIに仕事を任せて楽をする', sub: '年収アップ／変化なし／仕事を減らされる（ルーレット）', w: 1, go: () => ({ cat: 'work', icon: '🤖', title: '任せた結果', src: ['game'], img: 'ev/r_ai', stat: [['brain', 1], ['luck', .5]],
          out: [{ p: 50, label: '効率アップで評価された', desc: '年収 +3%・幸福 +2', tone: 'good', fx: () => { H.payUp(p, 1.03); H.happy(p, 2); } },
                { p: 35, label: '特に何も変わらない', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) },
                { p: 15, label: '「君の仕事、AIでいいよね」', desc: '年収 -8%・幸福 -3', tone: 'bad', fx: () => { H.payUp(p, .92); H.happy(p, -3); } }] }) },
        { label: '気にしない', sub: '', w: 1, go: () => null },
      ] };
  },

  /* ───── お金 ───── */
  subsc(p, H) {
    return { cat: 'money', icon: '📺', title: 'サブスク地獄', src: ['kakei'], img: 'ev/r_sabusuku',
      text: '動画・音楽・ジム・アプリ…。明細を見たら月1万5千円。半分は存在すら忘れていた。',
      choice: [
        { label: '全部見直して解約', sub: '生活費 -年10万円・幸福 -1', w: 1, go: () => { p.living += 10; H.happy(p, -1); return null; } },
        { label: 'どれも捨てられない', sub: '生活費 +年8万円・幸福 +1', w: 1.2, go: () => { p.living -= 8; H.happy(p, 1); return null; } },
      ] };
  },
  ribo(p, H) {
    // D01：断れば何も起きない、ではなく「今ほしいものを、どう手に入れるか」の選択にする
    const cash = p.cash != null ? p.cash : H.nw(p);
    return { cat: 'money', icon: '💳', title: '「毎月の支払いは一定です」', src: ['game'], img: 'ev/r_ribo',
      text: `冷蔵庫が壊れた。新しいのは25万円。手元の現金は ${fm(Math.max(0, cash))}。カード会社からは「リボ払いでポイント10倍！」。毎月の支払いは一定、元本はなかなか減らない。`,
      choice: [
        need(cash >= 30, '現金が30万円以上あると選べる', { label: '現金で買う', sub: '-25万円・幸福 +2', w: 1.2, go: () => { H.money(p, -25, '冷蔵庫'); H.happy(p, 2); return null; } }),
        { label: 'リボで今すぐ買う', sub: '今は幸福 +2。支払いはあとでルーレット（-25〜-70万円）', w: .8, go: () => { H.happy(p, 2); return { cat: 'money', icon: '💳', title: '半年後の明細', src: ['game'], img: 'ev/r_ribo', stat: [['brain', 1]],
          out: [{ p: 35, label: '早めに気づいて一括返済', desc: '-27万円（ほぼ定価）', tone: 'neutral', fx: () => H.money(p, -27, 'リボの返済') },
                { p: 65, label: '手数料が雪だるま式に', desc: '-70万円・幸福 -3', tone: 'bad', fx: () => { H.money(p, -70, 'リボの手数料'); H.happy(p, -3); } }] }; } },
        { label: '中古の小さい冷蔵庫でしのぐ', sub: '-5万円・幸福 -1', w: 1, go: () => { H.money(p, -5, '中古の冷蔵庫'); H.happy(p, -1); return null; } },
      ] };
  },
  neage(p, H) {
    return { cat: 'money', icon: '🛒', title: '値上げラッシュ', src: ['kakei'], img: 'ev/n_price', info: true,
      text: 'お菓子は小さく、値段はそのまま（または上がる）。「企業努力」の結果、家計の努力が必要になった。',
      mods: ['🧾 生活費 +年12万円', '😑 幸福 -1'], fx: () => { p.living -= 12; H.happy(p, -1); return null; } };
  },
  kinri(p, H) {
    if (!(p.loan && p.loan.left > 0)) return null;
    return { cat: 'money', icon: '🏦', title: '住宅ローンの金利が上がった', src: ['flat35'], img: 'ev/r_kinri',
      text: `ローン残り ${fm(p.loan.left)}。住宅ローンを借りる人の約7割が変動金利。「みんなそうしてるから」は、金利が上がるまでは正解だった。`,
      out: [
        { p: 50, label: '少しの上げ幅で済んだ', desc: '-20万円', tone: 'neutral', fx: () => H.money(p, -20, '金利上昇') },
        { p: 35, label: '毎月の返済が数万円アップ', desc: '-90万円・幸福 -2', tone: 'bad', fx: () => { H.money(p, -90, '金利上昇'); H.happy(p, -2); } },
        { p: 15, label: '早めに固定へ借り換えていた', desc: '+10万円', tone: 'good', fx: () => H.money(p, 10, '借り換え') },
      ] };
  },
  rougo(p, H) {
    if (H.age(p) < 30 || H.age(p) > 60) return null;
    return { cat: 'money', icon: '👴', title: '老後に2000万円足りない？', src: ['rougo', 'nenkin'], img: 'ev/r_rougo',
      text: '国の報告書が「年金だけでは老後に約2000万円足りない」と試算して大騒ぎに。国は「そんなことは言っていない」と言った。',
      choice: [
        { label: 'iDeCo・NISAで積立を増やす', sub: '毎年の積立 +12万円（この先ずっと）', w: 1.2, go: () => { p.yearly = (p.yearly || 0) + 12; return null; } },
        { label: '「なんとかなる」と忘れる', sub: '幸福 +1', w: 1, go: () => { H.happy(p, 1); return null; } },
        { label: '長く働けるように体力づくり', sub: '根性 +1・健康 +1', w: .8, go: () => { statUp(p, 'grit', 1, H); H.health(p, 1); return null; } },
      ] };
  },
  oshi(p, H) {
    if (H.age(p) > 60) return null;
    return { cat: 'money', icon: '💖', title: '推し活に課金', src: ['game'], img: 'ev/r_oshi',
      text: '推しが尊い。グッズ、遠征、ランダム特典。「推しは推せるときに推せ」が合言葉。',
      choice: [
        { label: '全力で推す', sub: `-40万円・幸福 +${joyG(p, 5)}${joyNote(p)}`, w: 1, go: () => { joy(p, H, 40, 5, '推し活'); return null; } },
        { label: '予算を決めて推す', sub: `-10万円・幸福 +${joyG(p, 2)}`, w: 1.2, go: () => { joy(p, H, 10, 2, '推し活'); return null; } },
        { label: '推しは心で応援', sub: '幸福 +1', w: .8, go: () => { H.happy(p, 1); return null; } },
      ] };
  },
  shogaku(p, H) {
    if (!(p.debt > 0)) return null;
    return { cat: 'money', icon: '📄', title: '奨学金の返済、まだ終わらない', src: ['jasso'], img: 'ev/r_shogakukin', info: true,
      text: `残り ${fm(p.debt)}。大学生のおよそ2人に1人が奨学金を利用。「奨学金」という名前の、実質ローンである。`,
      mods: ['😑 幸福 -1（毎月の引き落とし通知）'], fx: () => { H.happy(p, -1); return null; } };
  },

  /* ───── 家族・恋愛 ───── */
  konkatsu(p, H) {
    if (p.married || H.age(p) < 25 || H.age(p) > 48) return null;
    return { cat: 'love', icon: '📱', title: 'マッチングアプリで婚活', src: ['kokusei'], img: 'ev/r_app',
      text: '写真は3年前、身長は2cm盛り、年収は「応相談」。お互いさまの世界で、運命の人を探す。',
      choice: [
        { label: '本気で会ってみる', sub: '愛嬌・見た目しだい', w: 1.3, go: () => ({ cat: 'love', icon: '💞', title: '初デートの結果', src: ['kokusei'], img: 'ev/r_app', stat: [['charm', 1], ['looks', .8]],
          out: [{ p: 22, label: '意気投合して結婚へ！', desc: '結婚', tone: 'good', fx: () => { H.marry(p); H.album(p, '💍', 'アプリで出会った人と結婚', 5, 'people'); } },
                { p: 43, label: '写真と別人だった', desc: '幸福 -1', tone: 'neutral', fx: () => H.happy(p, -1) },
                { p: 20, label: '3回目のデートで既読スルー', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) },
                { p: 15, label: '投資の勧誘だった', desc: '幸福 -3', tone: 'bad', fx: () => H.happy(p, -3) }] }) },
        { label: '一人の自由を楽しむ', sub: '幸福 +2', w: 1, go: () => { H.happy(p, 2); return null; } },
      ] };
  },
  giri(p, H) {
    if (!p.married) return null;
    return { cat: 'family', icon: '🏯', title: '義実家への帰省', src: ['game'], img: 'ev/n_inlaw',
      text: '「孫の顔はまだ？」「その仕事、大丈夫なの？」。笑顔で受け流すスキルが試される3泊4日。',
      choice: [
        { label: '笑顔で乗り切る', sub: '幸福 -2・愛嬌 +1', w: 1.2, go: () => { H.happy(p, -2); statUp(p, 'charm', 1, H); return null; } },
        { label: '仕事を理由に日帰り', sub: 'ルーレット', w: 1, go: () => ({ cat: 'family', icon: '🚄', title: '日帰りの代償', src: ['game'], img: 'ev/n_inlaw', stat: [['charm', 1]],
          out: [{ p: 60, label: 'むしろ喜ばれた（お互い気楽）', desc: '幸福 +2', tone: 'good', fx: () => H.happy(p, 2) },
                { p: 40, label: '夫婦げんかに発展', desc: '幸福 -3', tone: 'bad', fx: () => H.happy(p, -3) }] }) },
      ] };
  },
  wanope(p, H) {
    const small = kidAges(p, H).filter(x => x < 7).length;
    if (!small) return null;
    const pair = p.married;
    return { cat: 'family', icon: '🍼', title: pair ? 'ワンオペ育児の限界' : 'ひとり親の育児、限界', src: ['ikukyu'], img: 'ev/r_wanope',
      text: pair ? '夜泣き、保育園のお迎え、熱で呼び出し。「手伝おうか？」の一言に、「手伝う」ではなく「やる」のだと返したくなる。'
                 : '夜泣き、保育園のお迎え、熱で呼び出し。代わってくれる人はいない。「ひとり親の就業率は8割以上」、つまり働きながら全部やっている。',
      choice: [
        pair ? { label: '夫婦で家事を分担し直す', sub: '幸福 +4 か -2（愛嬌しだいのルーレット）', w: 1, go: () => ({ cat: 'family', icon: '🤝', title: '話し合いの結果', src: ['ikukyu'], img: 'ev/r_wanope', stat: [['charm', 1], ['brain', .5]],
          out: [{ p: 55, label: 'いいチームになった', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
                { p: 45, label: 'その場だけだった', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) }] }) }
             : { label: '実家・ファミサポに頼る', sub: '-10万円・幸福 +2か-1（愛嬌しだいのルーレット）', w: 1, go: () => { H.money(p, -10, 'ファミリーサポート'); return { cat: 'family', icon: '🤝', title: '頼ってみた結果', src: ['game'], img: 'ev/r_wanope', stat: [['charm', 1]],
          out: [{ p: 60, label: '「もっと早く頼ればよかった」', desc: '幸福 +2', tone: 'good', fx: () => H.happy(p, 2) },
                { p: 40, label: '気をつかって余計に疲れた', desc: '幸福 -1', tone: 'bad', fx: () => H.happy(p, -1) }] }; } },
        { label: '家事代行・時短家電に頼る', sub: `-30万円・幸福 +${joyG(p, 3)}${joyNote(p)}`, w: 1, go: () => { joy(p, H, 30, 3, '家事代行'); return null; } },
        need(working(p) && !self(p), '会社員などで選べる', { label: '時短勤務にする', sub: '今の仕事の年収 -15%（この先ずっと）・幸福 +3・健康 +2', w: .8, go: () => { H.payUp(p, .85); H.happy(p, 3); H.health(p, 2); return null; } }),
      ] };
  },
  kyoiku(p, H) {
    const n = kidAges(p, H).filter(x => x >= 6 && x < 18).length;
    if (!n || p.flags.eduPlan) return null;
    return { cat: 'family', icon: '🎒', title: '子どもの教育方針', src: ['gakushu', 'jasso'], img: 'ev/r_kyoikuhi',
      text: `学校に通う子が${n}人。幼稚園から大学まで、すべて公立でもおよそ1000万円、私立中心だと2000万円をこえることも。子どもは「みんな塾に行ってる」と言う。選んだ方針は、子どもが大人になったときの「進路の報告」で返ってくる。`,
      choice: [
        { label: '塾・私立で手厚く支える', sub: `-${fm(150 * n)}・幸福 +1。進路の選択肢が広がりやすい`, w: 1, go: () => { H.money(p, -150 * n, '教育費'); H.happy(p, 1); p.flags.eduPlan = 'shien'; return null; } },
        { label: '公立で、自分で考えさせる', sub: '-30万円。結果は本人しだい（幅が大きい）', w: 1.3, go: () => { H.money(p, -30, '教育費'); p.flags.eduPlan = 'jishu'; return null; } },
        need(working(p), '働いていると選べる', { label: '仕事を減らして家族の時間を取る', sub: '今の仕事の年収 -8%（この先ずっと）・幸福 +2。親子の関係が深まる', w: .8, go: () => { H.payUp(p, .92); H.happy(p, 2); p.flags.eduPlan = 'kazoku'; return null; } }),
      ] };
  },
  // B03：教育方針の回収（子が20歳をすぎたら一度だけ）
  shinro(p, H) {
    const plan = p.flags.eduPlan;
    if (!plan || p.flags.shinroDone || !kidAges(p, H).some(x => x >= 20)) return null;
    p.flags.shinroDone = true;
    const T = {
      shien:  { text: 'あのとき塾と私立に払ったお金。子どもは「選べる道が多かったのは、親のおかげ」と言ってくれた。…ただし奨学金の相談もセットで。',
        out: [{ p: 55, label: '第一志望に進み、就職も順調', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
              { p: 30, label: '「本当は別のことがしたかった」', desc: '幸福 -1', tone: 'neutral', fx: () => H.happy(p, -1) },
              { p: 15, label: '仕送りの延長を頼まれた', desc: '-80万円・幸福 +1', tone: 'bad', fx: () => { H.money(p, -80, '仕送り'); H.happy(p, 1); } }] },
      jishu:  { text: '「好きにしなさい」と言ったあの日。子どもは本当に好きにした。',
        out: [{ p: 30, label: '自分で道を切り開いた（起業した！）', desc: '幸福 +6・親として誇らしい', tone: 'good', fx: () => H.happy(p, 6) },
              { p: 45, label: 'ふつうに就職。案外しっかりしていた', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) },
              { p: 25, label: '「やりたいことを探す」と言って実家に戻ってきた', desc: '生活費 +年10万円・幸福 -1', tone: 'bad', fx: () => { p.living -= 10; H.happy(p, -1); } }] },
      kazoku: { text: '仕事を減らして一緒に過ごした時間。子どもは進路を決める前に、まっ先に相談に来た。',
        out: [{ p: 65, label: '「いちばんの相談相手だった」と言われた', desc: '幸福 +5', tone: 'good', fx: () => H.happy(p, 5) },
              { p: 35, label: '進路はまだ迷っているが、よく話す', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) }] },
    }[plan];
    T.out.forEach(o => { const f0 = o.fx; o.fx = () => { if (H.album) H.album(p, '🎓', `子どもの進路報告：${o.label}`, 4, 'people'); return f0(); }; });
    return { cat: 'family', icon: '🎓', title: '子どもの進路報告', src: ['game'], img: 'ev/t_grad', text: T.text, out: T.out };
  },
  jukunen(p, H) {
    if (!p.married || H.age(p) < 55) return null;
    return { cat: 'family', icon: '💔', title: '熟年離婚の危機？', src: ['rikonLong'], img: 'ev/r_jukunen',
      text: '定年後、一日中家にいる配偶者。「亭主元気で留守がいい」とはよく言ったもの。離婚のうち約2割は同居20年以上の夫婦。',
      choice: [
        { label: '家事を覚えて趣味も持つ', sub: '-30万円（料理教室・趣味）。うまくいけば幸福 +4', w: 1.2, go: () => (H.money(p, -30, '料理教室と趣味'), { cat: 'family', icon: '🍳', title: '夫婦の行方', src: ['rikonLong'], img: 'ev/r_jukunen', stat: [['charm', 1.2]],
          out: [{ p: 75, label: '第二の新婚生活', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
                { p: 25, label: 'それでも離婚届が置かれていた', desc: '離婚', tone: 'bad', fx: () => H.divorce(p) }] }) },
        { label: '今までどおり', sub: 'お金はかからない。平和か、離婚か（ルーレット）', w: 1, go: () => ({ cat: 'family', icon: '📺', title: '夫婦の行方', src: ['rikonLong'], img: 'ev/r_jukunen', stat: [['charm', 1]],
          out: [{ p: 65, label: 'なんだかんだ平和', desc: '幸福 +2', tone: 'neutral', fx: () => H.happy(p, 2) },
                { p: 35, label: '離婚届を突きつけられた', desc: '離婚', tone: 'bad', fx: () => H.divorce(p) }] }) },
      ] };
  },
  akiya(p, H) {
    if (H.age(p) < 48) return null;
    return { cat: 'family', icon: '🏚️', title: '実家が空き家に', src: ['akiya'], img: 'ev/r_akiya',
      text: '親が施設に入り、実家は空き家に。全国の空き家は約900万戸。思い出と固定資産税だけが残る。',
      choice: [
        { label: '解体して土地を売る', sub: '-150万円（解体費）→ 売却はルーレット', w: 1, go: () => { H.money(p, -150, '解体費'); return { cat: 'money', icon: '🏷️', title: '土地の売れ行き', src: ['akiya'], img: 'ev/r_akiya', stat: [['luck', 1]],
          out: [{ p: 40, label: '思ったより高く売れた', desc: '+600万円', tone: 'good', fx: () => H.money(p, 600, '土地の売却') },
                { p: 45, label: 'そこそこで売れた', desc: '+250万円', tone: 'neutral', fx: () => H.money(p, 250, '土地の売却') },
                { p: 15, label: '買い手がつかない', desc: '+0円', tone: 'bad', fx: () => H.happy(p, -2) }] }; } },
        { label: 'とりあえず放置', sub: '生活費 +年15万円（税金・管理）', w: 1.2, go: () => { p.living -= 15; return null; } },
      ] };
  },

  /* ───── 健康 ───── */
  mental(p, H) {
    if (!working(p)) return null;
    const half = Math.round(H.salary(p) * .4);
    return { cat: 'health', icon: '🌧️', title: '朝、体が動かない', src: ['utsu'], img: 'ev/r_mental',
      text: '目は覚めているのに、布団から出られない。うつ病などの気分の不調は、一生のうちに十数人に1人が経験するといわれる。',
      choice: [
        { label: '早めに受診して、2週間休む', sub: '-15万円（休んだ分）・健康 +6・幸福 +2', w: 1.2, go: () => { H.money(p, -15, '休んだ分の収入'); H.health(p, 6); H.happy(p, 2); return null; } },
        { label: '無理して出社する', sub: '持ち直すか、長い休職か（ルーレット）', w: 1, go: () => ({ cat: 'health', icon: '🌧️', title: 'その後', src: ['utsu'], img: 'ev/r_mental', stat: [['grit', 1], ['sport', .5]],
          out: [{ p: 50, label: 'なんとか持ち直した', desc: '健康 -2', tone: 'neutral', fx: () => H.health(p, -2) },
                { p: 50, label: '半年の休職に…', desc: `-${fm(half)}（休職中の収入減）・健康 -6・幸福 -4・大きな病気として記録`, tone: 'bad', fx: () => { H.money(p, -half, '休職中の収入減'); H.health(p, -6); H.happy(p, -4); sickRecord(p); } }] }) },
      ] };
  },
  karada(p, H) {
    if (H.age(p) < 40) return null;
    return { cat: 'health', icon: '🦴', title: '腰痛・肩こり・老眼のトリプルパンチ', src: ['kenshin'], img: 'ev/r_youtsu', info: true,
      text: 'スマホを遠ざけないと読めない。くしゃみで腰が「ピキッ」。健康診断で何かしら引っかかる人は約6割。',
      mods: ['🦴 健康 -3', '👓 メガネ代 -5万円'], fx: () => { H.health(p, -3); H.money(p, -5, 'メガネ'); return null; } };
  },
  yakegui(p, H) {
    if (H.age(p) > 65) return null;
    return { cat: 'health', icon: '🍜', title: 'ストレスでドカ食い', src: ['kenei'], img: 'ev/r_dokagui',
      text: '深夜のラーメン、コンビニスイーツ、ストロング系。明日から本気出す。',
      choice: [
        { label: '明日から本気出す（今日は食べる）', sub: '幸福 +2・健康 -4', w: 1.3, go: () => { H.happy(p, 2); H.health(p, -4); return null; } },
        { label: '散歩してから寝る', sub: '健康 +2・運動 +1(30%)', w: 1, go: () => { H.health(p, 2); if (H.rnd() < .3) statUp(p, 'sport', 1, H); return null; } },
      ] };
  },

  /* ───── できごと ───── */
  enjo(p, H) {
    if (H.age(p) > 70) return null;
    return { cat: 'life', icon: '🔥', title: 'SNSの投稿が炎上', src: ['game'], img: 'ev/r_enjo',
      text: '何気ない一言に「それってあなたの感想ですよね」の嵐。知らない人たちが、あなたの人生に詳しくなっていく。',
      out: [
        { p: 55, label: '3日で忘れられた', desc: '幸福 -2', tone: 'neutral', fx: () => H.happy(p, -2) },
        { p: 30, label: '会社にまで電話が来た', desc: '幸福 -4・年収 -3%', tone: 'bad', fx: () => { H.happy(p, -4); if (working(p)) H.payUp(p, .97); } },
        { p: 15, label: '炎上商法で有名に', desc: '+80万円・幸福 -1', tone: 'good', fx: () => { H.money(p, 80, '炎上の広告収入'); H.happy(p, -1); } },
      ] };
  },
  madoguchi(p, H) {
    return { cat: 'life', icon: '🏛️', title: '役所の手続きでたらい回し', src: ['game'], img: 'ev/r_yakusho', info: true,
      text: '「それは2階の窓口です」「その書類は別の課です」「本日の受付は終了しました」。オンライン申請は、なぜか最後に印鑑が必要だった。',
      mods: ['😑 幸福 -1', '🧠 ただし手続きに詳しくなった（頭脳 +1・30%）'], fx: () => { H.happy(p, -1); if (H.rnd() < .3) statUp(p, 'brain', 1, H); return null; } };
  },
  ohitori(p, H) {
    if (p.married || H.age(p) < 58) return null;
    return { cat: 'life', icon: '🏠', title: 'おひとりさまの老後を考える', src: ['kokusei'], img: 'ev/r_ohitori',
      text: '50歳時点で一度も結婚していない人は、男性の約4人に1人・女性の約6人に1人。「自由」と「孤独」は紙一重。',
      choice: [
        { label: '趣味の仲間を作る', sub: '-10万円（会費・付き合い）・幸福 +4か0（愛嬌しだいのルーレット）', w: 1.2, go: () => { H.money(p, -10, 'サークルの会費'); return { cat: 'life', icon: '🎣', title: '仲間づくりの結果', src: ['game'], img: 'ev/r_ohitori', stat: [['charm', 1]],
          out: [{ p: 60, label: '毎週会う仲間ができた', desc: '幸福 +4・愛嬌 +1', tone: 'good', fx: () => { H.happy(p, 4); statUp(p, 'charm', 1, H); } },
                { p: 40, label: '人間関係がめんどうで、やめた', desc: '幸福 ±0', tone: 'neutral', fx: () => null }] }; } },
        { label: '見守りサービスと終活', sub: '-20万円・幸福 +2・健康 +2（もしものときに早く気づいてもらえる）', w: 1, go: () => { H.money(p, -20, '終活'); H.happy(p, 2); H.health(p, 2); return null; } },
        { label: '気ままに暮らす', sub: '幸福 +2（お金も手間もかけない）', w: 1, go: () => { H.happy(p, 2); return null; } },
      ] };
  },
  kaigoRishoku(p, H) {
    if (!working(p) || H.age(p) < 45 || H.age(p) > 64) return null;
    return { cat: 'family', icon: '🧓', title: '介護か、仕事か', src: ['rishokuK', 'kaigo'], img: 'ev/a_care',
      text: '親が倒れた。介護や看護のために仕事を辞める人は、年に約10万人。「仕事と介護の両立」は、言うのは簡単だ。',
      choice: [
        { label: '介護休業と介護サービスで両立', sub: '-60万円・健康 -2', w: 1.3, go: () => { H.money(p, -60, '介護サービス'); H.health(p, -2); return null; } },
        { label: 'パートに切り替えて介護', sub: '年収 -50%・幸福はルーレット', w: .6, go: () => { H.payUp(p, .5); return { cat: 'family', icon: '🧓', title: '介護の日々', src: ['rishokuK'], img: 'ev/a_care', stat: [['grit', 1]],
          out: [{ p: 50, label: '親との時間を大切にできた', desc: '幸福 +3', tone: 'good', fx: () => H.happy(p, 3) },
                { p: 50, label: '心も体もすり減った', desc: '幸福 -4・健康 -5', tone: 'bad', fx: () => { H.happy(p, -4); H.health(p, -5); } }] }; } },
        { label: 'きょうだいに任せる', sub: '愛嬌しだいで関係が…', w: 1, go: () => ({ cat: 'family', icon: '👪', title: 'きょうだいの反応', src: ['game'], img: 'ev/a_care', stat: [['charm', 1]],
          out: [{ p: 50, label: '「お金を出してくれれば」', desc: '-80万円', tone: 'neutral', fx: () => H.money(p, -80, '介護費の分担') },
                { p: 50, label: '絶縁状態に', desc: '幸福 -4', tone: 'bad', fx: () => H.happy(p, -4) }] }) },
      ] };
  },
  fire(p, H) {
    if (!working(p) || H.age(p) > 55) return null;
    return { cat: 'chance', icon: '🔥', title: 'FIREを夢見る', src: ['game'], img: 'ev/r_fire',
      text: 'SNSには「30代で資産1億円・早期リタイア」の投稿があふれる。その人たちの本業は「FIREの情報発信」だった。',
      choice: [
        { label: '徹底節約＋全力投資', sub: '積立 +年30万円・幸福 -2', w: 1, go: () => { p.yearly = (p.yearly || 0) + 30; H.happy(p, -2); return null; } },
        { label: '高配当株に一点集中', sub: 'ルーレット', w: .8, go: () => ({ cat: 'money', icon: '📈', title: '一点集中の行方', src: ['kabu'], img: 'ev/l_crash', stat: [['luck', 1], ['brain', .6]],
          out: [{ p: 35, label: '株価も配当も上がった', desc: '+300万円', tone: 'good', fx: () => { p.invest += 300; } },
                { p: 40, label: 'まあまあ', desc: '+50万円', tone: 'neutral', fx: () => { p.invest += 50; } },
                { p: 25, label: '減配・暴落', desc: '-250万円・幸福 -3', tone: 'bad', fx: () => { H.money(p, -250, '株の損失'); H.happy(p, -3); } }] }) },
        { label: 'ほどほどに働くのも悪くない', sub: '幸福 +2', w: 1, go: () => { H.happy(p, 2); return null; } },
      ] };
  },
  /* ───── 明るいほう（D06：解放・達成・つながり・くだらない浪費） ───── */
  yukyu(p, H) {
    if (!working(p)) return null;
    return { cat: 'life', icon: '♨️', title: '有給で、平日の温泉', src: ['yukyu'], img: 'ev/l_onsen',
      text: '有給休暇の取得率はようやく6割をこえた。平日の温泉はガラガラで、サービスエリアのソフトクリームはなぜか格別。',
      choice: [
        { label: '思いきって平日に行く', sub: '-8万円・幸福 +4か+1（職場から電話が来るかはルーレット）', w: 1.3, go: () => { H.money(p, -8, '温泉旅行'); return { cat: 'life', icon: '📵', title: '平日の温泉', src: ['game'], img: 'ev/l_onsen', stat: [['charm', .5]],
          out: [{ p: 65, label: '一度もスマホが鳴らなかった', desc: '幸福 +4・健康 +2', tone: 'good', fx: () => { H.happy(p, 4); H.health(p, 2); } },
                { p: 35, label: '露天風呂で上司から電話', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) }] }; } },
        { label: '「迷惑かも」と使わずに流す', sub: '今の仕事の年収 +1%（この先ずっと）・幸福 -1', w: 1, go: () => { H.payUp(p, 1.01); H.happy(p, -1); return null; } },
      ] };
  },
  reunion(p, H) {
    if (H.age(p) < 28 || H.age(p) > 75) return null;
    return { cat: 'life', icon: '🍻', title: '20年ぶりの同窓会', src: ['game'], img: 'ev/n_reunion',
      text: 'みんな少しずつ見た目は変わった。でも話す内容は、なぜか昔とまったく同じ。',
      choice: [
        { label: '顔を出す', sub: '-2万円・何が起きるかはルーレット', w: 1.3, go: () => { H.money(p, -2, '同窓会の会費'); return { cat: 'life', icon: '🍻', title: '同窓会の夜', src: ['game'], img: 'ev/n_reunion', stat: [['charm', 1]],
          out: [{ p: 50, label: '同じ話で3時間笑った', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
                { p: 20, label: '年収と家のマウント合戦', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) },
                { p: 15, label: '仕事を紹介してもらえた', desc: working(p) ? '今の仕事の年収 +5%' : '+20万円（ちょっとした仕事）', tone: 'good', fx: () => { if (working(p)) H.payUp(p, 1.05); else H.money(p, 20, '紹介の仕事'); } },
                { p: 15, label: p.married ? '昔の恋の話で配偶者に怒られた' : '昔好きだった人と連絡先を交換', desc: p.married ? '幸福 -1' : '幸福 +3・愛嬌 +1', tone: p.married ? 'bad' : 'good', fx: () => { if (p.married) H.happy(p, -1); else { H.happy(p, 3); statUp(p, 'charm', 1, H); } } }] }; } },
        { label: '「仕事が忙しくて」と欠席', sub: '幸福 ±0（あとでSNSで写真を見る）', w: 1, go: () => null },
      ] };
  },
  kaden(p, H) {
    if (H.age(p) < 25) return null;
    return { cat: 'money', icon: '🧺', title: '高い家電で人生が変わる', src: ['game'], img: 'ev/a_shop',
      text: 'ドラム式洗濯機と食洗機。店員いわく「1日1時間、人生が戻ってきます」。値段を見て、人生が1か月ぶん減った気がした。',
      choice: [
        { label: '買う（時間をお金で買う）', sub: `-35万円・幸福 +${joyG(p, 3)}・健康 +1${joyNote(p)}`, w: 1, go: () => { joy(p, H, 35, 3, '家電'); H.health(p, 1); return null; } },
        { label: '今のがまだ動くから', sub: 'お金は減らない・幸福 ±0', w: 1.2, go: () => null },
      ] };
  },
  kaigiZero(p, H) {
    if (!working(p) || self(p) || H.age(p) > 55) return null;
    return { cat: 'work', icon: '🌤️', title: '会議の少ない会社からスカウト', src: ['rishoku'], img: 'ev/n_remote',
      text: '「うちは会議は週1回、30分だけです」。そんな会社が本当にあるらしい。年収は少し下がる。',
      choice: [
        { label: '移る（空が明るく見える）', sub: '今の仕事の年収 -5%（この先ずっと）・幸福 +5', w: 1, go: () => { H.payUp(p, .95); H.happy(p, 5); return null; } },
        { label: '今の会社でがんばる', sub: '今の仕事の年収 +2%（この先ずっと）・幸福 -1', w: 1.2, go: () => { H.payUp(p, 1.02); H.happy(p, -1); return null; } },
      ] };
  },
  kidTalk(p, H) {
    if (!kidAges(p, H).some(x => x >= 13 && x < 25)) return null;
    return { cat: 'family', icon: '🗨️', title: '子どもから相談された', src: ['game'], img: 'ev/k_parentup',
      text: '「ちょっと話があるんだけど」。進路か、恋愛か、お金か。親として試される瞬間。',
      choice: [
        { label: '仕事を早めに切り上げて、じっくり聞く', sub: '幸福 +3（親子の時間）', w: 1.2, go: () => { H.happy(p, 3); return null; } },
        { label: '自分の経験から全力でアドバイス', sub: '感謝されるか、うざがられるか（ルーレット）', w: 1, go: () => ({ cat: 'family', icon: '🗨️', title: 'アドバイスの結果', src: ['game'], img: 'ev/k_parentup', stat: [['brain', .6], ['charm', .8]],
          out: [{ p: 50, label: '「さすがだね」と言われた', desc: '幸福 +5', tone: 'good', fx: () => H.happy(p, 5) },
                { p: 50, label: '「時代が違うんだよ」', desc: '幸福 -1', tone: 'bad', fx: () => H.happy(p, -1) }] }) },
        { label: 'お小遣いで解決する', sub: '-10万円・幸福 +1', w: .7, go: () => { H.money(p, -10, '子どもへのお小遣い'); H.happy(p, 1); return null; } },
      ] };
  },
  shumi(p, H) {
    if (H.age(p) < 62 || (working(p) && H.age(p) < 66)) return null;
    return { cat: 'life', icon: '🌱', title: '定年後、はじめての趣味仲間', src: ['game'], img: 'ev/l_garden',
      text: '名刺がない自己紹介は、思ったより難しい。「前は部長でした」は、ここでは何の役にも立たない。',
      choice: [
        { label: '市民農園のサークルに入る', sub: '-5万円・幸福 +3・健康 +2', w: 1.2, go: () => { H.money(p, -5, 'サークルの会費'); H.happy(p, 3); H.health(p, 2); return null; } },
        { label: '大学の公開講座に通う', sub: '-10万円・幸福 +2・頭脳 +1', w: 1, go: () => { H.money(p, -10, '公開講座'); H.happy(p, 2); statUp(p, 'brain', 1, H); return null; } },
        { label: '家でテレビと過ごす', sub: '幸福 +1・健康 -2', w: .8, go: () => { H.happy(p, 1); H.health(p, -2); return null; } },
      ] };
  },
};
function need(ok, why, c) { return ok ? c : Object.assign(c, { off: true, sub: `🔒${why}` }); }

// マスの種類ごとに出るもの
const BY_K = {
  w: ['overtime', 'harass', 'daiko', 'meeting', 'yakushoku', 'ai', 'mental', 'kaigoRishoku', 'yukyu', 'kaigiZero'],
  m: ['subsc', 'ribo', 'neage', 'kinri', 'rougo', 'oshi', 'shogaku', 'fire', 'kaden'],
  f: ['konkatsu', 'giri', 'wanope', 'kyoiku', 'shinro', 'jukunen', 'akiya', 'kaigoRishoku', 'ohitori', 'kidTalk'],
  h: ['mental', 'karada', 'yakegui', 'yukyu', 'shumi'],
  l: ['enjo', 'madoguchi', 'ohitori', 'neage', 'akiya', 'meeting', 'reunion', 'kaden', 'shumi'],
  o: ['fire', 'ai', 'rougo', 'konkatsu', 'oshi', 'reunion', 'kaigiZero'],
};
function realEvent(p, sq, H) {
  const ks = (BY_K[sq.k] || []).slice();
  const seen = p.flags.realSeen = p.flags.realSeen || [];
  const order = ks.filter(k => !seen.includes(k)).sort(() => H.rnd() - .5).sort((a, b) => (b === 'shinro') - (a === 'shinro'));
  for (const k of order) { const n = R[k](p, H); if (n) { seen.push(k); return n; } }
  return null;
}
JD.REAL = R; JD.realEvent = realEvent;

const prevEventFor = JD.eventFor;
JD.eventFor = function (p, sq, H) {
  // 大人になってから（学生・子どもは除く）、ふつうのマスのおよそ4割（パーティーモードは5割）で「大人のリアル」
  if (BY_K[sq.k] && H.age(p) >= 22 && !p.student && H.rnd() < (H.party && H.party() ? .5 : .4)) { const n = realEvent(p, sq, H); if (n) return n; }
  return prevEventFor(p, sq, H);
};
})();
