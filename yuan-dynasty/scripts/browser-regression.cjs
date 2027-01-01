/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（第 3 轮引入）
   playwright-core + 缓存 chromium headless shell；自启本地 HTTP 服务，用后即停。

   运行（均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     node scripts/browser-regression.cjs
   可选环境变量：PW_PORT（默认 8791，TESTS.md 历史用端口）、
   PW_CORE（playwright-core 路径）、CHROME_PATH（浏览器二进制）。
   playwright-core 解析顺序：PW_CORE → NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/lab-optimizer/pwtest/node_modules；LD_LIBRARY_PATH 未设时自动补齐。

   覆盖：
     · 桌面 1280×900 + 移动 390×844 双视口遍历全部 15 页（index + 14 卷）；
     · 断言控制台/页面错误 0（外部字体网络噪声除外，与 sui/us-history 同口径）；
     · 断言无横向溢出（scrollWidth − clientWidth ≤ 1px）；
     · 断言全站图像（40 幅）逐页强制加载后无破图（naturalWidth > 0）；
     · 关键交互实测：编年 66 条渲染、六阶段分组、五类筛选、检索「科举」、
       锚点定位高亮、术语弹出卡、首页统计带/轨道/争议数字表、世系图内部滚动、
       移动视口编年筛选与世系图横滚；
     · 本轮内容修正锚点：中统二年户口（含出处）、岁运双口径、世系图计数说明、
       sources 图例表 40 行、e1253/e1215/e1219b 修正后文本在位；
     · 第 4 轮新增锚点：science《秘书监志》书目考订（乌赫哩/特哩医经/方豪/马坚/
       王一丹、引文书名规范）、争议数字表第四行（征日本兵力舰数）、
       阶段边界修正（1280—1310／1311—1333）与 index 轨道标签一致、
       e1281 争议按语精确化；
     · 第 5 轮新增锚点：争议数字表第五行（征爪哇兵力舟数，标题「五组」）、
        e1292 征爪哇争议按语（五千人合诸军／枢密院奏「祇以五千人往」／五百艘）、
        military 页征爪哇考订与争议／诸家框、science 页第 5 轮考订（田坂兴道／
        兀忽列的／马坚论文原题／《新丝路学刊》总第八期）；移动截图扩至全部 14 卷；
     · 截图按项目惯例存 docs/shots/（yuan-d-*.png / yuan-m-*.png），
       登记见 docs/TESTS.md「浏览器回归」节。
   硬超时保险：任何异常都确保服务与浏览器退出，无残留进程。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn } = require("child_process");

/* ---------- LD_LIBRARY_PATH 自动补齐（chrome-headless-shell 依赖） ---------- */
const LIBDIR = "/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu";
if (fs.existsSync(LIBDIR) && !(process.env.LD_LIBRARY_PATH || "").includes(LIBDIR)) {
  process.env.LD_LIBRARY_PATH = LIBDIR + ":" + (process.env.LD_LIBRARY_PATH || "");
}

