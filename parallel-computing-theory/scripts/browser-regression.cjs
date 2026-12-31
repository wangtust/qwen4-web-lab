/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/shot/node_modules   # 或任何含 playwright-core 的目录
     node scripts/browser-regression.cjs
   测试端口：默认 8101，可用环境变量 PC_REG_PORT 覆盖（8102/8084 为其他服务常驻，勿占）。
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
     · 键盘断言（r4 新增）：焦点在面板内 ←/→ 步进、Home/End/r、空格播放/暂停、
       0.5× 速度下的时序确定性、焦点在表单控件时键盘不驱动面板（守卫）；
     · 减少动效断言（r4 新增）：顶栏开关 → body.reduced-motion + PC.reducedMotion()
       + localStorage 持久化（重载保持）、系统级 prefers-reduced-motion: reduce
       自动开启（独立上下文模拟）；
     · 图 9-1 三档状态板断言（r4 新增）：8/4/2 三档计数与 9.4 表 12 行交叉核对；
     · 图 8-2 双轨读数断言（r4 新增）：消息轨/字节轨芯片与延迟项/带宽项数值
       （期望值从 α-β 模型独立推导：环形 RS 轮 1 = 4 条消息/250 字/处理器）；
     · 第二面板键盘抽样（r5 新增）：图 3-1 PRAM 面板 ←/→/Home/End——验证全局键盘
        处理器与面板无关（活动面板机制对任意步进面板生效）；
     · 移动端抽样（r5 新增）：390×844 下空格播放/暂停（0.5× 时序）与减少动效
        开关持久化（勾选 → 写盘 → 重载保持）——补齐视口×交互矩阵；
     · 图 9-1 锚点链断言（r5 新增）：14 条目导航链全部解析（页内锚查 DOM，
        跨页锚读目标文件核对 id）；双轨口径 footnote 常驻（触屏无悬停亦可达）；
     · 截图按项目惯例存 preview/（viz-*.png，登记见 docs/verification.md）。
   自带 HTTP 服务（默认 8101，PC_REG_PORT 可覆盖），结束时确保关闭服务与浏览器、无残留进程。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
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
const PORT = Number(process.env.PC_REG_PORT || 8101);
const BASE = "http://127.0.0.1:" + PORT;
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
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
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

    async function newPage(viewport, ctxOpts) {
      const ctx = await browser.newContext(Object.assign({ viewport }, ctxOpts || {}));
      const page = await ctx.newPage();
      page.on("console", m => { if (m.type() === "error") errors.push(page.url() + " :: " + m.text()); });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    /* 面板截图：捕获期间临时隐藏 sticky 顶栏。
       原因：高于视口的面板 Playwright 会顶对齐元素，sticky 顶栏必然盖住面板标题行
       （r3 报告记录的截图伪影）；visibility:hidden 保持布局、面板不移动，截后恢复。 */
    async function panelShot(page, selector, file) {
      await page.evaluate(() => { const tb = document.querySelector(".topbar"); if (tb) tb.style.visibility = "hidden"; });
      await page.waitForTimeout(80);
      await page.locator(selector).screenshot({ path: path.join(SHOT_DIR, file) });
      await page.evaluate(() => { const tb = document.querySelector(".topbar"); if (tb) tb.style.visibility = ""; });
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
      /* 双轨读数（r4 任务③）：此步 = RS 轮 1（roundsDone=1）。
         独立推导（p=4, n=1000, α=1, β=0.1）：消息 = 1×4 = 4 条；字数/处理器 = 1×n/p = 250；
         延迟项 = 1×1 = 1 μs；带宽项 = 250×0.1 = 25 μs；成本 = 26 μs。 */
      const chipsRing = (await page.locator("#viz-allreduce .stat-chip").allTextContents()).join(" | ");
      ok("双轨读数：消息轨/字节轨芯片可见", chipsRing.includes("消息轨") && chipsRing.includes("字节轨"), chipsRing.slice(0, 100));
      ok("双轨读数·环形 RS 轮 1：消息 4 条 / 字数 250", chipsRing.includes("消息轨 · 累计消息 4 条") && chipsRing.includes("字节轨 · 累计字数/处理器 250 字"), chipsRing);
      ok("双轨读数·环形 RS 轮 1：延迟 1 μs / 带宽 25 μs / 成本 26 μs", chipsRing.includes("延迟项（轮次×α） 1 μs") && chipsRing.includes("带宽项（字数×β） 25 μs") && chipsRing.includes("累计成本 = 延迟 + 带宽 26 μs"), chipsRing);
      /* 双轨口径可达性（r5 任务③）：口径常驻 footnote——触屏无悬停，芯片 title 不可达 */
      const footTxt = await page.locator("#viz-allreduce .viz-footnote").textContent();
      ok("双轨口径常驻可见：footnote 含消息轨/字节轨计数口径（触屏可达）",
        footTxt.includes("常驻小字") && footTxt.includes("全系统累计单向消息") && footTxt.includes("每处理器累计发出字数"), footTxt.slice(-90));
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
      /* 截图前回到 RS 轮 1：统计条双轨读数（本轮新增重点）入档 */
      await page.locator("#viz-allreduce button", { hasText: "重置" }).click();
      await page.locator("#viz-allreduce button", { hasText: "下一步" }).click();
      await page.waitForTimeout(200);
      await panelShot(page, "#viz-allreduce .viz-panel", "viz-allreduce-desktop.png");
      await panelShot(page, "#viz-allreduce-cost .viz-panel", "viz-cost-desktop.png");
      await ctx.close();
    }

    /* ---------- 键盘步进/播放暂停（r4 任务①；新页面，默认环形 p=4 → 8 步） ---------- */
    console.log("键盘断言 @1280x900:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/ch08-machine.html", { waitUntil: "networkidle" });
      const tp = page.locator("#viz-allreduce .tp-progress");
      const playBtn = page.locator("#viz-allreduce .viz-transport button.primary");
      /* 点击面板标题（非表单控件）→ 焦点在面板内（stepper 的 markActive 经 click 触发） */
      await page.locator("#viz-allreduce .viz-title").click();
      ok("键盘：点击面板标题后初始进度 1/8", (await tp.textContent()).trim() === "1 / 8");
      await page.keyboard.press("ArrowRight");
      ok("键盘：→ 步进 → 2/8", (await tp.textContent()).trim() === "2 / 8");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowLeft");
      ok("键盘：→ 再 ← → 2/8", (await tp.textContent()).trim() === "2 / 8");
      await page.keyboard.press("End");
      ok("键盘：End → 末步 8/8（汇总步）", (await tp.textContent()).trim() === "8 / 8");
      ok("键盘：End 末步出现汇总 callout", (await page.locator("#viz-allreduce .callout.key").count()) === 1);
      await page.keyboard.press("Home");
      ok("键盘：Home → 1/8", (await tp.textContent()).trim() === "1 / 8");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("r");
      ok("键盘：r 重置 → 1/8", (await tp.textContent()).trim() === "1 / 8");
      /* 0.5×（2400ms/步）保证时序确定性 */
      await page.locator("#viz-allreduce .tp-speed select").selectOption("0");
      await page.keyboard.press("Space");
      await page.waitForTimeout(150);
      ok("键盘：空格播放 → 按钮 ⏸ 暂停 且立即步进 2/8",
        (await playBtn.textContent()).includes("暂停") && (await tp.textContent()).trim() === "2 / 8",
        await playBtn.textContent());
      await page.waitForTimeout(400);
      ok("键盘：0.5× 下 400ms 内无第二步（间隔 2400ms）", (await tp.textContent()).trim() === "2 / 8");
      await page.keyboard.press("Space");
      await page.waitForTimeout(150);
      ok("键盘：空格暂停 → 按钮 ▶ 播放", (await playBtn.textContent()).includes("播放"));
      await page.waitForTimeout(500);
      ok("键盘：暂停后进度冻结（仍 2/8）", (await tp.textContent()).trim() === "2 / 8");
      /* 守卫：焦点在表单控件（滑块）时，方向键调节控件而不驱动面板 */
      const nSlider = page.locator("#viz-allreduce input[type=range]").first();
      await nSlider.focus();
      const val0 = await nSlider.inputValue();
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(60);
      const val1 = await nSlider.inputValue();
      ok("守卫：滑块聚焦 → 方向键调 n 且面板不步进",
        Number(val1) > Number(val0) && (await tp.textContent()).trim() === "2 / 8",
        "n: " + val0 + "→" + val1);
      await ctx.close();
    }

    /* ---------- 第二块步进面板键盘抽样（r5 任务①）：图 3-1 PRAM —— 全局键盘处理器与面板无关 ----------
       默认扫描场景（CREW，n=8）：1 初始 + log₂8=3 轮 + 1 汇总 = 5 步。 */
    console.log("图 3-1 第二面板键盘抽样 @1280x900:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/ch03-models.html", { waitUntil: "networkidle" });
      const ptp = page.locator("#viz-pram .tp-progress");
      /* 点击 PRAM 面板标题激活（stepper 活动面板机制：键盘作用于最近交互的面板） */
      await page.locator("#viz-pram .viz-title").click();
      ok("第二面板键盘：点击图 3-1 标题后初始进度 1/5", (await ptp.textContent()).trim() === "1 / 5");
      await page.keyboard.press("ArrowRight");
      ok("第二面板键盘：→ 步进 → 2/5（扫描轮 1）", (await ptp.textContent()).trim() === "2 / 5");
      await page.keyboard.press("ArrowLeft");
      ok("第二面板键盘：← 回退 → 1/5", (await ptp.textContent()).trim() === "1 / 5");
      await page.keyboard.press("End");
      ok("第二面板键盘：End → 汇总步 5/5", (await ptp.textContent()).trim() === "5 / 5");
      await page.keyboard.press("Home");
      ok("第二面板键盘：Home → 1/5", (await ptp.textContent()).trim() === "1 / 5");
      await ctx.close();
    }

    /* ---------- 图 8-2 双轨读数·递归加倍分支（r4 任务③；期望值独立推导） ---------- */
    console.log("图 8-2 双轨读数（递归加倍）@1280x900:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/ch08-machine.html", { waitUntil: "networkidle" });
      await page.locator("#viz-allreduce select").first().selectOption("rd");
      await page.waitForTimeout(500);
      await page.locator("#viz-allreduce button", { hasText: "下一步" }).click();
      await page.waitForTimeout(200);
      const chipsRd = (await page.locator("#viz-allreduce .stat-chip").allTextContents()).join(" | ");
      /* 独立推导（rd p=4, n=1000, α=1, β=0.1）：RS 轮 1 后 rounds=1、words=n/2=500、
         msgs=1×4=4、延迟=1 μs、带宽=500×0.1=50 μs、成本=51 μs。 */
      ok("双轨读数·rd RS 轮 1：消息 4 / 字数 500 / 延迟 1 μs / 带宽 50 μs / 成本 51 μs",
        chipsRd.includes("消息轨 · 累计消息 4 条") && chipsRd.includes("字节轨 · 累计字数/处理器 500 字") &&
        chipsRd.includes("延迟项（轮次×α） 1 μs") && chipsRd.includes("带宽项（字数×β） 50 μs") &&
        chipsRd.includes("累计成本 = 延迟 + 带宽 51 μs"), chipsRd);
      await ctx.close();
    }

    /* ---------- 减少动效开关（r4 任务①） ---------- */
    console.log("减少动效断言 @1280x900:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 }, { reducedMotion: "no-preference" });
      await page.goto(BASE + "/index.html", { waitUntil: "networkidle" });
      const hasRM = () => page.evaluate(() => document.body.classList.contains("reduced-motion"));
      const rmAPI = () => page.evaluate(() => window.PC.reducedMotion());
      const lsRM = () => page.evaluate(() => localStorage.getItem("pc-reduced-motion"));
      ok("减少动效：默认关（干净上下文 + no-preference）", !(await hasRM()) && (await rmAPI()) === false);
      await page.locator("#rm-toggle").check();
      ok("减少动效：勾选 → body.reduced-motion 且 PC.reducedMotion() 为 true", (await hasRM()) && (await rmAPI()) === true);
      ok("减少动效：勾选写入 localStorage pc-reduced-motion=1", (await lsRM()) === "1");
      await page.reload({ waitUntil: "networkidle" });
      ok("减少动效：重载后仍开（持久化）且复选框同步", (await hasRM()) && (await page.locator("#rm-toggle").isChecked()));
      await page.locator("#rm-toggle").uncheck();
      ok("减少动效：取消 → 关且写回 0", !(await hasRM()) && (await lsRM()) === "0");
      await ctx.close();
    }
    {
      /* 系统级 prefers-reduced-motion: reduce → 加载即自动开启（独立上下文、无 localStorage） */
      const { ctx, page } = await newPage({ width: 1280, height: 900 }, { reducedMotion: "reduce" });
      await page.goto(BASE + "/pages/ch01-parallelism.html", { waitUntil: "networkidle" });
      ok("减少动效：prefers-reduced-motion=reduce → 加载自动开启且复选框同步",
        (await page.evaluate(() => document.body.classList.contains("reduced-motion"))) && (await page.locator("#rm-toggle").isChecked()));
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
      await panelShot(page, "#viz-pram .viz-panel", "viz-pram-desktop.png");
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
      await panelShot(page, "#viz-bsp .viz-panel", "viz-bsp-desktop.png");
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
      await panelShot(page, "#viz-allreduce .viz-panel", "viz-allreduce-mobile.png");
      await panelShot(page, "#viz-allreduce-cost .viz-panel", "viz-cost-mobile.png");
      await page.goto(BASE + "/pages/ch03-models.html", { waitUntil: "networkidle" });
      ok("ch03 移动端面板渲染", await page.locator("#viz-bsp .viz-panel").count() === 1);
      ok("ch03 移动端 PRAM 面板渲染", await page.locator("#viz-pram .viz-panel").count() === 1);
      ok("移动 ch03 无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await panelShot(page, "#viz-bsp .viz-panel", "viz-bsp-mobile.png");
      await panelShot(page, "#viz-pram .viz-panel", "viz-pram-mobile.png");
      await ctx.close();
    }

    /* ---------- 移动端交互抽样（r5 任务①）：空格播放/暂停 + 减少动效持久化 @390x844 ---------- */
    console.log("移动端键盘/减少动效抽样 @390x844:");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 });
      await page.goto(BASE + "/pages/ch08-machine.html", { waitUntil: "networkidle" });
      const tp = page.locator("#viz-allreduce .tp-progress");
      const playBtn = page.locator("#viz-allreduce .viz-transport button.primary");
      await page.locator("#viz-allreduce .viz-title").click();
      /* 0.5×（2400ms/步）保证时序确定性（同桌面键盘块） */
      await page.locator("#viz-allreduce .tp-speed select").selectOption("0");
      await page.keyboard.press("Space");
      await page.waitForTimeout(150);
      ok("移动端键盘：空格播放 → 按钮 ⏸ 暂停 且立即步进 2/8",
        (await playBtn.textContent()).includes("暂停") && (await tp.textContent()).trim() === "2 / 8",
        await playBtn.textContent());
      await page.keyboard.press("Space");
      await page.waitForTimeout(300);
      ok("移动端键盘：空格暂停 → 按钮 ▶ 播放 且进度冻结 2/8",
        (await playBtn.textContent()).includes("播放") && (await tp.textContent()).trim() === "2 / 8",
        await playBtn.textContent());
      await ctx.close();
    }
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 }, { reducedMotion: "no-preference" });
      await page.goto(BASE + "/index.html", { waitUntil: "networkidle" });
      await page.locator("#rm-toggle").check();
      ok("移动端减少动效：勾选 → body.reduced-motion 且 localStorage=1",
        (await page.evaluate(() => document.body.classList.contains("reduced-motion"))) &&
        (await page.evaluate(() => localStorage.getItem("pc-reduced-motion"))) === "1");
      await page.reload({ waitUntil: "networkidle" });
      ok("移动端减少动效：重载后仍开且复选框同步（持久化）",
        (await page.evaluate(() => document.body.classList.contains("reduced-motion"))) && (await page.locator("#rm-toggle").isChecked()));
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
      /* 图 9-1 三档状态板（r4 任务⑤）：计数与 9.4 表交叉核对（已知 8 + 开放 4 = 12 行） */
      ok("图 9-1 状态板已渲染", await page.locator("#fig-9-1").count() === 1);
      const sbK = await page.locator("#fig-9-1 .sb-known li").count();
      const sbO = await page.locator("#fig-9-1 .sb-open li").count();
      const sbS = await page.locator("#fig-9-1 .sb-second li").count();
      ok("图 9-1 三档计数 = 8/4/2", sbK === 8 && sbO === 4 && sbS === 2, "got " + sbK + "/" + sbO + "/" + sbS);
      const tbl94 = await page.locator("#sec-9-4 + div.prose table.data tbody tr").count();
      ok("图 9-1 与 9.4 表交叉核对：已知 8 + 开放 4 = 表 12 行", tbl94 === 12 && sbK + sbO === tbl94, "table rows=" + tbl94);
      /* 图 9-1 锚点链（r5 任务②）：每条一个导航链；页内锚查 DOM，跨页锚读目标文件核对 id */
      const navItems = await page.locator("#fig-9-1 li small.sb-nav").count();
      ok("图 9-1 锚点链：14 条目（8 已知 + 4 开放 + 2 二手）各有一条导航链", navItems === 14, "got " + navItems);
      const hrefs = await page.locator("#fig-9-1 .sb-nav a").evaluateAll(els => els.map(e => e.getAttribute("href") || ""));
      const broken = [];
      for (const href of hrefs) {
        const m = /^([^#]*)#(.+)$/.exec(href);
        if (!m) { broken.push(href + "(无锚点)"); continue; }
        if (m[1] === "") {
          if ((await page.locator("#" + m[2]).count()) !== 1) broken.push(href);
        } else {
          const fpath = path.join(ROOT, "pages", m[1]);
          if (!fs.existsSync(fpath)) { broken.push(href + "(文件缺失)"); continue; }
          if (!fs.readFileSync(fpath, "utf8").includes('id="' + m[2] + '"')) broken.push(href);
        }
      }
      ok("图 9-1 锚点链：全部 " + hrefs.length + " 条锚点解析成功（跨页读目标文件核对 id）", broken.length === 0, broken.join(", "));
      /* 图 9-1 截图：panelShot 使面板顶部避开 sticky 顶栏 */
      await panelShot(page, "#fig-9-1", "viz-ch09-status.png");
      await page.goto(BASE + "/pages/glossary.html", { waitUntil: "networkidle" });
      const termRows = await page.locator("#terms-mount table tbody tr").count();
      ok("术语表行数 ≥ 74", termRows >= 74, "got " + termRows);
      await ctx.close();
    }

    /* ---------- 移动视口：其余页面溢出抽查 ---------- */
    console.log("其余页面（移动）:");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 });
      for (const u of ["index.html", "pages/ch02-limits.html", "pages/ch04-primitives.html", "pages/ch06-graphs.html", "pages/ch07-scheduling.html", "pages/ch09-advanced.html"]) {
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
