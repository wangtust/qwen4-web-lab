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
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 12 页；
     · 断言控制台/页面错误 0（外部字体加载失败除外，单独计数）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 时间轴交互：年代按钮切换（947）、大事筛选（兵戈/全部）；
     · 第 2—3 轮新增内容在位断言：正统之辨（#zhengtong）、楚马氏治理与
       诸子争立扩写、闽"海上之国"海贸扩写、钱俶小传（17 篇）、
       司马光语《涑水记闻》卷次；
     · 第 4 轮新增内容在位断言：楚末季收束（刘言—周行逢—入宋）、钱俶墓志旁证
       （洛阳博物馆/邓俶/举千乘之重）、reforms 修法文教扩写（大周刑统/宋刑统/田敏）、
       fanzhen 赋税留州径正；
      · 第 5 轮新增内容在位断言：南平三段核验径正（马景凤翔杀数/密诏刘训/高赖子释文/孙光宪叱语）、北汉小传扩写（刘知远族弟/称侄依契丹/高平之败/自在将军）；
      · 第 6 轮新增内容在位断言：北汉终局（继颙银冶/太宗决策/石岭关蜡书/箭与马槵/继元降与杨业/得州县户口数）、钱俶谥册（以忠孝保社稷）、963 荆湖注（州数诸书互异）；
     · 12 幅图像 credits.json 逐幅 HTTP 可达 + 各页 <img> 全部加载；
     · 移动端菜单开合；
     · 截图按项目惯例存 docs/screenshots/（desktop- 与 mobile- 前缀）。
   自带 HTTP 服务（端口 8103，可用环境变量 REG_PORT 覆盖），结束时确保关闭服务与浏览器、无残留进程。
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
const PORT = Number(process.env.REG_PORT || 8103);
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");

