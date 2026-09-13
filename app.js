import { clean, DELETE_RULES, REPLACE_RULES, FLAG_RULES } from "./rules.js";

const input = document.getElementById("input");
const output = document.getElementById("output");
const stats = document.getElementById("stats");
const copyBtn = document.getElementById("copy-btn");
const clearBtn = document.getElementById("clear-btn");
const rulesList = document.getElementById("rules-list");

let lastResult = { result: "" };
let view = "diff";
let debounceTimer = 0;

input.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(run, 350);
});
document.querySelectorAll('input[name="view"]').forEach((radio) => {
  radio.addEventListener("change", () => { view = radio.value; render(); });
});
copyBtn.addEventListener("click", async () => {
  if (!lastResult.result) return;
  await navigator.clipboard.writeText(lastResult.result);
  const original = copyBtn.textContent;
  copyBtn.textContent = "已複製";
  setTimeout(() => { copyBtn.textContent = original; }, 1200);
});
clearBtn.addEventListener("click", () => {
  input.value = "";
  run();
  input.focus();
});

function run() {
  lastResult = clean(input.value);
  render();
}

function render() {
  const { segments, deleted, replaced, flagged } = lastResult;

  if (!input.value.trim()) {
    output.innerHTML = '<p class="muted">結果會在這裡出現。</p>';
    stats.textContent = "";
    return;
  }

  if (view === "plain") {
    output.textContent = lastResult.result;
  } else {
    output.textContent = "";
    for (const seg of segments) {
      if (seg.kind === "plain") { output.append(seg.text); continue; }
      if (seg.kind === "deleted") {
        const el = document.createElement("del");
        el.textContent = seg.text;
        output.append(el);
      } else if (seg.kind === "replaced") {
        const el = document.createElement("ins");
        el.textContent = seg.replacement;
        el.title = `原文字：${seg.text}`;
        output.append(el);
      } else {
        const el = document.createElement("mark");
        el.textContent = seg.text;
        el.title = "樣板詞，請自行判斷要不要改";
        output.append(el);
      }
    }
  }

  const parts = [];
  if (deleted) parts.push(`刪除填充詞 <b>${deleted}</b> 處`);
  if (replaced) parts.push(`替換用詞 <b>${replaced}</b> 處`);
  if (flagged) parts.push(`標記樣板詞 <b>${flagged}</b> 處（未更動）`);
  stats.innerHTML = parts.length ? parts.join("、") : "没有找到可以清理的地方。這文字本来就很乾淨，或規則還没涵蓋到。";
}

function renderRules() {
  const group = (title, items, cls, showArrow) => {
    const h3 = document.createElement("h3");
    h3.textContent = title;
    const ul = document.createElement("ul");
    ul.className = "rule-list";
    for (const item of items) {
      const li = document.createElement("li");
      li.className = cls;
      li.textContent = showArrow ? item.join(" → ") : item;
      ul.append(li);
    }
    rulesList.append(h3, ul);
  };
  group("整段刪除（加了也不影響句意）", DELETE_RULES, "del", false);
  group("替換成更自然的說法", REPLACE_RULES, "rep", true);
  group("只標記、由你判斷", FLAG_RULES, "flag", false);
}

renderRules();
run();
