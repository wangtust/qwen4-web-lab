#!/usr/bin/env node
/* ==========================================================================
   scripts/shot-baseline.cjs —— 截图像素基线（第 6 轮新增，可选项）
   方法依 ming r6 结论：fullPage + prefers-reduced-motion 方为可比基准，
   视口截图存动画噪声（reveal 入场动画等）。本页群 CSS 含 reveal 动画与
   scroll-behavior:smooth，故：
     · 上下文一律 reducedMotion: "reduce"；
     · 截图前等待 document.fonts.ready 与图像 complete（r6 实测：本页 Google
       Fonts 可连通、字体面多达 588 个，字体异步到达时机是跨运行噪声主源）；
     · 截图前分步滚动触发 lazy 图像（临时置 scrollBehavior auto）；
     · 全页 fullPage 截图，存 research/shots/baseline/<名>-desktop-full.png；
     · 每张截图 sha256 写入 manifest-sha256.txt（图像哈希初筛基线）。
   用法：
     node scripts/shot-baseline.cjs          # 重建基线并写清单
     node scripts/shot-baseline.cjs --check  # 重拍并与清单比对，报告变化（不覆盖）
   环境（与 browser-regression.cjs 同）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules
   端口 8105（专用，避开 8102/8084 他人与 8103 回归；如冲突改 PORT 常量）。
   注：哈希不同仅示「有变化」，程度用 PIL（本机 12.3.0 在位）逐像素复核。
   缺 pixelmatch/pngjs 等包，故以图像哈希初筛替代（r6 任务书既定方案）。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");
const { spawn } = require("child_process");

function loadPlaywright() {
  const candidates = [
    "playwright-core",
    "/tmp/opencode/node_modules/playwright-core",
    "/tmp/opencode/shot/node_modules/playwright-core"
  ];
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* 下一个 */ }
  }
  console.error("找不到 playwright-core：请 export NODE_PATH=<含 playwright-core 的 node_modules>");
  process.exit(2);
}
const { chromium } = loadPlaywright();

const ROOT = path.join(__dirname, "..");
const PORT = 8105;
const BASE = "http://127.0.0.1:" + PORT;
const OUT_DIR = path.join(ROOT, "research", "shots", "baseline");
const MANIFEST = path.join(OUT_DIR, "manifest-sha256.txt");

const PAGES = [
  "index.html",
  "pages/history.html", "pages/emperors.html", "pages/timeline.html",
  "pages/politics.html", "pages/economy.html", "pages/society.html",
  "pages/culture.html", "pages/arts.html", "pages/military.html",
  "pages/science.html", "pages/figures.html", "pages/sources.html"
];
const CHECK = process.argv.includes("--check");

async function waitForServer(timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const res = await fetch(BASE + "/index.html", { method: "HEAD" });
      if (res.ok) return true;
    } catch (e) { /* 重试 */ }
    await new Promise(r => setTimeout(r, 200));
  }
  return false;
}

function sha256(buf) { return crypto.createHash("sha256").update(buf).digest("hex"); }

(async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { server.kill("SIGKILL"); } catch (e) { /* ignore */ }
    process.exit(2);
  }, 300000);
  let browser = null;
  const results = {}; /* name -> sha256 */
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪");
    browser = await chromium.launch({ args: ["--no-sandbox"] }).catch(async (e) => {
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });
    /* reducedMotion 上下文：消除入场动画噪声（fullPage 可比基准的关键之一） */
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    for (const u of PAGES) {
      const resp = await page.goto(BASE + "/" + u, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => null);
      if (!resp || !resp.ok()) { console.error("  !! goto 非 200：" + u); process.exitCode = 1; continue; }
      await page.waitForTimeout(300);
      /* 分步滚动触发 lazy 图像（smooth 滚动临时置 auto，同回归脚本处理） */
      await page.evaluate(async () => {
        document.documentElement.style.scrollBehavior = "auto";
        const h = document.documentElement.scrollHeight;
        for (let y = 0; y <= h; y += Math.round(window.innerHeight * 0.8)) {
          window.scrollTo(0, y);
          await new Promise(r => setTimeout(r, 100));
        }
        window.scrollTo(0, 0);
      });
      /* 噪声源治理（r6 实测）：本页引 Google Fonts（实测环境可连通，588 个字体面），
         字体异步到达时机不定——不等 fonts.ready 则文字渲染随网络抖动而变。
         故截图前等待 fonts.ready 与全部图像 complete，方得可比基准。 */
      await page.evaluate(async () => {
        try { await document.fonts.ready; } catch (e) { /* ignore */ }
        const t0 = Date.now();
        while (Date.now() - t0 < 3000) {
          if (Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)) break;
          await new Promise(r => setTimeout(r, 100));
        }
      });
      await page.waitForTimeout(200);
      const name = u.split("/").pop().replace(/\.html$/, "") + "-desktop-full.png";
      const buf = await page.screenshot({ path: CHECK ? undefined : path.join(OUT_DIR, name), fullPage: true });
      results[name] = sha256(buf);
      console.log("  ✓ " + name + " " + results[name].slice(0, 12));
    }
    await ctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => { /* ignore */ });
    server.kill("SIGKILL");
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  if (CHECK) {
    /* 比对模式：读旧清单，逐张报告 变化/新增/缺失 */
    if (!fs.existsSync(MANIFEST)) { console.error("无基线清单：" + MANIFEST); process.exit(1); }
    const old = {};
    fs.readFileSync(MANIFEST, "utf8").trim().split("\n").forEach(l => {
      const [h, n] = l.split(/\s+/);
      if (h && n) old[n] = h;
    });
    let changed = 0, added = 0, missing = 0;
    for (const [n, h] of Object.entries(results)) {
      if (!(n in old)) { console.log("  + 新增 " + n); added++; }
      else if (old[n] !== h) { console.log("  ~ 变化 " + n + "（" + old[n].slice(0, 8) + " → " + h.slice(0, 8) + "）"); changed++; }
    }
    for (const n of Object.keys(old)) if (!(n in results)) { console.log("  - 缺失 " + n); missing++; }
    console.log(`\n比对结果：变化 ${changed} / 新增 ${added} / 缺失 ${missing}（基线共 ${Object.keys(old).length} 张）`);
    process.exit(changed || added || missing ? 1 : 0);
  } else {
    const lines = Object.entries(results).map(([n, h]) => h + "  " + n).sort();
    fs.writeFileSync(MANIFEST, lines.join("\n") + "\n");
    console.log(`\n基线已重建：${Object.keys(results).length} 张 → ${path.relative(ROOT, OUT_DIR)}/（清单 manifest-sha256.txt）`);
  }
})();
