// 食べ物のお店のきまりの問題を作る（ブラウザと node の両方で使う）。
// 中身は、食品衛生法・食品衛生法施行令・食品衛生法施行規則の条文（下の SRC。e-Gov 法令検索で 2026-12-28 に読んだ）に書いてあることだけ。
// 1問は、食べ物の店や工場を始める場面を見て、決まりどおりの答え（許可か届出か・だれに・いつ・何年・何回・だれがするか）を選ぶ。正解したら2段目「これは、どの決まり？」を選ぶ。
// 都道府県や市の条例・保健所ごとのくわしい運用・酒税法など別の法律・一人ずつの事情の判断は答えにしない。
// 人の名前は作り話。乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS・言い回しの並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const HO = "https://laws.e-gov.go.jp/law/322AC0000000233", RE = "https://laws.e-gov.go.jp/law/328CO0000000229", KI = "https://laws.e-gov.go.jp/law/323M40000100023";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    f51: ["食品衛生法 第51条（公衆衛生上必要な措置）", HO],
    f54: ["食品衛生法 第54条（営業施設の基準）", HO],
    f55: ["食品衛生法 第55条（営業の許可）", HO],
    f56: ["食品衛生法 第56条（営業の承継）", HO],
    f57: ["食品衛生法 第57条（営業の届出）", HO],
    z35: ["食品衛生法施行令 第35条（営業の指定）", RE],
    z352: ["食品衛生法施行令 第35条の2（公衆衛生に与える影響が少ない営業）", RE],
    r662: ["食品衛生法施行規則 第66条の2（公衆衛生上必要な措置）", KI],
    r67: ["食品衛生法施行規則 第67条（許可の申請）", KI],
    r71: ["食品衛生法施行規則 第71条（変更の届出）", KI],
    b17: ["食品衛生法施行規則 別表第十七（衛生管理の基準）", KI],
  };

  // 2段目「これは、どの決まり？」の5つ
  const GROUPS = {
    teido: { name: "許可か届出か", sub: "許可・届出・どちらもいらない" },
    tetsuzuki: { name: "手続き", sub: "だれに・いつ・引き継ぎ・変更" },
    kikan: { name: "期間と回数", sub: "5年・年1回・年2回・300食" },
    hito: { name: "人のきまり", sub: "食品衛生責任者・ふぐ" },
    eisei: { name: "衛生管理", sub: "計画・記録・体調" },
  };
  const GRP_WHY = {
    teido: "営業は、許可がいるもの（施行令の一覧）、届出でよいもの、どちらもいらないもの（施行令 第35条の2）の3つに分かれます（食品衛生法 第55条・第57条）。",
    tetsuzuki: "許可は都道府県知事に申請します。届出は始める前に出し、引き継いだり変わったりしたときも届け出ます（食品衛生法 第55条〜第57条、施行規則 第71条）。",
    kikan: "許可の有効期間は5年以上、水質検査は年1回以上、ねずみ・昆虫の駆除は年2回以上など、決まりに数字があります（食品衛生法 第55条、施行規則 別表第十七）。",
    hito: "営業者は食品衛生責任者を定めます。ふぐは、知事などが認めた人がさばくか、その人が立ち会います（施行規則 別表第十七）。",
    eisei: "営業者は衛生管理計画を作って守り、記録を残し、見直します。体調が悪い人は、診察や作業の中止がいるかを調べます（施行規則 第66条の2・別表第十七）。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { teido: "どれ？", tetsuzuki: "手続き", kikan: "数字", hito: "だれが？", eisei: "衛生" };
  const WHO = ["Aさん", "Bさん", "Cさん", "Dさん"];
  const nOpt = (lv) => (lv === 0 ? 3 : 4);
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return !ms || ms.length !== 1 ? NaN : ms[0].endsWith("万") ? parseFloat(ms[0]) * 1e4 : parseFloat(ms[0]); };
  function choose(R, lv, ans, pool) {
    const cand = [...new Set(pool)].filter((x) => x !== ans), k = nOpt(lv) - 1, a = numOf(ans), v = cand.map(numOf);
    let wrong;
    if (!isNaN(a) && cand.length > k && v.every((x) => !isNaN(x)) && new Set(v).size === v.length && !v.includes(a)) {
      const lo = cand.filter((x, i) => v[i] < a), hi = cand.filter((x, i) => v[i] > a);
      const from = Math.max(0, k - hi.length), to = Math.min(k, lo.length), nl = from + (R() * (to - from + 1) | 0), nh = k - nl; // 正解より小さい選び肢の数を、できる範囲で同じ確率にする
      wrong = [...pickN(R, lo, nl), ...pickN(R, hi, nh)];
    } else wrong = pickN(R, cand, k);
    return shuffle(R, [ans, ...wrong]);
  }
  const KINDS = [];
  const K = (id, lv, grp, media, name, look, key, why, src, make) => KINDS.push({ id, lv, grp, media, name, look, key, why, src, make });

  // 営業の3つの分かれ方（施行令 第35条・第35条の2。ここにない営業は届出）。QA の resolve() は別に書いた言葉の表で答えを出し直す
  const YES = "許可がいる", TOD = "届出でよい", NON = "許可も届出もいらない";
  const PERMIT = ["レストランを開く", "ラーメン店を開く", "喫茶店を開く", "居酒屋を開く", "パンを焼いて、店で売る", "ケーキやクッキーをつくって売る", "豆腐をつくって売る", "うどんやそばの麺をつくって売る", "漬物をつくって売る", "アイスクリームをつくって売る", "ジュースなどの清涼飲料水をつくって売る", "みそをつくって売る", "納豆をつくって売る", "煮物や揚げ物の総菜をつくって売る"];
  const NOTIFY = ["包装しない野菜や果物を店で売る", "冷蔵が必要な牛乳やヨーグルトを、容器包装のまま売る", "食品を冷蔵庫や冷凍庫であずかる倉庫を営む", "容器包装に入った食肉を、そのまま仕入れて冷蔵して売る", "生きたままの魚を売る", "容器包装に入った鮮魚を、そのまま仕入れて売る"];
  const EXEMPT = ["冷やさない倉庫で、食品をあずかる仕事だけをする", "冷やさずに食品を運ぶ仕事だけをする", "缶詰やレトルト食品だけを、常温で売る", "ラップなど食品用の容器や包装を売る"];
  const ALL3 = [...PERMIT.map((s) => [s, YES]), ...NOTIFY.map((s) => [s, TOD]), ...EXEMPT.map((s) => [s, NON])];
  const sceneQ = (w, s) => `${WHO[w]}は、${s}ことにした。営業の手続きは？`;

  // ---- やさしい ----
  K("kyoka", 0, "teido", "teido", "一覧にあれば許可", "食べ物の店や工場の多くは、許可がいります。", "飲食店・パン屋・豆腐や漬物の工場などは、施行令の一覧にあり、都道府県知事の許可がいります。",
    "施行令 第35条の一覧にある営業は、都道府県知事の許可がいります（食品衛生法 第54条・第55条）。", ["z35", "f55"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, PERMIT.length - 1), ans = YES, o = choose(R, lv, ans, [TOD, NON]);
      return { q: sceneQ(w, PERMIT[i]), opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  K("todokede", 0, "teido", "teido", "一覧にないなら届出", "一覧にも、例外にもない営業は、届出です。", "許可の一覧にも、届出がいらない営業にもない営業は、保健所などへの届出でよいです。",
    "許可の一覧（施行令 第35条）にも、届出がいらない営業（第35条の2）にもない営業は、届出をします（食品衛生法 第57条）。", ["f57", "z35", "z352"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, NOTIFY.length - 1), ans = TOD, o = choose(R, lv, ans, [YES, NON]);
      return { q: sceneQ(w, NOTIFY[i]), opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  K("fuyo", 0, "teido", "teido", "影響が少ない営業はいらない", "運ぶだけ・あずかるだけ・常温の缶詰売りなどです。", "冷やさず運ぶだけ・あずかるだけ、缶詰などの常温の食品の販売は、許可も届出もいりません。",
    "公衆衛生に与える影響が少ない営業は、届出がいりません（食品衛生法 第57条、施行令 第35条の2）。", ["z352", "f57"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, EXEMPT.length - 1), ans = NON, o = choose(R, lv, ans, [YES, TOD]);
      return { q: sceneQ(w, EXEMPT[i]), opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  K("chiji", 0, "tetsuzuki", "tetsuzuki", "許可を出すのは都道府県知事", "許可を出すのは、県や都のいちばん上の人です。", "営業の許可を出すのは都道府県知事です。国の大臣や税務署ではありません。",
    "営業の許可は、都道府県知事から受けます（食品衛生法 第55条第1項）。", ["f55"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, PERMIT.length - 1), ans = "都道府県知事", o = choose(R, lv, ans, ["厚生労働大臣", "税務署長", "消防署長", "国税局長"]);
      return { q: `${WHO[w]}は、${PERMIT[i]}ことにした。営業の許可を出すのはだれ？`, opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  K("mae", 0, "tetsuzuki", "tetsuzuki", "届出は始める前に", "届出は「あらかじめ」出します。", "届出が要る営業は、営業を始める前に、保健所などへ届け出ます。",
    "届出は、営業を始める前に（あらかじめ）します（食品衛生法 第57条第1項）。", ["f57"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, NOTIFY.length - 1), ans = "営業を始める前に届け出る", o = choose(R, lv, ans, ["営業を始めて1年後に届ける", "営業をやめるときに届ける", "届出はしなくてよい"]);
      return { q: `${WHO[w]}は、${NOTIFY[i]}ことにした。届出はいつ出す？`, opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  const PLACE = ["パンを焼いて、店で売る", "レストランを開く", "豆腐をつくって売る", "包装しない野菜や果物を店で売る", "生きたままの魚を売る", "喫茶店を開く"];
  K("sekinin", 0, "hito", "hito", "食品衛生責任者を定める", "店ごとに、衛生を見る人を決めます。", "営業者は、食品衛生責任者を定めます。定めるのは営業者です。",
    "営業者は食品衛生責任者を定めます（食品衛生法施行規則 別表第十七 一）。", ["b17", "r662"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, PLACE.length - 1), ans = "営業する人が定める", o = choose(R, lv, ans, ["決めなくてよい", "市役所が決める", "お客さんが決める", "保健所長が決める"]);
      return { q: `${WHO[w]}は、${PLACE[i]}ことにした。食品衛生責任者はどうする？`, opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });

  // ---- ふつう ----
  K("yuko5", 1, "kikan", "kikan", "有効期間は5年以上", "許可の有効期間は「5年を下らない」です。", "知事は、許可に有効期間を付けられます。短すぎてはならず、5年以上にします。",
    "知事は、許可に5年を下らない有効期間を付けることができます（食品衛生法 第55条第3項）。", ["f55"],
    (R, lv) => { const w = ri(R, 0, 3), n = [1, 2, 3, 4, 5, 6, 7, 8, 10][ri(R, 0, 8)], ans = n >= 5 ? "付けられる" : "付けられない", o = choose(R, lv, ans, ["付けられる", "付けられない", "毎年かならず更新になる", "営業者が自由に決める"]);
      return { q: `${WHO[w]}の店の許可に、知事が有効期間を${n}年として付けた。この条件は付けられる？`, opts: o, ans, v: `${n}.${w}:${o.join(".")}`, a: { n } }; });
  const OK = ["調理師の免許をもっている", "製菓衛生師の免許をもっている", "栄養士の資格をもっている", "管理栄養士の資格をもっている", "都道府県の食品衛生責任者の講習会を受けた"],
    NG = ["料理は得意だが、資格も講習会もない", "店の経営者だが、資格も講習会もない", "アルバイトで3年働いたが、資格も講習会もない"];
  K("shikaku", 1, "hito", "hito", "資格か講習会がいる", "調理師などの資格か、講習会が目安です。", "食品衛生責任者になれるのは、調理師・製菓衛生師・栄養士・管理栄養士などか、講習会を受けた人です。",
    "食品衛生責任者は、調理師・製菓衛生師・栄養士・管理栄養士など、または知事等が認める講習会を受けた者です（施行規則 別表第十七 一）。", ["b17"],
    (R, lv) => { const w = ri(R, 0, 3), ok = R() < 0.6, i = ok ? ri(R, 0, OK.length - 1) : ri(R, 0, NG.length - 1), ans = ok ? "なれる" : "なれない", o = choose(R, lv, ans, ["なれる", "なれない", "半年の仕事の経験でなれる", "ほかの店の人の推薦でなれる"]);
      return { q: `${WHO[w]}は、${(ok ? OK : NG)[i]}。${WHO[w]}は、食品衛生責任者になれる？`, opts: o, ans, v: `${ok ? 1 : 0}.${i}.${w}:${o.join(".")}`, a: { ok } }; });
  const SHOKEI = ["許可を受けた店を、友人から譲り受けた", "許可を受けた親が亡くなり、子ひとりが店を相続した", "許可を受けた会社が別の会社と合併して、残った会社になった", "許可を受けた会社の店を、分割で引き継いだ会社になった"];
  K("shokei", 1, "tetsuzuki", "tetsuzuki", "店を引き継いだら届出", "許可は、引き継いだ人に移ります。", "店を譲り受けたり、相続や合併などで引き継いだら、許可を受けた人の立場を引き継ぎ、すぐに届け出ます。",
    "営業の譲渡・相続・合併・分割で、許可営業者の地位を承継した者は、遅滞なく届け出ます（食品衛生法 第56条）。", ["f56"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, SHOKEI.length - 1), ans = "許可の立場を引き継ぎ、遅滞なく届け出る", o = choose(R, lv, ans, ["許可は消えて、新しく取り直す", "届出もなく、そのまま営業できる", "1年後にまとめて届け出る", "引き継いだ人は営業できない"]);
      return { q: `${WHO[w]}は、${SHOKEI[i]}。どうする？`, opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  const HEN = ["店の屋号を変えた", "申請した人の氏名が変わった", "申請した人の住所が変わった", "食品衛生責任者を別の人に替えた"];
  K("henkou", 1, "tetsuzuki", "tetsuzuki", "変わったら速やかに届出", "屋号・氏名・住所・責任者が変わったら届けます。", "屋号・氏名・住所・食品衛生責任者などが変わったら、速やかに届け出ます。",
    "許可や届出の事項（氏名・住所・屋号・食品衛生責任者など）が変わったときは、速やかに届け出ます（施行規則 第71条）。", ["r71", "r67"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, HEN.length - 1), ans = "速やかに届け出る", o = choose(R, lv, ans, ["次の更新のときにまとめて届ける", "届出はいらない", "1年たってから届ける"]);
      return { q: `${WHO[w]}の店で、${HEN[i]}。保健所などへ、どうする？`, opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  const USE = ["料理に使う", "食品を洗うのに使う", "氷をつくるのに使う", "飲み物をつくるのに使う"];
  K("suishitsu", 1, "kikan", "kikan", "井戸水は年1回以上の検査", "水道以外の水は、1年に1回以上調べます。", "水道以外の飲める水（井戸水など）を使う店は、1年に1回以上、水質検査をして、成績書をとっておきます。",
    "水道以外の飲用に適する水を使う場合は、1年に1回以上、水質検査を行います（施行規則 別表第十七 四）。", ["b17"],
    (R, lv) => { const w = ri(R, 0, 3), u = ri(R, 0, 3), ans = "1年に1回以上", o = choose(R, lv, ans, ["5年に1回以上", "10年に1回以上", "3年に1回以上", "1年に2回以上", "1か月に1回以上"]);
      return { q: `${WHO[w]}の店は、水道ではなく井戸水を${USE[u]}。水質検査は、どれくらい？`, opts: o, ans, v: `${u}.${w}:${o.join(".")}`, a: { u } }; });
  K("nezumi", 1, "kikan", "kikan", "駆除は年2回以上・記録1年", "ねずみと虫は、年に2回以上です。", "ねずみ・昆虫の駆除は、原則として1年に2回以上。やった記録は1年間とっておきます。",
    "ねずみ及び昆虫の駆除作業は、原則として1年に2回以上行い、実施記録を1年間保存します（施行規則 別表第十七 五）。", ["b17"],
    (R, lv) => { const w = ri(R, 0, 3), t = ri(R, 0, 1), ans = t ? "1年間" : "1年に2回以上",
        o = t ? choose(R, lv, ans, ["3か月間", "半年間", "2年間", "3年間", "5年間"]) : choose(R, lv, ans, ["1年に1回以上", "1年に4回以上", "1か月に1回以上", "1年に3回以上", "1週間に1回以上"]);
      return { q: t ? `${WHO[w]}の店で、ねずみ・昆虫の駆除をした。その記録は、原則どれくらいとっておく？` : `${WHO[w]}の店で、ねずみ・昆虫の駆除作業は、原則どれくらいする？`, opts: o, ans, v: `${t}.${w}:${o.join(".")}`, a: { t } }; });
  const SYM = ["下痢", "腹痛", "発熱", "吐き気とおう吐", "黄疸", "皮膚の化膿"];
  K("shojo", 1, "eisei", "eisei", "体調が悪い人は調べる", "症状を調べて、診察や作業の中止がいるか考えます。", "食品を扱う人に下痢・発熱などの症状があるときは、症状をくわしく調べ、診察と作業の中止がいるか判断します。",
    "食品等取扱者に黄疸・下痢・腹痛・発熱・吐き気やおう吐などの症状があるときは、診察と作業の中止が必要か判断します（施行規則 別表第十七 七）。", ["b17"],
    (R, lv) => { const w = ri(R, 0, 3), s = ri(R, 0, SYM.length - 1), ans = "症状を調べ、診察と作業の中止がいるか判断する", o = choose(R, lv, ans, ["薬を飲ませて、そのまま調理を続けさせる", "何もせず、いつもどおり働かせる", "様子を見ながら、作業は続けさせる"]);
      return { q: `${WHO[w]}の店で、調理する人に「${SYM[s]}」の症状が出た。営業者はどうする？`, opts: o, ans, v: `${s}.${w}:${o.join(".")}`, a: {} }; });

  // ---- むずかしい ----
  K("hantei", 2, "teido", "teido", "3つの分かれ方を見分ける", "一覧にあるか、例外にあるか、どちらもないかです。", "施行令の一覧にあれば許可、届出がいらない例外にあれば不要、どちらにもなければ届出です。",
    "許可の一覧（施行令 第35条）、届出がいらない営業（第35条の2）、それ以外は届出（食品衛生法 第57条）です。", ["z35", "z352", "f57"],
    (R, lv) => { const w = ri(R, 0, 3), i = ri(R, 0, ALL3.length - 1), [s, ans] = ALL3[i], o = choose(R, lv, ans, [YES, TOD, NON, "保健所に相談すれば、どれでもよい"]);
      return { q: sceneQ(w, s), opts: o, ans, v: `${i}.${w}:${o.join(".")}`, a: {} }; });
  K("futatsu", 2, "teido", "teido", "2つのうち許可がいるのは", "許可の一覧にあるほうを探します。", "2つの営業のうち、施行令の一覧にあるほうだけが許可がいります。もう一方は、届出か不要です。",
    "許可がいるのは、施行令 第35条の一覧にある営業です。一覧にない営業は、届出か不要です（食品衛生法 第54条・第55条）。", ["z35", "f55"],
    (R, lv) => { const w = ri(R, 0, 3), p = ri(R, 0, PERMIT.length - 1), oth = [...NOTIFY, ...EXEMPT], x = ri(R, 0, oth.length - 1), left = R() < 0.5,
        a = left ? PERMIT[p] : oth[x], b = left ? oth[x] : PERMIT[p], ans = left ? "アのほう" : "イのほう", o = choose(R, lv, ans, ["アのほう", "イのほう", "アもイも", "どちらも許可はいらない"]);
      return { q: `つぎの2つのうち、許可がいるのは？ ア：${a}　イ：${b}`, opts: o, ans, v: `${p}.${x}.${left ? 1 : 0}.${w}:${o.join(".")}`, a: { left } }; });
  const TAT = ["6か月", "1年", "1年6か月", "3年", "5年", "10年"], TM = [6, 12, 18, 36, 60, 120];
  const KK = ["法律に違反して刑を受け、刑を終えてから", "営業の許可を取り消されてから"];
  K("kekkaku", 2, "tetsuzuki", "tetsuzuki", "2年たたないと断られることも", "刑や取消しから2年がたったかを見ます。", "法律に違反して刑を受けたり、許可を取り消されたりして2年がたたない人には、知事は許可を与えないことができます。",
    "刑の執行を終わってから、または許可の取消しから2年を経過しない者には、許可を与えないことができます（食品衛生法 第55条第2項）。", ["f55"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, 1), t = ri(R, 0, 5), ans = TM[t] < 24 ? "与えないことができる" : "この理由では断れない", o = choose(R, lv, ans, ["与えないことができる", "この理由では断れない", "かならず与えない", "10年たつまで与えない"]);
      return { q: `${WHO[w]}は、${KK[k]}${TAT[t]}たった。知事は、新しい営業の許可を与えないことができる？`, opts: o, ans, v: `${k}.${t}.${w}:${o.join(".")}`, a: { m: TM[t] } }; });
  const FG = ["ふぐ料理店", "居酒屋", "すし店", "割烹の店"];
  K("fugu", 2, "hito", "hito", "ふぐは認められた人が", "ふぐは、知事などが認めた人がさばきます。", "ふぐは、種類を見分け、毒のある所を取る技術があると知事等が認めた人がさばくか、その人が立ち会います。",
    "ふぐを処理する営業者は、知事等が認める者に処理させ、またはその者の立会いの下に処理させます（施行規則 別表第十七 一）。", ["b17"],
    (R, lv) => { const w = ri(R, 0, 3), f = ri(R, 0, 3), ans = "知事等が認めた人がさばく（立ち会う）", o = choose(R, lv, ans, ["調理師の免許があれば、だれでもよい", "店の主人が決めた人ならよい", "お客さんが選んだ人がさばく", "料理が上手な人ならよい"]);
      return { q: `${WHO[w]}の${FG[f]}で、ふぐを出す。だれがさばくのが決まり？`, opts: o, ans, v: `${f}.${w}:${o.join(".")}`, a: {} }; });
  const PL = ["工場", "製造所", "会社", "加工場"];
  K("kanri", 2, "hito", "hito", "管理者が責任者を兼ねる", "食品衛生管理者は、責任者も兼ねられます。", "食品衛生管理者がいるときは、その人が食品衛生責任者を兼ねることができます。",
    "食品衛生管理者は、食品衛生責任者を兼ねることができます（施行規則 別表第十七 一）。", ["b17"],
    (R, lv) => { const w = ri(R, 0, 3), p = ri(R, 0, 3), ans = "兼ねることができる", o = choose(R, lv, ans, ["兼ねられない", "知事が許せば兼ねられる", "届出をすれば兼ねられる", "1年だけ兼ねられる"]);
      return { q: `${WHO[w]}の${PL[p]}には、食品衛生管理者がいる。その人は、食品衛生責任者を兼ねられる？`, opts: o, ans, v: `${p}.${w}:${o.join(".")}`, a: {} }; });
  const KS = "原材料と調理済みの食品を保存する", KN = "この基準では、保存は求められない";
  K("kenshoku", 2, "kikan", "kikan", "300食・750食で検食", "1回300食・1日750食が目安です。", "同じ食品を、1回に300食か1日に750食以上つくって出す営業者は、原材料と調理済みの食品を保存します。",
    "同一の食品を1回300食又は1日750食以上調理し提供する営業者は、原材料及び調理済の食品を適切な期間保存します（施行規則 別表第十七 八）。", ["b17"],
    (R, lv) => { const w = ri(R, 0, 3), m = ri(R, 0, 1), n = m ? [200, 500, 749, 750, 800, 1000][ri(R, 0, 5)] : [100, 200, 299, 300, 400, 500][ri(R, 0, 5)], ans = n >= (m ? 750 : 300) ? KS : KN, o = choose(R, lv, ans, [KS, KN, "原材料のみ保存する", "調理済みの食品のみ保存する"]);
      return { q: `${WHO[w]}の給食の店は、同じ食品を${m ? "1日に" : "1回に"}${n}食つくって出す。保存の決まりは？`, opts: o, ans, v: `${m}.${n}.${w}:${o.join(".")}`, a: { m, n } }; });
  const DUTY = [["衛生管理計画を作り、関係する人に周知する", "計画づくり"], ["衛生管理をした記録を残し、保存する", "記録"], ["計画や手順書の効果を調べ、必要なら見直す", "見直し"], ["手順書を、必要に応じて作る", "手順書"]],
    NODUTY = ["計画は作らず、口で伝える", "記録は書かず、頭で覚えておく", "見直しは、事故が起きるまでしない", "手順書は、作ってはならない", "衛生管理は、お客さんに任せる"];
  K("keikaku", 2, "eisei", "eisei", "計画・記録・見直し", "衛生管理は、計画・記録・見直しの流れです。", "営業者は、衛生管理計画を作って周知し、実施を記録して保存し、効果を調べて見直します。",
    "営業者は、衛生管理計画の作成と周知、手順書の作成、記録と保存、効果の検証と見直しをします（施行規則 第66条の2）。", ["r662", "f51"],
    (R, lv) => { const w = ri(R, 0, 3), d = ri(R, 0, 3), ans = DUTY[d][0], o = choose(R, lv, ans, NODUTY);
      return { q: `${WHO[w]}の店で、衛生管理について営業者が決まりで行うことは、どれ？`, opts: o, ans, v: `${d}.${w}:${o.join(".")}`, a: { d } }; });

  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end
  // part:hardPick:begin（shared-workflows の template/parts/data/hardPick.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function hardPick(date, pool, extra, n) { const ord = (a) => a.slice().sort((x, y) => seedOf("hard-order:" + x) - seedOf("hard-order:" + y)), p = ord(pool), e = ord(extra || []); while (p.length < 2 * n && e.length) p.push(e.shift()); const s = (Math.floor(Date.parse(date) / 864e5) * n) % p.length; return Array.from({ length: Math.min(n, p.length) }, (_, i) => p[(s + i) % p.length]); }
  // part:hardPick:end
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.media], type: "act", rev: false, src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  // 上級（むずかしい3つ）は、種類を決まった順に回して選ぶ。前の日と同じ種類にならない（hardPick）。今日のむずかしいと同じ種類は外す
  function hardTags(date) {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(String(date)) && !isNaN(Date.parse(date)) ? date : "2026-12-28", dh = dailyTags(d)[4].split("|")[0];
    return hardPick(d, kindsOf(2).filter((x) => x !== dh), [], 3).map((id, n) => `${id}|${d}:h${n}`);
  }
  const SGE = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, MEDIA, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = SGE; else root.SGE = SGE;
})(typeof self !== "undefined" ? self : this);
