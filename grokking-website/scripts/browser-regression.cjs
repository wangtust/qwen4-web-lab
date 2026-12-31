/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（第 3 轮引入）
   playwright-core + 缓存 chromium headless shell；自启本地 HTTP 服务，用后即停。

   运行（均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # 含 playwright-core
     node scripts/browser-regression.cjs
   可选环境变量：PW_PORT（默认 8103）、PW_CORE（playwright-core 路径）、
   CHROME_PATH（浏览器二进制）。

   覆盖（第 3 轮任务书；第 4 轮更新计数与 Thilak 深读页；第 5 轮更新计数与 Kumar 深读页）：
     · 桌面 1280×900 + 移动 390×844 双视口；
     · 页面：首页 index.html、论文索引 pages/papers.html、
       深读页（Notsawo 2306-13253 / ICLR2026 / Liu 2205-10343 /
       Thilak 2206-04817 第 4 轮升级 / Kumar 2310-06110 第 5 轮升级）+
       GrokFast 2405-20233 补表 +
       徽章三态抽查（targeted 2402-15555、初稿 2302-03025）、
       术语表 glossary.html、图解页 figures.html（图解 1–7）；
     · 重点断言：KaTeX 实际渲染（.katex 出现、.katex-error 为 0、site-math 无
       未渲染 $ 定界符）、搜索下拉（打开/有条目/Esc 关闭）、索引筛选（专题
       chip / 阅读状态 select / 关键词 / 计数联动）、图解 1–7 控件与绘制
       （图解 3 频谱为运行时 svg→canvas 替换，断言 canvas）、徽章三态
       （本站已深读 / 关键主张已定点核对 / 初稿）；
     · 第 3 轮修复的防回归：55 页定位表曾全部渲染成 ACM 综述的 locate_rows
       （build.py q/p 循环变量混淆）；图解 JS innerHTML 字符串曾含字面 **
       （measures.js/modular.js，verify.py 检查 9 扫不到 JS）；移动端横向
       溢出（术语表 .ref nowrap、长 venue 徽章、markdown 表格无滚动容器）；
     · 每页断言控制台/页面错误为 0、失败网络请求（≥400）为 0、无横向溢出
       （scrollWidth − clientWidth ≤ 1px）；
     · 截图按项目惯例存 screenshots/（desktop-*.png / mobile-*.png）。
   硬超时保险：任何异常都确保服务与浏览器退出，无残留进程。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn } = require("child_process");

/* ---------- playwright-core 解析（多路径回退） ---------- */
function loadPlaywright() {
  const candidates = [
    process.env.PW_CORE || null,
    "playwright-core",
    "/tmp/opencode/shot/node_modules/playwright-core",
    "/tmp/opencode/node_modules/playwright-core",
    "/tmp/opencode/lab-optimizer/pwtest/node_modules/playwright-core"
  ].filter(Boolean);
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* 下一个 */ }
  }
  console.error("找不到 playwright-core：请 export NODE_PATH=<含 playwright-core 的 node_modules> 或设 PW_CORE");
  process.exit(2);
}
const { chromium } = loadPlaywright();

const ROOT = path.join(__dirname, "..");
const PORT = process.env.PW_PORT || "8103";
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "screenshots");
const CHROME = process.env.CHROME_PATH ||
  path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}
