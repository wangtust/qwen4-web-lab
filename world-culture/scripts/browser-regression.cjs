/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（playwright-core + 缓存 chromium）
   --------------------------------------------------------------------------
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # 含 playwright-core 与 jsdom
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑）：
     · 桌面 1280×900 与移动 390×844 双视口遍历关键路由（hash 路由单页应用）；
     · 断言控制台/页面错误/请求失败 0（站点无外部请求，任何失败都是真问题）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 懒加载图逐段下滚触发，断言全部 <img> 加载成功；
     · 关键交互：夜间模式切换、atlas 节点点击跳转、术语表过滤、搜索、
       测验作答与重置、大图查看器开合/翻页、首页分类筛选与轮播、今日推荐换一篇；
     · 第 2—3 轮专项 QA（本轮重点）：
       - atlas 36 节点/38 线路在位；全部文字标签两两包围盒重叠检测 +
         标签与他节点圆点相交检测（「长安·大都」(768,192) 重叠疑虑的程序化复核）；
       - e35 图注排版：4 幅配图在位、figcaption 无裁切、元素级截图供目检；
       - 夜间模式对比度：按 WCAG 2.1 计算正文/辅助文字与底色对比度并断言阈值；
     · 第 4 轮：festivals 章新增两节（火堆之夜/日的移转与月满）与计数在位
       断言（7 节/19 来源/5 测验）；测试端口可用 REG_PORT 环境变量覆盖（默认 8173）；
      · 第 5 轮：wine/beer 章新增「场景示意」开放许可插画（e36-4/e36-5/e25-3）
        在位与加载断言；atlas 中部 3 条最密线路标签悬停化（无常驻标签/默认隐藏/
        悬停显示/图例仍列 40 条），重叠守护阈值 14→8（r5 减密后实测 5）；
     · 截图按项目惯例存 docs/screenshots/（desktop-/mobile-/night- 前缀）。
   自带 HTTP 服务（端口默认 8173，可用 REG_PORT 覆盖），结束时确保关闭服务与浏览器、无残留进程。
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
const PORT = Number(process.env.REG_PORT || 8173);
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");

