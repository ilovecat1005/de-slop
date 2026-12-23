import { checkText, applyMarks, loadRules } from "./checker.js";
import { TERMS, CATEGORIES } from "./glossary-terms.js";

const $ = (id) => document.getElementById(id);
const TYPE_LABEL = {
  "cn-term": "中國用語", filler: "AI 套話", simplified: "簡體字", term: "AI 術語",
};

let rules = [];
let marks = [];
let current = -1;
let history = [];
const skipKey = "de-slop-skip";
let skip = new Set(JSON.parse(localStorage.getItem(skipKey) || "[]"));

const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme(dark) {
  document.body.dataset.theme = dark ? "dark" : "light";
  $("theme-toggle").textContent = dark ? "淺色" : "深色";
}
applyTheme(darkQuery.matches);
$("theme-toggle").addEventListener("click", () =>
  applyTheme(document.body.dataset.theme !== "dark"));

function enabledTypes() {
  return [...document.querySelectorAll("[data-type]:checked")].map((el) => el.dataset.type);
}

function runCheck(keepDecisions = false) {
  const text = $("input").value;
  const previous = new Map(marks.map((m) => [`${m.start}-${m.end}-${m.rule.id}`, m.decision]));
  marks = checkText(text, rules, { types: enabledTypes(), skip })
    .map((m) => ({
      ...m,
      decision: keepDecisions ? previous.get(`${m.start}-${m.end}-${m.rule.id}`) : undefined,
    }));
  if (current >= marks.length) current = marks.length - 1;
  renderAnnotated();
  renderDetail();
  const pending = marks.filter((m) => !m.decision).length;
  $("status").textContent = text
    ? `共 ${marks.length} 項標記，待決定 ${pending} 項。`
    : "";
}

function renderAnnotated() {
  const text = $("input").value;
  const box = $("annotated");
  box.textContent = "";
  let last = 0;
  marks.forEach((mark, i) => {
    box.append(document.createTextNode(text.slice(last, mark.start)));
    const el = document.createElement("mark");
    el.className = mark.rule.type +
      (mark.decision === "accepted" ? " accepted" : "") +
      (mark.decision === "skipped" ? " skipped" : "") +
      (i === current ? " current" : "");
    el.textContent = mark.decision === "accepted" && mark.suggest ? mark.suggest : mark.text;
    el.tabIndex = 0;
    el.title = `${TYPE_LABEL[mark.rule.type]}：${mark.rule.reason}`;
    el.addEventListener("click", () => select(i));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(i); }
    });
    box.append(el);
    last = mark.end;
  });
  box.append(document.createTextNode(text.slice(last)));
  if (!text) box.innerHTML = '<span class="muted">標示會出現在這裡。</span>';
}

function select(i) {
  current = i;
  renderAnnotated();
  renderDetail();
}

function renderDetail() {
  const box = $("detail");
  const mark = marks[current];
  if (!mark) {
    box.innerHTML = '<p class="muted">點文章裡的標示，或按 N 跳到下一項，這裡會顯示建議與原因。</p>';
    return;
  }
  box.innerHTML = "";
  const title = document.createElement("div");
  title.innerHTML = `<b>${TYPE_LABEL[mark.rule.type]}</b>「${esc(mark.text)}」` +
    (mark.suggest ? ` → <span class="suggest">${esc(mark.suggest)}</span>` : " → 建議刪除");
  const reason = document.createElement("p");
  reason.textContent = mark.rule.reason + (mark.autofix ? "" : "（多義或需看語境，不自動改）");
  const actions = document.createElement("div");
  actions.className = "actions";
  for (const [label, fn] of [
    ["修改（A）", () => decide("accepted")],
    ["略過（S）", () => decide("skipped")],
    ["這個詞都略過", skipWord],
    ["下一項（N）", next],
  ]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.addEventListener("click", fn);
    actions.append(btn);
  }
  box.append(title, reason, actions);
}

function decide(decision) {
  if (!marks[current]) return;
  history.push(marks.map((m) => m.decision));
  marks[current].decision = decision;
  renderAnnotated();
  renderDetail();
  next();
}

function skipWord() {
  const mark = marks[current];
  if (!mark) return;
  history.push(marks.map((m) => m.decision));
  skip.add(mark.rule.id);
  localStorage.setItem(skipKey, JSON.stringify([...skip]));
  runCheck(true);
}

