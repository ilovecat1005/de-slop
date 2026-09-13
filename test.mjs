import { clean, DELETE_RULES, REPLACE_RULES, FLAG_RULES } from "./rules.js";

let failures = 0;
function check(name, cond, extra = "") {
  if (!cond) { failures += 1; console.error(`✗ ${name}${extra ? "\n   " + extra : ""}`); }
  else console.log(`✓ ${name}`);
}

// 刪除開場白
let r = clean("總而言之，這個方案可以執行。");
check("deletes zh opener", r.result === "這個方案可以執行。" && r.deleted === 1, JSON.stringify(r.result));

r = clean("It is important to note that the deadline is Friday.");
check("deletes en filler", r.result === "The deadline is Friday." || r.result === "the deadline is Friday.", JSON.stringify(r.result));

// 替換用詞
r = clean("這個功能至關重要，旨在提升效率。");
check("replaces zh terms", r.result === "這個功能非常重要，目的是提升效率。" && r.replaced === 2, JSON.stringify(r.result));

r = clean("We should utilize this API to leverage the data.");
check("replaces en terms", r.result === "We should use this API to use the data." && r.replaced === 2, JSON.stringify(r.result));

// 大小寫
r = clean("Moreover, it works.");
check("case-insensitive replace", r.result === "Also, it works." && r.replaced === 1, JSON.stringify(r.result));

// 標記不動原文
r = clean("這是一站式服務。");
check("flags without changing", r.result === "這是一站式服務。" && r.flagged === 1, JSON.stringify(r.result));

// 先長後短
r = clean("這是至關重要的一環。");
check("longer rule wins", r.result === "這是重要的一環。" && r.replaced === 1, JSON.stringify(r.result));

// 沒有 AI 味就原樣輸出
r = clean("今天天氣很好，我們去散步吧。");
check("clean text untouched", r.result === "今天天氣很好，我們去散步吧。" && !r.changed);

// 混合案例統計
r = clean("總而言之，這個至關重要的功能可以有效地幫助你。");
check("mixed counts", r.deleted === 2 && r.replaced === 1, `deleted=${r.deleted} replaced=${r.replaced}`);
check("mixed output", r.result === "這個非常重要的功能可以幫助你。", JSON.stringify(r.result));

// 空輸入
check("empty input", clean("").result === "" && !clean("").changed);

check("rule lists non-empty", DELETE_RULES.length >= 20 && REPLACE_RULES.length >= 20 && FLAG_RULES.length >= 10);

// 新規則
r = clean("我們要對這份報告進行分析。");
check("進行X 規則", r.result === "我們要對這份報告分析。", JSON.stringify(r.result));
r = clean("眾所皆知，這個產品很有競爭力。");
check("眾所皆知 刪除", r.result === "這個產品很有競爭力。" && r.deleted === 1, JSON.stringify(r.result));

if (failures) { console.error(`\n${failures} test(s) failed`); process.exit(1); }
console.log("\nAll tests passed");