/* 外部字体/CDN 噪声豁免（本站全本地资源，正常应为空集） */
const isNoise = (t) => /fonts\.googleapis|fonts\.gstatic|google-fonts|favicon\.ico/i.test(t);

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
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const server = spawn("python3", ["-m", "http.server", PORT, "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  /* 硬超时保险：任何异常都确保服务与浏览器退出 */
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { server.kill("SIGKILL"); } catch (e) {}
    process.exit(2);
  }, 420000);

  let browser = null;
  const errors = [];      // 控制台/页面错误
  const badReq = [];      // 失败网络请求（≥400，favicon 除外）
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪（端口 " + PORT + "）");
    browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] }).catch(async (e) => {
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium-1260/chrome-linux/chrome");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport, mobile) {
      const ctx = await browser.newContext({ viewport, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
      const page = await ctx.newPage();
      page.setDefaultNavigationTimeout(30000);
      page.on("console", m => { if (m.type() === "error") errors.push({ url: page.url(), text: m.text(), noise: isNoise(m.text()) }); });
      page.on("pageerror", e => errors.push({ url: page.url(), text: "PAGEERROR " + e.message, noise: false }));
      page.on("response", r => { if (r.status() >= 400 && !/favicon\.ico/.test(r.url())) badReq.push({ url: r.url(), status: r.status() }); });
      return { ctx, page };
    }
    /* 横向溢出：返回最大溢出像素（≤1 视为通过） */
    const overflowPx = (page) => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    const shot = (page, name) => page.screenshot({ path: path.join(SHOT_DIR, name) });
    /* KaTeX 渲染检查：返回 {katex, katexError, leftoverDollar} */
    const katexState = (page) => page.evaluate(() => {
      const sm = Array.from(document.querySelectorAll(".site-math"));
      return {
        blocks: sm.length,
        katex: document.querySelectorAll(".katex").length,
        katexError: document.querySelectorAll(".katex-error").length,
        leftover: sm.filter(el => /\$\$?|\\\(|\\\[/.test(el.textContent)).length
      };
    });
    const visRows = (page, sel) => page.evaluate((s) =>
      Array.from(document.querySelectorAll(s)).filter(el => el.style.display !== "none").length, sel);

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900：");

    /* ---- 首页 ---- */
    console.log("index.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(500);
      ok("首页 h1 非空", (await page.locator("h1").first().textContent()).trim().length > 0);
      ok("主导航 8 项", await page.locator("nav.main a").count() === 8, "got " + await page.locator("nav.main a").count());
      const deepNum = await page.evaluate(() => {
        const tr = Array.from(document.querySelectorAll("tr")).find(r => r.textContent.includes("深读完成"));
        return tr ? tr.querySelector("td.num").textContent.trim() : null;
      });
      ok("首页统计「深读完成」= 9", deepNum === "9", "got " + deepNum);
      /* 搜索下拉 */
      await page.fill("#global-search", "grokfast");
      await page.waitForTimeout(600);
      ok("搜索「grokfast」→ 下拉打开且 ≥1 条", await page.locator("#search-results.open a[role=option]").count() >= 1,
        "got " + await page.locator("#search-results.open a[role=option]").count());
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      ok("Esc 关闭搜索下拉", await page.locator("#search-results.open").count() === 0);
      await page.fill("#global-search", "不存在xyzzy");
      await page.waitForTimeout(400);
      ok("无匹配时显示提示条", (await page.locator("#search-results .sr-none").count()) === 1);
      ok("桌面无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-index.png");
      await ctx.close();
    }

    /* ---- 论文索引：55 行 + 筛选 ---- */
    console.log("pages/papers.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/papers.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("索引行数 = 55", await page.locator("#paper-index tbody tr").count() === 55,
        "got " + await page.locator("#paper-index tbody tr").count());
      const st = await page.evaluate(() => {
        const c = { deep: 0, targeted: 0, draft: 0, pending: 0 };
        document.querySelectorAll("#paper-index tbody tr").forEach(tr => { c[tr.dataset.status] = (c[tr.dataset.status] || 0) + 1; });
        return c;
      });
      ok("状态分布 deep=9 / targeted=3 / draft=43", st.deep === 9 && st.targeted === 3 && st.draft === 43 && !st.pending,
        JSON.stringify(st));
      /* 专题 chip 筛选 */
      const chipV = await page.evaluate(() => {
        const b = document.querySelector('#filter-chips [data-f="topic"][data-v]:not([data-v=""])');
        return b ? b.dataset.v : null;
      });
      ok("专题 chip 存在", !!chipV, "chipV=" + chipV);
      if (chipV) {
        await page.click('#filter-chips [data-f="topic"][data-v="' + chipV + '"]');
        await page.waitForTimeout(200);
        const v = await visRows(page, "#paper-index tbody tr");
        ok("专题筛选「" + chipV + "」→ 0<可见<55", v > 0 && v < 55, "got " + v);
        const cnt = await page.locator("#ix-count").textContent();
        ok("计数联动（" + cnt.trim() + "）", cnt.trim().startsWith(v + " / 55"));
        await page.click('#filter-chips [data-f="topic"][data-v=""]');
        await page.waitForTimeout(200);
        ok("恢复「全部专题」→ 55 行", (await visRows(page, "#paper-index tbody tr")) === 55);
      }
      /* 阅读状态 select 筛选 */
      await page.selectOption("#ix-status", "deep");
      await page.waitForTimeout(200);
      ok("状态筛选「已深读」→ 9 行", (await visRows(page, "#paper-index tbody tr")) === 9);
      await page.selectOption("#ix-status", "targeted");
      await page.waitForTimeout(200);
      ok("状态筛选「定点核对」→ 3 行", (await visRows(page, "#paper-index tbody tr")) === 3);
      await page.selectOption("#ix-status", "");
      await page.waitForTimeout(200);
      /* 关键词筛选 */
      await page.fill("#ix-q", "slingshot");
      await page.waitForTimeout(200);
      const vq = await visRows(page, "#paper-index tbody tr");
      ok("关键词「slingshot」→ ≥1 行且 <55", vq >= 1 && vq < 55, "got " + vq);
      await page.fill("#ix-q", "");
      await page.waitForTimeout(200);
      ok("清空关键词 → 55 行", (await visRows(page, "#paper-index tbody tr")) === 55);
      ok("桌面索引页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-papers.png");
      await ctx.close();
    }

    /* ---- 深读升级页 1：Notsawo 2306-13253（第 2 轮升级） ---- */
    console.log("pages/paper-2306-13253（Notsawo，深读）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/paper-2306-13253-predicting-grokking-loss-landscape.html", { waitUntil: "load" });
      await page.waitForTimeout(700);
      ok("徽章「本站已深读」", (await page.locator(".badges").textContent()).includes("本站已深读"));
      const k = await katexState(page);
      ok("site-math 块 = 2", k.blocks === 2, JSON.stringify(k));
      ok("KaTeX 实际渲染（.katex ≥ 6 且无 .katex-error）", k.katex >= 6 && k.katexError === 0, JSON.stringify(k));
      ok("site-math 无未渲染 $ 定界符", k.leftover === 0, JSON.stringify(k));
      ok("原文定位表 9 行", await page.locator(".locate tbody tr").count() === 9,
        "got " + await page.locator(".locate tbody tr").count());
      /* build.py 曾把末页（ACM 综述）的 locate_rows 渲染到所有论文页（循环变量 q/p 混淆），
         此处断言本页定位表不含综述条目，防该 bug 复发 */
      ok("定位表不含 ACM 综述条目（build.py q/p 混淆防回归）",
        !(await page.locator(".locate").textContent()).includes("ACM Comput. Surv."));
      ok("桌面无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-paper-2306-13253.png");
      await ctx.close();
    }

    /* ---- 深读升级页 2：ICLR2026 预训练（第 2 轮升级） ---- */
    console.log("pages/paper-iclr2026（深读）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/paper-iclr2026-grokking-in-pretraining.html", { waitUntil: "load" });
      await page.waitForTimeout(700);
      ok("徽章「本站已深读」", (await page.locator(".badges").textContent()).includes("本站已深读"));
      const k = await katexState(page);
      ok("site-math 块 = 2", k.blocks === 2, JSON.stringify(k));
      ok("KaTeX 实际渲染（.katex ≥ 2 且无 .katex-error）", k.katex >= 2 && k.katexError === 0, JSON.stringify(k));
      ok("site-math 无未渲染 $ 定界符", k.leftover === 0, JSON.stringify(k));
      ok("原文定位表 ≥ 7 行", (await page.locator(".locate tbody tr").count()) >= 7,
        "got " + await page.locator(".locate tbody tr").count());
      ok("桌面无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-paper-iclr2026.png");
      await ctx.close();
    }

    /* ---- 第 2 轮补表页：GrokFast 2405-20233（仍为初稿徽章） ---- */
    console.log("pages/paper-2405-20233（GrokFast，第 2 轮补速览表）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/paper-2405-20233-grokfast-lee2024.html", { waitUntil: "load" });
      await page.waitForTimeout(700);
      ok("徽章「初稿」（第 2 轮仅补表，未升级深读）", (await page.locator(".badges").textContent()).includes("初稿"));
      ok("实验设置速览表在位", (await page.locator("body").textContent()).includes("实验设置速览"));
      const k = await katexState(page);
      ok("site-math 块 = 1 且 KaTeX 渲染无错", k.blocks === 1 && k.katex >= 1 && k.katexError === 0 && k.leftover === 0, JSON.stringify(k));
      ok("桌面无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-paper-2405-20233.png");
      await ctx.close();
    }

    /* ---- 徽章三态抽查：targeted 与 draft（第 3 轮起 Liu 2205.10343 已升深读、
           第 4 轮起 Thilak 2206-04817 已升深读，第 5 轮起 Kumar 2310-06110 已升深读，
           draft 样例仍为 Chughtai 2302-03025） ---- */
    console.log("徽章三态抽查:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/paper-2402-15555-deep-networks-always-grok-humayun2024.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("Humayun 2402-15555 徽章「关键主张已定点核对」", (await page.locator(".badges").textContent()).includes("关键主张已定点核对"));
      await page.goto(BASE + "/pages/paper-2407-12332-why-do-you-grok-mohamadi2024.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("Mohamadi 2407-12332 徽章「关键主张已定点核对」（第 5 轮定点核对）", (await page.locator(".badges").textContent()).includes("关键主张已定点核对"));
      await page.goto(BASE + "/pages/paper-2302-03025-toy-model-universality-chughtai.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("Chughtai 2302-03025（初稿）徽章「初稿」", (await page.locator(".badges").textContent()).includes("初稿"));
      /* 第 3 轮深读升级页：Liu 2205.10343（含 $$ 展示公式 + site-math 块） */
      await page.goto(BASE + "/pages/paper-2205-10343-effective-theory-repr-liu2022.html", { waitUntil: "load" });
      await page.waitForTimeout(700);
      ok("Liu 2205-10343 徽章「本站已深读」（第 3 轮升级）", (await page.locator(".badges").textContent()).includes("本站已深读"));
      const k = await katexState(page);
      ok("Liu 页 KaTeX 渲染（.katex ≥ 10、无 .katex-error、site-math 无残留定界符）",
        k.katex >= 10 && k.katexError === 0 && k.leftover === 0, JSON.stringify(k));
      ok("Liu 页原文定位表 15 行", (await page.locator(".locate tbody tr").count()) === 15,
        "got " + await page.locator(".locate tbody tr").count());
      await shot(page, "desktop-paper-2205-10343.png");
      await ctx.close();
    }

    /* ---- 第 4 轮深读升级页：Thilak 2206-04817（slingshot，含 site-math 块） ---- */
    console.log("pages/paper-2206-04817（Thilak，深读）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/paper-2206-04817-slingshot-mechanism.html", { waitUntil: "load" });
      await page.waitForTimeout(700);
      ok("Thilak 2206-04817 徽章「本站已深读」（第 4 轮升级）", (await page.locator(".badges").textContent()).includes("本站已深读"));
      const k = await katexState(page);
      ok("Thilak 页 site-math 块 = 1", k.blocks === 1, JSON.stringify(k));
      ok("Thilak 页 KaTeX 实际渲染（.katex ≥ 10 且无 .katex-error）", k.katex >= 10 && k.katexError === 0, JSON.stringify(k));
      ok("Thilak 页 site-math 无未渲染 $ 定界符", k.leftover === 0, JSON.stringify(k));
      ok("Thilak 页原文定位表 19 行", (await page.locator(".locate tbody tr").count()) === 19,
        "got " + await page.locator(".locate tbody tr").count());
      ok("Thilak 页无字面 **", !(await page.locator("body").textContent()).includes("**"));
      ok("桌面无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-paper-2206-04817.png");
      await ctx.close();
    }

    /* ---- 第 5 轮深读升级页：Kumar 2310-06110（lazy→rich，含 site-math 块） ---- */
    console.log("pages/paper-2310-06110（Kumar，深读）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/paper-2310-06110-lazy-to-rich-kumar2023.html", { waitUntil: "load" });
      await page.waitForTimeout(700);
      ok("Kumar 2310-06110 徽章「本站已深读」（第 5 轮升级）", (await page.locator(".badges").textContent()).includes("本站已深读"));
      const k = await katexState(page);
      ok("Kumar 页 site-math 块 = 1", k.blocks === 1, JSON.stringify(k));
      ok("Kumar 页 KaTeX 实际渲染（.katex ≥ 10 且无 .katex-error）", k.katex >= 10 && k.katexError === 0, JSON.stringify(k));
      ok("Kumar 页 site-math 无未渲染 $ 定界符", k.leftover === 0, JSON.stringify(k));
      ok("Kumar 页原文定位表 25 行", (await page.locator(".locate tbody tr").count()) === 25,
        "got " + await page.locator(".locate tbody tr").count());
      ok("Kumar 页无字面 **", !(await page.locator("body").textContent()).includes("**"));
      ok("Kumar 桌面无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-paper-2310-06110.png");
      await ctx.close();
    }

    /* ---- 术语表：41 条 + 过滤 ---- */
    console.log("pages/glossary.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/glossary.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("术语条目 = 41", await page.locator("#glossary dt").count() === 41,
        "got " + await page.locator("#glossary dt").count());
      await page.fill("#gl-q", "GROKFAST");
      await page.waitForTimeout(200);
      const v = await visRows(page, "#glossary dt");
      ok("过滤「GROKFAST」→ 0<可见<41", v > 0 && v < 41, "got " + v);
      await page.fill("#gl-q", "");
      await page.waitForTimeout(200);
      ok("清空过滤 → 41 条", (await visRows(page, "#glossary dt")) === 41);
      ok("桌面术语表无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-glossary.png");
      await ctx.close();
    }

    /* ---- 图解页：图解 1–7 ---- */
    console.log("pages/figures.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/figures.html", { waitUntil: "load" });
      await page.waitForTimeout(800);
      for (let i = 1; i <= 7; i++) {
        ok("图解 " + i + " 面板在位", (await page.locator("body").textContent()).includes("图解 " + i + " ·"));
      }
      /* 图解 1：轨迹 explorer（curves.js 载入复现数据） */
      ok("图解 1 数据源下拉 ≥ 2 项", (await page.locator("#c1-src option").count()) >= 2,
        "got " + await page.locator("#c1-src option").count());
      ok("图解 1 SVG 已绘制（#c1-plot 有 path）", (await page.locator("#c1-plot path").count()) >= 1,
        "got " + await page.locator("#c1-plot path").count());
      await page.click("#c1-table-toggle");
      await page.waitForTimeout(300);
      ok("图解 1 数据表可展开且有行", !(await page.locator("#c1-table-wrap").isHidden()) && (await page.locator("#c1-table tbody tr").count()) > 0);
      await page.click("#c1-table-toggle");
      await page.waitForTimeout(200);
      /* 图解 2：模加法（modular.js 实时计算） */
      ok("图解 2 模数下拉 ≥ 4 项", (await page.locator("#m2-P option").count()) >= 4,
        "got " + await page.locator("#m2-P option").count());
      ok("图解 2 舞台已绘制（#m2-stage 有 SVG）", (await page.locator("#m2-stage svg").count()) >= 1,
        "got " + await page.locator("#m2-stage svg").count());
      /* 步骤 0 即含 drawScores 的「第三步（读出打分）」说明（modular.js 设计如此）；
         该字符串曾含字面 **（第 3 轮修复），此处双断言。须在点「下一步」之前做：
         render() 会按步骤清空舞台 */
      ok("图解 2 读出打分文字在位", (await page.locator("#fig-modular").textContent()).includes("第三步（读出打分）"));
      ok("图解 2 步骤文字无字面 **（modular.js innerHTML 防回归）", !(await page.locator("#fig-modular").textContent()).includes("**"));
      const capBefore = await page.locator("#m2-stepcap").textContent();
      await page.click("#m2-next");
      await page.waitForTimeout(300);
      ok("图解 2 「下一步」改变步骤说明", (await page.locator("#m2-stepcap").textContent()) !== capBefore);
      /* 图解 3：机制与进度指标（measures.js）。注意：runLab() 会把两个 <svg>
         替换为 <canvas> 实时绘制，故断言 canvas 而非 svg 子元素 */
      ok("图解 3 三阶段 SVG 已绘制", (await page.locator("#m3-phases path, #m3-phases polyline, #m3-phases circle").count()) >= 1);
      ok("图解 3 频谱/margin 热图已绘制（svg→canvas 替换后 ≥2 个 canvas）",
        (await page.locator("#fig-measures canvas").count()) >= 2,
        "got " + await page.locator("#fig-measures canvas").count());
      ok("图解 3 消融读数非空", (await page.locator("#m3-out").textContent()).trim().length > 0);
      /* 第 3 轮修复的 JS 字符串字面 ** （innerHTML 注入，verify.py 检查 9 扫不到 JS） */
      ok("图解 3 解读文字无字面 **", !(await page.locator("#fig-measures").textContent()).includes("**"));
      /* 图解 4–6（extras.js 教学模拟） */
      ok("图解 4 舞台已绘制", (await page.locator("#c4-stage svg, #c4-stage *").count()) >= 1);
      ok("图解 5 舞台已绘制", (await page.locator("#c5-stage svg, #c5-stage *").count()) >= 1);
      ok("图解 6 舞台已绘制", (await page.locator("#c6-stage svg, #c6-stage *").count()) >= 1);
      /* 图解 7：跨论文对照表 55 行 */
      ok("图解 7 对照表 = 55 行", (await page.locator("#fig-compare-table tbody tr").count()) === 55,
        "got " + await page.locator("#fig-compare-table tbody tr").count());
      ok("桌面无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-figures.png");
      await ctx.close();
    }

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844:");
    const MOBILE_PAGES = [
      { url: "/index.html", name: "mobile-index.png", label: "首页" },
      { url: "/pages/papers.html", name: "mobile-papers.png", label: "论文索引" },
      { url: "/pages/paper-2306-13253-predicting-grokking-loss-landscape.html", name: "mobile-paper-2306-13253.png", label: "Notsawo 深读页" },
      /* 长 venue 徽章页（ICLR 全称）：第 3 轮 b-venue 换行修复的防回归 */
      { url: "/pages/paper-2310-16441-linear-estimators-levi2023.html", name: "mobile-paper-2310-16441.png", label: "Levi 页（长 venue 徽章）" },
      { url: "/pages/glossary.html", name: "mobile-glossary.png", label: "术语表" },
      { url: "/pages/figures.html", name: "mobile-figures.png", label: "图解页" }
    ];
    for (const mp of MOBILE_PAGES) {
      const { ctx, page } = await newPage({ width: 390, height: 844 }, true);
      await page.goto(BASE + mp.url, { waitUntil: "load" });
      await page.waitForTimeout(600);
      ok("移动·" + mp.label + " 无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      if (mp.url === "/index.html") {
        await page.click(".nav-toggle");
        await page.waitForTimeout(200);
        ok("移动·首页 菜单按钮展开导航", await page.locator("#mainnav.open").count() === 1);
        await page.click(".nav-toggle");
        await page.waitForTimeout(200);
      }
      if (mp.url === "/pages/papers.html") {
        const v = await visRows(page, "#paper-index tbody tr");
        ok("移动·索引 55 行仍可见", v === 55, "got " + v);
        await page.selectOption("#ix-status", "deep");
        await page.waitForTimeout(200);
        ok("移动·索引 状态筛选可用（深读 9）", (await visRows(page, "#paper-index tbody tr")) === 9);
      }
      if (mp.url.includes("2306-13253")) {
        const k = await katexState(page);
        ok("移动·Notsawo KaTeX 渲染无错", k.katex >= 6 && k.katexError === 0, JSON.stringify(k));
      }
      await shot(page, mp.name);
      await ctx.close();
    }

    /* ================= 全局断言 ================= */
    const realErrors = errors.filter(e => !e.noise);
    ok("控制台/页面错误 = 0", realErrors.length === 0,
      realErrors.slice(0, 5).map(e => e.url + " :: " + e.text).join(" | "));
    ok("失败网络请求（≥400）= 0", badReq.length === 0,
      badReq.slice(0, 5).map(b => b.status + " " + b.url).join(" | "));
  } catch (e) {
    fail++;
    console.error("  ✗ 运行异常: " + (e && e.stack || e));
  } finally {
    clearTimeout(guard);
    if (browser) { try { await browser.close(); } catch (e) {} }
    try { server.kill("SIGTERM"); } catch (e) {}
    /* 确认端口释放 */
    await new Promise(r => setTimeout(r, 300));
  }
  console.log("\n" + (fail === 0 ? "BROWSER REGRESSION PASSED" : "BROWSER REGRESSION FAILED") +
    "  pass=" + pass + " fail=" + fail);
  process.exit(fail === 0 ? 0 : 1);
})();
