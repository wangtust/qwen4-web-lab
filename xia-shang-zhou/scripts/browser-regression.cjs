/* ==========================================================================
   scripts/browser-regression.cjs —— 夏商周专题 · 浏览器级回归
   （第 3 轮脚本 xsz-r3-test.cjs 入库化，第 4 轮起随内容滚动维护断言）

   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # 含 playwright-core
     node scripts/browser-regression.cjs
   测试端口：默认 8110，可用环境变量 XSZ_REG_PORT 覆盖。
   ⚠️ 8102（另一 worktree 常驻开发服务）与 8084（用户自有服务）为常驻占用，勿占勿杀；
   若默认端口也被占，设 XSZ_REG_PORT 自避让即可。
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/lab-optimizer/pwtest/node_modules；浏览器用 ~/.cache/ms-playwright
   的 chromium headless shell。

   覆盖（第 3 轮 60 项基线 + 第 4、5、6 轮滚动维护）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 9 页；
     · 断言控制台/页面错误 0、无横向溢出（scrollWidth−innerWidth ≤ 2px）、
       全部 <table> 置于 .table-scroll 横滚容器内（r6 新增，移动端长表体验）；
     · dongzhou 第 3 轮新增节（#zhengxu/#xinian/#chain）内容与回链断言；
     · dongzhou 第 4 轮新增 #xishi 灭息互证节（r4）：简文关键语（「妻之」
       「以食入享」「明岁，起师伐息」「方城」）、分歧表 4 行、径正守卫
       （#xinian 摘要不得复现讹写「邲陵之盟」，须作「厉之会、邲之战」）、
       小结与年表回链；第 5 轮增「按断互校（子居）」守卫；
     · dongzhou 第 5 轮新增 #chengpu 城濮互证节（r5）：简文关键语
       （「晋文公立四年」「献楚俘馘」）、《左传》卡关键语（「退三舍」
       「献楚俘于王」）、分歧表 4 行、#xinian/#xishi 双向回链、锚点
       scroll-margin 守卫（r5 新增，配套 style.css 全站锚点偏移）；
     · timeline 53 条（r4 增「楚文王灭息」条至 52，r5 增「城濮之战」条）、
       页头静态芯片与实数一致守卫（r4 新增）、计数芯片、「实物」筛选与
       data-ev 实数一致、回链（含 dongzhou#chengpu）；
     · exhibits #bronze/#oracle hash 直达（r3 修复的时序 bug 回归防线）、
       选项卡切换、兽面纹热点；
     · map 14 标记、默认二里头、点击切换、#yangtze 三卡片；
     · shang #zhouji/宾组月食/art-pair、xizhou #lizhaori（第 2 轮遗留防线）；
     · 移动端菜单展开、周祭 callout 与小时间轴卡片宽度；
     · prefers-reduced-motion（第 4 轮新增）：reducedMotion:'reduce' 上下文下
       .reveal 元素无需滚动即 opacity 1（JS 直接加 .in + CSS 兜底双保险）；
     · 第 6 轮新增：首页骨面占卜 role=button/tabindex/aria-label/cursor 与
       Enter 键触发灼兆闭环（a11y 修复配套）；exhibits 器物抽屉模态焦点圈禁
       （Tab 不出抽屉、Escape 关闭）；dongzhou #xishi 环节③补源守卫
       （小寺敦/两俘说/莫知孰是在位，四组立场标签齐全，r5 旧文案「仍只有
       申超一家」负守卫不复现）；sources 书目含小寺敦/魏慈德/梁立勇、
       .table-scroll overflow-x:auto；
     · 截图存 screenshots/（desktop-dongzhou、mobile-*、interact-* 共 6 幅）。
   自带 HTTP 服务（默认 8110），结束时确保关闭服务与浏览器、无残留进程。
   期望值说明：年表 53 条、地图 14 标记、小时间轴 8 条、分歧表各 4 行等
   断言的期望数均与页面数据源（timeline.html 条目、map.html 标记组、
   dongzhou.html tl-item/table 行）一一对应；内容增改时须同步改本脚本
   并在此登记。第 6 轮断言总数 109（r5 基线 87 + 9 页表格容器守卫 +
   13 项 r6 新节断言）。
   ========================================================================== */
