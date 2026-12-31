/* ==========================================================================
   scripts/browser-regression.cjs — 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # 或 /tmp/opencode/shot/node_modules
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑；对应第 2 轮报告建议 1）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 15 页；
     · 断言控制台/页面错误 0（本站无外部资源，零容忍）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 首页：演进长河 13 节点（窄屏 .river 可横滚、提示可见、可滚到末节点）、
       四卷卡片、8 事件卡、4 模拟入口、页脚年份、当前页 aria-current；
     · 来源页：JS 渲染 238 条（与 data/sources.json 一致）、7 分组、3 图像署名；
     · 大事件页：8 卡、类型/区域筛选计数（与 data/events.json 一致）、
       传导链实验室（8 事件、节点点击、自动高亮周期结束后详情稳定）、
       回撤条形图 4 条；
     · 脚注：13 个带 fnlist 页面引注全部可解析、脚注环闭环（无孤儿脚注）、
       <ol start> 与最小脚注号一致、脚注以 list-item/decimal 渲染（本环境
       headless shell 不暴露 counter-reset/marker 计算值，显示编号对齐以
       属性一致性+截图人工复核兜底）；第 4 轮起全站脚注跨页唯一（r5 顺延后 fn1–fn162）；
     · 模拟：撮合（下单/统计/重置）、复利（60,225.75 精确值/改参数重算）、
       总回报（模式切换图例）、传导链；
     · 移动端：导航抽屉开合、.table-wrap 内部横滚（overflow-x 可滚 + scrollLeft
       实际可动）、宽表横滑提示可见、懒加载历史图像滚动后加载完成；
     · 8 个事件详情页：可达、传导链节点数与 sims.js TRANSMISSION 一致、
       h1/来源在位；第 4 轮起另断言「关键事实」块 sup 引注与全页脚注环；
      · 第 5 轮起另断言：gfc 页多德-弗兰克行引注 fn157、black-monday fn133
        note 载明 Brady 原文口径、全站脚注 fn1–fn162 连续无空洞且跨页唯一；
     · 截图按实验室惯例存 research/shots/（<名称>-<desktop|mobile>.png）。
   自带 HTTP 服务（端口 8104，可经 FIN_REG_PORT 自避让），结束时确保关闭
   服务与浏览器、无残留进程。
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
/* 测试端口：任务书指定 8104（8102/8084 为他人常驻服务，严禁占用）；
   如被占用可用 FIN_REG_PORT 环境变量自避让（accelerator r4 先例） */
const PORT = parseInt(process.env.FIN_REG_PORT || "8104", 10);
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "research", "shots");

const PAGES = [
  "index.html",
  "pages/basics.html", "pages/market.html", "pages/evolution.html",
  "pages/china.html", "pages/events.html", "pages/sources.html",
  "pages/events/south-sea-1720.html", "pages/events/crash-1929.html",
  "pages/events/breton-woods.html", "pages/events/black-monday-1987.html",
  "pages/events/asian-crisis-1997.html", "pages/events/dotcom-2000.html",
  "pages/events/gfc-2008.html", "pages/events/pandemic-2020.html"
];
/* 带脚注环的页面（第 4 轮起：8 个事件详情页不再豁免——关键事实块与正文均带
   sup 引注；第 5 轮 gfc 段新增 fn157、pandemic 段顺延 fn158–162 后，
   全站 fn1–fn162 跨页唯一） */
const FN_PAGES = ["pages/basics.html", "pages/market.html", "pages/evolution.html",
  "pages/china.html", "pages/events.html",
  "pages/events/south-sea-1720.html", "pages/events/crash-1929.html",
  "pages/events/breton-woods.html", "pages/events/black-monday-1987.html",
  "pages/events/asian-crisis-1997.html", "pages/events/dotcom-2000.html",
  "pages/events/gfc-2008.html", "pages/events/pandemic-2020.html"];
/* 各事件页传导链节点数（与 assets/js/sims.js TRANSMISSION 一致） */
const TX_NODES = {
  "south-sea-1720": 7, "crash-1929": 7, "breton-woods": 7, "black-monday-1987": 6,
  "asian-crisis-1997": 7, "dotcom-2000": 6, "gfc-2008": 7, "pandemic-2020": 6
};

