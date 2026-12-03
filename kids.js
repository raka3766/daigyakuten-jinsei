/* 大逆転人生 — 生まれ（0歳）と子ども時代（〜18歳）のイベント
   data.js のあとに読み込み、window.JD に追加する。
   数値は research/birth.json・research/prefectures.json（どちらも出典・URLつき）から。
   「目安」と書いたものは公的な値を確認できなかったゲーム上の推定。 */
(function () {
'use strict';
const JD = window.JD;
const { FAMILY, EDU, fm } = JD;
const PREF = window.PREF || [];   // [名前, 出生数, 大学進学率, 月給(千円), 地域区分]
const pct = x => Math.max(0, Math.min(100, x));
const r1 = x => Math.round(x * 10) / 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ───────── 出典（子ども時代） ───────── */
Object.assign(JD.SRC, {
  births25: { t: '厚生労働省「令和7年人口動態統計（確定数）」都道府県別出生数', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/kakutei25/dl/05_gaikyouR07.pdf' },
  births24: { t: '厚生労働省「令和6年人口動態統計（確定数）」出生順位・母の年齢', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/kakutei24/dl/15_gaikyouR06.pdf' },
  houkoku24:{ t: '厚生労働省「人口動態統計 令和6年 報告書」出生時の体重・早産', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/houkoku24/dl/02.pdf' },
  geppo24:  { t: '厚生労働省「人口動態統計月報（概数）令和6年12月分」月別出生数', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/geppo/m2024/dl/toukeihyo_12.pdf' },
  kiso25:   { t: '厚生労働省「2025年 国民生活基礎調査の概況」児童のいる世帯・子どもの貧困率', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/k-tyosa/k-tyosa25/dl/03.pdf' },
  hitori:   { t: '厚生労働省「令和3年度 全国ひとり親世帯等調査」', u: 'https://www.mhlw.go.jp/toukei/list/86-1.html' },
  doukou16: { t: '国立社会保障・人口問題研究所「第16回出生動向基本調査」夫婦の子ども数', u: 'https://www.ipss.go.jp/ps-doukou/j/db_16/db_16HoukokuBaseData.html' },
  chinginP: { t: '厚生労働省「令和7年賃金構造基本統計調査」都道府県別 所定内給与額', u: 'https://www.mhlw.go.jp/toukei/itiran/roudou/chingin/kouzou/z2025/index.html' },
  univP:    { t: '文部科学省「令和7年度学校基本統計」出身高校の所在地県別 大学入学者（県別進学率はゲーム用の計算値）', u: 'https://www.mext.go.jp/content/20251226-mxt_chousa01-000044291_01.pdf' },
  youji:    { t: '文部科学省「幼児教育の現状」（2023年度）保育所・幼稚園・こども園の利用', u: 'https://www.mext.go.jp/content/20251022-mxt_youji-000045487_2.pdf' },
  kanja:    { t: '厚生労働省「令和5年 患者調査」子どもの受療率', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/kanja/23/dl/jyuryouritu.pdf' },
  hoken25:  { t: '文部科学省「令和7年度 学校保健統計」視力・むし歯・身長', u: 'https://www.mext.go.jp/content/20260213-mxt_chousa01-000046876_1.pdf' },
  futoko:   { t: '文部科学省「令和6年度 児童生徒の問題行動・不登校等調査」いじめ・不登校・中退', u: 'https://www.mext.go.jp/content/20251106-mxt_jidou01-000045738_3.pdf' },
  gakuryoku:{ t: '文部科学省「令和7年度 全国学力・学習状況調査」塾・家庭教師', u: 'https://www.mext.go.jp/content/20260827-mxt_chousa02-000044035-01.pdf' },
  ses:      { t: '福岡教育大学（文科省委託）「経年変化分析調査・保護者調査の分析」世帯年収・学習時間と学力（2026年3月）', u: 'https://www.mext.go.jp/content/20260622-mxt_chousa02-000050618-03.pdf' },
  gakko25:  { t: '文部科学省「令和7年度 学校基本統計」私立中学・高校の在籍割合', u: 'https://www.mext.go.jp/content/20251226-mxt_chousa01-000044291_01.pdf' },
  tokyoShin:{ t: '東京都教育委員会「公立中学校等卒業者の進路状況調査」', u: 'https://www.kyoiku.metro.tokyo.lg.jp/ja/information/press/2026/07/2026073006' },
  bukatsu:  { t: '笹川スポーツ財団「中学生の部活動と保護者に関する調査」（2025年）', u: 'https://www.ssf.or.jp/files/jhs_and_parents_2024_f.pdf' },
  net24:    { t: 'こども家庭庁「令和6年度 青少年のインターネット利用環境実態調査」', u: 'https://www.cfa.go.jp/policies/youth-kankyou/internet_research/' },
  carer:    { t: '厚生労働省 委託調査「ヤングケアラーの実態に関する調査研究」', u: 'https://www.mhlw.go.jp/content/10601000/001510066.pdf' },
  ido:      { t: '総務省「令和2年国勢調査」5年前の住所／社人研「第9回人口移動調査」', u: 'https://www.stat.go.jp/data/kokusei/2020/kekka/pdf/outline_05.pdf' },
  rikon:    { t: '社人研『人口統計資料集2026』親権を行う子のいる離婚', u: 'https://www.ipss.go.jp/syoushika/tohkei/Data/Popular2026/T06-15.files/sheet001.htm' },
  eiyou:    { t: '厚生労働省「国民健康・栄養調査 特別集計（平成30年・令和元年）」身長の平均と標準偏差', u: 'https://www.mhlw.go.jp/bunya/kenkou/dl/kenkou_eiyou_chousa_tokubetsushuukei_h30-r01.pdf' },
  minkan2:  { t: '民間調査（学研教育総合研究所「小学生白書」・ジブラルタ生命 15〜18歳調査など）', u: 'https://www.gakken.jp/kyouikusouken/' },
  jisshu:   { t: 'JSC「学校等の管理下の災害」学校でのけがの発生率', u: 'https://www.mext.go.jp/sports/content/20250723-spt_kensport01-000043908_4.pdf' },
  pet:      { t: 'ペットフード協会「令和6年 全国犬猫飼育実態調査」', u: 'https://www.meti.go.jp/statistics/toppage/report/minikaisetsu/hitokoto_kako/20250606hitokoto.html' },
});

/* ───────── 地域 ───────── */
const REGIONS = [
  { n: '北海道・東北', ps: ['北海道', '青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'] },
  { n: '関東', ps: ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'] },
  { n: '中部', ps: ['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'] },
  { n: '近畿', ps: ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'] },
  { n: '中国・四国', ps: ['鳥取県', '島根県', '岡山県', '広島県', '山口県', '徳島県', '香川県', '愛媛県', '高知県'] },
  { n: '九州・沖縄', ps: ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'] },
];
const prefRow = n => PREF.find(r => r[0] === n) || ['東京都', 85090, 75.8, 418.3, '大都市'];
const NAT = { univ: 58.6, wage: 340.6 };
function pickWeighted(items, w, rnd) {
  const tot = items.reduce((s, x) => s + w(x), 0); let r = rnd() * tot;
  for (const x of items) { r -= w(x); if (r <= 0) return x; }
  return items[items.length - 1];
}
function setPref(p, name) {
  const r = prefRow(name);
  p.kid.pref = r[0]; p.kid.area = r[4]; p.kid.univ = r[2]; p.kid.wage = r[3];
}

/* ───────── 子どもの状態 ───────── */
// acad = 学力の偏差値（平均50・標準偏差10）。sport = 運動の得意さ（同）。
function kidInit(p) {
  p.kid = p.kid || { pref: '', area: '', univ: NAT.univ, wage: NAT.wage, form: 'two', sib: 'mid', month: 4, early: false, lbw: false,
    acad: 50, sport: 50, juku: false, lesson: '', club: '', hs: '', priv: false, bullied: false, futoko: false, carer: false, glasses: false, height: 0, famCost: 0, moves: 0, pet: '' };
  return p.kid;
}
const ageStage = a => a < 4 ? 0 : a < 12 ? 1 : a < 19 ? 2 : a < 35 ? 3 : a < 60 ? 4 : 5;
JD.ageStage = ageStage;
JD.portrait = (p, age) => p.char ? `img/ch_${p.char}_${ageStage(age)}.jpg` : '';

/* ───────── 0歳：生まれ（ゲーム開始時に全員ぶん） ───────── */
function birthNodes(p, H) {
  const k = kidInit(p);
  return [nPlace(p, H)];   // 場所→家庭→きょうだい→誕生→顔 の順に、前の結果を使ってつなげる
}
function nPlace(p, H) {
  const tot = PREF.reduce((s, r) => s + r[1], 0) || 1;
  const out = REGIONS.map(R => {
    const b = R.ps.reduce((s, n) => s + prefRow(n)[1], 0);
    return { p: r1(b / tot * 100), label: R.n, desc: '', tone: 'neutral', fx: () => {
      const n = pickWeighted(R.ps, x => prefRow(x)[1], H.rnd); setPref(p, n);
      const r = prefRow(n);
      H.log(p, `${n}で生まれた`);
      return { cat: 'birth', icon: '🗾', title: `${n}で生まれた`, src: ['births25', 'univP', 'chinginP'], info: true, img: r[4] === '地方' ? 'ev/b_rural' : 'ev/b_hospital',
        text: `${n}の出生数は年${r[1].toLocaleString()}人（2025年）。地域は「${r[4]}」。この県の大学進学率は約${r[2]}%（全国58.6%）、平均月給は${(r[3] / 10).toFixed(1)}万円（全国34.1万円）。育つ場所は、進学や将来の収入に影響します。`,
        fx: () => nHome(p, H) };
    } };
  });
  return { cat: 'birth', icon: '🗾', title: '0歳：どこで生まれた？', src: ['births25'], img: 'ev/b_hospital',
    text: '2025年に生まれた赤ちゃんは約67万人。地方ごとの出生数の割合で、生まれる場所が決まります。', out };
}
function nHome(p, H) {
  // ひとり親：子どもの約7〜8%（目安）。児童のいる世帯の平均所得は857万円で全世帯（575万円）より高い
  const area = () => p.kid.area, w = p.kid.wage || NAT.wage;
  const cityAdj = clamp((w - NAT.wage) / 80, -1, 1) * 4;   // 給料の高い県ほど高所得の家庭が多い（ゲーム上の調整）
  const two = [['low', 12 - cityAdj], ['mid', 47], ['upper', 22], ['rich', 11.5 + cityAdj]];
  const out = [
    { p: 5.5, label: 'ひとり親・年収300万円未満', desc: 'ひとり親世帯の貧困率は44.7%。', tone: 'bad', fx: () => { p.kid.form = 'single'; H.setFamily(p, 'low'); return nSibs(p, H); } },
    { p: 2, label: 'ひとり親・年収300万円以上', desc: '', tone: 'neutral', fx: () => { p.kid.form = 'single'; H.setFamily(p, 'mid'); return nSibs(p, H); } },
    ...two.map(([f, v]) => ({ p: r1(v * .925), label: '両親・' + FAMILY[f].n.replace('世帯', ''), desc: '', tone: f === 'low' ? 'bad' : f === 'mid' ? 'neutral' : 'good', fx: () => { p.kid.form = 'two'; H.setFamily(p, f); return nSibs(p, H); } })),
  ];
  return { cat: 'birth', icon: '🏠', title: '0歳：どんな家庭に生まれた？', src: ['kiso25', 'hitori'], img: p.kid.area === '大都市' ? 'ev/b_apart' : 'ev/b_rich',
    mods: cityAdj ? [`${p.kid.pref || ''}：${cityAdj > 0 ? '高所得の家庭がやや多い' : '高所得の家庭がやや少ない'}`] : [],
    text: '児童のいる世帯の平均所得は857.3万円、子どもの貧困率は11.0%（2024年）。ひとり親の家庭で育つ子は約7〜8%（目安）。家の豊かさは、塾・習い事・学費の支援に影響します。', out };
}
function nSibs(p, H) {
  return { cat: 'birth', icon: '👨‍👩‍👧‍👦', title: '0歳：きょうだいは？', src: ['births24', 'doukou16'], img: 'ev/b_bigfam',
    text: '出生順位は第1子47.0%・第2子36.2%・第3子以上16.8%（2024年）。夫婦の子どもの数は2人が50.8%。きょうだいが多いほど、親の支援は分け合うことに。',
    out: [
      { p: 11, label: 'ひとりっ子', desc: '親の支援を独り占め。', tone: 'neutral', fx: () => { p.kid.sib = 'only'; p.kid.famCost -= 30; return nBaby(p, H); } },
      { p: 36, label: '長子（下にきょうだい）', desc: '', tone: 'neutral', fx: () => { p.kid.sib = 'first'; return nBaby(p, H); } },
      { p: 36.2, label: '2番目の子', desc: '', tone: 'neutral', fx: () => { p.kid.sib = 'second'; return nBaby(p, H); } },
      { p: 16.8, label: '3番目以降の子', desc: 'にぎやか。親の支援は少なめ。', tone: 'neutral', fx: () => { p.kid.sib = 'third'; p.kid.famCost += 40; H.happy(p, 1); return nBaby(p, H); } },
    ] };
}
function nBaby(p, H) {
  const lbw = p.sex === 'f' ? 11.0 : 8.6;
  return { cat: 'birth', icon: '👶', title: '0歳：誕生の日', src: ['houkoku24'], img: 'ev/b_nicu',
    text: `2,500g未満で生まれる赤ちゃん（低出生体重児）は${p.sex === 'f' ? '女の子' : '男の子'}で${lbw}%、早産（37週未満）は5.9%（2024年）。乳児死亡率は出生千人あたり1.8と世界でも最も低い水準。`,
    out: [
      { p: r1(100 - lbw - 2), label: '元気に生まれた', desc: '', tone: 'good', fx: () => { H.health(p, 3); return nLooks(p, H); } },
      { p: r1(lbw - 3.5), label: '小さめに生まれた（2,500g未満）', desc: 'すくすく育った。健康 -2', tone: 'neutral', fx: () => { p.kid.lbw = true; H.health(p, -2); return nLooks(p, H); } },
      { p: 3.5, label: '早産でNICUへ', desc: '保育器で数週間。健康 -5', tone: 'bad', fx: () => { p.kid.lbw = true; H.health(p, -5); return nLooks(p, H); } },
      { p: 2, label: 'ふたごだった！', desc: '多胎は出生児の約2%（目安）', tone: 'good', fx: () => { p.kid.twin = true; H.happy(p, 2); return nLooks(p, H); } },
    ] };
}
const MONTHS = [54624, 51884, 52470, 56563, 59144, 55313, 62306, 60698, 58059, 60213, 54917, 59870];
function nLooks(p, H) {
  // 顔は運で決まる（性別ごとに6タイプ）。誕生月は月別の出生数から
  const n = 1 + Math.floor(H.rnd() * 6);
  p.char = (p.sex === 'f' ? 'f' : 'm') + n;
  const mi = MONTHS.indexOf(pickWeighted(MONTHS, x => x, H.rnd));
  p.kid.month = mi + 1; p.kid.early = mi <= 2;   // 1〜3月生まれ＝早生まれ
  const lefty = H.rnd() < .095;
  p.kid.lefty = lefty;
  const tall = H.rnd();
  return { cat: 'birth', icon: '🎂', title: `${p.kid.month}月生まれの${p.sex === 'f' ? '女の子' : '男の子'}`, src: ['geppo24', 'minkan2'], info: true, portrait: `img/ch_${p.char}_0.jpg`,
    text: `顔立ちは運で決まりました。誕生月は月別の出生数（7月が最多・2月が最少）から。${p.kid.early ? '1〜3月の「早生まれ」は、小学校の低学年では同じ学年の中で体も学力も不利になりやすいと言われます（成長とともに差は縮まる）。' : ''}${lefty ? '左利き（約9.5%）。' : ''}`,
    fx: () => { if (p.kid.early) { p.kid.acad -= 2; p.kid.sport -= 3; } return JD.nStats ? JD.nStats(p, H) : null; } };
}

/* ───────── 子ども時代のマス（k） ───────── */
const K = {
  // 0〜6歳
  preschool(p, H) {
    return { cat: 'edu', icon: '🧸', title: '3歳：どこに通う？', src: ['youji'], img: 'ev/b_nursery',
      text: '3歳児の通い先は、保育所45%・幼稚園29%・認定こども園22%・どこにも通わない7%（2023年度）。共働き世帯が増え、保育所が最も多い。',
      out: [
        { p: 43, label: '保育園', desc: '友だちがたくさん。', tone: 'neutral', fx: () => { p.kid.pre = 'hoiku'; H.happy(p, 1); } },
        { p: 28, label: '幼稚園', desc: '', tone: 'neutral', fx: () => { p.kid.pre = 'yochi'; H.happy(p, 1); } },
        { p: 22, label: '認定こども園', desc: '', tone: 'neutral', fx: () => { p.kid.pre = 'kodomo'; H.happy(p, 1); } },
        { p: 7, label: '家で過ごす', desc: '', tone: 'neutral', fx: () => { p.kid.pre = 'home'; } },
      ] };
  },
  fever(p, H) {
    return { cat: 'health', icon: '🤒', title: '高い熱が出た', src: ['kanja'], img: 'ev/c_fever',
      text: '1〜4歳の外来受療率は1日あたり人口10万人に6,291人（約16人に1人が毎日どこかで受診）。入院は0歳で特に多い。',
      out: [
        { p: 80, label: '数日で治った', desc: '', tone: 'neutral' },
        { p: 16, label: '何度も通院', desc: '健康 -1', tone: 'bad', fx: () => H.health(p, -1) },
        { p: 4, label: '肺炎で入院（目安）', desc: '健康 -4', tone: 'bad', fx: () => H.health(p, -4) },
      ] };
  },
  move(p, H) {
    // 0〜4歳の26.6%が5年のあいだに引っ越す。県をまたぐのは引っ越しの約2割
    return { cat: 'life', icon: '📦', title: '引っ越し', src: ['ido'], img: 'ev/b_move',
      text: '5年前と住所が違う子どもは0〜4歳で26.6%、5〜9歳で33.3%（2020年）。県をまたぐ引っ越しはそのうち約2割。',
      out: [
        { p: 70, label: '引っ越さなかった', desc: '', tone: 'neutral' },
        { p: 24, label: '同じ県の中で引っ越し', desc: '', tone: 'neutral', fx: () => { p.kid.moves++; } },
        { p: 6, label: '別の県へ引っ越し', desc: '友だちとお別れ。幸福 -1', tone: 'bad', fx: () => {
          const n = pickWeighted(PREF.map(r => r[0]).filter(x => x !== p.kid.pref), x => prefRow(x)[1], H.rnd);
          setPref(p, n); p.kid.moves++; H.happy(p, -1); H.log(p, `${n}へ引っ越し`); } },
      ] };
  },
  pet(p, H) {
    return { cat: 'family', icon: '🐕', title: '家に動物がやってきた？', src: ['pet'], img: 'ev/c_puppy',
      text: '飼われている猫は約916万頭、犬は約679万頭（2024年）。犬・猫を飼っている世帯はそれぞれ1割弱（目安）。',
      out: [
        { p: 9, label: '犬を飼い始めた', desc: '幸福 +2', tone: 'good', fx: () => { p.kid.pet = 'dog'; H.happy(p, 2); } },
        { p: 9, label: '猫を飼い始めた', desc: '幸福 +2', tone: 'good', fx: () => { p.kid.pet = 'cat'; H.happy(p, 2); } },
        { p: 82, label: 'ペットはいない', desc: '', tone: 'neutral' },
      ] };
  },
  lesson(p, H) {
    const poor = p.family === 'low';
    return { cat: 'edu', icon: '🏊', title: '習い事を始める？', src: ['minkan2'], img: 'ev/c_piano',
      text: '小学生の約8割が何かしらの習い事をしている。1位は水泳24.5%、2位は英会話17.5%（民間調査）。' + (poor ? '家計が苦しく、月謝が負担になります。' : ''),
      choice: [
        { label: '水泳', w: 25, sub: '運動 +4・健康 +3', go: () => { p.kid.lesson = 'swim'; p.kid.sport += 4; H.health(p, 3); p.kid.famCost += 30; return null; } },
        { label: '英会話', w: 18, sub: '学力 +2', go: () => { p.kid.lesson = 'eng'; p.kid.acad += 2; p.kid.famCost += 40; return null; } },
        { label: 'ピアノ', w: 12, sub: '幸福 +2・学力 +1', go: () => { p.kid.lesson = 'piano'; p.kid.acad += 1; H.happy(p, 2); p.kid.famCost += 40; return null; } },
        { label: 'サッカー・野球', w: 15, sub: '運動 +5', go: () => { p.kid.lesson = 'ball'; p.kid.sport += 5; H.happy(p, 1); p.kid.famCost += 25; return null; } },
        { label: 'やらない', w: poor ? 40 : 20, sub: '', go: () => null },
      ] };
  },
  // 6〜12歳
  bully(p, H) {
    const q = 12 + (p.kid.moves ? 3 : 0);
    return { cat: 'life', icon: '😢', title: '学校での人間関係', src: ['futoko'], img: 'ev/c_alone',
      text: 'いじめの認知件数は年76.9万件、児童生徒1,000人あたり61.3件（2024年度）。認知されないものも多いと考えられています。',
      mods: p.kid.moves ? ['転校したばかり：+3%'] : [],
      out: [
        { p: q, label: 'いじめを受けた', desc: '幸福 -4', tone: 'bad', fx: () => { p.kid.bullied = true; H.happy(p, -4); } },
        { p: 18, label: 'いじめを見て見ぬふり', desc: '幸福 -1', tone: 'neutral', fx: () => H.happy(p, -1) },
        { p: 100 - q - 18, label: '友だちとうまくいった', desc: '幸福 +2', tone: 'good', fx: () => H.happy(p, 2) },
      ] };
  },
  futoko(p, H) {
    const a = H.age(p), base = a < 12 ? 2.3 : a < 15 ? 6.8 : 2.3;
    const q = r1(base * (p.kid.bullied ? 3 : 1));
    return { cat: 'life', icon: '🚪', title: '学校に行きたくない朝', src: ['futoko'], img: 'ev/t_futoko',
      text: `不登校の子は小学生2.3%・中学生6.8%（約15人に1人）・高校生2.3%（2024年度）。過去最多が続いています。`,
      mods: p.kid.bullied ? ['いじめを受けた：3倍（目安）'] : [],
      out: [
        { p: q, label: '不登校になった', desc: 'フリースクールなどで過ごす。学力 -4・幸福 -3', tone: 'bad', fx: () => { p.kid.futoko = true; p.kid.acad -= 4; H.happy(p, -3); } },
        { p: 100 - q, label: '休み休みでも通えた', desc: '', tone: 'neutral' },
      ] };
  },
  juku(p, H) {
    const a = H.age(p), share = a < 13 ? 44.5 : 59.9, poor = p.family === 'low';
    return { cat: 'edu', icon: '✏️', title: a < 13 ? '塾に通う？' : '高校受験の塾', src: ['gakuryoku', 'ses'], img: 'ev/c_juku',
      text: `塾や家庭教師で勉強している子は小6で${44.5}%、中3で59.9%（2025年）。家で2時間以上勉強する小6の平均点は偏差値56.5、全くしない子は45.1。` + (poor ? '家計が苦しく、月謝が重い。' : ''),
      choice: [
        { label: '塾に通う', w: share * (poor ? .5 : p.family === 'rich' ? 1.4 : 1), sub: '学力 +3', go: () => { p.kid.juku = true; p.kid.acad += 3; H.happy(p, -1); p.kid.famCost += 60; return null; } },
        { label: '家で自分で勉強', w: 30, sub: '学力 +1', go: () => { p.kid.acad += 1; return null; } },
        { label: '遊ぶのに忙しい', w: 100 - share, sub: '幸福 +2・学力 -1', go: () => { p.kid.acad -= 1; H.happy(p, 2); return null; } },
      ] };
  },
  eyes(p, H) {
    const a = H.age(p), q = a < 12 ? 36.1 : a < 15 ? 59.4 : 71.5;
    if (p.kid.glasses) return K.teeth(p, H);
    return { cat: 'health', icon: '👓', title: '学校の視力検査', src: ['hoken25'], img: 'ev/k_eyetest',
      text: `裸眼の視力が1.0未満の子は小学生36.1%・中学生59.4%・高校生71.5%（2025年度）。過去最悪の水準。`,
      out: [{ p: q, label: '1.0未満だった', desc: 'メガネかコンタクトに', tone: 'neutral', fx: () => { p.kid.glasses = true; } },
            { p: 100 - q, label: '視力は良好', desc: '', tone: 'good' }] };
  },
  teeth(p, H) {
    return { cat: 'health', icon: '🦷', title: '歯科検診', src: ['hoken25'], img: 'ev/t_dentist',
      text: 'むし歯（治療済みを含む）がある子は小学校30.8%・中学校25.2%・高校32.8%（2025年度）。',
      out: [{ p: 30.8, label: 'むし歯があった', desc: '歯医者に通う', tone: 'bad', fx: () => H.health(p, -1) }, { p: 69.2, label: 'むし歯なし', desc: '', tone: 'good', fx: () => H.health(p, 1) }] };
  },
  sportsday(p, H) {
    const s = p.kid.sport;
    const win = pct(16 + (s - 50) * 1.2);
    return { cat: 'life', icon: '🏃', title: '運動会のかけっこ', src: ['game'], img: 'ev/c_race',
      mods: [s >= 55 ? '運動が得意' : s <= 45 ? '運動が苦手' : '運動はふつう'].concat(p.kid.early && H.age(p) < 10 ? ['早生まれ'] : []),
      text: '6人で走るかけっこ。体の大きさや運動の得意さで結果が変わる。',
      out: [{ p: win, label: '1等賞！', desc: '幸福 +2', tone: 'good', fx: () => { H.happy(p, 2); p.kid.sport += 1; } },
            { p: 60, label: 'まんなかくらい', desc: '', tone: 'neutral' },
            { p: 100 - win - 60 < 5 ? 5 : 100 - win - 60, label: 'ビリだった', desc: '', tone: 'bad', fx: () => H.happy(p, -1) }] };
  },
  festival(p, H) {
    return { cat: 'life', icon: '🏮', title: '夏祭り', src: ['game'], img: 'ev/c_festival', text: '浴衣で金魚すくい。',
      out: [{ p: 70, label: '楽しかった', desc: '幸福 +2', tone: 'good', fx: () => H.happy(p, 2) }, { p: 30, label: 'お小遣いを使いすぎた', desc: '', tone: 'neutral', fx: () => H.happy(p, 1) }] };
  },
  game(p, H) {
    const a = H.age(p), own = a < 10 ? 32.5 : a < 12 ? 45.4 : a < 13 ? 63.8 : a < 15 ? 82.9 : 97.1;
    return { cat: 'life', icon: '🎮', title: 'ゲームとスマホ', src: ['net24', 'ses'], img: a < 12 ? 'ev/c_game' : 'ev/t_phone',
      text: `自分専用のスマホでネットを使う子は9歳で32.5%、12歳で63.8%、15歳で90.3%（2024年度）。`,
      choice: [
        { label: '時間を決めて遊ぶ', w: 50, sub: '', go: () => { H.happy(p, 1); return null; } },
        { label: '好きなだけ遊ぶ', w: 50, sub: '幸福 +2・学力 -2', go: () => { H.happy(p, 2); p.kid.acad -= 2; return null; } },
      ] };
  },
  library(p, H) {
    return { cat: 'edu', icon: '📚', title: '本の虫', src: ['ses'], img: 'ev/c_library', text: '読書が好きな子は、どの家庭の所得層でも学力が高い傾向があります。',
      out: [{ p: 40, label: '本が大好きになった', desc: '学力 +2', tone: 'good', fx: () => { p.kid.acad += 2; } }, { p: 60, label: 'マンガ派', desc: '幸福 +1', tone: 'neutral', fx: () => H.happy(p, 1) }] };
  },
  divorce(p, H) {
    if (p.kid.form !== 'two') return K.otoshidama(p, H);
    return { cat: 'family', icon: '💔', title: '両親のけんか', src: ['rikon'], img: 'ev/c_argue',
      text: '離婚のおよそ半分（51.3%）は未成年の子がいる夫婦。親の離婚を経験する子は年に約16万人、18歳までに約15%と推計されます（目安）。',
      out: [{ p: 5, label: '両親が離婚した', desc: '幸福 -5・家計が苦しくなることも', tone: 'bad', fx: () => { p.kid.form = 'single'; H.happy(p, -5); if (p.family !== 'low' && H.rnd() < .5) H.setFamily(p, p.family === 'rich' ? 'mid' : 'low', true); } },
            { p: 95, label: '仲直りした', desc: '', tone: 'neutral' }] };
  },
  carer(p, H) {
    const q = H.age(p) < 13 ? 6.5 : 5.7;
    return { cat: 'family', icon: '🤲', title: '家族のお世話', src: ['carer'], img: 'ev/k_carer',
      text: `家族の世話をしている子ども（ヤングケアラー）は小6で6.5%、中2で5.7%。勉強や友だちとの時間が減りがち。`,
      out: [{ p: q, label: 'きょうだいや祖父母の世話をすることに', desc: '学力 -2・幸福 -2', tone: 'bad', fx: () => { p.kid.carer = true; p.kid.acad -= 2; H.happy(p, -2); } },
            { p: 100 - q, label: 'お手伝いくらい', desc: '', tone: 'neutral' }] };
  },
  otoshidama(p, H) {
    const a = H.age(p), avg = a < 12 ? 2.3 : a < 15 ? 3 : 2.8;
    return { cat: 'money', icon: '🧧', title: 'お正月のお年玉', src: ['minkan2'], img: 'ev/k_otoshidama',
      text: `お年玉の平均は小学生23,158円・中学生29,533円・高校生27,724円（民間調査）。`,
      choice: [{ label: '貯金する', w: 2, sub: `+${(avg).toFixed(1)}万円`, go: () => { H.money(p, avg, 'お年玉'); return null; } },
               { label: 'ほしい物を買う', w: 1, sub: '幸福 +2', go: () => { H.happy(p, 2); return null; } }] };
  },
  homework(p, H) {
    return { cat: 'edu', icon: '📝', title: '夏休みの宿題', src: ['game'], img: 'ev/k_homework', text: '最終日まで残っているのは、毎年のこと？',
      out: [{ p: 30, label: '7月中に終わらせた', desc: '学力 +1', tone: 'good', fx: () => { p.kid.acad += 1; } }, { p: 50, label: 'ふつうに終わった', desc: '', tone: 'neutral' }, { p: 20, label: '最終日に徹夜', desc: '', tone: 'bad', fx: () => H.happy(p, -1) }] };
  },
  // 12〜18歳
  club(p, H) {
    const m = p.sex !== 'f';
    return { cat: 'life', icon: '⚾', title: '部活を選ぶ', src: ['bukatsu'], img: 'ev/t_club',
      text: `中学生の部活は運動部51.5%・文化部27.9%・入らない20.6%。男子は運動部60.9%、女子は運動部41.3%・文化部39.1%（2025年）。`,
      choice: [
        { label: '運動部', w: m ? 61 : 41, sub: '運動 +4・健康 +3', go: () => { p.kid.club = 'sport'; p.kid.sport += 4; H.health(p, 3); H.happy(p, 1); return null; } },
        { label: '文化部（吹奏楽・美術など）', w: m ? 18 : 39, sub: '幸福 +2', go: () => { p.kid.club = 'culture'; H.happy(p, 2); return null; } },
        { label: '帰宅部', w: 21, sub: '学力 +1', go: () => { p.kid.club = 'none'; p.kid.acad += 1; return null; } },
      ] };
  },
  love(p, H) {
    return { cat: 'love', icon: '💌', title: '好きな人ができた', src: ['minkan2'], img: 'ev/t_confess',
      text: '15〜18歳で「恋人がいたことがある」は52.2%、今いるのは18.3%（民間調査）。',
      out: [{ p: 30, label: '付き合うことに！', desc: '幸福 +3', tone: 'good', fx: () => { H.happy(p, 3); p.kid.dated = true; } },
            { p: 40, label: '気持ちを伝えられなかった', desc: '', tone: 'neutral' },
            { p: 30, label: 'ふられた…', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) }] };
  },
  parttime(p, H) {
    return { cat: 'work', icon: '🏪', title: 'アルバイトをする？', src: ['game'], img: 'ev/t_parttime', text: '高校生のアルバイト。時給は地域の最低賃金に近いことが多い。',
      choice: [{ label: 'コンビニで働く', w: 1, sub: '+20万円・学力 -1', go: () => { H.money(p, 20, 'アルバイト'); p.kid.acad -= 1; return null; } },
               { label: '勉強と部活に集中', w: 2, sub: '', go: () => null }] };
  },
  culturefest(p, H) {
    return { cat: 'life', icon: '🎪', title: '文化祭', src: ['game'], img: 'ev/t_fest', text: 'クラスの出し物はメイド喫茶？お化け屋敷？',
      out: [{ p: 65, label: '最高の思い出', desc: '幸福 +3', tone: 'good', fx: () => H.happy(p, 3) }, { p: 35, label: '準備でクラスがもめた', desc: '', tone: 'neutral' }] };
  },
  dropout(p, H) {
    const q = r1(1.5 * (p.kid.futoko ? 4 : 1) * (p.kid.hs === 'tsushin' ? 2 : 1));
    return { cat: 'edu', icon: '🏫', title: '高校をやめたくなった', src: ['futoko'], img: 'ev/t_futoko',
      text: '高校の中退者は年44,571人（2024年度）。中退率は約1.5%（目安）。',
      mods: p.kid.futoko ? ['中学で不登校：4倍（目安）'] : [],
      out: [{ p: q, label: '高校を中退した', desc: 'のちに高卒認定の道も。学力 -5', tone: 'bad', fx: () => { p.kid.drop = true; p.kid.acad -= 5; H.happy(p, -2); } },
            { p: 100 - q, label: 'なんとか卒業へ', desc: '', tone: 'neutral' }] };
  },
  growth(p, H) {
    const m = p.sex !== 'f', mu = m ? 171.6 : 158.0, sd = m ? 6.1 : 5.8;
    const z = H.gauss(); const h = Math.round((mu + sd * z) * 10) / 10;
    return { cat: 'health', icon: '📏', title: '成長期', src: ['eiyou', 'hoken25'], img: 'ev/k_birthday', info: true,
      text: `身長は${h}cmに（18〜29歳の平均は男性171.6cm・女性158.0cm、標準偏差は約6cm）。${z > 1.3 ? 'クラスでいちばん背が高い。' : z < -1.3 ? '小柄なほう。' : ''}`,
      fx: () => { p.kid.height = h; if (z > 1) p.kid.sport += 2; } };
  },
};
const K_BY_AGE = a => a < 6 ? ['preschool', 'fever', 'move', 'pet', 'lesson'] :
  a < 12 ? ['bully', 'juku', 'eyes', 'sportsday', 'festival', 'game', 'library', 'divorce', 'carer', 'otoshidama', 'homework', 'futoko', 'move', 'teeth'] :
  a < 15 ? ['club', 'futoko', 'juku', 'bully', 'love', 'game', 'eyes', 'divorce', 'carer', 'otoshidama'] :
           ['love', 'parttime', 'culturefest', 'dropout', 'growth', 'game', 'futoko', 'juku'];

/* ───────── 子ども時代の止まるマス ───────── */
// 6歳：小学校入学
function evEntrance(p, H) {
  const k = p.kid;
  return { cat: 'edu', icon: '🎒', title: '6歳：小学校入学', src: ['youji', 'geppo24'], info: true, img: 'ev/c_entrance',
    text: `ピカピカの1年生。${k.pref}の${k.area === '大都市' ? '都会の' : k.area === '地方' ? '地方の' : ''}小学校へ。${k.early ? '早生まれなので、まわりより少し体が小さい。' : ''}`,
    fx: () => { H.happy(p, 1); } };
}
// 12歳：中学校（中学受験）
function evMiddle(p, H) {
  const k = p.kid, rich = p.family === 'rich' || p.family === 'upper', city = k.area === '大都市';
  const pass = clamp(Math.round(55 + (k.acad - 52) * 3 + (k.juku ? 8 : 0)), 5, 95);
  const share = city ? 24 : 7, mul = { low: .25, mid: .7, upper: 1.6, rich: 2.2 }[p.family] || 1;
  return { cat: 'edu', icon: '🏫', title: '12歳：中学校はどうする？', src: ['gakko25', 'tokyoShin'], img: 'ev/k_juken',
    text: `私立中学に通う子は全国で8.0%、国立は0.8%（2025年度）。東京の公立小学校の卒業生では約2割が私立・国立へ（目安）。${city ? '都会なので中学受験をする子が多い。' : ''}学費は6年で約600万円。`,
    mods: [`学力（偏差値）${Math.round(k.acad)}`].concat(k.juku ? ['塾に通っている'] : []),
    choice: [
      { label: '地元の公立中学へ', w: 100 - share * mul, sub: '', go: () => null },
      { label: '中学受験に挑戦', w: share * mul, sub: `合格 約${pass}%`, go: () => ({ cat: 'edu', icon: '📝', title: '中学受験の結果', src: ['gakko25'], img: 'ev/k_juken',
        out: [{ p: pass, label: '合格！私立中学へ', desc: '学力 +3', tone: 'good', fx: () => { k.priv = true; k.acad += 3; k.famCost += 300; H.happy(p, 2); } },
              { p: 100 - pass, label: '不合格。公立中学へ', desc: '', tone: 'bad', fx: () => { H.happy(p, -2); } }] }) },
    ] };
}
// 15歳：高校受験
function evHighSchool(p, H) {
  const k = p.kid, a = k.acad;
  const z = (a - 50) / 10;
  let top = pct(20 + z * 25), mid = 45, voc = pct(17 - z * 7), ts = pct(7 + (k.futoko ? 25 : 0) - z * 2);
  if (k.priv) { top += 20; voc = Math.max(2, voc - 10); }
  mid = Math.max(10, 100 - top - voc - ts);
  return { cat: 'edu', icon: '🌸', title: '15歳：高校受験', src: ['gakko25', 'tokyoShin', 'futoko'], img: 'ev/k_hsresult',
    text: `高校等への進学率は98.6%。東京の公立中学卒業生では全日制86.6%・通信制7.1%（2026年）。学力によって行ける高校が変わります。`,
    mods: [`学力（偏差値）${Math.round(a)}`].concat(k.priv ? ['私立中高一貫'] : [], k.futoko ? ['不登校の経験：通信制が多い'] : []),
    out: [
      { p: r1(top), label: '進学校', desc: '大学受験に有利。学力 +2', tone: 'good', fx: () => { k.hs = 'top'; k.acad += 2; H.happy(p, 2); } },
      { p: r1(mid), label: 'ふつうの高校', desc: '', tone: 'neutral', fx: () => { k.hs = 'mid'; } },
      { p: r1(voc), label: '工業・商業などの専門学科', desc: '就職に強い', tone: 'neutral', fx: () => { k.hs = 'voc'; } },
      { p: r1(ts), label: '通信制の高校', desc: '自分のペースで', tone: 'neutral', fx: () => { k.hs = 'tsushin'; } },
    ] };
}

/* ───────── 18歳の進路を、ここまでの人生で調整 ───────── */
const baseRoute = JD.evRoute;
function evRoute18(p, H) {
  const n = baseRoute(p, H), k = p.kid;
  if (!k) return n;
  const a = k.acad, u = k.univ / NAT.univ, fam = { low: .45, mid: 1, upper: 1.35, rich: 1.6 }[p.family] || 1;
  const hs = k.hs;
  const adj = {
    '難関大学を受験': { w: x => x * Math.max(.05, Math.pow(1.25, (a - 55) / 2.5)) * fam, pass: () => JD.HOOK.pass(p, 'top', 30) },
    '大学に進学': { w: x => x * u * fam * (hs === 'voc' ? .4 : hs === 'tsushin' ? .5 : 1), pass: () => JD.HOOK.pass(p, 'univ', 92) },
    '医学部を受験': { w: x => x * Math.max(.02, Math.pow(1.3, (a - 60) / 2.5)) * fam, pass: () => JD.HOOK.pass(p, 'med', 12) },
    '高校を出て就職': { w: x => x / u / fam * (hs === 'voc' ? 2 : hs === 'top' ? .2 : 1) },
  };
  n.choice.forEach(c => {
    const A = adj[c.label]; if (!A) return;
    if (c.w != null) c.w = Math.max(.01, A.w(c.w));
    if (A.pass) { const ps = A.pass(); c.sub = c.sub.replace(/約\d+%/, `約${ps}%`); }
  });
  n.mods = (n.mods || []).concat([`学力（偏差値）${Math.round(a)}`, `${k.pref}の大学進学率 ${k.univ}%`, FAMILY[p.family].n]);
  n.text += ` 世帯年収が高いほど、また大学進学率の高い県ほど進学する人が多い。`;
  n.img = 'ev/t_univexam';
  return n;
}
// 入試の合格率：学力（偏差値）で変わる（ゲーム上の目安）
JD.HOOK.pass = (p, id, d) => {
  const a = p.kid ? p.kid.acad : 50;
  if (id === 'top') return clamp(Math.round(30 + (a - 58) * 4), 2, 90);
  if (id === 'univ') return clamp(Math.round(92 + (a - 50) * .6), 60, 99);
  if (id === 'med') return clamp(Math.round(12 + (a - 63) * 3), 1, 70);
  return d;
};

/* ───────── 22歳：どこで働く？（地元か大都市か） ───────── */
function nWhere(p, H, next) {
  const k = p.kid; if (!k) return next();
  const local = k.wage / NAT.wage;
  if (k.area === '大都市') { p.reg = local; return next(); }
  return { cat: 'work', icon: '🚃', title: '22歳：どこで働く？', src: ['chinginP', 'ido'], img: 'ev/a_interview',
    text: `生まれた県から出たことがある人は49.8%（その4割はUターン）。${k.pref}の平均月給は${(k.wage / 10).toFixed(1)}万円、東京は41.8万円。大都市は給料が高いが、家賃も高い。`,
    choice: [
      { label: `地元（${k.pref}）で働く`, w: 2, sub: `給料 ×${local.toFixed(2)}・生活費 -15万円/年`, go: () => { p.reg = local; p.livAdj = -15; H.happy(p, 1); return next(); } },
      { label: '東京など大都市で働く', w: 1, sub: '給料 ×1.15・生活費 +25万円/年', go: () => { p.reg = 1.15; p.livAdj = 25; p.flags.moved = true; return next(); } },
    ] };
}

/* ───────── マスの選び方（子ども時代を追加） ───────── */
const baseEventFor = JD.eventFor;
function pick(arr, H) { return arr[Math.floor(H.rnd() * arr.length)]; }
JD.eventFor = function (p, sq, H) {
  kidInit(p);
  switch (sq.k) {
    case 'k': return K[pick(K_BY_AGE(sq.age), H)](p, H);
    case 'E': return evEntrance(p, H);
    case 'M': return evMiddle(p, H);
    case 'X': return evHighSchool(p, H);
    case 'Y': return evRoute18(p, H);
    case 'J': return nWhere(p, H, () => baseEventFor(p, sq, H));
    case 'c': if (sq.age < 18) { const c = H.drawCard(p); return { cat: 'card', icon: '🃏', title: '人生カードを引いた', src: ['game'], text: '大人になってからも使えるカードです（最大4枚）。', info: true, card: JD.CARDS[c] }; }
  }
  if (sq.age < 18 && 'whlmfo'.includes(sq.k)) return K[pick(K_BY_AGE(sq.age), H)](p, H);
  return baseEventFor(p, sq, H);
};
JD.birthNodes = birthNodes;
JD.kidInit = kidInit;
JD.K = K;

/* ───────── 大人のイベントの絵（タイトルから選ぶ） ───────── */
const IMG_RULES = [
  [/就職活動|選考|面接|国家試験|公務員試験|転職/, 'a_interview'], [/働きはじめ|入社3年/, 'a_firstday'], [/残業/, 'a_overtime'],
  [/結婚|運命の出会い|出会い/, 'a_wedding'], [/子ども|出産|育休|孫/, 'a_newborn'], [/住まい|マイホーム|リフォーム/, 'a_house'],
  [/離婚|夫婦の10年/, 'a_divorce'], [/の健康|治療|健康診断|禁煙/, 'a_diagnosis'], [/介護/, 'a_care'], [/早期退職/, 'a_layoff'],
  [/起業|商売|事業/, 'a_shop'], [/昇進|の仕事（|ボーナス/, 'a_promo'], [/定年/, 'l_retire'], [/生き抜|物忘れ/, 'l_hospital'],
  [/旅行|記念日/, 'l_onsen'], [/シルバー|これからどうする/, 'l_garden'], [/投資|NISA/, 'l_crash'], [/地震/, 'l_quake'], [/インフルエンザ/, 'l_mask'],
  [/相続/, 'l_will'], [/役員|ボランティア/, 'l_volunteer'], [/80歳/, 'l_birthday'], [/進路|入試|浪人/, 't_univexam'], [/合格発表/, 't_pass'],
];
JD.imgFor = n => {
  if (n.img || n.portrait) return n.img;
  for (const [re, im] of IMG_RULES) if (re.test(n.title || '')) return 'ev/' + im;
  return '';
};
})();
