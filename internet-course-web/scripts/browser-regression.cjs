/* ==========================================================================
   scripts/browser-regression.cjs — 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules
     node scripts/browser-regression.cjs > /tmp/regression.log 2>&1; tail -30 /tmp/regression.log
   ⚠️ 运维纪律：输出不可管道给 head——SIGPIPE 会打断 finally 清理、泄漏测试服务；
      一律重定向到日志文件再 tail。
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules → /tmp/opencode/lab-optimizer/pwtest/node_modules；
   浏览器用 ~/.cache/ms-playwright 的 chromium headless shell（1260），
   失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑；对应第 2 轮报告建议 1 与第 3 轮任务①；
   第 4 轮扩充：一键对照视图、整形抖动统计、测验断言扩章 ch6/ch8；
   第 5 轮扩充：**reducedMotion:"reduce" 截图确定化**（newPage 默认；动画控制条交互断言
   单独用 no-preference 页面，旧断言语义保留）、按当前参数对照入口、「端系统反应」对照行、
   测验批改 8 章全遍历（53 题全对提交 → 满分，真实事件链））：
     · 桌面 1280×900 与移动 390×844 双视口遍历 25 条 hash 路由（8 章概览、
       关键节页、自测、实验列表/令牌桶实验、术语/搜索/案例/收藏/404）；
     · 断言控制台/页面错误 0（本站无外部资源，零容忍；favicon 404 除外）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 首页：统计数字（8 章/51 节/53 题/6 实验/152 术语，与数据一致）、案例条 8 站、章节卡 8 张；
     · 令牌桶实验页（重点）：突发曲线 SVG、逐包判定表（默认场景 48 行）、8 个场景预设
       逐一点击断言判定文案（全绿/黄/红/trTCM 黄/整形时延 56ms+抖动 1.8ms/整形尾丢弃 21/
       一键对照 绿41黄7红0 vs 发送48+时延抖动统计——期望值经事件驱动/毫秒步进/手推三法交叉验证/
       按当前参数对照 改参后 绿26黄10红12 vs 发送47+尾丢弃1——独立毫秒步进实现复算，见第 5 轮报告）、
       「端系统反应」对照行（s5「预测并验证」实验化）、
       监管⇄整形参数区切换、反向速算、示例预设、整形输入校验负例（B<S 报错）、
       到达报文着色圆点；
     · ch6/s5：令牌桶嵌入块挂载 + 「整形 vs 监管」对照动画挂载（reduced 终态）；
     · ch7/s7（重点）：ISATAP 寻址实例演算补充块、6to4 实例演算补充段、
       ISATAP 上线时序动画挂载；reduced 主页面断言「终态呈现+无控制条」（第 5 轮）；
       控制条交互（暂停/单步/上一步/恢复，指示器步数变化）在单独 no-preference 页面执行
       （animkit 在 reduced 下不创建控制条——旧断言语义原样保留）；
     · 搜索（重点）：结果标题 <mark> 高亮（子网划分/三次握手）、摘录高亮；
     · 自测：ch1 真实浏览器内答题→提交→满分批改→题卡/按钮禁用→localStorage 持久化
       （与 tools/smoke.mjs 的桩断言互补：此处验证真实 DOM 事件链与 CSS.escape 路径）；
       第 4 轮扩章：ch6 multi 题部分正确（3 选 2）按全或无判错 + explain/missed/correct 标记、
       ch8 judge 题（radio）答错批改 + pp.8 引文渲染；
       第 5 轮全遍历：8 章 quiz 数据驱动全对提交 → 逐章满分（53 题 answer 一致性，真实事件链）；
     · 术语索引：过滤输入即时生效；
     · 移动端：抽屉开合（menu-btn/drawer-mask）、实验 SVG 图内横滚
       （min-width 540px 保持可读 + overflow-x auto + scrollLeft 实际可动）、
       逐包表与一键对照表 .tbl-wrap 横滚、关键页渲染；
     · 截图按项目惯例存 notes/qa-shots/（r5-<名称>-<desktop|mobile>.png；第 5 轮起全部在
       reducedMotion:"reduce" 下生成——截图确定化，phash 基线以此条件重建；r3-*、r4-* 为
       历史轮次截图，对比方法见 tools/phash.mjs 与第 4/5 轮报告）。
   自带 HTTP 服务（端口 8110，第 5 轮起；r4 用 8101、r3 用 8127），结束时确保关闭服务与浏览器、无残留进程。
   与 tools/smoke.mjs 的分工：smoke 为零依赖逻辑断言（算法数值/路由/状态机），
   本脚本为真实浏览器渲染/交互/布局断言（溢出/横滚/控制台/真实事件链），二者互补不重复。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const os = require("os");
const vm = require("vm");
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
const PORT = 8110; /* 第 5 轮起：任务书指定测试端口 8110（r4 为 8101；8102/8084 为其他服务占用，不可用） */
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "notes", "qa-shots");

/* 双视口遍历的路由（hash 路由，全部由 index.html 承载） */
const ROUTES = [
  "#/", "#/ch1", "#/ch2", "#/ch3", "#/ch4", "#/ch5", "#/ch6", "#/ch7", "#/ch8",
  "#/ch2/s2", "#/ch6/s5", "#/ch7/s7", "#/ch1/quiz",
  "#/labs", "#/labs/tokenbucket", "#/labs/subnet", "#/labs/lpm", "#/labs/dijkstra", "#/labs/pim", "#/labs/ipv6addr",
  "#/glossary",
  "#/search?q=" + encodeURIComponent("三次握手"),
  "#/case", "#/bookmarks", "#/nope"
];

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}

/* 从 data/ 枚举全部「节 + 自测」路由（数据为纯 JS 脚本，vm 加载，与 validate.mjs 同法）——
   用于双视口全量横滚扫描：关键页之外的 51 节也纳入溢出回归（第 3 轮曾在 #/glossary
   发现 NUD 长 token 撑破 grid 轨道的实例，全量扫描防止同类问题藏于未遍历节页） */
