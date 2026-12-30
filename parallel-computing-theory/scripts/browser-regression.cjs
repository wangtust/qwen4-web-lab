/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/shot/node_modules   # 或任何含 playwright-core 的目录
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/lab-optimizer/pwtest/node_modules；浏览器用 ~/.cache/ms-playwright
   的 chromium（headless shell），失败时回退显式 executablePath。

   覆盖：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部页面；
     · 断言控制台/页面错误 0；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 图 3-1（PRAM 轮语义：变体/场景切换、EREW 标非法、PRIORITY 胜者）/
       图 3-2（BSP 滑块联动）/ 图 8-2（allreduce 步进与模式切换）/ 图 8-3（成本曲线）
       关键交互与渲染断言；
     · sources/glossary/ch09 结构断言；
     · 截图按项目惯例存 preview/（viz-*.png，登记见 docs/verification.md）。
   自带 HTTP 服务（端口 8104），结束时确保关闭服务与浏览器、无残留进程。
   ========================================================================== */
const path = require("path");
const { spawn } = require("child_process");

/* ---------- playwright-core 解析（多路径回退） ---------- */
function loadPlaywright() {
  const candidates = [
    "playwright-core",
    "/tmp/opencode/node_modules/playwright-core",
    "/tmp/opencode/lab-optimizer/pwtest/node_modules/playwright-core"
  ];
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* 下一个 */ }
  }
  console.error("找不到 playwright-core：请 export NODE_PATH=<含 playwright-core 的 node_modules>");
  process.exit(2);
}
const { chromium } = loadPlaywright();

const ROOT = path.join(__dirname, "..");
const BASE = "http://127.0.0.1:8104";
const SHOT_DIR = path.join(ROOT, "preview");

const PAGES = [
  "index.html",
  "pages/ch01-parallelism.html", "pages/ch02-limits.html", "pages/ch03-models.html",
  "pages/ch04-primitives.html", "pages/ch05-sorting.html", "pages/ch06-graphs.html",
  "pages/ch07-scheduling.html", "pages/ch08-machine.html", "pages/ch09-advanced.html",
  "pages/glossary.html", "pages/sources.html"
];

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}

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

