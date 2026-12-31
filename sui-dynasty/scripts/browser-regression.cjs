/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（第 3 轮引入）
   playwright-core + 缓存 chromium headless shell；自启本地 HTTP 服务，用后即停。

   运行（均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     node scripts/browser-regression.cjs
   可选环境变量：PW_PORT（默认 8791，本项目 TESTING.md 历史用端口）、
   PW_CORE（playwright-core 路径）、CHROME_PATH（浏览器二进制）。
   playwright-core 解析顺序：PW_CORE → NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/lab-optimizer/pwtest/node_modules；浏览器失败时回退显式 executablePath。

   覆盖：
     · 桌面 1280×900 + 移动 390×844 双视口遍历全部 11 页（index + 10 pages）；
     · 断言控制台/页面错误 0（外部字体网络噪声除外，与 us-history 同口径）；
     · 断言无横向溢出（scrollWidth − clientWidth ≤ 1px）；
     · 关键交互实测：运河地图渠段点击/键盘/后世线叠加、户口图滚动动画、
       两帝八维对比切换、年表六类筛选、三省六部流程节点、移动抽屉导航；
     · 第 3 轮新增：politics 唐承隋制 SVG 传承图、fall 称谓流变 SVG、
       economy 户口估数口径注记；
     · 第 4 轮新增：两幅图版行/芯片 hover+focus 高亮断言（.tj-row/.cw-chip，
       tabindex 键盘可达）、figures 图签体例说明（#dateLegend）与陆法言传
       纠错在位断言、culture《切韵》条「魏著作」互校注断言；
     · 第 5 轮新增（引文抽查径正守卫）：index 皮日休《汴河怀古》其一「绿丝间」径正
       （旧误「绿丛间」）、economy 户口两数并存按语（维基「各郡分计数之和」9,073,926
       与《隋书·地理志》直载 8,907,546）、military《隋书·倭国传》点校本读法「多利思比孤」
       （旧刻作「北」，据《北史》《通典》《通鉴》乙正）；
      · 第 6 轮新增（引文抽查径正守卫）：military/timeline 征辽馈运从《隋书》「其馈运者倍之」口径
        （旧「民夫二百万」沿维基「隋炀帝」条）、canal 梁思成赵州桥评语署《赵县大石桥即安济桥》
        1934年（旧署「1933年调查语」）、fall《贞观政要》两引语误署径正（「偏信虞世基」
        「隋氏以富强而丧败」皆魏徵语，非太宗语）、sources 五书合称「五代史」＋四书名重复错文径正；
     · 截图按项目惯例存 docs/screenshots/（sui-d-*.png / sui-m-*.png），
       登记见 docs/TESTING.md「截图位置」节。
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
const PORT = process.env.PW_PORT || "8791";
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");
const CHROME = process.env.CHROME_PATH ||
  path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");

