/* 大逆転人生 — 盤面・職業・イベント・出典のデータ
   ・金額の単位はすべて「万円」
   ・イベントは関数 ev(p, H) が「ノード」を返す。ノード = {cat, icon, title, text, src:[出典キー], mods:[補正の説明],
       choice:[{label, sub, go:()=>ノード|null, off:true}]  または  out:[{p:%, label, desc, tone, fx:()=>ノード|配列|void}] }
   ・H はホストが渡す道具（お金・幸福・健康の増減、年齢、乱数など）。ここではゲームの進行は持たない */
(function () {
'use strict';

/* ───────── 出典 ───────── */
const SRC = {
  gakko:   { t: '文部科学省「学校基本調査」（令和7年度）', u: 'https://www.mext.go.jp/content/20251226-mxt_chousa01-000044291_01.pdf' },
  chingin: { t: '厚生労働省「賃金構造基本統計調査」（令和7年）', u: 'https://www.mhlw.go.jp/toukei/itiran/roudou/chingin/kouzou/z2025/dl/04.pdf' },
  minkan:  { t: '国税庁「民間給与実態統計調査」（令和7年分）', u: 'https://www.nta.go.jp/information/release/kokuzeicho/2026/minkan_2026/pdf/01.pdf' },
  rishoku: { t: '厚生労働省「新規学卒就職者の離職状況」（2021年3月卒）', u: 'https://www.mhlw.go.jp/stf/houdou/0000177553_00007.html' },
  roudou:  { t: '総務省「労働力調査」（2025年平均）', u: 'https://www.stat.go.jp/info/mail/pdf/20260213_no1836.pdf' },
  tosan:   { t: '東京商工リサーチ「全国企業倒産状況」（2025年）', u: 'https://www.nippon.com/ja/japan-data/h02666/' },
  kokusei: { t: '総務省「国勢調査」（2020年）配偶関係・50歳時未婚割合', u: 'https://www.stat.go.jp/data/kokusei/2020/' },
  jinko:   { t: '厚生労働省「人口動態統計」（令和7年）', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/jinkou/kakutei25/dl/04_houdouR07.pdf' },
  shussho: { t: '国立社会保障・人口問題研究所「出生動向基本調査」（2021年）', u: 'https://www.ipss.go.jp/ps-doukou/j/doukou16/doukou16_gaiyo.asp' },
  gakushu: { t: '文部科学省「子供の学習費調査」（令和5年度）', u: 'https://www.mext.go.jp/content/20260116-mxt_chousa01-000046779_01.pdf' },
  jutaku:  { t: '総務省「住宅・土地統計調査」（2023年）', u: 'https://www.stat.go.jp/data/jyutaku/2023/pdf/kihon_gaiyou.pdf' },
  flat35:  { t: '住宅金融支援機構「フラット35利用者調査」（2024年度）／不動産経済研究所（首都圏マンション2025年）', u: 'https://www.nippon.com/ja/japan-data/h02685/' },
  gan:     { t: '国立がん研究センター「がん情報サービス」がん統計', u: 'https://ganjoho.jp/reg_stat/statistics/stat/summary.html' },
  kenei:   { t: '厚生労働省「国民健康・栄養調査」（令和6年）', u: 'https://www.mhlw.go.jp/content/10900000/001603146.pdf' },
  tabako:  { t: '国立がん研究センター「たばこと健康」（喫煙による相対リスク）', u: 'https://ganjoho.jp/public/pre_scr/cause_prevention/smoking/index.html' },
  kenshin: { t: '厚生労働省「定期健康診断結果報告」（令和6年）', u: 'https://jsite.mhlw.go.jp/saga-roudoukyoku/content/contents/002316265.pdf' },
  kotsu:   { t: '警察庁（令和8年版交通安全白書）2025年の交通事故', u: 'https://www8.cao.go.jp/koutu/taisaku/r08kou_haku/zenbun/genkyo/h1/h1b1s1.html' },
  jishin:  { t: '地震調査研究推進本部「長期評価」（2026年1月1日時点）', u: 'https://www.static.jishin.go.jp/resource/evaluation/long_term_evaluation/updates/prob2026.pdf' },
  kasai:   { t: '総務省消防庁「令和7年の火災の状況（概数値）」', u: 'https://www.fdma.go.jp/publication/ugoki/items/rei_0807_07.pdf' },
  hanzai:  { t: '警察庁「住まいる防犯110番」侵入犯罪の発生状況（2025年）', u: 'https://www.npa.go.jp/safetylife/seianki26/theme_a/a_b_1_main.html' },
  takara:  { t: '宝くじ公式サイト（2026年 年末ジャンボ）', u: 'https://www.takarakuji-official.jp/news/recent/?newsId=261101' },
  seimei:  { t: '厚生労働省「簡易生命表」（令和7年）', u: 'https://www.mhlw.go.jp/toukei/saikin/hw/life/life25/dl/life25-03.pdf' },
  taishoku:{ t: '厚生労働省「就労条件総合調査」（令和5年）退職給付', u: 'https://www.mhlw.go.jp/toukei/itiran/roudou/jikan/syurou/23/dl/gaiyou04.pdf' },
  nenkin:  { t: '厚生労働省「厚生年金保険・国民年金事業の概況」（令和6年度）', u: 'https://www.mhlw.go.jp/content/001617995.pdf' },
  kaigo:   { t: '厚生労働省「介護保険事業状況報告」（令和6年度）', u: 'https://www.mhlw.go.jp/topics/kaigo/osirase/jigyo/24/dl/r06_point.pdf' },
  ninchi:  { t: '厚生労働省 研究班「認知症及び軽度認知障害の有病率調査」（2024年公表）', u: 'https://www.mhlw.go.jp/content/001279920.pdf' },
  utsu:    { t: '厚生労働省「こころの健康についての疫学調査」（2002〜06年）', u: 'https://www.mhlw.go.jp/bunya/kenkou/hoken-sidou/dl/h22_shiryou_05_09.pdf' },
  kaigyo:  { t: '日本政策金融公庫総合研究所「新規開業パネル調査」', u: 'https://www.jfc.go.jp/n/findings/pdf/ronbun2202_01.pdf' },
  kabu:    { t: 'GPIF 第5期基本ポートフォリオ（期待リターン・リスク）', u: 'https://gpif.go.jp/gpif/15324685gpif/5th_policy_asset_mix_details_jp.pdf' },
  kakei:   { t: '総務省「家計調査」（2024年）', u: 'https://www.stat.go.jp/data/kakei/' },
  kiso:    { t: '厚生労働省「国民生活基礎調査」（2023年）所得の分布', u: 'https://www.mhlw.go.jp/toukei/list/20-21.html' },
  jasso:   { t: '日本学生支援機構「学生生活調査」（令和4年度）', u: 'https://www.jasso.go.jp/statistics/gakusei_chosa/index.html' },
  ikukyu:  { t: '厚生労働省「雇用均等基本調査」（令和5年度）育児休業取得率', u: 'https://www.mhlw.go.jp/toukei/list/71-r05.html' },
  shiken:  { t: '文部科学省「医学部医学科入学状況」「入学者選抜実施状況」、人事院、各試験実施機関の公表データ', u: 'https://www.mext.go.jp/content/20251201-mxt_igaku-100001063_02.pdf' },
  kyukyu:  { t: '総務省消防庁「令和7年中の救急出動件数等（速報値）」', u: 'https://www.fdma.go.jp/publication/ugoki/items/rei_0805_08.pdf' },
  sagi:    { t: '警察庁「特殊詐欺・SNS型投資詐欺の認知・検挙状況」', u: 'https://www.npa.go.jp/bureau/criminal/souni/tokusyusagi/hurikomesagi_toukei.html' },
  pet:     { t: '一般社団法人ペットフード協会「全国犬猫飼育実態調査」', u: 'https://petfood.or.jp/data/' },
  fukugyo: { t: '総務省「就業構造基本調査」（2022年）副業', u: 'https://www.stat.go.jp/data/shugyou/2022/pdf/kyouyaku.pdf' },
  sozoku:  { t: '国税庁「令和6年分 相続税の申告事績」', u: 'https://www.nta.go.jp/information/release/kokuzeicho/2025/sozoku_shinkoku/pdf/sozoku_shinkoku.pdf' },
  infl:    { t: '国立感染症研究所「インフルエンザ推計受診者数」', u: 'https://www.niid.go.jp/niid/ja/flu-m/' },
  game:    { t: 'ゲーム上の目安（統計をもとに簡略化）', u: '' },
};

/* ───────── 盤面（分かれ道のあるマップ） ─────────
   記号：S=誕生（スタート） E=小学校入学 M=中学進学 X=高校受験 Y=18歳の進路（ここで道が分かれる）
         J=就職（止まる） D=10年のふりかえり（止まる） R=定年（止まる） G=ゴール
         k=子ども時代 w=仕事 o=チャンス（選択） f=家族・恋愛 m=お金 h=健康 l=できごと c=人生カード
   ノード = {k, age, next:[次のマスの番号], lane:0=1本道 1=進学ルート 2=就職ルート} */
// ゲームの長さで盤面が変わる（短い・ふつう・長い）。z=逆転チャンス s=成長 q=サイコロ屋
const LAYOUTS = {
  short: {
    kid: [[0, 6, 'kq', 'E'], [6, 12, 'xsz', 'M'], [12, 15, 'sk', 'X'], [15, 18, 'zc', 'Y']],
    study: 'ofz', work: 'wxz',
    adult: [[22, 32, 'wxfzm', 'D'], [32, 42, 'oshzx', 'D'], [42, 52, 'hxzfm', 'D'], [52, 62, 'wxzl', 'D'], [62, 65, 'q', 'R'], [65, 72, 'xzf', 'D'], [72, 80, 'lzh', 'G']],
  },
  normal: {
    kid: [[0, 6, 'kskq', 'E'], [6, 12, 'kszxc', 'M'], [12, 15, 'kxk', 'X'], [15, 18, 'kzs', 'Y']],
    study: 'losfz', work: 'wxsfz',
    adult: [[22, 32, 'wxofzmsqf', 'D'], [32, 42, 'olwxzfmsc', 'D'], [42, 52, 'lowhzxmcw', 'D'], [52, 62, 'hxozwfqm', 'D'], [62, 65, 'xz', 'R'], [65, 72, 'lhzxs', 'D'], [72, 80, 'hxzof', 'G']],
  },
  // パーティーモード（約25分）：大人（22歳）から。p=共同企画 x=分かれ道
  party: {
    adultOnly: true,
    adult: [[22, 32, 'wzmpxos', 'D'], [32, 42, 'xozfpwm', 'D'], [42, 52, 'zpxmhow', 'D'], [52, 62, 'xwzpfo', 'D'], [62, 65, 'z', 'R'], [65, 80, 'zxohs', 'G']],
  },
  long: {
    kid: [[0, 6, 'kskqkh', 'E'], [6, 12, 'kskzxcsk', 'M'], [12, 15, 'kszxk', 'X'], [15, 18, 'kzsckx', 'Y']],
    study: 'losxzcm', work: 'wlsfzxm',
    adult: [[22, 32, 'wlcoxshmzowqflm', 'D'], [32, 42, 'olwshxmzlcwfmho', 'D'], [42, 52, 'lowhcsxmzlqwhfl', 'D'], [52, 62, 'hlowczmsxlhowm', 'D'], [62, 65, 'lzxmo', 'R'], [65, 72, 'lhoczxsmhl', 'D'], [72, 80, 'hlczoxflom', 'G']],
  },
};
const BOARD = [];
// 盤面を作り直す（同じ配列の中身を入れ替える）
function buildBoard(len) {
  const L = LAYOUTS[len] || LAYOUTS.normal;
  BOARD.length = 0; BOARD.ver = len in LAYOUTS ? len : 'normal';
  BOARD.push({ k: 'S', age: 0, next: [], lane: 0 });
  const addSeg = (a, b, mid, stop, lane) => {
    const n = mid.length;
    [...mid].forEach((k, i) => BOARD.push({ k, age: +(a + (b - a) * (i + 1) / (n + 1)).toFixed(2), next: [], lane }));
    if (stop) BOARD.push({ k: stop, age: b, next: [], lane });
  };
  const link = (from, to) => { for (let i = from; i < to; i++) BOARD[i].next = [i + 1]; };
  if (L.adultOnly) {   // 大人から始める盤面（1本道）
    BOARD[0].age = 22;
    L.adult.forEach(s => addSeg(...s, 0));
    link(0, BOARD.length - 1);
    BOARD.forEach((b, i) => { b.i = i; });
    return BOARD;
  }
  L.kid.forEach(s => addSeg(...s, 0));
  const iY = BOARD.length - 1;
  link(0, iY);
  const iA = BOARD.length; addSeg(18, 22, L.study, '', 1); const iAe = BOARD.length - 1;
  const iB = BOARD.length; addSeg(18, 22, L.work, '', 2); const iBe = BOARD.length - 1;
  const iJ = BOARD.length; BOARD.push({ k: 'J', age: 22, next: [], lane: 0 });
  link(iA, iAe); link(iB, iBe);
  BOARD[iY].next = [iA, iB];           // 分かれ道：進学ルート / 就職ルート
  BOARD[iAe].next = [iJ]; BOARD[iBe].next = [iJ];
  L.adult.forEach(s => addSeg(...s, 0));
  link(iJ, BOARD.length - 1);
  BOARD.forEach((b, i) => { b.i = i; });
  return BOARD;
}
buildBoard('normal');
// その人が進むべき次のマス（分かれ道では、学生なら進学ルート）
const nextOf = (pos, p) => { const n = BOARD[pos].next; if (!n.length) return pos; if (n.length === 1) return n[0]; return p && p.student ? n[0] : n[1]; };

/* ───────── サイコロ（いろいろな種類。ふつうのサイコロ以外は1回使うとなくなる） ─────────
   f=面の目、c=振る個数、pick=好きな目を選べる、mine=その人の「得意ダイス」（何度でも使える） */
const R_ = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const DICE = {
  d6:   { n: 'ふつうのサイコロ', f: R_(1, 6), icon: '🎲', d: '1〜6' },
  d4:   { n: '4面サイコロ', f: R_(1, 4), icon: '🔺', d: '1〜4。ゆっくり進んで、イベントを多く体験' },
  d8:   { n: '8面サイコロ', f: R_(1, 8), icon: '🔷', d: '1〜8' },
  d12:  { n: '12面サイコロ', f: R_(1, 12), icon: '🔶', d: '1〜12' },
  d20:  { n: '20面サイコロ', f: R_(1, 20), icon: '💠', d: '1〜20。一気に進む' },
  d24:  { n: '24面サイコロ', f: R_(1, 24), icon: '🌀', d: '1〜24。人生を駆け抜ける（止まるマスでは止まる）' },
  dd:   { n: 'ダブルサイコロ', f: R_(1, 6), c: 2, icon: '🎲🎲', d: '2個振る。ゾロ目でボーナス' },
  ddd:  { n: 'トリプルサイコロ', f: R_(1, 6), c: 3, icon: '🎲🎲🎲', d: '3個振る。ゾロ目でボーナス' },
  gold: { n: '黄金のサイコロ', f: [4, 5, 6, 4, 5, 6], icon: '🌟', d: '4〜6しか出ない' },
  fate: { n: '運命のサイコロ', f: [1, 1, 1, 10, 10, 10], icon: '☯️', d: '1か10。一か八か' },
  pick: { n: 'えらべるサイコロ', f: R_(1, 6), pick: true, icon: '🎯', d: '1〜6の好きな数だけ進める。逆転マスを狙おう' },
  // 得意ダイス（12歳で、いちばん高い能力で決まる）
  m_brain: { n: '計算ダイス', f: [3, 3, 4, 4, 4, 5], icon: '🧠', d: '3〜5の安定した目', mine: true },
  m_sport: { n: '俊足ダイス', f: [2, 3, 5, 6, 7, 8], icon: '👟', d: '大きい目が出やすい', mine: true },
  m_looks: { n: 'スターダイス', f: [1, 2, 3, 5, 6, 9], icon: '💫', d: 'まれに9', mine: true },
  m_charm: { n: '人気者ダイス', f: [2, 2, 3, 4, 5, 6], icon: '🎈', d: '1が出ない', mine: true },
  m_luck:  { n: '幸運ダイス', f: [1, 1, 2, 7, 7, 12], icon: '🍀', d: '小さいか、大きいか', mine: true },
  m_grit:  { n: '不屈ダイス', f: [1, 2, 3, 4, 5, 6], icon: '🔥', d: '1が出たら根性+1', mine: true },
};
const DICE_SHOP = [['dd', 25], ['d4', 9], ['d8', 15], ['d12', 12], ['gold', 10], ['pick', 12], ['d20', 6], ['fate', 6], ['d24', 4], ['ddd', 3]];

const KIND = {
  S: { n: '誕生', icon: '👶', col: '#7a8cff' },
  E: { n: '小学校入学', icon: '🎒', col: '#ff9f43', stop: true },
  M: { n: '中学進学', icon: '🏫', col: '#ff9f43', stop: true },
  X: { n: '高校受験', icon: '🌸', col: '#ff9f43', stop: true },
  Y: { n: '進路', icon: '🎓', col: '#ff9f43', stop: true },
  k: { n: '子ども時代', icon: '🧸', col: '#fb923c' },
  z: { n: '逆転チャンス', icon: '⚡', col: '#facc15' },
  s: { n: '成長', icon: '🌱', col: '#10b981' },
  q: { n: 'サイコロ屋', icon: '🎲', col: '#6366f1' },
  J: { n: '就職', icon: '💼', col: '#ff9f43', stop: true },
  D: { n: 'ふりかえり', icon: '📅', col: '#e84393', stop: true },
  R: { n: '定年', icon: '🎉', col: '#ff9f43', stop: true },
  G: { n: 'ゴール', icon: '🏁', col: '#ffd36b', stop: true },
  w: { n: '仕事', icon: '🏢', col: '#3b82f6' },
  o: { n: 'チャンス', icon: '✨', col: '#22c55e' },
  f: { n: '家族・恋愛', icon: '💞', col: '#f472b6' },
  m: { n: 'お金', icon: '💴', col: '#eab308' },
  h: { n: '健康', icon: '🩺', col: '#ef4444' },
  l: { n: 'できごと', icon: '🎲', col: '#8b5cf6' },
  c: { n: '人生カード', icon: '🃏', col: '#14b8a6' },
  p: { n: '共同企画', icon: '🤝', col: '#ff2d7a' },
  x: { n: '分かれ道', icon: '🔀', col: '#0ea5e9' },
};

/* ───────── 職業（年収は額面・万円。s=初年度、pk=ピーク、pkAge=ピーク年齢） ───────── */
const JOBS = {
  big:    { n: '大企業の会社員', s: 330, pk: 800, pkAge: 52, risk: .04, ret: 1900, icon: '🏙️' },
  sme:    { n: '中小企業の会社員', s: 280, pk: 600, pkAge: 52, risk: .09, ret: 1000, icon: '🏢' },
  gov:    { n: '公務員', s: 290, pk: 720, pkAge: 55, risk: 0, ret: 2100, icon: '🏛️' },
  it:     { n: 'ITエンジニア', s: 360, pk: 720, pkAge: 48, risk: .07, ret: 1100, icon: '💻' },
  doc:    { n: '医師（勤務医）', s: 480, pk: 1550, pkAge: 52, risk: 0, ret: 2000, icon: '🩺' },
  nurse:  { n: '看護師', s: 420, pk: 580, pkAge: 50, risk: .01, ret: 1300, icon: '💉' },
  care:   { n: '介護職員', s: 300, pk: 420, pkAge: 50, risk: .02, ret: 500, icon: '🤝' },
  beauty: { n: '美容師', s: 270, pk: 420, pkAge: 40, risk: .06, ret: 0, icon: '✂️' },
  cook:   { n: '調理師', s: 270, pk: 400, pkAge: 45, risk: .08, ret: 300, icon: '🍳' },
  blue:   { n: '工場・販売スタッフ', s: 260, pk: 470, pkAge: 52, risk: .08, ret: 1100, icon: '🏭' },
  free:   { n: 'フリーター', s: 180, pk: 230, pkAge: 40, risk: .15, ret: 0, icon: '🛒' },
  self:   { n: '自営業・社長', s: 300, pk: 650, pkAge: 50, risk: .12, ret: 0, icon: '🚀', self: true },
  star:   { n: '芸能人・プロ選手', s: 400, pk: 2000, pkAge: 30, fade: 38, risk: .3, ret: 0, icon: '🌟', self: true },
};
const EDU = {
  top:   { n: '難関大学', tuition: 70 },
  univ:  { n: '大学', tuition: 110 },
  med:   { n: '医学部', tuition: 300 },
  nurse: { n: '看護系の学校', tuition: 120 },
  it:    { n: 'IT系の専門学校', tuition: 130 },
  art:   { n: '美容・調理の専門学校', tuition: 140 },
  high:  { n: '高校', tuition: 0 },
};
const FAMILY = {
  low:   { n: '世帯年収300万円未満', cash: 10, pay: 0, inh: 0.3 },
  mid:   { n: '世帯年収300〜700万円', cash: 30, pay: .5, inh: 1 },
  upper: { n: '世帯年収700〜1000万円', cash: 80, pay: 1, inh: 2 },
  rich:  { n: '世帯年収1000万円以上', cash: 200, pay: 1, inh: 4 },
};

/* ───────── 人生カード（手札。自分の番に使える） ───────── */
const CARDS = {
  study:  { n: '猛勉強', d: '試験・選考・昇進の成功率 +15%', icon: '📚' },
  dock:   { n: '人間ドック', d: '病気の判定で「早期発見」になりやすい（進行がん→早期）', icon: '🔬' },
  gym:    { n: '健康習慣', d: 'すぐ使う：健康 +12', icon: '🏃', now: true },
  konkatsu:{ n: '婚活アプリ', d: '結婚の判定 +15%', icon: '💍' },
  save:   { n: '家計の見直し', d: 'すぐ使う：この先の生活費が年10万円下がる', icon: '🧾', now: true },
  reroll: { n: 'もう一度', d: 'サイコロを振り直す（振ったあとに使う）', icon: '🔁' },
  network:{ n: '人脈', d: '転職・起業の成功率 +15%', icon: '🤝' },
  insure: { n: '保険の見直し', d: 'すぐ使う：がん保険と地震保険に入る（保険料あり）', icon: '🛡️', now: true },
};
const CARD_IDS = Object.keys(CARDS);

/* ───────── 秘密の目標（自分だけが知っている。達成で +10〜25点・むずかしいほど高い） ───────── */
const GOALS = {
  rich:    { n: '資産1億円', pts: 12, d: 'ゴール時の純資産が1億円以上', ok: p => p.netWorth >= 10000 },
  kids3:   { n: '子だくさん', pts: 25, d: '子どもが3人以上', ok: p => p.kids.length >= 3 },
  long:    { n: '長生き', pts: 15, d: '90歳以上まで生きる', ok: p => (p.lifespan || 0) >= 90 },
  healthy: { n: '病院知らず', pts: 10, d: '大きな病気を一度もしない', ok: p => !p.flags.bigSick },
  home:    { n: 'マイホーム', pts: 18, d: 'ローンを完済した持ち家がある', ok: p => p.house === 'own' && p.loan.left <= 0 },
  boss:    { n: '一国一城', pts: 20, d: '自営業・社長として成功する（年収1000万円以上を経験）', ok: p => !!p.flags.bossWin },
  love:    { n: '添い遂げる', pts: 15, d: '結婚して、離婚せずにゴール', ok: p => p.married && !p.divorced },
  travel:  { n: '世界を見る', pts: 15, d: '海外旅行・留学を3回以上', ok: p => (p.flags.trips || 0) >= 3 },
  free:    { n: 'FIRE', pts: 12, d: '60歳までに資産5000万円を達成', ok: p => !!p.flags.fire },
  happy:   { n: 'しあわせ者', pts: 15, d: '幸福度が全員の中で1位', ok: (p, all) => all.every(q => q === p || q.happy <= p.happy) },
};
// 目標の進み具合（いまどこまで来たか）と、次にできること（F3）
const GOAL_PROG = {
  rich:    p => ({ t: `純資産 ${fm(p.netWorth)} / 1億円`, r: p.netWorth / 10000, h: '投資・昇進・独立で増やす' }),
  // B08：達成できなくなったら理由を出してヒントは消す。「最後まで守る」目標は満タンにしない（keep）
  kids3:   p => p.kids.length < 3 && p.ageNow >= 50 ? { t: `❌ 達成できない：子ども ${p.kids.length}人のまま、授かれる年齢をすぎた`, r: p.kids.length / 3, h: '' }
                : ({ t: `子ども ${p.kids.length} / 3人`, r: p.kids.length / 3, h: p.married ? '10年のまとめで「👶 家族計画」を選ぶ・子どものイベントで「ほしい」' : 'まず結婚・パートナー' }),
  long:    p => ({ t: `いま${Math.floor(p.ageNow)}歳 / 90歳`, r: p.ageNow / 90, h: '健康を保つ（禁煙・運動・健診）' }),
  healthy: p => p.flags.bigSick ? { t: '❌ 達成できない：大きな病気・長い休職をした', r: 0, h: '' }
                : { t: `🛡️ 最後まで守る途中：いまのところ無事（健康${Math.round(p.health)}）`, r: Math.min(.95, p.ageNow / 85), h: '健康を下げる選択を避ける', keep: true },
  home:    p => ({ t: p.house !== 'own' ? 'まだ持ち家なし' : p.loan.left > 0 ? `ローン残り ${fm(p.loan.left)}` : '完済した持ち家あり', r: p.house !== 'own' ? 0 : p.loan.left > 0 ? .5 : 1, h: p.house !== 'own' ? '住まいの選択で「買う」' : '繰り上げ返済・収入アップ' }),
  boss:    p => ({ t: p.flags.bossWin ? '年収1000万円を達成' : JOBS[p.job]?.self ? '自営業・いまの年収で挑戦中' : 'まだ会社員など', r: p.flags.bossWin ? 1 : JOBS[p.job]?.self ? .5 : 0, h: '独立・起業のチャンスを選ぶ' }),
  love:    p => p.divorced ? { t: '❌ 達成できない：一度離婚した（再婚しても戻らない）', r: 0, h: '' }
                : p.married ? { t: '🛡️ 最後まで守る途中：結婚している', r: Math.min(.95, .5 + p.ageNow / 200), h: '家族との時間を大事に（熟年離婚に注意）', keep: true }
                : { t: 'まだ独身', r: 0, h: '出会い・結婚のイベントで進む' },
  travel:  p => ({ t: `海外 ${p.flags.trips || 0} / 3回`, r: (p.flags.trips || 0) / 3, h: '旅行・留学を選ぶ' }),
  free:    p => p.flags.fire ? { t: '達成！', r: 1, h: '' } : p.ageNow >= 60 ? { t: '❌ 達成できない：60歳までに5000万円に届かなかった', r: p.netWorth / 5000, h: '' }
                : ({ t: `純資産 ${fm(p.netWorth)} / 5000万円（60歳まで あと${Math.ceil(60 - p.ageNow)}年）`, r: p.netWorth / 5000, h: '節約と投資を早めに' }),
  happy:   (p, all) => { const r = 1 + all.filter(q => q !== p && q.happy > p.happy).length; return { t: `幸福度 ${p.happy}（${r}位）`, r: r === 1 ? 1 : .5, h: '幸福が上がる選択を選ぶ' }; },
};

/* ───────── 補助 ───────── */
const pct = x => Math.max(0, Math.min(100, x));
const r1 = x => Math.round(x * 10) / 10;
const sexN = p => (p.sex === 'f' ? '女性' : '男性');
const decadeName = a => (a < 30 ? '20代' : a < 40 ? '30代' : a < 50 ? '40代' : a < 60 ? '50代' : a < 70 ? '60代' : '70代');
const fm = v => {
  const s = v < 0 ? '-' : '', b = Math.abs(v);
  if (b > 0 && b < 1) return s + String(Math.round(b * 10000)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '円';   // 1万円未満は円で
  if (b < 100 && Math.abs(b - Math.round(b)) >= .05) return s + b.toFixed(1) + '万円';
  const a = Math.round(b); return (v < 0 ? '-' : '') + (a >= 10000 ? (a / 10000).toFixed(2).replace(/\.?0+$/, '') + '億円' : String(a).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '万円'); };   // 1億以上は「1.25億円」

/* ───────── スタート：生まれと進路 ───────── */
function evBirth(p, H) {
  return {
    cat: 'birth', icon: '🏠', title: 'どんな家に生まれた？', src: ['kiso'],
    text: '日本の世帯の所得の分布から、育った家庭が決まります。親の支援（学費・仕送り）や、のちの相続に影響します。',
    out: [
      { p: 30, label: '世帯年収300万円未満', desc: '学費は奨学金とアルバイトで。', tone: 'bad', fx: () => H.setFamily(p, 'low') },
      { p: 45, label: '世帯年収300〜700万円', desc: '学費は半分くらい親が出してくれる。', tone: 'neutral', fx: () => H.setFamily(p, 'mid') },
      { p: 13, label: '世帯年収700〜1000万円', desc: '学費は親が出してくれる。', tone: 'good', fx: () => H.setFamily(p, 'upper') },
      { p: 12, label: '世帯年収1000万円以上', desc: '学費も仕送りも心配なし。', tone: 'good', fx: () => H.setFamily(p, 'rich') },
    ],
  };
}
const HOOK = { pass: (p, id, d) => d };
function evRoute(p, H) {
  const st = H.cardBonus(p, 'study');
  const P = (id, d) => HOOK.pass(p, id, d);
  const mods = st ? ['猛勉強：合格率 +15%'] : [];
  const exam = (eduId, pass, title, failTo, failText) => ({
    cat: 'edu', icon: '📝', title, src: ['gakko', 'shiken'], mods,
    text: '合格発表の日。',
    out: [
      { p: pct(pass + st), label: '合格！', desc: EDU[eduId].n + 'に進学。', tone: 'good', fx: () => { H.useCard(p, 'study'); H.setEdu(p, eduId); H.happy(p, 3); } },
      { p: 100 - pct(pass + st), label: '不合格…', desc: failText, tone: 'bad', fx: () => { H.useCard(p, 'study'); return failTo(); } },
    ],
  });
  const ronin = (eduId, pass2, title) => ({
    cat: 'edu', icon: '😣', title: '浪人する？', src: ['game'],
    text: '1年浪人すれば予備校代（約100万円）がかかります。年齢は進みませんが、学生時代のマスで少し出遅れます。',
    choice: [
      { label: '浪人してもう一度', sub: `合格の目安 ${pass2}%`, go: () => { H.money(p, -100, '予備校代'); H.happy(p, -2); return exam(eduId, pass2, title + '（2回目）', () => { H.setEdu(p, 'univ'); return null; }, '受かった大学へ進学。'); } },
      { label: '受かった大学に行く', sub: '一般的な大学へ', go: () => { H.setEdu(p, 'univ'); return null; } },
    ],
  });
  return {
    cat: 'edu', icon: '🎓', title: '18歳：高校卒業後の進路', src: ['gakko', 'shiken'],
    text: '高校卒業後は、大学（学部）進学 58.3%、専門学校 14.4%、就職 13.8%（2025年3月卒）。進路を選んでください。合格率は入試の倍率などからの目安です。',
    choice: [
      { label: '難関大学を受験', w: 14, sub: '合格 約30%。就活で有利', go: () => exam('top', P('top', 30), '難関大学の入試', () => ronin('top', Math.min(95, P('top', 30) + 15), '難関大学の入試'), '滑り止めの大学に合格。') },
      { label: '大学に進学', w: 44, sub: '合格 約92%', go: () => exam('univ', P('univ', 92), '大学の入試', () => { H.setEdu(p, 'univ'); return null; }, '第二志望の大学に進学。') },
      { label: '医学部を受験', w: 3, sub: '合格 約12%。学費が高い', go: () => exam('med', P('med', 12), '医学部の入試', () => ronin('med', Math.min(90, P('med', 12) + 8), '医学部の入試'), '医学部は不合格。') },
      { label: '看護の学校へ', w: 6, sub: '合格 約85%', go: () => exam('nurse', 85, '看護学校の入試', () => { H.setEdu(p, 'univ'); return null; }, '大学（一般学部）へ進学。') },
      { label: 'IT系の専門学校へ', w: 4.5, sub: 'ほぼ全員入学', go: () => { H.setEdu(p, 'it'); return null; } },
      { label: '美容・調理の専門学校へ', w: 4, sub: 'ほぼ全員入学', go: () => { H.setEdu(p, 'art'); return null; } },
      { label: '高校を出て就職', w: 14, sub: '高卒の初任給 平均20.7万円', go: () => { H.setEdu(p, 'high'); H.setJob(p, 'blue'); H.happy(p, 1); return null; } },
    ],
  };
}

/* ───────── 就職（22歳） ───────── */
function evJobHunt(p, H) {
  if (!p.student) return { cat: 'work', icon: '💼', title: '22歳：働きはじめて4年', src: ['chingin'], text: '高卒で働いて4年。仕事にも慣れてきました。転職して別の道に進むこともできます。',
    choice: [
      { label: '今の仕事を続ける', sub: '昇給して年収アップ', go: () => { H.payUp(p, 1.05); return null; } },
      { label: '中小企業の正社員に転職', sub: '成功 約70%', go: () => trial(p, H, 'sme', 70 + H.cardBonus(p, 'network'), '転職活動', ['network'], 'keep') },
    ] };
  const st = H.cardBonus(p, 'study');
  const e = p.edu, top = e === 'top' ? 30 : 0, ab = (p.flags.abroad ? 10 : 0) + (p.flags.license ? 10 : 0);
  const opt = [];
  if (e === 'med') opt.push({ label: '医師国家試験', w: 50, sub: `合格 約${pct(92 + st)}%`, go: () => trial(p, H, 'doc', 92 + st, '医師国家試験', ['study'], 'free') });
  if (e === 'nurse') opt.push({ label: '看護師国家試験', w: 50, sub: `合格 約${pct(90 + st)}%`, go: () => trial(p, H, 'nurse', 90 + st, '看護師国家試験', ['study']) });
  if (e === 'art') {
    opt.push({ label: '美容師になる', w: 6, sub: '国家試験 合格 約85%', go: () => trial(p, H, 'beauty', 85 + st, '美容師国家試験', ['study']) });
    opt.push({ label: '調理師になる', w: 4, sub: 'ほぼ確実', go: () => { H.setJob(p, 'cook'); return null; } });
  }
  if (['top', 'univ', 'med', 'nurse', 'it'].includes(e)) opt.push({ label: '大企業の選考を受ける', w: 6, sub: `内定 約${pct(30 + top + ab + st)}%`, go: () => trial(p, H, 'big', 30 + top + ab + st, '大企業の最終面接', ['study']) });
  if (['top', 'univ', 'med', 'nurse'].includes(e)) opt.push({ label: '公務員試験を受ける', w: 3, sub: `合格 約${pct(25 + top / 2 + st)}%`, go: () => trial(p, H, 'gov', 25 + top / 2 + st, '公務員試験', ['study']) });
  if (['top', 'univ', 'it'].includes(e)) opt.push({ label: 'ITエンジニアになる', w: 3, sub: `内定 約${pct((e === 'it' ? 85 : 70) + st)}%`, go: () => trial(p, H, 'it', (e === 'it' ? 85 : 70) + st, 'IT企業の選考', ['study']) });
  opt.push({ label: '中小企業に就職', w: 4, sub: '内定 約95%', go: () => trial(p, H, 'sme', 95, '中小企業の選考') });
  opt.push({ label: '介護の仕事に就く', w: 1, sub: 'ほぼ確実（人手不足）', go: () => { H.setJob(p, 'care'); return null; } });
  opt.push({ label: '学生起業する', w: .4, sub: '軌道に乗る 約20%', go: () => trial(p, H, 'self', 20 + H.cardBonus(p, 'network'), '学生起業', ['network'], 'free') });
  return { cat: 'work', icon: '💼', title: '22歳：就職活動', src: ['chingin', 'gakko', 'shiken'],
    text: '大卒の初任給は平均26.2万円、高卒は20.7万円（2025年）。ただし希望の会社に入れるかは別です。' + (top ? '（難関大学：大企業 +30%）' : '') + (ab ? '（留学・資格：+10%）' : ''),
    choice: opt };
}
function trial(p, H, job, pass, title, cards = [], failJob = 'sme') {
  pass = pct(pass);
  return { cat: 'work', icon: JOBS[job].icon, title, src: ['shiken', 'chingin'], text: `結果は…（${JOBS[job].n}・初年度の年収 約${JOBS[job].s}万円）`,
    out: [
      { p: pass, label: '合格・内定！', desc: JOBS[job].n + 'になった。', tone: 'good', fx: () => { cards.forEach(c => H.useCard(p, c)); H.setJob(p, job); H.happy(p, 3); } },
      { p: 100 - pass, label: 'ダメだった…', desc: (failJob === 'keep' ? '今の仕事を続ける。' : failJob === 'free' ? 'しばらくアルバイトでしのぐ。' : JOBS[failJob].n + 'として働くことに。'), tone: 'bad', fx: () => { cards.forEach(c => H.useCard(p, c)); if (failJob !== 'keep') H.setJob(p, failJob); H.happy(p, -2); } },
    ] };
}

/* ───────── 10年のふりかえり（止まるマス）：その10年に起きる大きなことをまとめて判定 ───────── */
function evDecade(p, H) {
  const a0 = H.age(p) - 10, dn = decadeName(Math.max(22, a0));
  const nodes = [];
  if (H.allowDeath(p)) { const from = Math.max(a0, H.minDeathAge()); if (from < a0 + 10) nodes.push(nDeath(p, H, from, a0 + 10 - from)); }
  nodes.push(nSick(p, H, a0));
  if (!p.married && a0 < 62) nodes.push(nMarry(p, H, a0));
  if (p.married && a0 < 45) nodes.push(nKids(p, H, a0));
  if (p.married && a0 < 72) nodes.push(nDivorce(p, H, a0));
  if (!p.retired && a0 < 62) nodes.push(nCareer(p, H, a0));
  if (a0 >= 42 && a0 < 62) nodes.push(nParents(p, H, a0));
  if (p.house !== 'own' && a0 >= 22 && a0 < 52 && !p.student) nodes.push(nHome(p, H, a0));
  if (p.invest > 0) nodes.push(nInvest(p, H, 10));
  if (H.party && H.party()) return decadeSummary(p, H, dn, nodes);
  const head = { cat: 'decade', icon: '📅', title: `${dn}のふりかえり`, src: ['game'],
    text: `${dn}の10年間に起きたかもしれない大きなできごとを、統計の確率で判定します（${nodes.length}つ）。`, info: true, fx: () => nodes };
  return head;
}
// パーティーモード：10年のできごとは裏でまとめて判定し、1枚のまとめと「選ぶこと1つ」だけを見せる
function decadeSummary(p, H, dn, nodes) {
  const notes = [], nw0 = p.sumNW ?? null, cand = [];
  silent(nodes, p, H, notes, cand);
  // 本人が決める選択は、勝手に決めない。この10年に出す大きな選択は1つだけ（ほかは今のまま＝次の10年でまた考えられる）
  const kind = n => /住まい|家/.test(n.title) ? 'home' : /仕事|転職|転勤|昇進|独立|働き/.test(n.title) ? 'work' : /結婚|恋|出会い|プロポーズ/.test(n.title) ? 'love' : /子ども|出産/.test(n.title) ? 'kid' : 'etc';
  // B01：どれを考えるかは本人が選ぶ（賃貸のままでも家族の計画を決められる）。選ばなかったものに期限があれば伝える
  const a1 = H.age(p);
  const nextOk = { kid: p.married && a1 < 45, home: p.house !== 'own' && a1 < 52, love: !p.married && a1 < 62, work: !p.retired && a1 < 62, etc: false };
  const KN = { home: '🏠 住まい', kid: '👶 家族計画', love: '💞 恋愛・結婚', work: '💼 仕事', etc: '📌 そのほか', plan: '🎯 目標の計画' };
  const GK = { kids3: 'kid', home: 'home', boss: 'work', love: 'love', rich: 'work', free: 'work' };
  cand.forEach(c => { c.k = c.k || kind(c.n); });
  // D02：秘密の目標に向けた計画を、自分から選べる候補として足す（達成済み・達成できない目標には出さない）
  const gp = !p.retired || a1 < 75 ? goalPlan(p, H, a1) : null;
  if (gp) { cand.push({ n: gp, k: 'plan' }); nextOk.plan = true; }
  const DESC = { home: '家を買う？ 賃貸のまま？', kid: '子どもを考える？', love: '結婚を目指す？' };
  const nm = c => DESC[c.k] || c.n.title.replace(/^\d+代[のは：:]?/, '');
  const pick = cand.length > 1 ? { cat: 'decade', icon: '🧭', title: `${decadeName(a1)}：この10年でじっくり考えるのは？`, src: ['game'],
    text: '10年で大きな決断は1つだけ。選ばなかったことは今のまま続きます（期限があるものは今回が最後）。',
    choice: cand.map(c => ({ label: `${KN[c.k]}：${nm(c)}`, sub: nextOk[c.k] ? '選ばなければ次の10年でも考えられる' : '⚠️ 今回を逃すと、もう選べない',
      w: (GK[p.goal] === c.k || c.k === 'plan' ? 3 : 1) * (c.k === p.flags.lastDecK ? .5 : 1) * (nextOk[c.k] ? 1 : 1.5),
      go: () => { p.flags.lastDecK = c.k; return c.n; } })) } : cand[0] ? cand[0].n : null;
  if (cand.length === 1) p.flags.lastDecK = cand[0].k;
  const later = cand.length > 1 ? cand.map(c => `${KN[c.k]}${nextOk[c.k] ? '' : '（今回が最後）'}`) : [];
  const nw = H.nw(p); p.sumNW = nw;
  // 主なできごと：お金の動きが大きいもの・良い悪いがはっきりしたものを先に。「病気なし」のような平常の結果は後回し
  const imp = x => Math.abs(x.d || 0) / 100 + (x.tone === 'good' || x.tone === 'bad' ? 2 : 0) - (x.calm ? 4 : 0) + (x.info ? 1 : 0);
  notes.forEach(x => { x.imp = imp(x); });
  const top = notes.filter(x => x.imp > 0).sort((a, b) => b.imp - a.imp).slice(0, 3);
  const rest = notes.length - top.length;
  const strip = t => t.replace(new RegExp('^' + dn + 'の?'), '');
  const mem = top[0];
  if (mem && H.album) H.album(p, mem.icon || '📅', `${dn}：${strip(mem.t)}`, mem.imp, /結婚|子ども|出産/.test(mem.t) ? 'people' : 'event');
  const shown = top.reduce((s, x) => s + (x.d || 0), 0), life = nw0 != null ? Math.round(nw - nw0 - shown) : null;
  const mods = top.map(x => `${x.icon || ''} ${strip(x.t)}${Math.abs(x.d || 0) >= 10 ? `（${x.d > 0 ? '+' : ''}${fm(x.d)}）` : ''}`);
  if (life != null && Math.abs(life) >= 10) mods.push(`💼 10年の暮らしの収支（給料・生活費・投資など）：${life > 0 ? '+' : ''}${fm(life)}`);
  if (later.length) mods.push(`🧭 この10年に考えられること：${later.join('・')}。次の画面で1つ選ぶ`);
  return { cat: 'decade', icon: '📅', title: `${dn}のまとめ`, src: ['game'], info: true, stat: false,
    wheels: top.filter(x => x.wheel).map(x => Object.assign({ icon: x.icon, t: strip(x.t).split('：')[0] || strip(x.t) }, x.wheel)),   // 画面ではルーレットで順に見せる
    text: `${nw0 != null ? `純資産 ${fm(nw0)} → ${fm(nw)}。` : `純資産 ${fm(nw)}。`}この10年の主なできごと${rest > 0 ? `（ほか${rest}件は「できごと」に記録）` : ''}：`,
    mods: mods.length ? mods : ['大きな変化はなく、おだやかな10年だった'],
    fx: () => pick };
}
// できごとを画面に出さずに判定する（パーティーモードのまとめ・プロフィール用）
// 確率の結果だけを裏で決める。本人が選ぶ「選択」は実行せず cand に集める（勝手に家を買う・転職する、を起こさない）
function silent(n, p, H, notes, cand = [], depth = 0) {
  if (!n || depth > 6) return cand;
  if (Array.isArray(n)) { n.forEach(x => silent(x, p, H, notes, cand, depth)); return cand; }
  if (typeof n !== 'object') return cand;
  if (n.choice) { if (n.choice.some(c => !c.off)) cand.push({ n }); return cand; }
  if (n.out) {
    if (JD.applyStats) JD.applyStats(n, p);
    let s = 0; n.out.forEach(o => { o.p = Math.max(0, +o.p || 0); s += o.p; });
    let r = H.rnd() * (s || 1), i = 0; for (; i < n.out.length - 1; i++) { r -= n.out[i].p; if (r < 0) break; }
    while (n.out[i].p <= 0 && i > 0) i--;
    const o = n.out[i], nw0 = H.nw(p);
    H.log(p, `${n.title.replace(/^\d+歳[：:]/, '')}：${o.label}`); if (o.tone === 'bad') p.bad = (p.bad || 0) + 1;
    const note = { icon: n.icon, t: `${n.title.replace(/^\d+(〜\d+)?歳[：:]?/, '')}：${o.label}`, tone: o.tone || 'neutral',
      calm: o.tone !== 'bad' && /なし|変わらず|特に|いつもどおり|平穏|順調/.test(o.label),
      wheel: { i, out: n.out.map(x => ({ p: Math.round(x.p * 100 / (s || 1)), label: x.label, tone: x.tone || 'neutral' })) } };
    notes.push(note);
    silent(o.fx ? o.fx() : null, p, H, notes, cand, depth + 1);
    note.d = Math.round(H.nw(p) - nw0);
    return cand;
  }
  if (n.info || n.title) {
    if (n.info && n.cat === 'money' && /投資/.test(n.title)) notes.push({ icon: n.icon, t: n.text.split('。')[0], tone: 'neutral', info: true });
    return silent(n.fx ? n.fx() : null, p, H, notes, cand, depth + 1);
  }
  return cand;
}
// 目標に向けた計画（10年のまとめで選べる）。どの目標でも、使えばきちんと前に進む
function goalPlan(p, H, a1) {
  const g = p.goal; if (!g || !GOALS[g]) return null;
  const wk = p.job && !p.retired && !p.student, self = !!(JOBS[p.job] || {}).self;
  const skip = { label: '今回は見送る', sub: '次の10年でもまた選べる', w: .5, go: () => null };
  const P = (t, text, choice) => ({ cat: 'chance', icon: '🎯', title: `目標の計画：${t}`, src: ['game'], text, choice: choice.concat([skip]) });
  if (g === 'travel' && (p.flags.trips || 0) < 3) return P('世界を見る', `海外 ${p.flags.trips || 0} / 3回。行けるときに行かないと、体力もお金も待ってくれない。`, [
    { label: '有給をつなげて海外旅行', sub: '-40万円・幸福 +3・海外 +1回', w: 1.3, go: () => { H.money(p, -40, '海外旅行'); H.happy(p, 3); p.flags.trips = (p.flags.trips || 0) + 1; return null; } },
    need0((p.cash || 0) >= 150, '現金150万円以上で選べる', { label: '思いきって世界一周', sub: '-150万円・幸福 +5・海外 +2回', w: 1, go: () => { H.money(p, -150, '世界一周'); H.happy(p, 5); p.flags.trips = (p.flags.trips || 0) + 2; return null; } }),
    need0(wk, '働いていると選べる', { label: '海外赴任に手を挙げる', sub: '選ばれれば海外 +1回・年収 +5%（頭脳・愛嬌しだいのルーレット）', w: 1, go: () => ({ cat: 'work', icon: '🌏', title: '海外赴任の選考', src: ['game'], stat: [['brain', 1], ['charm', .6]],
      out: [{ p: 55, label: '選ばれた！', desc: '海外 +1回・年収 +5%・幸福 +2', tone: 'good', fx: () => { p.flags.trips = (p.flags.trips || 0) + 1; H.payUp(p, 1.05); H.happy(p, 2); } },
            { p: 45, label: '別の人に決まった', desc: '幸福 -1', tone: 'bad', fx: () => H.happy(p, -1) }] }) }),
  ]);
  if (g === 'boss' && !p.flags.bossWin) return self
    ? P('一国一城', '自営業になった。年収1000万円の壁をこえるには、もう一段の勝負が必要。', [
      { label: '事業を広げる（借入れ）', sub: '-200万円・当たれば年収が大きく伸びる（ルーレット）', w: 1, go: () => { H.money(p, -200, '事業の拡大'); return { cat: 'work', icon: '📈', title: '事業拡大の結果', src: ['kaigyo'], stat: [['brain', 1], ['grit', .8], ['luck', .6]],
        out: [{ p: 35, label: '売上が倍に！', desc: '年収 +60%', tone: 'good', fx: () => { H.payUp(p, 1.6); H.happy(p, 3); } },
              { p: 40, label: '少し伸びた', desc: '年収 +15%', tone: 'neutral', fx: () => H.payUp(p, 1.15) },
              { p: 25, label: '借入れだけが残った', desc: '-150万円・幸福 -3', tone: 'bad', fx: () => { H.money(p, -150, '拡大の失敗'); H.happy(p, -3); } }] }; } }])
    : P('一国一城', '会社員のままでは「一国一城」にはなれない。独立の準備をするなら今。', [
      { label: '準備して独立する', sub: '-300万円・うまくいけば自営業に（頭脳・根性しだいのルーレット）', w: 1, go: () => { H.money(p, -300, '独立の準備'); return { cat: 'work', icon: '🚀', title: '独立の行方', src: ['kaigyo'], stat: [['brain', 1], ['grit', 1]],
        out: [{ p: 12, label: '大当たり！ 年商が一気に伸びた', desc: '年収1000万円以上の社長に', tone: 'good', fx: () => { H.setJob(p, 'self', true); p.payMul = 2.6; p.flags.bossWin = true; H.happy(p, 6); } },
              { p: 43, label: '軌道に乗った', desc: '自営業として独立', tone: 'good', fx: () => { H.setJob(p, 'self', true); H.happy(p, 3); } },
              { p: 45, label: '失敗して会社員に戻った', desc: '-200万円・幸福 -3', tone: 'bad', fx: () => { H.money(p, -200, '独立の失敗'); H.happy(p, -3); } }] }; } }]);
  if ((g === 'rich' || g === 'free') && !(g === 'free' && (p.flags.fire || a1 >= 60))) return P(g === 'free' ? 'FIRE' : '資産1億円', 'お金に働いてもらう計画。早く始めるほど時間が味方になる（ゲーム上の目安）。', [
    { label: '毎年の積立を増やす', sub: '毎年の積立 +20万円（この先ずっと）・幸福 -2（節約生活）', w: 1.2, go: () => { p.yearly = (p.yearly || 0) + 20; H.happy(p, -2); return null; } },
    need0((p.cash || 0) >= 200 && !p.flags.planInv, p.flags.planInv ? '一括投資は1回だけ' : '現金200万円以上で選べる', { label: '手元の現金で一括投資（1回だけ）', sub: `投資に ${fm(Math.min(300, Math.round((p.cash || 0) / 2)))}（値動きあり）`, w: 1, go: () => { const v = Math.min(300, Math.round((p.cash || 0) / 2)); H.money(p, -v, '投資'); p.invest += v; p.flags.planInv = true; return null; } }),
  ]);
  if ((g === 'long' || g === 'healthy') && !(g === 'healthy' && p.flags.bigSick)) return P(g === 'long' ? '長生き' : '病院知らず', '健康は、失ってから値段がわかる。', [
    { label: 'ジムと人間ドックを習慣に', sub: '-15万円・健康 +8', w: 1.2, go: () => { H.money(p, -15, 'ジム・人間ドック'); H.health(p, 8); return null; } },
    { label: '食事と睡眠を見直す', sub: '健康 +4・幸福 +1（お金はかからない）', w: 1, go: () => { H.health(p, 4); H.happy(p, 1); return null; } },
  ]);
  if (g === 'kids3' && p.kids.length < 3) {
    if (!p.married && a1 < 45) return P('子だくさん', 'まずはパートナー探しから。子どもは一人では授かれない。', [
      { label: '結婚相談所に登録する', sub: '-30万円・結婚 45%（愛嬌・見た目しだいのルーレット）', w: 1.2, go: () => { H.money(p, -30, '結婚相談所'); return { cat: 'love', icon: '💍', title: '結婚相談所の結果', src: ['kokusei'], stat: [['charm', 1], ['looks', .6]],
        out: [{ p: 45, label: '成婚！', desc: '結婚', tone: 'good', fx: () => { H.marry(p); H.happy(p, 2); } }, { p: 55, label: 'ご縁がなかった', desc: '幸福 -1', tone: 'bad', fx: () => H.happy(p, -1) }] }; } }]);
    if (p.married && a1 < 45) { const f = a1 < 35 ? 70 : a1 < 40 ? 50 : 25;
      return P('子だくさん', `子ども ${p.kids.length} / 3人。年齢が上がるほど授かりにくくなる（この年代の目安 ${f}%）。`, [
        { label: '計画的にもう1人（検査・治療も）', sub: `-50万円・授かる ${f}%（ルーレット）`, w: 1.2, go: () => { H.money(p, -50, '検査・治療'); return { cat: 'family', icon: '👶', title: 'もう1人の結果', src: ['shussho'],
          out: [{ p: f, label: '授かった！', desc: '子ども +1人', tone: 'good', fx: () => H.addKid(p) }, { p: 100 - f, label: '今回は授からなかった', desc: '幸福 -2', tone: 'bad', fx: () => H.happy(p, -2) }] }; } }]); }
  }
  if (g === 'happy') return P('しあわせ者', '幸せは、お金より「だれと何をしたか」で決まることが多い。', [
    { label: '大切な人と大きな旅行', sub: '-40万円・幸福 +5', w: 1.2, go: () => { H.money(p, -40, '旅行'); H.happy(p, 5); return null; } },
    { label: '働き方をゆるめる', sub: '今の仕事の年収 -10%（この先ずっと）・幸福 +4・健康 +2', w: wk ? 1 : 0, go: () => { if (wk) H.payUp(p, .9); H.happy(p, 4); H.health(p, 2); return null; } },
  ]);
  if (g === 'love' && p.married && !p.divorced) return P('添い遂げる', '夫婦の危機は、たいてい「話さなくなる」ところから始まる。', [
    { label: '記念日の旅行と、毎週の夫婦の時間', sub: '-30万円・幸福 +3・離婚しにくくなる', w: 1.2, go: () => { H.money(p, -30, '夫婦の旅行'); H.happy(p, 3); p.flags.loveCare = (p.flags.loveCare || 0) + 1; return null; } },
  ]);
  return null;
}
function need0(ok, why, c) { return ok ? c : Object.assign(c, { off: true, sub: `🔒${why}` }); }
function nHome(p, H, a0) {
  const price = p.married ? 4500 : 3000;
  return { cat: 'chance', icon: '🏠', title: `${decadeName(a0 + 10)}の住まい`, src: ['jutaku', 'flat35'],
    text: `持ち家率は60.9%（2023年）。30〜40代で家を買う人が多い。今回の物件：${fm(price)}（頭金10%・35年ローン）。`,
    choice: [
      { label: '家を買う', w: a0 < 32 ? 1 : 1.3, sub: `頭金 ${fm(price * .1)}・年 ${fm(price * .9 / 35 * 1.15)} 返済`, go: () => { H.buyHouse(p, price); return null; } },
      { label: '賃貸のまま', w: 3, sub: '', go: () => null },
    ] };
}
function nDeath(p, H, a0, yrs = 10) {
  // 生命表：その10年に亡くなる確率（男性/女性）
  const m = { 22: [.6, .3], 32: [1, .6], 42: [2.3, 1.4], 52: [5.5, 2.8], 62: [12, 5.5], 72: [31, 16] }[a0 >= 72 ? 72 : a0 >= 62 ? 62 : a0 >= 52 ? 52 : a0 >= 42 ? 42 : a0 >= 32 ? 32 : 22];
  const base = r1((p.sex === 'f' ? m[1] : m[0]) * yrs / 10);
  let q = base;
  const mods = [];
  if (p.smoke) { q *= 1.8; mods.push('喫煙：死亡リスク ×1.8'); }
  if (p.health < 40) { q *= 1.8; mods.push('健康状態が悪い：×1.8'); } else if (p.health >= 80) { q *= .7; mods.push('健康状態が良い：×0.7'); }
  if (p.flags.cancer) { q *= 1.6; mods.push('がんの治療歴：×1.6'); }
  q = r1(Math.min(60, q));
  return { cat: 'life', icon: '🕯️', title: `${a0}〜${a0 + yrs}歳を生き抜けるか`, src: ['seimei'], mods,
    text: `${sexN(p)}が${a0}歳から${yrs}年のうちに亡くなる確率は、生命表では約${base}%。`,
    out: [
      { p: 100 - q, label: '元気に過ごせた', desc: '', tone: 'good' },
      { p: q, label: '人生の幕が下りる', desc: '家族に見送られて旅立った。ここでゴールになります。', tone: 'bad', fx: () => H.die(p, Math.max(a0 + 1, Math.min(a0 + yrs, Math.floor(H.age(p))))) },   // 盤面の年齢まで暮らした（お金・年数と合わせる）
    ] };
}
function nSick(p, H, a0) {
  const k = a0 >= 72 ? 5 : a0 >= 62 ? 4 : a0 >= 52 ? 3 : a0 >= 42 ? 2 : a0 >= 32 ? 1 : 0;
  // 10年間のがん罹患（累積罹患リスクの差分から）と、脳卒中・心臓病の目安（%）
  let can = (p.sex === 'f' ? [0.6, 2, 4.5, 6.5, 10, 14] : [0.4, 0.9, 2.5, 7, 17, 26])[k];
  let cvd = [0.3, 0.8, 2, 4.5, 8, 14][k] * (p.sex === 'f' ? .6 : 1);
  let men = [4, 3.5, 3, 2.5, 2, 2][k];
  const mods = [];
  if (p.smoke) { can *= 1.6; cvd *= 2; mods.push('喫煙：がん ×1.6・脳卒中や心臓病 ×2'); }
  if (p.health < 40) { can *= 1.3; cvd *= 1.7; mods.push('健康状態が悪い：病気になりやすい'); }
  else if (p.health >= 80) { cvd *= .7; mods.push('健康状態が良い：脳卒中や心臓病 ×0.7'); }
  if (p.flags.black) { men *= 2; mods.push('長時間労働：うつ ×2'); }
  const dock = H.hasCard(p, 'dock');
  if (dock) mods.push('人間ドック：がんは早期発見に');
  const earlyShare = dock ? 1 : .6;
  can = r1(can); cvd = r1(cvd); men = r1(men);
  const ce = r1(can * earlyShare), cl = r1(can - ce);
  const out = [
    { p: 100 - can - cvd - men, label: '大きな病気はなし', desc: '', tone: 'good', fx: () => H.health(p, -2) },
    { p: ce, label: 'がん（早期で発見）', desc: '手術でほぼ治った。5年生存率は9割以上。', tone: 'bad', fx: () => { H.useCard(p, 'dock'); sickFx(p, H, 'can1'); } },
  ];
  if (cl > 0) out.push({ p: cl, label: 'がん（進んだ状態で発見）', desc: '長い治療に。', tone: 'bad', fx: () => sickFx(p, H, 'can2') });
  out.push({ p: cvd, label: '脳卒中・心臓病', desc: '救急搬送され入院。', tone: 'bad', fx: () => sickFx(p, H, 'cvd') });
  out.push({ p: men, label: 'うつ病などで休職', desc: '数か月休んで回復。', tone: 'bad', fx: () => sickFx(p, H, 'men') });
  return { cat: 'health', icon: '🏥', title: `${decadeName(a0)}の健康`, src: ['gan', 'tabako', 'utsu'], mods,
    text: `${sexN(p)}・${a0}〜${a0 + 10}歳の10年でがんと診断される確率は約${can}%。一生のうちにがんになる確率は男性61.1%・女性50.1%、5年生存率は64.8%。`, out };
}
function sickFx(p, H, kind) {
  p.flags.bigSick = true;
  const ins = p.insCancer;
  if (kind === 'can1') { p.flags.cancer = true; H.health(p, -12); H.happy(p, -4); H.money(p, -60, '治療費（高額療養費制度で上限あり）'); if (ins) H.money(p, 100, 'がん保険の給付'); }
  if (kind === 'can2') {
    p.flags.cancer = true; H.health(p, -35); H.happy(p, -8); H.money(p, -150, '治療費と収入減'); if (ins) H.money(p, 200, 'がん保険の給付');
    // 5年生存率の目安：進行がん 約35%（若年は死亡なしの設定なら長期治療）
    return { cat: 'health', icon: '🎗️', title: '治療の結果', src: ['gan'], text: '進行がんの5年相対生存率は部位によるが、遠隔転移があるとおよそ2〜4割。',
      out: H.allowDeath(p)
        ? [{ p: 60, label: '治療が実を結んだ', desc: '再発に気をつけながら日常へ。', tone: 'good', fx: () => H.health(p, 10) },
           { p: 40, label: '力尽きた', desc: '最後まで家族と過ごした。ここでゴールになります。', tone: 'bad', fx: () => H.die(p, H.age(p)) }]
        : [{ p: 60, label: '治療が実を結んだ', desc: '再発に気をつけながら日常へ。', tone: 'good', fx: () => H.health(p, 10) },
           { p: 40, label: '長い闘病', desc: '2年間の闘病。仕事も休むことに。', tone: 'bad', fx: () => { H.health(p, -15); H.money(p, -200, '休職中の収入減'); H.skip(p, 1); } }] };
  }
  if (kind === 'cvd') { H.health(p, -25); H.happy(p, -5); H.money(p, -80, '入院・リハビリ'); if (p.smoke) return quitSmoke(p, H); }
  if (kind === 'men') { H.health(p, -10); H.happy(p, -6); H.money(p, -60, '休職中の収入減'); p.flags.black = false; }
}
function quitSmoke(p, H) {
  return { cat: 'health', icon: '🚭', title: '医者に禁煙を勧められた', src: ['tabako'], text: '禁煙するとリスクは年々下がり、10〜20年でほぼ吸わない人に近づきます。',
    choice: [{ label: '禁煙する', sub: '健康 +5', go: () => { p.smoke = false; H.health(p, 5); return null; } }, { label: 'やめない', sub: 'リスクはそのまま', go: () => null }] };
}
function nMarry(p, H, a0) {
  const k = a0 >= 52 ? 3 : a0 >= 42 ? 2 : a0 >= 32 ? 1 : 0;
  // 未婚のままその年代に入った人が、その10年で結婚する確率（国勢調査の年齢別未婚率の変化から）
  let q = (p.sex === 'f' ? [55, 42, 12, 4] : [48, 40, 12, 4])[k];
  const base = q, mods = [];
  if (p.divorced) { q *= .8; mods.push('離婚歴：×0.8'); }
  if (p.partner) { q += 15; mods.push('恋人がいる：+15%'); }
  const sal = H.salary(p);
  if (p.sex !== 'f' && sal < 300) { q *= .65; mods.push('男性で年収300万円未満：結婚しにくい傾向 ×0.65'); }
  if (p.sex !== 'f' && sal >= 600) { q *= 1.25; mods.push('年収600万円以上：×1.25'); }
  const kb = H.cardBonus(p, 'konkatsu'); if (kb) { q += kb; mods.push('婚活アプリ：+15%'); }
  q = r1(pct(q));
  return { cat: 'love', icon: '💍', title: `${decadeName(a0)}の結婚`, src: ['kokusei', 'jinko'], mods,
    text: `未婚のまま${a0}歳になった${sexN(p)}が10年以内に結婚する割合は約${base}%。50歳時の未婚割合は男性28.3%・女性17.8%（2020年）。`,
    choice: [
      { label: '結婚を目指す', w: 8, sub: `結婚 ${q}%`, go: () => ({ cat: 'love', icon: '💍', title: '運命の出会いは？', src: ['kokusei'], mods,
        out: [{ p: q, label: '結婚した！', desc: '', tone: 'good', fx: () => { H.useCard(p, 'konkatsu'); H.marry(p); } },
              { p: 100 - q, label: '縁がなかった', desc: 'ひとりの時間も悪くない。', tone: 'neutral', fx: () => { H.useCard(p, 'konkatsu'); H.happy(p, -1); } }] }) },
      { label: '結婚は考えない', w: 1, sub: '自分の人生を楽しむ', go: () => { H.happy(p, 2); return null; } },
    ] };
}
function nKids(p, H, a0) {
  // 年齢による妊娠・出産のしやすさの目安（不妊の割合の上昇を反映）
  const f = a0 < 30 ? 85 : a0 < 35 ? 75 : a0 < 40 ? 55 : 20;
  const mk = n => ({ cat: 'family', icon: '👶', title: `子ども（${n}人を希望）`, src: ['shussho', 'jinko'],
    text: `夫婦の完結出生児数は平均1.90人。不妊の検査・治療を受けたことのある夫婦は22.7%（4.4組に1組）。年齢が上がると授かりにくくなります（この年代の目安 ${f}%／1人）。`,
    out: (() => {
      const pr = [];
      for (let k = 0; k <= n; k++) { // 二項分布
        const c = fact(n) / (fact(k) * fact(n - k));
        pr.push(r1(c * Math.pow(f / 100, k) * Math.pow(1 - f / 100, n - k) * 100));
      }
      return pr.map((v, k) => ({ p: v, label: k === 0 ? '授からなかった' : `${k}人生まれた！`, desc: k ? '' : '不妊治療を考える夫婦も多い。', tone: k ? 'good' : 'bad', fx: () => { for (let j = 0; j < k; j++) H.addKid(p); if (!k) H.happy(p, -3); } }));
    })() });
  const now = p.kids.length;
  return { cat: 'family', icon: '👶', title: `${decadeName(a0)}：子どもは？`, src: ['shussho'],
    text: `いまの子ども：${now}人。子ども1人の生活費・教育費は公立中心で年およそ100万円。`,
    choice: [
      { label: '1人ほしい', w: 3, sub: '', go: () => mk(1) },
      { label: '2人ほしい', w: 5, sub: '', go: () => mk(2) },
      { label: '3人ほしい', w: 1.5, sub: '', go: () => mk(3) },
      { label: '今はいい', w: 1, sub: '', go: () => null },
    ] };
}
function fact(n) { return n <= 1 ? 1 : n * fact(n - 1); }
function nDivorce(p, H, a0) {
  // 婚姻件数に対する離婚件数は約38%。結婚して間もない時期ほど多い
  const yrs = H.age(p) - (p.marriedAt || H.age(p));
  let q = yrs <= 10 ? 11 : yrs <= 20 ? 7 : 4;
  const mods = [];
  if (p.happy < 10) { q *= 1.5; mods.push('幸福度が低い：×1.5'); }
  if (p.flags.black) { q *= 1.3; mods.push('長時間労働：×1.3'); }
  if (p.kids.length) { q *= .8; mods.push('子どもがいる：×0.8'); }
  if (p.flags.loveCare) { q *= Math.pow(.7, Math.min(2, p.flags.loveCare)); mods.push('夫婦の時間を大事にした：×' + (Math.pow(.7, Math.min(2, p.flags.loveCare))).toFixed(2)); }
  q = r1(q);
  return { cat: 'love', icon: '💔', title: '夫婦の10年', src: ['jinko'], mods,
    text: `2025年は婚姻48.9万組に対し離婚17.9万組。同居5年未満の離婚が約27%で最も多い。結婚${Math.round(yrs)}年目の夫婦の目安：${q}%。`,
    out: [
      { p: 100 - q, label: '仲よく過ごした', desc: '', tone: 'good', fx: () => H.happy(p, 2) },
      { p: q, label: '離婚した', desc: '財産分与で資産の半分を失う。', tone: 'bad', fx: () => H.divorce(p) },
    ] };
}
function nCareer(p, H, a0) {
  const j = JOBS[p.job] || JOBS.free;
  const st = H.cardBonus(p, 'study');
  let up = a0 < 32 ? 30 : a0 < 42 ? 35 : a0 < 52 ? 20 : 8;
  if (p.job === 'free') up = 15;
  up += st;
  let lose = r1((j.risk || 0) * 100);
  const mods = st ? ['猛勉強：昇進 +15%'] : [];
  if (j.self) return { cat: 'work', icon: '🚀', title: `${decadeName(a0)}の商売`, src: ['kaigyo'], mods,
    text: '日本政策金融公庫の調査では、開業から5年後も続いている事業は約9割。ただし続くことと儲かることは別です。',
    out: [
      { p: 15, label: '大成功', desc: '年収が大きく伸びた。', tone: 'good', fx: () => { H.payUp(p, 1.8); H.happy(p, 5); } },
      { p: 63, label: 'なんとか続いた', desc: '', tone: 'neutral' },
      { p: 22, label: '廃業', desc: '借金を返して会社員に戻る。', tone: 'bad', fx: () => { H.money(p, -300, '廃業の清算'); H.setJob(p, 'sme'); H.happy(p, -5); } },
    ] };
  return { cat: 'work', icon: j.icon, title: `${decadeName(a0)}の仕事（${j.n}）`, src: ['chingin', 'tosan', 'roudou'], mods,
    text: `2025年の企業倒産は10,300件、完全失業率は2.5%。${j.n}の雇用の不安定さを反映した目安です。`,
    out: [
      { p: pct(up), label: '昇進・昇給！', desc: '年収が15%アップ。', tone: 'good', fx: () => { H.useCard(p, 'study'); H.payUp(p, 1.15); H.happy(p, 3); } },
      { p: 100 - pct(up) - lose, label: '大きな変化なし', desc: '', tone: 'neutral', fx: () => H.useCard(p, 'study') },
      ...(lose > 0 ? [{ p: lose, label: '倒産・リストラ', desc: '職を失い、再就職すると年収が下がった。', tone: 'bad', fx: () => { H.useCard(p, 'study'); H.money(p, -80, '失業期間'); H.payUp(p, .8); H.happy(p, -6); } }] : []),
    ] };
}
function nParents(p, H, a0) {
  const fam = FAMILY[p.family] || FAMILY.mid;
  if (a0 < 52) {
    return { cat: 'family', icon: '👵', title: '親の介護', src: ['kaigo'],
      text: '要支援・要介護の認定率は65〜74歳で4.3%、75歳以上で31.0%（2024年度）。親が70〜80代になる40代は、介護が始まる人が増えます。',
      out: [
        { p: 70, label: '親は元気', desc: '', tone: 'good' },
        { p: 22, label: '介護が始まった', desc: '費用と時間がかかる。', tone: 'bad', fx: () => { H.money(p, -150, '介護費用'); H.happy(p, -4); H.health(p, -4); } },
        { p: 8, label: '介護離職の危機', desc: '仕事との両立に悩み、収入が減った。', tone: 'bad', fx: () => { H.money(p, -300, '介護と収入減'); H.payUp(p, .85); H.happy(p, -6); } },
      ] };
  }
  const k = fam.inh;
  return { cat: 'money', icon: '📜', title: '親から相続', src: ['sozoku'],
    text: '50〜60代で親を見送る人が多い時期です。相続税がかかるのは亡くなった人の10.4%（2024年）。相続の額は家庭の資産しだい。（' + fam.n + 'の家庭）',
    out: [
      { p: 30, label: 'ほとんどなし', desc: '思い出が財産。', tone: 'neutral', fx: () => H.happy(p, -2) },
      { p: 35, label: `${fm(300 * k)}を相続`, desc: '', tone: 'good', fx: () => { H.money(p, 300 * k, '相続'); H.happy(p, -1); } },
      { p: 25, label: `${fm(1200 * k)}を相続`, desc: '', tone: 'good', fx: () => { H.money(p, 1200 * k, '相続'); H.happy(p, -1); } },
      { p: 10, label: `${fm(4000 * k)}を相続`, desc: '相続税も払った。', tone: 'good', fx: () => { H.money(p, 3600 * k, '相続（税引き後）'); H.happy(p, -1); } },
    ] };
}
function nInvest(p, H, yrs) {
  // 値動きは歩いた年数ぶん passYears で計算済み。ここでは10年間の結果を見せるだけ（同じ10年を二度抽選しない）
  const start = p.invStart || 0, added = Math.round(p.invIn || 0), gain = Math.round(p.invest - start - added);
  p.invStart = p.invest; p.invIn = 0;
  return { cat: 'money', icon: '📈', title: `投資の${yrs}年`, src: ['kabu'], info: true,
    text: `${fm(start)} → ${fm(p.invest)}（積み立て ${fm(added)}・値動き ${gain >= 0 ? '+' : ''}${fm(gain)}）。世界の株式に分散投資した場合の目安（期待リターン年約6%・値動き年約18%）で、歩いた年ごとに計算しています。` };
}
function erf(x) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + .3275911 * x); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return s * y; }

/* ───────── 定年（65歳）とゴール ───────── */
function evRetire(p, H) {
  const j = JOBS[p.job] || JOBS.free;
  const ret = Math.round((j.ret || 0) * Math.min(1, (p.yearsAtJob || 0) / 30));
  return { cat: 'work', icon: '🎉', title: '65歳：定年', src: ['taishoku', 'nenkin'], info: true,
    text: `${j.n}として働いてきた。退職金の目安 ${fm(ret)}（平均：大卒1,896万円・高卒1,682万円）。これからは年金生活。厚生年金の平均は月約15.1万円、国民年金のみなら月約5.9万円。`,
    fx: () => { if (ret) H.money(p, ret, '退職金'); H.retire(p); return {
      cat: 'work', icon: '🧓', title: 'これからどうする？', src: ['roudou'], text: '65〜69歳の就業率は約5割。',
      choice: [
        { label: 'のんびり年金生活', w: p.cash + p.invest > 1500 ? 3 : 1, sub: '幸福 +4', go: () => { H.happy(p, 4); return null; } },
        { label: '再雇用・パートで働く', w: p.cash + p.invest > 1500 ? 1 : 3, sub: '70歳まで年120万円の収入', go: () => { p.flags.work70 = true; H.happy(p, 1); return null; } },
        { label: '地域のボランティア', w: .6, sub: '幸福 +3・健康 +3', go: () => { H.happy(p, 3); H.health(p, 3); return null; } },
      ] }; } };
}
function evGoal(p, H) {
  return { cat: 'life', icon: '🏁', title: '80歳のゴール', src: ['seimei'], info: true,
    text: H.allowDeath(p) ? '72〜80歳を生き抜けたかを判定し、その後どこまで生きたかを決めます。' : 'ゴール！ ここからどこまで生きたかを決めます。', fx: () => H.allowDeath(p) ? [nDeath(p, H, 72, 8), evLife(p, H)] : [evLife(p, H)] };
}
function evLife(p, H) {
  // 80歳時点で生きている人の、その後の寿命（生命表の生存数の比から）
  const t = p.sex === 'f' ? [19, 24, 28, 19, 10] : [30, 26, 26, 13, 5];
  const mods = [];
  let sh = 0;
  if (p.health >= 80) { sh = 1; mods.push('健康状態が良い：長生きしやすい'); }
  if (p.health < 40) { sh = -1; mods.push('健康状態が悪い'); }
  if (p.smoke) { sh -= 1; mods.push('喫煙'); }
  const w = t.map((v, i) => Math.max(.5, v * Math.pow(1.35, sh * (i - 2))));
  const sum = w.reduce((a, b) => a + b, 0);
  const lab = ['80代前半', '80代後半', '90代前半', '90代後半', '100歳以上'], base = [82, 87, 92, 97, 101];
  return { cat: 'goal', icon: '🏁', title: '80歳：その後の人生', src: ['seimei'], mods,
    text: `平均寿命は男性81.35歳・女性87.33歳（2025年）。90歳まで生きる人は男性26.7%・女性50.8%。80歳の${sexN(p)}がその後どこまで生きるかを生命表から判定します。`,
    out: w.map((v, i) => ({ p: r1(v / sum * 100), label: lab[i], desc: '', tone: i >= 2 ? 'good' : 'neutral', fx: () => H.finish(p, base[i] + Math.floor(H.rnd() * (i === 4 ? 5 : 3))) })) };
}

/* ───────── ふつうのマス ───────── */
// 仕事（w）
const W = {
  quit3(p, H) {
    const q = p.edu === 'high' ? 38 : 35;
    return { cat: 'work', icon: '😮‍💨', title: '入社3年目の壁', src: ['rishoku'], text: `新卒で入った会社を3年以内に辞める人は、高卒で約38%、大卒で約35%。`,
      choice: [
        { label: '今の会社で頑張る', sub: '昇給しやすくなる', go: () => { H.payUp(p, 1.05); return null; } },
        { label: '転職する', sub: `成功 約${pct(65 + H.cardBonus(p, 'network'))}%`, go: () => jobChange(p, H) },
      ] };
  },
  overtime(p, H) {
    return { cat: 'work', icon: '🌙', title: '繁忙期の残業', src: ['roudou'], text: '月80時間を超える残業は「過労死ライン」と呼ばれます。',
      out: [
        { p: 70, label: 'ふつうの忙しさ', desc: '残業代で少し潤う。', tone: 'neutral', fx: () => H.money(p, 20, '残業代') },
        { p: 22, label: '連日の深夜残業', desc: '健康 -6', tone: 'bad', fx: () => { H.money(p, 40, '残業代'); H.health(p, -6); p.flags.black = true; } },
        { p: 8, label: 'ホワイトな職場に改善', desc: '幸福 +3', tone: 'good', fx: () => { H.happy(p, 3); p.flags.black = false; } },
      ] };
  },
  bonus(p, H) {
    const s = H.salary(p), b = Math.round(s * .15);
    return { cat: 'work', icon: '💴', title: 'ボーナスの季節', src: ['chingin'], text: '賞与は年収の15〜20%ほどが一般的。会社の業績しだいで増減します。',
      out: [
        { p: 20, label: '業績好調！', desc: `+${fm(b * 1.5)}`, tone: 'good', fx: () => H.money(p, b * 1.5, 'ボーナス') },
        { p: 60, label: '例年どおり', desc: `+${fm(b)}`, tone: 'neutral', fx: () => H.money(p, b, 'ボーナス') },
        { p: 20, label: 'カット', desc: '+0', tone: 'bad', fx: () => H.happy(p, -1) },
      ] };
  },
  transfer(p, H) {
    return { cat: 'work', icon: '🚄', title: '転勤の辞令', src: ['game'], text: '大企業や公務員では数年ごとの転勤もよくあります。家族がいると単身赴任になることも。',
      choice: [
        { label: '受け入れる', sub: '年収 +5%・幸福 -2', go: () => { H.payUp(p, 1.05); H.happy(p, -2); return null; } },
        { label: '断って転職を考える', sub: '', go: () => jobChange(p, H) },
      ] };
  },
  promo(p, H) {
    const st = H.cardBonus(p, 'study');
    const q = pct(30 + st);
    return { cat: 'work', icon: '📈', title: '昇進のチャンス', src: ['chingin'], mods: st ? ['猛勉強：+15%'] : [], text: '月給の平均は役職なし30.3万円、係長38.6万円、課長51.2万円、部長62.7万円（2024年）。',
      out: [
        { p: q, label: '昇進した！', desc: '年収 +12%', tone: 'good', fx: () => { H.useCard(p, 'study'); H.payUp(p, 1.12); H.happy(p, 2); } },
        { p: 100 - q, label: '今回は見送り', desc: '', tone: 'neutral', fx: () => H.useCard(p, 'study') },
      ] };
  },
  side(p, H) {
    return { cat: 'work', icon: '🧑‍💻', title: '副業を始める？', src: ['fukugyo'], text: '副業をしている人は305万人、就業者の4.8%（2022年）。',
      choice: [
        { label: 'やってみる', sub: '当たれば年50万円以上', go: () => ({ cat: 'work', icon: '🧑‍💻', title: '副業の結果', src: ['fukugyo'],
          out: [{ p: 15, label: '軌道に乗った', desc: '年収 +60万円', tone: 'good', fx: () => { p.side = (p.side || 0) + 60; H.happy(p, 2); } },
                { p: 45, label: 'お小遣い程度', desc: '年収 +10万円', tone: 'neutral', fx: () => { p.side = (p.side || 0) + 10; } },
                { p: 40, label: '時間だけ取られた', desc: '健康 -3', tone: 'bad', fx: () => H.health(p, -3) }] }) },
        { label: '本業に集中', sub: '', go: () => null },
      ] };
  },
  layoff(p, H) {
    if (H.age(p) < 50) return W.promo(p, H);
    return { cat: 'work', icon: '📉', title: '早期退職の募集', src: ['game'], text: '50代を対象にした早期退職の募集は、上場企業でも毎年のようにあります。割増の退職金が出ます。',
      choice: [
        { label: '応募する', sub: '退職金の割増 +1000万円・年収は下がる', go: () => { H.money(p, 1000, '早期退職の割増金'); H.setJob(p, 'sme'); H.payUp(p, .9); return null; } },
        { label: '残る', sub: '', go: () => null },
      ] };
  },
};
function jobChange(p, H) {
  const nb = H.cardBonus(p, 'network');
  const q = pct(65 + nb);
  const opts = ['big', 'sme', 'it', 'self'].filter(j => j !== p.job);
  return { cat: 'work', icon: '🔀', title: '転職活動', src: ['roudou'], text: '転職者は年間330万人（就業者の4.8%、2025年）。転職先を選んでください。',
    choice: opts.map(j => {
      const pass = pct(j === 'big' ? 25 + nb : j === 'it' ? (p.edu === 'it' || p.job === 'it' ? 70 : 35) + nb : j === 'self' ? 30 + nb : q);
      return { label: JOBS[j].n, sub: `成功 約${pass}%`, go: () => ({ cat: 'work', icon: JOBS[j].icon, title: JOBS[j].n + 'への転職', src: ['roudou'],
        out: [{ p: pass, label: '転職成功！', desc: '', tone: 'good', fx: () => { H.useCard(p, 'network'); H.setJob(p, j, true); H.happy(p, 2); p.flags.changes = (p.flags.changes || 0) + 1; } },
              { p: 100 - pass, label: '今回はダメ', desc: '今の仕事を続ける。', tone: 'bad', fx: () => { H.useCard(p, 'network'); H.happy(p, -1); } }] }) };
    }).concat([{ label: 'やめておく', sub: '', go: () => null }]) };
}
// チャンス（o）：年代で変わる
const O = {
  license(p, H) {
    return { cat: 'chance', icon: '📚', title: '資格に挑戦', src: ['shiken'], text: '宅建士の合格率は約17%、日商簿記2級は約20%前後。受験料と教材で約5万円。',
      choice: [
        { label: '挑戦する', sub: `合格 約${pct(18 + H.cardBonus(p, 'study'))}%`, go: () => ({ cat: 'chance', icon: '📚', title: '資格試験の結果', src: ['shiken'],
          out: [{ p: pct(18 + H.cardBonus(p, 'study')), label: '合格！', desc: '年収 +5%・就職で有利', tone: 'good', fx: () => { H.useCard(p, 'study'); p.flags.license = true; H.payUp(p, 1.05); H.happy(p, 2); H.money(p, -5, '受験料'); } },
                { p: 100 - pct(18 + H.cardBonus(p, 'study')), label: '不合格', desc: '', tone: 'bad', fx: () => { H.useCard(p, 'study'); H.money(p, -5, '受験料'); } }] }) },
        { label: 'やめておく', sub: '', go: () => null },
      ] };
  },
  abroad(p, H) {
    return { cat: 'chance', icon: '✈️', title: '留学・ワーホリ', src: ['jasso'], text: '1年間の留学費用は300万円前後。視野が広がり、就職や転職で評価されることも。',
      choice: [
        { label: '行く', sub: '-300万円・幸福 +6', go: () => { H.money(p, -300, '留学費用'); H.happy(p, 6); p.flags.abroad = true; p.flags.trips = (p.flags.trips || 0) + 1; return null; } },
        { label: '行かない', sub: '', go: () => null },
      ] };
  },
  invest(p, H) {
    return { cat: 'chance', icon: '📈', title: '新NISAで積立投資', src: ['kabu'], text: '新NISAでは年360万円まで非課税で投資できます。値動きはあるが、長期の世界株は年平均5%前後の実績。',
      choice: [
        { label: '毎年60万円積み立てる', sub: '月5万円', go: () => { p.yearly = 60; H.happy(p, 1); return null; } },
        { label: '毎年24万円積み立てる', sub: '月2万円', go: () => { p.yearly = 24; return null; } },
        { label: '今ある貯金から一括で200万円', sub: '', go: () => { if (p.cash < 200) return null; H.money(p, -200, '一括投資'); p.invest += 200; return null; } },
        { label: '投資はしない', sub: '', go: () => { p.yearly = 0; return null; } },
      ] };
  },
  house(p, H) {
    if (p.house === 'own') return O.reform(p, H);
    const price = p.married ? 4500 : 3000;
    return { cat: 'chance', icon: '🏠', title: 'マイホームを買う？', src: ['jutaku', 'flat35'], text: `持ち家率は60.9%。土地付き注文住宅は平均約5,007万円（2024年度）、首都圏の新築マンションは平均9,182万円（2025年）。今回の物件：${fm(price)}（頭金10%・35年ローン）。`,
      choice: [
        { label: '買う', w: 3, sub: `頭金 ${fm(price * .1)}・年 ${fm(price * .9 / 35 * 1.15)} 返済`, go: () => { H.buyHouse(p, price); return null; } },
        { label: '賃貸のまま', sub: '身軽さを優先', go: () => null },
      ] };
  },
  reform(p, H) {
    return { cat: 'chance', icon: '🔨', title: '家のリフォーム', src: ['game'], text: '築20〜30年で外壁・水回りの大きな修繕が必要になることが多い。',
      choice: [{ label: 'リフォームする', sub: '-300万円・幸福 +3', go: () => { H.money(p, -300, 'リフォーム'); H.happy(p, 3); return null; } }, { label: 'まだ大丈夫', sub: '', go: () => null }] };
  },
  startup(p, H) {
    const nb = H.cardBonus(p, 'network');
    return { cat: 'chance', icon: '🚀', title: '起業する？', src: ['kaigyo'], text: '開業資金の平均は約1,000万円前後（日本政策金融公庫の調査）。5年後に続いている割合は調査により大きく異なります。',
      choice: [
        { label: '起業する', sub: `-500万円・軌道に乗る 約${pct(35 + nb)}%`, go: () => { H.money(p, -500, '開業資金'); return ({ cat: 'chance', icon: '🚀', title: '事業の行方', src: ['kaigyo'],
          out: [{ p: 8, label: '大成功！', desc: '年収2000万円の社長に', tone: 'good', fx: () => { H.useCard(p, 'network'); H.setJob(p, 'self', true); p.payMul = 3; p.flags.bossWin = true; H.happy(p, 8); } },
                { p: pct(27 + nb), label: '軌道に乗った', desc: '', tone: 'good', fx: () => { H.useCard(p, 'network'); H.setJob(p, 'self', true); H.happy(p, 4); } },
                { p: 100 - 8 - pct(27 + nb), label: '失敗して撤退', desc: '-300万円', tone: 'bad', fx: () => { H.useCard(p, 'network'); H.money(p, -300, '撤退'); H.happy(p, -4); } }] }); } },
        { label: 'やめておく', sub: '', go: () => null },
      ] };
  },
  car(p, H) {
    return { cat: 'chance', icon: '🚗', title: '車を買う？', src: ['game'], text: '車の維持費（保険・税金・駐車場・ガソリン）は年40〜60万円ほど。地方では必需品。',
      choice: [{ label: '買う', sub: '-250万円・幸福 +3', go: () => { H.money(p, -250, '車'); H.happy(p, 3); p.car = true; return null; } }, { label: '買わない', sub: '', go: () => null }] };
  },
  trip(p, H) {
    return { cat: 'chance', icon: '🌏', title: '海外旅行', src: ['game'], text: '日本人の出国者数は1,473万人（2025年）。パスポートを持っている人は約2割。',
      choice: [{ label: '行く', sub: '-40万円・幸福 +4', go: () => { H.money(p, -40, '旅行'); H.happy(p, 4); p.flags.trips = (p.flags.trips || 0) + 1; return null; } }, { label: '貯金する', sub: '', go: () => null }] };
  },
  juken(p, H) {
    if (!p.kids.length) return O.trip(p, H);
    return { cat: 'chance', icon: '🏫', title: '子どもの中学受験', src: ['gakushu'], text: '幼稚園から高校まですべて公立なら約614万円、すべて私立なら約1,969万円（子供の学習費調査）。',
      choice: [{ label: '私立に挑戦', sub: '合格 約60%・合格すると教育費が増える', go: () => ({ cat: 'family', icon: '🏫', title: '合格発表', src: ['gakushu'],
        out: [{ p: 60, label: '合格！', desc: '6年で約600万円の追加', tone: 'good', fx: () => { H.money(p, -600, '私立の学費'); H.happy(p, 3); } },
              { p: 40, label: '公立へ', desc: '塾代 -150万円', tone: 'neutral', fx: () => H.money(p, -150, '塾代') }] }) },
        { label: '公立でいい', sub: '', go: () => null }] };
  },
  oldjob(p, H) {
    return { cat: 'chance', icon: '🧓', title: 'シルバー人材センター', src: ['roudou'], text: '高齢になっても働く人は増えています。',
      choice: [{ label: '働く', sub: '+60万円・健康 +2', go: () => { H.money(p, 60, '仕事'); H.health(p, 2); return null; } }, { label: 'のんびり', sub: '幸福 +1', go: () => { H.happy(p, 1); return null; } }] };
  },
  license_ret(p, H) {
    return { cat: 'chance', icon: '🚙', title: '運転免許の返納', src: ['kotsu'], text: '2025年の交通事故死者は2,547人で過去最少。高齢運転者の事故の割合は高まっています。',
      choice: [{ label: '返納する', sub: '幸福 -1・事故の心配なし', go: () => { p.car = false; H.happy(p, -1); return null; } }, { label: 'まだ運転する', sub: '', go: () => null }] };
  },
};
const O_BY_AGE = a => a < 22 ? ['license', 'abroad', 'trip', 'invest'] : a < 32 ? ['license', 'invest', 'car', 'house', 'trip', 'startup'] : a < 42 ? ['house', 'invest', 'startup', 'juken', 'car', 'trip'] : a < 52 ? ['house', 'juken', 'invest', 'startup', 'trip'] : a < 65 ? ['reform', 'invest', 'trip', 'house'] : ['trip', 'oldjob', 'license_ret', 'reform'];

// 家族・恋愛（f）
const F = {
  love(p, H) {
    if (p.married) return F.family(p, H);
    return { cat: 'love', icon: '💘', title: '出会い', src: ['shussho'], text: '18〜34歳の未婚者のうち、交際相手がいない人は男性で約7割、女性で約6割（2021年）。',
      out: [{ p: 28, label: '恋人ができた！', desc: '結婚の判定 +15%', tone: 'good', fx: () => { p.partner = true; H.happy(p, 4); } },
            { p: 52, label: 'いい友だちが増えた', desc: '', tone: 'neutral', fx: () => H.happy(p, 1) },
            { p: 20, label: '失恋…', desc: '', tone: 'bad', fx: () => { p.partner = false; H.happy(p, -3); } }] };
  },
  smoke(p, H) {
    return { cat: 'life', icon: '🚬', title: '飲み会でタバコを勧められた', src: ['kenei', 'tabako'], text: '喫煙率は男性24.5%・女性6.5%（2024年）。喫煙者は寿命が男性で約8年・女性で約10年短いという研究があります。',
      choice: [{ label: '吸ってみる', w: 1, sub: '幸福 +1・健康リスク大', go: () => { p.smoke = true; H.happy(p, 1); return null; } },
               { label: '断る', w: 4, sub: '', go: () => null }] };
  },
  family(p, H) {
    if (!p.married) return F.love(p, H);
    return { cat: 'family', icon: '👨‍👩‍👧', title: '家族の時間', src: ['ikukyu'], text: '男性の育児休業取得率は30.1%（2023年度）、女性は84.1%。',
      choice: [{ label: '家族との時間を優先', sub: '幸福 +4・年収 -3%', go: () => { H.happy(p, 4); H.payUp(p, .97); return null; } },
               { label: '仕事を優先', sub: '年収 +3%・幸福 -1', go: () => { H.payUp(p, 1.03); H.happy(p, -1); return null; } }] };
  },
  pet(p, H) {
    return { cat: 'family', icon: '🐕', title: 'ペットを飼う？', src: ['pet'], text: '飼われている犬は約682万頭、猫は約885万頭（2025年）。犬の生涯費用は約250万円前後と言われます。',
      choice: [{ label: '飼う', sub: '-200万円（一生分）・幸福 +5', go: () => { H.money(p, -200, 'ペット'); H.happy(p, 5); return null; } }, { label: '飼わない', sub: '', go: () => null }] };
  },
  wedding(p, H) {
    return { cat: 'family', icon: '💒', title: '友人の結婚式', src: ['game'], text: 'ご祝儀の相場は友人なら3万円。年に何回も重なることも。',
      out: [{ p: 60, label: '1回', desc: '-5万円', tone: 'neutral', fx: () => { H.money(p, -5, 'ご祝儀'); H.happy(p, 1); } },
            { p: 30, label: '3回も！', desc: '-15万円', tone: 'bad', fx: () => { H.money(p, -15, 'ご祝儀'); H.happy(p, 1); } },
            { p: 10, label: '式で運命の出会い', desc: '恋人ができた', tone: 'good', fx: () => { H.money(p, -5, 'ご祝儀'); if (!p.married) p.partner = true; H.happy(p, 3); } }] };
  },
  care(p, H) {
    return { cat: 'family', icon: '👵', title: '親の介護', src: ['kaigo'], text: '要支援・要介護の認定率は、65〜74歳で約4%、75歳以上で約3割。',
      out: [{ p: 65, label: '親はまだ元気', desc: '', tone: 'good', fx: () => H.happy(p, 1) },
            { p: 35, label: '介護が始まった', desc: '-120万円・幸福 -3', tone: 'bad', fx: () => { H.money(p, -120, '介護費用'); H.happy(p, -3); } }] };
  },
  grand(p, H) {
    if (!p.kids.length) return F.pet(p, H);
    return { cat: 'family', icon: '🧒', title: '孫が生まれた？', src: ['jinko'], text: '第1子出産時の母の平均年齢は31.0歳（2025年）。',
      out: [{ p: 45, label: '孫が生まれた！', desc: 'お祝い -30万円・幸福 +6', tone: 'good', fx: () => { H.money(p, -30, 'お祝い'); H.happy(p, 6); p.grand = (p.grand || 0) + 1; } },
            { p: 55, label: 'まだ', desc: '', tone: 'neutral' }] };
  },
  spouse(p, H) {
    if (!p.married) return F.pet(p, H);
    return { cat: 'family', icon: '💐', title: '結婚記念日', src: ['game'], text: '',
      choice: [{ label: '旅行に行く', sub: '-30万円・幸福 +4', go: () => { H.money(p, -30, '記念日旅行'); H.happy(p, 4); return null; } }, { label: '家でお祝い', sub: '幸福 +1', go: () => { H.happy(p, 1); return null; } }] };
  },
};
const F_BY_AGE = a => a < 22 ? ['love', 'smoke', 'love'] : a < 32 ? ['love', 'wedding', 'smoke', 'family', 'pet'] : a < 42 ? ['family', 'love', 'pet', 'wedding'] : a < 52 ? ['family', 'care', 'pet'] : a < 65 ? ['care', 'spouse', 'grand'] : ['grand', 'spouse', 'pet'];

// お金（m）
const M = {
  lottery(p, H) {
    return { cat: 'money', icon: '🎫', title: '年末ジャンボを10枚買う？', src: ['takara'], text: '1等7億円（前後賞合わせて10億円）の当選確率は2,000万分の1（2026年 年末ジャンボ）。宝くじの還元率は5割を下回ります。',
      choice: [{ label: '買う（3,000円）', sub: '1等 0.00005%', go: () => { H.money(p, -.3, '宝くじ10枚'); return { cat: 'money', icon: '🎫', title: '抽選！', src: ['takara'],
        out: [{ p: .00005, label: '1等 7億円', desc: '人生が変わった！', tone: 'good', fx: () => { H.money(p, 70000, '宝くじ'); H.happy(p, 10); } },
              { p: .01, label: '3等 100万円', desc: '', tone: 'good', fx: () => H.money(p, 100, '宝くじ') },
              { p: 10, label: '7等 300円', desc: '差し引き -2,700円', tone: 'neutral', fx: () => H.money(p, .03, '宝くじ') },
              { p: 89.99, label: 'はずれ', desc: '-3,000円', tone: 'bad' }] }; } },
        { label: '買わない', sub: '期待値は購入額の半分以下', go: () => null }] };
  },
  fraud(p, H) {
    return { cat: 'money', icon: '📱', title: 'SNSで「必ず儲かる投資」の誘い', src: ['sagi'], text: 'SNS型投資詐欺の被害は年に数百億円規模。「有名人がすすめる」「元本保証で高利回り」は典型的な手口。',
      choice: [{ label: '話を聞いてみる', sub: '', go: () => ({ cat: 'money', icon: '📱', title: 'その結果…', src: ['sagi'],
        out: [{ p: 75, label: 'だまされた', desc: '-300万円', tone: 'bad', fx: () => { H.money(p, -300, '詐欺被害'); H.happy(p, -5); } },
              { p: 25, label: '途中で気づいた', desc: '', tone: 'neutral' }] }) },
        { label: '無視する', sub: '', go: () => { H.happy(p, 1); return null; } }] };
  },
  furusato(p, H) {
    return { cat: 'money', icon: '🍚', title: 'ふるさと納税', src: ['game'], text: '自己負担2,000円で返礼品がもらえる。利用者は約1,000万人。',
      out: [{ p: 100, label: 'お米と牛肉が届いた', desc: '+3万円相当・幸福 +1', tone: 'good', fx: () => { H.money(p, 3, '返礼品'); H.happy(p, 1); } }] };
  },
  expense(p, H) {
    return { cat: 'money', icon: '🧾', title: '急な出費', src: ['kakei'], text: '冠婚葬祭、家電の故障、車の修理…。',
      out: [{ p: 50, label: '家電が壊れた', desc: '-15万円', tone: 'bad', fx: () => H.money(p, -15, '家電') },
            { p: 30, label: 'スマホを落として割った', desc: '-5万円', tone: 'bad', fx: () => H.money(p, -5, 'スマホ') },
            { p: 20, label: '何もなかった', desc: '', tone: 'good' }] };
  },
  tax(p, H) {
    return { cat: 'money', icon: '🧮', title: '確定申告', src: ['game'], text: '医療費控除や住宅ローン控除で税金が戻ることも。',
      out: [{ p: 60, label: '還付金', desc: '+5万円', tone: 'good', fx: () => H.money(p, 5, '還付金') },
            { p: 40, label: 'とくになし', desc: '', tone: 'neutral' }] };
  },
  windfall(p, H) {
    return { cat: 'money', icon: '🍀', title: '臨時収入', src: ['game'], text: '',
      out: [{ p: 40, label: '商店街の福引で当たり', desc: '+3万円', tone: 'good', fx: () => H.money(p, 3, '福引') },
            { p: 50, label: 'ポイントがたまった', desc: '+1万円', tone: 'good', fx: () => H.money(p, 1, 'ポイント') },
            { p: 10, label: '株主優待と配当', desc: '+10万円', tone: 'good', fx: () => H.money(p, 10, '配当') }] };
  },
};
const M_BY_AGE = a => a < 32 ? ['lottery', 'expense', 'fraud', 'windfall', 'furusato'] : a < 65 ? ['lottery', 'expense', 'fraud', 'furusato', 'tax', 'windfall'] : ['fraud', 'expense', 'lottery', 'windfall'];

// 健康（h）
const Hh = {
  checkup(p, H) {
    let ab = 59;
    const mods = [];
    if (p.health < 50) { ab += 15; mods.push('健康状態が悪い：+15%'); }
    if (p.smoke) { ab += 8; mods.push('喫煙：+8%'); }
    ab = pct(ab);
    return { cat: 'health', icon: '🩺', title: '健康診断', src: ['kenshin'], mods, text: '会社の定期健康診断で、何らかの所見がある人は59.4%（2024年）。',
      out: [{ p: 100 - ab, label: '異常なし', desc: '健康 +3', tone: 'good', fx: () => H.health(p, 3) },
            { p: r1(ab * .8), label: '要経過観察', desc: '生活を見直そう', tone: 'neutral', fx: () => H.health(p, -1) },
            { p: r1(ab * .2), label: '要精密検査', desc: '再検査 -3万円・早めにわかってよかった', tone: 'bad', fx: () => { H.money(p, -3, '再検査'); H.health(p, 2); } }] };
  },
  flu(p, H) {
    return { cat: 'health', icon: '🤧', title: 'インフルエンザの季節', src: ['infl'], text: '毎シーズン、日本人の約1割前後がインフルエンザにかかるといわれます。',
      choice: [{ label: '予防接種を受ける', sub: '-4千円・かかる確率が下がる', go: () => fluRoll(p, H, 5) }, { label: '受けない', sub: '', go: () => fluRoll(p, H, 10) }] };
  },
  injury(p, H) {
    let q = 3; const mods = [];
    if (H.age(p) >= 65) { q = 8; mods.push('65歳以上：転倒・骨折が増える'); }
    return { cat: 'health', icon: '🚑', title: 'ヒヤリとした一日', src: ['kotsu', 'kyukyu'], mods, text: '交通事故の負傷者は年約34万人（2025年）。救急車で運ばれる人は年676万人で、およそ18人に1人。',
      out: [{ p: 100 - q, label: '何事もなかった', desc: '', tone: 'good' },
            { p: q, label: 'けがで入院', desc: '-20万円・健康 -8', tone: 'bad', fx: () => { H.money(p, -20, '入院'); H.health(p, -8); } }] };
  },
  sport(p, H) {
    return { cat: 'health', icon: '🏃', title: '運動を始める？', src: ['kenei'], text: '運動習慣のある人は男性約36%・女性約28%。',
      choice: [{ label: 'ジムに通う', sub: '-10万円/年・健康 +8', go: () => { H.money(p, -10, 'ジム'); H.health(p, 8); return null; } }, { label: 'めんどう', sub: '健康 -2', go: () => { H.health(p, -2); return null; } }] };
  },
  dementia(p, H) {
    if (H.age(p) < 65) return Hh.checkup(p, H);
    const q = H.age(p) >= 75 ? 18 : 6;
    return { cat: 'health', icon: '🧠', title: '物忘れが気になる', src: ['ninchi'], text: '65歳以上の認知症の有病率は12.3%、軽度認知障害（MCI）は15.5%（2022年）。',
      out: [{ p: 100 - q - 10, label: '年相応', desc: '', tone: 'good' },
            { p: 10, label: '軽度認知障害（MCI）', desc: '運動と人づきあいで改善することも。健康 -5', tone: 'neutral', fx: () => H.health(p, -5) },
            { p: q, label: '認知症と診断', desc: '介護サービスを使う。-200万円', tone: 'bad', fx: () => { H.money(p, -200, '介護'); H.health(p, -15); H.happy(p, -3); } }] };
  },
};
function fluRoll(p, H, q) {
  return { cat: 'health', icon: '🤧', title: 'インフルエンザ', src: ['infl'], text: '',
    out: [{ p: 100 - q, label: 'かからなかった', desc: '', tone: 'good' }, { p: q, label: 'かかった', desc: '1週間寝込んだ。健康 -3', tone: 'bad', fx: () => { H.health(p, -3); H.money(p, -2, '通院'); } }] };
}
const H_BY_AGE = a => a < 32 ? ['checkup', 'flu', 'sport', 'injury'] : a < 65 ? ['checkup', 'flu', 'sport', 'injury'] : ['dementia', 'injury', 'checkup', 'flu', 'sport'];

// できごと（l）：いろいろ
const L = {
  quake(p, H) {
    return { cat: 'disaster', icon: '🏚️', title: '地震保険に入る？', src: ['jishin'], text: '南海トラフ地震の30年以内の発生確率は「60〜90%程度以上」または「20〜50%」（2つの計算方法）、首都直下地震（M7程度）は70%程度。',
      choice: [{ label: '入る', sub: '年2万円', go: () => { p.quakeIns = true; return null; } }, { label: '入らない', sub: '', go: () => { p.quakeIns = false; return null; } }] };
  },
  fire(p, H) {
    return { cat: 'disaster', icon: '🔥', title: '住まいの防犯・防火', src: ['kasai', 'hanzai'], text: '住宅火災は年約1.2万件、住宅への侵入窃盗は年約1.7万件（2025年）。総世帯は約5,600万なので、どちらも1世帯あたり年0.03%前後。',
      out: [{ p: 99.94, label: '何事もなかった', desc: '', tone: 'good' },
            { p: .03, label: '空き巣に入られた', desc: '-30万円', tone: 'bad', fx: () => { H.money(p, -30, '空き巣'); H.happy(p, -3); } },
            { p: .03, label: '火事になった', desc: '火災保険で再建。-100万円', tone: 'bad', fx: () => { H.money(p, -100, '火災'); H.happy(p, -5); } }] };
  },
  move(p, H) {
    return { cat: 'life', icon: '📦', title: '引っ越し', src: ['game'], text: '日本人は一生に平均3〜4回引っ越すといわれます。',
      out: [{ p: 50, label: '住みやすい町に', desc: '幸福 +2・-20万円', tone: 'good', fx: () => { H.money(p, -20, '引っ越し'); H.happy(p, 2); } },
            { p: 50, label: '思ったより騒がしい', desc: '-20万円', tone: 'bad', fx: () => H.money(p, -20, '引っ越し') }] };
  },
  friend(p, H) {
    return { cat: 'life', icon: '🍻', title: '同窓会', src: ['game'], text: '',
      out: [{ p: 60, label: '楽しかった', desc: '幸福 +2', tone: 'good', fx: () => { H.happy(p, 2); H.money(p, -1, '会費'); } },
            { p: 25, label: '仕事の話を聞いて焦る', desc: '幸福 -1', tone: 'neutral', fx: () => H.happy(p, -1) },
            { p: 15, label: '初恋の人と再会', desc: '幸福 +3', tone: 'good', fx: () => { H.happy(p, 3); if (!p.married) p.partner = true; } }] };
  },
  hobby(p, H) {
    return { cat: 'life', icon: '🎸', title: '趣味にハマる', src: ['game'], text: '推し活・キャンプ・釣り・ゲーム…。',
      choice: [{ label: 'とことんハマる', sub: '-30万円・幸福 +4', go: () => { H.money(p, -30, '趣味'); H.happy(p, 4); return null; } }, { label: 'ほどほどに', sub: '幸福 +1', go: () => { H.happy(p, 1); return null; } }] };
  },
  volunteer(p, H) {
    return { cat: 'life', icon: '🙌', title: '地域の役員を頼まれた', src: ['game'], text: '',
      choice: [{ label: '引き受ける', sub: '幸福 +2・健康 -1', go: () => { H.happy(p, 2); H.health(p, -1); return null; } }, { label: '断る', sub: '', go: () => null }] };
  },
  heat(p, H) {
    const q = H.age(p) >= 65 ? 4 : 1.5;
    return { cat: 'disaster', icon: '🥵', title: '記録的な猛暑', src: ['kyukyu'], text: '熱中症で救急搬送される人は毎夏およそ10万人規模。半数以上が高齢者。',
      out: [{ p: 100 - q, label: '乗り切った', desc: '電気代 -3万円', tone: 'neutral', fx: () => H.money(p, -3, '電気代') },
            { p: q, label: '熱中症で搬送', desc: '健康 -6', tone: 'bad', fx: () => { H.health(p, -6); H.money(p, -5, '通院'); } }] };
  },
};
const L_BY_AGE = a => ['quake', 'fire', 'move', 'friend', 'hobby', 'heat'].concat(a >= 40 ? ['volunteer'] : []);
const W_BY_AGE = a => a < 32 ? ['quit3', 'overtime', 'bonus', 'side', 'transfer'] : a < 50 ? ['promo', 'overtime', 'bonus', 'transfer', 'side'] : ['layoff', 'bonus', 'promo', 'side'];

/* ───────── 社会のできごと（全員に関わる。3周ごと） ───────── */
function evSociety(H, yrs) {
  const ann = { quake: .03, crash: .08, boom: .12, infl: .1, pand: .02 };
  const q = k => r1((1 - Math.pow(1 - ann[k], yrs)) * 100);
  const out = [
    { k: 'quake', label: '大地震が発生', desc: '持ち家は被害。地震保険があれば半分補償。', tone: 'bad' },
    { k: 'crash', label: '株価が暴落（不況）', desc: '投資は-35%。中小企業はリストラも。', tone: 'bad' },
    { k: 'pand', label: '感染症の大流行', desc: '全員 健康 -5・幸福 -3', tone: 'bad' },
    { k: 'infl', label: '物価高', desc: '全員 -30万円', tone: 'bad' },
    { k: 'boom', label: '好景気・株高', desc: '投資は+30%・全員 年収+3%', tone: 'good' },
  ].map(o => Object.assign(o, { p: q(o.k) }));
  const rest = r1(100 - out.reduce((s, o) => s + o.p, 0));
  out.unshift({ k: 'calm', label: '平穏な時代', desc: '', tone: 'neutral', p: rest });
  return { cat: 'society', icon: '📰', title: '社会のできごと', src: ['jishin', 'kabu', 'game'],
    text: `この${yrs}年ほどの間に日本で起きること。首都直下地震は30年以内に70%程度、株価の大きな下落はおよそ10年に1回。全員に影響します。`,
    out: out.map(o => ({ p: o.p, label: o.label, desc: o.desc, tone: o.tone, fx: () => H.society(o.k) })) };
}

/* ───────── マスに止まったときのイベントの選び方 ───────── */
function pick(arr, H) { return arr[Math.floor(H.rnd() * arr.length)]; }
function eventFor(p, sq, H) {
  const a = sq.age;
  switch (sq.k) {
    case 'J': return evJobHunt(p, H);
    case 'D': return evDecade(p, H);
    case 'R': return evRetire(p, H);
    case 'G': return evGoal(p, H);
    case 'w': return p.retired || p.student ? (p.student ? O[pick(O_BY_AGE(a), H)](p, H) : O.oldjob(p, H)) : W[pick(W_BY_AGE(a), H)](p, H);
    case 'o': return O[pick(O_BY_AGE(a), H)](p, H);
    case 'f': return F[pick(F_BY_AGE(a), H)](p, H);
    case 'm': return M[pick(M_BY_AGE(a), H)](p, H);
    case 'h': return Hh[pick(H_BY_AGE(a), H)](p, H);
    case 'l': return L[pick(L_BY_AGE(a), H)](p, H);
    case 'c': { const c = H.drawCard(p); return { cat: 'card', icon: '🃏', title: '人生カードを引いた', src: ['game'], text: '自分の番に使えるカードです（最大4枚。あふれたら古いものから捨てる）。', info: true, card: CARDS[c] }; }
  }
  return null;
}

window.JD = { HOOK, silent, nextOf, buildBoard, LAYOUTS, DICE, DICE_SHOP, SRC, BOARD, KIND, JOBS, EDU, FAMILY, CARDS, CARD_IDS, GOALS, GOAL_PROG, evBirth, evRoute, eventFor, evSociety, decadeName, fm };
})();
