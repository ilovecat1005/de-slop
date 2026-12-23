// npm run eval — 用 eval/cases.jsonl 量測精確率與召回率。
import { readFileSync, readdirSync } from "node:fs";
import { checkText } from "./checker.js";

const rules = readdirSync(new URL("./rules/", import.meta.url))
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(new URL(`./rules/${f}`, import.meta.url), "utf-8")));
const cases = readFileSync(new URL("./eval/cases.jsonl", import.meta.url), "utf-8")
  .trim().split("\n").map((line) => JSON.parse(line));

const types = ["cn-term", "filler", "simplified", "term"];
const stats = Object.fromEntries(types.map((t) => [t, { tp: 0, fp: 0, fn: 0 }]));
let autofixFalsePositives = 0;
const falsePositives = [];
const falseNegatives = [];

for (const c of cases) {
  const marks = checkText(c.text, rules);
  if (c.expect === "none") {
    for (const m of marks) {
      stats[m.rule.type].fp++;
      if (m.autofix) autofixFalsePositives++;
      falsePositives.push(`${c.text} → 誤標「${m.text}」（${m.rule.id}）`);
    }
  } else {
    const hit = marks.some((m) => m.rule.type === c.expect);
    if (hit) stats[c.expect].tp++;
    else {
      stats[c.expect].fn++;
      falseNegatives.push(`${c.text} → 應標 ${c.expect}（${c.rule}）`);
    }
    // 同一句多標到其他類型的真問題不算誤判，只看不應標記句的誤標
  }
}

let tp = 0, fp = 0, fn = 0;
for (const t of types) {
  const s = stats[t];
  tp += s.tp; fp += s.fp; fn += s.fn;
  const precision = s.tp + s.fp ? s.tp / (s.tp + s.fp) : 1;
  const recall = s.tp + s.fn ? s.tp / (s.tp + s.fn) : 1;
  console.log(`${t}: 精確率 ${(precision * 100).toFixed(1)}% 召回率 ${(recall * 100).toFixed(1)}% (TP ${s.tp} FP ${s.fp} FN ${s.fn})`);
}
console.log(`整體: 精確率 ${(tp / (tp + fp) * 100).toFixed(1)}% 召回率 ${(tp / (tp + fn) * 100).toFixed(1)}% (TP ${tp} FP ${fp} FN ${fn})`);
console.log(`正常句 autofix 誤改次數: ${autofixFalsePositives}`);
console.log(`測試句 ${cases.length} 句（不應標記 ${cases.filter((c) => c.expect === "none").length} 句）`);
if (falsePositives.length) console.log("誤判句:\n" + falsePositives.slice(0, 20).join("\n"));
if (falseNegatives.length) console.log("漏抓句:\n" + falseNegatives.slice(0, 20).join("\n"));
