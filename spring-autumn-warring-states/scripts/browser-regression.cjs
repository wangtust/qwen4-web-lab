/* ==========================================================================
   scripts/browser-regression.cjs — 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # 或 /tmp/opencode/shot/node_modules
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮建立，供后续轮次复跑；对应第 2 轮报告遗留问题 1）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 13 页（index + 十二卷）；
     · 断言控制台/页面 JS 错误 0（外部字体资源加载失败单独归类、不计为站点错误）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 全站内部链接与图片 src 逐一 HEAD 校验 200（零坏链）；
     · 首页：时代盘 17 刻度、8 跳转筹码、筹码/滑块联动读数与局势卡、十一门卡片、
       四条线索卡（第 4 轮增「人物之线」回链名臣）、实物图加载；
     · 编年页：全部条目（期望计数由页面静态 HTML 独立解析，双保险；第 6 轮起 60 条）、
       10 个筛选钮逐一比对期望计数、unc 存疑标记均有 title（第 5 轮 +1 徐州相王）、前353/前341 两条存疑在位、
       前543 子产为政条目在位（第 3 轮新增）；关键词过滤 4 词＋复合过滤＋空态、
       年代跳转（前300/Enter 前653、筛选自动清除、高亮 2 秒自移除）——第 4 轮新增；
        前334 徐州相王／前257 窃符救赵扩写在位（第 5 轮新增）、关键词命中 <mark> 高亮
        （期望数按 <div> 文本段静态推导）、跳转落点「距所查年份最近」微标注——第 5 轮新增；
        前233 韩非死于秦条目在位（第 6 轮新增）；
     · 五霸页：霸权战争比较表（#wars）4 役 4 行、两口径关键数字在位（五万二千五百／
       带甲八万／覆十万之军／乘广三十乘）；
     · 名臣页（第 2 轮新卷）：aria-current、目录 5 项、小传 6 传、总表 6 行、
       存疑小注 6 条（第 3 轮增子产卒年考）、翻页（前→统一、后→史料）、
       回链 hegemons.html#wars 锚点可解析、子产执政之年（前543）一手依据在位；
     · 礼与财页：6 图（编钟、尊盘＋刀布圜金四图，含郢爰）懒加载滚动后全部加载完成；
     · 七雄页：7 卡片、地图选项卡 3 断面切换＋各断面「边界变化要点」文字层（第 4 轮新增）、
       灭国年表 13 行、回链名臣列传在位、都邑今址小注 .jz 六处在位（第 6 轮新增）；
     · 长平页：示意地图 changping-map 第 4 轮 png→jpg 后在位且加载完成；
     · 变法页：回链名臣列传（管仲/子产先声）在位、8 节结构；
     · 移动端：抽屉导航开合、宽表 .tbl-wrap 内部横滚（overflow-x 可滚 + scrollLeft
       实际可动）、编年筛选可用、跳转落点微标注 390px 不溢出＋专拍（第 6 轮新增）；
     · 两视口均启用 reducedMotion: reduce（与全站 prefers-reduced-motion 约定一致，
       截图不受浮现动画干扰）。
   截图按实验室惯例存 docs/screenshots/（编号 20—28 第 3 轮、29—33 第 4 轮、34—35 第 5 轮、36—37 第 6 轮），登记表见 TESTS.md。
   自带 HTTP 服务（端口 8110，第 6 轮起；8102/8084 被他用勿占），结束时确保关闭服务与浏览器、无残留进程。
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
const PORT = 8110;
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");

const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/dongzhou.html", "pages/hegemons.html",
  "pages/states.html", "pages/reforms.html", "pages/diplomacy.html",
  "pages/changping.html", "pages/schools.html", "pages/ritual-economy.html",
  "pages/unification.html", "pages/ministers.html", "pages/sources.html"
];

/* ---------- 编年页期望计数：由静态 HTML 独立解析（与浏览器侧交叉验证） ---------- */
const TL_HTML = fs.readFileSync(path.join(ROOT, "pages", "timeline.html"), "utf8");
const TL_ITEMS = Array.from(TL_HTML.matchAll(/<li data-year="(\d+)" data-cat="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g))
  .map(m => ({ y: +m[1], c: m[2], text: m[3].replace(/<[^>]+>/g, "") }));
const TL_UNC_IN_ITEMS = (TL_HTML.match(/<li[\s\S]*?<\/li>/g) || [])
  .reduce((n, li) => n + (li.match(/<span class="unc" title="[^"]+"/g) || []).length, 0);
const EXPECT = {
  all: TL_ITEMS.length,
  chunqiu: TL_ITEMS.filter(i => i.y >= 476).length,
  zhanguo: TL_ITEMS.filter(i => i.y >= 222 && i.y < 476).length,
  qin: TL_ITEMS.filter(i => i.y < 222).length
};
["战", "变法", "外交", "思想", "经济", "其他"].forEach(c => {
  EXPECT[c] = TL_ITEMS.filter(i => i.c === c).length;
});
/* 第 4 轮：关键词过滤期望计数（剥离标签后匹配，与浏览器 textContent 语义一致） */
const TL_KW = ["商鞅", "孔子", "长平", "变法"];
const TL_KW_EXPECT = {};
TL_KW.forEach(k => { TL_KW_EXPECT[k] = TL_ITEMS.filter(i => i.text.includes(k)).length; });
/* 第 4 轮：年代跳转目标（前300 → data-year 最接近之条目） */
const TL_JUMP_300 = TL_ITEMS.reduce((b, i) => Math.abs(i.y - 300) < Math.abs(b.y - 300) ? i : b, TL_ITEMS[0]);
/* 第 5 轮：跳转前297（该年无条目）→ 最接近条目；前353 恰有条目（验证恰中不标注） */
const TL_JUMP_297 = TL_ITEMS.reduce((b, i) => Math.abs(i.y - 297) < Math.abs(b.y - 297) ? i : b, TL_ITEMS[0]);
/* 第 5 轮：关键词高亮期望数——按 <div class="ty|tt|td"> 文本段分别统计命中次数。
   浏览器侧高亮以文本节点为单位包裹 <mark>，跨段命中不可包裹（与筛选语义的
   textContent 整体匹配不同），故期望值须按段推导方能与之精确一致。 */
const TL_KW_MARK_EXPECT = {};
["商鞅", "孔子", "长平", "变法"].forEach(k => {
  let total = 0;
  for (const m of TL_HTML.matchAll(/<li data-year="\d+" data-cat="[^"]+"[^>]*>([\s\S]*?)<\/li>/g)) {
    if (!m[1].replace(/<[^>]+>/g, "").includes(k)) continue;
    for (const s of m[1].matchAll(/<div class="(?:ty|tt|td)">([\s\S]*?)<\/div>/g)) {
      total += s[1].replace(/<[^>]+>/g, "").split(k).length - 1;
    }
  }
  TL_KW_MARK_EXPECT[k] = total;
});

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
  const jsErrors = [];    // 站点 JS/控制台错误（硬性 0）
  const extErrors = [];   // 外部字体资源加载失败（离线/代理环境预期，单独报告）
  const assets = new Set(); // 全站内部链接与图片（HEAD 校验）
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪（端口 " + PORT + " 可能被占用）");
    browser = await chromium.launch({ args: ["--no-sandbox"] }).catch(async (e) => {
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport) {
      const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      page.setDefaultTimeout(8000); /* 断言失败快速失败，不拖满 30s */
      page.on("console", m => {
        if (m.type() !== "error") return;
        let loc = "";
        try { loc = m.location().url || ""; } catch (e) { /* ignore */ }
        const txt = m.text().slice(0, 200);
        const external = /^https?:\/\//.test(loc) && !loc.startsWith(BASE)
          || /net::ERR_|Failed to load resource/.test(txt) && /fonts\.(googleapis|gstatic)/.test(loc + txt);
        if (external) extErrors.push((loc || txt));
        else jsErrors.push((loc ? loc + " :: " : "") + txt);
      });
      page.on("pageerror", e => jsErrors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    async function goto(page, u) {
      const resp = await page.goto(BASE + "/" + u, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(e => null);
      if (!resp || !resp.ok()) console.error("  !! goto 非 200：" + u + (resp ? " HTTP " + resp.status() : " goto 异常"));
      await page.waitForTimeout(250);
      return resp;
    }
    async function bodyHas(page, ...strs) {
      const txt = await page.locator("body").textContent();
      return strs.every(s => txt.includes(s));
    }
    /* 收集页面内链与图片 src（相对路径归一为绝对路径），供末尾 HEAD 校验 */
    async function collectAssets(page, u) {
      const links = await page.evaluate(() =>
        Array.from(document.querySelectorAll("a[href], img[src], link[rel='stylesheet'][href], script[src]"))
          .map(el => el.getAttribute("href") || el.getAttribute("src"))
          .filter(h => h && !h.startsWith("#") && !h.startsWith("data:") && !/^https?:/.test(h))
          .map(h => h.split("#")[0])   /* 第 4 轮：去页内锚点，同一目标不重复计数 */
          .filter(Boolean));
      const dir = path.posix.dirname(u === "index.html" ? "" : u);
      links.forEach(h => assets.add(path.posix.normalize(path.posix.join("/", dir, h))));
    }

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900 · 13 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await goto(dpage, u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      await collectAssets(dpage, u);
      /* 每页：h1 在位 + 导航 aria-current 指向本页 */
      ok("h1 在位 " + u, (await dpage.locator("main h1").count()) >= 1);
      const cur = await dpage.locator('.nav a[aria-current="page"]').getAttribute("href").catch(() => null);
      const expect = u.startsWith("pages/") ? u.slice(6) : u;
      ok("aria-current 指向本页 " + u, cur === expect, "got " + cur);
    }

    /* ---------- 桌面：首页（时代盘 + 卡片 + 实物图） ---------- */
    console.log("index.html:");
    await goto(dpage, "index.html");
    ok("时代盘刻度 17 枚", (await dpage.locator("#dial .dial-marks .tick").count()) === 17);
    ok("跳转筹码 8 枚", (await dpage.locator("#dial .dial-jumps button").count()) === 8);
    await dpage.locator("#dial .dial-jumps button", { hasText: "前651" }).click();
    await dpage.waitForTimeout(150);
    ok("筹码「前651」→ 读数 前651 · 春秋（传统分期）",
      (await dpage.locator("#dial .dial-year .y").textContent()) === "前651"
      && (await dpage.locator("#dial .dial-year .p").textContent()).includes("春秋"));
    ok("筹码联动大事卡（葵丘之会）", await dpage.locator("#dial .dial-events").textContent().then(t => t.includes("葵丘")));
    await dpage.evaluate(() => {
      const i = document.querySelector("#dial input");
      i.value = "549"; i.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await dpage.waitForTimeout(150);
    ok("滑块拉至最右 → 前221 · 秦·大一统",
      (await dpage.locator("#dial .dial-year .y").textContent()) === "前221"
      && (await dpage.locator("#dial .dial-year .p").textContent()).includes("秦"));
    ok("滑块 aria-valuetext 同步",
      (await dpage.locator("#dial input").getAttribute("aria-valuetext")) === "公元前221年");
    ok("十一门卡片 11 张", (await dpage.locator('section[aria-labelledby="gate-h"] .card').count()) === 11);
    ok("四条线索卡 4 张（第 4 轮增「人物之线」）",
      (await dpage.locator('section[aria-labelledby="thread-h"] .card').count()) === 4);
    ok("人物之线卡回链名臣列传（第 4 轮新增）",
      (await dpage.locator('section[aria-labelledby="thread-h"] a[href="pages/ministers.html#why"]').count()) === 1);
    await dpage.locator('section[aria-labelledby="thread-h"]').scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "29-index-threads-desktop.png") });
    const idxImgs = await dpage.locator("main img").count();
    for (let i = 0; i < idxImgs; i++) {
      await dpage.locator("main img").nth(i).scrollIntoViewIfNeeded();
      await dpage.waitForTimeout(300);
    }
    ok("首页实物图加载（" + idxImgs + " 张，含商鞅方升/漆棺）",
      idxImgs >= 2 && await dpage.evaluate(() =>
        Array.from(document.querySelectorAll("main img")).every(im => im.complete && im.naturalWidth > 0)));
    await dpage.evaluate(() => window.scrollTo(0, 0));
    await dpage.locator("#dial").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "20-index-dial-desktop.png") });

    /* ---------- 桌面：编年页（筛选全比对 + unc 标记） ---------- */
    console.log("timeline.html:");
    await goto(dpage, "pages/timeline.html");
    ok("编年条目 " + EXPECT.all + " 条", (await dpage.locator(".tl li").count()) === EXPECT.all,
      "got " + (await dpage.locator(".tl li").count()));
    ok("筛选钮 10 个", (await dpage.locator(".filters button").count()) === 10);
    for (const f of ["chunqiu", "zhanguo", "qin", "战", "变法", "外交", "思想", "经济", "其他"]) {
      await dpage.locator('.filters button[data-f="' + f + '"]').click();
      await dpage.waitForTimeout(120);
      const vis = await dpage.locator(".tl li:not([hidden])").count();
      ok("筛选「" + f + "」→ " + EXPECT[f] + " 条", vis === EXPECT[f], "got " + vis);
      ok("筛选计数文案同步（" + f + "）", (await dpage.locator(".tl-count").textContent()).trim() === String(EXPECT[f]));
    }
    await dpage.locator('.filters button[data-f="all"]').click();
    await dpage.waitForTimeout(120);
    ok("重置「全部」→ " + EXPECT.all + " 条", (await dpage.locator(".tl li:not([hidden])").count()) === EXPECT.all);
    const uncN = await dpage.locator(".tl li .unc").count();
    ok("unc 存疑标记 " + TL_UNC_IN_ITEMS + " 处（条目内）", uncN === TL_UNC_IN_ITEMS, "got " + uncN);
    const uncNoTitle = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl li .unc")).filter(s => !(s.getAttribute("title") || "").length).length);
    ok("unc 标记均有悬停争议摘要（title 非空）", uncNoTitle === 0, uncNoTitle + " 处缺失");
    const guiTitle = await dpage.locator('.tl li[data-year="353"] .tt .unc').getAttribute("title");
    ok("前353 桂陵存疑标记在位（title 含 353）", !!guiTitle && guiTitle.includes("353"));
    const maTitle = await dpage.locator('.tl li[data-year="341"] .tt .unc').getAttribute("title");
    ok("前341 马陵存疑标记在位（title 含 342 钱穆说）", !!maTitle && maTitle.includes("342"));
    ok("前543 子产为政条目在位（第 3 轮新增，data-cat=变法）",
      (await dpage.locator('.tl li[data-year="543"][data-cat="变法"]').count()) === 1
      && await dpage.locator('.tl li[data-year="543"]').textContent().then(t => t.includes("子皮授子产政")));
    /* ---- 第 5 轮新增：新增／扩写条目（期望文案由静态 HTML 独立核对） ---- */
    ok("前334 徐州相王条目在位（第 5 轮新增；334 年两条：相王＋苏秦）",
      (await dpage.locator('.tl li[data-year="334"]', { hasText: "徐州相王" }).count()) === 1);
    ok("徐州相王条含后元改元、吴越已王背景与《竹书纪年》出处",
      await dpage.locator('.tl li[data-year="334"]', { hasText: "徐州相王" }).textContent()
        .then(t => t.includes("后元") && t.includes("楚与吴、越") && t.includes("竹书纪年")));
    ok("前257 窃符救赵条目已扩写（如姬／朱亥／北乡自刭，第 5 轮）",
      await dpage.locator('.tl li[data-year="257"]').textContent()
        .then(t => t.includes("如姬") && t.includes("朱亥") && t.includes("北乡自刭")));
    /* ---- 第 6 轮新增：前233 韩非死于秦条目 ---- */
    ok("前233 韩非死于秦条目在位（第 6 轮新增，data-cat=思想）",
      (await dpage.locator('.tl li[data-year="233"][data-cat="思想"]').count()) === 1);
    ok("韩非条含李斯遗药／云阳（《秦始皇本纪》）／《报任安书》（第 6 轮）",
      await dpage.locator('.tl li[data-year="233"]').textContent()
        .then(t => t.includes("李斯使人遗非药") && t.includes("云阳") && t.includes("报任安书")));

    /* ---- 第 4 轮新增：关键词过滤＋年代跳转 ---- */
    ok("工具行在位（关键词框＋年代跳转框＋按钮）",
      (await dpage.locator(".tl-tools .tl-search").count()) === 1
      && (await dpage.locator("#tl-jump-input").count()) === 1
      && (await dpage.locator(".tl-jump-btn").count()) === 1
      && (await dpage.locator("#tl-jump-hint").count()) === 1);
    for (const k of TL_KW) {
      await dpage.locator(".tl-search").fill(k);
      await dpage.waitForTimeout(120);
      const vis = await dpage.locator(".tl li:not([hidden])").count();
      ok("关键词「" + k + "」→ " + TL_KW_EXPECT[k] + " 条（静态解析比对）", vis === TL_KW_EXPECT[k], "got " + vis);
      ok("关键词计数文案同步（" + k + "）",
        (await dpage.locator(".tl-count").textContent()).trim() === String(TL_KW_EXPECT[k]));
    }
    /* 关键词×门类复合过滤（变法 ∧ 商鞅） */
    await dpage.locator('.filters button[data-f="变法"]').click();
    await dpage.locator(".tl-search").fill("商鞅");
    await dpage.waitForTimeout(120);
    const comboExp = TL_ITEMS.filter(i => i.c === "变法" && i.text.includes("商鞅")).length;
    const comboVis = await dpage.locator(".tl li:not([hidden])").count();
    ok("复合过滤「变法∧商鞅」→ " + comboExp + " 条", comboVis === comboExp, "got " + comboVis);
    /* 无匹配 → 空态提示 */
    await dpage.locator(".tl-search").fill("此语年表中绝不存在");
    await dpage.waitForTimeout(120);
    ok("无匹配关键词 → 0 条且空态提示可见",
      (await dpage.locator(".tl li:not([hidden])").count()) === 0
      && await dpage.locator(".tl-empty").isVisible());
    await dpage.locator(".tl-search").fill("商鞅");
    await dpage.waitForTimeout(150);
    await dpage.locator(".tl-tools").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "30-timeline-kw-desktop.png") });
    /* 年代跳转：先置「变法」筛选＋关键词，跳转应自动清除并落到最接近条目 */
    await dpage.locator("#tl-jump-input").fill("300");
    await dpage.locator(".tl-jump-btn").click();
    await dpage.waitForTimeout(350);
    ok("跳转清除筛选（回到全部 " + EXPECT.all + " 条、关键词已清）",
      (await dpage.locator(".tl li:not([hidden])").count()) === EXPECT.all
      && (await dpage.locator('.filters button[data-f="all"]').getAttribute("aria-pressed")) === "true"
      && (await dpage.locator(".tl-search").inputValue()) === "");
    ok("跳转前300 → 最接近条目 前" + TL_JUMP_300.y + "（唯一 .tl-hit）",
      (await dpage.locator(".tl li.tl-hit").count()) === 1
      && (await dpage.locator(".tl li.tl-hit").getAttribute("data-year")) === String(TL_JUMP_300.y));
    await dpage.locator(".tl li.tl-hit").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "31-timeline-jump-desktop.png") });
    /* Enter 键跳转（前653 → 前651 葵之会）＋高亮 2 秒后自动移除 */
    const t653 = TL_ITEMS.reduce((b, i) => Math.abs(i.y - 653) < Math.abs(b.y - 653) ? i : b, TL_ITEMS[0]);
    await dpage.locator("#tl-jump-input").fill("653");
    await dpage.locator("#tl-jump-input").press("Enter");
    await dpage.waitForTimeout(350);
    ok("Enter 跳转前653 → 前" + t653.y,
      (await dpage.locator(".tl li.tl-hit").getAttribute("data-year")) === String(t653.y));
    await dpage.waitForTimeout(2100);
    ok("跳转高亮 2 秒后自动移除", (await dpage.locator(".tl li.tl-hit").count()) === 0);

    await dpage.locator('.tl li[data-year="353"]').scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "21-timeline-unc-desktop.png") });

    /* ---- 第 5 轮新增：关键词命中高亮＋跳转落点微标注 ---- */
    await dpage.locator(".tl-search").fill("商鞅");
    await dpage.waitForTimeout(150);
    const markExp = TL_KW_MARK_EXPECT["商鞅"];
    const markGot = await dpage.locator("mark.tl-kwhl").count();
    ok("关键词高亮：「商鞅」命中 " + markGot + " 处 <mark>（按段静态推导期望 " + markExp + "）",
      markGot === markExp, "got " + markGot);
    ok("高亮不改筛选结果（「商鞅」可见 " + TL_KW_EXPECT["商鞅"] + " 条）",
      (await dpage.locator(".tl li:not([hidden])").count()) === TL_KW_EXPECT["商鞅"]);
    await dpage.locator(".tl li:not([hidden])").first().scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "34-timeline-kwhl-desktop.png") });
    await dpage.locator(".tl-search").fill("");
    await dpage.waitForTimeout(150);
    ok("关键词清空后高亮解开（<mark> 计 0）",
      (await dpage.locator("mark.tl-kwhl").count()) === 0);
    /* 跳转微标注：前297 该年无条目 → 落最近条目并标注；前353 恰中 → 不标注且旧标注移除 */
    await dpage.locator("#tl-jump-input").fill("297");
    await dpage.locator(".tl-jump-btn").click();
    await dpage.waitForTimeout(350);
    ok("跳转前297 → 最接近条目前" + TL_JUMP_297.y + "（第 5 轮）",
      (await dpage.locator(".tl li.tl-hit").getAttribute("data-year")) === String(TL_JUMP_297.y));
    const nearTxt = await dpage.locator(".tl li.tl-hit .tl-near").textContent().catch(() => "");
    ok("落点微标注注明距所查年份（「距所查前297年最近（差1年）」）",
      nearTxt.includes("297") && nearTxt.includes("差1年"), nearTxt);
    await dpage.locator(".tl li.tl-hit").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "35-timeline-jumpnote-desktop.png") });
    await dpage.locator("#tl-jump-input").fill("353");
    await dpage.locator("#tl-jump-input").press("Enter");
    await dpage.waitForTimeout(350);
    ok("恰中前353 → 无微标注，且旧标注已移除",
      (await dpage.locator(".tl li.tl-hit").getAttribute("data-year")) === "353"
      && (await dpage.locator(".tl-near").count()) === 0);

    /* ---------- 桌面：五霸页（霸权战争比较表） ---------- */
    console.log("hegemons.html:");
    await goto(dpage, "pages/hegemons.html");
    ok("#wars 锚点节在位（名臣页回链目标）", (await dpage.locator("#wars").count()) === 1);
    ok("目录含「霸权战争比较」入口", await dpage.locator('.toc a[href="#wars"]').count() === 1);
    const warRows = dpage.locator("#wars .tbl tbody tr");
    ok("四役对照表 4 行", (await warRows.count()) === 4, "got " + (await warRows.count()));
    const warTxt = await dpage.locator("#wars").textContent();
    ok("四役之名在位（城濮/邲/桂陵/马陵）",
      ["城濮", "邲", "桂陵", "马陵"].every(s => warTxt.includes(s)));
    ok("城濮两口径：杜预注五万二千五百 vs 近万人", warTxt.includes("五万二千五百") && warTxt.includes("近万人"));
    ok("邲：乘广三十乘（宣公十二年）", warTxt.includes("乘广三十乘"));
    ok("邲：楚三军编制与游阙四十乘（第 3 轮补强，宣公十二年一手）",
      warTxt.includes("沈尹将中军") && warTxt.includes("游阙四十乘"));
    ok("桂陵：银雀山简「带甲八万」", warTxt.includes("带甲八万"));
    ok("马陵：《战国策》「覆十万之军」＋洪迈质疑", warTxt.includes("覆十万之军") && warTxt.includes("容斋随笔"));
    ok("表后读法说明（两口径并列）", await dpage.locator("#wars").textContent().then(t => t.includes("经典所载") && t.includes("疑点与推算")));
    await dpage.locator("#wars").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "22-hegemons-wars-desktop.png") });

    /* ---------- 桌面：名臣页（第 2 轮新卷，重点） ---------- */
    console.log("ministers.html:");
    await goto(dpage, "pages/ministers.html");
    ok("子页导航高亮（名臣 aria-current）",
      (await dpage.locator('.nav a[aria-current="page"]').textContent()).includes("名臣"));
    ok("目录 5 项", (await dpage.locator(".toc ol li").count()) === 5);
    ok("小传 6 传（春秋 3 + 战国 3）", (await dpage.locator("#cq h3, #zg h3").count()) === 6,
      "got " + (await dpage.locator("#cq h3, #zg h3").count()));
    const six = ["管仲", "晏婴", "子产", "乐毅", "廉颇蔺相如", "春申君"];
    const mTxt = await dpage.locator("main").textContent();
    ok("六人姓名在位", six.every(s => mTxt.includes(s)));
    ok("总表 6 行", (await dpage.locator("#table .tbl tbody tr").count()) === 6);
    ok("存疑小注 6 条（含第 3 轮新增子产卒年考）", (await dpage.locator("#doubt li").count()) === 6);
    ok("子产执政之年一手依据在位（前543·子皮授子产政；前554为卿）",
      mTxt.includes("郑子皮授子产政") && mTxt.includes("前554") && mTxt.includes("以子产为卿"));
    ok("子产卒年并存《左传》前522／《史记》前496 两说",
      await dpage.locator("#doubt").textContent().then(t => t.includes("前522") && t.includes("前496") && t.includes("驷颛")));
    ok("卷号标注「卷十一 · 名臣」", await bodyHas(dpage, "卷十一"));
    const pgHrefs = await dpage.locator(".pager a").evaluateAll(as => as.map(a => a.getAttribute("href")));
    ok("翻页：前→统一（卷十）、后→史料（卷十二）",
      pgHrefs.includes("unification.html") && pgHrefs.includes("sources.html"), pgHrefs.join(","));
    ok("回链卷三霸权战争比较（hegemons.html#wars）", (await dpage.locator('a[href="hegemons.html#wars"]').count()) >= 1);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "23-ministers-desktop.png") });

    /* ---------- 桌面：礼与财页（四图布局 + 郢爰） ---------- */
    console.log("ritual-economy.html:");
    await goto(dpage, "pages/ritual-economy.html");
    ok("figure 6 处（编钟、尊盘＋刀布圜金四图）", (await dpage.locator("figure.fig").count()) === 6,
      "got " + (await dpage.locator("#ding figure").count() + await dpage.locator("#coin figure").count()));
    const coinSrcs = await dpage.locator("#coin img").evaluateAll(ims => ims.map(im => im.getAttribute("src")));
    ok("刀布圜金节 4 图在位（明刀/蚁鼻/圜钱/郢爰）", coinSrcs.length === 4
      && ["ming-dao.jpg", "yibi-coins.jpg", "round-coin.jpg", "ying-yuan.jpg"].every(s => coinSrcs.some(c => c.endsWith(s))),
      coinSrcs.join(","));
    const reImgs = await dpage.locator("main img").count();
    for (let i = 0; i < reImgs; i++) {
      await dpage.locator("main img").nth(i).scrollIntoViewIfNeeded();
      await dpage.waitForTimeout(350); /* 懒加载触发（含郢爰图，第 3 轮已本地压缩） */
    }
    ok("礼与财 6 图懒加载滚动后全部加载（" + reImgs + " 张）",
      reImgs === 6 && await dpage.evaluate(() =>
        Array.from(document.querySelectorAll("main img")).every(im => im.complete && im.naturalWidth > 0)));
    const yyBox = await dpage.locator('img[src$="ying-yuan.jpg"]').evaluate(im => ({ w: im.naturalWidth, h: im.naturalHeight }));
    ok("郢爰图解码成功（naturalWidth " + yyBox.w + "）", yyBox.w > 100, JSON.stringify(yyBox));
    await dpage.locator('img[src$="ying-yuan.jpg"]').scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "24-ritual-yingyuan-desktop.png") });
    const zpBox = await dpage.locator('img[src$="zun-pan.jpg"]').evaluate(im => ({ w: im.naturalWidth, h: im.naturalHeight }));
    ok("尊盘图解码成功（第 3 轮新增，naturalWidth " + zpBox.w + "）", zpBox.w > 100, JSON.stringify(zpBox));
    await dpage.locator('img[src$="zun-pan.jpg"]').scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "28-zun-pan-desktop.png") });

    /* ---------- 桌面：七雄页（卡片 + 选项卡 + 回链） ---------- */
    console.log("states.html:");
    await goto(dpage, "pages/states.html");
    ok("七雄卡片 7 张", (await dpage.locator("#cards .card.state").count()) === 7);
    ok("地图选项卡 3 断面", (await dpage.locator("#maptabs [role='tab']").count()) === 3);
    await dpage.locator('#maptabs [role="tab"][data-tab="mid"]').click();
    await dpage.waitForTimeout(200);
    ok("切「前300 · 中期」→ 面板切换", await dpage.evaluate(() => {
      const box = document.getElementById("maptabs");
      const mid = box.querySelector('[data-panel="mid"]'), early = box.querySelector('[data-panel="early"]');
      const t = box.querySelector('[data-tab="mid"]');
      return !mid.hidden && early.hidden && t.getAttribute("aria-selected") === "true";
    }));
    ok("灭国年表 13 行", (await dpage.locator("#end .tbl tbody tr").count()) === 13,
      "got " + (await dpage.locator("#end .tbl tbody tr").count()));
    ok("卡片注回链名臣列传（第 3 轮新增）", (await dpage.locator('#cards a[href="ministers.html"]').count()) === 1);
    /* ---- 第 6 轮新增：都邑今址小注（六都无争议；燕都从缺） ---- */
    const jzN = await dpage.locator('#cards .state .jz').count();
    ok("都邑今址小注 .jz 共 6 处（邯郸／大梁／新郑／临淄／寿春／咸阳；燕都从缺）", jzN === 6, "got " + jzN);
    ok("今址文字与核实对应一致（第 6 轮）",
      await dpage.locator('#cards').textContent().then(t =>
        ["今陕西咸阳", "今安徽寿县", "今山东淄博临淄", "今河北邯郸", "今河南开封", "今河南新郑"].every(s => t.includes(s))));
    /* ---- 第 4 轮新增：地图选项卡「边界变化要点」文字层 ---- */
    for (const p of ["early", "mid", "late"]) {
      ok("断面「" + p + "」附边界变化要点（标题在位＋≥3 条）",
        (await dpage.locator('#maptabs [data-panel="' + p + '"] .map-notes h3').textContent()) === "边界变化要点"
        && (await dpage.locator('#maptabs [data-panel="' + p + '"] .map-notes li').count()) >= 3);
    }
    ok("当前断面（mid）要点层可见", await dpage.locator('#maptabs [data-panel="mid"] .map-notes').isVisible());
    await dpage.locator('#maptabs [data-panel="mid"] .map-notes').scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "32-states-mapnotes-desktop.png") });
    await dpage.locator('#cards').scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "37-states-jinshi-desktop.png") });

    /* ---------- 桌面：长平页（示意地图 png→jpg，第 4 轮） ---------- */
    console.log("changping.html:");
    await goto(dpage, "pages/changping.html");
    const cpImg = dpage.locator('img[src$="changping-map.jpg"]');
    ok("长平示意地图已转 jpg 且在位（第 4 轮）", (await cpImg.count()) === 1);
    await cpImg.scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(400);
    ok("长平示意地图加载完成（naturalWidth>0）",
      await cpImg.evaluate(im => im.complete && im.naturalWidth > 0));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "33-changping-map-desktop.png") });

    /* ---------- 桌面：变法页（回链名臣，第 3 轮新增） ---------- */
    console.log("reforms.html:");
    await goto(dpage, "pages/reforms.html");
    ok("回链名臣列传（第 3 轮新增）", (await dpage.locator('#why a[href="ministers.html"]').count()) === 1);
    ok("回链文案含管仲/子产先声", await dpage.locator("#why").textContent().then(t => t.includes("管仲") && t.includes("子产") && t.includes("名臣列传")));
    ok("变法 8 节结构", (await dpage.locator("article.doc > section").count()) === 8);

    /* ---------- 桌面：其余各卷轻检（h1/aria-current 已在遍历覆盖） ---------- */
    console.log("其余各卷（dongzhou/diplomacy/changping/schools/unification/sources）:");
    await goto(dpage, "pages/sources.html");
    ok("史料页翻页：上页→名臣列传", (await dpage.locator('.pager a[href="ministers.html"]').count()) === 1);
    await goto(dpage, "pages/unification.html");
    ok("统一页翻页：下页→名臣列传", (await dpage.locator('.pager a[href="ministers.html"]').count()) === 1);
    await dctx.close();

    /* ---------- 内部链接与资源 HEAD 校验（零坏链） ---------- */
    console.log("内部链接与资源 HEAD 校验（" + assets.size + " 个目标）:");
    let badLinks = 0;
    for (const a of Array.from(assets).sort()) {
      const res = await fetch(BASE + a, { method: "HEAD" }).catch(() => null);
      if (!res || !res.ok) { badLinks++; console.error("  !! 坏链 " + a + (res ? " HTTP " + res.status : " fetch 失败")); }
    }
    ok("全部内链/图片/脚本/样式 HEAD 200（" + assets.size + " 个）", badLinks === 0, badLinks + " 个失败");

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844 · 13 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await goto(mpage, u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
    }

    /* ---------- 移动：首页抽屉导航 ---------- */
    console.log("index.html 移动:");
    await goto(mpage, "index.html");
    await mpage.locator(".nav-toggle").click();
    await mpage.waitForTimeout(250);
    ok("移动菜单可展开（nav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.getElementById("nav"), t = document.querySelector(".nav-toggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    ok("抽屉内 13 个导航项", (await mpage.locator("#nav a").count()) === 13);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "25-index-mobile-nav.png") });
    await mpage.locator(".nav-toggle").click();
    ok("移动菜单可收起", await mpage.evaluate(() => !document.getElementById("nav").classList.contains("open")));

    /* ---------- 移动：名臣页（翻页 + 总表横滚） ---------- */
    console.log("ministers.html 移动:");
    await goto(mpage, "pages/ministers.html");
    ok("移动翻页可见（统一 ↔ 史料）", await mpage.locator(".pager").isVisible());
    const mWrap = await mpage.locator("#table .tbl-wrap").evaluate(el => ({
      sw: el.scrollWidth, cw: el.clientWidth, ox: getComputedStyle(el).overflowX
    }));
    ok("名臣总表窄屏可横滚（sw>cw，overflow-x:auto）",
      mWrap.sw > mWrap.cw && ["auto", "scroll"].includes(mWrap.ox), JSON.stringify(mWrap));
    const moved = await mpage.locator("#table .tbl-wrap").evaluate(el => { el.scrollLeft = 200; return el.scrollLeft > 0; });
    ok("名臣总表 scrollLeft 实际可动", moved);
    await mpage.locator("#table").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(250);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "26-ministers-mobile.png") });

    /* ---------- 移动：五霸页四役表横滚 ---------- */
    console.log("hegemons.html 移动:");
    await goto(mpage, "pages/hegemons.html");
    const wWrap = await mpage.locator("#wars .tbl-wrap").evaluate(el => ({
      sw: el.scrollWidth, cw: el.clientWidth, ox: getComputedStyle(el).overflowX
    }));
    ok("四役表窄屏可横滚（sw>cw，overflow-x:auto）",
      wWrap.sw > wWrap.cw && ["auto", "scroll"].includes(wWrap.ox), JSON.stringify(wWrap));
    const wMoved = await mpage.locator("#wars .tbl-wrap").evaluate(el => { el.scrollLeft = 200; return el.scrollLeft > 0; });
    ok("四役表 scrollLeft 实际可动", wMoved);
    await mpage.locator("#wars").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(250);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "27-hegemons-wars-mobile.png") });

    /* ---------- 移动：编年页筛选 ---------- */
    console.log("timeline.html 移动:");
    await goto(mpage, "pages/timeline.html");
    await mpage.locator('.filters button[data-f="战"]').click();
    await mpage.waitForTimeout(150);
    ok("移动筛选「战」→ " + EXPECT["战"] + " 条",
      (await mpage.locator(".tl li:not([hidden])").count()) === EXPECT["战"]);
    await mpage.locator('.filters button[data-f="all"]').click();
    await mpage.waitForTimeout(150);
    /* ---- 第 6 轮新增：跳转落点微标注 390px 专拍 ---- */
    await mpage.locator("#tl-jump-input").fill("297");
    await mpage.locator(".tl-jump-btn").click();
    await mpage.waitForTimeout(350);
    const mNearTxt = await mpage.locator(".tl li.tl-hit .tl-near").textContent().catch(() => "");
    ok("移动跳转前297 → 落前" + TL_JUMP_297.y + " 且微标注在位（第 6 轮）",
      (await mpage.locator(".tl li.tl-hit").getAttribute("data-year")) === String(TL_JUMP_297.y)
      && mNearTxt.includes("297") && mNearTxt.includes("差1年"), mNearTxt);
    ok("移动微标注无横向溢出（390px，第 6 轮）", (await overflowPx(mpage)) <= 1);
    await mpage.locator(".tl li.tl-hit").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(250);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "36-timeline-jumpnote-mobile.png") });

    /* ---------- 移动：礼与财五图懒加载（含郢爰） ---------- */
    console.log("ritual-economy.html 移动:");
    await goto(mpage, "pages/ritual-economy.html");
    const mImgs = await mpage.locator("main img").count();
    for (let i = 0; i < mImgs; i++) {
      await mpage.locator("main img").nth(i).scrollIntoViewIfNeeded();
      await mpage.waitForTimeout(350);
    }
    ok("移动 6 图懒加载滚动后全部加载（" + mImgs + " 张）",
      mImgs === 6 && await mpage.evaluate(() =>
        Array.from(document.querySelectorAll("main img")).every(im => im.complete && im.naturalWidth > 0)));
    await mctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => { /* ignore */ });
    server.kill("SIGKILL");
  }

  console.log("\n站点 JS/控制台错误: " + jsErrors.length + "（应为 0）");
  jsErrors.forEach(e => console.error("  ERR " + e));
  console.log("外部字体资源加载失败: " + extErrors.length + " 条（离线/代理环境预期，不计为站点错误）");
  extErrors.slice(0, 4).forEach(e => console.log("  (ext) " + String(e).slice(0, 120)));
  console.log(`\n${pass} passed, ${fail} failed${jsErrors.length ? "（含 " + jsErrors.length + " 个站点错误）" : ""}`);
  process.exit(fail || jsErrors.length ? 1 : 0);
})();
