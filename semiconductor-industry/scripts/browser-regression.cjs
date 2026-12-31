/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # playwright-core 所在处（shot/node_modules 仅有 puppeteer）
     node scripts/browser-regression.cjs           # 端口默认 8103，可 SEMI_TEST_PORT=8110 覆盖
     SEMI_FULLPAGE=1 node scripts/browser-regression.cjs   # 截图改用 fullPage 模式（第 5 轮新增；默认关，视口截图行为不变）
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 7 页；
     · 断言控制台/页面错误 0（外部 Google Fonts 加载失败除外，单独计数）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · timeline：141 卡片、时代/轨道/类型筛选、搜索、重置、全局年序、
       DOM id 唯一性（同年同轨碰撞已编号）、2026-10-16/2026-11 新事件在位；
     · industry：6 环节交互图、材料面板（SMEE/HOYA/AGC/675 亿）、设备面板、
       应用面板（第 4 轮新增：国产算力生态注脚/华为档案直链/昇腾来源）、
       节点键盘操作（Enter/Space 切换环节，第 4 轮新增）、
       移动应用面板点击（第 5 轮新增，r4 建议 6 缺口）、
       3 商业模式、6 阶段演进叙事、数据条；
     · companies：39 卡片（含 SMEE 建档）、地区/模式筛选、搜索、
       华为巴龙基带产品线断言（第 5 轮新增，双源补强后在位验证）；
     · technology：14 专题+第 2 轮新增+第 4 轮 HBM4E 里程碑；
     · glossary：63 条、搜索、分组筛选；sources：6 组、242 条、新增来源锚点
       （第 5 轮 +huawei-balong-5000，计数断言 241→242 同步）；
     · index：统计/四入口/精选里程碑锚点格式；移动端导航开合；
     · 页脚更新时间（#footer-updated）与 meta.js 一致；
     · 截图按项目惯例存 research/shots/（<名称>-<desktop|mobile>.png）。
   本站无位图（全部原创 SVG/CSS 图形），故无图像加载断言。
   自带 HTTP 服务（端口 8103，可 SEMI_TEST_PORT 覆盖），结束时确保关闭服务与浏览器、无残留进程。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn } = require("child_process");

/* ---------- playwright-core 解析（多路径回退） ---------- */
function loadPlaywright() {
  const candidates = [
    "playwright-core",
    "/tmp/opencode/node_modules/playwright-core",
    "/tmp/opencode/shot/node_modules/playwright-core",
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
const PORT = Number(process.env.SEMI_TEST_PORT || 8103);
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "research", "shots");
/* fullPage 截图模式（第 5 轮，r4 建议 6）：SEMI_FULLPAGE=1 时全部常规截图改为整页，
   默认关闭（视口截图，产物字节与既往轮次一致）；timeline-mobile 保留显式视口截图。 */
const FULLPAGE = process.env.SEMI_FULLPAGE === "1";
async function shot(page, name) {
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: FULLPAGE });
}

const PAGES = [
  "index.html", "timeline.html", "companies.html", "technology.html",
  "industry.html", "glossary.html", "sources.html"
];