const path = require("path");
const { spawn } = require("child_process");
const http = require("http");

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
const SHOTS = path.join(ROOT, "screenshots");
const PORT = Number(process.env.XSZ_REG_PORT || 8110);
const BASE = `http://127.0.0.1:${PORT}`;

const PAGES = [
  "index.html",
  "pages/xia.html",
  "pages/shang.html",
  "pages/xizhou.html",
  "pages/dongzhou.html",
  "pages/timeline.html",
  "pages/map.html",
  "pages/exhibits.html",
  "pages/sources.html",
];

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra !== undefined ? " :: " + extra : "")); }
}

/* ---------- HTTP 服务就绪轮询（替代固定 sleep） ---------- */
function waitServer(timeoutMs) {
  const t0 = Date.now();
  return new Promise((resolve, reject) => {
    (function probe() {
      const req = http.get(BASE + "/index.html", res => {
        res.resume();
        if (res.statusCode === 200) return resolve();
        retry();
      });
      req.on("error", retry);
      req.setTimeout(1000, () => { req.destroy(); retry(); });
      function retry() {
        if (Date.now() - t0 > timeoutMs) return reject(new Error("HTTP 服务 " + timeoutMs + "ms 未就绪"));
        setTimeout(probe, 200);
      }
    })();
  });
}

