/* ==========================================================================
   scripts/browser-regression.cjs — 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 7 个 HTML 页；
       另断言 13 个本地 URL（7 页 + 1 CSS + 5 JS）全 200（第 2 轮冒烟口径）；
     · 断言控制台/页面错误 0（站点自身脚本与本地资源零容忍；
       Google Fonts 外部请求失败记为"容忍"，不计入硬错误——离线环境所致）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 期望计数独立解析：时间轴事件数/轨别数取自 assets/js/timeline.js 的 EV
       数组（58 件、四轨），版权表行数取自 docs/image-manifest.json（27 帧），
       不手写死数字；
     · 首页：六路径卡 6、视觉图版 4、英雄统计 4、引文带、aria-current；
     · 时间轴：58 事件 / 58 年轨、轨别筛选（南轨亮 8 淡 50，与 EV 解析一致）、
       aria-pressed 同步；
     · 谱系：17 节点、点击北魏 → 详情面板、键盘 Enter 亦触发；制度志八卡；
        北朝经学传授谱撮要表 6 行＋关键人物／引文断言（第 4 轮新增，结构断言人工同步）；
     · 迁徙：5 路线按钮、r2 三 path 联动 shown、说明面板同步、再次点击关闭；
     · 石窟：六馆标签切换（aria-selected + .on）、各馆图版数（3/2/3/2/2/1）、
       "近年新事"小字带 12.5px（莫高/云冈两馆）、灯箱开合（点击 + Esc）；
     · 文化：四卷、清谈节、竹林七贤（第 3 轮新增）、弥勒像图注（443 铭并存说）、
       人物卡 2、图版 6；
     · 出处：版权表 27 行与 manifest 一致、计数文案、书目表 10 行；
     · 第 5 轮（维护复检）守卫断言：张猛龙碑条目“鲁郡（今山东曲阜）”（径正“兖州”）、
        dynasties 李业兴历名协调“又称《正光历》”（戊子历／正光历同历异名，径正）、
       制度志末卡互见句在位（第 5 轮微补）、炳灵寺图注标题“丹崖碧水”（径正残字）、
       世遗全称“丝绸之路：长安—天山廊道的路网”在位且无“廊道路网”讹形（径正）；
       页脚 build 随 2027-01 更新；
      · 第 6 轮（维护复检）守卫断言：index 引文带落款“问君何能尔，心远地自偏”
        （原“此界何须远”诸源无考，径正为《饮酒·其五》真句，正反双查）；
        dynasties 六条诏书六目“清心、敦教化、尽地利、擢贤良、恤狱讼、均赋役”
        （径正依《周书·苏绰传》，原讹文反查）；寒人卡戴法兴专权系前废帝世、
        “真天子／赝天子”对文，南齐“四户”“既总重权，势倾天下”
        （原误系孝武时、误归纪僧真，径正，正反双查）；culture“三十六门”
        （原“三六门”省文之讹，径正，正反双查）；
     · 移动：导航抽屉开合、宽内容不溢出、懒加载图像滚动后全部加载；
     · 截图按项目惯例存 screenshots/（01…11 编号帧，整页捕获，
       捕获前强制 reveal 显示并 eager 加载图片，见 docs/测试报告.md §四）。
   自带 HTTP 服务（端口 8104，第 5 轮按本轮任务书指定端口；8102/8084 被他进程占用，不可用；
   第 4 轮曾用 8101），结束时确保关闭服务与浏览器、无残留进程。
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
const PORT = 8104;
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "screenshots");

const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/dynasties.html", "pages/migration.html",
  "pages/grottoes.html", "pages/culture.html", "pages/sources.html"
];
/* 第 2 轮冒烟口径的 13 个本地 URL：7 页 + 1 CSS + 5 JS */
const ASSET_URLS = [
  "assets/css/style.min.css",
  "assets/js/main.js", "assets/js/timeline.js", "assets/js/migration.js",
  "assets/js/lineage.js", "assets/js/grottoes.js"
];

