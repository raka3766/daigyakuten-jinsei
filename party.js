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
    mods: ['😊 幸福度（そのまま点数）', '💴 お金（純資産。増えるほど伸びはゆるやか）', '🕊️ 寿命（ゴールで決まる。長生きほど少しプラス）', '🎯 秘密の目標（達成で+15点）', '🔮 予想（大事な場面だけ・1人最大15点）',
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
    text: '達成すると+15点。選んだ目標はほかの人には見えません（スマホの人は自分の画面で選びます）。',
    choice: ks.map(g => ({ label: GOALS[g].n, sub: GOALS[g].d, w: 1, go: () => { p.goal = g; H.log(p, '秘密の目標を決めた'); return null; } })) };
}

/* ───────── 🤝 共同企画：商店街の一日カフェ ───────── */
function evCoop(p, H) {
  const others = H.players().filter(q => q !== p && !q.finished);
  let cand = others.filter(q => q.id !== p.flags.lastPartner); if (!cand.length) cand = others;   // 同じ人ばかり誘えない
  const opts = cand.map(q => ({ label: `${q.name}さんに頼む`, sub: `宣伝の得意さ（愛嬌）${st(q, 'charm')}`, w: 1 + st(q, 'charm') / 5, go: () => { p.flags.lastPartner = q.id; return invite(p, q, H); } }));
  return { cat: 'chance', icon: '🤝', title: '共同企画：商店街の一日カフェ', src: ['game'], img: 'ev/a_shop', stat: false,
    text: '商店街のお祭りで、一日だけカフェを開くことに。あなたが運営、だれかに宣伝を頼もう。頼まれた人は自分の画面で返事をします。',
    choice: opts.concat([{ label: 'ひとりでやる', sub: 'もうけは小さめ', w: .3, go: () => result(p, null, H) }]) };
}
function invite(p, q, H) {
  return { pid: q.id, cat: 'chance', icon: '📨', title: `${p.name}さんから一日カフェのお誘い`, src: ['game'], stat: false,
    text: `${p.name}さんが運営。あなたの役割を選んでください。成功すれば二人とも得をします。見送っても損はありません。`,
    choice: [
      { label: '📣 宣伝重視で参加', sub: `愛嬌${st(q, 'charm')}・見た目${st(q, 'looks')}で勝負。大成功しやすいが、外すと赤字も大きめ`, w: 1.5 + st(q, 'charm') / 5, go: () => result(p, q, H, 'ad') },
      { label: '🍰 接客重視で参加', sub: `根性${st(q, 'grit')}・愛嬌${st(q, 'charm')}で勝負。大失敗しにくい堅実型`, w: 1.5 + st(q, 'grit') / 5, go: () => result(p, q, H, 'serve') },
      { label: '今回は見送る', sub: '損はなし', w: 1, go: () => { const r = result(p, null, H); r.text = `${q.name}さんは今回は見送り。` + r.text; return r; } },
    ] };
}
function result(p, q, H, role) {
  // 成功しやすさ：運営（頭脳・根性）＋相手の役割（宣伝＝愛嬌と見た目／接客＝根性と愛嬌）。つながりを選んだ人がいると少し上がる
  const qs = !q ? 0 : role === 'serve' ? (st(q, 'grit') + st(q, 'charm')) / 2 : (st(q, 'charm') * 2 + st(q, 'looks')) / 3;
  const z = (st(p, 'brain') + st(p, 'grit')) / 2 - 5 + (q ? (qs - 5) * .8 + 1.5 : -1) + (p.flags.style === 'bond' || (q && q.flags.style === 'bond') ? 1 : 0);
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
        fx: () => { if (q) { H.money(p, 80, '一日カフェ'); H.money(q, 30, '一日カフェの手伝い'); H.happy(p, 3); H.happy(q, 3); } else { H.money(p, 40, '一日カフェ'); H.happy(p, 2); } both('大成功', '🎉', 4); } },
      { p: mid, label: 'まずまずの売れ行き', desc: q ? `${p.name} +${fm(15)}・二人とも幸福 +1` : `+${fm(5)}`, tone: 'neutral',
        fx: () => { if (q) { H.money(p, 15, '一日カフェ'); H.happy(p, 1); H.happy(q, 1); } else H.money(p, 5, '一日カフェ'); } },
      { p: bad, label: 'お客さんが来ない…大失敗', desc: `${p.name} -${fm(q && role === 'ad' ? 40 : 30)}・幸福 -1` + (q ? `（${q.name}は損なし）` : ''), tone: 'bad',
        fx: () => { H.money(p, q && role === 'ad' ? -40 : -30, '一日カフェの赤字'); H.happy(p, -1); both('大失敗（いい思い出）', '💦', 2); } },
    ] };
}

const prevEventFor = JD.eventFor;
JD.eventFor = function (p, sq, H) {
  if (sq.k === 'p') return evCoop(p, H);
  return prevEventFor(p, sq, H);
};
JD.party = { rulesNode, startNodes, evCoop, goalNode };
})();
