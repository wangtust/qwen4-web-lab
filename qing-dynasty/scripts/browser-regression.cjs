/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（第 3 轮引入，仿 ming/半导体/五胡惯例）
   playwright-core + 缓存 chromium headless shell；自启本地 HTTP 服务，用后即停。

   运行（均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules
     node scripts/browser-regression.cjs
   可选环境变量：PW_PORT（默认 8123）、PW_CORE、CHROME_PATH。
   注：playwright-core 在 /tmp/opencode/node_modules（/tmp/opencode/shot/node_modules
   只有 playwright 无 core），脚本内置多路径回退。

   覆盖：
     · 桌面 1280×900 + 移动 390×844 双视口遍历全部 13 页（index + 12 pages）；
     · 断言控制台/页面错误 0（外部字体网络噪声除外）、无横向溢出（≤1px 容差）、
       全部 <img> 加载成功（逐段下滚触发 loading="lazy"，带重试）；
     · 第 3 轮重点：science 历狱「十谬」与荣亲王葬期案、society 秘密社会/教案段与
       苦力贸易·满汉通婚两处径正表述、culture 京剧/熙朝雅颂集、figures 使臣组 4 人
       与画像、timeline 六类筛选、index 数字带口径说明（1741 卡）、
       economy 雍正祭先农坛图、emperors 清东陵图、sources 未用档案类型示例；
     · 第 4 轮重点：licenses 图像许可页（81 幅逐图许可、统计、生成说明）、各页页脚
       「逐图许可/图像许可」链接、timeline 74 件（r4 增日升昌票号/户部银行，径正
       保路运动「干国」误字）、figures 27 幅画像（r4 增鳌拜）；
     · 第 5 轮重点：figures 28 幅画像（r5 增多铎）、7 幅「登记未采用」图全部上页
       （culture 沈阳故宫/祈年殿、emperors 载湉读书像/金瓯永固杯、society 亚历山大
       《中国服装》、science 海国图志、history 1820 疆域图）、licenses 82 幅且未采用
       备案清零、emperors 径正同治卡「载湉」→「载淳」与卒年 1875 年 1 月；
      · 第 6 轮重点（维护性复检）：r6 径正 8 处（多尔衮「替尔复仇」→「代明雪愤」、
        僧格林沁「北塘、大沽」→「1859 大沽」、关天培「第一位一品大员」降格、邓世昌
        引语改可考直引、顺治「临终受洗」无据删改、道光「外患内忧」伪引号降格、
        慈禧/history「奕发动」脱字补「䜣」×2）、sources↔science/society 内容互链、
        prefers-reduced-motion: reduce 分支（CSS+JS）浏览器级验证；
     · 截图存 docs/screenshots/（qing-d-*.png / qing-m-*.png）。
   硬超时保险：任何异常都确保服务与浏览器退出，无残留进程。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn } = require("child_process");

/* ---------- playwright-core 解析（多路径回退） ---------- */
function loadPlaywright() {
  const candidates = [
    process.env.PW_CORE || null,
    "playwright-core",
    "/tmp/opencode/node_modules/playwright-core",
    "/tmp/opencode/shot/node_modules/playwright-core",
    "/tmp/opencode/lab-optimizer/pwtest/node_modules/playwright-core"
  ].filter(Boolean);
  for (const c of candidates) {
    try { return require(c); } catch (e) { /* 下一个 */ }
  }
  console.error("找不到 playwright-core：请 export NODE_PATH=<含 playwright-core 的 node_modules> 或设 PW_CORE");
  process.exit(2);
}
const { chromium } = loadPlaywright();

const ROOT = path.join(__dirname, "..");
const PORT = process.env.PW_PORT || "8123";
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");
const CHROME = process.env.CHROME_PATH ||
  path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");