/* 全部页面（与导航一致） */
const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/unification.html", "pages/politics.html",
  "pages/economy.html", "pages/canal.html", "pages/military.html",
  "pages/culture.html", "pages/figures.html", "pages/fall.html", "pages/sources.html"
];

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}
const isFontNoise = (t) => /fonts\.googleapis|fonts\.gstatic|google-fonts/i.test(t);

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
  }, 300000);

  let browser = null;
  const errors = [];
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪（端口 " + PORT + "）");
    browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] }).catch(async (e) => {
      /* 回退：playwright 自带 chromium 缓存 */
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium-1260/chrome-linux/chrome");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport, mobile) {
      const ctx = await browser.newContext({ viewport, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
      const page = await ctx.newPage();
      page.setDefaultNavigationTimeout(30000);
      page.on("console", m => { if (m.type() === "error") errors.push({ url: page.url(), text: m.text(), font: isFontNoise(m.text()) }); });
      page.on("pageerror", e => errors.push({ url: page.url(), text: "PAGEERROR " + e.message, font: false }));
      return { ctx, page };
    }
    /* 横向溢出：返回最大溢出像素（≤1 视为通过） */
    const overflowPx = (page) => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    const shot = (page, name, full) => page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: !!full });
    /* 在 SVG 路径中点发起真实鼠标点击（先滚入视口，getScreenCTM 处理 viewBox 缩放） */
    async function clickSvgPath(page, selector) {
      await page.locator(selector).scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      const pt = await page.evaluate((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const p = el.matches("path") ? el : el.querySelector("path.hit") || el.querySelector("path");
        const m = p.getPointAtLength(p.getTotalLength() / 2);
        const ctm = p.getScreenCTM();
        return { x: ctm.a * m.x + ctm.c * m.y + ctm.e, y: ctm.b * m.x + ctm.d * m.y + ctm.f };
      }, selector);
      if (!pt) throw new Error("SVG 目标不存在: " + selector);
      await page.mouse.click(pt.x, pt.y);
    }

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900：");

    /* ---- 首页 ---- */
    console.log("index.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("首页 h1 含「隋史」", (await page.locator("h1").first().textContent()).includes("隋史"));
      const heroTxt = await page.locator(".hero-stats").textContent();
      ok("首页统计牌：38年 / 4602万口极盛", heroTxt.includes("38") && heroTxt.includes("4602"));
      ok("导航 11 项（总览+十干）", await page.locator(".nav-list li").count() === 11);
      /* 第 5 轮新增：皮日休《汴河怀古二首》其一「绿丝间」径正守卫（旧误「绿丛间」） */
      ok("皮日休《汴河怀古》其一「万艘龙舸绿丝间」径正在位（第 5 轮）", (await page.locator("body").textContent()).includes("万艘龙舸绿丝间"));
      ok("index 已无「万艘龙舸绿丛间」误读（第 5 轮径正）", !(await page.locator("body").textContent()).includes("万艘龙舸绿丛间"));
      ok("桌面首页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-home.png");
      await ctx.close();
    }

    /* ---- 编年页：六类筛选交互 ---- */
    console.log("pages/timeline.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      const total = await page.locator(".tl-item").count();
      ok("年表条目总数 37", total === 37, "got " + total);
      const visCount = () => page.evaluate(() =>
        Array.from(document.querySelectorAll(".tl-item")).filter(el => el.style.display !== "none").length);
      for (const [f, n, label] of [["build", 6, "工程营建"], ["reb", 3, "民变"], ["pol", 16, "政治"], ["mil", 9, "武功"], ["cult", 3, "文教"]]) {
        await page.click('.filter-bar button[data-f="' + f + '"]');
        await page.waitForTimeout(120);
        const v = await visCount();
        ok("筛选「" + label + "」→ " + n + " 条", v === n, "got " + v);
      }
      await page.click('.filter-bar button[data-f="all"]');
      await page.waitForTimeout(120);
      ok("恢复「全部」→ 37 条", (await visCount()) === 37);
      ok("585 年条为「长孙平」（第 2 轮纠错在位）", (await page.locator("body").textContent()).includes("长孙平"));
      /* 第 6 轮新增：年表 612 条征辽馈运口径与 military 页同步径正（跨页一致） */
      const tlTxt = await page.locator("body").textContent();
      ok("timeline 612 条征辽馈运「二百二十六万余」与 military 一致（第 6 轮）", tlTxt.includes("二百二十六万余") && !tlTxt.includes("民夫二百万"));
      ok("桌面年表页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-timeline.png");
      await ctx.close();
    }

    /* ---- 肇基页 ---- */
    console.log("pages/unification.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/unification.html", { waitUntil: "load" });
      ok("肇基页 h1 渲染", (await page.locator("h1").first().textContent()).length > 2);
      ok("桌面肇基页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-unification.png");
      await ctx.close();
    }

    /* ---- 制度页：三省六部流程 + 唐承隋制表 + 新增传承图 ---- */
    console.log("pages/politics.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/politics.html", { waitUntil: "load" });
      await page.click('.flow-node[data-k="menxia"]');
      await page.waitForTimeout(150);
      const fd1 = await page.locator("#flowDetail").textContent();
      ok("点击门下省 → 详情含「封驳」", fd1.includes("封驳"), fd1.slice(0, 40));
      await page.click('.ministry[data-k="liu"]');
      await page.waitForTimeout(150);
      const fd2 = await page.locator("#flowDetail").textContent();
      ok("点击六部 → 详情含「吏部」", fd2.includes("吏部"), fd2.slice(0, 40));
      ok("唐承隋制表 9 行", await page.locator("#tangji .tbl tbody tr").count() === 9);
      /* 第 3 轮新增：SVG 传承图 */
      ok("唐承隋制 SVG 传承图存在（#tangjiSvg）", await page.locator("#tangjiSvg").count() === 1);
      if (await page.locator("#tangjiSvg").count() === 1) {
        const svgTxt = await page.locator("#tangjiSvg").textContent();
        ok("传承图含九项制度（三省六部/开皇律/科举…）",
          ["三省六部", "开皇律", "科举", "均田", "府兵", "大兴城", "漕运", "史馆", "切韵"].every(k => svgTxt.includes(k)));
        ok("传承图 SVG 不超宽", await page.locator("#tangjiSvg").evaluate(el => el.getBoundingClientRect().width) <= 1280);
        await page.locator("#tangjiSvg").scrollIntoViewIfNeeded();
        /* 第 4 轮新增：传承图 hover/focus 高亮交互（r3 建议 1） */
        ok("传承图九行均可聚焦（.tj-row[tabindex=0] ×9）",
          await page.locator("#tangjiSvg .tj-row[tabindex='0']").count() === 9);
        const tjRow2 = page.locator("#tangjiSvg .tj-row").nth(1);
        await tjRow2.locator("rect").hover({ force: true });
        await page.waitForTimeout(300);
        const tjHi = () => tjRow2.locator("rect").evaluate(el => {
          const s = getComputedStyle(el);
          return s.stroke === "rgb(168, 58, 42)" && parseFloat(s.strokeWidth) > 2;
        });
        ok("悬停传承图第 2 行 → 制度框描边转朱砂加粗", await tjHi());
        await tjRow2.evaluate(el => el.focus());
        ok("聚焦传承图第 2 行 → 同样高亮（键盘可达）", await tjHi());
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await page.mouse.move(5, 5);
        await page.locator("#tangjiSvg").screenshot({ path: path.join(SHOT_DIR, "sui-d-tangji-lineage.png") });
      }
      ok("桌面制度页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-politics.png");
      await ctx.close();
    }

    /* ---- 仓廪页：户口图动画 + 估数口径注记 ---- */
    console.log("pages/economy.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/economy.html", { waitUntil: "load" });
      ok("户口图 7 根柱", await page.locator("#popChart .bar-pop").count() === 7);
      await page.locator("#popChart").scrollIntoViewIfNeeded();
      await page.waitForTimeout(1600);
      const animOk = await page.evaluate(() =>
        Array.from(document.querySelectorAll("#popChart .bar-pop"))
          .every(b => b.getAttribute("height") === b.getAttribute("data-h")));
      ok("滚动触发动画后 7 柱高度就位（164/226/251/260/251/52/63）", animOk);
      const popTxt = await page.locator("#pop").textContent();
      ok("图中含 613「户861万(估)」与 618「926万口(估)」", popTxt.includes("861万(估)") && popTxt.includes("926万口(估)"));
      /* 第 3 轮新增：估数口径注记 */
      ok("户口图口径注记存在（#popnote）", await page.locator("#popnote").count() === 1);
      if (await page.locator("#popnote").count() === 1) {
        const note = await page.locator("#popnote").textContent();
        ok("口径注记说明「估」为今人推算、非史籍直载", note.includes("推算") && note.includes("文献通考"));
      }
      /* 第 5 轮新增：户口两数（维基「各郡分计数之和」9,073,926 与《地理志》直载 8,907,546）并存按语守卫 */
      const ecoTxt = await page.locator("body").textContent();
      ok("户口两数并存按语在位（9,073,926/8,907,546·第 5 轮）", ecoTxt.includes("9,073,926") && ecoTxt.includes("8,907,546") && ecoTxt.includes("并存以志疑"));
      ok("含嘉仓卡片「钻探探明仓窖287座」（第 2 轮纠错在位）", (await page.locator("#granary").textContent()).includes("287"));
      ok("桌面仓廪页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-economy.png");
      await ctx.close();
    }

    /* ---- 运河页：渠段点击 / 键盘 / 后世线叠加 ---- */
    console.log("pages/canal.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/canal.html", { waitUntil: "load" });
      ok("运河地图 SVG 存在", await page.locator("#canalMap").count() === 1);
      ok("初始面板为通济渠（main.js 默认）", (await page.locator("#segPanel h3").textContent()).includes("通济渠"));
      await clickSvgPath(page, '#canalMap [data-seg="yongji"]');
      await page.waitForTimeout(200);
      ok("点击永济渠 → 面板标题更新", (await page.locator("#segPanel h3").textContent()).includes("永济渠"));
      ok("点击永济渠 → 渠段高亮 .on", await page.locator('#canalMap [data-seg="yongji"].on').count() === 1);
      const yjTxt = await page.locator("#segPanel").textContent();
      ok("永济渠面板含「发河北诸郡男女百余万」", yjTxt.includes("百余万"));
      /* 键盘可访问：聚焦广通渠段，Enter 触发 */
      await page.locator('#canalMap [data-seg="guangtong"]').focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(200);
      ok("键盘 Enter 聚焦广通渠 → 面板更新", (await page.locator("#segPanel h3").textContent()).includes("广通渠"));
      /* 后世线叠加开关 */
      const laterHidden0 = await page.locator('#canalMap [data-layer="later"]').evaluate(el => getComputedStyle(el).display === "none");
      ok("京杭直线层初始隐藏", laterHidden0);
      await page.click('button[data-overlay="later"]');
      await page.waitForTimeout(150);
      ok("点击叠加 → 京杭直线层显示", await page.locator('#canalMap [data-layer="later"]').evaluate(el => getComputedStyle(el).display !== "none"));
      await page.click('button[data-overlay="later"]');
      await page.waitForTimeout(150);
      ok("再点 → 恢复隐藏", await page.locator('#canalMap [data-layer="later"]').evaluate(el => getComputedStyle(el).display === "none"));
      /* 第 6 轮新增：梁思成赵州桥评语署注径正守卫（原「1933年调查语」混调查年与刊布年，今从《赵县大石桥即安济桥》1934年） */
      const canalTxt = await page.locator("body").textContent();
      ok("canal 梁思成评语署《赵县大石桥即安济桥》1934年（第 6 轮）", canalTxt.includes("《赵县大石桥即安济桥》1934年语"));
      ok("canal 已无「梁思成1933年调查语」旧署（第 6 轮径正）", !canalTxt.includes("梁思成1933年调查语"));
      ok("桌面运河页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-canal.png");
      await ctx.close();
    }

    /* ---- 四征 / 文教 / 典籍页 ---- */
    console.log("pages/military.html & culture.html & sources.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/military.html", { waitUntil: "load" });
      ok("四征页含多口径评价锚点 #pingjia（第 2 轮交叉引用在位）", await page.locator("#pingjia").count() === 1);
      /* 第 5 轮新增：《隋书·倭国传》点校本读法「多利思比孤」径正守卫（旧刻作「北」，据《北史》《通典》《通鉴》乙正） */
      const milTxt = await page.locator("body").textContent();
      ok("《隋书·倭国传》「多利思比孤」点校本读法在位（第 5 轮）", milTxt.includes("多利思比孤"));
      ok("military 页已无「多利思北孤」旧刻误读（第 5 轮径正）", !milTxt.includes("多利思北孤"));
      /* 第 6 轮新增：征辽馈运口径径正守卫（原「民夫二百万」沿维基「隋炀帝」条口径，今从《隋书》卷四「其馈运者倍之」） */
      ok("military 征辽馈运「二百二十六万余」从《隋书》原书口径（第 6 轮）", milTxt.includes("二百二十六万余"));
      ok("military 已无「另发民夫二百万运粮」旧口径（第 6 轮径正）", !milTxt.includes("另发民夫二百万运粮"));
      ok("桌面四征页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-military.png");
      await page.goto(BASE + "/pages/culture.html", { waitUntil: "load" });
      ok("《切韵》条含「魏著作」互校注（第 4 轮）", (await page.locator("body").textContent()).includes("魏彦渊（序中称「魏著作」）"));
      ok("桌面文教页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-culture.png");
      await page.goto(BASE + "/pages/sources.html", { waitUntil: "load" });
      ok("典籍页含考古发现锚点 #archaeology", await page.locator("#archaeology").count() === 1);
      ok("含嘉仓卡片「粮窑即仓窖」核校按语在位（第 2 轮）", (await page.locator("body").textContent()).includes("粮窑"));
      /* 第 6 轮新增：sources 史籍节重复错文径正守卫（四书名重复已删）＋五书合称「五代史」（非「八书」） */
      const srcTxt = await page.locator("body").textContent();
      ok("sources 五书合称「五代史」在位（第 6 轮）", srcTxt.includes("世称「五代史」"));
      ok("sources 已无四书名重复错文（第 6 轮径正）", !srcTxt.includes("《周书》与《梁书》"));
      ok("桌面典籍页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-sources.png");
      await ctx.close();
    }

    /* ---- 人物页：两帝八维对比 + 十九人小传 ---- */
    console.log("pages/figures.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/figures.html", { waitUntil: "load" });
      ok("十九人小传卡 19 张", await page.locator(".person").count() === 19, "got " + await page.locator(".person").count());
      const visDim = () => page.evaluate(() =>
        Array.from(document.querySelectorAll(".cmp-body [data-dim]")).filter(el => getComputedStyle(el).display !== "none").length);
      ok("默认全维度可见块 = 16（8 维 × 文帝/炀帝）", (await visDim()) === 16, "got " + (await visDim()));
      await page.click('.cmp-dims button[data-d="d4"]');
      await page.waitForTimeout(150);
      ok("切「待民之力」→ 16 块收敛为 2（文帝/炀帝各一）", (await visDim()) === 2, "got " + (await visDim()));
      const d4Txt = await page.locator(".cmp-body [data-dim='d4']:visible").allTextContents();
      ok("d4 内容含「减省赋役」（文帝）与「一千万人次」（炀帝）",
        d4Txt.some(t => t.includes("减省赋役")) && d4Txt.some(t => t.includes("一千万人次")), d4Txt.join("|").slice(0, 60));
      ok("宇文化及小传在位（第 2 轮新增）", (await page.locator("body").textContent()).includes("宇文化及"));
      /* 第 4 轮新增：图签体例 + 陆法言传纠错在位 */
      ok("图签体例说明 #dateLegend 在位且含「?—605」例（第 4 轮）",
        (await page.locator("#dateLegend").count()) === 1 &&
        (await page.locator("#dateLegend").textContent()).includes("?—605"));
      ok("陆法言传第 4 轮纠错在位（开皇初论韵 · 仁寿元年撰成）",
        (await page.locator("body").textContent()).includes("开皇初与刘臻、颜之推等八人论韵"));
      ok("figures 页已无「中国最早的韵书」误称（第 4 轮径正）",
        !(await page.locator("body").textContent()).includes("中国最早的韵书"));
      ok("桌面人物页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-figures.png");
      await ctx.close();
    }

    /* ---- 季世页：多口径节 + 新增称谓流变图 ---- */
    console.log("pages/fall.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/fall.html", { waitUntil: "load" });
      ok("多口径评价节 #minbian 存在", await page.locator("#minbian").count() === 1);
      ok("四口径卡片 4 张", await page.locator("#minbian .grid.c2 .card").count() === 4);
      /* 第 3 轮新增：称谓流变 SVG */
      ok("称谓流变 SVG 存在（#chengweiSvg）", await page.locator("#chengweiSvg").count() === 1);
      if (await page.locator("#chengweiSvg").count() === 1) {
        const cwTxt = await page.locator("#chengweiSvg").textContent();
        ok("称谓图含「贼/群盗/义兵/民变」四称谓", ["贼", "群盗", "义兵", "民变"].every(k => cwTxt.includes(k)));
        await page.locator("#chengweiSvg").scrollIntoViewIfNeeded();
        /* 第 4 轮新增：称谓图 hover/focus 高亮交互（r3 建议 1） */
        ok("称谓图四芯片均可聚焦（.cw-chip[tabindex=0] ×4）",
          await page.locator("#chengweiSvg .cw-chip[tabindex='0']").count() === 4);
        const cwChip2 = page.locator("#chengweiSvg .cw-chip").nth(1);
        await cwChip2.locator("rect").hover({ force: true });
        await page.waitForTimeout(300);
        const cwHi = () => cwChip2.locator("rect").evaluate(el => parseFloat(getComputedStyle(el).strokeWidth) > 2);
        ok("悬停称谓图芯片 2 → 芯片描边加粗（1.5→3）", await cwHi());
        await cwChip2.evaluate(el => el.focus());
        ok("聚焦称谓图芯片 2 → 同样加粗（键盘可达）", await cwHi());
        await page.evaluate(() => document.activeElement && document.activeElement.blur());
        await page.mouse.move(5, 5);
        await page.locator("#chengweiSvg").screenshot({ path: path.join(SHOT_DIR, "sui-d-chengwei-flow.png") });
      }
      ok("苏威「皆化为盗」引文在位（第 2 轮）", (await page.locator("body").textContent()).includes("岂非其人皆化为盗乎"));
      /* 第 6 轮新增：《贞观政要》两引语误署径正守卫（「偏信虞世基」「隋氏以富强而丧败」皆魏徵语，非太宗语） */
      const fallTxt = await page.locator("body").textContent();
      ok("fall「偏信虞世基」归魏徵答问（第 6 轮径正）", fallTxt.includes("魏徵亦论炀帝之蔽"));
      ok("fall 已无「又论炀帝之蔽，在」旧误署（第 6 轮径正）", !fallTxt.includes("又论炀帝之蔽，在"));
      ok("fall「隋氏以富强而丧败」归魏徵上疏（第 6 轮径正）", fallTxt.includes("魏徵上疏亦总结道"));
      ok("fall 已无「唐太宗亦总结道」旧误署（第 6 轮径正）", !fallTxt.includes("唐太宗亦总结道"));
      ok("桌面季世页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-d-fall.png");
      await ctx.close();
    }

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844：");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 }, true);

      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("移动端首页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await page.click(".nav-toggle");
      await page.waitForTimeout(300);
      ok("移动抽屉可打开（.nav-scroll.open + 按钮变「关闭」）",
        (await page.locator(".nav-scroll.open").count()) === 1 && (await page.locator(".nav-toggle").textContent()) === "关闭");
      await shot(page, "sui-m-home.png");
      await page.click(".nav-toggle");

      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      await page.click('.filter-bar button[data-f="reb"]');
      await page.waitForTimeout(150);
      const mVis = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".tl-item")).filter(el => el.style.display !== "none").length);
      ok("移动端筛选「民变」→ 3 条", mVis === 3, "got " + mVis);
      ok("移动端年表页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-m-timeline.png");

      await page.goto(BASE + "/pages/economy.html", { waitUntil: "load" });
      ok("移动端户口图渲染（7 柱）", await page.locator("#popChart .bar-pop").count() === 7);
      await page.locator("#popChart").scrollIntoViewIfNeeded();
      await page.waitForTimeout(1600);
      ok("移动端户口图动画就位", await page.evaluate(() =>
        Array.from(document.querySelectorAll("#popChart .bar-pop"))
          .every(b => b.getAttribute("height") === b.getAttribute("data-h"))));
      ok("移动端仓廪页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-m-economy.png");

      await page.goto(BASE + "/pages/canal.html", { waitUntil: "load" });
      ok("移动端运河地图渲染", await page.locator("#canalMap").count() === 1);
      const mapW = await page.locator("#canalMap").evaluate(el => el.getBoundingClientRect().width);
      ok("移动端运河 SVG 不超宽", mapW <= 390, "w=" + Math.round(mapW));
      await clickSvgPath(page, '#canalMap [data-seg="jiangnanhe"]');
      await page.waitForTimeout(200);
      ok("移动端点击江南河 → 面板更新", (await page.locator("#segPanel h3").textContent()).includes("江南河"));
      ok("移动端运河页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-m-canal.png");

      await page.goto(BASE + "/pages/figures.html", { waitUntil: "load" });
      await page.click('.cmp-dims button[data-d="d8"]');
      await page.waitForTimeout(150);
      const mDim = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".cmp-body [data-dim]")).filter(el => getComputedStyle(el).display !== "none").length);
      ok("移动端两帝对比切 d8 → 可见块 = 2", mDim === 2, "got " + mDim);
      ok("移动端人物页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-m-figures.png");

      await page.goto(BASE + "/pages/politics.html", { waitUntil: "load" });
      ok("移动端制度页传承图渲染", await page.locator("#tangjiSvg").count() === 1);
      ok("移动端制度页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-m-politics.png");

      await page.goto(BASE + "/pages/fall.html", { waitUntil: "load" });
      ok("移动端季世页称谓图渲染", await page.locator("#chengweiSvg").count() === 1);
      ok("移动端季世页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "sui-m-fall.png");

      for (const u of ["pages/unification.html", "pages/military.html", "pages/culture.html", "pages/sources.html"]) {
        await page.goto(BASE + "/" + u, { waitUntil: "load" });
        ok("移动端无横向溢出 " + u, (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      }
      await ctx.close();
    }
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => {});
    server.kill("SIGKILL");
  }

  const realErrors = errors.filter(e => !e.font);
  const fontErrors = errors.filter(e => e.font);
  console.log("\n控制台错误：非字体 " + realErrors.length + " 个" + (fontErrors.length ? "，外部字体 " + fontErrors.length + " 个（网络噪声，已排除）" : ""));
  realErrors.slice(0, 10).forEach(e => console.error("  ERR " + e.url + " :: " + e.text.slice(0, 160)));
  console.log(`\n${pass} passed, ${fail} failed${realErrors.length ? "（含 " + realErrors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || realErrors.length ? 1 : 0);
})().catch(e => { console.error("FATAL:", e); process.exit(2); });
