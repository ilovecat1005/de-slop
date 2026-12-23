// checker.js — 台灣用語檢查引擎。規則來自 rules/*.json，不寫死在程式裡。
// 逐項標記、由使用者決定，不自動改寫整篇。

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isEnglish = (s) => /^[\x00-\x7F]+$/.test(s);

function segmentBoundaries(text) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return null;
  try {
    const segmenter = new Intl.Segmenter("zh-Hant", { granularity: "word" });
    const bounds = new Set([0, text.length]);
    for (const seg of segmenter.segment(text)) {
      bounds.add(seg.index);
      bounds.add(seg.index + seg.segment.length);
    }
    return bounds;
  } catch {
    return null;
  }
}

// 回傳標記清單：{rule, start, end, text, suggest, autofix}
// options: {types: Set|Array, skip: Set of rule id or match text}
export function checkText(text, rules, options = {}) {
  const types = options.types ? new Set(options.types) : null;
  const skip = options.skip || new Set();
  const bounds = segmentBoundaries(text);
  const candidates = [];
  const simplified = new Map();
  for (const rule of rules) {
    if (rule.type === "simplified" && rule.match.length === 1 &&
        (!types || types.has("simplified")) &&
        !skip.has(rule.id) && !skip.has(rule.match)) {
      simplified.set(rule.match, rule);
    }
  }
  if (simplified.size) {
    for (let i = 0; i < text.length; i++) {
      const rule = simplified.get(text[i]);
      if (rule) {
        candidates.push({ rule, start: i, end: i + 1, text: text[i],
                          suggest: rule.suggest, autofix: rule.autofix });
      }
    }
  }
  for (const rule of rules) {
    if (rule.type === "simplified" && rule.match.length === 1) continue;
    if (types && !types.has(rule.type)) continue;
    if (skip.has(rule.id) || skip.has(rule.match)) continue;
    const english = isEnglish(rule.match);
    const pattern = english
      ? new RegExp(
          `${/^[A-Za-z]/.test(rule.match) ? "(?<![A-Za-z])" : ""}${escapeRe(rule.match)}${/[A-Za-z]$/.test(rule.match) ? "(?![A-Za-z])" : ""}`,
          "gi")
      : new RegExp(escapeRe(rule.match), "g");
    for (const m of text.matchAll(pattern)) {
      const start = m.index;
      const end = start + m[0].length;
      // except：例外詞與標記重疊就抑制（例如有效地址裡的有效地）
      let suppressed = false;
      for (const ex of rule.except || []) {
        let idx = text.indexOf(ex);
        while (idx !== -1) {
          if (idx < end && idx + ex.length > start) { suppressed = true; break; }
          idx = text.indexOf(ex, idx + 1);
        }
        if (suppressed) break;
      }
      if (suppressed) continue;
      // 詞邊界：標記切在詞中間時不自動改（例如輔助力道裡的助力）
      let autofix = rule.autofix;
      if (bounds && !english && rule.type !== "simplified") {
        if (!bounds.has(start) || !bounds.has(end)) {
          if (!bounds.has(start) && !bounds.has(end)) continue;
          autofix = false;
        }
      }
      if (!bounds && rule.type !== "simplified") autofix = false;
      let suggest = rule.suggest;
      if (english && suggest && /^[A-Z]/.test(m[0])) {
        suggest = suggest[0].toUpperCase() + suggest.slice(1);
      }
      candidates.push({
        rule, start, end, text: m[0], suggest, autofix,
      });
    }
  }
  // 先長後短、不重疊
  candidates.sort((a, b) =>
    a.start - b.start || (b.end - b.start) - (a.end - a.start));
  const marks = [];
  let lastEnd = -1;
  for (const c of candidates) {
    if (c.start < lastEnd) continue;
    marks.push(c);
    lastEnd = c.end;
  }
  return marks;
}

// 套用使用者接受的標記（marks 需含 accepted 布林），其餘原樣保留。
export function applyMarks(text, marks) {
  let out = "";
  let last = 0;
  for (const mark of [...marks].sort((a, b) => a.start - b.start)) {
    out += text.slice(last, mark.start);
    out += mark.accepted ? mark.suggest : text.slice(mark.start, mark.end);
    last = mark.end;
  }
  out += text.slice(last);
  return out;
}

export async function loadRules(base = "rules/") {
  const files = ["filler.json", "cn-terms.json", "simplified.json", "terms.json"];
  const all = [];
  for (const file of files) {
    const res = await fetch(base + file);
    if (!res.ok) throw new Error(`規則載入失敗：${file}`);
    all.push(...(await res.json()));
  }
  return all;
}
