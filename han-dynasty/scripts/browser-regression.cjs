/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # playwright-core 实际所在
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules（该目录实测无 playwright 包，仅作回退）；
   浏览器用 ~/.cache/ms-playwright 的 chromium headless shell（1260），
   失败时回退显式 executablePath。体例参照 song-dynasty / qing-dynasty /
   finance-stock-history 同名脚本。

   覆盖（第 3 轮起，供后续轮次复跑；第 4 轮增内容在位断言；第 5 轮增编年
   党锢条目与三向互链断言；第 6 轮增铁器/井渠专项、察举互链断言并加固
   桌面 culture 图像测试）：
     · 上下文模拟 prefers-reduced-motion: reduce（站点对该偏好有专门处理：
       平滑滚动关闭、.rev 浮现即时化），断言与截图走减动效路径、确定性成立；
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 12 页（index + 11 子页）；
     · 断言控制台/页面错误 0（外部字体加载失败除外，单独计数）；
     · 断言无横向溢出：双视口均测 scrollWidth ≤ clientWidth（本站未用
       overflow-x:clip，移动端为真实测量）；移动另加元素级越界检查
       （排除抽屉导航 #mainNav 与可滚动容器 .tbl-wrap 等内部元素）双重保障；
     · 每页断言站内 #锚点全部有对应 id（断链检测）；
     · 编年交互：四枚时代筛选按钮、计数更新、复原；71 条大事（含 50 年
       「置使匈奴中郎将」、166/169 两次党锢与 176 曹鸾案/184 大赦党人）；
       分段计数断言 39/8/24（西汉/新莽/东汉，期望值自 assets/js/timeline.js
       EVENTS 数组独立数出；条目增删须同步此处与首页「七十一件大事」）；
       「简帛考古」表 6 行；#jianbo 锚点；
     · 第 5 轮三向互链：编年党锢条目 → latehan.html#danggu（第 5 轮恰 2 处，
       第 6 轮增至恰 4 处），latehan #danggu 段 → timeline.html#dh，加上既有
       世系表桓帝行 → latehan.html#danggu，成闭环；编年 166 大秦遣使条 →
       silkroad.html#wuyu，silkroad「物与欲」节（id=wuyu，第 5 轮增赛里斯/
       尼雅五星锦/铅钡钠钙/安息雀四段新文）→ timeline.html#dh，双向互链；
     · 第 6 轮：silkroad「物与欲」增「铁器西传与井渠聚讼」段（《史记》
       《汉书》"教铸作它兵器"＋尼雅/山普拉铁器＋坎儿井源三说），旧表
       「凿井法西传」降格（断言全站不再以此断语）；system「察举与征辟」
       增左雄限年试才→党锢→九品官人新文（id=chaju），与 latehan #zhidu
       双向互链；桌面 culture 三图测试照 r4 移动模式加固（逐图滚入＋
       waitForFunction，消除时序敏感）；
     · 双向锚点在位：timeline.html#jianbo ↔ culture.html#chutu；
     · 第 4 轮内容在位：latehan #danggu 锚点与「标榜与钩党」新文、timeline
       桓帝行链 latehan.html#danggu、culture 张仲景/刘徽新文与 #yixue 节链
       timeline.html#jianbo、sources 考古报告表 4 行（+张家山汉墓竹简）；
     · 第 2 轮新增内容在位：culture 三新图（导引图/马王堆帛书/悬泉置汉简）
       加载且测量显示宽度；latehan 灵帝像加载并测量框宽/原宽（决策依据）；
     · 丝路城站点击更新面板；文物 16 件 + 弹层开合（Esc）；人物图谱
       楚汉 8 节点 + 点击出小传 + 组切换；sources 版权表行数 = manifest 件数；
     · 全部 <img> 逐段下滚触发 loading="lazy" 后加载成功（3 轮重试）；
     · 移动端菜单开合（aria-expanded）与「简帛考古」表 .tbl-wrap 横向可滚动；
     · 截图按惯例存 shots/（<页名>-<视口>.png 及节名特写）。
   自带 HTTP 服务（端口 8101，第 6 轮派单指定测试端口；r4/r5 用 8103，
   8102 为另一 worktree 常驻服务、8084 为用户服务，均避开），结束时
   确保关闭服务与浏览器、无残留进程。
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
const PORT = 8101;
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "shots");