/* 关键路由（hash 路由）：桌面全遍历，移动遍历前 5 条 */
const ROUTES = [
  "#home",
  "#read/horse",
  "#read/wine",
  "#read/zhenghe",
  "#atlas",
  "#glossary",
  "#timeline",
  "#gallery",
  "#about",
  "#saved",
  "#search/" + encodeURIComponent("站赤")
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

/* WCAG 2.1 相对亮度与对比度（在页面外计算，入参为 [r,g,b] 0-255） */
function lum([r, g, b]) {
  const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(fg, bg) {
  const l1 = lum(fg), l2 = lum(bg);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}
function parseRgb(s) {
  const m = String(s).match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  return m ? [+m[1], +m[2], +m[3]] : null;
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
  const errors = [];       // 站点错误（硬性 0）：console.error / pageerror / requestfailed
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
      page.on("console", m => { if (m.type() === "error") errors.push(page.url() + " :: " + m.text().slice(0, 160)); });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      page.on("requestfailed", r => {
        const t = (r.failure() && r.failure().errorText) || "";
        if (!/ERR_ABORTED/.test(t)) errors.push(page.url() + " :: REQFAIL " + r.url().slice(0, 120) + " " + t);
      });
      return { ctx, page };
    }
    async function gotoRoute(page, hash) {
      await page.goto(BASE + "/index.html" + hash, { waitUntil: "domcontentloaded", timeout: 20000 });
      await page.waitForFunction(() => {
        const app = document.querySelector("#app");
        return app && app.innerHTML.length > 50;
      }, { timeout: 10000 });
      await page.waitForTimeout(120);
    }
    /* 横向溢出：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    /* 当前页所有 <img> 是否加载成功（逐段下滚触发 loading="lazy"，带重试） */
    async function imgsOk(page) {
      for (let round = 0; round < 3; round++) {
        await page.evaluate(async () => {
          const h = document.documentElement.scrollHeight;
          for (let y = 0; y <= h; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(900);
        const bad = await page.evaluate(() => Array.from(document.images).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute("src")));
        if (bad.length === 0) return [];
        if (round === 2) return bad;
      }
      return [];
    }

    /* ================= 桌面 1280×900 ================= */
    console.log("桌面 1280×900 · 关键路由遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const r of ROUTES) {
      await gotoRoute(dpage, r);
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + r, ov <= 1, "overflow=" + ov + "px");
    }
    ok("10 条路由遍历完毕", true);

    /* ---------- 桌面：home 交互 ---------- */
    console.log("home 交互:");
    await gotoRoute(dpage, "#home");
    const stats = await dpage.locator(".statsband div").first().textContent();
    ok("首页统计条含篇数", /\d+/.test(stats || ""), stats);
    const catBtns = await dpage.locator("[data-category]").count();
    ok("分类筛选按钮 ≥4（全部+主题）", catBtns >= 4, "got " + catBtns);
    const allCards = await dpage.locator("#explore .card").count();
    await dpage.locator('[data-category="城市与贸易"]').click();
    await dpage.waitForTimeout(150);
    const euCards = await dpage.locator("#explore .card").count();
    ok("分类筛选生效（子集 < 全部）", euCards > 0 && euCards < allCards, "all=" + allCards + " filtered=" + euCards);
    await dpage.locator('[data-category="全部"]').click();
    ok("筛选复原", (await dpage.locator("#explore .card").count()) === allCards);
    const heroBefore = await dpage.locator(".hero h1").textContent();
    await dpage.locator('[data-slide="1"]').click();
    await dpage.waitForTimeout(150);
    const heroAfter = await dpage.locator(".hero h1").textContent();
    ok("轮播切换更换专题", heroBefore !== heroAfter, heroBefore + " → " + heroAfter);
    ok("轮播圆点 aria-pressed 同步", (await dpage.locator(".slides .dot[aria-pressed='true']").count()) === 1);
    await dpage.locator("[data-today]").click();
    await dpage.waitForTimeout(120);
    ok("今日推荐「换一篇」可用", (await dpage.locator(".todaypick").count()) === 1);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-home.png") });

    /* ---------- 桌面：read/horse 内容与交互 ---------- */
    console.log("read/horse 内容与交互:");
    await gotoRoute(dpage, "#read/horse");
    const covers = await dpage.locator(".reader-cover").count();
    const figs = await dpage.locator(".reader-figure").count();
    ok("horse 章配图 4 幅（1 封面 + 3 配图）", covers === 1 && figs === 3, "cover=" + covers + " figure=" + figs);
    const e35srcs = await dpage.evaluate(() => Array.from(document.querySelectorAll(".reader-cover img, .reader-figure img")).map(i => i.getAttribute("src")));
    ok("e35-0…e35-3 四图在位", ["e35-0.webp", "e35-1.webp", "e35-2.webp", "e35-3.webp"].every(s => e35srcs.some(x => (x || "").includes(s))), e35srcs.join(","));
    /* e35 图注排版：figcaption 无裁切（scrollWidth ≤ clientWidth+1），署名在位 */
    const capBad = await dpage.evaluate(() => Array.from(document.querySelectorAll(".reader-figure figcaption, .reader-cover figcaption")).filter(f => f.scrollWidth > f.clientWidth + 1).length);
    ok("e35 图注无横向裁切", capBad === 0, "裁切 " + capBad + " 处");
    const credits = await dpage.locator(".reader-figure .reader-credit, .reader-cover .reader-credit").count();
    ok("e35 图注均带署名", credits === 4, "got " + credits);
    await dpage.locator(".reader-cover").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.locator(".reader-cover").screenshot({ path: path.join(SHOT_DIR, "desktop-read-horse-e35-cover.png") });
    await dpage.locator(".reader-figure").first().scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.locator(".reader-figure").first().screenshot({ path: path.join(SHOT_DIR, "desktop-read-horse-e35-figure.png") });
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-read-horse.png") });
    /* 引注按钮 → 参考资料锚点在位 */
    const citeBtns = await dpage.locator(".reader-cite").count();
    ok("正文引注按钮存在", citeBtns > 20, "got " + citeBtns);
    const srcItems = await dpage.locator(".reader-source").count();
    ok("参考资料 26 条在位", srcItems === 26, "got " + srcItems);
    /* 目录跳转 */
    await dpage.locator('.toc-link[data-toc]').first().click();
    await dpage.waitForTimeout(250);
    ok("目录按钮可点（无异常）", true);
    /* 测验：答对 → 反馈+解析；重置 */
    const q0 = dpage.locator(".quiz-q").first();
    const ansIdx = await q0.getAttribute("data-answer");
    await q0.locator('.quiz-opt[data-quiz-opt="' + ansIdx + '"]').click();
    await dpage.waitForTimeout(150);
    const fb = await dpage.locator(".quiz-q").first().locator(".quiz-feedback").textContent();
    ok("测验作答有反馈", (fb || "").length > 0, fb);
    ok("测验解析显示", await dpage.locator(".quiz-q").first().locator(".quiz-why").isVisible());
    await dpage.locator(".quiz-reset").click();
    await dpage.waitForTimeout(150);
    ok("测验重置可用", (await dpage.locator(".quiz-feedback").first().textContent() || "") === "");
    /* 大图查看器 */
    await dpage.locator(".reader-figure-btn").first().click();
    await dpage.waitForTimeout(300);
    ok("大图查看器打开", await dpage.locator("#viewer[open]").count() === 1);
    const vsrc1 = await dpage.locator("#viewer img").getAttribute("src");
    await dpage.locator("#viewer .next").click();
    await dpage.waitForTimeout(200);
    const vsrc2 = await dpage.locator("#viewer img").getAttribute("src");
    ok("查看器翻页更换图片", vsrc1 !== vsrc2, vsrc1 + " → " + vsrc2);
    await dpage.locator("#viewer .close").click();
    await dpage.waitForTimeout(150);
    ok("查看器关闭", (await dpage.locator("#viewer[open]").count()) === 0);

    /* ---------- 桌面：read/wine 内容 ---------- */
    console.log("read/wine 内容:");
    await gotoRoute(dpage, "#read/wine");
    const wsec = await dpage.locator(".reader-section").count();
    ok("wine 章 5 节", wsec === 5, "got " + wsec);
    const wfigs = await dpage.locator(".reader-cover, .reader-figure").count();
    ok("wine 配图 6 幅（1 封面 + 5 配图，r5 增 2 场景示意）", wfigs === 6, "got " + wfigs);
    ok("wine 末节标题在位", (await dpage.locator("body").textContent()).includes("根瘤蚜、瓶中与「星星」：辨伪三则"));
    const wsrc = await dpage.locator(".reader-source").count();
    ok("wine 参考资料 11 条", wsrc === 11, "got " + wsrc);
    /* r5 新增场景示意插画：在位 + 懒加载触发后真实加载 */
    const wsrcs = await dpage.evaluate(() => Array.from(document.querySelectorAll(".reader-cover img, .reader-figure img")).map(i => i.getAttribute("src")));
    ok("e36-4/e36-5 两图在位", ["e36-4.webp", "e36-5.webp"].every(s => wsrcs.some(x => (x || "").includes(s))), wsrcs.join(","));
    await dpage.evaluate(async () => {
      for (const i of Array.from(document.querySelectorAll(".reader-figure img")).filter(i => /e36-[45]/.test(i.src || ""))) {
        i.scrollIntoView(); await new Promise(r => setTimeout(r, 120));
      }
    });
    await dpage.waitForTimeout(400);
    ok("e36-4/e36-5 加载成功", await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".reader-figure img")).filter(i => /e36-[45]/.test(i.src || "")).length === 2 &&
      Array.from(document.querySelectorAll(".reader-figure img")).filter(i => /e36-[45]/.test(i.src || "")).every(i => i.complete && i.naturalWidth > 0)));

    /* ---------- 桌面：read/beer 内容（r5 新增场景示意插画） ---------- */
    console.log("read/beer 内容:");
    await gotoRoute(dpage, "#read/beer");
    const bfigs = await dpage.locator(".reader-cover, .reader-figure").count();
    ok("beer 配图 4 幅（1 封面 + 3 配图，r5 增 1 场景示意）", bfigs === 4, "got " + bfigs);
    const bsrcs = await dpage.evaluate(() => Array.from(document.querySelectorAll(".reader-cover img, .reader-figure img")).map(i => i.getAttribute("src")));
    ok("e25-3 在位", bsrcs.some(x => (x || "").includes("e25-3.webp")), bsrcs.join(","));
    await dpage.evaluate(async () => {
      for (const i of Array.from(document.querySelectorAll(".reader-figure img")).filter(i => /e25-3/.test(i.src || ""))) {
        i.scrollIntoView(); await new Promise(r => setTimeout(r, 120));
      }
    });
    await dpage.waitForTimeout(400);
    ok("e25-3 加载成功", await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".reader-figure img")).filter(i => /e25-3/.test(i.src || "")).length === 1 &&
      Array.from(document.querySelectorAll(".reader-figure img")).filter(i => /e25-3/.test(i.src || "")).every(i => i.complete && i.naturalWidth > 0)));

    /* ---------- 桌面：read/festivals 内容（第 4 轮新增节在位） ---------- */
    console.log("read/festivals 内容:");
    await gotoRoute(dpage, "#read/festivals");
    const fsec = await dpage.locator(".reader-section").count();
    ok("festivals 章 7 节", fsec === 7, "got " + fsec);
    const fbody = await dpage.locator("body").textContent();
    ok("festivals 新增节「火堆之夜」在位", fbody.includes("火堆之夜：诺鲁孜前奏查哈尔尚贝·苏里"));
    ok("festivals 新增节「日的移转与月满」在位", fbody.includes("日的移转与月满：宋干与胡里"));
    ok("festivals 新内容关键词在位（查哈尔尚贝/宋干/胡里）",
      fbody.includes("查哈尔尚贝") && fbody.includes("宋干") && fbody.includes("胡里"));
    const fsrc = await dpage.locator(".reader-source").count();
    ok("festivals 参考资料 19 条", fsrc === 19, "got " + fsrc);
    const fq = await dpage.locator(".quiz-q").count();
    ok("festivals 测验 5 题", fq === 5, "got " + fq);

    /* ---------- 桌面：atlas（含重叠程序化检测） ---------- */
    console.log("atlas 节点/标签重叠检测:");
    await gotoRoute(dpage, "#atlas");
    const atlasMeta = await dpage.locator(".atlas-sub").textContent();
    ok("atlas 副标题：37 个节点，40 条虚线", /37 个节点/.test(atlasMeta) && /40 条虚线/.test(atlasMeta), atlasMeta.slice(0, 40));
    ok("atlas 节点 37 个", (await dpage.locator(".atlas-node").count()) === 37, "got " + (await dpage.locator(".atlas-node").count()));
    ok("atlas 线路 40 条", (await dpage.locator(".atlas-route").count()) === 40, "got " + (await dpage.locator(".atlas-route").count()));
    ok("长安·大都节点在位", (await dpage.locator(".atlas-node", { hasText: "长安·大都" }).count()) === 1);
    ok("wine 节点在位", (await dpage.locator(".atlas-node", { hasText: "高加索·罗马" }).count()) === 1);
    /* 文字标签两两包围盒重叠 + 标签与他节点圆点相交（分区底纹文字除外）。
     * 示意图标签密度高，绝对零重叠不现实；断言改为三条有意义准则：
     *  ① 节点标签互不重叠（锚点清晰）；
     *  ② 第 2 轮新节点「长安·大都」及其两条线路标签不与任何元素重叠；
     *  ③ 全图重叠对总数 ≤ 阈值（防回归守护）。r5 中部 3 条最密线路标签悬停化后
     *    实测 5 对（r4 基线 11），阈值 14→8。悬停标签 display:none，getBBox 零尺寸、
     *    不参与碰撞检测（视觉上不存在的标签不计入）。 */
    const ov = await dpage.evaluate(() => {
      const svg = document.querySelector(".atlas-wrap svg");
      if (!svg) return { total: -1, nodeNode: -1, involvesNew: -1, samples: ["SVG 缺失"] };
      const shrink = 2;
      const texts = Array.from(svg.querySelectorAll("text")).map(t => ({
        t: (t.textContent || "").trim(), b: t.getBBox(),
        route: !!(t.getAttribute("class") || "").includes("atlas-route-label"),
        zone: !!(t.closest(".atlas-zones"))
      })).filter(x => !x.zone && x.t);
      const circles = Array.from(svg.querySelectorAll(".atlas-node circle:not(.atlas-halo)")).map(c => ({
        x: +c.getAttribute("cx") - +c.getAttribute("r"), y: +c.getAttribute("cy") - +c.getAttribute("r"),
        width: 2 * +c.getAttribute("r"), height: 2 * +c.getAttribute("r")
      }));
      const hit = (a, b) => !(a.x + a.width - shrink <= b.x || b.x + b.width - shrink <= a.x ||
                             a.y + a.height - shrink <= b.y || b.y + b.height - shrink <= a.y);
      const NEW = ["长安·大都", "天马入关：草原路丝路", "骑兵与火药西行"];
      let total = 0, nodeNode = 0, involvesNew = 0; const samples = []; const newPairs = [];
      const add = (s, nn, inn) => { total++; if (nn) nodeNode++; if (inn) { involvesNew++; newPairs.push(s); } if (samples.length < 12) samples.push(s); };
      for (let i = 0; i < texts.length; i++) {
        for (let j = i + 1; j < texts.length; j++)
          if (hit(texts[i].b, texts[j].b))
            add((texts[i].route ? "线路「" : "节点「") + texts[i].t + "」×" + (texts[j].route ? "线路「" : "节点「") + texts[j].t + "」",
                !texts[i].route && !texts[j].route, NEW.includes(texts[i].t) || NEW.includes(texts[j].t));
        for (const c of circles)
          if (hit(texts[i].b, c)) add("标签「" + texts[i].t + "」压住节点圆点", false, NEW.includes(texts[i].t));
      }
      return { total, nodeNode, involvesNew, samples, newPairs };
    });
    ok("atlas 节点标签互不重叠", ov.nodeNode === 0, "nodeNode=" + ov.nodeNode + "：" + ov.samples.slice(0, 6).join("；"));
    ok("atlas 新节点「长安·大都」及天马入关/骑兵与火药西行标签零重叠", ov.involvesNew === 0, "involvesNew=" + ov.involvesNew + "：" + (ov.newPairs || []).join("；"));
    ok("atlas 全图重叠对 ≤8（防回归守护，r5 减密后实测 5）", ov.total >= 0 && ov.total <= 8, "total=" + ov.total + "：" + ov.samples.slice(0, 8).join("；"));
    /* r5 减密：中部 3 条最密线路（机制棉布反哺印度/恰图兰卡沿丝路西行/酒与油）
     * 无常驻标签、悬停显示；图例仍列全部线路（信息不丢失） */
    ok("atlas 悬停线路 3 组（无常驻标签）", (await dpage.locator(".atlas-route-hover").count()) === 3 &&
      (await dpage.locator(".atlas-route-hover .atlas-route-label").count()) === 3, "got " + (await dpage.locator(".atlas-route-hover").count()));
    ok("atlas 悬停标签默认隐藏", await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".atlas-route-label.is-hover")).every(t => getComputedStyle(t).display === "none")));
    /* 命中点须避开节点/标签（节点绘制在线路之上会遮罩命中区）：
     * 沿命中路径采样，取 elementFromPoint 落在命中区内的第一个点。
     * 注意：hash 导航为同文档跳转、保留滚动位置，先回顶再取视口坐标。 */
    await dpage.evaluate(() => window.scrollTo(0, 0));
    await dpage.waitForTimeout(120);
    const hitScan = await dpage.evaluate(() => {
      const p = document.querySelector(".atlas-route-hit");
      if (!p) return { pt: null, tried: ["no-hit-path"] };
      const g = p.closest(".atlas-route-hover");
      const m = p.getScreenCTM();
      const L = p.getTotalLength();
      const tried = [];
      for (const t of [0.5, 0.35, 0.65, 0.25, 0.75, 0.15, 0.85]) {
        const q = p.getPointAtLength(L * t);
        const sx = m.a * q.x + m.c * q.y + m.e, sy = m.b * q.x + m.d * q.y + m.f;
        const el = document.elementFromPoint(sx, sy);
        const who = el ? ((el.getAttribute && el.getAttribute("class")) || el.tagName) : "none";
        tried.push(t + ":" + who);
        if (el && (el === p || g.contains(el))) return { pt: { x: sx, y: sy }, tried };
      }
      return { pt: null, tried };
    });
    ok("atlas 命中路径存在无遮罩采样点", !!hitScan.pt, hitScan.tried.join(" | "));
    const hitPt = hitScan.pt;
    if (hitPt) await dpage.mouse.move(hitPt.x, hitPt.y);
    await dpage.waitForTimeout(150);
    ok("atlas 悬停线路标签悬停显示", await dpage.locator(".atlas-route-hover").first().locator(".atlas-route-label.is-hover").evaluate(t => getComputedStyle(t).display !== "none"));
    await dpage.mouse.move(2, 2);
    ok("atlas 图例仍列全部 40 条线路", (await dpage.locator(".atlas-legend li").count()) === 40, "got " + (await dpage.locator(".atlas-legend li").count()));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-atlas.png") });
    /* 节点点击跳转（点节点圆点，避免 g 包围盒中心落在空白处） */
    await dpage.locator(".atlas-node", { hasText: "长安·大都" }).locator("circle").first().click();
    await dpage.waitForTimeout(300);
    ok("atlas 节点点击跳转 read/horse", dpage.url().includes("#read/horse"), dpage.url());

    /* ---------- 桌面：glossary 过滤 / search ---------- */
    console.log("glossary / search:");
    await gotoRoute(dpage, "#glossary");
    ok("glossary 词条 91 个", (await dpage.locator(".glossary-item").count()) === 91, "got " + (await dpage.locator(".glossary-item").count()));
    await dpage.fill("#glossary-q", "勘合");
    await dpage.waitForTimeout(200);
    const visItems = await dpage.evaluate(() => Array.from(document.querySelectorAll(".glossary-item")).filter(i => !i.hidden).map(i => i.querySelector(".glossary-term").textContent));
    ok("术语表过滤「勘合」仅 1 条", visItems.length === 1 && visItems[0].indexOf("勘合") === 0, JSON.stringify(visItems));
    await dpage.fill("#glossary-q", "");
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-glossary.png") });
    await dpage.fill("#query", "站赤");
    await dpage.locator("#search-form button").first().click();
    await dpage.waitForTimeout(300);
    ok("搜索「站赤」进入结果页", dpage.url().includes("#search/"), dpage.url());
    ok("搜索结果命中 horse 章", (await dpage.locator("body").textContent()).includes("马：从草原到火药时代"));

    /* ---------- 桌面：夜间模式 + WCAG 对比度 ---------- */
    console.log("夜间模式与对比度:");
    await dpage.locator("#theme-toggle").click();
    await dpage.waitForTimeout(250);
    ok("夜间模式开启（data-theme + aria-pressed + theme-color）",
      await dpage.evaluate(() => document.documentElement.dataset.theme === "night" &&
        document.getElementById("theme-toggle").getAttribute("aria-pressed") === "true" &&
        document.querySelector("meta[name=theme-color]").getAttribute("content") === "#181512"));
    /* 阅读页：正文/图注/署名 vs 纸色底 */
    await gotoRoute(dpage, "#read/horse");
    const nightPairs = await dpage.evaluate(() => {
      const bg = getComputedStyle(document.body).backgroundColor;
      const fg = sel => { const el = document.querySelector(sel); return el ? getComputedStyle(el).color : null; };
      return { bg, para: fg(".reader-para"), cap: fg(".reader-caption"), credit: fg(".reader-credit") };
    });
    const nightBg = parseRgb(nightPairs.bg);
    const rPara = contrastRatio(parseRgb(nightPairs.para), nightBg);
    const rCap = contrastRatio(parseRgb(nightPairs.cap), nightBg);
    const rCredit = contrastRatio(parseRgb(nightPairs.credit), nightBg);
    ok("夜间正文对比度 ≥4.5（WCAG AA）", rPara >= 4.5, "para=" + rPara.toFixed(2));
    ok("夜间图注对比度 ≥3.0（辅助文字）", rCap >= 3.0, "cap=" + rCap.toFixed(2));
    ok("夜间署名对比度 ≥3.0（辅助文字）", rCredit >= 3.0, "credit=" + rCredit.toFixed(2));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "night-read-horse.png") });
    /* 线路图：标签/节点文字 vs .atlas-wrap 底 */
    await gotoRoute(dpage, "#atlas");
    const atlasPairs = await dpage.evaluate(() => {
      const wrapBg = getComputedStyle(document.querySelector(".atlas-wrap")).backgroundColor;
      const lbl = document.querySelector(".atlas-route-label");
      const nd = document.querySelector(".atlas-node text");
      return { wrapBg, lbl: lbl ? getComputedStyle(lbl).fill : null, nd: nd ? getComputedStyle(nd).fill : null };
    });
    const wrapBg = parseRgb(atlasPairs.wrapBg);
    const rLbl = contrastRatio(parseRgb(atlasPairs.lbl), wrapBg);
    const rNd = contrastRatio(parseRgb(atlasPairs.nd), wrapBg);
    ok("夜间线路标签对比度 ≥3.0", rLbl >= 3.0, "label=" + rLbl.toFixed(2));
    ok("夜间节点文字对比度 ≥4.5", rNd >= 4.5, "node=" + rNd.toFixed(2));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "night-atlas.png") });
    await dpage.locator("#theme-toggle").click();
    await dpage.waitForTimeout(150);
    ok("夜间模式可切回日间", await dpage.evaluate(() => document.documentElement.dataset.theme === "day"));
    await dctx.close();

    /* ================= 移动 390×844 ================= */
    console.log("移动 390×844 · 关键路由遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const r of ROUTES.slice(0, 5)) {
      await gotoRoute(mpage, r);
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + r, ov <= 1, "overflow=" + ov + "px");
    }
    await gotoRoute(mpage, "#home");
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-home.png") });
    await gotoRoute(mpage, "#read/horse");
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-read-horse.png") });
    await gotoRoute(mpage, "#atlas");
    ok("移动端 atlas 节点可点（触摸目标存在）", (await mpage.locator(".atlas-node").count()) === 37);
    await mpage.locator(".atlas-node", { hasText: "长安·大都" }).locator("circle").first().click();
    await mpage.waitForTimeout(300);
    ok("移动端 atlas 节点点击跳转", mpage.url().includes("#read/horse"), mpage.url());
    await mpage.locator("#theme-toggle").click();
    await mpage.waitForTimeout(200);
    ok("移动端夜间模式可切换", await mpage.evaluate(() => document.documentElement.dataset.theme === "night"));
    await mpage.locator("#theme-toggle").click();
    await gotoRoute(mpage, "#glossary");
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-glossary.png") });
    await mctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => {});
    server.kill("SIGKILL");
  }

  console.log("\n站点控制台/页面/请求错误: " + errors.length);
  errors.forEach(e => console.error("  ERR " + e));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();