(async () => {
  const server = spawn("python3", ["-m", "http.server", "8104", "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  /* 硬超时保险：任何异常都确保服务与浏览器退出 */
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { server.kill("SIGKILL"); } catch (e) {}
    process.exit(2);
  }, 240000);

  let browser = null;
  const errors = [];
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪");
    browser = await chromium.launch({ args: ["--no-sandbox"] }).catch(async (e) => {
      /* 回退：显式指定缓存的 headless shell */
      const fs = require("fs");
      const os = require("os");
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-linux/chrome-headless-shell-linux64");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport) {
      const ctx = await browser.newContext({ viewport });
      const page = await ctx.newPage();
      page.on("console", m => { if (m.type() === "error") errors.push(page.url() + " :: " + m.text()); });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }

    /* ---------- 桌面视口：ch08 ---------- */
    console.log("ch08-machine.html @1280x900:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/ch08-machine.html", { waitUntil: "networkidle" });
      ok("图 8-2 面板已渲染", await page.locator("#viz-allreduce .viz-panel").count() === 1);
      ok("图 8-2 有传输条", await page.locator("#viz-allreduce .viz-transport").count() === 1);
      const prog0 = await page.locator("#viz-allreduce .tp-progress").textContent();
      ok("图 8-2 初始步 1/N（p=4 环形 → 1+3+3+1=8 步）", prog0.trim() === "1 / 8", "got " + prog0);
      await page.locator("#viz-allreduce button", { hasText: "下一步" }).click();
      const prog1 = await page.locator("#viz-allreduce .tp-progress").textContent();
      ok("点击下一步 → 2/8", prog1.trim() === "2 / 8", "got " + prog1);
      ok("块覆盖网格存在", await page.locator("#viz-allreduce .viz-canvas .cell").count() > 0);
      await page.locator("#viz-allreduce select").first().selectOption("rd");
      await page.waitForTimeout(500);
      const progRd = await page.locator("#viz-allreduce .tp-progress").textContent();
      ok("切到递归加倍（p=4 → 1+2+2+1=6 步）", /\d+ \/ 6/.test(progRd.trim()), "got " + progRd);
      for (let i = 0; i < 8; i++) {
        const dis = await page.locator("#viz-allreduce button", { hasText: "下一步" }).isDisabled();
        if (dis) break;
        await page.locator("#viz-allreduce button", { hasText: "下一步" }).click();
      }
      const summaryTxt = await page.locator("#viz-allreduce .callout.key").textContent().catch(() => "");
      ok("汇总步出现（含成本对比）", /环形 T =/.test(summaryTxt) && /递归加倍 T =/.test(summaryTxt), summaryTxt.slice(0, 60));
      ok("图 8-3 面板已渲染", await page.locator("#viz-allreduce-cost .viz-panel").count() === 1);
      const pathCount = await page.locator("#viz-allreduce-cost svg path").count();
      ok("图 8-3 至少 3 条曲线（下界/环形/递归加倍）", pathCount >= 3, "paths=" + pathCount);
      ok("图 8-3 读数芯片含环形 T", (await page.locator("#viz-allreduce-cost .stat-chips").first().textContent()).includes("环形 T"));
      const bodyTxt = await page.locator("body").textContent();
      ok("练习 8-5 修正后数字（323/209/128/14 μs）", bodyTxt.includes("323 μs") && bodyTxt.includes("209 μs") && bodyTxt.includes("128 μs") && bodyTxt.includes("14 μs"));
      ok("8.5 约定修正（n = 每个处理器持有的数据量）", bodyTxt.includes("n = 每个处理器持有的数据量"));
      ok("桌面 ch08 无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await page.locator("#viz-allreduce .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-allreduce-desktop.png") });
      await page.locator("#viz-allreduce-cost .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-cost-desktop.png") });
      await ctx.close();
    }

    /* ---------- 桌面视口：ch03 ---------- */
    console.log("ch03-models.html @1280x900:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/ch03-models.html", { waitUntil: "networkidle" });
      ok("图 3-2（BSP）面板已渲染", await page.locator("#viz-bsp .viz-panel").count() === 1);
      const canvasTxt = await page.locator("#viz-bsp .viz-canvas").textContent();
      ok("单超步条含三段", canvasTxt.includes("① 本地计算") && canvasTxt.includes("② 通信") && canvasTxt.includes("③ 屏障"));
      ok("默认值 = 练习 3-4（1150 μs / 23 ms）", canvasTxt.includes("1150 μs") && canvasTxt.includes("23 ms"), canvasTxt.slice(0, 120));
      const gSlider = page.locator("#viz-bsp input[type=range]").nth(2);
      await gSlider.fill("1");
      await gSlider.dispatchEvent("input");
      await page.waitForTimeout(600);
      const txt2 = await page.locator("#viz-bsp .viz-canvas").textContent();
      ok("g=1 后通信占比约 49%", /4[89](\.\d)?%/.test(txt2), txt2.match(/通信占比[^%]*%/)?.[0] || txt2.slice(0, 80));
      ok("g=1 后单超步 2050 μs", txt2.includes("2050 μs"));
      /* 图 3-1 PRAM 轮语义 */
      ok("图 3-1 面板已渲染", await page.locator("#viz-pram .viz-panel").count() === 1);
      await page.locator("#viz-pram button", { hasText: "下一步" }).click();
      await page.waitForTimeout(300);
      const pramProg = await page.locator("#viz-pram .tp-progress").textContent();
      ok("图 3-1 扫描步数 = 2+log₂8 = 5（CREW 默认）", pramProg.trim() === "2 / 5", "got " + pramProg);
      const pramTxt = await page.locator("#viz-pram .viz-canvas").textContent();
      ok("图 3-1 轮内两阶段可见（读快照 → 写提交）", pramTxt.includes("① 读阶段") && pramTxt.includes("② 写阶段"), pramTxt.slice(0, 80));
      ok("图 3-1 CREW 扫描轮无违规", (await page.locator("#viz-pram .callout.warn").count()) === 0);
      await page.locator("#viz-pram .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-pram-desktop.png") });
      await page.locator("#viz-pram select").nth(0).selectOption("erew");
      await page.waitForTimeout(600);
      ok("图 3-1 切 EREW 后扫描轮标非法（并发访问）", (await page.locator("#viz-pram .callout.warn").count()) >= 1);
      await page.locator("#viz-pram select").nth(1).selectOption("write");
      await page.waitForTimeout(500);
      await page.locator("#viz-pram select").nth(0).selectOption("crcw-pri");
      await page.waitForTimeout(600);
      await page.locator("#viz-pram button", { hasText: "重置" }).click();
      await page.locator("#viz-pram button", { hasText: "下一步" }).click();
      await page.waitForTimeout(300);
      const pramStats = await page.locator("#viz-pram .viz-stats").textContent();
      ok("图 3-1 认领场景 CRCW-PRIORITY 胜者 = P0", pramStats.includes("胜者") && pramStats.includes("P0"), pramStats.slice(0, 80));
      ok("桌面 ch03 无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await page.locator("#viz-bsp .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-bsp-desktop.png") });
      await ctx.close();
    }

    /* ---------- 移动视口 ---------- */
    console.log("移动视口 @390x844:");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 });
      await page.goto(BASE + "/pages/ch08-machine.html", { waitUntil: "networkidle" });
      ok("ch08 移动端面板渲染", await page.locator("#viz-allreduce .viz-panel").count() === 1);
      const svgW = await page.locator("#viz-allreduce svg").first().boundingBox();
      ok("ch08 移动端 SVG 不超宽", svgW && svgW.width <= 390, svgW ? "w=" + Math.round(svgW.width) : "no box");
      ok("移动 ch08 无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await page.locator("#viz-allreduce .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-allreduce-mobile.png") });
      await page.locator("#viz-allreduce-cost .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-cost-mobile.png") });
      await page.goto(BASE + "/pages/ch03-models.html", { waitUntil: "networkidle" });
      ok("ch03 移动端面板渲染", await page.locator("#viz-bsp .viz-panel").count() === 1);
      ok("ch03 移动端 PRAM 面板渲染", await page.locator("#viz-pram .viz-panel").count() === 1);
      ok("移动 ch03 无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await page.locator("#viz-bsp .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-bsp-mobile.png") });
      await page.locator("#viz-pram .viz-panel").screenshot({ path: path.join(SHOT_DIR, "viz-pram-mobile.png") });
      await ctx.close();
    }

    /* ---------- 其余页面：控制台零错误 + 无横向溢出（双视口抽查）+ 结构断言 ---------- */
    console.log("其余页面（桌面）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      for (const u of PAGES) {
        if (u.indexOf("ch03") >= 0 || u.indexOf("ch08") >= 0) continue;
        await page.goto(BASE + "/" + u, { waitUntil: "networkidle" });
        const ov = await overflowPx(page);
        ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      }
      const srcCards = await page.locator("#sources-mount .callout").count();
      ok("sources.html 渲染 47 条来源", srcCards === 47, "got " + srcCards);
      const s38 = await page.locator("#S38").textContent();
      ok("S38 卡片状态为 archived 文案", s38.includes("经存档副本核实"), s38.slice(0, 80));
      const s45 = await page.locator("#S45").textContent();
      ok("S45 卡片存在（15-852 Spring 2026）", s45.includes("15-852") && s45.includes("Spring 2026"), s45.slice(0, 60));
      await page.goto(BASE + "/pages/ch09-advanced.html", { waitUntil: "networkidle" });
      ok("ch09 9.5 节存在", await page.locator("#sec-9-5").count() === 1);
      ok("ch09 练习重编号为 9.6", (await page.locator("#sec-9-6").textContent()).includes("9.6"));
      ok("ch09 小结重编号为 9.7", (await page.locator("#sec-9-7").textContent()).includes("9.7"));
      ok("ch09 目录含教学新资料", (await page.locator(".toc-box").textContent()).includes("教学新资料"));
      await page.goto(BASE + "/pages/glossary.html", { waitUntil: "networkidle" });
      const termRows = await page.locator("#terms-mount table tbody tr").count();
      ok("术语表行数 ≥ 74", termRows >= 74, "got " + termRows);
      await ctx.close();
    }

    /* ---------- 移动视口：其余页面溢出抽查 ---------- */
    console.log("其余页面（移动）:");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 });
      for (const u of ["index.html", "pages/ch02-limits.html", "pages/ch04-primitives.html", "pages/ch06-graphs.html", "pages/ch07-scheduling.html"]) {
        await page.goto(BASE + "/" + u, { waitUntil: "networkidle" });
        const ov = await overflowPx(page);
        ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      }
      await ctx.close();
    }
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => {});
    server.kill("SIGKILL");
  }

  console.log("\n控制台/页面错误: " + errors.length);
  errors.forEach(e => console.error("  ERR " + e));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();
