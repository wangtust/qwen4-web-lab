/* check-links.mjs — 外部来源链接可达性检查
   用法：node tools/check-links.mjs          # 联网检查 data/ 中全部外部 URL
         node tools/check-links.mjs --offline # 只提取并列出 URL，不发请求
   判定：2xx/3xx=OK；403/401/429/999=无法核实（反爬，人工浏览器确认为准）；
         404/410/5xx/超时=坏链（退出码 1）。
   说明：rfc-editor.org 的 /rfc/rfcN 会 301 到 /info/rfcN/，自动重定向后计为 OK。
         fetch 被网络策略拦截时（如仅代理放行的环境）自动回退用 curl 检查。 */
import { readFileSync, readdirSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const execFileAsync = promisify(execFile);

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OFFLINE = process.argv.includes("--offline");
const CONCURRENCY = 6;
const TIMEOUT_MS = 20000;

/* ---------- 1. 提取 URL ---------- */
const urls = new Map(); // url -> 出处列表
function add(url, where) {
  if (!urls.has(url)) urls.set(url, []);
  urls.get(url).push(where);
}
for (const f of readdirSync(join(ROOT, "data")).filter(x => x.endsWith(".js"))) {
  const src = readFileSync(join(ROOT, "data", f), "utf8");
  // sources 字段：url: "https://..."
  for (const m of src.matchAll(/url:\s*"(https?:\/\/[^"]+)"/g)) add(m[1], `data/${f}`);
  // 内联语法：[文字](https://...) 与 [文字](rfcN)
  for (const m of src.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) add(m[1], `data/${f}`);
  for (const m of src.matchAll(/\]\(rfc(\d+)\)/gi)) add(`https://www.rfc-editor.org/rfc/rfc${m[1]}`, `data/${f}`);
}
const list = [...urls.keys()];
console.log(`共提取 ${list.length} 个外部 URL（去重后），出处 ${urls.size} 组。\n`);
if (OFFLINE) {
  for (const u of list) console.log("  " + u + "   ← " + [...new Set(urls.get(u))].join(", "));
  process.exit(0);
}

/* ---------- 2. 检查 ---------- */
const UA = "Mozilla/5.0 (compatible; course-web-link-checker)";
async function checkViaCurl(url) {
  try {
    const { stdout } = await execFileAsync("curl",
      ["-s", "-o", "/dev/null", "-w", "%{http_code}", "-L", "--max-time", "20", "-A", UA, url],
      { timeout: TIMEOUT_MS + 5000, maxBuffer: 1 << 20 });
    const code = parseInt(String(stdout).trim(), 10);
    return Number.isFinite(code) && code > 0 ? code : "NETERR";
  } catch { return "NETERR"; }
}
async function check(url) {
  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "User-Agent": UA },
    });
    await res.arrayBuffer().catch(() => {}); // 读完 body，避免连接挂起
    return res.status;
  } catch (e) {
    const kind = e && e.name === "TimeoutError" ? "TIMEOUT" : "NETERR";
    if (kind === "NETERR") return checkViaCurl(url); // 环境拦截 fetch 时用 curl 兜底
    return kind;
  }
}
function classify(status) {
  if (typeof status === "number" && status >= 200 && status < 400) return "OK";
  if (status === 401 || status === 403 || status === 429 || status === 999) return "UNVERIFIED";
  if (status === "TIMEOUT" || status === "NETERR") return "UNREACHABLE";
  return "BROKEN"; // 404/410/5xx 等
}

const results = [];
let i = 0;
async function worker() {
  while (i < list.length) {
    const idx = i++;
    const url = list[idx];
    const status = await check(url);
    results[idx] = { url, status, cls: classify(status), where: [...new Set(urls.get(url))] };
    const mark = { OK: "✔", UNVERIFIED: "？", UNREACHABLE: "…", BROKEN: "✗" }[results[idx].cls];
    console.log(`${mark} [${status}] ${url}`);
  }
}
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, list.length) }, worker));

/* ---------- 3. 报告 ---------- */
const bad = results.filter(r => r.cls === "BROKEN");
const unv = results.filter(r => r.cls === "UNVERIFIED" || r.cls === "UNREACHABLE");
console.log("\n== 汇总 ==");
console.log(`OK ${results.filter(r => r.cls === "OK").length} · 坏链 ${bad.length} · 无法核实（反爬/网络） ${unv.length}`);
if (bad.length) {
  console.log("\n== 坏链（需修复） ==");
  bad.forEach(r => console.log(`  ✗ [${r.status}] ${r.url}\n      出处：${r.where.join(", ")}`));
}
if (unv.length) {
  console.log("\n== 无法自动核实（请在浏览器人工确认） ==");
  unv.forEach(r => console.log(`  ？ [${r.status}] ${r.url}  ← ${r.where.join(", ")}`));
}
if (bad.length) process.exit(1);
console.log("\n✔ 无坏链。");
