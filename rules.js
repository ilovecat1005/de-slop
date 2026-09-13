// De-Slop — 清理中英文裡常見的 AI 腔調。三種處理方式：
//   delete：整段拿掉（加了也不會影響句意的開場白、填充詞）
//   replace：換成更自然的說法
//   flag：不動原文，只標記出來讓你自己判斷
// 規則按順序套用；新增規則時注意先長後短，避免被短規則搶先吃掉。

export const DELETE_RULES = [
  "總而言之，", "綜上所述，", "簡而言之，", "值得注意的是，", "值得一提的是，",
  "不難發現，", "眾所周知，", "眾所皆知，", "毫無疑問地，", "毫無疑問，",
  "顯而易見地，", "不可否認地，", "在我看來，", "不得不說，", "可以這麼說，",
  "在某種程度上，", "有效地", "更好地", "極大地",
  "It is worth noting that ", "It's worth noting that ",
  "It is important to note that ", "It's important to note that ",
  "In today's fast-paced world, ", "Needless to say, ",
  "It goes without saying that ", "At its core, ",
];

export const REPLACE_RULES = [
  ["至關重要的一環", "重要的一環"],
  ["至關重要", "非常重要"],
  ["不僅僅是", "不只是"],
  ["各式各樣的", "各種"],
  ["各式各樣", "各種"],
  ["提供強大的", "提供"],
  ["帶來了前所未有的", "帶來了新的"],
  ["旨在", "目的是"],
  ["助力", "幫助"],
  ["深入探討", "深入討論"],
  ["進行深入的", "深入"],
  ["進行優化", "優化"],
  ["進行修改", "修改"],
  ["進行討論", "討論"],
  ["進行分析", "分析"],
  ["做出了重大的", "做出重要的"],
  ["utilize", "use"],
  ["leverage", "use"],
  ["commence", "begin"],
  ["endeavor to", "try to"],
  ["furthermore", "also"],
  ["Moreover", "Also"],
  ["in order to", "to"],
  ["due to the fact that", "because"],
  ["a testament to", "proof of"],
];

export const FLAG_RULES = [
  "無縫", "革命性", "顛覆性", "一站式", "閉環", "抓手",
  "沉澱", "對標", "顆粒度", "底層邏輯", "組合拳",
  "deep dive into", "game-changer", "cutting-edge", "seamless", "empower",
];

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 依規則逐一處理「純文字」區段，被改過的區段不再參與後續規則，
// 這樣 diff 標記才不會互相覆蓋。
export function clean(input) {
  let segments = [{ kind: "plain", text: String(input ?? "") }];
  let deleted = 0;
  let replaced = 0;
  let flagged = 0;

  // delete
  {
    const next = [];
    for (const seg of segments) {
      const pattern = new RegExp(DELETE_RULES.map(escapeRe).join("|"), "g");
      let last = 0;
      for (const m of seg.text.matchAll(pattern)) {
        if (m.index > last) next.push({ kind: "plain", text: seg.text.slice(last, m.index) });
        next.push({ kind: "deleted", text: m[0] });
        deleted += 1;
        last = m.index + m[0].length;
      }
      if (last < seg.text.length) next.push({ kind: "plain", text: seg.text.slice(last) });
    }
    segments = next;
  }

  // replace
  {
    const next = [];
    for (const seg of segments) {
      if (seg.kind !== "plain") { next.push(seg); continue; }
      const pattern = new RegExp(REPLACE_RULES.map(([from]) => `(${escapeRe(from)})`).join("|"), "gi");
      let last = 0;
      for (const m of seg.text.matchAll(pattern)) {
        if (m.index > last) next.push({ kind: "plain", text: seg.text.slice(last, m.index) });
        const full = m[0];
        const rule = REPLACE_RULES.find(([from]) => from.toLowerCase() === full.toLowerCase());
        next.push({ kind: "replaced", text: full, replacement: rule[1] });
        replaced += 1;
        last = m.index + full.length;
      }
      if (last < seg.text.length) next.push({ kind: "plain", text: seg.text.slice(last) });
    }
    segments = next;
  }

  // flag（不動原文）
  {
    const next = [];
    for (const seg of segments) {
      if (seg.kind !== "plain") { next.push(seg); continue; }
      const pattern = new RegExp(FLAG_RULES.map(escapeRe).join("|"), "g");
      let last = 0;
      for (const m of seg.text.matchAll(pattern)) {
        if (m.index > last) next.push({ kind: "plain", text: seg.text.slice(last, m.index) });
        next.push({ kind: "flagged", text: m[0] });
        flagged += 1;
        last = m.index + m[0].length;
      }
      if (last < seg.text.length) next.push({ kind: "plain", text: seg.text.slice(last) });
    }
    segments = next;
  }

  const result = segments
    .map((s) => (s.kind === "replaced" ? s.replacement : s.kind === "deleted" ? "" : s.text))
    .join("");

  return {
    result,
    deleted,
    replaced,
    flagged,
    segments,
    changed: deleted + replaced > 0,
  };
}