(async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  await waitServer(15000);
  const browser = await chromium.launch({ args: ["--no-sandbox"] });

  const errors = [];
  async function newPage(viewport, opts) {
    const ctx = await browser.newContext(Object.assign({ viewport }, opts || {}));
    const page = await ctx.newPage();
    page.on("console", m => { if (m.type() === "error") errors.push(page.url() + " :: " + m.text()); });
    page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
    return { ctx, page };
  }
  async function autoScroll(page) {
    await page.evaluate(async () => {
      const h = document.body.scrollHeight;
      for (let y = 0; y <= h; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 50)); }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(450);
  }
  const overflowOf = page => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  async function section(name, fn) {
    console.log(name);
    try { await fn(); }
    catch (e) { fail++; console.error("  ✗ SECTION-ERROR " + name + " :: " + String(e.message || e).split("\n")[0]); }
  }

  try {
    /* ---------- 桌面视口 1280×900：9 页遍历 ---------- */
    await section("桌面 1280x900 · 9 页遍历（控制台 + 横向溢出 + 表格容器守卫）:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      for (const u of PAGES) {
        await page.goto(BASE + "/" + u, { waitUntil: "networkidle" });
        const of = await overflowOf(page);
        ok(u + " 无横向溢出", of <= 2, "overflow=" + of + "px");
        /* r6 移动端长表体验守卫：全部 <table> 须置于 .table-scroll 横滚容器内 */
        const naked = await page.evaluate(() =>
          Array.prototype.filter.call(document.querySelectorAll("table"), t => !t.closest(".table-scroll")).length);
        ok(u + " 全部表格在 .table-scroll 容器内（第 6 轮新增）", naked === 0, "naked=" + naked);
      }
      await ctx.close();
    });

    /* ---------- 桌面：第 3 轮新增内容（dongzhou 三新节） ---------- */
    await section("dongzhou.html 第 3 轮新增内容:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/dongzhou.html", { waitUntil: "networkidle" });
      ok("#zhengxu 节存在", await page.locator("#zhengxu").count() === 1);
      ok("#xinian 节存在", await page.locator("#xinian").count() === 1);
      ok("#chain 节存在", await page.locator("#chain").count() === 1);
      const zTxt = await page.locator("#zhengxu").textContent();
      ok("郑国祭祀节含 348 件与九鼎八簋", zTxt.includes("348") && zTxt.includes("九鼎八簋"));
      const xTxt = await page.locator("#xinian").textContent();
      ok("《系年》节含 138 支简与 23 章", xTxt.includes("138") && xTxt.includes("23 章"));
      ok("事件链小时间轴 8 条", await page.locator("#chain .tl-item").count() === 8, "got " + await page.locator("#chain .tl-item").count());
      const cTxt = await page.locator("#chain").textContent();
      ok("小时间轴含前 780 三川震条目", cTxt.includes("前 780") && cTxt.includes("三川皆震"));
      ok("东迁卡片回链 #zhengxu", await page.locator('a[href="#zhengxu"]').count() >= 1);
      ok("小结回链 #xinian", await page.locator('a[href="#xinian"]').count() >= 1);
      ok("页面链向考古年表", await page.locator('a[href="timeline.html"]').count() >= 2);
      await autoScroll(page);
      await page.screenshot({ path: SHOTS + "/desktop-dongzhou.png", fullPage: true });
      await ctx.close();
    });

    /* ---------- 桌面：第 4 轮新增内容（dongzhou #xishi 灭息互证节） ---------- */
    await section("dongzhou.html 第 4 轮新增内容（灭息互证）:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/dongzhou.html", { waitUntil: "networkidle" });
      ok("#xishi 节存在", await page.locator("#xishi").count() === 1);
      const xTxt = await page.locator("#xishi").textContent();
      ok("《系年》简文卡含「蔡哀侯妻之」", xTxt.includes("蔡哀侯妻之"));
      ok("《左传》卡含「以食入享」", xTxt.includes("以食入享"));
      ok("含「明岁，起师伐息」与「方城」", xTxt.includes("明岁，起师伐息") && xTxt.includes("方城"));
      ok("分歧表 4 行", await page.locator("#xishi table.data tbody tr").count() === 4, "got " + await page.locator("#xishi table.data tbody tr").count());
      const nTxt = await page.locator("#xinian").textContent();
      ok("径正守卫：#xinian 摘要不再含讹写「邲陵之盟」", !nTxt.includes("邲陵之盟"));
      ok("径正守卫：#xinian 摘要作「厉之会、邲之战」", nTxt.includes("厉之会") && nTxt.includes("邲之战"));
      ok("《系年》节尾回链 #xishi", await page.locator('#xinian a[href="#xishi"]').count() === 1);
      ok("小结回链 #xishi", await page.locator('#summary a[href="#xishi"]').count() === 1);
      await ctx.close();
    });

    /* ---------- 桌面：第 5 轮新增内容（dongzhou #chengpu 城濮互证节） ---------- */
    await section("dongzhou.html 第 5 轮新增内容（城濮互证）:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/dongzhou.html", { waitUntil: "networkidle" });
      ok("#chengpu 节存在", await page.locator("#chengpu").count() === 1);
      const cTxt = await page.locator("#chengpu").textContent();
      ok("《系年》简文卡含「晋文公立四年」与「献楚俘馘」", cTxt.includes("晋文公立四年") && cTxt.includes("献楚俘馘"));
      ok("《左传》卡含「退三舍」与「献楚俘于王」", cTxt.includes("退三舍") && cTxt.includes("献楚俘于王"));
      ok("分歧表 4 行", await page.locator("#chengpu table.data tbody tr").count() === 4, "got " + await page.locator("#chengpu table.data tbody tr").count());
      ok("#xinian 节尾回链 #chengpu", await page.locator('#xinian a[href="#chengpu"]').count() === 1);
      ok("#xishi 节尾回链 #chengpu", await page.locator('#xishi a[href="#chengpu"]').count() === 1);
      const x2 = await page.locator("#xishi").textContent();
      ok("灭息节含第 5 轮按断互校（子居）", x2.includes("子居") && x2.includes("按断互校"));
      const smt = await page.evaluate(() => getComputedStyle(document.querySelector("#chengpu")).scrollMarginTop);
      ok("锚点 scroll-margin 避开 sticky 顶栏（第 5 轮新增）", parseFloat(smt) >= 60, "scrollMarginTop=" + smt);
      await ctx.close();
    });

    /* ---------- 桌面：timeline 53 条 + 筛选交互 + 回链 ---------- */
    await section("timeline.html 年表与筛选:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
      const total = await page.locator(".tl-item").count();
      ok("年表共 53 条", total === 53, "got " + total);
      const headChip = await page.locator(".page-meta .chip-static").first().textContent();
      const chipMatch = headChip.match(/共 (\d+) 条/);
      ok("页头静态芯片与实数一致（第 4 轮新增守卫）", chipMatch && Number(chipMatch[1]) === total, "chip=" + headChip + " actual=" + total);
      ok("计数芯片显示 53/53", (await page.locator("#tl-count").textContent()).includes("53 / 53"), await page.locator("#tl-count").textContent());
      ok("含郑国祭祀遗址回链 dongzhou#zhengxu", await page.locator('a[href="dongzhou.html#zhengxu"]').count() === 1);
      ok("含清华简回链 dongzhou#xinian", await page.locator('a[href="dongzhou.html#xinian"]').count() === 1);
      ok("含灭息互证回链 dongzhou#xishi（第 4 轮新增）", await page.locator('a[href="dongzhou.html#xishi"]').count() === 1);
      ok("含城濮互证回链 dongzhou#chengpu（第 5 轮新增）", await page.locator('a[href="dongzhou.html#chengpu"]').count() === 1);
      const expectShiwu = await page.evaluate(() =>
        Array.prototype.filter.call(document.querySelectorAll(".tl-item"), it =>
          (it.getAttribute("data-ev") || "").split(/\s+/).indexOf("shiwu") > -1).length);
      await page.locator('.chip[data-ev="shiwu"]').click();
      await page.waitForTimeout(250);
      const visShiwu = await page.locator(".tl-item:not([hidden])").count();
      ok("筛选「实物」后条数与 data-ev 一致", visShiwu === expectShiwu, "vis=" + visShiwu + " expect=" + expectShiwu);
      ok("筛选后计数芯片同步", (await page.locator("#tl-count").textContent()).includes(visShiwu + " / 53"), await page.locator("#tl-count").textContent());
      await page.screenshot({ path: SHOTS + "/interact-timeline-filter.png", fullPage: false });
      await page.locator('.chip[data-ev="all"]').click();
      await page.waitForTimeout(200);
      ok("切回「全部」恢复 53 条", await page.locator(".tl-item:not([hidden])").count() === 53);
      await ctx.close();
    });

    /* ---------- 桌面：exhibits hash 直达 + 选项卡 + 兽面纹解码 ---------- */
    await section("exhibits.html hash 直达与交互:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/exhibits.html#bronze", { waitUntil: "networkidle" });
      ok("#bronze 直达：青铜厅面板可见", await page.locator("#panel-bronze").isVisible());
      ok("#bronze 直达：甲骨厅面板隐藏", !(await page.locator("#panel-oracle").isVisible()));
      ok("#bronze 直达：tab 选中态正确", (await page.locator("#tab-bronze").getAttribute("aria-selected")) === "true");
      await page.screenshot({ path: SHOTS + "/interact-exhibits-bronze.png", fullPage: false });
      await page.goto(BASE + "/pages/exhibits.html#oracle", { waitUntil: "networkidle" });
      await page.waitForTimeout(200);
      ok("#oracle 直达：甲骨厅面板可见（同文档 hash 切换）", await page.locator("#panel-oracle").isVisible());
      ok("#oracle 直达：青铜厅面板隐藏（自青铜态切换）", !(await page.locator("#panel-bronze").isVisible()));
      ok("#oracle 直达：tab 选中态正确", (await page.locator("#tab-oracle").getAttribute("aria-selected")) === "true");
      await page.locator("#tab-bronze").click();
      ok("点击切换青铜厅", await page.locator("#panel-bronze").isVisible());
      const before = await page.locator("#tt-panel").textContent();
      await page.locator(".tt-hot").first().click();
      await page.waitForTimeout(150);
      const after = await page.locator("#tt-panel").textContent();
      ok("兽面纹热点点击后面板更新", after !== before && after.length > 10, "len=" + after.length);
      await ctx.close();
    });

    /* ---------- 桌面：map 标记与长江三卡片 ---------- */
    await section("map.html 地图交互与长江流域:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/map.html", { waitUntil: "networkidle" });
      const mkCount = await page.locator("#markers > g").count();
      ok("地图标记 14 处", mkCount === 14, "got " + mkCount);
      const panel0 = await page.locator("#map-panel").textContent();
      ok("默认选中二里头（面板有内容）", panel0.includes("二里头"));
      const mkId = await page.locator("#markers > g").nth(5).getAttribute("data-id");
      ok("标记携带 data-id", !!mkId, String(mkId));
      await page.locator("#markers > g").nth(5).dispatchEvent("click");
      await page.waitForTimeout(200);
      const panel1 = await page.locator("#map-panel").textContent();
      ok("点击标记后详情面板切换", panel1 !== panel0 && panel1.length > 20);
      ok("长江流域 #yangtze 节存在", await page.locator("#yangtze").count() === 1);
      const yCards = await page.locator("h3#yangtze ~ div.grid .card").count();
      ok("长江三卡片齐全", yCards === 3, "got " + yCards);
      const yTxt = await page.locator("h3#yangtze ~ div.grid").textContent();
      ok("三卡片含三星堆/宁乡/吴城", yTxt.includes("三星堆") && yTxt.includes("宁乡") && yTxt.includes("吴城"));
      ok("三星堆卡片含 2026 袁家院新说（第 4 轮新增）", yTxt.includes("袁家院"));
      await ctx.close();
    });

    /* ---------- 桌面：shang / xizhou 第 2 轮新增锚点 ---------- */
    await section("shang / xizhou 第 2 轮新增内容:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/shang.html", { waitUntil: "networkidle" });
      ok("#zhouji 周祭 callout 存在", await page.locator("#zhouji").count() === 1);
      ok("宾组月食 callout 存在", (await page.locator("body").textContent()).includes("宾组月食"));
      ok("武丁/妇好图像对存在", await page.locator(".art-pair").count() >= 1);
      await page.goto(BASE + "/pages/xizhou.html", { waitUntil: "networkidle" });
      ok("#lizhaori 金文历日锚点存在", await page.locator("#lizhaori").count() === 1);
      await ctx.close();
    });

    /* ---------- 移动视口 390×844：9 页遍历 ---------- */
    await section("移动 390x844 · 9 页遍历（控制台 + 横向溢出）:", async () => {
      const { ctx, page } = await newPage({ width: 390, height: 844 });
      for (const u of PAGES) {
        await page.goto(BASE + "/" + u, { waitUntil: "networkidle" });
        const of = await overflowOf(page);
        ok(u + " 移动端无横向溢出", of <= 2, "overflow=" + of + "px");
      }
      await ctx.close();
    });

    /* ---------- 移动：导航、callout、新节渲染 ---------- */
    await section("移动端关键交互与第 2/3 轮新增渲染:", async () => {
      const { ctx, page } = await newPage({ width: 390, height: 844 });
      await page.goto(BASE + "/index.html", { waitUntil: "networkidle" });
      await page.locator(".nav-toggle").click();
      await page.waitForTimeout(250);
      ok("移动端菜单可展开", (await page.locator(".nav-toggle").getAttribute("aria-expanded")) === "true");
      const navBox = await page.locator("#nav").boundingBox();
      ok("展开后导航在视口内", navBox && navBox.width <= 390, navBox ? "w=" + Math.round(navBox.width) : "no box");
      await page.goto(BASE + "/pages/shang.html", { waitUntil: "networkidle" });
      const zj = await page.locator("#zhouji").boundingBox();
      ok("周祭 callout 移动端宽度不超视口", zj && zj.width <= 390, zj ? "w=" + Math.round(zj.width) : "no box");
      await autoScroll(page);
      await page.screenshot({ path: SHOTS + "/mobile-shang.png", fullPage: true });
      await page.goto(BASE + "/pages/map.html", { waitUntil: "networkidle" });
      const yCards = await page.locator("h3#yangtze ~ div.grid .card").count();
      ok("长江三卡片移动端渲染", yCards === 3);
      await autoScroll(page);
      await page.screenshot({ path: SHOTS + "/mobile-map.png", fullPage: true });
      await page.goto(BASE + "/pages/dongzhou.html", { waitUntil: "networkidle" });
      ok("事件链小时间轴移动端 8 条", await page.locator("#chain .tl-item").count() === 8);
      ok("灭息互证节移动端渲染（第 4 轮新增）", await page.locator("#xishi").count() === 1);
      const tBox = await page.locator("#xishi .table-scroll").boundingBox();
      ok("灭息分歧表滚动容器移动端不超宽（表格内滚、不撑破页面）", tBox && tBox.width <= 390, tBox ? "w=" + Math.round(tBox.width) : "no box");
      ok("城濮互证节移动端渲染（第 5 轮新增）", await page.locator("#chengpu").count() === 1);
      const tBox2 = await page.locator("#chengpu .table-scroll").boundingBox();
      ok("城濮分歧表滚动容器移动端不超宽", tBox2 && tBox2.width <= 390, tBox2 ? "w=" + Math.round(tBox2.width) : "no box");
      const cardW = await page.evaluate(() => {
        const cards = document.querySelectorAll("#chain .tl-item .tl-card");
        let mx = 0;
        cards.forEach(c => { const b = c.getBoundingClientRect(); if (b.width > mx) mx = b.width; });
        return mx;
      });
      ok("小时间轴卡片移动端不超宽", cardW <= 390, "max w=" + Math.round(cardW));
      await autoScroll(page);
      await page.screenshot({ path: SHOTS + "/mobile-dongzhou.png", fullPage: true });
      await ctx.close();
    });

    /* ---------- 第 4 轮新增：prefers-reduced-motion 降级 ---------- */
    await section("prefers-reduced-motion 降级（第 4 轮新增）:", async () => {
      const { ctx, page } = await newPage({ width: 1280, height: 900 }, { reducedMotion: "reduce" });
      await page.goto(BASE + "/pages/dongzhou.html", { waitUntil: "networkidle" });
      /* 不滚动：reduced-motion 下 .reveal 应全部立即可见（JS 加 .in + CSS opacity:1 兜底） */
      const hidden = await page.evaluate(() =>
        Array.prototype.filter.call(document.querySelectorAll(".reveal"), el => {
          const cs = getComputedStyle(el);
          return parseFloat(cs.opacity) < 0.99 || cs.transform !== "none";
        }).length);
      ok("reduce 上下文：.reveal 无需滚动即全部可见", hidden === 0, "hidden=" + hidden);
      const allIn = await page.evaluate(() =>
        document.querySelectorAll(".reveal:not(.in)").length === 0);
      ok("reduce 上下文：main.js 直接为全部 .reveal 加 .in", allIn);
      await ctx.close();
    });

    /* ---------- 第 6 轮新增：a11y 复检（骨面键盘可达/抽屉焦点圈禁）+ 环节③补源 ---------- */
    await section("第 6 轮 a11y 复检与环节③补源:", async () => {
      /* 首页骨面占卜：role=button 键盘可达（r6 a11y 修复） */
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/index.html", { waitUntil: "networkidle" });
      const bone = page.locator(".hero-bone-box");
      ok("骨面为 role=button 且 tabindex=0（第 6 轮新增）",
        (await bone.getAttribute("role")) === "button" && (await bone.getAttribute("tabindex")) === "0");
      ok("骨面带操作 aria-label（第 6 轮新增）",
        ((await bone.getAttribute("aria-label")) || "").includes("占卜骨面"));
      ok("骨面 cursor:pointer（第 6 轮新增）",
        (await page.evaluate(() => getComputedStyle(document.querySelector(".hero-bone-box")).cursor)) === "pointer");
      await bone.focus();
      await page.keyboard.press("Enter");
      await page.waitForTimeout(150);
      const verdict = await page.locator(".bone-verdict").textContent();
      ok("骨面获焦后按 Enter 触发灼兆（键盘可达闭环）",
        verdict.trim().length > 0 && (await page.locator(".bone-verdict.show").count()) === 1, "verdict=" + verdict);
      await ctx.close();

      /* exhibits 器物抽屉：模态焦点圈禁与 Escape 关闭（r6 a11y 修复） */
      const ex = await newPage({ width: 1280, height: 900 });
      await ex.page.goto(BASE + "/pages/exhibits.html#bronze", { waitUntil: "networkidle" });
      await ex.page.locator(".relic-card").first().click();
      await ex.page.waitForTimeout(250);
      const drawer = ex.page.locator(".drawer.open");
      ok("器物卡点击后模态抽屉打开（role=dialog）",
        (await drawer.count()) === 1 && (await drawer.getAttribute("aria-modal")) === "true");
      ok("抽屉打开后焦点在抽屉内",
        await ex.page.evaluate(() => document.querySelector(".drawer").contains(document.activeElement)));
      await ex.page.keyboard.press("Tab");
      await ex.page.waitForTimeout(100);
      ok("Tab 后焦点仍被圈禁在抽屉内（第 6 轮新增）",
        await ex.page.evaluate(() => document.querySelector(".drawer").contains(document.activeElement)));
      await ex.page.keyboard.press("Escape");
      await ex.page.waitForTimeout(150);
      ok("Escape 关闭抽屉", (await ex.page.locator(".drawer.open").count()) === 0);
      await ex.ctx.close();

      /* dongzhou #xishi 环节③第二来源（r6 补源：小寺敦/魏慈德/梁立勇/子居两俘说） */
      const dz = await newPage({ width: 1280, height: 900 });
      await dz.page.goto(BASE + "/pages/dongzhou.html", { waitUntil: "networkidle" });
      const x3 = await dz.page.locator("#xishi").textContent();
      ok("环节③含第 6 轮补源诸家（小寺敦/两俘/莫知孰是）",
        x3.includes("小寺敦") && x3.includes("两俘说") && x3.includes("莫知孰是"));
      ok("环节③四组立场标签齐全（释归/两俘/类型/存疑）",
        x3.includes("释归说") && x3.includes("故事类型说") && x3.includes("存疑说"));
      ok("径正守卫：r5「仍只有申超一家」旧文案不再复现（第 6 轮已补源）",
        !x3.includes("仍只有申超一家"));
      await dz.ctx.close();

      /* sources.html 书目同步 */
      const sc = await newPage({ width: 1280, height: 900 });
      await sc.page.goto(BASE + "/pages/sources.html", { waitUntil: "networkidle" });
      const sTxt = await sc.page.locator("body").textContent();
      ok("sources 书目含小寺敦/魏慈德/梁立勇（第 6 轮新增）",
        sTxt.includes("小寺敦") && sTxt.includes("魏慈德") && sTxt.includes("梁立勇"));
      const tsOx = await sc.page.evaluate(() => getComputedStyle(document.querySelector(".table-scroll")).overflowX);
      ok(".table-scroll 容器 overflow-x:auto（移动端长表体验）", tsOx === "auto", "overflowX=" + tsOx);
      await sc.ctx.close();
    });
  } finally {
    await browser.close();
    server.kill();
  }

  console.log("\n控制台/页面错误: " + errors.length);
  errors.forEach(e => console.error("  ERR " + e));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();
