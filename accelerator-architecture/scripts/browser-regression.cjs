/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # 或任何含 playwright-core 的目录
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 11 页；
     · 断言控制台/页面错误 0（外部字体加载失败除外，单独计数）；
     · 断言无横向溢出：桌面 scrollWidth ≤ clientWidth；移动因抽屉导航
       关闭态位于画布外，用「横向不可滚动」功能断言 + 元素级越界检查
       （排除 .sidebar 抽屉与可滚动容器 .table-wrap 等内部）双重保障；
     · 每页断言页内锚点（a[href^="#"]）全部有对应 id（站内断链检测）；
     · 每页断言 <img> 全部加载成功；
     · compare.html Roofline 组件：7 枚预设；B300 NVFP4（15000/8）与
       MI350X MXFP4（9200/8）两档 FP4 预设生效、低 AI 下判带宽受限、
       高 AI（2.5 档）下 H100 FP16 判算力受限；canvas 实际绘制非空；
       widget-note 含 FP4 脊点出界注记（≈1,875 / 1,150 ops/byte）；
     · timeline.html：9 枚过滤按钮、30 条目（含 2023 基线段 5 条、第 4 轮
       新增 2 条：Vera Rubin 云侧 GA、昇腾 950DT 首批交付🔶；第 5 轮新增
       HPE/深算四号 LPDDR 回访段——回访段不新增条目，条目数不变）、
       NVIDIA 过滤可见性与 data-cat 一致、空态元素默认隐藏、
       零结果时显示/复原时隐藏（以 DOM 改写模拟零结果分支）；
     · gpu.html：互连谱系表 #ic-table 4 行 × 4 枚「ⓘ 口径」浮层按钮，
       悬停/点按显示口径说明、Esc 关闭；H200 代际行在位；
       H100 2022 回溯行在位（第 4 轮新增）；
     · compare.html：规格速查表 TPU v5p 行在位（第 4 轮新增）；海光 DCU 行
       「回复口径」升级在位（第 5 轮新增：colspan 留白已拆三格，含
       288 GB/7.2 TB/s/MXFP4·NVFP4 与算力留白标注）；
     · dcu.html：深算四号投资者互动平台回复口径在位（第 4 轮新增）；
       「同一事实的三个证据层级」案例框在位（第 5 轮新增）；
     · index.html：组件统计口径「7 个」（第 3 轮起，含互连口径浮层）；
     · 移动端抽屉导航开合（nav-open + aria-expanded）；
     · 截图按惯例存 docs/screenshots/（desktop- 与 mobile- 前缀）。
   自带 HTTP 服务（端口 8191），结束时确保关闭服务与浏览器、无残留进程。
   ⚠️ 运维注记（第 3 轮实测教训）：不要把本脚本输出管道给 head——head 提前退出
   会以 SIGPIPE 打断 node，finally 清理不执行、测试服务泄漏；请用 tail/grep
   过滤或完整捕获输出。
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
const PORT = 8191;
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");

