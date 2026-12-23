// 瀏覽器測試：確認四種類型標示在瀏覽器裡真的看得到（計算後樣式）。
// 需要 playwright；沒安裝時跳過（本機用 NODE_PATH 指向已安裝處執行）。
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

let chromium;
try {
  if (process.env.PLAYWRIGHT_PATH) {
    const { createRequire } = await import("node:module");
    ({ chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH));
  } else {
    ({ chromium } = await import("playwright"));
  }
} catch {
  console.log("skip: playwright not installed");
  process.exit(0);
}
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
const server = http.createServer(async (req, res) => {
  try {
    const file = path.join(root, req.url === "/" ? "index.html" : req.url.split("?")[0]);
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const executablePath = process.env.CHROME_PATH || undefined;
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
await page.goto(`http://127.0.0.1:${port}/`);
await page.waitForSelector("mark");
await page.fill("#input", "總而言之，這個視頻他说没问题，prompt 寫得不好。");
await page.waitForTimeout(500);
const styles = await page.evaluate(() => {
  const out = {};
  for (const mark of document.querySelectorAll("mark")) {
    const cs = getComputedStyle(mark);
    out[mark.className] = {
      text: mark.textContent,
      borderBottom: `${cs.borderBottomWidth} ${cs.borderBottomStyle}`,
      textDecoration: `${cs.textDecorationLine} ${cs.textDecorationStyle}`,
    };
  }
  return out;
});
console.log(JSON.stringify(styles, null, 1));
let failures = 0;
const check = (name, cond) => { console.log(cond ? `✓ ${name}` : `✗ ${name}`); if (!cond) failures++; };
check("cn-term solid border", styles["cn-term"]?.borderBottom.includes("solid"));
check("filler wavy underline", styles["filler"]?.textDecoration.includes("wavy") &&
      styles["filler"]?.textDecoration.includes("underline"));
check("simplified double border", styles["simplified"]?.borderBottom.includes("double"));
check("term dotted border", styles["term"]?.borderBottom.includes("dotted"));
// accepted / skipped 不互相蓋掉
await page.locator("mark.filler").first().click();
await page.getByRole("button", { name: "修改（A）" }).click();
await page.waitForTimeout(300);
const accepted = await page.evaluate(() => {
  const mark = document.querySelector("mark.filler.accepted");
  if (!mark) return null;
  const cs = getComputedStyle(mark);
  return `${cs.textDecorationLine} ${cs.textDecorationStyle}`;
});
console.log("accepted filler:", accepted);
check("accepted keeps wavy + line-through",
      accepted?.includes("wavy") && accepted?.includes("line-through"));
await browser.close();
server.close();
if (failures) process.exit(1);
console.log("All browser tests passed");