/* 全部 12 页（遍历查错、溢出与图片用；r4 增 licenses.html） */
const PAGES = [
  "pages/history.html", "pages/emperors.html", "pages/timeline.html",
  "pages/politics.html", "pages/economy.html", "pages/society.html",
  "pages/culture.html", "pages/science.html", "pages/military.html",
  "pages/figures.html", "pages/sources.html", "pages/licenses.html"
];

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}
const isFontNoise = (t) => /fonts\.googleapis|fonts\.gstatic|google-fonts/i.test(t);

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
  const server = spawn("python3", ["-m", "http.server", PORT, "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
  /* 硬超时保险：任何异常都确保服务与浏览器退出 */
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { server.kill("SIGKILL"); } catch (e) {}
    process.exit(2);
  }, 420000);

  let browser = null;
  const errors = [];
  try {
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪（端口 " + PORT + "）");
    browser = await chromium.launch({ executablePath: CHROME, args: ["--no-sandbox"] }).catch(async (e) => {
      /* 回退：playwright 自带 chromium 缓存 */
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium-1260/chrome-linux/chrome");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport, mobile) {
      const ctx = await browser.newContext({ viewport, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
      const page = await ctx.newPage();
      page.setDefaultNavigationTimeout(30000);
      page.on("console", m => { if (m.type() === "error") errors.push({ url: page.url(), text: m.text(), font: isFontNoise(m.text()) }); });
      page.on("pageerror", e => errors.push({ url: page.url(), text: "PAGEERROR " + e.message, font: false }));
      return { ctx, page };
    }
    /* 横向溢出：返回最大溢出像素（≤1 视为通过） */
    const overflowPx = (page) => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    const shot = (page, name) => page.screenshot({ path: path.join(SHOT_DIR, name) });
    const bodyText = (page) => page.locator("body").textContent();
    /* 强制加载全部图片：lazy 改 eager + 逐段下滚 + 等待网络空闲（消除此前懒加载竞态造成的假阴性） */
    async function forceLoadImages(page) {
      await page.evaluate(() => {
        document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = "eager"; });
      });
      for (let y = 0; y <= 1; y++) {
        await page.evaluate(async () => {
          const h = document.documentElement.scrollHeight;
          for (let s = 0; s <= h; s += 500) { window.scrollTo(0, s); await new Promise(r => setTimeout(r, 40)); }
        });
        await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(250);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    /* 返回未加载成功的 img src 列表（空 = 全部成功），带重试 */
    async function badImages(page) {
      let bad = [];
      for (let round = 0; round < 3; round++) {
        await forceLoadImages(page);
        bad = await page.evaluate(() =>
          Array.from(document.images).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute("src")));
        if (bad.length === 0) return [];
        await page.waitForTimeout(600 * (round + 1));
      }
      return bad;
    }
    const imgOk = async (page, label) => {
      const bad = await badImages(page);
      ok(label + " 全部图片加载成功", bad.length === 0, bad.slice(0, 5).join(", "));
    };
    /* 年表筛选：点击分类按钮，返回可见条目数 */
    const tlVisible = (page) => page.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).filter(el => !el.classList.contains("hidden")).length);

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900：");

    /* ---- 首页 ---- */
    console.log("index.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("首页 title 含「皇清」", (await page.title()).includes("皇清"));
      ok("导航 12 项（首页 + 十一卷）", (await page.locator(".site-nav a").count()) === 12);
      ok("数字带 4 卡", (await page.locator(".stat").count()) === 4);
      const stat1741 = await page.locator(".stat").first().textContent();
      ok("1741 卡改「首次全国民数编审（1.4 亿）」", stat1741.includes("首次全国民数编审") && stat1741.includes("1.4 亿"), stat1741);
      const note = await page.locator(".stat-note").textContent();
      ok("口径说明含 1741 编审数 143,411,559", note.includes("143,411,559") && note.includes("口径说明"));
      ok("门类卡 11 张", (await page.locator(".gate").count()) === 11);
      ok("「三个瞬间」3 卡", (await page.locator(".gallery-card").count()) === 3);
      ok("大事编年卡改「七十四件大事」（r4 增 2 件）", (await bodyText(page)).includes("七十四件大事"));
      ok("r4：页脚含「图像许可」链接", (await page.locator('.footer-bottom a[href="pages/licenses.html"]').count()) === 1);
      await imgOk(page, "首页");
      ok("桌面首页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-home.png");
      await ctx.close();
    }

    /* ---- 科学技术页：r2 历狱深化重点 ---- */
    console.log("pages/science.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/science.html", { waitUntil: "load" });
      ok("科技页 h1 渲染", (await page.locator("h1").first().textContent()).includes("科学技术"));
      const txt = await bodyText(page);
      ok("历狱段含「十谬」", txt.includes("十谬"));
      ok("历狱段含荣亲王葬期案", txt.includes("荣亲王") && txt.includes("葬期"));
      ok("含杨光先叩阍（康熙三年/1664）", txt.includes("杨光先") && txt.includes("1664"));
      ok("含吴明烜与「复用大统术」", txt.includes("吴明烜") && txt.includes("复用大统术"));
      ok("含「通微」避讳与《不得已》", txt.includes("通微") && txt.includes("不得已"));
      ok("含一史馆满文密本档", txt.includes("满文密本档"));
      ok("r6 互链：历狱段满文密本档 → sources.html#dangan 链接",
        (await page.locator('a[href="sources.html#dangan"]').count()) === 1 &&
        txt.includes("史料文献 · 档案与文书"));
      ok("r5 新增：海国图志段与图（1843 扬州刻本/师夷长技以制夷）",
        txt.includes("海国图志") && txt.includes("1843") && txt.includes("师夷长技以制夷") &&
        (await page.locator('img[src*="haiguotuzhi"]').count()) === 1);
      await imgOk(page, "科技页（含 r5 新增海国图志图）");
      ok("桌面科技页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-science.png");
      await ctx.close();
    }

    /* ---- 社会风俗页：r2 秘密社会/教案 + r3 径正表述 ---- */
    console.log("pages/society.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/society.html", { waitUntil: "load" });
      ok("社会页 h1 渲染", (await page.locator("h1").first().textContent()).includes("社会风俗"));
      const txt = await bodyText(page);
      ok("秘密社会段：提喜/林爽文/哥老会/青帮",
        ["提喜", "林爽文", "哥老会", "青帮"].every(k => txt.includes(k)));
      ok("教案段：西林/天津/巨野三案与《传教章程》",
        ["西林教案", "天津教案", "巨野教案", "传教章程"].every(k => txt.includes(k)));
      ok("r3 径正：苦力贸易系于 1860《北京条约》「情甘出口」",
        txt.includes("北京条约") && txt.includes("情甘出口"));
      ok("r3 径正：满汉通婚开禁谕旨「著准其彼此结婚」", txt.includes("著准其彼此结婚"));
      ok("缠足卡：天足会 1895 与 1902 谕旨", txt.includes("天足会") && txt.includes("1895") && txt.includes("1902"));
      ok("r5 新增：亚历山大《中国服装》图（日常生计节，1805 伦敦刊）",
        txt.includes("The Costume of China") && txt.includes("1805") &&
        (await page.locator('img[src*="qing-family"]').count()) === 1);
      await imgOk(page, "社会页（含 r5 新增亚历山大图）");
      ok("桌面社会页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-society.png");
      await ctx.close();
    }

    /* ---- 文化艺术页：r2 京剧/熙朝雅颂集 ---- */
    console.log("pages/culture.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/culture.html", { waitUntil: "load" });
      ok("文化页 h1 渲染", (await page.locator("h1").first().textContent()).includes("文化艺术"));
      const txt = await bodyText(page);
      ok("京剧段：高朗亭三庆班首进（1790）", txt.includes("高朗亭") && txt.includes("三庆") && txt.includes("1790"));
      ok("京剧段：徽汉合流与前三鼎甲", txt.includes("徽汉合流") && txt.includes("前三鼎甲"));
      ok("京剧段：同光十三绝", txt.includes("同光十三绝"));
      ok("旗人文学段：熙朝雅颂集/铁保/一百三十四卷",
        txt.includes("熙朝雅颂集") && txt.includes("铁保") && txt.includes("一百三十四卷"));
      ok("满文翻译段（满译小说）", txt.includes("满译") || txt.includes("满文翻译"));
      ok("r5 新增：沈阳故宫图（始建 1625 / 1636 改国号）",
        txt.includes("沈阳故宫") && txt.includes("1625") && txt.includes("1636") &&
        (await page.locator('img[src*="mukden-palace"]').count()) === 1);
      ok("r5 新增：天坛祈年殿图（1420 始建 / 1751 改名）",
        txt.includes("祈年殿") && txt.includes("1420") && txt.includes("1751") &&
        (await page.locator('img[src*="tiantan-qiannian"]').count()) === 1);
      ok("r4：页脚含「逐图许可」链接", (await page.locator('.footer-bottom a[href="licenses.html"]').count()) === 1);
      await imgOk(page, "文化页（含 r2 新增文澜阁图与 r5 沈阳故宫/祈年殿图）");
      ok("桌面文化页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-culture.png");
      await ctx.close();
    }

    /* ---- 历史人物页：r2 使臣组 4 人 ---- */
    console.log("pages/figures.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/figures.html", { waitUntil: "load" });
      ok("人物页 h1 渲染", (await page.locator("h1").first().textContent()).includes("历史人物"));
      ok("人物卡 28 张（r5 增多铎）", (await page.locator(".person").count()) === 28,
        "got " + (await page.locator(".person").count()));
      const txt = await bodyText(page);
      ok("使臣组 4 人齐：曾纪泽/伍廷芳/唐绍仪/盛宣怀",
        ["曾纪泽", "伍廷芳", "唐绍仪", "盛宣怀"].every(k => txt.includes(k)));
      ok("页首「二十八幅画像」", txt.includes("二十八幅画像"));
      ok("r4 新增：鳌拜卡（1610—1669 · 辅政大臣 · 画像在页）",
        txt.includes("鳌拜") && txt.includes("辅政大臣") &&
        (await page.locator('img[src*="aobai"]').count()) === 1);
      ok("r5 新增：多铎卡（1614—1649 · 豫亲王 · 画像在页 ·「开国诸王战功之最」）",
        txt.includes("多铎") && txt.includes("开国诸王战功之最") &&
        (await page.locator('img[src*="dodo"]').count()) === 1);
      ok("r6 径正：多尔衮卡「代明雪愤」（原「替尔复仇」讹字已正；《清史稿·世祖本纪》谕）",
        txt.includes("代明雪愤") && !txt.includes("替尔复仇"));
      ok("r6 径正：僧格林沁卡「1859 年于大沽击退英法联军」（原「北塘、大沽」——1860 北塘乃联军登陆点）",
        txt.includes("1859 年于大沽击退英法联军") && !txt.includes("北塘、大沽"));
      ok("r6 径正：关天培卡「阵亡最早的高级将领之一」（原「第一位一品大员」无据——提督秩从一品）",
        txt.includes("阵亡最早的高级将领之一") && !txt.includes("第一位一品大员"));
      ok("r6 径正：邓世昌卡「我立志杀敌报国，今死于海，义也」（原「誓与舰共存亡」非可考直引）",
        txt.includes("我立志杀敌报国") && !txt.includes("誓与舰共存亡"));
      ok("r4：页脚含「逐图许可」链接", (await page.locator('.footer-bottom a[href="licenses.html"]').count()) === 1);
      await imgOk(page, "人物页（28 幅画像，含 r2 新增 4 幅、r4 鳌拜与 r5 多铎）");
      ok("桌面人物页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-figures.png");
      await ctx.close();
    }

    /* ---- 大事编年页：74 件 + 筛选 ---- */
    console.log("pages/timeline.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      ok("编年页 h1 渲染", (await page.locator("h1").first().textContent()).includes("大事编年"));
      ok("条目 74 件（r4 增日升昌票号/户部银行 2 件）", (await page.locator(".tl-item").count()) === 74,
        "got " + (await page.locator(".tl-item").count()));
      const txt = await bodyText(page);
      ok("页首「七十四件大事」", txt.includes("七十四件大事"));
      ok("r3 新增：1790 徽班进京 · 京剧之胎", txt.includes("徽班进京") && txt.includes("高朗亭"));
      ok("r3 新增：1804《熙朝雅颂集》成书", txt.includes("熙朝雅颂集") && txt.includes("铁保"));
      ok("r4 新增：1823 日升昌票号（西裕成改组）", txt.includes("日升昌票号") && txt.includes("西裕成"));
      ok("r4 新增：1905 户部银行（中国第一家国家银行）", txt.includes("户部银行") && txt.includes("四百万两"));
      ok("r4 径正：保路运动「收归国有」（原「干国」误字已正）",
        txt.includes("收归国有") && !txt.includes("干国"));
      ok("时代分组 6 段", (await page.locator(".tl-era").count()) === 6);
      for (const [f, n, label] of [["wen", 8, "文化"], ["zz", 21, "政治"], ["jun", 22, "军事"],
        ["wai", 12, "外交"], ["jing", 4, "经济"], ["ke", 7, "科技"]]) {
        await page.click('.tl-btn[data-filter="' + f + '"]');
        await page.waitForTimeout(120);
        const v = await tlVisible(page);
        ok("筛选「" + label + "」→ " + n + " 件", v === n, "got " + v);
      }
      await page.click('.tl-btn[data-filter="all"]');
      await page.waitForTimeout(120);
      ok("恢复「全部」→ 74 件", (await tlVisible(page)) === 74);
      ok("桌面编年页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-timeline.png");
      await ctx.close();
    }

    /* ---- 政治制度页：r2 秘密建储 + 乾清宫图 ---- */
    console.log("pages/politics.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/politics.html", { waitUntil: "load" });
      const txt = await bodyText(page);
      ok("政治页含秘密建储节", txt.includes("秘密建储"));
      ok("乾清宫图注点明「正大光明」匾与密谳匣", txt.includes("正大光明") && txt.includes("密谳匣"));
      await imgOk(page, "政治页（含 r2 新增乾清宫图）");
      ok("桌面政治页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-politics.png");
      await ctx.close();
    }

    /* ---- 经济生活页：r3 新增雍正祭先农坛图 ---- */
    console.log("pages/economy.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/economy.html", { waitUntil: "load" });
      const txt = await bodyText(page);
      ok("经济页含永不加赋/摊丁入亩", txt.includes("永不加赋") && txt.includes("摊丁入亩"));
      ok("r3 新增图注：雍正帝祭先农坛图", txt.includes("雍正帝祭先农坛图"));
      const dong = await page.locator('img[src*="yongzheng-gengji"]').count();
      ok("祭先农坛图 <img> 在页", dong === 1);
      await imgOk(page, "经济页");
      ok("桌面经济页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-economy.png");
      await ctx.close();
    }

    /* ---- 帝王谱系页：r3 新增清东陵图 ---- */
    console.log("pages/emperors.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/emperors.html", { waitUntil: "load" });
      ok("帝王卡 12 张", (await page.locator(".emperor").count()) === 12,
        "got " + (await page.locator(".emperor").count()));
      const txt = await bodyText(page);
      ok("含秘密建储（继承之变节）", txt.includes("秘密建储"));
      ok("r3 新增清东陵图注（七帝 + 定东陵 + CC BY-SA 2.0）",
        txt.includes("清东陵") && txt.includes("定东陵") && txt.includes("CC BY-SA 2.0"));
      ok("r5 径正：同治卡「清穆宗 · 载淳」（原「载湉」误字已正）且卒于 1875 年 1 月",
        txt.includes("清穆宗 · 载淳") && !txt.includes("清穆宗 · 载湉") && txt.includes("1875 年 1 月"));
      ok("r5 径正：慈禧卡「生载淳（同治）」", txt.includes("生载淳（同治）") && !txt.includes("生载湉（同治）"));
      ok("r5 新增：《载湉读书像》图（继承之变节，毓庆宫/翁同龢）",
        txt.includes("载湉读书像") && txt.includes("毓庆宫") && txt.includes("翁同龢") &&
        (await page.locator('img[src*="zaitian"]').count()) === 1);
      ok("r5 新增：金瓯永固杯图（明窗开笔礼/乾隆四年始制）",
        txt.includes("金瓯永固杯") && txt.includes("明窗开笔") && txt.includes("1739") &&
        (await page.locator('img[src*="jinou-bei"]').count()) === 1);
      ok("r6 径正：顺治卡「24 岁（虚岁）病逝，正史言痘症」+ 近汤若望「玛法」（原「临终受洗」无据已删）",
        txt.includes("24 岁（虚岁）病逝，正史言痘症") && !txt.includes("临终受洗") && txt.includes("玛法"));
      ok("r6 径正：慈禧卡「恭亲王奕䜣发动辛酉政变」（原「奕发动」脱字已补）",
        txt.includes("恭亲王奕䜣发动辛酉政变") && !txt.includes("恭亲王奕发动"));
      await imgOk(page, "帝王页（13 御容 + 清东陵 + r5 载湉读书像/金瓯永固杯）");
      ok("桌面帝王页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-emperors.png");
      await ctx.close();
    }

    /* ---- 军事外交页：r2 康华丽斯号舰队图 ---- */
    console.log("pages/military.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/military.html", { waitUntil: "load" });
      const txt = await bodyText(page);
      ok("南京条约节含康华丽斯号", txt.includes("康华丽斯"));
      await imgOk(page, "军事页（含 r2 新增舰队图）");
      ok("桌面军事页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-military.png");
      await ctx.close();
    }

    /* ---- 史料文献页：r3 新增未用档案类型示例 ---- */
    console.log("pages/sources.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/sources.html", { waitUntil: "load" });
      const txt = await bodyText(page);
      ok("r3 新增：朝贡文书/教案文书/满文密本档三例",
        ["朝贡文书", "教案文书", "满文密本档"].every(k => txt.includes(k)));
      ok("档案节示例卡 3 张", (await page.locator("#dangan .kcard").count()) === 3,
        "got " + (await page.locator("#dangan .kcard").count()));
      ok("满文密本档卡呼应历狱（杨光先案）", txt.includes("杨光先案"));
      ok("r6 互链：满文密本档卡 → science.html#xixue；教案文书卡 → society.html#bili",
        (await page.locator('a[href="science.html#xixue"]').count()) === 1 &&
        (await page.locator('a[href="society.html#bili"]').count()) === 1);
      ok("r4：核验说明节含图像许可页链接", (await page.locator('#hexin a[href="licenses.html"]').count()) === 1);
      ok("桌面史料页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-sources.png");
      await ctx.close();
    }

    /* ---- 图像许可页：r4 新增（由 data/images.json 自动生成） ---- */
    console.log("pages/licenses.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/licenses.html", { waitUntil: "load" });
      ok("许可页 h1「图像许可」", (await page.locator("h1").first().textContent()).includes("图像许可"));
      ok("许可表 8 张（1 统计 + 7 类别）", (await page.locator("table.tbl").count()) === 8,
        "got " + (await page.locator("table.tbl").count()));
      ok("逐图清单 82 行（r5 增多铎像）", (await page.locator("#qingdan tbody tr").count()) === 82,
        "got " + (await page.locator("#qingdan tbody tr").count()));
      const txt = await page.locator("body").textContent();
      ok("统计含公有领域 70 与三类 CC BY-SA", txt.includes("70") && txt.includes("CC BY-SA 4.0") &&
        txt.includes("CC BY-SA 3.0") && txt.includes("CC BY-SA 2.0"));
      ok("每图链接至共享资源文件页", (await page.locator('#qingdan a[href*="commons.wikimedia.org"]').count()) >= 82);
      ok("鳌拜像在清单且标「公有领域」", txt.includes("Portrait of Oboi") && txt.includes("aobai.jpg"));
      ok("r5：多铎像在清单且标「公有领域」", txt.includes("Dodo, Prince Yu") && txt.includes("dodo.jpg"));
      ok("r5：「登记未采用」备案注清零（7 幅已上页）", !txt.includes("未采用（仅登记）"));
      ok("页脚注明由 data/images.json 生成", (await page.locator(".footer-bottom").textContent()).includes("data/images.json"));
      ok("许可原则节述及署名义务", txt.includes("署名") && txt.includes("CC"));
      await imgOk(page, "许可页");
      ok("桌面许可页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-licenses.png");
      await ctx.close();
    }

    /* ---- 历史沿革页（遍历） ---- */
    console.log("pages/history.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/history.html", { waitUntil: "load" });
      ok("沿革页 h1 渲染", (await page.locator("h1").first().textContent()).trim().length > 1);
      const txt = await bodyText(page);
      ok("r5 新增：1820 年疆域图（嘉道之际节）",
        txt.includes("1820 年清朝疆域") && (await page.locator('img[src*="qing-1820"]').count()) === 1);
      ok("r6 径正：「恭亲王奕䜣发动垂帘」（原「奕发动」脱字已补）",
        txt.includes("恭亲王奕䜣发动垂帘") && !txt.includes("恭亲王奕发动"));
      await imgOk(page, "沿革页（含 r5 新增 1820 疆域图）");
      ok("桌面沿革页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-d-history.png");
      await ctx.close();
    }

    /* ---- r6 无障碍：prefers-reduced-motion: reduce 分支（CSS + main.js 联动） ---- */
    console.log("prefers-reduced-motion (reduce)：");
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      page.setDefaultNavigationTimeout(30000);
      await page.goto(BASE + "/pages/figures.html", { waitUntil: "load" });
      const rm = await page.evaluate(() => {
        const els = Array.from(document.querySelectorAll(".reveal"));
        return {
          total: els.length,
          visible: els.filter(el => getComputedStyle(el).opacity === "1").length,
          withIn: els.filter(el => el.classList.contains("in")).length,
          scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior
        };
      });
      ok("r6 无障碍：reduce 下 .reveal 全部直接可见（无需滚动触发）",
        rm.total > 0 && rm.visible === rm.total && rm.withIn === rm.total, JSON.stringify(rm));
      ok("r6 无障碍：reduce 下平滑滚动关闭（scroll-behavior=auto）",
        rm.scrollBehavior === "auto", "got " + rm.scrollBehavior);
      await ctx.close();
    }

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844：");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 }, true);

      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("移动端首页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await page.click("#navToggle");
      await page.waitForTimeout(300);
      ok("移动菜单可展开（.site-nav.open + aria-expanded=true）",
        (await page.locator(".site-nav.open").count()) === 1 &&
        (await page.locator("#navToggle").getAttribute("aria-expanded")) === "true");
      await shot(page, "qing-m-home.png");
      await page.click("#navToggle");
      await page.waitForTimeout(200);

      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      ok("移动端编年 74 件", (await page.locator(".tl-item").count()) === 74);
      await page.click('.tl-btn[data-filter="wen"]');
      await page.waitForTimeout(150);
      ok("移动端筛选「文化」→ 8 件", (await tlVisible(page)) === 8, "got " + (await tlVisible(page)));
      ok("移动端编年页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-m-timeline.png");

      await page.goto(BASE + "/pages/figures.html", { waitUntil: "load" });
      ok("移动端人物卡 28 张（r5 增多铎）", (await page.locator(".person").count()) === 28);
      const mBad = await badImages(page);
      ok("移动端人物页 28 幅画像全部加载", mBad.length === 0, mBad.slice(0, 5).join(", "));
      ok("移动端人物页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-m-figures.png");

      await page.goto(BASE + "/pages/science.html", { waitUntil: "load" });
      ok("移动端科技页含「十谬」", (await bodyText(page)).includes("十谬"));
      await forceLoadImages(page);
      ok("移动端科技页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "qing-m-science.png");

      /* 其余 9 页遍历：先强制加载图片（防懒加载假阴性），再查溢出（r4 增 licenses） */
      for (const u of ["pages/history.html", "pages/emperors.html", "pages/politics.html",
        "pages/economy.html", "pages/society.html", "pages/culture.html",
        "pages/military.html", "pages/sources.html", "pages/licenses.html"]) {
        await page.goto(BASE + "/" + u, { waitUntil: "load" });
        await forceLoadImages(page);
        ok("移动端无横向溢出（图片已加载） " + u, (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      }
      await ctx.close();
    }
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => {});
    server.kill("SIGKILL");
  }

  const realErrors = errors.filter(e => !e.font);
  const fontErrors = errors.filter(e => e.font);
  console.log("\n控制台错误：非字体 " + realErrors.length + " 个" + (fontErrors.length ? "，外部字体 " + fontErrors.length + " 个（网络噪声，已排除）" : ""));
  realErrors.slice(0, 10).forEach(e => console.error("  ERR " + e.url + " :: " + e.text.slice(0, 160)));
  console.log(`\n${pass} passed, ${fail} failed${realErrors.length ? "（含 " + realErrors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || realErrors.length ? 1 : 0);
})().catch(e => { console.error("FATAL:", e); process.exit(2); });
