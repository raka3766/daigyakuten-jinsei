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

// このファイルで使う出典（data.js にないもの）
Object.assign(SRC, {
  harass:  { t: '厚生労働省「職場のハラスメントに関する実態調査」（令和5年度）', u: '' },
  rougo:   { t: '金融審議会 市場ワーキング・グループ報告書「高齢社会における資産形成・管理」（2019年）', u: '' },
  rishokuK:{ t: '総務省「就業構造基本調査」（2022年）介護・看護のための離職者', u: '' },
  akiya:   { t: '総務省「住宅・土地統計調査」（2023年）空き家', u: '' },
  rikon:   { t: '厚生労働省「人口動態統計」離婚（同居期間別）', u: '' },
});

const R = {
  /* ───── 仕事 ───── */
  overtime(p, H) {
    if (!working(p) || self(p)) return null;
    return { cat: 'work', icon: '🕖', title: '定時で帰りにくい空気', src: ['game'], img: 'ev/r_teiji',
      text: '仕事は終わった。でも上司はまだ席にいる。「お先に失礼します」の一言が、なぜかこんなに重い。',
      choice: [
        { label: '堂々と定時で帰る', sub: '幸福 +2・評価はルーレット', w: 1, go: () => ({ cat: 'work', icon: '🚪', title: '翌日の空気', src: ['game'], img: 'ev/r_teiji', stat: [['charm', 1], ['brain', .5]],
          out: [{ p: 55, label: '意外と何も言われない', desc: '幸福 +2', tone: 'good', fx: () => H.happy(p, 2) },
                { p: 45, label: '「最近の若い人は…」と言われた', desc: '幸福 +1・年収 -1%', tone: 'bad', fx: () => { H.happy(p, 1); H.payUp(p, .99); } }] }) },
        { label: 'なんとなく残る（サービス残業）', sub: '健康 -3・幸福 -2', w: 1.5, go: () => { H.health(p, -3); H.happy(p, -2); return null; } },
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
        { label: '転職サイトに登録する', sub: '年収はルーレット', w: 1, go: () => ({ cat: 'work', icon: '💼', title: '転職の結果', src: ['rishoku'], img: 'ev/a_interview', stat: [['brain', .8], ['charm', .8]],
          out: [{ p: 40, label: 'ホワイト企業に転職！', desc: '年収 +8%・幸福 +4', tone: 'good', fx: () => { H.payUp(p, 1.08); H.happy(p, 4); } },
                { p: 45, label: '年収は少し下がったが平和', desc: '年収 -5%・幸福 +3', tone: 'neutral', fx: () => { H.payUp(p, .95); H.happy(p, 3); } },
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
        { label: '学び直す（オンライン講座）', sub: '-30万円・頭脳 +1・年収 +5%', w: 1, go: () => { H.money(p, -30, '学び直し'); statUp(p, 'brain', 1, H); H.payUp(p, 1.05); return null; } },
        { label: 'AIに仕事を任せて楽をする', sub: '幸福 +2・ルーレット', w: 1, go: () => ({ cat: 'work', icon: '🤖', title: '任せた結果', src: ['game'], img: 'ev/r_ai', stat: [['brain', 1], ['luck', .5]],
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
    return { cat: 'money', icon: '💳', title: '「毎月の支払いは一定です」', src: ['game'], img: 'ev/r_ribo',
      text: 'カード会社から「リボ払いでポイント10倍！」。毎月の支払いは一定、元本はなかなか減らない。',
      choice: [
        { label: '断る', sub: '何も起きない（それがいちばん）', w: 1.5, go: () => null },
        { label: 'リボにする', sub: 'いまは楽。あとがこわい', w: .6, go: () => ({ cat: 'money', icon: '💳', title: '半年後の明細', src: ['game'], img: 'ev/r_ribo', stat: [['brain', 1]],
          out: [{ p: 30, label: '早めに気づいて一括返済', desc: '-10万円', tone: 'neutral', fx: () => H.money(p, -10, 'リボの返済') },
                { p: 70, label: '手数料が雪だるま式に', desc: '-60万円・幸福 -3', tone: 'bad', fx: () => { H.money(p, -60, 'リボの手数料'); H.happy(p, -3); } }] }) },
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
      text: `ローン残り ${fm(p.loan.left)}。変動金利を選んだのは「みんなそうしてるから」だった。`,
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
        { label: 'iDeCo・NISAで積立を増やす', sub: '積立 +年12万円・手取りは減る', w: 1.2, go: () => { p.yearly = (p.yearly || 0) + 12; return null; } },
        { label: '「なんとかなる」と忘れる', sub: '幸福 +1', w: 1, go: () => { H.happy(p, 1); return null; } },
        { label: '生涯現役で働くと決める', sub: '根性 +1・健康 +1', w: .8, go: () => { statUp(p, 'grit', 1, H); H.health(p, 1); return null; } },
      ] };
  },
  oshi(p, H) {
    if (H.age(p) > 60) return null;
    return { cat: 'money', icon: '💖', title: '推し活に課金', src: ['game'], img: 'ev/r_oshi',
      text: '推しが尊い。グッズ、遠征、ランダム特典。「推しは推せるときに推せ」が合言葉。',
      choice: [
        { label: '全力で推す', sub: '-40万円・幸福 +5', w: 1, go: () => { H.money(p, -40, '推し活'); H.happy(p, 5); return null; } },
        { label: '予算を決めて推す', sub: '-10万円・幸福 +2', w: 1.2, go: () => { H.money(p, -10, '推し活'); H.happy(p, 2); return null; } },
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
    if (!p.kids.length || H.age(p) > 55) return null;
    return { cat: 'family', icon: '🍼', title: 'ワンオペ育児の限界', src: ['ikukyu'], img: 'ev/r_wanope',
      text: '夜泣き、保育園のお迎え、熱で呼び出し。「手伝おうか？」の一言に、「手伝う」ではなく「やる」のだと返したくなる。',
      choice: [
        { label: '夫婦で家事を分担し直す', sub: '愛嬌しだい', w: 1, go: () => ({ cat: 'family', icon: '🤝', title: '話し合いの結果', src: ['ikukyu'], img: 'ev/r_wanope', stat: [['charm', 1], ['brain', .5]],
          out: [{ p: 55, label: 'いいチームになった', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
                { p: 45, label: 'その場だけだった', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) }] }) },
        { label: '家事代行・時短家電に頼る', sub: '-30万円・幸福 +3', w: 1, go: () => { H.money(p, -30, '家事代行'); H.happy(p, 3); return null; } },
        need(working(p) && !self(p), '会社員などで選べる', { label: '時短勤務にする', sub: '年収 -15%・幸福 +3・健康 +2', w: .8, go: () => { H.payUp(p, .85); H.happy(p, 3); H.health(p, 2); return null; } }),
      ] };
  },
  kyoiku(p, H) {
    if (!p.kids.length || H.age(p) < 35 || H.age(p) > 58) return null;
    return { cat: 'family', icon: '🎒', title: '子どもの教育費の現実', src: ['gakushu', 'jasso'], img: 'ev/r_kyoikuhi',
      text: '幼稚園から大学まで、すべて公立でもおよそ1000万円、私立中心だと2000万円をこえることも。子どもは「みんな塾に行ってる」と言う。',
      choice: [
        { label: '私立・塾にお金をかける', sub: `-${fm(150 * p.kids.length)}・子の将来に期待`, w: 1, go: () => { H.money(p, -150 * p.kids.length, '教育費'); H.happy(p, 1); return null; } },
        { label: '公立でのびのび', sub: '-30万円', w: 1.3, go: () => { H.money(p, -30, '教育費'); return null; } },
        { label: '奨学金も考えてもらう', sub: '幸福 -1', w: .7, go: () => { H.happy(p, -1); return null; } },
      ] };
  },
  jukunen(p, H) {
    if (!p.married || H.age(p) < 55) return null;
    return { cat: 'family', icon: '💔', title: '熟年離婚の危機？', src: ['rikon'], img: 'ev/r_jukunen',
      text: '定年後、一日中家にいる配偶者。「亭主元気で留守がいい」とはよく言ったもの。離婚のうち約2割は同居20年以上の夫婦。',
      choice: [
        { label: '家事を覚えて趣味も持つ', sub: '愛嬌しだい', w: 1.2, go: () => ({ cat: 'family', icon: '🍳', title: '夫婦の行方', src: ['rikon'], img: 'ev/r_jukunen', stat: [['charm', 1.2]],
          out: [{ p: 80, label: '第二の新婚生活', desc: '幸福 +4', tone: 'good', fx: () => H.happy(p, 4) },
                { p: 20, label: 'それでも離婚届が置かれていた', desc: '離婚', tone: 'bad', fx: () => H.divorce(p) }] }) },
        { label: '今までどおり', sub: 'ルーレット', w: 1, go: () => ({ cat: 'family', icon: '📺', title: '夫婦の行方', src: ['rikon'], img: 'ev/r_jukunen', stat: [['charm', 1]],
          out: [{ p: 70, label: 'なんだかんだ平和', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) },
                { p: 30, label: '離婚届を突きつけられた', desc: '離婚', tone: 'bad', fx: () => H.divorce(p) }] }) },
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
    return { cat: 'health', icon: '🌧️', title: '朝、体が動かない', src: ['utsu'], img: 'ev/r_mental',
      text: '目は覚めているのに、布団から出られない。うつ病などの気分の不調は、一生のうちに十数人に1人が経験するといわれる。',
      choice: [
        { label: '休職して治療する', sub: '年収 -10%・健康 +6・幸福 +2', w: 1.2, go: () => { H.payUp(p, .9); H.health(p, 6); H.happy(p, 2); return null; } },
        { label: '無理して出社する', sub: 'ルーレット', w: 1, go: () => ({ cat: 'health', icon: '🌧️', title: 'その後', src: ['utsu'], img: 'ev/r_mental', stat: [['grit', 1], ['sport', .5]],
          out: [{ p: 50, label: 'なんとか持ち直した', desc: '健康 -2', tone: 'neutral', fx: () => H.health(p, -2) },
                { p: 50, label: '長期の休職に…', desc: '年収 -20%・健康 -6・幸福 -4', tone: 'bad', fx: () => { H.payUp(p, .8); H.health(p, -6); H.happy(p, -4); } }] }) },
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
        { label: '趣味の仲間を作る', sub: '幸福 +3・愛嬌 +1', w: 1.2, go: () => { H.happy(p, 3); statUp(p, 'charm', 1, H); return null; } },
        { label: '見守りサービスと終活', sub: '-20万円・幸福 +1', w: 1, go: () => { H.money(p, -20, '終活'); H.happy(p, 1); return null; } },
        { label: '気ままに暮らす', sub: '幸福 +1', w: 1, go: () => { H.happy(p, 1); return null; } },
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
};
function need(ok, why, c) { return ok ? c : Object.assign(c, { off: true, sub: `🔒${why}` }); }

// マスの種類ごとに出るもの
const BY_K = {
  w: ['overtime', 'harass', 'daiko', 'meeting', 'yakushoku', 'ai', 'mental', 'kaigoRishoku'],
  m: ['subsc', 'ribo', 'neage', 'kinri', 'rougo', 'oshi', 'shogaku', 'fire'],
  f: ['konkatsu', 'giri', 'wanope', 'kyoiku', 'jukunen', 'akiya', 'kaigoRishoku', 'ohitori'],
  h: ['mental', 'karada', 'yakegui'],
  l: ['enjo', 'madoguchi', 'ohitori', 'neage', 'akiya', 'meeting'],
  o: ['fire', 'ai', 'rougo', 'konkatsu', 'oshi'],
};
function realEvent(p, sq, H) {
  const ks = (BY_K[sq.k] || []).slice();
  const seen = p.flags.realSeen = p.flags.realSeen || [];
  const order = ks.filter(k => !seen.includes(k)).sort(() => H.rnd() - .5);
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