/* ---------- 期望值独立解析（不手写死数字） ---------- */
const TL_SRC = fs.readFileSync(path.join(ROOT, "assets", "js", "timeline.js"), "utf8");
const EV = [...TL_SRC.matchAll(/\[\s*(\d{3})\s*,\s*"(jin|north|south|culture)"\s*,/g)]
  .map(m => ({ y: parseInt(m[1], 10), k: m[2] }));
const N_EVT = EV.length;                                   /* 58 */
const N_YEAR = new Set(EV.map(e => e.y)).size;              /* 58 年轨 */
const KIND = { jin: 0, north: 0, south: 0, culture: 0 };
EV.forEach(e => { KIND[e.k]++; });
const MAN = JSON.parse(fs.readFileSync(path.join(ROOT, "docs", "image-manifest.json"), "utf8"));
const N_IMG = MAN.length;                                   /* 27 */

/* 石窟六馆图版数（grottoes.html 静态结构） */
const GALLERY = { "gp-mogao": 3, "gp-yungang": 2, "gp-longmen": 3, "gp-mai": 2, "gp-bing": 2, "gp-tian": 1 };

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
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { server.kill("SIGKILL"); } catch (e) { /* ignore */ }
    process.exit(2);
  }, 420000);

  let browser = null;
  const errors = [];      // 站点 JS/控制台错误（硬性 0）
  const tolerated = [];   // 外部字体请求失败（离线环境容忍）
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
      page.setDefaultTimeout(8000);
      page.on("console", m => {
        if (m.type() !== "error") return;
        const url = (m.location() && m.location().url) || "";
        const txt = m.text().slice(0, 200);
        if (/fonts\.(googleapis|gstatic)\.com/.test(url)) { tolerated.push(url + " :: " + txt); return; }
        errors.push(page.url() + " :: " + txt);
      });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      page.on("requestfailed", r => {
        const u = r.url();
        if (/fonts\.(googleapis|gstatic)\.com/.test(u)) return;
        errors.push(page.url() + " :: REQFAIL " + u + " " + (r.failure() ? r.failure().errorText : ""));
      });
      return { ctx, page };
    }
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
    /* 整页截图前处理：reveal 强制显示 + 图片 eager + 滚一遍触发懒加载 */
    async function prepareShot(page) {
      await page.evaluate(() => {
        document.querySelectorAll(".reveal").forEach(el => { el.style.opacity = "1"; el.style.transform = "none"; });
        document.querySelectorAll("img[loading='lazy']").forEach(im => { im.loading = "eager"; });
      });
      await page.evaluate(async () => {
        const h = document.body.scrollHeight;
        for (let y = 0; y <= h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(450);
    }
    async function shot(page, name) {
      await prepareShot(page);
      await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: true });
      console.log("  📷 " + name);
    }
    /* 全页图像加载检查（含 <picture> 选中的 webp 源）。
       注：main.js 动态创建的灯箱占位 <img> 无 src（naturalWidth=0 属正常），
       故只检查带 src 的图像；lazy 图先强制 eager 并滚一遍再判。 */
    async function allImgsLoaded(page, label) {
      await page.evaluate(() => {
        document.querySelectorAll("img[loading='lazy']").forEach(im => { im.loading = "eager"; });
      });
      await page.evaluate(async () => {
        const h = document.body.scrollHeight;
        for (let y = 0; y <= h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(600);
      const n = await page.evaluate(() => document.querySelectorAll("img[src]").length);
      const bad = await page.evaluate(() =>
        Array.from(document.querySelectorAll("img[src]")).filter(im => !im.complete || im.naturalWidth === 0)
          .map(im => im.currentSrc || im.src));
      ok(label + "：全部图像加载完成（" + n + " 张）", bad.length === 0, bad.slice(0, 4).join(","));
    }

    /* ================= 13 个本地 URL 冒烟 ================= */
    console.log("本地 URL 冒烟（13 个）:");
    for (const u of [...PAGES, ...ASSET_URLS]) {
      const r = await fetch(BASE + "/" + u).catch(() => null);
      ok("URL 200 " + u, r && r.ok, r ? "HTTP " + r.status : "fetch 失败");
    }

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900 · 7 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await goto(dpage, u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      await allImgsLoaded(dpage, u);
    }

    /* ---------- 桌面：首页 ---------- */
    console.log("index.html:");
    await goto(dpage, "index.html");
    ok("首页 aria-current", await dpage.locator('.nav a[aria-current="page"]').textContent().then(t => t.includes("首页")));
    ok("六条学习路径卡 6 张", (await dpage.locator("#nav-cards article.card").count()) === 6);
    ok("本期视觉图版 4 帧", (await dpage.locator("#highlights figure.plate").count()) === 4);
    ok("英雄统计 4 组", (await dpage.locator(".hero-stats .hstat").count()) === 4);
    ok("引文带陶渊明句", await bodyHas(dpage, "采菊东篱下，悠然见南山"));
    ok("页脚 build 2027-01", (await dpage.locator(".fine").first().textContent()).includes("build 2027-01"));
    /* 第 6 轮新增：径正守卫——引文带落款原“此界何须远”诸源无考，径正为《饮酒·其五》“问君何能尔，心远地自偏”（正反双查） */
    const idxTxt = await dpage.locator("body").textContent();
    ok("index 引文带落款“问君何能尔，心远地自偏”（第 6 轮径正，无“此界何须远”）", idxTxt.includes("问君何能尔，心远地自偏") && !idxTxt.includes("此界何须远"));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "01-index-desktop.png"), fullPage: true });
    console.log("  📷 01-index-desktop.png");

    /* ---------- 桌面：时间轴（筛选 + 计数独立解析） ---------- */
    console.log("timeline.html:");
    await goto(dpage, "pages/timeline.html");
    await dpage.waitForSelector("#tl-body .tl-ev", { timeout: 8000 });
    ok("事件 " + N_EVT + " 件（与 timeline.js EV 一致）", (await dpage.locator("#tl-body .tl-ev").count()) === N_EVT,
      "got " + (await dpage.locator("#tl-body .tl-ev").count()));
    ok("年轨 " + N_YEAR + " 条", (await dpage.locator("#tl-body .tl-track").count()) === N_YEAR);
    ok("轨别 chips 5 个（全部+四轨）", (await dpage.locator(".tl-controls .chip").count()) === 5);
    await dpage.locator('.tl-controls .chip[data-kind="south"]').click();
    await dpage.waitForTimeout(200);
    const southLit = await dpage.locator("#tl-body .tl-ev:not(.dim)").count();
    ok("筛选南轨 → 亮 " + KIND.south + " 件", southLit === KIND.south, "got " + southLit);
    ok("筛选南轨 → 淡 " + (N_EVT - KIND.south) + " 件", (await dpage.locator("#tl-body .tl-ev.dim").count()) === N_EVT - KIND.south);
    ok("南轨 chip aria-pressed=true", await dpage.locator('.chip[data-kind="south"]').getAttribute("aria-pressed").then(a => a === "true"));
    await dpage.locator('.tl-controls .chip[data-kind="all"]').click();
    await dpage.waitForTimeout(200);
    ok("恢复全部 → 无淡出", (await dpage.locator("#tl-body .tl-ev.dim").count()) === 0);
    /* 第 5 轮新增：径正守卫——张猛龙碑立碑地“兖州”改“鲁郡（今山东曲阜）”（碑为鲁郡太守清颂，曲阜属鲁郡、鲁郡属兖州而州治在瑕丘） */
    ok("张猛龙碑条目作“鲁郡（今山东曲阜）”（第 5 轮径正）", await bodyHas(dpage, "鲁郡（今山东曲阜）"));
    await shot(dpage, "02-timeline-desktop.png");

    /* ---------- 桌面：谱系 ---------- */
    console.log("dynasties.html:");
    await goto(dpage, "pages/dynasties.html");
    ok("谱系节点 17 个", (await dpage.locator(".lg-node").count()) === 17);
    await dpage.locator('.lg-node[data-id="bw"]').click();
    await dpage.waitForTimeout(150);
    ok("点击北魏 → 详情面板同步", await bodyHas(dpage, "北魏", "386—534"));
    await dpage.locator('.lg-node[data-id="sui"]').focus();
    await dpage.keyboard.press("Enter");
    await dpage.waitForTimeout(150);
    ok("键盘 Enter 亦触发（隋）", await bodyHas(dpage, "589 年灭陈"));
    const instN = await dpage.evaluate(() => {
      const sec = Array.from(document.querySelectorAll("section.juan"))
        .find(s => (s.textContent || "").includes("制度志"));
      return sec ? sec.querySelectorAll("article.card").length : -1;
    });
    ok("制度志八卡", instN === 8, "got " + instN);
    /* 第 4 轮新增：北朝经学传授谱撮要表（结构断言，人工同步——表行数与页面 tbody 对应） */
    const trN = await dpage.evaluate(() => {
      const sec = Array.from(document.querySelectorAll("section.juan"))
        .find(s => (s.textContent || "").includes("制度志"));
      const tb = sec ? sec.querySelector("table.tbl tbody") : null;
      return tb ? tb.querySelectorAll("tr").length : -1;
    });
    ok("北朝经学传授谱撮要表 6 行（第 4 轮新增）", trN === 6, "got " + trN);
    ok("传授谱表含关键人物（徐遵明/卢景裕/熊安生/刘献之/李业兴/戊子历）",
      await bodyHas(dpage, "徐遵明", "卢景裕", "熊安生", "刘献之", "李业兴", "戊子历"));
    ok("传授谱表引文在位（郭茂之门/安生门人/二刘之门/服氏精微/业兴之为也）",
      await bodyHas(dpage, "多出郭茂之门", "多是安生门人", "二刘之门", "服氏之精微", "业兴之为也"));
    ok("传授谱表导语引南北学风语", await bodyHas(dpage, "南人约简，得其英华", "北学深芜，穷其枝叶"));
    /* 第 5 轮新增：径正守卫——制度志末卡历名与传授谱表协调（戊子历／正光历同历异名）+ 卡末互见句 */
    ok("李业兴历名协调（正光三年奏行《戊子历》，又称《正光历》）", await bodyHas(dpage, "正光三年奏行《戊子历》", "又称《正光历》"));
    ok("制度志末卡互见句在位（传经师承之谱下详传授谱表）", await bodyHas(dpage, "其传经师承之谱，下详“北朝经学传授谱 · 撮要”表"));
    /* 第 6 轮新增：径正守卫——六条诏书六目依《周书·苏绰传》径正（原“尽地方之情”等讹文）；
       寒人卡戴法兴“悉决法兴之手”系前废帝世（原误系孝武时）、“势倾天下”属南齐“四户”舍人（原误归纪僧真） */
    const dynTxt = await dpage.locator("body").textContent();
    ok("dynasties 六条诏书六目在位、无“尽地方之情”讹形（第 6 轮径正）", dynTxt.includes("清心、敦教化、尽地利、擢贤良、恤狱讼、均赋役") && !dynTxt.includes("尽地方之情"));
    ok("dynasties 寒人卡：戴法兴专权系前废帝世、“真天子／赝天子”对文（第 6 轮径正）", dynTxt.includes("前废帝世") && dynTxt.includes("凡诏敕施为，悉决法兴之手") && dynTxt.includes("赝天子") && !dynTxt.includes("悉决于法兴之手"));
    ok("dynasties 寒人卡：南齐“四户”“既总重权，势倾天下”、不系纪僧真（第 6 轮径正）", dynTxt.includes("世谓之四户") && dynTxt.includes("既总重权，势倾天下") && !dynTxt.includes("纪僧真"));
    await shot(dpage, "03-dynasties-desktop.png");

    /* ---------- 桌面：迁徙 ---------- */
    console.log("migration.html:");
    await goto(dpage, "pages/migration.html");
    ok("路线按钮 5 个", (await dpage.locator(".route-btns .chip").count()) === 5);
    ok("默认 r1 显示（3 条 path）", (await dpage.locator('.route[data-route="r1"].shown').count()) === 3);
    await dpage.locator('.route-btns .chip[data-route="r2"]').click();
    await dpage.waitForTimeout(250);
    ok("点 r2 → 3 条 path shown", (await dpage.locator('.route[data-route="r2"].shown').count()) === 3);
    ok("说明面板同步永嘉南渡", await bodyHas(dpage, "永嘉南渡"));
    ok("r2 文字标注随路线显隐", (await dpage.locator('.rlabel[data-route="r2"].shown').count()) === 1);
    await dpage.locator('.route-btns .chip[data-route="r2"]').click();
    await dpage.waitForTimeout(150);
    ok("再点 r2 → 关闭", (await dpage.locator('.route[data-route="r2"].shown').count()) === 0);
    ok("关闭后说明面板回默认五胡内迁（第 3 轮修复）", await bodyHas(dpage, "五胡内迁"));
    ok("参考舆图双图版在位", await bodyHas(dpage, "参考舆图 · 约400年形势", "参考舆图 · 衣冠南渡示意"));
    await shot(dpage, "04-migration-desktop.png");

    /* ---------- 桌面：石窟 ---------- */
    console.log("grottoes.html:");
    await goto(dpage, "pages/grottoes.html");
    ok("六馆标签 6 个", (await dpage.locator(".gtab").count()) === 6);
    for (const [panel, n] of Object.entries(GALLERY)) {
      await dpage.locator('.gtab[data-panel="' + panel + '"]').click();
      await dpage.waitForTimeout(120);
      const on = await dpage.locator("#" + panel).evaluate(el => el.classList.contains("on"));
      const g = await dpage.locator("#" + panel + " figure.plate").count();
      ok(panel + "：面板切换 + 图版 " + n + " 帧", on && g === n, "on=" + on + " got=" + g);
    }
    await dpage.locator('.gtab[data-panel="gp-mogao"]').click();
    await dpage.waitForTimeout(120);
    for (const pid of ["gp-mogao", "gp-yungang"]) {
      await dpage.locator('.gtab[data-panel="' + pid + '"]').click();
      await dpage.waitForTimeout(120);
      const fs = await dpage.locator("#" + pid + " p", { hasText: "近年新事" }).first()
        .evaluate(el => getComputedStyle(el).fontSize).catch(() => "0px");
      ok(pid + "：近年新事小字带 12.5px", fs === "12.5px", "got " + fs);
    }
    /* 第 5 轮新增：径正守卫——炳灵寺图注标题残字（“丹崖碧水的”→“丹崖碧水”）+ 世遗全称 */
    const bingCaption = await dpage.evaluate(() => {
      const fig = Array.from(document.querySelectorAll("#gp-bing figcaption")).find(f => (f.textContent || "").includes("丹霞与黄河"));
      const b = fig ? fig.querySelector("b") : null;
      return b ? b.textContent.trim() : null;
    });
    ok("炳灵寺图注标题“丹崖碧水”（第 5 轮径正残字）", bingCaption === "丹崖碧水", "got " + bingCaption);
    const gtxt = await dpage.locator("body").textContent();
    ok("世遗全称“丝绸之路：长安—天山廊道的路网”在位、无“廊道路网”讹形", gtxt.includes("长安—天山廊道的路网") && !gtxt.includes("廊道路网"));
    await dpage.locator('.gtab[data-panel="gp-mogao"]').click();
    await dpage.waitForTimeout(120);
    await dpage.locator("#gp-mogao figure.plate img").first().click();
    await dpage.waitForTimeout(250);
    ok("灯箱打开", await dpage.locator(".lightbox.open").count() === 1);
    await dpage.keyboard.press("Escape");
    await dpage.waitForTimeout(200);
    ok("Esc 关闭灯箱", (await dpage.locator(".lightbox.open").count()) === 0);
    await shot(dpage, "05-grottoes-desktop.png");

    /* ---------- 桌面：文化 ---------- */
    console.log("culture.html:");
    await goto(dpage, "pages/culture.html");
    ok("四卷结构", await bodyHas(dpage, "诗与文", "书与画", "算与天", "佛与道"));
    ok("清谈节在位", await bodyHas(dpage, "魏晋风度 · 清谈"));
    ok("竹林七贤（第 3 轮新增，任诞首则）", await bodyHas(dpage, "竹林七贤", "肆意酣畅"));
    ok("弥勒像图注含 443 铭与并存说", await bodyHas(dpage, "北魏铜弥勒像", "太平真君四年", "两说并存"));
    ok("人物卡 2 张（陶渊明/祖冲之）", (await dpage.locator(".person").count()) === 2);
    ok("图版 6 帧", (await dpage.locator("figure.plate").count()) === 6);
    /* 第 6 轮新增：径正守卫——《世说新语》门数“三十六门”（原“三六门”省文之讹，正反双查） */
    const cultTxt = await dpage.locator("body").textContent();
    ok("culture“三十六门”在位、无“三六门”讹形（第 6 轮径正）", cultTxt.includes("三十六门") && !cultTxt.includes("三六门"));
    await shot(dpage, "06-culture-desktop.png");

    /* ---------- 桌面：出处 ---------- */
    console.log("sources.html:");
    await goto(dpage, "pages/sources.html");
    const rowN = await dpage.locator("#cr-rows tr").count();
    ok("版权表 " + N_IMG + " 行（与 manifest 一致）", rowN === N_IMG, "got " + rowN);
    ok("计数文案 " + N_IMG, (await dpage.locator("#cr-count").textContent()).trim() === String(N_IMG));
    const missing = await dpage.evaluate((names) => {
      const txt = document.body.textContent;
      return names.filter(n => !txt.includes(n));
    }, MAN.map(m => m.local.split("/").pop()));
    ok("manifest 全部文件名见于版权表", missing.length === 0, missing.join(","));
    const bookN = await dpage.evaluate(() => {
      const tb = document.querySelector("table tbody");
      return tb ? tb.querySelectorAll("tr").length : -1;
    });
    ok("正史书目表 10 行", bookN === 10, "got " + bookN);
    await shot(dpage, "07-sources-desktop.png");
    await dctx.close();

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844 · 7 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await goto(mpage, u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status : "goto 失败");
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
    }

    console.log("index.html 移动:");
    await goto(mpage, "index.html");
    await mpage.locator(".nav-toggle").click();
    await mpage.waitForTimeout(200);
    ok("移动菜单可展开（.nav.open + aria-expanded）", await mpage.evaluate(() => {
      const nav = document.getElementById("nav"), t = document.querySelector(".nav-toggle");
      return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
    }));
    await mpage.locator(".nav-toggle").click();
    ok("移动菜单可收起", await mpage.evaluate(() => !document.getElementById("nav").classList.contains("open")));
    await shot(mpage, "08-index-mobile.png");

    console.log("timeline.html 移动:");
    await goto(mpage, "pages/timeline.html");
    await mpage.waitForSelector("#tl-body .tl-ev", { timeout: 8000 });
    await mpage.locator('.tl-controls .chip[data-kind="north"]').click();
    await mpage.waitForTimeout(200);
    ok("移动筛选北轨 → 亮 " + KIND.north + " 件", (await mpage.locator("#tl-body .tl-ev:not(.dim)").count()) === KIND.north);
    await mpage.locator('.tl-controls .chip[data-kind="all"]').click();
    await shot(mpage, "09-timeline-mobile.png");

    console.log("migration.html 移动:");
    await goto(mpage, "pages/migration.html");
    await mpage.locator('.route-btns .chip[data-route="r4"]').click();
    await mpage.waitForTimeout(200);
    ok("移动 r4（迁洛）→ 1 条 path shown", (await mpage.locator('.route[data-route="r4"].shown').count()) === 1);
    ok("移动说明面板同步", await bodyHas(mpage, "平城—洛阳"));
    await shot(mpage, "10-migration-mobile.png");

    console.log("grottoes.html 移动:");
    await goto(mpage, "pages/grottoes.html");
    await mpage.locator('.gtab[data-panel="gp-yungang"]').click();
    await mpage.waitForTimeout(150);
    ok("移动切换云冈馆", await mpage.locator("#gp-yungang").evaluate(el => el.classList.contains("on")));
    const fsMob = await mpage.locator("#gp-yungang p", { hasText: "近年新事" }).first()
      .evaluate(el => getComputedStyle(el).fontSize).catch(() => "0px");
    ok("移动近年新事小字带仍 12.5px 可读", fsMob === "12.5px", "got " + fsMob);
    await mpage.locator('.gtab[data-panel="gp-mogao"]').click();
    await mpage.waitForTimeout(150);
    await shot(mpage, "11-grottoes-mobile.png");

    /* 移动：其余两页图像加载（timeline/migration 已滚过；补 dynasties/culture/sources） */
    for (const u of ["pages/dynasties.html", "pages/culture.html", "pages/sources.html"]) {
      await goto(mpage, u);
      await mpage.evaluate(async () => {
        const h = document.body.scrollHeight;
        for (let y = 0; y <= h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); }
      });
      await mpage.waitForTimeout(300);
      await allImgsLoaded(mpage, u + " 移动");
    }
    await mctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => { /* ignore */ });
    server.kill("SIGKILL");
  }

  console.log("\n站点控制台/页面错误: " + errors.length + "（站点自身资源零容忍）");
  errors.forEach(e => console.error("  ERR " + e));
  console.log("外部字体请求失败（容忍，不计错误）: " + tolerated.length);
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();