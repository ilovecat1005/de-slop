import { readFileSync, readdirSync } from "node:fs";
import { checkText, applyMarks } from "../checker.js";

let failures = 0;
function check(name, cond, extra = "") {
  if (!cond) { failures++; console.error(`✗ ${name} ${extra}`); }
  else console.log(`✓ ${name}`);
}
const rules = readdirSync(new URL("../rules/", import.meta.url))
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync(new URL(`../rules/${f}`, import.meta.url), "utf-8")));

check("rules >= 200", rules.length >= 200, rules.length);
for (const r of rules) {
  if (!r.id || !r.type || !r.match || r.suggest === undefined || !r.reason ||
      !Array.isArray(r.except) || typeof r.autofix !== "boolean" ||
      r.examples.hit.length < 2 || r.examples.miss.length < 2) {
    check(`rule format ${r.id}`, false);
  }
}
check("rule format all", true);

// 規格三句不再改壞
for (const text of ["請輸入有效地址。", "這款輔助力道很強", "The commencement ceremony is on Friday."]) {
  const marks = checkText(text, rules);
  const applied = applyMarks(text, marks.map((m) => ({ ...m, accepted: m.autofix })));
  check(`not broken: ${text}`, applied === text, applied);
}
// 全部略過輸出與輸入完全相同（含空格換行）
{
  const text = "總而言之，  這個視頻\n\n值得注意的是，質量很好。  ";
  const marks = checkText(text, rules);
  check("skip all identical", applyMarks(text, marks.map((m) => ({ ...m, accepted: false }))) === text);
  check("marks found", marks.length >= 3, marks.length);
}
// 英文大小寫保留
{
  const marks = checkText("Moreover, we utilize it.", rules);
  const out = applyMarks("Moreover, we utilize it.", marks.map((m) => ({ ...m, accepted: true })));
  check("english case", out === "Also, we use it.", out);
}
// 規則 examples 自動執行：hit 要抓到、miss 的 autofix 不能改壞
let hitOk = 0, hitTotal = 0, missBroken = 0;
for (const r of rules) {
  for (const text of r.examples.hit) {
    hitTotal++;
    if (checkText(text, rules).some((m) => m.rule.id === r.id)) hitOk++;
  }
  for (const text of r.examples.miss) {
    const marks = checkText(text, rules);
    const out = applyMarks(text, marks.map((m) => ({ ...m, accepted: m.autofix })));
    if (out !== text) missBroken++;
  }
}
console.log(`examples hit ${hitOk}/${hitTotal}, miss broken ${missBroken}`);
check("examples hit rate >= 95%", hitOk / hitTotal >= 0.95);
check("examples miss not broken", missBroken === 0, missBroken);

// 一萬字一秒內
{
  const text = "總而言之，這個視頻的質量很好，值得注意的是我們要進行分析。".repeat(400);
  const t0 = performance.now();
  const marks = checkText(text, rules);
  const ms = performance.now() - t0;
  console.log(`10k chars: ${text.length} chars, ${marks.length} marks, ${ms.toFixed(1)}ms`);
  check("10k chars under 1s", ms < 1000, ms);
}


// TWVariants：台灣寫法不標、建議字是台灣寫法
{
  for (const text of ["端午節吃粽子", "他是家裡的老么", "麵包發霉了",
                      "廚房的灶台", "他是個書痴", "佳肴美酒"]) {
    const marks = checkText(text, rules);
    check(`not marked: ${text}`, marks.length === 0,
          marks.map((m) => m.text).join(","));
  }
  const marks = checkText("因为众人没来", rules);
  check("因为众人没来 suggestions",
        marks.map((m) => m.suggest).join("") === "為眾沒來",
        marks.map((m) => `${m.text}→${m.suggest}`).join(" "));
  const variants = new Set(
    readFileSync(new URL("../vendor/TWVariants.txt", import.meta.url), "utf-8")
      .split("\n")
      .filter((line) => line && !line.startsWith("#") && line.includes("\t"))
      .map((line) => line.split("\t")[0]));
  const bad = rules.filter((r) => r.type === "simplified" && variants.has(r.suggest));
  check("no suggest in TWVariants first column", bad.length === 0,
        bad.map((r) => `${r.match}→${r.suggest}`).join(" "));
}

if (failures) { console.error(`\n${failures} test(s) failed`); process.exit(1); }
console.log("\nAll checker tests passed");