/* 外部字体（Google Fonts）在离线/受限网络下加载失败不算站点错误，单独计数 */
const FONT_RE = /fonts\.(googleapis|gstatic)\.com/;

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
  }, 300000);

  let browser = null;
  const errors = [];      // 站点 JS/控制台错误（硬性 0）
  const fontErrors = [];  // 外部字体加载失败（仅记录）
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪");
    browser = await chromium.launch({ args: ["--no-sandbox"] }).catch(async (e) => {
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport) {
      const ctx = await browser.newContext({ viewport });
      const page = await ctx.newPage();
      page.on("console", m => {
        if (m.type() !== "error") return;
        const txt = m.text();
        if (FONT_RE.test(txt)) fontErrors.push(page.url() + " :: " + txt.slice(0, 120));
        else errors.push(page.url() + " :: " + txt);
      });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    /* 打开页面：本站脚本均为 body 末尾同步脚本，domcontentloaded 即完成渲染 */
    async function goto(page, u) {
      const resp = await page.goto(BASE + "/" + u, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(e => null);
      await page.waitForTimeout(350);
      return resp;
    }
    async function bodyHas(page, ...strs) {
      const txt = await page.locator("body").textContent();
      return strs.every(s => txt.includes(s));
    }
    /* 时间轴卡片年份序列（DOM 顺序） */
    async function tlYears(page) {
      return await page.evaluate(() =>
        Array.from(document.querySelectorAll("#tl-list .tl-event .tl-year"))
          .map(el => parseInt((el.textContent || "").match(/\d{4}/)?.[0] || "0", 10)));
    }
    async function tlIdUniqueness(page) {
      return await page.evaluate(() => {
        const ids = Array.from(document.querySelectorAll("#tl-list .tl-event")).map(el => el.id);
        return ids.length === new Set(ids).size;
      });
    }

    /* ---------- 桌面视口：7 页遍历（可达 + 溢出 + 页脚） ---------- */
    console.log("桌面 1280×900 · 7 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await goto(dpage, u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      const fu = await dpage.locator("#footer-updated").textContent();
      ok("页脚更新时间=2026-12-31 " + u, fu.trim() === "2026-12-31", fu);
    }

    /* ---------- 桌面：timeline 交互与第 2—3 轮内容断言 ---------- */
    console.log("timeline.html 交互:");
    await goto(dpage, "timeline.html");
    const eraBtns = await dpage.locator('#f-era .fbtn').count();
    ok("时代按钮已生成（1 全部 + 8 时代）", eraBtns === 9, "got " + eraBtns);
    const trackBtns = await dpage.locator('#f-track .fbtn').count();
    ok("轨道按钮已生成（1 全部 + 12 轨道）", trackBtns === 13, "got " + trackBtns);
    const tyBtns = await dpage.locator('#f-ty .fbtn').count();
    ok("类型按钮已生成（1 全部 + 4 类型）", tyBtns === 5, "got " + tyBtns);
    let evtAll = await dpage.locator("#tl-list .tl-event").count();
    ok("时间轴卡片 141 张", evtAll === 141, "got " + evtAll);
    ok("计数文案「共 141 条」", (await dpage.locator("#tl-count").textContent()).includes("共 141 条"));
    ok("DOM id 全局唯一（同年同轨已编号）", await tlIdUniqueness(dpage));
    const years = await tlYears(dpage);
    let sorted = true;
    for (let i = 1; i < years.length; i++) if (years[i] < years[i - 1]) { sorted = false; break; }
    ok("卡片全局按年份升序（时代带内稳定排序）", sorted,
      years.findIndex((y, i) => i > 0 && y < years[i - 1]) >= 0 ? "首个逆序@" + years.findIndex((y, i) => i > 0 && y < years[i - 1]) : "");
    ok("2026-10-16 新事件在位（海外厂群/3nm 认定）", await bodyHas(dpage, "海外厂群落地", "熊本二厂获 3nm 认定", "2026-10-16"));
    ok("2026-11 SMEE 进博会事件在位（SSC800/SSB800,公司自报口径）", await bodyHas(dpage, "SSC800/SSB800 模型", "公司自报口径"));
    ok("2026-12-27 HBM4E 事件在位", await bodyHas(dpage, "HBM4E 量产"));
    ok("2026-05-29 HBM4E 跟进事件在位（三星样品/美光 2027）", await bodyHas(dpage, "HBM4E 跟进", "业界首套", "2027 日历年量产"));
    ok("2026-08-20 A16 进展事件在位（台媒口径标注）", await bodyHas(dpage, "A16 完成开发与验证", "非 TSMC 官方公告"));
    /* 时代筛选：2020 年代（era index 7） */
    await dpage.locator('#f-era .fbtn[data-value="7"]').click();
    await dpage.waitForTimeout(200);
    const eraEvents = await dpage.locator("#tl-list .tl-event").count();
    const eraYears = await tlYears(dpage);
    ok("时代筛选（2020 年代）：子集 < 全部且全部 ≥2020",
      eraEvents > 0 && eraEvents < evtAll && eraYears.every(y => y >= 2020),
      "n=" + eraEvents + " minY=" + Math.min.apply(null, eraYears));
    /* 轨道筛选：HBM */
    await dpage.locator('#f-era .fbtn[data-value="all"]').click();
    await dpage.locator('#f-track .fbtn[data-value="hbm"]').click();
    await dpage.waitForTimeout(200);
    const hbmEvents = await dpage.locator("#tl-list .tl-event").count();
    const hbmHasTag = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("#tl-list .tl-event .tl-meta")).every(m => m.textContent.includes("HBM")));
    ok("轨道筛选（HBM）：子集非空且均带 HBM 标签", hbmEvents > 0 && hbmEvents < evtAll && hbmHasTag, "n=" + hbmEvents);
    /* 搜索 */
    await dpage.locator('#f-track .fbtn[data-value="all"]').click();
    await dpage.locator("#f-q").fill("HBM4");
    await dpage.waitForTimeout(200);
    const searchN = await dpage.locator("#tl-list .tl-event").count();
    const searchHit = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("#tl-list .tl-event")).every(c => c.textContent.includes("HBM4")));
    ok("搜索 HBM4：非空、子集、均含关键词", searchN > 0 && searchN < evtAll && searchHit, "n=" + searchN);
    /* 重置 */
    await dpage.locator("#f-reset").click();
    await dpage.waitForTimeout(200);
    ok("重置恢复 141 张", (await dpage.locator("#tl-list .tl-event").count()) === 141);
    /* 首页精选里程碑锚点(timeline.html#ev-年-轨道)在时间轴页可解析 */
    for (const pick of ["ev-1947-transistor", "ev-1958-ic", "ev-1971-cpu", "ev-1987-ind", "ev-2022-node", "ev-2025-ind"]) {
      ok("首页精选锚点可解析 #" + pick, (await dpage.locator("#tl-list #" + pick).count()) === 1);
    }
    /* 截图：整页 + 2026 段 */
    await shot(dpage, "timeline-desktop.png");
    await dpage.locator(".tl-event", { hasText: "海外厂群落地" }).scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await shot(dpage, "timeline-2026-desktop.png");

    /* ---------- 桌面：industry 交互图与材料/设备面板 ---------- */
    console.log("industry.html 交互:");
    await goto(dpage, "industry.html");
    ok("产业链节点 6 个", (await dpage.locator(".chain-node").count()) === 6);
    ok("默认选中材料环节", await dpage.locator('.chain-node[data-stage="materials"]').evaluate(el => el.classList.contains("on")));
    ok("材料面板：675 亿美元市场（SEMI 口径）", await bodyHas(dpage, "675 亿美元"));
    ok("材料面板：日本份额口径并列（约 53% / 50%–80%）", await bodyHas(dpage, "约 53%", "50%–80%"));
    ok("材料面板：EUV Blank 两家（HOYA/AGC）", await bodyHas(dpage, "HOYA", "AGC"));
    await dpage.locator('.chain-node[data-stage="equipment"]').click();
    await dpage.waitForTimeout(200);
    ok("设备面板：SMEE 在位（先进封装系列化量产）", await bodyHas(dpage, "上海微电子", "先进封装光刻机"));
    ok("设备面板：SMEE 档案链接在位", (await dpage.locator('#chain-panel a[href="companies.html#co-smee"]').count()) === 1);
    ok("设备面板：前道浸没式/EUV 无官方量产披露（边界明示）", await bodyHas(dpage, "无官方量产披露"));
    ok("设备面板：实体清单来源在位", await bodyHas(dpage, "BIS"));
    /* 应用面板：第 4 轮国产算力生态注脚 */
    await dpage.locator('.chain-node[data-stage="apps"]').click();
    await dpage.waitForTimeout(200);
    ok("应用面板：国产算力生态注脚在位（昇腾 910/路线图/20 万颗证词）",
      await bodyHas(dpage, "国产算力生态", "昇腾 910 系列", "950/960/970 路线图", "不超过 20 万颗"));
    ok("应用面板：华为档案直链在位", (await dpage.locator('#chain-panel a[href="companies.html#co-huawei"]').count()) === 1);
    ok("应用面板：昇腾来源链接在位（路透路线图）", (await dpage.locator('#chain-panel a[href="sources.html#reuters-huawei-roadmap"]').count()) === 1);
    await dpage.locator("#chain-panel").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await shot(dpage, "industry-apps-desktop.png");
    /* 产业链节点键盘操作（第 4 轮，r3 建议 5）：Enter 与 Space 均可切换环节 */
    await dpage.locator('.chain-node[data-stage="materials"]').focus();
    await dpage.keyboard.press("Enter");
    await dpage.waitForTimeout(200);
    ok("键盘 Enter 切换环节（材料面板 675 亿）", await bodyHas(dpage, "675 亿美元"));
    await dpage.locator('.chain-node[data-stage="apps"]').focus();
    await dpage.keyboard.press(" ");
    await dpage.waitForTimeout(200);
    ok("键盘 Space 切换环节（应用面板注脚）", await bodyHas(dpage, "国产算力生态"));
    await dpage.locator('.chain-node[data-stage="materials"]').click();
    await dpage.waitForTimeout(200);
    await dpage.locator("#chain-panel").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await shot(dpage, "industry-materials-desktop.png");
    ok("商业模式卡片 3 张（IDM/Fabless/Foundry）", (await dpage.locator("#model-grid .model-card").count()) === 3);
    ok("演进叙事 6 阶段", (await dpage.locator("#era-narrative .era-item").count()) === 6);
    ok("数据条 6 项", (await dpage.locator("#stat-strip > div").count()) === 6);
    ok("演进叙事含台积电海外厂（2025– 段）", await bodyHas(dpage, "海外厂相继进入量产与扩产"));
    await shot(dpage, "industry-desktop.png");

    /* ---------- 桌面：companies 筛选与搜索 ---------- */
    console.log("companies.html 交互:");
    await goto(dpage, "companies.html");
    let coAll = await dpage.locator("#co-grid .co-card").count();
    ok("企业卡片 39 张", coAll === 39, "got " + coAll);
    ok("SMEE 档案在位（#co-smee,建档批次 companies-6）", (await dpage.locator("#co-grid #co-smee").count()) === 1);
    const smeeTxt = await dpage.locator("#co-smee").textContent();
    ok("SMEE 档案：自报口径与边界在位", smeeTxt.includes("公司自报") && smeeTxt.includes("无官方量产披露"));
    /* 华为档案：巴龙基带产品线（第 5 轮双源补强：wiki-hisilicon 原文 + 华为官方新闻稿 2019-01-24） */
    const huaweiTxt = await dpage.locator("#co-huawei").textContent();
    ok("华为档案：巴龙基带系列产品线在位（700→6000/Balong 5000 全球首款 7nm 5G 多模基带）",
      huaweiTxt.includes("巴龙(Balong)基带系列") && huaweiTxt.includes("全球首款 7nm 5G 多模基带"));
    await dpage.locator('#f-region .fbtn[data-value="中国大陆"]').click();
    await dpage.waitForTimeout(200);
    const coCn = await dpage.locator("#co-grid .co-card").count();
    ok("地区筛选（中国大陆）：子集非空", coCn > 0 && coCn < coAll, "n=" + coCn);
    await dpage.locator('#f-region .fbtn[data-value="all"]').click();
    await dpage.locator("#f-q").fill("ASML");
    await dpage.waitForTimeout(200);
    ok("搜索 ASML：ASML 档案在结果中", (await dpage.locator("#co-grid #co-asml").count()) === 1);
    await dpage.locator("#f-reset").click();
    await dpage.waitForTimeout(200);
    ok("重置恢复 39 张", (await dpage.locator("#co-grid .co-card").count()) === 39);
    await shot(dpage, "companies-desktop.png");
    /* 内容截图（r4 建议 3 模式）：华为卡片在折叠线下，巴龙产品线段专属截图 */
    await dpage.locator("#co-huawei").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await shot(dpage, "companies-huawei-desktop.png");

    /* ---------- 桌面：technology 专题 ---------- */
    console.log("technology.html:");
    await goto(dpage, "technology.html");
    ok("专题 14 个", (await dpage.locator("#tech-main .tech-section").count()) === 14);
    ok("目录链接 14 个", (await dpage.locator("#tech-toc a").count()) === 14);
    ok("材料与晶圆专题：EUV 掩模 Blank 段在位（第 2 轮新增）", await bodyHas(dpage, "EUV 掩模 Blank"));
    ok("材料与晶圆专题：SEMI 出货/市场数据在位", await bodyHas(dpage, "675 亿"));
    /* HBM 专题里程碑：第 4 轮与时间轴对齐（三星样品/美光 2027 计划/SK hynix 早期量产） */
    const hbmSec = dpage.locator("#tech-hbm");
    ok("HBM 专题：三星 HBM4E 样品里程碑在位（2026-05,公司口径）",
      (await hbmSec.locator(".tech-ms li", { hasText: "三星宣布出货「业界首套」12 层 HBM4E 样品" }).count()) === 1);
    ok("HBM 专题：美光 HBM4E 2027 计划里程碑在位（FY26Q3 财报口径）",
      (await hbmSec.locator(".tech-ms li", { hasText: "预计 2027 日历年量产" }).count()) === 1);
    ok("HBM 专题：SK hynix HBM4E 早期量产里程碑在位（2026-12,公司口径）",
      (await hbmSec.locator(".tech-ms li", { hasText: "HBM4E 早期量产:SK hynix 完成开发并开始量产" }).count()) === 1);
    ok("HBM 专题：HBM4E 三社口径并列表述在位（原理段）", await bodyHas(dpage, "三社「样品/量产」起点口径并列"));
    await shot(dpage, "technology-desktop.png");
    await dpage.locator("#tech-hbm").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await shot(dpage, "technology-hbm-desktop.png");

    /* ---------- 桌面：glossary 搜索与分组 ---------- */
    console.log("glossary.html 交互:");
    await goto(dpage, "glossary.html");
    ok("计数文案「共 63 条」", (await dpage.locator("#gl-count").textContent()).includes("共 63 条"));
    const glItemsAll = await dpage.locator("#gl-list .src-item").count();
    ok("术语条目 63 条", glItemsAll === 63, "got " + glItemsAll);
    await dpage.locator("#gl-q").fill("光刻胶");
    await dpage.waitForTimeout(200);
    const glHit = await dpage.locator("#gl-list .src-item").count();
    ok("搜索「光刻胶」：非空子集且含该术语", glHit > 0 && glHit < glItemsAll && (await bodyHas(dpage, "光刻胶")));
    await dpage.locator("#gl-q").fill("");
    await dpage.locator("#gl-groups .fbtn").nth(1).click();
    await dpage.waitForTimeout(200);
    const glGroup = await dpage.locator("#gl-list .src-item").count();
    ok("分组筛选：子集非空", glGroup > 0 && glGroup < glItemsAll, "n=" + glGroup);
    await dpage.locator("#gl-groups .fbtn[data-g='all']").click();
    await dpage.locator("#gl-q").fill("光刻胶");
    await dpage.waitForTimeout(200);
    await shot(dpage, "glossary-search-desktop.png");
    await dpage.locator("#gl-q").fill("");
    await dpage.waitForTimeout(150);
    await shot(dpage, "glossary-desktop.png");

    /* ---------- 桌面：sources 分组与新增来源 ---------- */
    console.log("sources.html:");
    await goto(dpage, "sources.html");
    const grpIds = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("#src-list .src-group")).map(s => s.id));
    ok("来源 6 组（official/museum/std/policy/wiki/media）",
      JSON.stringify(grpIds) === JSON.stringify(["grp-official", "grp-museum", "grp-std", "grp-policy", "grp-wiki", "grp-media"]),
      grpIds.join(","));
    const srcItems = await dpage.locator("#src-list .src-item").count();
    ok("来源 242 条", srcItems === 242, "got " + srcItems);
    const groupSums = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("#src-list .sg-desc"))
        .map(p => { const mm = (p.textContent || "").match(/\((\d+)\s*条\)/); return mm ? +mm[1] : 0; })
        .reduce((a, b) => a + b, 0));
    ok("各组「N 条」合计 = 242", groupSums === 242, "sum=" + groupSums);
    for (const id of ["smee-history", "bis-smee-2022", "trendforce-smee", "people-smee-2016", "semi-materials-2024", "spie-euv-blank", "eetimes-jp-jasm2", "samsung-hbm4e-pr", "reuters-samsung-hbm4e", "micron-fq326", "chosunbiz-a16-2026", "tsmc-a16-hpc", "huawei-balong-5000"]) {
      ok("新增来源锚点在位 #" + id, (await dpage.locator("#src-list #" + id).count()) === 1);
    }
    /* 第 5 轮新增来源 used 字段在位（巴龙 5000 官方发布，公司口径） */
    const balongSrcTxt = await dpage.locator("#huawei-balong-5000").textContent();
    ok("来源 huawei-balong-5000：used 字段在位（2019-01-24 正式发布/首款 SA·NSA）",
      balongSrcTxt.includes("Balong 5000") && balongSrcTxt.includes("2019-01-24") && balongSrcTxt.includes("SA/NSA"));
    await shot(dpage, "sources-desktop.png");

    /* ---------- 桌面：index 首页 ---------- */
    console.log("index.html:");
    await goto(dpage, "index.html");
    ok("首页统计 5 项", (await dpage.locator("#home-stats > div").count()) === 5);
    ok("首页四入口 4 卡", (await dpage.locator("#home-features .card").count()) === 4);
    const pickHrefs = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("#home-picks a")).map(a => a.getAttribute("href")));
    ok("精选里程碑 6 条", pickHrefs.length === 6, "got " + pickHrefs.length);
    ok("精选锚点格式正确（timeline.html#ev-年-轨道）",
      pickHrefs.every(h => /^timeline\.html#ev-\d{4}-[a-z]+$/.test(h)), pickHrefs.join(","));
    ok("首页事件数文案 141", (await dpage.locator("#home-stats").textContent()).includes("141"));
    await shot(dpage, "index-desktop.png");
    await dctx.close();

    /* ---------- 移动视口：7 页遍历 + 导航开合 ---------- */
    console.log("移动 390×844 · 7 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await goto(mpage, u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
    }
    await goto(mpage, "index.html");
    await mpage.locator(".nav-toggle").click();
    await mpage.waitForTimeout(250);
    ok("移动菜单可展开（nav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.getElementById("nav-links"), t = document.querySelector(".nav-toggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    await shot(mpage, "index-mobile.png");
    await mpage.locator(".nav-toggle").click();
    ok("移动菜单可收起", await mpage.evaluate(() => !document.getElementById("nav-links").classList.contains("open")));

    /* 移动端关键交互复验 */
    await goto(mpage, "timeline.html");
    await mpage.locator("#f-q").fill("HBM4");
    await mpage.waitForTimeout(200);
    ok("移动时间轴搜索可用", (await mpage.locator("#tl-list .tl-event").count()) > 0);
    await mpage.locator("#f-reset").click();
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "timeline-mobile.png"), fullPage: false });

    await goto(mpage, "industry.html");
    await mpage.locator('.chain-node[data-stage="materials"]').click();
    await mpage.waitForTimeout(200);
    ok("移动材料面板可交互", await bodyHas(mpage, "675 亿美元"));
    await mpage.locator("#chain-panel").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(200);
    await shot(mpage, "industry-mobile.png");
    /* 移动应用面板点击（第 5 轮，r4 建议 6 缺口） */
    await mpage.locator('.chain-node[data-stage="apps"]').click();
    await mpage.waitForTimeout(200);
    ok("移动应用面板可交互（国产算力生态注脚）", await bodyHas(mpage, "国产算力生态"));
    await mpage.locator("#chain-panel").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(200);
    await shot(mpage, "industry-apps-mobile.png");

    await goto(mpage, "glossary.html");
    await mpage.locator("#gl-q").fill("光刻胶");
    await mpage.waitForTimeout(200);
    await shot(mpage, "glossary-mobile.png");

    await goto(mpage, "companies.html");
    await shot(mpage, "companies-mobile.png");
    await goto(mpage, "technology.html");
    await shot(mpage, "technology-mobile.png");
    await goto(mpage, "sources.html");
    await shot(mpage, "sources-mobile.png");
    await mctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => {});
    server.kill("SIGKILL");
  }

  console.log("\n站点控制台/页面错误: " + errors.length + "（外部字体加载失败另计 " + fontErrors.length + " 条，不计入）");
  errors.forEach(e => console.error("  ERR " + e));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();