const PAGES = [
  "index.html",
  "pages/dcu.html", "pages/gpu.html", "pages/tpu.html", "pages/npu.html", "pages/dpu.html",
  "pages/compare.html", "pages/workloads.html", "pages/timeline.html",
  "pages/glossary.html", "pages/references.html"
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
  fs.mkdirSync(SHOT_DIR, { recursive: true });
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
    /* 元素级溢出检查（移动端用）：逐元素测右缘；排除画布外抽屉 .sidebar
       与可滚动容器（.table-wrap 等）内部元素 */
    async function elementOverflow(page) {
      return await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bad = [];
        document.querySelectorAll("body *").forEach(el => {
          if (el.closest(".sidebar")) return;
          let p = el.parentElement, inScroller = false;
          while (p && p !== document.body) {
            const ox = getComputedStyle(p).overflowX;
            if (ox === "auto" || ox === "scroll") { inScroller = true; break; }
            p = p.parentElement;
          }
          if (inScroller) return;
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.right > vw + 1) bad.push(el.tagName + "." + String(el.className).slice(0, 30) + "@" + Math.round(r.right));
        });
        return bad;
      });
    }
    /* 当前页所有 <img> 是否加载成功 */
    async function imgsOk(page) {
      await page.waitForTimeout(400);
      return await page.evaluate(() =>
        Array.from(document.images).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute("src")));
    }
    /* 页内锚点完整性：每个 #链接都有对应 id */
    async function anchorsOk(page) {
      return await page.evaluate(() => {
        const bad = [];
        document.querySelectorAll('a[href^="#"]').forEach(a => {
          const id = a.getAttribute("href").slice(1);
          if (id && !document.getElementById(id)) bad.push(a.getAttribute("href"));
        });
        return bad;
      });
    }
    async function bodyHas(page, ...strs) {
      const txt = await page.locator("body").textContent();
      return strs.every(s => txt.includes(s));
    }
    async function gotoRetry(page, url, tries) {
      let resp = null;
      for (let i = 0; i < (tries || 2); i++) {
        resp = await page.goto(url, { waitUntil: "networkidle", timeout: 20000 }).catch(e => null);
        if (resp && resp.ok()) return resp;
        await page.waitForTimeout(500);
      }
      return resp;
    }
    const visibleItems = page => page.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).filter(i => i.style.display !== "none").length);

    /* ---------- 桌面视口：11 页遍历（溢出 + 控制台 + 图像 + 锚点） ---------- */
    console.log("桌面 1280×900 · 11 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await gotoRetry(dpage, BASE + "/" + u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      const badAnchors = await anchorsOk(dpage);
      ok("页内锚点无断链 " + u, badAnchors.length === 0, badAnchors.join(","));
      const badImgs = await imgsOk(dpage);
      ok("图像全部加载 " + u, badImgs.length === 0, badImgs.join(","));
    }

    /* ---------- 桌面：首页与导航 ---------- */
    console.log("index.html 断言:");
    await dpage.goto(BASE + "/index.html", { waitUntil: "networkidle" });
    ok("首页标题含「加速器架构图谱」", (await dpage.title()).includes("加速器架构图谱"));
    ok("组件统计口径「7 个」（第 3 轮：+互连谱系口径浮层）",
      await bodyHas(dpage, "7 个", "原创可交互架构示意组件"));
    ok("定位谱 SVG 在位", (await dpage.locator(".spectrum-box svg").count()) === 1);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-index.png") });

    /* ---------- 桌面：Roofline 交互组件（含 r2 新增 FP4 预设） ---------- */
    console.log("compare.html Roofline 组件:");
    await dpage.goto(BASE + "/pages/compare.html", { waitUntil: "networkidle" });
    ok("规格速查表 TPU v5p 行在位（第 4 轮新增）",
      await bodyHas(dpage, "8,960", "4,800 Gbps", "95 GiB"));
    /* 第 5 轮：海光 DCU 行由 colspan=3 留白升级为「回复口径」三格。
       期望值独立推导自数据源：288 GB / 7.2 TB/s / MXFP4·NVFP4 出自 dcu.html
       ref-9（2026-12-24 互动平台回复转述）；算力/类型留白标注须在位；
       旧留白形态（td[colspan]）必须已消失。 */
    ok("规格速查表海光 DCU 行「回复口径」升级在位（第 5 轮新增）",
      await dpage.evaluate(() => {
        const rows = Array.from(document.querySelectorAll("#specs table.spec tbody tr"));
        const row = rows.find(r => r.querySelector("th") && r.querySelector("th").textContent.includes("海光 DCU"));
        if (!row) return false;
        if (row.querySelector("td[colspan]")) return false;
        const t = row.textContent;
        return t.includes("288 GB") && t.includes("7.2 TB/s") && t.includes("MXFP4") &&
               t.includes("NVFP4") && t.includes("回复口径") && t.includes("留白");
      }));
    const presetBtns = await dpage.locator("#roof-presets button").count();
    ok("预设按钮 7 枚（4 基础 + B300/MI350X FP4 + 自定义）", presetBtns === 7, "got " + presetBtns);
    const noteTxt = await dpage.locator("#roofline-widget .widget-note").textContent();
    ok("widget-note 含 FP4 脊点出界注记（≈1,875 / 1,150）",
      noteTxt.includes("1,875") && noteTxt.includes("1,150"));
    async function canvasPainted() {
      return await dpage.evaluate(() => {
        const c = document.getElementById("roof-canvas");
        if (!c || !c.width) return 0;
        const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
        return n;
      });
    }
    await dpage.locator('#roof-presets button[data-preset="b300fp4"]').click();
    await dpage.waitForTimeout(150);
    ok("B300 NVFP4 预设：峰值 15000 / 带宽 8",
      (await dpage.inputValue("#roof-peak")) === "15000" && (await dpage.inputValue("#roof-bw")) === "8");
    ok("B300 低 AI 下判带宽受限", (await dpage.locator("#roof-readout").textContent()).includes("带宽受限"));
    ok("B300 canvas 实际绘制（非空白）", (await canvasPainted()) > 1000, "pixels=" + (await canvasPainted()));
    await dpage.locator("#roofline-widget").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-compare-roofline.png") });
    await dpage.locator('#roof-presets button[data-preset="mi350fp4"]').click();
    await dpage.waitForTimeout(150);
    ok("MI350X MXFP4 预设：峰值 9200 / 带宽 8",
      (await dpage.inputValue("#roof-peak")) === "9200" && (await dpage.inputValue("#roof-bw")) === "8");
    ok("MI350X 低 AI 下判带宽受限", (await dpage.locator("#roof-readout").textContent()).includes("带宽受限"));
    await dpage.locator('#roof-presets button[data-preset="h100fp16"]').click();
    await dpage.locator("#roof-ai").fill("2.5"); /* AI≈316 > 脊点≈295 → 算力受限 */
    await dpage.waitForTimeout(150);
    ok("H100 FP16 高 AI（2.5 档）下判算力受限", (await dpage.locator("#roof-readout").textContent()).includes("算力受限"));

    /* ---------- 桌面：时间线筛选交互与空态 ---------- */
    console.log("timeline.html 交互:");
    await dpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    const tlBtns = await dpage.locator(".tl-filters .cmp-filter").count();
    ok("过滤按钮 9 枚（全部 + 8 厂商）", tlBtns === 9, "got " + tlBtns);
    const tlAll = await dpage.locator(".tl-item").count();
    ok("条目 30 条（23 原有 + 5 基线段 + 2 第 4 轮新增）", tlAll === 30, "got " + tlAll);
    ok("2023 基线段内容在位（Hopper/v5e/H200/v5p/MI300X）",
      await bodyHas(dpage, "Hopper/H100 出货扩大", "Cloud TPU v5e", "H200 公布", "Cloud TPU v5p", "MI300X 发布"));
    ok("第 4 轮新增节点在位（Vera Rubin 云侧 GA、950DT 首批交付）",
      await bodyHas(dpage, "Vera Rubin 云侧 GA", "首批交付并上线"));
    /* 第 5 轮回访段（不新增条目）：HPE 官方节点 + 深算四号 LPDDR 规划 */
    ok("第 5 轮回访段在位（HPE Vera Rubin NVL72 节点、深算四号 LPDDR 规划）",
      await bodyHas(dpage, "Vera Rubin NVL72 by HPE", "2026 年 12 月起可用", "国产 LPDDR 内存"));
    ok("空态元素默认隐藏",
      await dpage.evaluate(() => {
        const el = document.getElementById("tl-empty");
        return el && getComputedStyle(el).display === "none";
      }));
    await dpage.locator('.tl-filters .cmp-filter[data-group="nvda"]').click();
    await dpage.waitForTimeout(150);
    const nvdaVis = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).filter(i => i.style.display !== "none").length);
    const nvdaExp = await dpage.locator('.tl-item[data-cat="nvda"]').count();
    ok("NVIDIA 过滤：可见数 = data-cat=nvda 数且 < 全部",
      nvdaVis === nvdaExp && nvdaVis > 0 && nvdaVis < tlAll, "vis=" + nvdaVis + " exp=" + nvdaExp);
    ok("NVIDIA 过滤后空态保持隐藏",
      await dpage.evaluate(() => getComputedStyle(document.getElementById("tl-empty")).display === "none"));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-timeline-filtered.png") });
    /* 空态零结果分支：临时把所有条目的 data-cat 改为不存在的组，模拟"该厂商无节点" */
    await dpage.evaluate(() => {
      document.querySelectorAll(".tl-item").forEach(i => { i.dataset.cat = "zz-none"; });
    });
    await dpage.locator('.tl-filters .cmp-filter[data-group="nvda"]').click();
    await dpage.waitForTimeout(150);
    ok("零结果时显示空态提示",
      await dpage.evaluate(() => getComputedStyle(document.getElementById("tl-empty")).display !== "none"));
    await dpage.locator('.tl-filters .cmp-filter[data-group="all"]').click();
    await dpage.waitForTimeout(150);
    ok("切回全部：空态隐藏且 30 条全可见",
      (await dpage.evaluate(() => getComputedStyle(document.getElementById("tl-empty")).display === "none")) &&
      (await visibleItems(dpage)) === tlAll);
    await dpage.evaluate(() => window.scrollTo(0, 0));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-timeline.png") });

    /* ---------- 桌面：gpu 互连谱系表口径浮层 ---------- */
    console.log("gpu.html 互连谱系口径浮层:");
    await dpage.goto(BASE + "/pages/gpu.html", { waitUntil: "networkidle" });
    ok("互连谱系表 4 行 × 4 枚口径按钮",
      (await dpage.locator("#ic-table tbody tr[data-caliber]").count()) === 4 &&
      (await dpage.locator("#ic-table .ic-cal").count()) === 4);
    ok("H200 代际行在位（r2 新增）", await bodyHas(dpage, "H200", "141 GB"));
    ok("H100 2022 回溯行在位（第 4 轮新增）",
      await bodyHas(dpage, "800 亿", "2022-03-22 发布", "32 PFLOPS"));
    /* 全站 html{scroll-behavior:smooth}：先禁平滑滚动并滚入视口，避免
       hover 时元素仍在动画位移导致 mouseenter 竞态 */
    await dpage.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
    await dpage.locator("#ic-table").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.locator("#ic-table tbody tr").first().hover();
    await dpage.waitForTimeout(250);
    ok("悬停显示口径浮层（NVLink 行）",
      await dpage.evaluate(() => {
        const p = document.querySelector(".ic-pop");
        return p && !p.hidden && p.textContent.includes("NVLink");
      }));
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-gpu-interconnect.png") });
    await dpage.keyboard.press("Escape");
    ok("Esc 关闭浮层",
      await dpage.evaluate(() => document.querySelector(".ic-pop").hidden));

    /* ---------- 桌面：dcu 页第 4 轮回复口径在位 ---------- */
    console.log("dcu.html 第 4 轮回复口径:");
    await dpage.goto(BASE + "/pages/dcu.html", { waitUntil: "networkidle" });
    ok("深算四号回复口径在位（288 GB / 7.2 TB/s / 量产准备）",
      await bodyHas(dpage, "288 GB", "7.2 TB/s", "量产准备"));
    ok("「同一事实的三个证据层级」案例框在位（第 5 轮新增）",
      await bodyHas(dpage, "同一事实的三个证据层级", "证据层级到不了的诚实"));
    await dctx.close();

    /* ---------- 移动视口：11 页遍历 + 菜单开合 ---------- */
    console.log("移动 390×844 · 11 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await gotoRetry(mpage, BASE + "/" + u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const canScrollX = await mpage.evaluate(() => {
        window.scrollTo(500, 0);
        const x = window.scrollX;
        window.scrollTo(0, 0);
        return x;
      });
      ok("移动横向不可滚动 " + u, canScrollX === 0, "scrollX=" + canScrollX);
      const badEls = await elementOverflow(mpage);
      ok("移动元素级无越界 " + u, badEls.length === 0, badEls.slice(0, 5).join(","));
    }
    await mpage.goto(BASE + "/index.html", { waitUntil: "networkidle" });
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-index.png") });
    await mpage.locator(".menu-btn").click();
    await mpage.waitForTimeout(300);
    ok("移动菜单可展开（nav-open + aria-expanded）",
      await mpage.evaluate(() => {
        const b = document.querySelector(".menu-btn");
        return document.body.classList.contains("nav-open") && b.getAttribute("aria-expanded") === "true";
      }));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-index-nav.png") });
    await mpage.locator(".menu-btn").click();
    await mpage.waitForTimeout(300);
    ok("移动菜单可收起",
      await mpage.evaluate(() => !document.body.classList.contains("nav-open")));

    await mpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    await mpage.locator('.tl-filters .cmp-filter[data-group="goog"]').click();
    await mpage.waitForTimeout(200);
    ok("移动端 Google 过滤可用（基线段 v5e/v5p 可见）",
      await mpage.evaluate(() =>
        Array.from(document.querySelectorAll(".tl-item")).some(i => i.style.display !== "none" && i.dataset.cat === "goog")));
    await mpage.evaluate(() => window.scrollTo(0, 0));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-timeline.png") });

    await mpage.goto(BASE + "/pages/gpu.html", { waitUntil: "networkidle" });
    await mpage.evaluate(() => { document.documentElement.style.scrollBehavior = "auto"; });
    await mpage.locator("#ic-table").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    await mpage.locator("#ic-table .ic-cal").nth(3).click(); /* 触屏/键盘路径：点按切换 */
    await mpage.waitForTimeout(250);
    ok("移动端点按显示口径浮层（AMD 行）",
      await mpage.evaluate(() => {
        const p = document.querySelector(".ic-pop");
        return p && !p.hidden && p.textContent.includes("平台级");
      }));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-gpu-interconnect.png") });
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