const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/background.html", "pages/dynasties.html",
  "pages/kingdoms.html", "pages/fanzhen.html", "pages/south.html",
  "pages/reforms.html", "pages/song.html", "pages/compare.html",
  "pages/figures.html", "pages/sources.html"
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
    /* 当前页所有 <img> 是否加载成功（逐段下滚触发 loading="lazy"，带重试） */
    async function imgsOk(page) {
      for (let round = 0; round < 3; round++) {
        await page.evaluate(async () => {
          const h = document.documentElement.scrollHeight;
          for (let y = 0; y <= h; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); }
        });
        await page.waitForTimeout(1200);
        const bad = await page.evaluate(() => Array.from(document.images).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute("src")));
        if (bad.length === 0) return [];
        if (round === 2) return bad;
      }
      return [];
    }
    async function bodyHas(page, ...strs) {
      const txt = await page.locator("body").textContent();
      return strs.every(s => txt.includes(s));
    }

    /* ---------- 桌面视口：12 页遍历（溢出 + 控制台 + 图像） ---------- */
    console.log("桌面 1280×900 · 12 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await dpage.goto(BASE + "/" + u, { waitUntil: "networkidle", timeout: 20000 }).catch(e => null);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      const badImgs = await imgsOk(dpage);
      ok("图像全部加载 " + u, badImgs.length === 0, badImgs.join(","));
    }

    /* ---------- 桌面：时间轴交互 ---------- */
    console.log("timeline.html 交互:");
    await dpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    const eraBtns = await dpage.locator("#mapEraBtns button").count();
    ok("年代按钮已生成（≥6 个年代）", eraBtns >= 6, "got " + eraBtns);
    ok("疆域图 SVG 已渲染", await dpage.locator("#mapStage svg").count() === 1);
    await dpage.locator("#mapEraBtns button", { hasText: "947 年" }).click();
    await dpage.waitForTimeout(400);
    const cap947 = await dpage.locator("#mapCaption").textContent();
    ok("切至 947 年图注更新", cap947.includes("947"), cap947.slice(0, 60));
    ok("947 图斑已渲染（≥6 个区域分组）", await dpage.locator("#mapStage svg g").count() >= 6, "g=" + (await dpage.locator("#mapStage svg g").count()));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-timeline-947.png") });
    const evtAll = await dpage.locator("#evtList .evt").count();
    await dpage.locator("[data-evt-filter='war']").click();
    await dpage.waitForTimeout(200);
    const evtWar = await dpage.locator("#evtList .evt").count();
    ok("大事筛选：兵戈子集 < 全部", evtWar > 0 && evtWar < evtAll, "all=" + evtAll + " war=" + evtWar);
    ok("兵戈条目均带 war 类", await dpage.evaluate(() => Array.from(document.querySelectorAll("#evtList .evt")).every(e => e.className.includes("war"))));
    await dpage.locator("[data-evt-filter='all']").click();
    ok("筛选复原", (await dpage.locator("#evtList .evt").count()) === evtAll);
    ok("963 荆湖注在位（凡得州十四/宋太祖纪作州十四）", await bodyHas(dpage, "凡得州十四", "宋太祖纪作州十四"));

    /* ---------- 桌面：第 2—3 轮新增内容断言 ---------- */
    console.log("新增内容断言（桌面）:");
    await dpage.goto(BASE + "/pages/dynasties.html", { waitUntil: "networkidle" });
    ok("dynasties #zhengtong 锚点在位", await dpage.locator("#zhengtong").count() === 1);
    ok("正统之辨内容在位（伪梁/绝统）", await bodyHas(dpage, "伪梁", "绝统"));

    await dpage.goto(BASE + "/pages/kingdoms.html", { waitUntil: "networkidle" });
    ok("闽·海贸扩写在位", await bodyHas(dpage, "招来海中蛮夷商贾", "甘棠港", "岁遣使泛海", "登、莱"));
    ok("楚·治理扩写在位", await bodyHas(dpage, "关市无征", "地大力完", "听民自造茶", "高郁"));
    ok("楚·诸子争立在位（边镐/希崇）", await bodyHas(dpage, "边镐", "马希崇", "衡山"));
    ok("楚·末季收束在位（刘言/周行逢/张文表/湖湘悉平）", await bodyHas(dpage, "刘言", "周行逢", "张文表", "湖湘悉平"));
    ok("不采之说未混入（众驹争槽）", !(await bodyHas(dpage, "众驹争槽")));
    ok("南平·马景凤翔核验在位（杀其九千余人/景死之，无「斩首九千余级」）", await bodyHas(dpage, "杀其九千余人", "景死之") && !(await bodyHas(dpage, "斩首九千余级")));
    ok("南平·密诏径正在位（密诏襄州刘训图之，无「赖密诏夜斩关」）", await bodyHas(dpage, "密诏襄州刘训图之") && !(await bodyHas(dpage, "赖密诏夜斩关")));
    ok("南平·高赖子释文与夏口之应在位（犹言无赖/魏璘/中间两绝）", await bodyHas(dpage, "高赖子", "犹言无赖", "魏璘", "中间两绝"));
    ok("南平·孙光宪叱语与李景威死难在位（且中国自周世宗时/扼吭而死/三州十七县/凡五十七年）", await bodyHas(dpage, "且中国自周世宗时", "扼吭而死", "三州十七县", "凡五十七年"));
    ok("北汉·小传扩写在位（刘知远/乾祐/称侄/依契丹为援）", await bodyHas(dpage, "刘知远", "乾祐", "称侄", "依契丹为援"));
    ok("北汉·高平与自在将军在位（高平/折德扆/自在将军/误趋平阳）", await bodyHas(dpage, "高平", "折德扆", "自在将军", "误趋平阳"));
    ok("北汉·继颙银冶在位（继颙/柏谷/宝兴军/岁千斤）", await bodyHas(dpage, "继颙", "柏谷", "宝兴军", "岁千斤"));
    ok("北汉·太宗决策在位（太原我必取之/薛居正/事同而势异）", await bodyHas(dpage, "太原我必取之", "薛居正", "事同而势异"));
    ok("北汉·石岭关蜡书在位（郭进/蜡书/徇于城下）", await bodyHas(dpage, "郭进", "蜡书", "徇于城下"));
    ok("北汉·箭与马槵在位（此箭为我蓄也/马槵/李勋）", await bodyHas(dpage, "此箭为我蓄也", "马槵", "李勋"));
    ok("北汉·继元降与杨业在位（纱帽/待罪台下/复姓杨氏）", await bodyHas(dpage, "纱帽", "待罪台下", "复姓杨氏"));
    ok("北汉·得州县户口数在位（三万五千二百二十/平晋县/榆次）", await bodyHas(dpage, "三万五千二百二十", "平晋县", "榆次"));
    ok("北汉·拼合引文清零（「其国又拜」不存）", !(await bodyHas(dpage, "其国又拜")));
    await dpage.locator("h3", { hasText: "北汉 · 唯一的北方政权" }).scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-kingdoms.png") });

    await dpage.goto(BASE + "/pages/figures.html", { waitUntil: "networkidle" });
    ok("figures 标题为十七篇", (await dpage.title()).includes("十七篇"));
    ok("小传卡片 17 篇", (await dpage.locator(".fig-card").count()) === 17, "got " + (await dpage.locator(".fig-card").count()));
    ok("钱俶小传在位（忠懿/本名弘俶）", await bodyHas(dpage, "钱俶", "忠懿", "本名弘俶"));
    ok("钱俶墓志旁证在位（洛阳博物馆/邓俶墓志/举千乘之重）", await bodyHas(dpage, "洛阳博物馆", "邓俶墓志", "举千乘之重"));
    ok("钱俶·谥册径正在位（以忠孝保社稷，「以孝理事中原」清零）", (await bodyHas(dpage, "以忠孝保社稷")) && !(await bodyHas(dpage, "以孝理事中原")));
    ok("李煜小传仍在（径正派单：原已存在）", await bodyHas(dpage, "李煜", "南唐后主"));
    await dpage.locator(".fig-grid").screenshot({ path: path.join(SHOT_DIR, "desktop-figures.png") });

    await dpage.goto(BASE + "/pages/song.html", { waitUntil: "networkidle" });
    ok("司马光语已补卷次（涑水记闻）", await bodyHas(dpage, "涑水记闻", "自韩氏之外，不戮一人而得天下"));

    await dpage.goto(BASE + "/pages/reforms.html", { waitUntil: "networkidle" });
    ok("reforms 修法文教扩写在位（大周刑统/宋刑统/田敏）", await bodyHas(dpage, "大周刑统", "宋刑统", "田敏"));

    await dpage.goto(BASE + "/pages/fanzhen.html", { waitUntil: "networkidle" });
    ok("fanzhen 径正在位（赋税留州，无「赋赋」误字）", await bodyHas(dpage, "赋税留州") && !(await bodyHas(dpage, "赋赋留州")));

    await dpage.goto(BASE + "/pages/south.html", { waitUntil: "networkidle" });
    ok("卷六三新图注在位（金刚经/会棋/五台山）", await bodyHas(dpage, "金刚经", "会棋", "五台山"));

    await dpage.goto(BASE + "/pages/sources.html", { waitUntil: "networkidle" });
    const rows = await dpage.locator("table.tbl tbody tr").count();
    ok("sources 版权表 12 行", rows === 12, "got " + rows);

    /* ---------- 桌面：credits.json 12 幅图像 HTTP 可达 ---------- */
    console.log("credits.json 图像可达性:");
    const credits = await dpage.evaluate(async (base) => {
      const r = await fetch(base + "/assets/images/credits.json");
      const list = await r.json();
      const out = [];
      for (const it of list) {
        const res = await fetch(base + "/" + it.file, { method: "HEAD" });
        out.push(it.file + ":" + res.status);
      }
      return { n: list.length, out };
    }, BASE);
    ok("credits.json 共 12 幅", credits.n === 12, "got " + credits.n);
    ok("12 幅图像全部 200", credits.out.every(s => s.endsWith(":200")), credits.out.filter(s => !s.endsWith(":200")).join(","));
    await dctx.close();

    /* ---------- 移动视口：12 页遍历 + 菜单开合 ---------- */
    console.log("移动 390×844 · 12 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await mpage.goto(BASE + "/" + u, { waitUntil: "networkidle", timeout: 20000 }).catch(e => null);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
    }
    await mpage.goto(BASE + "/index.html", { waitUntil: "networkidle" });
    await mpage.locator(".nav-toggle").click();
    await mpage.waitForTimeout(250);
    ok("移动菜单可展开（nav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.querySelector(".main-nav"), t = document.querySelector(".nav-toggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    await mpage.locator(".nav-toggle").click();
    ok("移动菜单可收起", await mpage.evaluate(() => !document.querySelector(".main-nav").classList.contains("open")));

    await mpage.goto(BASE + "/pages/figures.html", { waitUntil: "networkidle" });
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-figures.png") });
    await mpage.goto(BASE + "/pages/kingdoms.html", { waitUntil: "networkidle" });
    await mpage.locator("h3", { hasText: "北汉 · 唯一的北方政权" }).scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-kingdoms.png") });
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