/* ---------- playwright-core 解析（多路径回退） ---------- */
function loadPlaywright() {
  const candidates = [
    process.env.PW_CORE || null,
    "playwright-core",
    "/tmp/opencode/node_modules/playwright-core",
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
const PORT = process.env.PW_PORT || "8791";
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "shots");
const CHROME = process.env.CHROME_PATH ||
  path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");

/* 全部页面（与导航一致） */
const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/empire.html", "pages/kublai.html",
  "pages/emperors.html", "pages/politics.html", "pages/society.html",
  "pages/economy.html", "pages/traffic.html", "pages/culture.html",
  "pages/arts.html", "pages/science.html", "pages/military.html",
  "pages/fall.html", "pages/sources.html"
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
  const brokenImgs = [];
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
    /* 强制加载全部 lazy 图像并返回破图列表 */
    async function forceImages(page) {
      await page.evaluate(() => {
        document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = "eager"; });
        document.querySelectorAll(".reveal").forEach(e => e.classList.add("in"));
      });
      await page.waitForTimeout(900);
      return page.evaluate(() =>
        Array.from(document.images).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute("src")));
    }
    const noOverflow = async (page, label) => {
      const px = await overflowPx(page);
      ok(label + " 无横向溢出", px <= 1, "overflow=" + px + "px");
    };

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900：");

    /* ---- 首页 ---- */
    console.log("index.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("首页 h1 渲染", (await page.locator("h1").first().textContent()).length > 2);
      ok("统计带 8 项", (await page.locator(".stats-band .stat").count()) === 8);
      ok("轨道锚点 8 个", (await page.locator(".rail .big").count()) === 8);
      ok("「争议数字」汇总框存在（#debate-nums）", (await page.locator("#debate-nums").count()) === 1);
      ok("争议数字表 5 行（人口/岁运/科举/征日本/征爪哇，第 5 轮扩行）", (await page.locator("#debate-nums tbody tr").count()) === 5);
      ok("争议数字标题作「五组」（第 5 轮）", (await page.locator("#debate-nums-title").textContent()).includes("五组"));
      const dtxt = await page.locator("#debate-nums").textContent();
      ok("争议数字表含三组关键数（1290 户口/352 万与 334 万/1139 人）",
        dtxt.includes("一千三百十九万六千二百零六") && dtxt.includes("三百五十二万余石") &&
        dtxt.includes("三百三十四万余石") && dtxt.includes("一千一百三十九人"));
      ok("征日本行关键数在位（一万五千人九百艘/率十万人征日本/合计十四万）（第 4 轮）",
        dtxt.includes("一万五千") && dtxt.includes("九百艘") &&
        dtxt.includes("十万人征日本") && dtxt.includes("十四万"));
      ok("征爪哇行关键数在位（凡二万/五百艘/祇以五千人往/柯劭忞史论）（第 5 轮）",
        dtxt.includes("凡二万") && dtxt.includes("五百艘") &&
        dtxt.includes("五千人往") && dtxt.includes("柯劭忞"));
      const idxBody = await page.locator("body").textContent();
      ok("轨道阶段标签与数据一致（1280–1310／1311–1333）（第 4 轮边界修正）",
        idxBody.includes("1280–1310") && idxBody.includes("1311–1333"));
      ok("人口行户口数修正锚点（一百四十一万八千四百九十有九）（第 6 轮）",
        idxBody.includes("一百四十一万八千四百九十有九"));
      const broken = await forceImages(page);
      ok("首页图像无破图", broken.length === 0, broken.join(","));
      await noOverflow(page, "桌面首页");
      await shot(page, "yuan-d-index.png");
      await ctx.close();
    }

    /* ---- 编年页：66 条 / 六阶段 / 五类筛选 / 检索 / 锚点 ---- */
    console.log("pages/timeline.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("编年条目 66 条", (await page.locator(".tl-item").count()) === 66, "got " + (await page.locator(".tl-item").count()));
      ok("计数器「共 66 件」", (await page.locator("#tl-count").textContent()).includes("66"));
      ok("六阶段分组", (await page.locator(".tl-phase").count()) === 6);
      const phaseTxt = await page.locator(".tl-phase").allTextContents();
      ok("阶段名齐（草原兴起→余绪·北元）",
        ["草原兴起", "建元与统一", "定制与征伐", "中期风波", "崩溃", "余绪"].every(n => phaseTxt.some(t => t.includes(n))));
      ok("争议框 13 个（数据 b 字段，第 5 轮增 e1292 征爪哇）", (await page.locator("#tl-root .note-debate").count()) === 13);
      const visCount = () => page.evaluate(() =>
        Array.from(document.querySelectorAll(".tl-item")).filter(el => !el.classList.contains("hidden")).length);
      for (const [f, n, label] of [["war", 19, "战争征伐"], ["politics", 29, "政治制度"], ["econ", 7, "经济漕运"], ["culture", 7, "文化科技"], ["foreign", 4, "外交域外"]]) {
        await page.click('#tl-filters .chip[data-filter="' + f + '"]');
        await page.waitForTimeout(120);
        const v = await visCount();
        ok("筛选「" + label + "」→ " + n + " 条", v === n, "got " + v);
      }
      await page.click('#tl-filters .chip[data-filter="all"]');
      await page.waitForTimeout(120);
      ok("恢复「全部」→ 66 条", (await visCount()) === 66);
      await page.fill("#tl-search", "科举");
      await page.waitForTimeout(150);
      ok("检索「科举」→ 5 条", (await visCount()) === 5, "got " + (await visCount()));
      await page.fill("#tl-search", "");
      await page.waitForTimeout(150);
      /* 本轮修正锚点 */
      const bodyTxt = await page.locator("body").textContent();
      ok("e1215 修正后文本在位（克燕，初为燕京路）", bodyTxt.includes("初为燕京路"));
      ok("e1219b 修正后文本在位（历四载而始达雪山 + 八鲁湾考订按语）",
        bodyTxt.includes("历四载而始达雪山") && bodyTxt.includes("八鲁湾"));
      ok("e1253 修正后文本在位（乘革囊及筏 + 昆泽擒段兴智）",
        bodyTxt.includes("乘革囊及筏") && bodyTxt.includes("昆泽"));
      ok("e1219 屈出律系年修正在位（1218）", bodyTxt.includes("1218"));
      ok("e1281 争议按语精确化（率十万人征日本/东路军四万、江南军十万）（第 4 轮）",
        bodyTxt.includes("率十万人征日本") && bodyTxt.includes("东路军四万、江南军十万"));
      ok("e1292 征爪哇争议按语在位（祇以五千人往/五百艘/乃朕中止之耳）（第 5 轮）",
        bodyTxt.includes("祇以五千人往") && bodyTxt.includes("五百艘") && bodyTxt.includes("乃朕中止之耳"));
      ok("阶段边界渲染在位（1280—1310／1311—1333）（第 4 轮）",
        bodyTxt.includes("1280—1310") && bodyTxt.includes("1311—1333"));
      /* 锚点定位 */
      await page.goto(BASE + "/pages/timeline.html#e1351", { waitUntil: "load" });
      await page.waitForTimeout(700);
      const scrolled = await page.evaluate(() => window.scrollY);
      ok("锚点 #e1351 定位生效（页面已滚动）", scrolled > 100, "scrollY=" + scrolled);
      const broken = await forceImages(page);
      ok("编年页图像无破图", broken.length === 0, broken.join(","));
      await noOverflow(page, "桌面编年页");
      await shot(page, "yuan-d-timeline.png");
      await ctx.close();
    }

    /* ---- 兴元页：术语弹出卡 ---- */
    console.log("pages/empire.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/empire.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("兴元页术语卡 ≥ 4 个", (await page.locator(".gl").count()) >= 4);
      await page.locator(".gl").first().focus();
      await page.waitForTimeout(250);
      ok("聚焦术语 → 弹出释义卡（.gl-pop）", (await page.locator(".gl-pop").count()) === 1);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(150);
      ok("Escape 关闭弹出卡", (await page.locator(".gl-pop").count()) === 0);
      const broken = await forceImages(page);
      ok("兴元页图像无破图", broken.length === 0, broken.join(","));
      await noOverflow(page, "桌面兴元页");
      await shot(page, "yuan-d-empire.png");
      await ctx.close();
    }

    /* ---- 世系页：11 帝卡 + 世系图 + 计数说明 ---- */
    console.log("pages/emperors.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/emperors.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("帝卡 11 张（含天顺帝）", (await page.locator(".emperor-card").count()) === 11, "got " + (await page.locator(".emperor-card").count()));
      ok("世系图存在（.tree）", (await page.locator(".tree").count()) === 1);
      const noteTxt = await page.locator(".note-fact").first().textContent();
      ok("计数说明已修正（并天顺帝为十一帝）", noteTxt.includes("并天顺帝为十一帝"));
      const broken = await forceImages(page);
      ok("世系页图像无破图", broken.length === 0, broken.join(","));
      await noOverflow(page, "桌面世系页");
      await shot(page, "yuan-d-emperors.png");
      await ctx.close();
    }

    /* ---- 社会页：中统二年户口修正锚点 ---- */
    console.log("pages/society.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/society.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      const txt = await page.locator("body").textContent();
      ok("中统二年户口修正锚点（一百四十一万八千四百九十有九）（第 6 轮核正）", txt.includes("一百四十一万八千四百九十有九"));
      ok("出处标注在位（《元史·世祖纪一》）", txt.includes("世祖纪一"));
      ok("白寿彝异引标注在位（引作一百四十万八千四百九十九）（第 6 轮）", txt.includes("一百四十万八千四百九十九"));
      ok("旧误读框架已清除（无「多一万，两读并存」）（第 6 轮）", !txt.includes("多一万，两读并存"));
      ok("1290 户口数在位", txt.includes("一千三百十九万六千二百零六"));
      const broken = await forceImages(page);
      ok("社会页图像无破图", broken.length === 0, broken.join(","));
      await noOverflow(page, "桌面社会页");
      await shot(page, "yuan-d-society.png");
      await ctx.close();
    }

    /* ---- 经济页：岁运双口径锚点 ---- */
    console.log("pages/economy.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/economy.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      const txt = await page.locator("body").textContent();
      ok("岁运峰值双口径在位（运至 352 万余 / 至者 334 万余）",
        txt.includes("三百五十二万余石") && txt.includes("三百三十四万余石"));
      const broken = await forceImages(page);
      ok("经济页图像无破图", broken.length === 0, broken.join(","));
      await noOverflow(page, "桌面经济页");
      await shot(page, "yuan-d-economy.png");
      await ctx.close();
    }

    /* ---- 史料页：图例表 40 行 ---- */
    console.log("pages/sources.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/sources.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("图片许可表 40 行（与 images.json 一致）", (await page.locator(".table-wrap table.data tbody tr").count()) === 40,
        "got " + (await page.locator(".table-wrap table.data tbody tr").count()));
      const txt = await page.locator("body").textContent();
      ok("新增两图已入表（pipaji / yinshan_zhengyao）", txt.includes("pipaji") && txt.includes("yinshan_zhengyao"));
      const broken = await forceImages(page);
      ok("史料页图像无破图", broken.length === 0, broken.join(","));
      await noOverflow(page, "桌面史料页");
      await shot(page, "yuan-d-sources.png");
      await ctx.close();
    }

    /* ---- 其余各页：h1 + 图像 + 溢出 ---- */
    console.log("其余页面（kublai / politics / traffic / culture / arts / science / military / fall）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      const rest = ["kublai", "politics", "traffic", "culture", "arts", "science", "military", "fall"];
      for (const name of rest) {
        await page.goto(BASE + "/pages/" + name + ".html", { waitUntil: "load" });
        await page.waitForTimeout(250);
        const h1 = await page.locator("h1").first().textContent();
        const broken = await forceImages(page);
        const px = await overflowPx(page);
        ok(name + "：h1 渲染 / 0 破图 / 无溢出", h1.length > 2 && broken.length === 0 && px <= 1,
          "h1=" + h1.slice(0, 12) + " broken=" + broken.join(",") + " ovf=" + px);
        await shot(page, "yuan-d-" + name + ".png");
      }
      /* science 页新增图在位 */
      await page.goto(BASE + "/pages/science.html", { waitUntil: "load" });
      ok("science 页《饮膳正要》插图在位", (await page.locator('img[src*="yinshan_zhengyao"]').count()) === 1);
      const sciTxt = await page.locator("body").textContent();
      ok("science 页《秘书监志》书目在位（乌赫哩/四擘算法叚数/一百九十五部）（第 4 轮考订）",
        sciTxt.includes("乌赫哩") && sciTxt.includes("四擘算法叚数") && sciTxt.includes("一百九十五部"));
      ok("science 页医书辨析在位（特哩医经/医典）（第 4 轮考订）",
        sciTxt.includes("特哩医经") && sciTxt.includes("医典"));
      ok("science 页考订争议框在位（方豪/几何原本/马坚/王一丹）（第 4 轮考订）",
        sciTxt.includes("方豪") && sciTxt.includes("几何原本") && sciTxt.includes("马坚") && sciTxt.includes("王一丹"));
      ok("science 页引文书名规范为《秘书监志》卷七、旧「元秘书监志》」书名式零残留（第 4 轮；第 5 轮放宽为书名式负断言——马坚论文原题《元秘书监志·回回书籍》释义属合法引用）",
        sciTxt.includes("秘书监志》卷七") && !sciTxt.includes("元秘书监志》"));
      ok("science 页第 5 轮考订在位（田坂兴道/兀忽列的/马坚原题/总第八期）",
        sciTxt.includes("田坂兴道") && sciTxt.includes("兀忽列的") &&
        sciTxt.includes("元秘书监志·回回书籍") && sciTxt.includes("总第八期"));
      await page.goto(BASE + "/pages/arts.html", { waitUntil: "load" });
      ok("arts 页《琵琶记》插图在位", (await page.locator('img[src*="pipaji"]').count()) === 1);
      /* military 页第 5 轮征爪哇考订 */
      await page.goto(BASE + "/pages/military.html", { waitUntil: "load" });
      const milTxt = await page.locator("body").textContent();
      ok("military 页征爪哇考在位（五千人合诸军/祇以五千人往/柯劭忞史论）（第 5 轮）",
        milTxt.includes("五千人合诸军") && milTxt.includes("祇以五千人往") && milTxt.includes("柯劭忞"));
      ok("military 页征爪哇争议框与诸家框各一（第 5 轮）",
        (await page.locator(".note-debate").count()) === 1 && (await page.locator(".note-views").count()) === 1);
      await ctx.close();
    }

    /* ---- a11y 冒烟（轻量替代 Lighthouse：lang / h1 / alt / 标题层级 / 跳转链接） ---- */
    console.log("a11y 冒烟（15 页）:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      const viol = [];
      for (const u of PAGES) {
        await page.goto(BASE + "/" + u, { waitUntil: "load" });
        const r = await page.evaluate(() => {
          const v = [];
          const lang = document.documentElement.getAttribute("lang");
          if (!lang || !lang.startsWith("zh")) v.push("lang=" + lang);
          if (document.querySelectorAll("h1").length !== 1) v.push("h1×" + document.querySelectorAll("h1").length);
          document.querySelectorAll("img").forEach(i => { if (!i.getAttribute("alt")) v.push("img无alt:" + (i.getAttribute("src") || "").slice(-24)); });
          if (!document.querySelector(".skip-link")) v.push("无跳转链接");
          if (!document.querySelector("main#main")) v.push("无main#main");
          let prev = 1;
          document.querySelectorAll("h1,h2,h3,h4,h5,h6").forEach(h => {
            const lv = +h.tagName[1];
            if (lv > prev + 1) v.push("标题跳级 h" + prev + "→h" + lv);
            prev = lv;
          });
          return v;
        });
        if (r.length) viol.push(u + ": " + r.join("; "));
      }
      ok("a11y 冒烟：15 页 0 违规（lang/h1 唯一/图有 alt/跳转链接/main/标题不跳级）", viol.length === 0, viol.join(" | "));
      await ctx.close();
    }

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844：");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 }, true);

      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      await noOverflow(page, "移动端首页");
      const broken = await forceImages(page);
      ok("移动端首页图像无破图", broken.length === 0, broken.join(","));
      ok("移动端争议数字表渲染（5 行，第 5 轮扩行）", (await page.locator("#debate-nums tbody tr").count()) === 5);
      await shot(page, "yuan-m-index.png");

      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      await page.click('#tl-filters .chip[data-filter="war"]');
      await page.waitForTimeout(150);
      const mVis = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".tl-item")).filter(el => !el.classList.contains("hidden")).length);
      ok("移动端筛选「战争征伐」→ 19 条", mVis === 19, "got " + mVis);
      await noOverflow(page, "移动端编年页");
      await shot(page, "yuan-m-timeline.png");

      await page.goto(BASE + "/pages/emperors.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      const treeOk = await page.evaluate(() => {
        const t = document.querySelector(".tree");
        return t ? t.scrollWidth > t.clientWidth : false;
      });
      ok("移动端世系图内部横滚（不撑破页面）", treeOk);
      await noOverflow(page, "移动端世系页");
      await shot(page, "yuan-m-emperors.png");

      await page.goto(BASE + "/pages/sources.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      await noOverflow(page, "移动端史料页");
      await shot(page, "yuan-m-sources.png");

      /* 其余页面逐一验溢出＋截图（第 5 轮：移动截图扩至全部 14 卷，供视觉回归基线） */
      for (const u of ["empire", "kublai", "politics", "society", "economy", "traffic", "culture", "arts", "science", "military", "fall"]) {
        await page.goto(BASE + "/pages/" + u + ".html", { waitUntil: "load" });
        await page.waitForTimeout(200);
        await forceImages(page);
        await noOverflow(page, "移动端 " + u);
        await shot(page, "yuan-m-" + u + ".png");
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
