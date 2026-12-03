/* 大逆転人生 — パーティーモード（約20分・大人から）
   ・はじめ：生まれは裏でまとめて決めて「プロフィール」1枚に。本人は「どんな人生にする？」と「秘密の目標（3つから1つ）」を選ぶ
   ・🤝共同企画マス：ほかのプレイヤーを1人誘い、誘われた人は自分のスマホで返事をする（見送っても損はない）
   choice.js のあと・core.js の前に読み込む */
(function () {
'use strict';
const JD = window.JD;
const { fm, GOALS, JOBS, FAMILY, st, statUp, statView } = JD;
const pickW = (arr, w, H) => { const t = arr.reduce((s, x) => s + w(x), 0); let r = H.rnd() * t; for (const x of arr) { r -= w(x); if (r <= 0) return x; } return arr[arr.length - 1]; };

/* ───────── はじめ：勝ち方の説明（全員） ───────── */
function rulesNode(bonusPub, H) {
  return { cat: 'chance', icon: '📜', title: 'パーティーモード：勝ち方', src: ['game'], info: true, stat: false,
    text: '22歳から65歳の定年、80歳のゴールまで。途中で亡くなることはありません。最後に点数の合計で順位を決めます。',
    mods: ['😊 幸福度（そのまま点数）', '💴 お金（純資産。増えるほど伸びはゆるやか）', '🕊️ 寿命（ゴールで決まる。長生きほど少しプラス）', '🎯 秘密の目標（むずかしさで +10〜25点）', '🔮 予想（大事な場面だけ・1人最大15点）',
      `🏅 ボーナス賞（各+10点）：${bonusPub.join('・')}（ほかに秘密の賞が2つ）`] };
}

/* ───────── はじめ：プロフィール → 生き方 → 秘密の目標 ───────── */
function startNodes(p, H) {
  const notes = [];
  JD.silent(JD.birthNodes(p, H), p, H, notes);   // 生まれ（場所・家庭・きょうだい・誕生・顔・能力）を裏で判定
  const k = p.kid || {};
  const prof = { cat: 'birth', icon: '🪪', title: `${p.name}のプロフィール`, src: ['births25', 'kiso25'], info: true, stat: false,
    portrait: p.char ? `img/ch_${p.char}_3.jpg` : '', stats: p.stats ? statView(p) : null,
    text: `${k.pref || '日本'}生まれ・${(FAMILY[p.family] || FAMILY.mid).n}の家庭で育った22歳。生まれや能力は統計と運で決まりました。`,
    fx: () => styleNode(p, H) };
  return [prof];
}
// どんな人生にする？（最初の仕事と、もらえる能力・特典が決まる）
function styleNode(p, H) {
  const b = st(p, 'brain'), c = st(p, 'charm'), l = st(p, 'looks');
  const job = (list) => pickW(list, x => x[1], H)[0];
  const set = (edu, j, why) => { H.setEdu(p, edu); H.setJob(p, j); H.album(p, '🧭', why + `（${JOBS[j].n}）`, 3, 'turn'); };
  return { cat: 'work', icon: '🧭', title: 'どんな人生にする？', src: ['game'], stat: false,
    text: `ここからはあなたが決める人生。生き方で、最初の仕事と、もらえる能力・特典が変わります。（頭脳${b}・愛嬌${c}・美貌${l}）`,
    choice: [
      { label: '安定して暮らしたい', sub: '会社員・公務員など／幸福 +2', w: 2, go: () => { p.flags.style = 'safe'; set(b >= 6 ? 'univ' : 'high', job([['big', b >= 7 ? 3 : 1], ['gov', 1.5], ['sme', 2], ['nurse', 1]]), '安定した人生を選んだ'); H.happy(p, 2); return [jobIntro(p, H), goalNode(p, H)]; } },
      { label: '好きなことに賭けたい', sub: '起業・ITなど／根性 +1・人生カード1枚', w: 1, go: () => { p.flags.style = 'dream'; set(b >= 6 ? 'univ' : 'art', job([['self', 2], ['it', b >= 6 ? 2 : .5], ['cook', 1], ['beauty', 1], ['star', c + l >= 15 ? .8 : .1]]), '好きなことに賭けた'); statUp(p, 'grit', 1, H); H.drawCard(p); return [jobIntro(p, H), goalNode(p, H)]; } },
      { label: '人とのつながりを増やしたい', sub: '人を支える仕事など／愛嬌 +1・共同企画が成功しやすい', w: 1.5, go: () => { p.flags.style = 'bond'; set('high', job([['care', 1.5], ['nurse', 1], ['sme', 1.5], ['gov', 1]]), 'つながりを大切にする人生を選んだ'); statUp(p, 'charm', 1, H); return [jobIntro(p, H), goalNode(p, H)]; } },
    ] };
}
// 最初の仕事の紹介（F2）：何の仕事に就いたか・年収・この先どうなりやすいか
function jobIntro(p, H) {
  const j = JOBS[p.job] || {};
  const risk = j.self ? '収入は実力と運しだい。大きく当たることも' : j.risk >= .08 ? 'リストラ・倒産がやや起きやすい' : j.risk > 0 ? '大きな波は少なめ' : 'ほぼ安定（リストラなし）';
  return { cat: 'work', icon: j.icon || '💼', title: `最初の仕事：${j.n || ''}`, src: ['chingin'], info: true, stat: false,
    text: `${p.name}は${j.n || ''}として働きはじめました。`,
    mods: [`💴 はじめの年収 約${fm(Math.round(H.salary ? H.salary(p) : j.s || 0))}（住む地域・能力で変わる）`, j.pk ? `📈 ピーク（${j.pkAge}歳ごろ）の年収 約${fm(j.pk)}` : '', `⚖️ ${risk}`, j.ret ? `🎁 退職金の目安 約${fm(j.ret)}` : ''].filter(Boolean) };
}
// 秘密の目標：3つの中から1つ選ぶ（ほかの人には見えない）
function goalNode(p, H) {
  const ks = Object.keys(GOALS).sort(() => H.rnd() - .5).slice(0, 3);
  return { cat: 'chance', icon: '🎯', title: '秘密の目標を選ぶ', src: ['game'], secret: true, stat: false,
    text: '達成すると、むずかしさに応じて +10〜25点。選んだ目標はほかの人には見えません（スマホの人は自分の画面で選びます）。',
    choice: ks.map(g => ({ label: GOALS[g].n, sub: `${GOALS[g].d}・達成で+${GOALS[g].pts || 15}点`, w: 1, go: () => { p.goal = g; H.log(p, '秘密の目標を決めた'); return null; } })) };
}

/* ───────── 🤝 共同企画：商店街の一日カフェ ───────── */
// 縁：一緒にカフェを成功させた・同窓会に一緒に行った人。後の共同企画で「相棒」として効く（D04・例4）
const bondOf = (p, q) => !!(p.flags.bond && p.flags.bond[q.id]);
const addBond = (p, q, why) => { (p.flags.bond = p.flags.bond || {})[q.id] = why; (q.flags.bond = q.flags.bond || {})[p.id] = why; };
function evCoop(p, H) {
  const others = H.players().filter(q => q !== p && !q.finished);
  let cand = others.filter(q => q.id !== p.flags.lastPartner || bondOf(p, q)); if (!cand.length) cand = others;   // 同じ人ばかり誘えない（縁のある相棒は別）
  const opts = cand.map(q => ({ label: `${q.name}さんに頼む${bondOf(p, q) ? '（🤝相棒）' : ''}`,
    sub: `宣伝向き（愛嬌${st(q, 'charm')}・見た目${st(q, 'looks')}）／接客向き（根性${st(q, 'grit')}）${bondOf(p, q) ? `・前に${p.flags.bond[q.id]}仲：成功しやすい` : ''}`,
    w: 1 + st(q, 'charm') / 5 + (bondOf(p, q) ? 1 : 0), go: () => { p.flags.lastPartner = q.id; return invite(p, q, H); } }));
  return { cat: 'chance', icon: '🤝', title: '共同企画：商店街の一日カフェ', src: ['game'], img: 'ev/a_shop', stat: false,
    text: '商店街のお祭りで、一日だけカフェを開くことに。あなたが運営、だれかに宣伝を頼もう。頼まれた人は自分の画面で返事をします。',
    choice: opts.concat([{ label: 'ひとりでやる', sub: 'もうけは小さめ', w: .3, go: () => result(p, null, H) }]) };
}
function invite(p, q, H) {
  return { pid: q.id, cat: 'chance', icon: '📨', title: `${p.name}さんから一日カフェのお誘い`, src: ['game'], stat: false,
    text: `${p.name}さんが運営。あなたの役割を選んでください。成功すれば二人とも得をします。失敗しても赤字は運営の${p.name}さんだけ（あなたは損なし）。見送っても損はありません。${bondOf(p, q) ? '🤝 前にも組んだ相棒なので成功しやすい。' : ''}`,
    choice: [
      { label: '📣 宣伝重視で参加', sub: `愛嬌${st(q, 'charm')}・見た目${st(q, 'looks')}で勝負。大成功しやすいが、外すと赤字も大きめ`, w: 1.5 + st(q, 'charm') / 5, go: () => result(p, q, H, 'ad') },
      { label: '🍰 接客重視で参加', sub: `根性${st(q, 'grit')}・愛嬌${st(q, 'charm')}で勝負。大失敗しにくい堅実型`, w: 1.5 + st(q, 'grit') / 5, go: () => result(p, q, H, 'serve') },
      { label: '今回は見送る', sub: '損はなし', w: 1, go: () => { const r = result(p, null, H); r.text = `${q.name}さんは今回は見送り。` + r.text; return r; } },
    ] };
}
function result(p, q, H, role) {
  // 成功しやすさ：運営（頭脳・根性）＋相手の役割（宣伝＝愛嬌と見た目／接客＝根性と愛嬌）。つながりを選んだ人がいると少し上がる
  const qs = !q ? 0 : role === 'serve' ? (st(q, 'grit') + st(q, 'charm')) / 2 : (st(q, 'charm') * 2 + st(q, 'looks')) / 3;
  const z = (st(p, 'brain') + st(p, 'grit')) / 2 - 5 + (q ? (qs - 5) * .8 + 1.5 : -1) + (p.flags.style === 'bond' || (q && q.flags.style === 'bond') ? 1 : 0) + (q && bondOf(p, q) ? 1.5 : 0);
  let good = Math.max(10, Math.min(70, Math.round(35 + z * 6))), bad = Math.max(8, Math.min(50, Math.round(25 - z * 4)));
  if (q && role === 'serve') { good = Math.max(8, good - 8); bad = Math.max(5, Math.round(bad * .55)); }   // 接客：堅実
  if (q && role === 'ad') { good = Math.min(75, good + 6); bad = Math.min(50, bad + 3); }                   // 宣伝：大きく狙う
  const roleN = role === 'serve' ? '接客' : '宣伝';
  const mid = 100 - good - bad;
  const both = (t, icon, imp) => { H.album(p, icon, q ? `${q.name}さんと開いた一日カフェ：${t}` : `ひとりで開いた一日カフェ：${t}`, imp, 'people'); if (q) H.album(q, icon, `${p.name}さんの一日カフェを手伝った：${t}`, imp, 'people'); };
  return { pid: p.id, pid2: q ? q.id : null, big: true, cat: 'chance', icon: '☕', title: q ? `${p.name}×${q.name} 一日カフェの結果` : '一日カフェの結果', src: ['game'], img: 'ev/a_shop', stat: false,
    text: q ? `運営：${p.name}（頭脳${st(p, 'brain')}・根性${st(p, 'grit')}）／${roleN}：${q.name}（${role === 'serve' ? `根性${st(q, 'grit')}・愛嬌${st(q, 'charm')}` : `愛嬌${st(q, 'charm')}・見た目${st(q, 'looks')}`}）` : `運営も宣伝もひとりで。`,
    duo: q ? [{ id: p.id, role: '☕ 運営' }, { id: q.id, role: role === 'serve' ? '🍰 接客' : '📣 宣伝' }] : null,
    out: [
      { p: good, label: '行列ができた！大成功', desc: q ? `${p.name} +${fm(80)}・${q.name} +${fm(30)}・二人とも幸福 +3` : `+${fm(40)}・幸福 +2`, tone: 'good',
        fx: () => { if (q) { const again = bondOf(p, q); H.money(p, 80, '一日カフェ'); H.money(q, 30, '一日カフェの手伝い'); H.happy(p, 3); H.happy(q, 3); addBond(p, q, 'カフェを成功させた'); both(again ? '相棒と再び大成功' : '大成功', '🎉', again ? 5 : 4); } else { H.money(p, 40, '一日カフェ'); H.happy(p, 2); both('大成功', '🎉', 4); } } },
      { p: mid, label: 'まずまずの売れ行き', desc: q ? `${p.name} +${fm(15)}・二人とも幸福 +1` : `+${fm(5)}`, tone: 'neutral',
        fx: () => { if (q) { H.money(p, 15, '一日カフェ'); H.happy(p, 1); H.happy(q, 1); } else H.money(p, 5, '一日カフェ'); } },
      { p: bad, label: 'お客さんが来ない…大失敗', desc: `${p.name} -${fm(q && role === 'ad' ? 40 : 30)}・幸福 -1` + (q ? `（${q.name}は損なし）` : ''), tone: 'bad',
        fx: () => { H.money(p, q && role === 'ad' ? -40 : -30, '一日カフェの赤字'); H.happy(p, -1); both('大失敗（いい思い出）', '💦', 2); } },
    ] };
}

/* ───────── 🗳️ 全員が同時に選ぶ（D05）：スマホで選び、そろったら一斉に公開 ───────── */
const W = (p, H) => !p.retired && !p.student && p.job;
function voteReunion(H) {
  const ps = H.players().filter(q => !q.finished);
  return { vote: true, cat: 'chance', icon: '🍻', title: '🗳️ 全員で決める：同窓会の週末', src: ['game'], img: 'ev/n_reunion', stat: false, big: true,
    text: '今週末は同窓会。でも仕事も疲れもたまっている。全員がこっそり同時に選び、そろったら一斉に公開！ 同窓会は来た人が多いほど盛り上がる（1人でも少しは楽しい）。',
    out: [
      { p: 1, label: '🍻 同窓会に行く', desc: '-2万円。来た人数で幸福 +1〜+4。一緒に行った人と「縁」ができる', w: q => 1 + JD.st(q, 'charm') / 5 },
      { p: 1, label: '💼 休日出勤で稼ぐ', desc: '+15万円（働いていない人は日雇いで +8万円）・幸福 -1', w: q => 1 + (q.cash < 100 ? 1 : 0) },
      { p: 1, label: '🛋️ 家で休む', desc: '健康 +3', w: q => 1 + (q.health < 50 ? 1 : 0) },
    ],
    voteFx: (picks, byId) => {
      const go = ps.filter(q => picks[q.id] === 0), work = ps.filter(q => picks[q.id] === 1), rest = ps.filter(q => picks[q.id] === 2);
      const hp = go.length >= 3 ? 4 : go.length === 2 ? 3 : 1, lines = [];
      go.forEach(q => { H.money(q, -2, '同窓会'); H.happy(q, hp); go.forEach(r => { if (r !== q) addBond(q, r, '同窓会に行った'); }); });
      if (go.length) lines.push(`🍻 同窓会：${go.map(q => q.name).join('・')}（${go.length === 1 ? 'ひとりだけ…でも懐かしい顔に会えた。幸福 +1' : go.length === 2 ? '二人で盛り上がった！幸福 +3・縁ができた' : '大盛況！幸福 +4・みんなに縁ができた'}）`);
      work.forEach(q => { H.money(q, W(q) ? 15 : 8, '休日出勤'); H.happy(q, -1); });
      if (work.length) lines.push(`💼 休日出勤：${work.map(q => q.name).join('・')}（+15万円・幸福 -1${go.length >= 2 ? '。夜、みんなの楽しそうな写真がSNSに流れてきた' : ''}）`);
      rest.forEach(q => H.health(q, 3));
      if (rest.length) lines.push(`🛋️ 家で休んだ：${rest.map(q => q.name).join('・')}（健康 +3）`);
      if (!go.length) lines.push('🍻 同窓会には誰も来なかった。幹事だけが会場で待っていた…');
      if (go.length >= 2 && H.album) go.forEach(q => H.album(q, '🍻', `同窓会の週末：${go.filter(r => r !== q).map(r => r.name).join('・')}と盛り上がった`, 3, 'people'));
      return { cat: 'chance', icon: '📣', title: '一斉公開！ 同窓会の週末', src: ['game'], img: 'ev/n_reunion', info: true, stat: false,
        text: ps.map(q => `${q.name}：${['🍻', '💼', '🛋️'][picks[q.id]]}`).join('　'), mods: lines };
    } };
}
function voteChonai(H) {
  const ps = H.players().filter(q => !q.finished);
  return { vote: true, cat: 'chance', icon: '📋', title: '🗳️ 全員で決める：町内会の役員', src: ['game'], img: 'ev/r_yakusho', stat: false, big: true,
    text: '今年の町内会の役員を、この中から1人出してほしいと言われた。全員がこっそり同時に選ぶ。だれも引き受けなければ、断った人の中からくじ引き！',
    out: [
      { p: 1, label: '🙋 引き受ける', desc: '健康 -2・幸福 +2・愛嬌 +1（2人以上なら仕事を分けられて健康は減らない）', w: q => 1 + JD.st(q, 'charm') / 6 },
      { p: 1, label: '🙅 仕事を理由に断る', desc: '何もなし。ただし全員が断ったらくじ引き（当たると健康 -3・幸福 -2）', w: () => 1.6 },
    ],
    voteFx: (picks) => {
      const yes = ps.filter(q => picks[q.id] === 0), no = ps.filter(q => picks[q.id] === 1), lines = [];
      if (yes.length) {
        yes.forEach(q => { if (yes.length === 1) H.health(q, -2); H.happy(q, 2); JD.statUp(q, 'charm', 1, H); });
        lines.push(`🙋 引き受けた：${yes.map(q => q.name).join('・')}（幸福 +2・愛嬌 +1${yes.length === 1 ? '・健康 -2' : '。仕事を分けあえた'}）`);
        if (no.length) lines.push(`🙅 断った：${no.map(q => q.name).join('・')}（何もなし。ちょっと気まずい）`);
        if (yes.length >= 2) yes.forEach(q => yes.forEach(r => { if (r !== q) addBond(q, r, '町内会の役員をした'); }));
        yes.forEach(q => H.album && H.album(q, '📋', '町内会の役員を引き受けた', 2, 'people'));
      } else {
        const lose = no[Math.floor(H.rnd() * no.length)];
        H.health(lose, -3); H.happy(lose, -2);
        lines.push(`🎲 全員が断ったので、くじ引き…当たったのは ${lose.name}！（健康 -3・幸福 -2）`);
        if (H.album) H.album(lose, '🎲', '町内会の役員をくじで引き当てた', 2, 'event');
      }
      return { cat: 'chance', icon: '📣', title: '一斉公開！ 町内会の役員', src: ['game'], img: 'ev/r_yakusho', info: true, stat: false,
        text: ps.map(q => `${q.name}：${picks[q.id] === 0 ? '🙋' : '🙅'}`).join('　'), mods: lines };
    } };
}
// 何周目に出すか（社会のできごとの周 4・7・10・13 とは重ならない）
function voteFor(round, H) { return round === 6 ? voteReunion(H) : round === 12 ? voteChonai(H) : null; }

const prevEventFor = JD.eventFor;
JD.eventFor = function (p, sq, H) {
  if (sq.k === 'p') return evCoop(p, H);
  return prevEventFor(p, sq, H);
};
JD.party = { rulesNode, startNodes, evCoop, goalNode, voteFor, voteReunion, voteChonai, bondOf };
})();
