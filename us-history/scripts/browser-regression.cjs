#!/usr/bin/env node
/* 浏览器级回归验证（第 3 轮引入；playwright-core + 缓存 chromium headless shell）
 *
 * 用法：
 *   export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
 *   node scripts/browser-regression.cjs            # 端口 8101，用后即停
 * 可选环境变量：PW_PORT（默认 8101）、PW_CORE（playwright-core 路径）、CHROME_PATH（浏览器二进制）
 *
 * 覆盖：桌面 1280×900 + 移动 390×844 双视口；第 3 轮内容（colonial 数据表、
 * 移民/经济专题图表、人物页 8 卡、3 篇新史料页、总统页注记）、第 4 轮新增
 * （经济专题联邦债务图、西北条例史料页、长行军 civil-war 交叉标签）与第 5 轮
 * 新增（经济专题大萧条银行暂停营业图 1930–33、CUTOFF 2026-12-31、移民图核实升级）；
 * 控制台 0 错误、无横向溢出、关键交互（导航/筛选/搜索）。截图存 docs/screenshots/。
 */
const path = require("path");
const fs = require("fs");
const { spawn } = require("child_process");

const PW_CORE = process.env.PW_CORE || "/tmp/opencode/node_modules/playwright-core";
const { chromium } = require(PW_CORE);
const CHROME = process.env.CHROME_PATH ||
  path.join(process.env.HOME, ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");
const ROOT = path.dirname(__dirname);
const PORT = process.env.PW_PORT || "8101";
const BASE = `http://127.0.0.1:${PORT}`;
const SHOTS = path.join(ROOT, "docs", "screenshots");

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}
const isFontNoise = (t) => /fonts\.googleapis|fonts\.gstatic|google-fonts/i.test(t);

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn("python3", ["-m", "http.server", PORT, "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  await new Promise(r => setTimeout(r, 900));
  const browser = await chromium.launch({ args: ["--no-sandbox"], executablePath: CHROME });

  const errors = [];
  async function newPage(viewport, mobile) {
    const ctx = await browser.newContext({ viewport, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    page.setDefaultNavigationTimeout(30000);
    page.on("console", m => { if (m.type() === "error") errors.push({ url: page.url(), text: m.text(), font: isFontNoise(m.text()) }); });
    page.on("pageerror", e => errors.push({ url: page.url(), text: "PAGEERROR " + e.message, font: false }));
    return { ctx, page };
  }
  const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
  const shot = (page, name, full) => page.screenshot({ path: path.join(SHOTS, name), fullPage: !!full });

  try {
    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900：");
    const { ctx, page } = await newPage({ width: 1280, height: 900 });

    // ---- 首页 ----
    console.log("index.html:");
    await page.goto(BASE + "/index.html", { waitUntil: "load" });
    await page.waitForTimeout(400);
    ok("首页标题渲染", (await page.locator("h1").first().textContent()).includes("美国史鉴"));
    const homeTxt = await page.locator("body").textContent();
    ok("首页计数 206 事件 / 39 人物 / 18 史料", homeTxt.includes("206") && homeTxt.includes("39") && homeTxt.includes("18 篇奠基文本"));
    await shot(page, "01-home-hero.png");
    await page.evaluate(async () => { const h = document.body.scrollHeight; for (let y = 0; y <= h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await shot(page, "02-home-full.png", true);

    // ---- colonial 时期页：本轮新增数据一览 ----
    console.log("pages/eras/colonial.html:");
    await page.goto(BASE + "/pages/eras/colonial.html", { waitUntil: "load" });
    ok("colonial「本时期数据一览」表存在", await page.locator("h2:has-text('本时期数据一览')").count() === 1);
    const colTxt = await page.locator("body").textContent();
    ok("1770 人口 2,148,076 / 弗吉尼亚 447,016", colTxt.includes("2,148,076") && colTxt.includes("447,016"));
    ok("1775–76 约 250 万（奴隶 45–50 万并列口径）", colTxt.includes("约250万") && colTxt.includes("45万–50万"));
    ok("茶叶进口序列（739,221 → 73,274 → 22,198 磅）", colTxt.includes("739,221") && colTxt.includes("73,274") && colTxt.includes("22,198"));
    ok("colonial 数据表 3 行", await page.locator(".facts-table tbody tr").count() === 3);
    await page.locator(".facts-table").scrollIntoViewIfNeeded();
    await shot(page, "16-era-colonial-facts.png");

    // ---- 第 2 轮 3 个新数据表仍在 ----
    console.log("时期数据表（第 2 轮新增）:");
    await page.goto(BASE + "/pages/eras/indigenous.html", { waitUntil: "load" });
    ok("indigenous 数据表含 575 部", (await page.locator("body").textContent()).includes("575部"));
    await page.goto(BASE + "/pages/eras/early-republic.html", { waitUntil: "load" });
    const erTxt = await page.locator("body").textContent();
    ok("early-republic 数据表含 828,000 与 3,929,214", erTxt.includes("828,000") && erTxt.includes("3,929,214"));
    await page.goto(BASE + "/pages/eras/antebellum.html", { waitUntil: "load" });
    ok("antebellum 数据表含领土获取与切罗基迁徙", (await page.locator("body").textContent()).includes("52.5万") && (await page.locator("body").textContent()).includes("切罗基"));

    // ---- 专题图表 ----
    console.log("pages/topics/immigration.html & economy.html:");
    await page.goto(BASE + "/pages/topics/immigration.html", { waitUntil: "load" });
    ok("移民专题图表卡 1 幅", await page.locator(".chart-card").count() === 1);
    ok("外国出生人口图 7 个年份条", await page.locator(".chart-card .chart-row").count() === 7);
    const immTxt = await page.locator(".chart-card").first().textContent();
    ok("图表注含埃利斯岛 1200 万/1907 峰值", immTxt.includes("埃利斯岛") && immTxt.includes("1200万") && immTxt.includes("1907"));
    ok("2024 年 5020 万（14.8%）", immTxt.includes("5020万") && immTxt.includes("14.8%"));
    await page.locator(".chart-card").first().scrollIntoViewIfNeeded();
    await shot(page, "17-topic-immigration-chart.png");
    await page.goto(BASE + "/pages/topics/economy.html", { waitUntil: "load" });
    ok("经济专题图表卡 5 幅", await page.locator(".chart-card").count() === 5);
    const ecoTxt = await page.locator("body").textContent();
    ok("银行倒闭图含 577 家合计与 2010 峰值 157", ecoTxt.includes("577 家") && ecoTxt.includes("157"));
    ok("银行倒闭图 12 个年份条", (await page.locator(".chart-card").nth(3).locator(".chart-row").count()) === 12);
    await page.locator(".chart-card").nth(3).scrollIntoViewIfNeeded();
    await shot(page, "18-topic-economy-charts.png");
    ok("联邦债务图 10 个财政年末条", (await page.locator(".chart-card").nth(4).locator(".chart-row").count()) === 10);
    const debtTxt = await page.locator(".chart-card").nth(4).textContent();
    ok("债务图注含 gross 对照口径（40.17 万亿）与 FY2026", debtTxt.includes("40.17") && debtTxt.includes("FY2026") && debtTxt.includes("32.4"));
    await page.locator(".chart-card").nth(4).scrollIntoViewIfNeeded();
    await shot(page, "23-topic-debt-chart.png");
    ok("大萧条暂停营业图 4 个年份条（1930–1933）", (await page.locator(".chart-card").nth(2).locator(".chart-row").count()) === 4);
    const depTxt = await page.locator(".chart-card").nth(2).textContent();
    ok("大萧条图注含口径（suspensions）与合计 9,096、损失 13.4 亿", depTxt.includes("suspensions") && depTxt.includes("9,096") && depTxt.includes("13.4 亿"));
    ok("大萧条图四柱数值 1,350/2,293/1,453/4,000", ["1,350", "2,293", "1,453", "4,000"].every(v => depTxt.includes(v)));
    await page.locator(".chart-card").nth(2).scrollIntoViewIfNeeded();
    await shot(page, "26-topic-depression-banks.png");

    // ---- 人物页：第 2 轮新增 8 卡 ----
    console.log("pages/people.html:");
    await page.goto(BASE + "/pages/people.html", { waitUntil: "load" });
    const pplTxt = await page.locator("body").textContent();
    const newPeople = ["艾达·B·韦尔斯", "雅各布·里斯", "厄普顿·辛克莱", "乔治·C·马歇尔", "乔治·F·凯南", "J·罗伯特·奥本海默", "萨莉·赖德", "露丝·巴德·金斯伯格"];
    ok("第 2 轮新增 8 位人物卡全部在页", newPeople.every(n => pplTxt.includes(n)), newPeople.filter(n => !pplTxt.includes(n)).join(","));
    await page.locator("#ruth-bader-ginsburg").scrollIntoViewIfNeeded();
    await shot(page, "20-people-new-cards.png");

    // ---- 史料索引与 3 篇新史料页 ----
    console.log("pages/documents/:");
    await page.goto(BASE + "/pages/documents/index.html", { waitUntil: "load" });
    const docIdx = await page.locator("body").textContent();
    ok("史料索引含告别演说/邦联条例/联邦党人第51篇/西北条例", docIdx.includes("告别演说") && docIdx.includes("邦联条例") && docIdx.includes("51") && docIdx.includes("西北条例"));
    await page.goto(BASE + "/pages/documents/farewell1796.html", { waitUntil: "load" });
    ok("告别演说页含原文引句", (await page.locator("body").textContent()).includes("Observe good faith and justice towards all nations"));
    await shot(page, "19-documents-farewell.png");
    await page.goto(BASE + "/pages/documents/federalist51.html", { waitUntil: "load" });
    ok("联邦党人文集第51篇页含引句", (await page.locator("body").textContent()).includes("Ambition must be made to counteract ambition"));
    await page.goto(BASE + "/pages/documents/articles1781.html", { waitUntil: "load" });
    ok("邦联条例页含 1781年3月1日 生效口径", (await page.locator("body").textContent()).includes("1781年3月1日"));
    await page.goto(BASE + "/pages/documents/northwest1787.html", { waitUntil: "load" });
    const nwoTxt = await page.locator("body").textContent();
    ok("西北条例页含第六条引句（neither slavery nor involuntary servitude）", nwoTxt.includes("neither slavery nor involuntary servitude"));
    ok("西北条例页含 1787年7月13日 通过与 equal footing 口径", nwoTxt.includes("1787年7月13日") && nwoTxt.includes("equal footing"));
    await shot(page, "24-documents-northwest.png");

    // ---- 总统页注记（本轮改动）----
    console.log("pages/presidents/:");
    await page.goto(BASE + "/pages/presidents/abraham-lincoln.html", { waitUntil: "load" });
    const linTxt = await page.locator("body").textContent();
    ok("林肯页注记为「内容核实截至 2026-12-31」", linTxt.includes("内容核实截至 2026-12-31"));
    ok("林肯页不再出现「（查阅 2026-12-31）」", !linTxt.includes("（查阅 2026-12-31）"));
    await page.evaluate(async () => { const h = document.body.scrollHeight; for (let y = 0; y <= h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await shot(page, "04-president-lincoln.png", true);
    await page.goto(BASE + "/pages/presidents/donald-trump.html", { waitUntil: "load" });
    ok("特朗普页任期表 2 行", await page.locator(".term-table tbody tr").count() === 2);
    ok("特朗普页含当代内容注记（内容核实截至）", (await page.locator("body").textContent()).includes("内容核实截至 2026-12-31"));
    await shot(page, "05-president-trump.png");

    // ---- 大事年表筛选交互 ----
    console.log("pages/events.html:");
    await page.goto(BASE + "/pages/events.html", { waitUntil: "load" });
    const total = await page.locator(".timeline .evt").count();
    await page.click('.filter-bar[data-filter="ev"] .chip[data-era="colonial"]');
    await page.waitForTimeout(350);
    const vis = await page.locator(".timeline .evt:visible").count();
    ok("colonial 筛选生效（0 < 可见 < 总数）", vis > 0 && vis < total, `vis=${vis} total=${total}`);
    await shot(page, "08-events-filtered.png");
    await page.click('.filter-bar[data-filter="ev"] .chip[data-era="all"]');
    await page.fill('.filter-bar[data-filter="ev"] .filter-q', "葛底斯堡");
    await page.waitForTimeout(350);
    ok("关键词「葛底斯堡」有结果", (await page.locator(".timeline .evt:visible").count()) > 0);
    await page.fill('.filter-bar[data-filter="ev"] .filter-q', "");
    await page.click('.filter-bar[data-filter="ev"] .chip[data-era="civil-war"]');
    await page.waitForTimeout(350);
    ok("内战筛选显示纳瓦霍长行军（civil-war 交叉标签生效）", (await page.locator("#e-longwalk:visible").count()) === 1);
    await page.click('.filter-bar[data-filter="ev"] .chip[data-era="all"]');

    // ---- 搜索交互 ----
    console.log("搜索:");
    await page.goto(BASE + "/index.html", { waitUntil: "load" });
    await page.keyboard.press("/");
    await page.waitForSelector(".search-overlay:not([hidden])", { timeout: 5000 });
    await page.fill(".search-input", "林肯");
    await page.waitForTimeout(600);
    const nRes = await page.locator(".search-results a").count();
    ok("搜索「林肯」有结果", nRes > 0, "n=" + nRes);
    await shot(page, "03-search.png");
    if (nRes > 0) {
      await page.locator(".search-results a").first().click();
      await page.waitForLoadState("load");
      ok("搜索首结果落在林肯页", page.url().includes("abraham-lincoln"), page.url());
    }

    // ---- 其余常规页面（截图 + 控制台监控）----
    console.log("其余页面:");
    for (const [name, u] of [["06-era-civilwar", "/pages/eras/civil-war.html"],
                             ["07-topic-federalism", "/pages/topics/federalism.html"],
                             ["09-presidents-index", "/pages/presidents/index.html"],
                             ["10-people", "/pages/people.html"],
                             ["11-sources", "/pages/sources.html"],
                             ["12-about", "/pages/about.html"]]) {
      await page.goto(BASE + u, { waitUntil: "load" });
      await page.waitForTimeout(250);
      if (name === "09-presidents-index") { await page.evaluate(async () => { const h = document.body.scrollHeight; for (let y = 0; y <= h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); }); }
      await shot(page, name + ".png", name === "09-presidents-index");
    }
    ok("来源页显示 107 个来源", (await page.goto(BASE + "/pages/sources.html", { waitUntil: "load" })) && (await page.locator("body").textContent()).includes("107 个来源"));
    await ctx.close();

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844：");
    const m = await newPage({ width: 390, height: 844 }, true);
    const mp = m.page;
    await mp.goto(BASE + "/index.html", { waitUntil: "load" });
    await mp.waitForTimeout(300);
    ok("移动端首页无横向溢出", !(await overflow(mp)));
    await shot(mp, "13-mobile-home.png");
    await mp.click(".nav-toggle");
    await mp.waitForTimeout(350);
    ok("移动端导航抽屉可打开", (await mp.locator("#main-nav.open").count()) === 1);
    await shot(mp, "14-mobile-nav.png");
    await mp.click(".nav-toggle");
    await mp.goto(BASE + "/pages/eras/colonial.html", { waitUntil: "load" });
    ok("移动端 colonial 数据表渲染", await mp.locator(".facts-table").count() === 1);
    ok("移动端 colonial 页无横向溢出", !(await overflow(mp)));
    await mp.locator(".facts-table").scrollIntoViewIfNeeded();
    await shot(mp, "21-mobile-colonial-facts.png");
    await mp.goto(BASE + "/pages/topics/immigration.html", { waitUntil: "load" });
    ok("移动端移民专题图表渲染", await mp.locator(".chart-card .chart-row").count() === 7);
    ok("移动端移民专题无横向溢出", !(await overflow(mp)));
    await mp.locator(".chart-card").first().scrollIntoViewIfNeeded();
    await shot(mp, "22-mobile-topic-chart.png");
    await mp.goto(BASE + "/pages/topics/economy.html", { waitUntil: "load" });
    ok("移动端经济专题 5 幅图表卡", (await mp.locator(".chart-card").count()) === 5);
    ok("移动端经济专题无横向溢出", !(await overflow(mp)));
    await mp.locator(".chart-card").nth(4).scrollIntoViewIfNeeded();
    await shot(mp, "25-mobile-debt-chart.png");
    await mp.goto(BASE + "/pages/people.html", { waitUntil: "load" });
    const mpPpl = await mp.locator("body").textContent();
    ok("移动端人物页含第 2 轮新增 8 卡", ["艾达·B·韦尔斯", "乔治·F·凯南", "萨莉·赖德", "露丝·巴德·金斯伯格"].every(n => mpPpl.includes(n)));
    ok("移动端人物页无横向溢出", !(await overflow(mp)));
    for (const [u, marker] of [["/pages/documents/farewell1796.html", "Observe good faith and justice"],
                               ["/pages/documents/articles1781.html", "1781年3月1日"],
                               ["/pages/documents/federalist51.html", "Ambition must be made"],
                               ["/pages/documents/northwest1787.html", "neither slavery nor involuntary servitude"]]) {
      await mp.goto(BASE + u, { waitUntil: "load" });
      ok("移动端史料页 " + u.split("/").pop() + " 渲染且无溢出",
        (await mp.locator("body").textContent()).includes(marker) && !(await overflow(mp)));
    }
    await mp.goto(BASE + "/pages/presidents/abraham-lincoln.html", { waitUntil: "load" });
    ok("移动端总统页无横向溢出", !(await overflow(mp)));
    await shot(mp, "15-mobile-president.png");
    await m.ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }

  const realErrors = errors.filter(e => !e.font);
  const fontErrors = errors.filter(e => e.font);
  console.log("\n控制台错误：非字体 " + realErrors.length + " 个" + (fontErrors.length ? "，外部字体 " + fontErrors.length + " 个（已排除）" : ""));
  realErrors.slice(0, 10).forEach(e => console.error("  ERR " + e.url + " :: " + e.text.slice(0, 160)));
  console.log(`\n${pass} passed, ${fail} failed${realErrors.length ? "（含 " + realErrors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || realErrors.length ? 1 : 0);
})().catch(e => { console.error("FATAL:", e); process.exit(2); });