const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/empire.html", "pages/war.html",
  "pages/silkroad.html", "pages/system.html", "pages/economy.html",
  "pages/culture.html", "pages/artifacts.html", "pages/latehan.html",
  "pages/figures.html", "pages/sources.html"
];

/* 外部字体（Google Fonts）在离线/受限网络下加载失败不算站点错误，单独计数 */
const FONT_RE = /fonts\.(googleapis|gstatic)\.com/;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}
function note(msg) { console.log("  · " + msg); }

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
  }, 420000);

  let browser = null;
  const errors = [];      // 站点 JS/控制台错误（硬性 0）
  const fontErrors = [];  // 外部字体加载失败（仅记录）
  const measurements = {}; // 图像显示宽度等测量值（供报告与决策）
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪");
    browser = await chromium.launch({ args: ["--no-sandbox"] }).catch(async (e) => {
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport) {
      const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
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
    /* 横向溢出：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    /* 元素级溢出检查（移动端双保险）：逐元素测右缘；排除抽屉导航 #mainNav
       与可滚动容器（.tbl-wrap 等）内部元素 */
    async function elementOverflow(page) {
      return await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bad = [];
        document.querySelectorAll("body *").forEach(el => {
          if (el.closest("#mainNav")) return;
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
    /* 当前页所有 <img> 是否加载成功。注意：全站 html{scroll-behavior:smooth}，
       连续 scrollTo 会变成动画、深层 lazy 图不入 viewport 而不触发加载——
       检查期间临时置 auto，逐段下滚触发 loading="lazy"，带重试 */
    async function imgsOk(page) {
      for (let round = 0; round < 3; round++) {
        await page.evaluate(async () => {
          document.documentElement.style.scrollBehavior = "auto";
          const h = document.documentElement.scrollHeight;
          for (let y = 0; y <= h; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
          await new Promise(r => setTimeout(r, 300));
        });
        await page.waitForTimeout(1200);
        const bad = await page.evaluate(() => Array.from(document.images).filter(i => {
          const s = i.getAttribute("src");
          return s && !(i.complete && i.naturalWidth > 0);  // 无 src 者为弹层占位，跳过
        }).map(i => i.getAttribute("src") + "(nw=" + i.naturalWidth + ")"));
        if (bad.length === 0) return [];
        if (round === 2) return bad;
      }
      return [];
    }
    /* 站内锚点完整性：本页每个 a[href^="#"] 都有对应 id */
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
    /* 测量某页指定选择器图像的显示宽度与原图宽度 */
    async function imgMetrics(page, srcPart) {
      return await page.evaluate((sp) => {
        const img = Array.from(document.images).find(i => (i.currentSrc || i.src).includes(sp));
        if (!img) return null;
        const r = img.getBoundingClientRect();
        return { rendered: Math.round(r.width), natural: img.naturalWidth, loaded: img.complete && img.naturalWidth > 0 };
      }, srcPart);
    }

    /* ---------- 桌面视口：12 页遍历（溢出 + 控制台 + 图像 + 锚点） ---------- */
    console.log("桌面 1280×900 · 12 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await gotoRetry(dpage, BASE + "/" + u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      const badAnchors = await anchorsOk(dpage);
      ok("站内锚点无断链 " + u, badAnchors.length === 0, badAnchors.join(","));
      const badImgs = await imgsOk(dpage);
      ok("图像全部加载 " + u, badImgs.length === 0, badImgs.join(","));
    }

    /* ---------- 桌面：首页与导航 ---------- */
    console.log("index.html 断言:");
    await dpage.goto(BASE + "/index.html", { waitUntil: "networkidle" });
    ok("首页标题含「汉家四百年」", (await dpage.title()).includes("汉家四百年"));
    ok("主导航 12 项（首页+十一卷）", (await dpage.locator("#mainNav a").count()) === 12, "got " + (await dpage.locator("#mainNav a").count()));
    ok("首页描述「七十一件大事」", await bodyHas(dpage, "七十一件大事"));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "index-desktop.png") });

    /* ---------- 桌面：编年页交互与新增内容 ---------- */
    console.log("timeline.html 交互:");
    await dpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    ok("筛选按钮 4 枚（全部+三段）", (await dpage.locator(".tl-filter button").count()) === 4);
    const tlAll = await dpage.locator(".tl-item").count();
    ok("大事条目 71 条（第 6 轮 +2：176 曹鸾案/184 大赦党人）", tlAll === 71, "got " + tlAll);
    /* 分段计数：期望值自 assets/js/timeline.js EVENTS 数组独立数出
       （xh 39 / xm 8 / dh 24 = 71）；条目增删须同步本断言与头注 */
    const tlXhAll = await dpage.locator(".tl-item.xh").count();
    const tlXmAll = await dpage.locator(".tl-item.xm").count();
    const tlDhAll = await dpage.locator(".tl-item.dh").count();
    ok("分段计数 西汉39/新莽8/东汉24（第 6 轮更新）",
      tlXhAll === 39 && tlXmAll === 8 && tlDhAll === 24 && tlXhAll + tlXmAll + tlDhAll === tlAll,
      "xh=" + tlXhAll + " xm=" + tlXmAll + " dh=" + tlDhAll + " all=" + tlAll);
    ok("166/169 两次党锢条目在位（第 5 轮）", await bodyHas(dpage,
      "第一次党锢", "第二次党锢", "牢修", "朱并", "死徙废禁者六七百人"));
    ok("176 曹鸾案/184 大赦党人条目在位（第 6 轮）", await bodyHas(dpage,
      "曹鸾", "爰及五属", "大赦党人", "吕强", "为变滋大"));
    /* 第 6 轮节名特写：176/184 新条目区域截图 */
    await dpage.locator(".tl-item", { hasText: "曹鸾" }).first().scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "timeline-caoluan-desktop.png") });
    ok("党锢条目链 latehan.html#danggu（第 5 轮互链，第 6 轮增至恰 4 处）",
      (await dpage.locator(".tl-item a[href='latehan.html#danggu']").count()) === 4,
      "got " + (await dpage.locator(".tl-item a[href='latehan.html#danggu']").count()));
    ok("大秦遣使条链丝路「物与欲」（第 5 轮互链）",
      (await dpage.locator(".tl-item a[href='silkroad.html#wuyu']").count()) === 1);
    ok("50 年「置使匈奴中郎将」条目在位", await bodyHas(dpage, "置使匈奴中郎将", "段郴", "美稷"));
    ok("王田令系于 9 年（第 2 轮修正）", await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).some(i => i.querySelector(".yr").textContent === "9" && i.textContent.includes("王田"))));
    await dpage.locator(".tl-filter button[data-era='xh']").click();
    await dpage.waitForTimeout(200);
    const tlXh = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).filter(i => !i.hidden).length);
    const tlXhExp = await dpage.locator(".tl-item.xh").count();
    ok("西汉筛选：可见数 = xh 条目数且 < 全部", tlXh === tlXhExp && tlXh > 0 && tlXh < tlAll,
      "vis=" + tlXh + " exp=" + tlXhExp + " all=" + tlAll);
    ok("筛选计数更新（共 N 事）", await bodyHas(dpage, "共 " + tlXhExp + " 事"));
    await dpage.locator(".tl-filter button[data-era='all']").click();
    await dpage.waitForTimeout(200);
    ok("筛选复原为全部", (await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).filter(i => !i.hidden).length)) === tlAll);
    ok("#jianbo 锚点在位（简帛考古节）", (await dpage.locator("#jianbo").count()) === 1);
    ok("简帛考古表 6 行", (await dpage.locator("#jianbo table.data tbody tr").count()) === 6,
      "got " + (await dpage.locator("#jianbo table.data tbody tr").count()));
    ok("简帛考古节链 culture.html#chutu（双向锚点）",
      (await dpage.locator("#jianbo a[href='culture.html#chutu']").count()) >= 1);
    ok("桓帝行链 latehan.html#danggu（第 4 轮互链）",
      (await dpage.locator("table.lineage a[href='latehan.html#danggu']").count()) >= 1);
    ok("帝王世系表 2 具（西汉/东汉）", (await dpage.locator("table.lineage").count()) === 2);
    await dpage.locator("#jianbo").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "timeline-jianbo-desktop.png") });
    await dpage.evaluate(() => window.scrollTo(0, 0));
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "timeline-desktop.png") });

    /* ---------- 桌面：culture 三新图 + 双向锚点 ---------- */
    console.log("culture.html 断言:");
    await dpage.goto(BASE + "/pages/culture.html", { waitUntil: "networkidle" });
    ok("#chutu 锚点在位（出土文书节）", (await dpage.locator("#chutu").count()) === 1);
    ok("出土文书节链 timeline.html#jianbo（双向锚点）",
      (await dpage.locator("#chutu a[href='timeline.html#jianbo']").count()) >= 1);
    ok("第 2 轮新文在位（二年律令 526 枚/津关令）", await bodyHas(dpage, "五百二十六枚", "津关令"));
    ok("第 4 轮新文在位（张仲景自序/宋本题称）", await bodyHas(dpage, "三分有二，伤寒十居其七", "三百九十七法", "与吴质书"));
    ok("第 4 轮新文在位（刘徽注/割圆术/刘徽原理）", await bodyHas(dpage, "景元四年", "割之弥细", "刘徽原理", "不易之率也"));
    ok("#yixue 锚点在位且医学节链 timeline.html#jianbo", (await dpage.locator("#yixue").count()) === 1 &&
      (await dpage.locator("#yixue a[href='timeline.html#jianbo']").count()) >= 1);
    /* 第 6 轮加固：桌面三图测试照 r4 移动模式改造——逐图滚入视口并等待
       加载完成后再测，消除 lazy 加载的时序敏感（与移动段同法） */
    for (const sp of ["daoyin-tu.jpg", "mawangdui-silk-texts.jpg", "xuanquanzhi-slips.jpg"]) {
      await dpage.evaluate((s) => {
        const img = Array.from(document.images).find(i => (i.currentSrc || i.src).includes(s));
        if (img) img.scrollIntoView({ block: "center", behavior: "instant" });
      }, sp);
      await dpage.waitForFunction((s) => {
        const img = Array.from(document.images).find(i => (i.currentSrc || i.src).includes(s));
        return !!(img && img.complete && img.naturalWidth > 0);
      }, sp, { timeout: 6000 }).catch(() => { /* 交由下方断言报告 */ });
    }
    const mDao = await imgMetrics(dpage, "daoyin-tu.jpg");
    const mMa = await imgMetrics(dpage, "mawangdui-silk-texts.jpg");
    const mXq = await imgMetrics(dpage, "xuanquanzhi-slips.jpg");
    ok("导引图加载", mDao && mDao.loaded, JSON.stringify(mDao));
    ok("马王堆帛书加载", mMa && mMa.loaded, JSON.stringify(mMa));
    ok("悬泉置汉简加载", mXq && mXq.loaded, JSON.stringify(mXq));
    measurements.cultureDesktop = { daoyin: mDao, mawangdui: mMa, xuanquanzhi: mXq };
    note("桌面显示宽度/原宽: 导引图 " + JSON.stringify(mDao) + " 帛书 " + JSON.stringify(mMa) + " 悬泉 " + JSON.stringify(mXq));
    await dpage.locator("#chutu").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "culture-chutu-desktop.png") });

    /* ---------- 桌面：latehan 灵帝像测量（处置决策依据） ---------- */
    console.log("latehan.html 断言:");
    await dpage.goto(BASE + "/pages/latehan.html", { waitUntil: "networkidle" });
    ok("党锢节新文在位（大赦党人/归故郡）", await bodyHas(dpage, "大赦党人", "皆归故郡", "宦者列传"));
    ok("#danggu 锚点在位（第一次党锢段，第 4 轮）", (await dpage.locator("#danggu").count()) === 1);
    ok("党锢节回链编年 timeline.html#dh（第 5 轮三向互链闭环）",
      (await dpage.locator("#danggu a[href='timeline.html#dh']").count()) >= 1);
    ok("第 4 轮新文在位（标榜/钩党/甘陵/登龙门）", await bodyHas(dpage, "共相标榜", "收捕钩党", "党人之议，自此始矣", "登龙门"));
    ok("#zhidu 锚点在位且链 system.html#chaju（第 6 轮双向互链）",
      (await dpage.locator("#zhidu").count()) === 1 &&
      (await dpage.locator("#zhidu a[href='system.html#chaju']").count()) >= 1);
    const ling = await dpage.evaluate(() => {
      const img = Array.from(document.images).find(i => (i.currentSrc || i.src).includes("lingdi.jpg"));
      if (!img) return null;
      const fig = img.closest("figure.fig");
      const frame = img.closest(".frame");
      return {
        loaded: img.complete && img.naturalWidth > 0,
        natural: img.naturalWidth + "x" + img.naturalHeight,
        imgRendered: Math.round(img.getBoundingClientRect().width),
        frameRendered: Math.round(frame.getBoundingClientRect().width),
        figMaxWidth: getComputedStyle(fig).maxWidth
      };
    });
    ok("灵帝像加载", ling && ling.loaded, JSON.stringify(ling));
    measurements.latehanDesktop = ling;
    note("灵帝像: 原图 " + (ling && ling.natural) + " 显示宽 " + (ling && ling.imgRendered) + "px 框宽 " + (ling && ling.frameRendered) + "px max-width " + (ling && ling.figMaxWidth));
    await dpage.locator("figure.fig").first().scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "latehan-danggu-desktop.png") });

    /* ---------- 桌面：war 肆节 / silkroad / artifacts / figures / sources ---------- */
    console.log("其余页面断言（桌面）:");
    await dpage.goto(BASE + "/pages/war.html", { waitUntil: "networkidle" });
    ok("war 肆节史实在位（燕然山/班固/使匈奴中郎将）", await bodyHas(dpage, "燕然山", "班固", "使匈奴中郎将", "金微山"));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "war-desktop.png") });

    await dpage.goto(BASE + "/pages/silkroad.html", { waitUntil: "networkidle" });
    const stCount = await dpage.locator(".sr-st").count();
    ok("丝路城站 ≥ 20（现 21）", stCount >= 20, "got " + stCount);
    ok("丝路「物与欲」第 5 轮新文在位（赛里斯/尼雅锦/铅钡钠钙/安息雀）", await bodyHas(dpage,
      "赛里斯", "五星出东方利中国", "铅钡", "钠钙", "遮阂不得自达", "安息雀", "sericum"));
    ok("「物与欲」节链编年东汉段（与 166 大秦条互链）",
      (await dpage.locator("#wuyu a[href='timeline.html#dh']").count()) >= 1);
    ok("丝路「物与欲」第 6 轮新文在位（铁器西传/井渠聚讼）", await bodyHas(dpage,
      "教铸作它兵器", "山有铁", "雅雅丘", "坎儿井", "洞子井", "明代中期"));
    ok("旧表「凿井法西传」已降格（全站不再以此断语）", await dpage.evaluate(() =>
      !document.body.textContent.includes("凿井法西传")));
    /* 第 6 轮节名特写：「物与欲」节（含铁器/井渠新段）整节截图 */
    await dpage.locator("#wuyu").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.locator("#wuyu").screenshot({ path: path.join(SHOT_DIR, "silkroad-wuyu-desktop.png") });
    await dpage.locator(".sr-st").nth(5).click();
    await dpage.waitForTimeout(200);
    const srName = await dpage.locator("#srName").textContent();
    ok("点击城站更新面板（非默认提示）", srName && srName !== "请选择城站" && srName.trim().length > 0, "srName=" + srName);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "silkroad-desktop.png") });

    await dpage.goto(BASE + "/pages/artifacts.html", { waitUntil: "networkidle" });
    const arCount = await dpage.locator(".art-card").count();
    ok("文物展卡 16 件", arCount === 16, "got " + arCount);
    await dpage.locator(".art-card").first().click();
    await dpage.waitForTimeout(250);
    ok("展签弹层打开且标题非空",
      await dpage.evaluate(() => {
        const m = document.getElementById("arModal");
        const t = document.getElementById("arTitle");
        return m && !m.hidden && t && t.textContent.trim().length > 0;
      }));
    await dpage.keyboard.press("Escape");
    await dpage.waitForTimeout(250);
    ok("Esc 关闭弹层", await dpage.evaluate(() => document.getElementById("arModal").hidden));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "artifacts-desktop.png") });

    await dpage.goto(BASE + "/pages/figures.html", { waitUntil: "networkidle" });
    ok("楚汉组节点 8 枚", (await dpage.locator("#fgSvg .fg-node").count()) === 8,
      "got " + (await dpage.locator("#fgSvg .fg-node").count()));
    await dpage.locator("#fgSvg .fg-node[aria-label='刘邦']").click();
    await dpage.waitForTimeout(250);
    ok("点击刘邦出小传", await bodyHas(dpage, "泗水亭长", "垓下"));
    await dpage.locator("button[data-g='wudi']").click();
    await dpage.waitForTimeout(250);
    ok("切换汉武组：节点更新且含卫青", (await dpage.locator("#fgSvg .fg-node").count()) === 7 &&
      (await dpage.locator("#fgSvg .fg-node[aria-label='卫青']").count()) === 1);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "figures-desktop.png") });

    await dpage.goto(BASE + "/pages/sources.html", { waitUntil: "networkidle" });
    const manifest = await dpage.evaluate(() => fetch("/assets/images/manifest.json").then(r => r.json()));
    const credRows = await dpage.locator("#creditTable tbody tr").count();
    ok("版权表行数 = manifest 件数（38）", credRows === manifest.length && manifest.length === 38,
      "rows=" + credRows + " manifest=" + manifest.length);
    const archRows = await dpage.locator("table.data", { hasText: "张家山汉墓竹简" }).locator("tbody tr").count();
    ok("考古报告与图录表 4 行（第 4 轮 + 张家山汉墓竹简）", archRows === 4, "got " + archRows);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "sources-desktop.png") });

    /* ---------- 桌面：system 察举节（第 6 轮新文与互链） ---------- */
    console.log("system.html 断言:");
    await dpage.goto(BASE + "/pages/system.html", { waitUntil: "networkidle" });
    ok("#chaju 锚点在位（察举与征辟节，第 6 轮）", (await dpage.locator("#chaju").count()) === 1);
    ok("第 6 轮新文在位（左雄限年试才/陈蕃李膺/九品官人/刘毅）", await bodyHas(dpage,
      "年不满四十", "试家法", "课笺奏", "陈蕃", "李膺", "九品官人之法", "上品无寒门"));
    ok("察举节链 latehan.html#zhidu（第 6 轮互链）",
      (await dpage.locator("#chaju a[href='latehan.html#zhidu']").count()) >= 1);
    /* 第 6 轮节名特写：察举与征辟节整节截图 */
    await dpage.locator("#chaju").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.locator("#chaju").screenshot({ path: path.join(SHOT_DIR, "system-chaju-desktop.png") });

    /* 其余页面桌面截图（补全 12 页存档） */
    for (const u of ["pages/empire.html", "pages/system.html", "pages/economy.html"]) {
      await dpage.goto(BASE + "/" + u, { waitUntil: "networkidle" });
      const name = path.basename(u, ".html");
      await dpage.screenshot({ path: path.join(SHOT_DIR, name + "-desktop.png") });
    }
    await dctx.close();

    /* ---------- 移动视口：12 页遍历 + 菜单开合 ---------- */
    console.log("移动 390×844 · 12 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await gotoRetry(mpage, BASE + "/" + u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      const badEls = await elementOverflow(mpage);
      ok("移动元素级无越界 " + u, badEls.length === 0, badEls.slice(0, 5).join(","));
    }

    await mpage.goto(BASE + "/index.html", { waitUntil: "networkidle" });
    await mpage.locator("#navToggle").click();
    await mpage.waitForTimeout(350);
    ok("移动菜单可展开（nav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.getElementById("mainNav"), t = document.getElementById("navToggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "index-mobile-nav.png") });
    await mpage.locator("#navToggle").click();
    await mpage.waitForTimeout(350);
    ok("移动菜单可收起", await mpage.evaluate(() => !document.getElementById("mainNav").classList.contains("open")));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "index-mobile.png") });

    /* 移动：简帛考古表 .tbl-wrap 横向可滚动（页面本身不溢出） */
    await mpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    const wrap = await mpage.evaluate(() => {
      const w = document.querySelector("#jianbo .tbl-wrap");
      if (!w) return null;
      return { wrapScroll: w.scrollWidth, wrapClient: w.clientWidth, scrollable: w.scrollWidth > w.clientWidth };
    });
    ok("简帛考古表 .tbl-wrap 在位且横向可滚动", wrap && wrap.scrollable, JSON.stringify(wrap));
    await mpage.locator("#jianbo").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "timeline-jianbo-mobile.png") });
    await mpage.locator(".tl-filter button[data-era='dh']").click();
    await mpage.waitForTimeout(200);
    ok("移动端东汉筛选可用", await mpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).some(i => !i.hidden && i.getAttribute("data-era") === "dh")));

    /* 移动：culture 三新图显示宽度（重点核实项）
       第 4 轮加固：页面内容加长并模拟 reduced motion 后，旧写法「对齐 #chutu
       顶部即测」不再稳定覆盖帛书/悬泉两图的 lazy 触发（r4 首跑即捕获），
       改为逐图滚入视口并等待加载完成后再测，不依赖滚动动画与时序 */
    await mpage.goto(BASE + "/pages/culture.html", { waitUntil: "networkidle" });
    for (const sp of ["daoyin-tu.jpg", "mawangdui-silk-texts.jpg", "xuanquanzhi-slips.jpg"]) {
      await mpage.evaluate((s) => {
        const img = Array.from(document.images).find(i => (i.currentSrc || i.src).includes(s));
        if (img) img.scrollIntoView({ block: "center", behavior: "instant" });
      }, sp);
      await mpage.waitForFunction((s) => {
        const img = Array.from(document.images).find(i => (i.currentSrc || i.src).includes(s));
        return !!(img && img.complete && img.naturalWidth > 0);
      }, sp, { timeout: 6000 }).catch(() => { /* 交由下方断言报告 */ });
    }
    const mDaoM = await imgMetrics(mpage, "daoyin-tu.jpg");
    const mMaM = await imgMetrics(mpage, "mawangdui-silk-texts.jpg");
    const mXqM = await imgMetrics(mpage, "xuanquanzhi-slips.jpg");
    measurements.cultureMobile = { daoyin: mDaoM, mawangdui: mMaM, xuanquanzhi: mXqM };
    note("移动显示宽度/原宽: 导引图 " + JSON.stringify(mDaoM) + " 帛书 " + JSON.stringify(mMaM) + " 悬泉 " + JSON.stringify(mXqM));
    ok("移动三图均加载且宽度 ≤ 视口", [mDaoM, mMaM, mXqM].every(m => m && m.loaded && m.rendered <= 390));
    await mpage.locator("#chutu").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "culture-chutu-mobile.png") });

    /* 移动：latehan 灵帝像框宽（重点核实项） */
    await mpage.goto(BASE + "/pages/latehan.html", { waitUntil: "networkidle" });
    const lingM = await mpage.evaluate(() => {
      const img = Array.from(document.images).find(i => (i.currentSrc || i.src).includes("lingdi.jpg"));
      if (!img) return null;
      const frame = img.closest(".frame");
      return {
        loaded: img.complete && img.naturalWidth > 0,
        natural: img.naturalWidth + "x" + img.naturalHeight,
        imgRendered: Math.round(img.getBoundingClientRect().width),
        frameRendered: Math.round(frame.getBoundingClientRect().width)
      };
    });
    measurements.latehanMobile = lingM;
    note("移动灵帝像: 原图 " + (lingM && lingM.natural) + " 显示宽 " + (lingM && lingM.imgRendered) + "px 框宽 " + (lingM && lingM.frameRendered) + "px");
    await mpage.locator("figure.fig").first().scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "latehan-danggu-mobile.png") });

    /* 其余页面移动截图 */
    for (const u of ["pages/empire.html", "pages/war.html", "pages/silkroad.html", "pages/system.html",
                     "pages/economy.html", "pages/artifacts.html", "pages/figures.html", "pages/sources.html"]) {
      await mpage.goto(BASE + "/" + u, { waitUntil: "networkidle" });
      const name = path.basename(u, ".html");
      await mpage.screenshot({ path: path.join(SHOT_DIR, name + "-mobile.png") });
    }
    await mctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => {});
    server.kill("SIGKILL");
  }

  console.log("\n站点控制台/页面错误: " + errors.length + "（外部字体加载失败另计 " + fontErrors.length + " 条，不计入）");
  errors.forEach(e => console.error("  ERR " + e));
  console.log("图像测量值（供报告）: " + JSON.stringify(measurements, null, 1));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();