function loadData() {
  const sandbox = {
    document: { addEventListener() { }, querySelector: () => null, querySelectorAll: () => [] },
    location: { hash: "" },
    console,
    CW: { labs: {} }
  };
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  const load = (rel) => vm.runInContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), ctx, { filename: rel });
  load("data/course.js");
  const D0 = sandbox.window.COURSE_DATA;
  if (!D0 || !D0.course) throw new Error("data/course.js 未提供 COURSE_DATA.course");
  const routes = [];
  for (const id of D0.course.chapters) {
    load(`data/${id}.js`);
    const c = sandbox.window.COURSE_DATA[id];
    (c.sections || []).forEach(s => routes.push(`#/ch${c.num}/${s.id}`));
    routes.push(`#/ch${c.num}/quiz`);
  }
  return routes;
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
    if (!(await waitForServer(8000))) throw new Error("HTTP 服务未能在 8s 内就绪（检查端口 " + PORT + " 是否被占用）");
    browser = await chromium.launch({ args: ["--no-sandbox"] }).catch(async (e) => {
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    /* reducedMotion:"reduce"（第 5 轮主线）：animkit 直接呈现终态不播放、CSS 过渡/动画全关、
       scroll-behavior:auto——截图确定化，pHash 基线在此条件下重建（tools/phash.mjs --base）。
       例外：动画控制条交互断言（暂停/单步/上一步/恢复）需要控制条存在，而 animkit 在
       reduced 模式下不创建控制条（js/animkit.js mount() 的 if(!reduced()) 分支），
       故该组断言用单独 ctxOpts {reducedMotion:"no-preference"} 页面执行（见 ch7/s7 段），
       旧断言语义原样保留。 */
    async function newPage(viewport, ctxOpts) {
      const ctx = await browser.newContext(Object.assign({ viewport, reducedMotion: "reduce" }, ctxOpts || {}));
      const page = await ctx.newPage();
      page.setDefaultTimeout(8000); /* 断言失败快速失败，不拖满 30s */
      /* 每次真实加载前清空学习状态，保证断言确定性（收藏/进度/成绩不串扰） */
      await page.addInitScript(() => { try { localStorage.removeItem("cw.v1.state"); } catch (e) { /* ignore */ } });
      page.on("console", m => {
        if (m.type() === "error" && !/favicon/i.test(m.text())) errors.push(page.url() + " :: " + m.text().slice(0, 160));
      });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    async function goto(page, hash, waitMs = 350) {
      const url = BASE + "/index.html" + (hash || "#/");
      /* 注：仅 hash 不同的同文档导航不产生新 HTTP 响应（resp 为 null 属正常），
         可达性以「location.hash 生效 + #app 渲染出内容」断言，不依赖 resp */
      const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(e => {
        console.error("  !! goto 异常：" + hash + " :: " + String(e.message).split("\n")[0]);
        return null;
      });
      await page.waitForTimeout(waitMs); /* 等待 hashchange → render */
      return resp;
    }
    /* 路由可达：hash 生效且渲染出 h1/空态（404） */
    async function navOk(page, hash) {
      return await page.evaluate(hh => {
        const app = document.getElementById("app");
        return {
          hashOk: decodeURIComponent(location.hash) === decodeURIComponent(hh),
          rendered: !!(app && app.innerHTML.length > 50 && (app.querySelector("h1") || app.querySelector(".empty")))
        };
      }, hash);
    }
    const shot = (page, name) => page.screenshot({ path: path.join(SHOT_DIR, name) });

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900 · 25 路由遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const h of ROUTES) {
      await goto(dpage, h);
      const nav = await navOk(dpage, h);
      ok("路由可达 " + h, nav.hashOk && nav.rendered, `hash=${nav.hashOk} rendered=${nav.rendered}`);
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + h, ov <= 1, "overflow=" + ov + "px");
    }
    ok("404 路由文案", (await dpage.locator("#app").textContent()).includes("未找到"));
    /* 全量节页+自测扫描（仅溢出断言） */
    const ALL_ROUTES = loadData();
    console.log(`桌面 · 全量 ${ALL_ROUTES.length} 条节/自测路由溢出扫描:`);
    for (const h of ALL_ROUTES) {
      await goto(dpage, h, 200);
      const ov = await overflowPx(dpage);
      ok("桌面无横向溢出 " + h, ov <= 1, "overflow=" + ov + "px");
    }

    /* ---------- 桌面：首页统计（期望值从页面内 COURSE_DATA 动态推导，口径与 app.js 一致） ---------- */
    console.log("index.html 首页:");
    await goto(dpage, "#/");
    ok("首页标题", (await dpage.locator(".hero h1").textContent()).includes("Internet 技术与原理"));
    const expectStats = await dpage.evaluate(() => {
      const D = window.COURSE_DATA;
      const chs = D.course.chapters.map(id => D[id]).filter(Boolean);
      let terms = 0;
      chs.forEach(c => {
        const seen = new Set();
        (c.sections || []).forEach(s => {
          (s.glossary || []).forEach(g => { if (g && g.term && !seen.has(g.term)) { seen.add(g.term); terms++; } });
          (s.blocks || []).forEach(b => { if (b.t === "term" && b.term && !seen.has(b.term)) { seen.add(b.term); terms++; } });
        });
      });
      return [
        chs.length + "章",
        chs.reduce((s, c) => s + (c.sections || []).length, 0) + "节",
        chs.reduce((s, c) => s + (c.quiz || []).length, 0) + "道自测题",
        Object.keys(window.CW.labs || {}).length + "个交互实验",
        terms + "条术语"
      ];
    });
    const statTexts = await dpage.locator(".home-stats span").allTextContents();
    ok("首页统计与数据一致（" + expectStats.join(" / ") + "）", statTexts.join("|") === expectStats.join("|"), statTexts.join("|"));
    ok("贯穿案例条 8 站", (await dpage.locator(".case-strip .case-stop").count()) === 8);
    ok("章节卡片 8 张", (await dpage.locator(".ch-cards .ch-card").count()) === 8);
    await shot(dpage, "r5-home-desktop.png");

    /* ---------- 桌面：令牌桶实验页（本轮重点） ---------- */
    console.log("#/labs/tokenbucket:");
    await goto(dpage, "#/labs/tokenbucket");
    ok("实验页标题", (await dpage.locator("h1").textContent()).includes("令牌桶参数演算"));
    ok("Part1 突发曲线 SVG 渲染", (await dpage.locator("#tbk-out svg").count()) === 1);
    ok("初始演算含「承诺速率」步骤", (await dpage.locator("#tbk-out").textContent()).includes("承诺速率"));
    /* 默认场景（稳态+小突发）：40 稳态 + 8 突发 = 48 行逐包表 */
    ok("默认场景逐包判定表 48 行", (await dpage.locator("#tbk-sim-out tbody tr").count()) === 48,
      "got " + (await dpage.locator("#tbk-sim-out tbody tr").count()));
    ok("默认场景出现黄报文、无红", (await dpage.locator("#tbk-sim-out").textContent()).includes("出现黄报文")
      && !(await dpage.locator("#tbk-sim-out").textContent()).includes("出现红报文"));
    ok("令牌阶梯曲线 + 到达着色圆点", (await dpage.locator("#tbk-sim-out svg polyline").count()) >= 2
      && (await dpage.locator("#tbk-sim-out svg circle").count()) === 48);
    /* 8 个场景预设逐一点击 */
    const scenes = dpage.locator(".tbk-scene");
    ok("场景预设 8 个（4 监管 + 2 整形 + 2 对照）", (await scenes.count()) === 8);
    await scenes.nth(0).click(); await dpage.waitForTimeout(200);
    ok("场景①稳态≈承诺 → 全绿", (await dpage.locator("#tbk-sim-out").textContent()).includes("全绿"));
    await scenes.nth(1).click(); await dpage.waitForTimeout(200);
    ok("场景②稳态+小突发 → 见黄", (await dpage.locator("#tbk-sim-out").textContent()).includes("出现黄报文"));
    await scenes.nth(2).click(); await dpage.waitForTimeout(200);
    ok("场景③稳态超承诺 → 见红", (await dpage.locator("#tbk-sim-out").textContent()).includes("出现红报文"));
    await scenes.nth(3).click(); await dpage.waitForTimeout(200);
    ok("场景④trTCM 超 CIR 未超 PIR → 见黄", (await dpage.locator("#tbk-sim-out").textContent()).includes("出现黄报文")
      && !(await dpage.locator("#tbk-sim-out").textContent()).includes("出现红报文"));
    ok("场景④trTCM 参数区可见、srTCM 参数区隐藏",
      await dpage.locator("#tbk-tr-params").isVisible() && !(await dpage.locator("#tbk-sr-params").isVisible()));
    /* 整形场景①：突发排队平滑（期望值经事件驱动+毫秒步进双实现交叉验证） */
    await scenes.nth(4).click(); await dpage.waitForTimeout(200);
    const shapeText = await dpage.locator("#tbk-sim-out").textContent();
    ok("场景⑤整形突发平滑 → 教学模型说明 + 全发送", shapeText.includes("整形模型与参数") && shapeText.includes("发送 48") && shapeText.includes("尾丢弃 0"), shapeText.slice(0, 60));
    ok("场景⑤最大时延 56 ms（手推一致）", shapeText.includes("最大时延 56 ms"), shapeText.match(/最大时延[^·]*/)?.[0]);
    /* 第 4 轮：整形抖动统计（期望值经事件驱动/毫秒步进/手推时延序列三法交叉验证，见第 4 轮报告） */
    ok("场景⑤抖动统计在位（相邻差均值 1.8 ms · 标准差 20.5 ms）",
      shapeText.includes("相邻报文时延差均值）1.8 ms") && shapeText.includes("时延标准差 20.5 ms"),
      shapeText.match(/抖动[^·]*/)?.[0]);
    ok("场景⑤整形参数区可见、监管参数区隐藏",
      await dpage.locator("#tbk-sh-params").isVisible() && !(await dpage.locator("#tbk-sr-params").isVisible()) && !(await dpage.locator("#tbk-tr-params").isVisible()));
    ok("场景⑤队列深度曲线 SVG + 逐包表 48 行", (await dpage.locator("#tbk-sim-out svg").count()) === 1
      && (await dpage.locator("#tbk-sim-out tbody tr").count()) === 48);
    await dpage.locator("#tbk-sim-out").scrollIntoViewIfNeeded();
    await shot(dpage, "r5-tokenbucket-shape-desktop.png");
    /* 整形场景②：持续超速率 → 队列满尾丢弃 */
    await scenes.nth(5).click(); await dpage.waitForTimeout(200);
    const shape2 = await dpage.locator("#tbk-sim-out").textContent();
    ok("场景⑥整形持续超速率 → 发送 59/尾丢弃 21、队列峰值 8,000 B",
      shape2.includes("发送 59") && shape2.includes("尾丢弃 21") && shape2.includes("最大队列深度 8,000 B"), shape2.slice(0, 80));
    /* ---------- 一键对照（第 4 轮新增视图）：同流量两模式并列表 ----------
       期望值三法交叉验证（站点事件驱动 / 独立毫秒步进 / 手推时延序列，见第 4 轮报告）：
       监管侧 srTCM 绿 41/黄 7/红 0；整形侧 发送 48/丢弃 0/最大时延 56ms/平均 16.625ms/
       标准差 20.482ms/相邻差均值 84/47≈1.787ms/峰值队列 9,000B。 */
    await scenes.nth(6).click(); await dpage.waitForTimeout(250);
    const cmpText = await dpage.locator("#tbk-sim-out").textContent();
    ok("一键对照：表头两列（监管入向 CAR pp.38 / 整形出向 GTS pp.41）",
      cmpText.includes("监管 srTCM（入向 · CAR，课件 pp.38）") && cmpText.includes("整形 令牌桶（出向 · GTS，课件 pp.41）"), cmpText.slice(0, 80));
    ok("一键对照：监管侧 绿 41 / 黄 7 / 红 0（与手推一致）",
      cmpText.includes("绿 41") && cmpText.includes("黄 7") && cmpText.includes("红 0"));
    ok("一键对照：整形侧 发送 48 / 尾丢弃 0、最大时延 56 ms、平均时延 16.6 ms",
      cmpText.includes("发送 48") && cmpText.includes("尾丢弃 0") && cmpText.includes("最大时延 56 ms") && cmpText.includes("平均时延 16.6 ms"));
    ok("一键对照：抖动（相邻差均值 1.8 ms · 标准差 20.5 ms）+ 峰值队列 9,000 B",
      cmpText.includes("相邻报文时延差均值 1.8 ms") && cmpText.includes("标准差 20.5 ms") && cmpText.includes("峰值队列 9,000 B"));
    ok("一键对照：对照解读在位（pp.64–65 部署位置 + 「进的管/出的顺」记法）",
      cmpText.includes("pp.64–65") && cmpText.includes("进的管"));
    /* 第 5 轮：「端系统反应」对照行（s5「预测并验证」note 的实验化）——
       推荐参数下 红 0/丢弃 0 → 两侧均为条件式表述（若出现红丢包 / 本次不丢包） */
    ok("一键对照：端系统反应行在位（s5 预测并验证 · 红 0/丢 0 → 条件式表述）",
      cmpText.includes("端系统反应（s5「预测并验证」）") && cmpText.includes("若出现红丢包") && cmpText.includes("本次不丢包"));
    await dpage.locator("#tbk-sim-out .tbl-wrap").first().scrollIntoViewIfNeeded();
    await shot(dpage, "r5-tokenbucket-compare-desktop.png");
    /* ---------- 按当前参数对照（第 5 轮新增）：改参后不重置、直接对照 ----------
       期望值经独立毫秒步进实现复算（scratch：/tmp/opencode/tb5/crosscheck.mjs，
       先复现 r4 三法验证值 41/7/0 与 48/56/16.625/20.482/1.787/9000 全一致后才采信）：
       监管 CIR=0.5 → 绿 26/黄 10/红 12（手推核对：稳态段 8 黄 + t=250 九包 2 黄 7 红 +
       后段稳态 9 绿 5 红；注意黄报文不扣 Tc——手推初稿曾误扣 Tc 得 25/10/13，以脚本为准径正）；
       整形 Q=8000 → 发送 47/尾丢弃 1/峰值 8,000 B/最大时延 48 ms
       （t=250 九包齐至 9,000 B > Q → 末位 1 包尾丢弃）。
       交互流（真实点击）：整形模式填 Q（该行可见）→ 切 sr 模式填 CIR（该行可见）→
       切回整形模式 → 按当前参数对照（runCompare 对隐藏参数行照样读数——r4 已验证的行为）。 */
    await dpage.fill("#tbk-sh-q", "8000");
    await dpage.locator("#tbk-m-sr").click();
    await dpage.waitForTimeout(100);
    await dpage.fill("#tbk-cir", "0.5");
    await dpage.locator("#tbk-m-shape").click();
    await dpage.waitForTimeout(100);
    await scenes.nth(7).click(); await dpage.waitForTimeout(250);
    const cmpNow = await dpage.locator("#tbk-sim-out").textContent();
    ok("按当前参数对照：参数区不被重置（CIR=0.5 / Q=8000 保持）",
      (await dpage.inputValue("#tbk-cir")) === "0.5" && (await dpage.inputValue("#tbk-sh-q")) === "8000");
    ok("按当前参数对照：表内反映当前参数（CIR=0.5 Mbps / Q=8,000 B）",
      cmpNow.includes("CIR=0.5 Mbps") && cmpNow.includes("Q=8,000 B"));
    ok("按当前参数对照：监管侧 绿 26 / 黄 10 / 红 12（独立复算+手推核对）",
      cmpNow.includes("绿 26") && cmpNow.includes("黄 10") && cmpNow.includes("红 12"));
    ok("按当前参数对照：整形侧 发送 47 / 尾丢弃 1、峰值队列 8,000 B、最大时延 48 ms",
      cmpNow.includes("发送 47") && cmpNow.includes("尾丢弃 1") && cmpNow.includes("峰值队列 8,000 B") && cmpNow.includes("最大时延 48 ms"));
    ok("按当前参数对照：端系统反应行切换为「红 12 个被丢 / 本次 1 个尾丢弃」表述",
      cmpNow.includes("红 12 个被丢") && cmpNow.includes("本次 1 个尾丢弃"));
    ok("按当前参数对照不改动当前模式单选（仍为整形）",
      await dpage.locator("#tbk-m-shape").isChecked());
    await dpage.locator("#tbk-sim-out .tbl-wrap").first().scrollIntoViewIfNeeded();
    await shot(dpage, "r5-tokenbucket-cmpnow-desktop.png");
    /* 整形输入校验负例：桶深 < 报文 */
    await dpage.fill("#tbk-sh-b", "500");
    await dpage.locator("#tbk-sim").click();
    await dpage.waitForTimeout(150);
    ok("整形校验：桶深 B(500) < 报文 S(1000) → 报错",
      (await dpage.locator("#tbk-sim-out .lab-err").count()) === 1
      && (await dpage.locator("#tbk-sim-out").textContent()).includes("必须 ≥ 报文大小"));
    await dpage.fill("#tbk-sh-b", "2000");
    /* 反向速算 */
    await dpage.locator("#tbk-rev").scrollIntoViewIfNeeded();
    await dpage.locator("#tbk-rev").click();
    await dpage.waitForTimeout(150);
    ok("反向速算产出所需桶深", (await dpage.locator("#tbk-rev-out").textContent()).includes("需要桶深"));
    /* Part1 示例预设 */
    await dpage.locator(".tbk-pre1").first().click();
    await dpage.waitForTimeout(200);
    ok("示例预设写入 r=10/B=12.5/E=20 并重算",
      (await dpage.inputValue("#tbk-r")) === "10" && (await dpage.inputValue("#tbk-b")) === "12.5"
      && (await dpage.locator("#tbk-out").textContent()).includes("承诺速率"));
    await dpage.locator("#tbk-out").scrollIntoViewIfNeeded();
    await shot(dpage, "r5-tokenbucket-desktop.png");

    /* ---------- 桌面：ch6/s5 嵌入实验 + 对照动画 ---------- */
    console.log("#/ch6/s5:");
    await goto(dpage, "#/ch6/s5");
    const embed = dpage.locator('[data-lab="tokenbucket"]');
    ok("令牌桶实验嵌入块在位", (await embed.count()) === 1);
    ok("嵌入块已挂载（含演算输出）", (await embed.textContent()).includes("承诺速率"));
    ok("嵌入块说明含整形模式（第 3 轮更新）", (await embed.textContent()).includes("整形"));
    const anim6 = dpage.locator(".animfig");
    ok("「整形 vs 监管」对照动画挂载", (await anim6.count()) >= 1
      && (await anim6.first().getAttribute("data-anim-mounted")) === "1");

    /* ---------- 桌面：ch7/s7 ISATAP/6to4 补充块 + 时序动画 ---------- */
    console.log("#/ch7/s7:");
    await goto(dpage, "#/ch7/s7");
    const s7 = await dpage.locator("#app").textContent();
    ok("ISATAP 寻址实例演算补充块在位", s7.includes("ISATAP 寻址实例演算") && s7.includes("0000:5EFE:C000:0282"));
    ok("6to4 实例演算补充段在位", s7.includes("6to4 实例演算补充") && s7.includes("2002:8001:0203::/48"));
    const anim7 = dpage.locator(".animfig");
    ok("ISATAP 上线时序动画挂载（1 幅）", (await anim7.count()) === 1 && (await anim7.first().getAttribute("data-anim-mounted")) === "1");
    /* 第 5 轮：reducedMotion 主页面——animkit 直接呈现终态、不创建控制条、字幕停末步
       （截图确定化的核心；控制条交互断言移至下方 no-preference 单独页面） */
    const capInfo = await dpage.evaluate(() => {
      const fig = document.querySelector(".animfig");
      const caps = [...fig.querySelectorAll("[data-cap]")];
      const line = fig.querySelector("[data-capline]");
      return { nCaps: caps.length, last: caps.length ? caps[caps.length - 1].textContent : "", line: line ? line.textContent : "" };
    });
    ok("reducedMotion：动画终态呈现（字幕=末步文本）且不创建控制条",
      capInfo.nCaps > 0 && capInfo.line === capInfo.last && (await anim7.locator("[data-anim-pause]").count()) === 0,
      JSON.stringify(capInfo).slice(0, 120));
    await anim7.first().scrollIntoViewIfNeeded();
    await shot(dpage, "r5-ch7s7-desktop.png");
    /* ---------- 动画控制条交互：单独 no-preference 页面 ----------
       animkit 在 reduced 模式下不创建控制条（mount() 的 if(!reduced()) 分支），
       r4 起的控制条断言语义在此原样保留执行（暂停/单步/上一步/恢复）。 */
    const { ctx: nctx, page: npage } = await newPage({ width: 1280, height: 900 }, { reducedMotion: "no-preference" });
    await goto(npage, "#/ch7/s7");
    const anim7n = npage.locator(".animfig");
    ok("动画控制条在位（暂停/单步/上一步/指示器）[no-preference 页面]",
      (await anim7n.locator("[data-anim-pause]").count()) === 1 && (await anim7n.locator("[data-anim-step]").count()) === 1
      && (await anim7n.locator("[data-anim-back]").count()) === 1 && (await anim7n.locator("[data-anim-ind]").count()) === 1);
    /* 控制条交互：暂停→按钮文案切换+指示器「已暂停」；上一步→下一步 可逆推进
       （不用「暂停后直接单步 +1」：自动播放可能已跑到末步，单步会被钳制；
        「上一步再下一步」在任意 t 处都严格 +1，t=0 时上一步钳制、下一步仍 +1） */
    await anim7n.first().scrollIntoViewIfNeeded();
    await anim7n.locator("[data-anim-pause]").click();
    await npage.waitForTimeout(120);
    const indAfterPause = await anim7n.locator("[data-anim-ind]").textContent();
    ok("暂停 → 按钮变「▶ 播放」、指示器含「已暂停」",
      (await anim7n.locator("[data-anim-pause]").textContent()).includes("播放") && indAfterPause.includes("已暂停"), indAfterPause);
    const stepNum = (s) => { const m = s.match(/步 (\d+)/); return m ? +m[1] : -1; };
    await anim7n.locator("[data-anim-back]").click();
    await npage.waitForTimeout(120);
    const indAfterBack = await anim7n.locator("[data-anim-ind]").textContent();
    await anim7n.locator("[data-anim-step]").click();
    await npage.waitForTimeout(120);
    const indAfterStep = await anim7n.locator("[data-anim-ind]").textContent();
    ok("上一步→下一步：步数严格 +1（" + stepNum(indAfterBack) + " → " + stepNum(indAfterStep) + "）",
      stepNum(indAfterStep) === stepNum(indAfterBack) + 1, indAfterBack + " → " + indAfterStep);
    await anim7n.locator("[data-anim-pause]").click();
    await npage.waitForTimeout(120);
    ok("再点 → 恢复播放（按钮变「⏸ 暂停」）", (await anim7n.locator("[data-anim-pause]").textContent()).includes("暂停"));
    await nctx.close();

    /* ---------- 桌面：搜索标题高亮 ---------- */
    console.log("#/search:");
    await goto(dpage, "#/search?q=" + encodeURIComponent("子网划分"));
    ok("搜索「子网划分」有结果", (await dpage.locator(".result-item").count()) > 0);
    ok("结果标题 <mark> 高亮（第 2 轮增强）", (await dpage.locator(".ri-title mark").count()) > 0
      && (await dpage.locator(".ri-title").first().textContent()).includes("子网划分"));
    ok("结果摘录 <mark> 高亮", (await dpage.locator(".ri-ex mark").count()) > 0);
    await goto(dpage, "#/search?q=" + encodeURIComponent("三次握手"));
    ok("搜索「三次握手」摘录高亮", (await dpage.locator(".ri-ex mark").count()) > 0);
    await dpage.locator(".result-item").first().scrollIntoViewIfNeeded();
    await shot(dpage, "r5-search-desktop.png");

    /* ---------- 桌面：自测全流程（真实浏览器事件链） ---------- */
    console.log("#/ch1/quiz:");
    await goto(dpage, "#/ch1/quiz");
    const nQ = await dpage.locator(".q-card").count();
    ok("自测题卡 6 张（与 ch1 数据一致）", nQ === 6, "got " + nQ);
    /* 按 COURSE_DATA 勾选正确选项（真实 click → change 事件链） */
    await dpage.evaluate(() => {
      const qs = window.COURSE_DATA.ch1.quiz;
      qs.forEach(q => {
        document.querySelectorAll('input[name="' + q.id + '"]').forEach(inp => {
          if (q.answer.includes(+inp.value)) inp.click();
        });
      });
    });
    await dpage.locator("#quiz-submit").click();
    await dpage.waitForTimeout(250);
    const scoreTxt = await dpage.locator("#quiz-score").textContent();
    ok("全对提交 → 满分批改 6/6", scoreTxt.includes("本次得分 6 / 6"), scoreTxt);
    ok("逐卡判定 good + 逐项解析 + 综合解析",
      (await dpage.locator(".fb-verdict.good").count()) === 6 && (await dpage.locator(".fb-analysis").count()) === 6);
    ok("正确选项 .correct 标记", (await dpage.locator(".q-opts li.correct").count()) >= 6);
    ok("提交按钮禁用、题卡 fieldset 禁用（批改后锁定，选项不可再点）",
      await dpage.locator("#quiz-submit").isDisabled()
      && await dpage.locator(".q-card").first().locator("input").first().isDisabled()
      && await dpage.evaluate(() => document.querySelector(".q-card").disabled === true),
      "btn/card/input 三重检查");
    const quizLS = await dpage.evaluate(() => JSON.parse(localStorage.getItem("cw.v1.state") || "{}"));
    ok("最好成绩持久化 localStorage（best=6/total=6/attempts=1）",
      quizLS.quizzes && quizLS.quizzes.ch1 && quizLS.quizzes.ch1.best === 6 && quizLS.quizzes.ch1.total === 6 && quizLS.quizzes.ch1.attempts === 1,
      JSON.stringify(quizLS.quizzes));
    await dpage.locator("#quiz-score").scrollIntoViewIfNeeded();
    await shot(dpage, "r5-quiz-desktop.png");

    /* ---------- 桌面：测验批改扩章（第 4 轮，任务 2）——ch6 multi 部分正确 + ch8 judge ---------- */
    console.log("#/ch6/quiz（multi 题部分正确计分）:");
    await goto(dpage, "#/ch6/quiz");
    const nQ6 = await dpage.locator(".q-card").count();
    ok("ch6 题卡 6 张（与数据一致）", nQ6 === 6, "got " + nQ6);
    await dpage.evaluate(() => {
      const qs = window.COURSE_DATA.ch6.quiz;
      qs.forEach(q => {
        /* q4 为 multi（答案 [0,1,2]）：故意只选前两项，验证「部分正确」按全或无判错 */
        const want = q.id === "ch6-q4" ? q.answer.slice(0, 2) : q.answer;
        document.querySelectorAll('input[name="' + q.id + '"]').forEach(inp => {
          if (want.includes(+inp.value)) inp.click();
        });
      });
    });
    await dpage.locator("#quiz-submit").click();
    await dpage.waitForTimeout(250);
    const score6 = await dpage.locator("#quiz-score").textContent();
    ok("ch6 multi 题 3 选 2 → 判错、总分 5/6（全或无、无部分分）", score6.includes("本次得分 5 / 6"), score6);
    const q4card = dpage.locator('.q-card[data-q="ch6-q4"]');
    ok("ch6-q4 判定 bad + .correct×2 + .missed×1（漏选标记）",
      (await q4card.locator(".fb-verdict.bad").count()) === 1
      && (await q4card.locator(".q-opts li.correct").count()) === 2
      && (await q4card.locator(".q-opts li.missed").count()) === 1);
    ok("ch6-q4 explain 逐项渲染 4 项 + 综合解析在位（行为合同）",
      (await q4card.locator("[data-fb] ul li").count()) === 4
      && (await q4card.locator(".fb-analysis").textContent()).includes("行为合同"));
    console.log("#/ch8/quiz（judge 题）:");
    await goto(dpage, "#/ch8/quiz");
    const nQ8 = await dpage.locator(".q-card").count();
    ok("ch8 题卡 7 张（与数据一致）", nQ8 === 7, "got " + nQ8);
    ok("judge 题渲染 radio、multi 题渲染 checkbox",
      (await dpage.locator('input[name="ch8-q7"]').first().getAttribute("type")) === "radio"
      && (await dpage.locator('input[name="ch8-q2"]').first().getAttribute("type")) === "checkbox");
    await dpage.evaluate(() => {
      const qs = window.COURSE_DATA.ch8.quiz;
      qs.forEach(q => {
        /* q7 为 judge（答案 [1]=错误）：故意选「正确」（[0]），其余全对 */
        const want = q.id === "ch8-q7" ? [0] : q.answer;
        document.querySelectorAll('input[name="' + q.id + '"]').forEach(inp => {
          if (want.includes(+inp.value)) inp.click();
        });
      });
    });
    await dpage.locator("#quiz-submit").click();
    await dpage.waitForTimeout(250);
    const score8 = await dpage.locator("#quiz-score").textContent();
    ok("ch8 judge 题答错 → 本次得分 6 / 7", score8.includes("本次得分 6 / 7"), score8);
    const q7card = dpage.locator('.q-card[data-q="ch8-q7"]');
    ok("ch8-q7 判定 bad + explain 2 项（含 pp.8 原文「不再经过 P2P 网络」）",
      (await q7card.locator(".fb-verdict.bad").count()) === 1
      && (await q7card.locator("[data-fb] ul li").count()) === 2
      && (await q7card.locator("[data-fb]").textContent()).includes("不再经过 P2P 网络"));
    await dpage.locator("#quiz-score").scrollIntoViewIfNeeded();
    await shot(dpage, "r5-quiz-ch6ch8-desktop.png");

    /* ---------- 桌面：测验批改 8 章全遍历（第 5 轮，任务 3） ----------
       数据驱动：8 章 quiz 各按 COURSE_DATA 全对勾选→提交→满分（真实事件链）。
       覆盖全部 53 题的 answer 一致性批改（r4 已深覆盖 ch1/ch6/ch8 的判分语义，
       此处补全 ch2/ch3/ch4/ch5/ch7 及全部题型的真实浏览器批改路径）。 */
    console.log("测验 8 章全遍历（全对 → 满分）:");
    const quizChs = await dpage.evaluate(() => window.COURSE_DATA.course.chapters.map(id => {
      const c = window.COURSE_DATA[id];
      return { id: c.id, num: c.num, total: (c.quiz || []).length };
    }));
    const sweepBad = [];
    for (const ch of quizChs) {
      await goto(dpage, "#/ch" + ch.num + "/quiz");
      /* quizDraft 为内存对象（js/app.js pageQuiz）：本会话先前已批改的章（ch1/ch6/ch8）
         回访时 draft.graded=true（submit 禁用、fieldset 锁定、多选预勾选会被 click 反选）。
         逐章先点「重做本章」清残留（应用自带重置入口，顺带覆盖该按钮的真实交互）。 */
      await dpage.locator("#quiz-retry").click();
      await dpage.waitForTimeout(150);
      const nCards = await dpage.locator(".q-card").count();
      if (nCards !== ch.total) { sweepBad.push(ch.id + " 题卡数 " + nCards + "≠" + ch.total); continue; }
      await dpage.evaluate((cid) => {
        const qs = window.COURSE_DATA[cid].quiz;
        qs.forEach(q => {
          document.querySelectorAll('input[name="' + q.id + '"]').forEach(inp => {
            if (q.answer.includes(+inp.value)) inp.click();
          });
        });
      }, ch.id);
      await dpage.locator("#quiz-submit").click();
      await dpage.waitForTimeout(200);
      const scoreTxt = await dpage.locator("#quiz-score").textContent();
      const goodN = await dpage.locator(".fb-verdict.good").count();
      if (!scoreTxt.includes(`本次得分 ${ch.total} / ${ch.total}`) || goodN !== ch.total) {
        sweepBad.push(ch.id + " :: " + scoreTxt + " good=" + goodN);
      }
    }
    ok("测验 8 章遍历：逐章全对 → 满分 + 逐卡 good（" + quizChs.reduce((s, c) => s + c.total, 0) + " 题）",
      sweepBad.length === 0, sweepBad.join("; "));
    ok("测验遍历覆盖 8 章共 53 题（与首页统计一致）",
      quizChs.length === 8 && quizChs.reduce((s, c) => s + c.total, 0) === 53,
      JSON.stringify(quizChs.map(c => c.id + ":" + c.total)));
    await dpage.locator("#quiz-score").scrollIntoViewIfNeeded();
    await shot(dpage, "r5-quiz-sweep-desktop.png");

    /* ---------- 桌面：术语过滤 ---------- */
    console.log("#/glossary:");
    await goto(dpage, "#/glossary");
    await dpage.fill("#gloss-filter", "DSCP");
    await dpage.waitForTimeout(150);
    const glossTxt = await dpage.locator("#gloss-list").textContent();
    ok("术语过滤命中 DSCP、排除无关术语", glossTxt.includes("DSCP") && !glossTxt.includes("抖动"));
    await dctx.close();

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844 · 25 路由遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const h of ROUTES) {
      await goto(mpage, h);
      const nav = await navOk(mpage, h);
      ok("移动路由可达 " + h, nav.hashOk && nav.rendered, `hash=${nav.hashOk} rendered=${nav.rendered}`);
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + h, ov <= 1, "overflow=" + ov + "px");
    }
    /* 全量节页+自测扫描（仅溢出断言；移动端是溢出高发视口） */
    console.log(`移动 · 全量 ${ALL_ROUTES.length} 条节/自测路由溢出扫描:`);
    for (const h of ALL_ROUTES) {
      await goto(mpage, h, 200);
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + h, ov <= 1, "overflow=" + ov + "px");
    }

    /* ---------- 移动：抽屉开合 ---------- */
    console.log("index.html 移动:");
    await goto(mpage, "#/");
    await mpage.locator("#menu-btn").click();
    await mpage.waitForTimeout(300);
    ok("抽屉可展开（body.nav-open）", await mpage.evaluate(() => document.body.classList.contains("nav-open")));
    await mpage.locator("#drawer-mask").click({ force: true });
    await mpage.waitForTimeout(300);
    ok("遮罩可收起抽屉", await mpage.evaluate(() => !document.body.classList.contains("nav-open")));
    await shot(mpage, "r5-home-mobile.png");

    /* ---------- 移动：令牌桶实验 SVG 横滚可读性（本轮重点） ---------- */
    console.log("#/labs/tokenbucket 移动:");
    await goto(mpage, "#/labs/tokenbucket");
    const svgInfo = await mpage.locator("#tbk-out .fig-inner").evaluate(el => {
      const svg = el.querySelector("svg");
      const cs = getComputedStyle(el);
      return {
        wrapOX: cs.overflowX, wrapSW: el.scrollWidth, wrapCW: el.clientWidth,
        svgW: svg ? svg.getBoundingClientRect().width : 0
      };
    });
    ok("实验 SVG 容器 overflow-x:auto（" + svgInfo.wrapOX + "）", ["auto", "scroll"].includes(svgInfo.wrapOX));
    ok("SVG 保持原生宽度 ≥540px（移动端不压缩字号，min-width 约定）", svgInfo.svgW >= 540, "svgW=" + svgInfo.svgW);
    ok("SVG 图内可横滚（scrollWidth > clientWidth：" + svgInfo.wrapSW + ">" + svgInfo.wrapCW + "）",
      svgInfo.wrapSW > svgInfo.wrapCW);
    const moved = await mpage.locator("#tbk-out .fig-inner").evaluate(el => { el.scrollLeft = 200; return el.scrollLeft; });
    ok("scrollLeft 实际可动（" + moved + "px）", moved > 0);
    /* 逐包表横滚 */
    const tblInfo = await mpage.locator("#tbk-sim-out .tbl-wrap").first().evaluate(el => ({
      ox: getComputedStyle(el).overflowX, sw: el.scrollWidth, cw: el.clientWidth
    }));
    ok("逐包表 .tbl-wrap 横滚容器（overflow-x:" + tblInfo.ox + "）", ["auto", "scroll"].includes(tblInfo.ox));
    const tblMoved = await mpage.locator("#tbk-sim-out .tbl-wrap").first().evaluate(el => {
      if (el.scrollWidth <= el.clientWidth) return -1; /* 未溢出视为通过 */
      el.scrollLeft = 200; return el.scrollLeft;
    });
    ok("逐包表可实际横向滚动", tblMoved === -1 || tblMoved > 0, "scrollLeft=" + tblMoved);
    /* 整形场景在移动端同样可横滚 */
    await mpage.locator(".tbk-scene").nth(4).click();
    await mpage.waitForTimeout(250);
    ok("移动端整形场景渲染（时延统计在位）", (await mpage.locator("#tbk-sim-out").textContent()).includes("最大时延"));
    await mpage.locator("#tbk-sim-out svg").scrollIntoViewIfNeeded();
    await shot(mpage, "r5-tokenbucket-shape-mobile.png");
    /* 一键对照表在移动端（第 4 轮新增视图）：.tbl-wrap 横滚容器 + 页面无溢出 */
    await mpage.locator(".tbk-scene").nth(6).click();
    await mpage.waitForTimeout(250);
    const cmpMobile = await mpage.locator("#tbk-sim-out").textContent();
    ok("移动端一键对照渲染（绿 41/黄 7/红 0 + 发送 48）",
      cmpMobile.includes("绿 41") && cmpMobile.includes("黄 7") && cmpMobile.includes("红 0") && cmpMobile.includes("发送 48"));
    const cmpTbl = await mpage.locator("#tbk-sim-out .tbl-wrap").first().evaluate(el => ({
      ox: getComputedStyle(el).overflowX, sw: el.scrollWidth, cw: el.clientWidth
    }));
    ok("移动端对照表 .tbl-wrap 横滚容器（overflow-x:" + cmpTbl.ox + "）", ["auto", "scroll"].includes(cmpTbl.ox), JSON.stringify(cmpTbl));
    const cmpOv = await overflowPx(mpage);
    ok("移动端一键对照页面无横向溢出", cmpOv <= 1, "overflow=" + cmpOv + "px");
    await mpage.locator("#tbk-sim-out .tbl-wrap").first().scrollIntoViewIfNeeded();
    await shot(mpage, "r5-tokenbucket-compare-mobile.png");

    /* ---------- 移动：ch7/s7 与搜索 ---------- */
    console.log("#/ch7/s7 移动:");
    await goto(mpage, "#/ch7/s7");
    const s7m = await mpage.locator("#app").textContent();
    ok("移动端 ISATAP/6to4 补充块在位", s7m.includes("ISATAP 寻址实例演算") && s7m.includes("6to4 实例演算补充"));
    ok("移动端 ISATAP 动画挂载", (await mpage.locator(".animfig[data-anim-mounted='1']").count()) === 1);
    await mpage.locator(".animfig").first().scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    await shot(mpage, "r5-ch7s7-mobile.png");
    console.log("#/search 移动:");
    await goto(mpage, "#/search?q=" + encodeURIComponent("子网划分"));
    ok("移动端搜索结果标题高亮", (await mpage.locator(".ri-title mark").count()) > 0);
    await shot(mpage, "r5-search-mobile.png");

    /* ---------- 移动：自测页渲染与可答性 ---------- */
    console.log("#/ch1/quiz 移动:");
    await goto(mpage, "#/ch1/quiz");
    ok("移动端题卡 6 张", (await mpage.locator(".q-card").count()) === 6);
    await mpage.locator(".q-card").first().locator("input").first().check();
    ok("移动端可勾选选项", await mpage.locator(".q-card").first().locator("input").first().isChecked());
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