/* 数据层期望值（从数据文件读取，保证与渲染一致） */
const SOURCES = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "sources.json"), "utf8"));
const EVENTS = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "events.json"), "utf8"));
const N_SRC = SOURCES.sources.length;
const N_IMG = (SOURCES.images || []).length;
const N_EVT = EVENTS.events.length;
const N_CRASH = EVENTS.events.filter(e => (e.types || []).includes("股灾")).length;
const N_US = EVENTS.events.filter(e => e.region === "美国").length;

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
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  /* 硬超时保险：任何异常都确保服务与浏览器退出 */
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { server.kill("SIGKILL"); } catch (e) { /* ignore */ }
    process.exit(2);
  }, 420000);

  let browser = null;
  const errors = [];      // 站点 JS/控制台错误（硬性 0；本站无外部资源）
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
      page.setDefaultTimeout(8000); /* 断言失败快速失败，不拖满 30s */
      page.on("console", m => { if (m.type() === "error") errors.push(page.url() + " :: " + m.text().slice(0, 160)); });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    async function goto(page, u) {
      const resp = await page.goto(BASE + "/" + u, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(e => null);
      if (!resp || !resp.ok()) console.error("  !! goto 非 200：" + u + (resp ? " HTTP " + resp.status() : " goto 异常"));
      await page.waitForTimeout(300);
      return resp;
    }
    async function bodyHas(page, ...strs) {
      const txt = await page.locator("body").textContent();
      return strs.every(s => txt.includes(s));
    }
    /* 脚注环与编号（浏览器侧）：引注可解析 + ol start + counter-reset 生效 */
    async function fnCheck(page, label) {
      const r = await page.evaluate(() => {
        const cites = Array.from(document.querySelectorAll('a[href^="#fn"]'));
        const unresolved = cites.filter(a => !document.querySelector(a.getAttribute("href"))).map(a => a.getAttribute("href"));
        const lis = Array.from(document.querySelectorAll('#fnlist li[id^="fn"]'));
        const ids = lis.map(li => parseInt(li.id.slice(2), 10));
        const ol = document.querySelector("#fnlist ol");
        return {
          nCite: cites.length, unresolved,
          citeHrefs: cites.map(a => a.getAttribute("href")),
          min: ids.length ? Math.min.apply(null, ids) : null,
          max: ids.length ? Math.max.apply(null, ids) : null,
          nList: ids.length,
          start: ol ? ol.getAttribute("start") : null,
          counterReset: ol ? (getComputedStyle(ol).counterReset || "") : ""
        };
      });
      ok(label + "：脚注引注全部可解析（" + r.nCite + " 处）", r.unresolved.length === 0, r.unresolved.join(","));
      ok(label + "：fnlist " + r.nList + " 条（fn" + r.min + "–fn" + r.max + "）", r.nList > 0);
      /* 第 4 轮新增：脚注环闭环——fnlist 每条都须被正文引注（无孤儿脚注）；
         悬空引注已由上一条"可解析"断言覆盖 */
      const citedSet = new Set(r.citeHrefs);
      const orphans = [];
      for (let n = r.min; n <= r.max; n++) if (!citedSet.has("#fn" + n)) orphans.push("#fn" + n);
      ok(label + "：脚注环闭环（无孤儿脚注）", orphans.length === 0, orphans.join(","));
      /* 第 4 轮新增：正文引注显示编号 == fn 编号。教训：本轮全局重编号后
         曾出现 91 处 sup 显示编号仍为旧号（ol start 属性断言无法暴露），
         此处按字节级比对封死该类漂移。 */
      const displayBad = await page.evaluate(() =>
        Array.from(document.querySelectorAll('sup.fn a[href^="#fn"]'))
          .filter(a => a.textContent !== "[" + a.getAttribute("href").slice(3) + "]")
          .map(a => a.getAttribute("href")).slice(0, 5));
      ok(label + "：引注显示编号与 fn 编号一致", displayBad.length === 0, displayBad.join(","));
      const expectStart = r.min; // 最小脚注号即显示起始号
      const startAttrOk = r.start === null ? expectStart === 1 : parseInt(r.start, 10) === expectStart;
      ok(label + "：<ol start> 与最小脚注号一致（start=" + r.start + "）", startAttrOk);
      /* 显示编号对齐的浏览器侧证据。注：本环境 chromium headless shell 的
         computed counter-reset 恒为 none、::-webkit-marker content 为 normal
         （start 机制不经 computed style 暴露），故退而求其次：
         断言 ol 以 list-item/decimal 渲染（编号未被样式抑制，显示序号
         即来自 ol 计数器 + start 属性）+ 上方 start 属性一致性 + 截图人工复核。 */
      const liStyle = await page.evaluate(() => {
        const li = document.querySelector('#fnlist li[id^="fn"]');
        if (!li) return null;
        const cs = getComputedStyle(li);
        return { display: cs.display, listStyleType: cs.listStyleType };
      });
      ok(label + "：脚注以 list-item/decimal 渲染（编号机制未被抑制）",
        liStyle && liStyle.display === "list-item" && liStyle.listStyleType === "decimal",
        liStyle ? liStyle.display + "/" + liStyle.listStyleType : "无 li");
    }

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900 · 15 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await goto(dpage, u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
    }

    /* ---------- 桌面：首页 ---------- */
    console.log("index.html:");
    await goto(dpage, "index.html");
    ok("演进长河 13 节点", (await dpage.locator(".river-node").count()) === 13,
      "got " + (await dpage.locator(".river-node").count()));
    ok("长河提示「横向滚动 · 点击进入」可见", await dpage.locator(".river-hint").isVisible());
    ok("四卷卡片 4 张", (await dpage.locator(".tracks .track").count()) === 4);
    ok("事件卡 8 张", (await dpage.locator(".event-grid .event-card").count()) === 8);
    ok("互动实验入口 4 个", (await dpage.locator(".grid-2 .track").count()) === 4);
    /* 页脚年份为动态机制（main.js 将 [data-year] 置为当前年）——期望值从
       系统时钟独立推导，勿硬编码年份（r5 跨年径正：2027-01-01 起 2026 失效） */
    ok("页脚年份 = 当前年（动态 data-year 机制）",
      (await dpage.locator(".footer-bottom").textContent()).includes(String(new Date().getFullYear())));
    ok("当前页 aria-current=首页", await dpage.locator('.nav-links a[aria-current="page"]').textContent().then(t => t.includes("首页")));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "index-desktop.png") });

    /* ---------- 桌面：来源页（JS 渲染计数） ---------- */
    console.log("sources.html:");
    await goto(dpage, "pages/sources.html");
    await dpage.waitForSelector("#sources-list .source-list li", { timeout: 8000 });
    const srcN = await dpage.locator("#sources-list .source-list li").count();
    ok("来源渲染 " + N_SRC + " 条（与 sources.json 一致）", srcN === N_SRC, "got " + srcN);
    ok("计数文案 = " + N_SRC, (await dpage.locator("#source-count").textContent()).trim() === String(N_SRC));
    ok("来源分组 7 组", (await dpage.locator("#sources-list .source-group").count()) === 7);
    ok("图像署名 " + N_IMG + " 张", (await dpage.locator("#images-list .source-list li").count()) === N_IMG);
    ok("来源条目含一手/权威二手类型标签", await dpage.locator("#sources-list .s-type.primary").count() > 0
      && (await dpage.locator("#sources-list .s-type.secondary").count()) > 0);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "sources-desktop.png") });

    /* ---------- 桌面：大事件页（筛选 + 传导链 + 回撤图） ---------- */
    console.log("events.html:");
    await goto(dpage, "pages/events.html");
    await dpage.waitForSelector("#event-timeline .event-card", { timeout: 8000 });
    ok("事件卡 " + N_EVT + " 张", (await dpage.locator("#event-timeline .event-card").count()) === N_EVT);
    ok("计数文案「共 " + N_EVT + " 件」", (await dpage.locator("#filter-count").textContent()).includes("共 " + N_EVT + " 件"));
    ok("类型 chips：全部 + " + EVENTS.types.length + " 类",
      (await dpage.locator("#filter-types .chip").count()) === EVENTS.types.length + 1);
    ok("区域 chips：全部 + " + EVENTS.regions.length + " 区",
      (await dpage.locator("#filter-regions .chip").count()) === EVENTS.regions.length + 1);
    await dpage.locator('#filter-types .chip', { hasText: "股灾" }).first().click();
    await dpage.waitForTimeout(250);
    const crashN = await dpage.locator("#event-timeline .event-card").count();
    ok("筛选「股灾」→ " + N_CRASH + " 件", crashN === N_CRASH, "got " + crashN);
    ok("筛选计数文案同步", (await dpage.locator("#filter-count").textContent()).includes("共 " + N_CRASH + " 件"));
    await dpage.locator('#filter-types .chip', { hasText: "全部" }).first().click();
    await dpage.locator('#filter-regions .chip', { hasText: "美国" }).first().click();
    await dpage.waitForTimeout(250);
    ok("筛选「区域=美国」→ " + N_US + " 件", (await dpage.locator("#event-timeline .event-card").count()) === N_US);
    await dpage.locator('#filter-regions .chip', { hasText: "全部" }).first().click();
    await dpage.waitForTimeout(250);
    ok("重置恢复 " + N_EVT + " 件", (await dpage.locator("#event-timeline .event-card").count()) === N_EVT);
    /* 传导链实验室：默认南海泡沫 7 环节；自动高亮周期约 7×1.4s，等其结束后详情稳定 */
    ok("传导链事件选择 8 项", (await dpage.locator("#tx-select option").count()) === 8);
    ok("默认链路 7 环节（南海泡沫）", (await dpage.locator("#tx-chain .chain-node").count()) === 7);
    await dpage.waitForTimeout(10100); /* 等自动高亮周期（7×1.4s≈9.8s）彻底结束，避免详情被周期覆写 */
    await dpage.locator("#tx-chain .chain-node").nth(2).click();
    await dpage.waitForTimeout(150);
    ok("点击环节 3 → 详情切换", (await dpage.locator("#tx-detail").textContent()).includes("环节 3"));
    await dpage.locator("#tx-select").selectOption("gfc-2008");
    await dpage.waitForTimeout(250);
    ok("切换 gfc-2008 → 链路 7 环节", (await dpage.locator("#tx-chain .chain-node").count()) === 7);
    ok("回撤条形图渲染（4 条）", (await dpage.locator("#drawdown-chart svg").count()) === 1
      && (await bodyHas(dpage, "1929–32 道指", "2020 标普500")));
    await fnCheck(dpage, "events.html");
    await dpage.locator("#sim-transmission").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "events-transmission-desktop.png") });

    /* ---------- 桌面：卷一（复利模拟） ---------- */
    console.log("basics.html:");
    await goto(dpage, "pages/basics.html");
    ok("子页导航高亮（金融基础 aria-current）",
      await dpage.locator('.nav-links a[aria-current="page"]').textContent().then(t => t.includes("金融基础")));
    ok("复利图表 SVG 渲染", (await dpage.locator("#cp-chart svg").count()) === 1);
    const cpOut0 = (await dpage.locator("#cp-out").textContent()).replace(/[^\d.]/g, "");
    ok("默认参数复利终值 60,225.75（1 万×6%×30 年按月）", cpOut0.includes("60225.75"), cpOut0.slice(0, 80));
    ok("72 法则输出在位", await bodyHas(dpage, "72 法则"));
    await dpage.fill("#cp-y", "40");
    await dpage.waitForTimeout(200);
    const cpOut1 = (await dpage.locator("#cp-out").textContent()).replace(/[^\d.]/g, "");
    ok("改年数 40 → 终值重算且大于 30 年值", cpOut1 !== cpOut0 && parseFloat(cpOut1) > parseFloat(cpOut0));
    await fnCheck(dpage, "basics.html");
    await dpage.locator("#sim-compound").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "basics-compound-desktop.png") });

    /* ---------- 桌面：卷二（撮合 + 总回报） ---------- */
    console.log("market.html:");
    await goto(dpage, "pages/market.html");
    ok("盘口 12 行（5 卖 + 5 买 + 2 表头）", (await dpage.locator("#sim-orderbook-body .book-row").count()) === 12,
      "got " + (await dpage.locator("#sim-orderbook-body .book-row").count()));
    ok("初始提示「尚无成交」", await bodyHas(dpage, "尚无成交"));
    await dpage.locator("#ob-place").click();
    await dpage.waitForTimeout(200);
    ok("市价买 500 股 → 成交明细 1 笔", (await dpage.locator("#ob-log .t").count()) === 1);
    ok("成交明细含「买入 500 股」", await dpage.locator("#ob-log").textContent().then(t => t.includes("买入 500 股")));
    ok("统计：累计成交 500 股", await dpage.locator("#ob-stats").textContent().then(t => t.includes("500 股")));
    ok("卖一数量 800 → 300（盘口被吃薄）",
      (await dpage.locator("#ob-asks .book-row").first().textContent()).includes("300"));
    await dpage.locator("#ob-reset").click();
    await dpage.waitForTimeout(200);
    ok("重置盘口 → 恢复 800 与「尚无成交」",
      (await dpage.locator("#ob-asks .book-row").first().textContent()).includes("800")
      && await bodyHas(dpage, "尚无成交"));
    ok("总回报图表 SVG 渲染", (await dpage.locator("#tr-chart svg").count()) === 1);
    ok("图例双序列（仅价格 + 总回报）", await dpage.locator("#tr-chart .chart-legend").textContent()
      .then(t => t.includes("仅价格") && t.includes("总回报")));
    await dpage.locator('#sim-totalreturn-body [data-mode="price"]').click();
    await dpage.waitForTimeout(200);
    /* charts.js 设计：单序列不渲染图例（series.length>1 才渲染）；
       图例消失 + 序列路径 2→1 即证明切换生效 */
    const trPaths = await dpage.locator("#tr-chart svg path").count();
    ok("切「仅价格」→ 图例消失、序列 2→1（切换生效）",
      (await dpage.locator("#tr-chart .chart-legend").count()) === 0 && trPaths === 1,
      "legend=" + (await dpage.locator("#tr-chart .chart-legend").count()) + " paths=" + trPaths);
    ok("切「仅价格」→ 图内无总回报序列文案",
      !(await dpage.locator("#tr-chart").textContent()).includes("总回报（分红再投资）"));
    ok("做市商节：PFOF 与 2025-06-17 撤回事实（第 3 轮新增）",
      await bodyHas(dpage, "订单流支付", "2.35 亿", "2025 年 6 月 17 日被撤回"));
    ok("做市商节：A 股做市试点脉络（科创板→创业板扩面）",
      await bodyHas(dpage, "证券公司科创板股票做市交易业务试点规定", "创业板引入做市商制度"));
    await dpage.locator("#makers").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "makers-desktop.png") });
    await fnCheck(dpage, "market.html");
    await dpage.locator("#sim-orderbook").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "market-orderbook-desktop.png") });

    /* ---------- 桌面：卷三/附卷（时间轴 + 脚注编号） ---------- */
    console.log("evolution.html / china.html:");
    await goto(dpage, "pages/evolution.html");
    const evoTl = await dpage.locator(".tl-item").count();
    ok("演进时间轴 " + evoTl + " 个里程碑（>10）", evoTl > 10, "got " + evoTl);
    ok("XRP 现货 ETF 节点在位（2025-11-13 / XRPC）", await bodyHas(dpage, "2025-11-13", "XRPC"));
    ok("三大央行对照表：日银 1.5% 在位", await bodyHas(dpage, "1.5%", "31 年新高"));
    await fnCheck(dpage, "evolution.html");
    await dpage.locator("#fnlist").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "evolution-fnlist-desktop.png") });
    await dpage.evaluate(() => window.scrollTo(0, 0));
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "evolution-desktop.png") });
    await goto(dpage, "pages/china.html");
    const cnTl = await dpage.locator(".tl-item").count();
    ok("中国专题时间轴 " + cnTl + " 个里程碑（>10）", cnTl > 10, "got " + cnTl);
    ok("全面注册制节点在位（2023-02-17）", await bodyHas(dpage, "2023-02-17", "全面实行股票发行注册制"));
    await fnCheck(dpage, "china.html");

    /* ---------- 桌面：事件详情页（第 4 轮：关键事实块引注 + 全页脚注环） ---------- */
    console.log("事件详情页 桌面:");
    for (const slug of Object.keys(TX_NODES)) {
      const u = "pages/events/" + slug + ".html";
      await goto(dpage, u);
      ok(u + "：关键事实块含 sup 引注（≥1）",
        (await dpage.locator("#facts .factbox sup.fn").count()) > 0);
      await fnCheck(dpage, u);
    }
    await goto(dpage, "pages/events/crash-1929.html");
    await dpage.locator("#facts").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "crash-1929-facts-desktop.png") });

    /* ---------- 桌面：第 5 轮专项断言 ---------- */
    console.log("r5 专项断言（桌面）:");
    await goto(dpage, "pages/events/gfc-2008.html");
    const dfOk = await dpage.evaluate(() => {
      const li = Array.from(document.querySelectorAll("#policy li"))
        .find(x => x.textContent.includes("多德-弗兰克"));
      return li ? !!li.querySelector('a[href="#fn157"]') : null;
    });
    ok("gfc-2008：政策响应·多德-弗兰克行引注 fn157（r5 新增，PLAW 来源）", dfOk === true,
      dfOk === null ? "未找到多德-弗兰克行" : "缺 sup[href=#fn157]");
    await dpage.locator("#policy").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "gfc-doddfrank-desktop.png") });
    await goto(dpage, "pages/events/black-monday-1987.html");
    const fn133txt = await dpage.locator("#fn133").textContent();
    ok("black-monday：fn133 note 载明 Brady 原文口径（10-13→10-19 收盘、769 点/31%）（r5 裁定固化）",
      fn133txt.includes("10-13") && fn133txt.includes("10-19") && fn133txt.includes("769"));
    /* 全站脚注不变量（r5）：13 页合计 fn1–fn162，连续无空洞、跨页唯一 */
    const allIds = new Set();
    const dupAcross = [];
    for (const u of FN_PAGES) {
      await goto(dpage, u);
      const ids = await dpage.evaluate(() =>
        Array.from(document.querySelectorAll('#fnlist li[id^="fn"]'))
          .map(li => parseInt(li.id.slice(2), 10)));
      for (const n of ids) { if (allIds.has(n)) dupAcross.push(n); allIds.add(n); }
    }
    ok("全站脚注共 162 条且无跨页重复（r5）", allIds.size === 162 && dupAcross.length === 0,
      "size=" + allIds.size + " dup=" + dupAcross.slice(0, 5).join(","));
    const missingFn = [];
    for (let n = 1; n <= 162; n++) if (!allIds.has(n)) missingFn.push(n);
    ok("全站脚注 fn1–fn162 连续无空洞（r5）", missingFn.length === 0,
      "missing=" + missingFn.slice(0, 10).join(","));

    await dctx.close();

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844 · 15 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await goto(mpage, u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
    }

    /* ---------- 移动：首页导航 + 演进长河横滚 ---------- */
    console.log("index.html 移动:");
    await goto(mpage, "index.html");
    await mpage.locator(".nav-toggle").click();
    await mpage.waitForTimeout(250);
    ok("移动菜单可展开（nav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.getElementById("nav-links"), t = document.querySelector(".nav-toggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "index-mobile-nav.png") });
    await mpage.locator(".nav-toggle").click();
    ok("移动菜单可收起", await mpage.evaluate(() => !document.getElementById("nav-links").classList.contains("open")));
    const river = await mpage.locator(".river").evaluate(el => ({ sw: el.scrollWidth, cw: el.clientWidth }));
    ok("演进长河窄屏可横滚（sw>cw：" + river.sw + ">" + river.cw + "）", river.sw > river.cw);
    ok("长河横滑提示可见", await mpage.locator(".river-hint").isVisible());
    await mpage.locator(".river").evaluate(el => { el.scrollLeft = 99999; });
    await mpage.waitForTimeout(250);
    const lastVis = await mpage.locator(".river-node").last().evaluate(el => {
      const r = el.getBoundingClientRect();
      return r.left < window.innerWidth && r.right > 0;
    });
    ok("可滚动至末节点（2026 · AI 与再紧缩）", lastVis);
    ok("末节点文案在位", await mpage.locator(".river-node").last().textContent().then(t => t.includes("2026")));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "index-mobile-river.png") });

    /* ---------- 移动：宽表横滚与横滑提示 ---------- */
    console.log("宽表格移动端（basics / market / evolution）:");
    for (const u of ["pages/basics.html", "pages/market.html", "pages/evolution.html"]) {
      await goto(mpage, u);
      const wraps = await mpage.locator(".table-wrap").count();
      ok(u + "：存在 .table-wrap（" + wraps + " 处）", wraps > 0);
      let needScroll = 0, badOx = [];
      for (let i = 0; i < wraps; i++) {
        const w = mpage.locator(".table-wrap").nth(i);
        const d = await w.evaluate(el => ({
          sw: el.scrollWidth, cw: el.clientWidth, ox: getComputedStyle(el).overflowX
        }));
        if (d.sw > d.cw) {
          needScroll++;
          if (!["auto", "scroll"].includes(d.ox)) badOx.push(i + ":" + d.ox);
        }
      }
      ok(u + "：溢出表格 overflow-x 均为 auto/scroll（" + needScroll + " 处需横滚）", badOx.length === 0, badOx.join(","));
      const hintVisible = await mpage.locator("text=左右滑动").first().isVisible().catch(() => false);
      ok(u + "：横滑提示「左右滑动」可见", hintVisible);
      /* 实际滚动能力：第一处溢出表格 scrollLeft 可动 */
      const moved = await mpage.locator(".table-wrap").first().evaluate(el => {
        if (el.scrollWidth <= el.clientWidth) return true; /* 无需滚动视为通过 */
        el.scrollLeft = 200;
        return el.scrollLeft > 0;
      });
      ok(u + "：表格可实际横向滚动（scrollLeft 可动）", moved);
    }
    await goto(mpage, "pages/evolution.html");
    await mpage.locator(".table-wrap").first().scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "evolution-table-mobile.png") });

    /* ---------- 移动：来源页与事件页渲染 ---------- */
    await goto(mpage, "pages/sources.html");
    await mpage.waitForSelector("#sources-list .source-list li", { timeout: 8000 });
    ok("移动来源渲染 " + N_SRC + " 条", (await mpage.locator("#sources-list .source-list li").count()) === N_SRC);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "sources-mobile.png") });

    await goto(mpage, "pages/events.html");
    await mpage.waitForSelector("#event-timeline .event-card", { timeout: 8000 });
    await mpage.locator('#filter-types .chip', { hasText: "股灾" }).first().click();
    await mpage.waitForTimeout(250);
    ok("移动筛选「股灾」→ " + N_CRASH + " 件", (await mpage.locator("#event-timeline .event-card").count()) === N_CRASH);
    await mpage.locator('#filter-types .chip', { hasText: "全部" }).first().click();
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "events-mobile.png") });

    /* ---------- 移动：事件详情页（懒加载图像 + 传导链） ---------- */
    console.log("事件详情页 移动:");
    for (const [slug, n] of Object.entries(TX_NODES)) {
      const u = "pages/events/" + slug + ".html";
      await goto(mpage, u);
      ok(u + "：h1 在位", (await mpage.locator("h1").count()) === 1);
      ok(u + "：传导链 " + n + " 环节", (await mpage.locator("[data-transmission] .chain-node").count()) === n,
        "got " + (await mpage.locator("[data-transmission] .chain-node").count()));
      ok(u + "：页末来源在位", await bodyHas(mpage, "来源"));
      const imgs = await mpage.locator("main img").count();
      if (imgs > 0) {
        for (let i = 0; i < imgs; i++) {
          await mpage.locator("main img").nth(i).scrollIntoViewIfNeeded();
          await mpage.waitForTimeout(400); /* 懒加载触发 */
        }
        const loaded = await mpage.evaluate(() =>
          Array.from(document.querySelectorAll("main img")).every(im => im.complete && im.naturalWidth > 0));
        ok(u + "：懒加载历史图像滚动后全部加载（" + imgs + " 张）", loaded);
      }
    }
    await goto(mpage, "pages/events/crash-1929.html");
    await mpage.locator("main img").first().scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(500);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "crash-1929-mobile.png") });
    await mctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => { /* ignore */ });
    server.kill("SIGKILL");
  }

  console.log("\n站点控制台/页面错误: " + errors.length + "（本站无外部资源，应为 0）");
  errors.forEach(e => console.error("  ERR " + e));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();