function next() {
  if (!marks.length) return;
  let i = current;
  for (let step = 0; step < marks.length; step++) {
    i = (i + 1) % marks.length;
    if (!marks[i].decision) break;
  }
  select(i);
}

function undo() {
  const previous = history.pop();
  if (!previous) return;
  marks.forEach((m, i) => { m.decision = previous[i]; });
  renderAnnotated();
  renderDetail();
}

$("input").addEventListener("input", () => { history = []; current = -1; runCheck(); });
document.querySelectorAll("[data-type]").forEach((el) =>
  el.addEventListener("change", () => runCheck(true)));
$("undo").addEventListener("click", undo);
$("clear-skip").addEventListener("click", () => {
  skip = new Set();
  localStorage.removeItem(skipKey);
  runCheck(true);
  $("status").textContent = "略過清單已清除。";
});
$("copy-result").addEventListener("click", async () => {
  const out = applyMarks($("input").value,
    marks.map((m) => ({ ...m, accepted: m.decision === "accepted" })));
  await navigator.clipboard.writeText(out);
  $("status").textContent = "修改後全文已複製。";
});
$("copy-list").addEventListener("click", async () => {
  const lines = marks.map((m) =>
    `${TYPE_LABEL[m.rule.type]}：「${m.text}」→「${m.suggest || "（刪除）"}」` +
    `（${m.decision === "accepted" ? "已修改" : m.decision === "skipped" ? "已略過" : "待決定"}）${m.rule.reason}`);
  await navigator.clipboard.writeText(lines.join("\n"));
  $("status").textContent = "修改清單已複製。";
});
document.addEventListener("keydown", (e) => {
  if (/TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName || "")) return;
  const key = e.key.toLowerCase();
  if (key === "n") next();
  else if (key === "a") decide("accepted");
  else if (key === "s") decide("skipped");
  else if (key === "u") undo();
});

// 詞彙表
let activeCategory = "全部";
function renderChips() {
  const chips = $("category-chips");
  chips.textContent = "";
  for (const cat of ["全部", ...CATEGORIES]) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (cat === activeCategory ? " active" : "");
    btn.textContent = cat;
    btn.setAttribute("aria-pressed", String(cat === activeCategory));
    btn.addEventListener("click", () => { activeCategory = cat; renderGlossary(); });
    chips.append(btn);
  }
}
function termSlug(term) {
  return term.en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function renderGlossary() {
  renderChips();
  const q = $("glossary-query").value.trim().toLowerCase();
  const box = $("glossary-cards");
  box.textContent = "";
  let shown = 0;
  for (const term of TERMS) {
    if (activeCategory !== "全部" && term.category !== activeCategory) continue;
    const haystack = `${term.en} ${term.zh} ${term.body} ${term.note || ""}`.toLowerCase();
    if (q && !haystack.includes(q)) continue;
    shown++;
    const card = document.createElement("article");
    card.className = "term-card";
    card.id = `term-${termSlug(term)}`;
    card.innerHTML =
      `<h3>${esc(term.en)}　<span class="zh">${esc(term.zh)}</span>` +
      `<span class="cat">${esc(term.category)}</span></h3><p>${esc(term.body)}</p>` +
      (term.note ? `<p class="muted"><b>台灣用法：</b>${esc(term.note)}</p>` : "") +
      (term.example ? `<p>例：${esc(term.example)}</p>` : "") +
      `<p><a href="#term-${termSlug(term)}">這個詞的連結</a></p>`;
    box.append(card);
  }
  $("glossary-empty").hidden = shown > 0;
}
$("glossary-query").addEventListener("input", renderGlossary);

function showView(glossary) {
  $("view-check").hidden = glossary;
  $("view-glossary").hidden = !glossary;
  $("tab-check").setAttribute("aria-pressed", String(!glossary));
  $("tab-glossary").setAttribute("aria-pressed", String(glossary));
  if (glossary) renderGlossary();
}
$("tab-check").addEventListener("click", () => showView(false));
$("tab-glossary").addEventListener("click", () => showView(true));

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

loadRules().then((loaded) => {
  rules = loaded;
  $("input").value =
    "總而言之，這個視頻的質量很好，值得注意的是，我們要進行分析。\n" +
    "請輸入有效地址，這款輔助力道很強。\n" +
    "他说没问题，我们用 prompt 來助力團隊。";
  runCheck();
  if (location.hash.startsWith("#term-")) showView(true);
}).catch((err) => {
  $("status").textContent = `規則載入失敗：${err.message}`;
});
