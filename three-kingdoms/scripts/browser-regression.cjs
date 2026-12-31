/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（第 3 轮引入）
   playwright-core + 缓存 chromium headless shell；自启本地 HTTP 服务，用后即停。

   运行（均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/shot/node_modules
     node scripts/browser-regression.cjs
   可选环境变量：PW_PORT（默认 8110——8102 为另一 worktree 常驻开发服务占用、8084 为用户
   自有服务，均不可占；8110 为第四轮巡检指派端口）、
   PW_CORE（playwright-core 路径）、CHROME_PATH（浏览器二进制）。

   覆盖：
     · 桌面 1280×900 + 移动 390×844 双视口遍历全部 8 页（index + 7 pages）；
     · 断言控制台/页面错误 0（外部字体网络噪声除外）；
     · 断言无横向溢出（scrollWidth − clientWidth ≤ 1px）；
     · 第 3 轮重点：人物卷群像、关系网 22 节点 31 连线与类型筛选、编年 60 条筛选；
     · 第 4 轮新增：对照卷 18 事（含关羽义释曹操、关羽辞曹）、群像 18 卡
       （含张飞、夏侯惇、刘表）、关系网节点点击跳转主传/群像锚点（p-<id>/g-<id>）；
     · 第 5 轮新增：舆图年号切换（219 切片州色/信息面板）、武侯墓面板、
       对照卷 19 事（含关羽单刀赴会、条目锚点 cmp-*）、群像卡「参见」互链 6 处、
       关系网节点悬停 title 摘语、走马楼吴简复验数据（有字简七万六千余枚）；
     · 截图按项目惯例存 screenshots/（desktop-*.png / mobile-*.png）。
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
    "/tmp/opencode/shot/node_modules/playwright-core",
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
const PORT = process.env.PW_PORT || "8110"; /* 第 4 轮：8102 被另一 worktree 常驻占用，巡检指派 8110 */
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "screenshots");
const CHROME = process.env.CHROME_PATH ||
  path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");

/* 全部页面（与导航一致） */
const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/battles.html", "pages/characters.html",
  "pages/map.html", "pages/sources.html", "pages/system.html", "pages/yanyi.html"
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
  }, 300000);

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
    const shot = (page, name, full) => page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: !!full });

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900：");

    /* ---- 首页 ---- */
    console.log("index.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("首页 h1 含「三国」", (await page.locator("h1").first().textContent()).includes("三国"));
      ok("首页卷门 8 处（七卷＋界限）", await page.locator(".gate").count() === 8, "got " + await page.locator(".gate").count());
      ok("首页群像计数已同步为「十八家」", (await page.locator("body").textContent()).includes("十八家群像"));
      ok("首页对照计数已同步为「十九事」", (await page.locator("body").textContent()).includes("十九事"));
      ok("桌面首页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-index.png");
      await ctx.close();
    }

    /* ---- 编年页：60 条 + 类别筛选 ---- */
    console.log("pages/timeline.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("编年条目总数 60", await page.locator("#tl-host .ev").count() === 60, "got " + await page.locator("#tl-host .ev").count());
      const visCount = () => page.evaluate(() =>
        Array.from(document.querySelectorAll("#tl-host .ev")).filter(el => !el.classList.contains("hidden")).length);
      const firstKind = await page.evaluate(() => {
        const c = document.querySelector('#tl-filters .chip[data-k]:not([data-k="all"])');
        return c ? c.getAttribute("data-k") : null;
      });
      ok("筛选条存在且含「全部」之外的类别", !!firstKind, "firstKind=" + firstKind);
      if (firstKind) {
        await page.click('#tl-filters .chip[data-k="' + firstKind + '"]');
        await page.waitForTimeout(150);
        const v = await visCount();
        ok("筛选「" + firstKind + "」→ 可见 0<x<60", v > 0 && v < 60, "got " + v);
        await page.click('#tl-filters .chip[data-k="all"]');
        await page.waitForTimeout(150);
        ok("恢复「全部」→ 60 条", (await visCount()) === 60);
      }
      ok("桌面编年页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-timeline.png");
      await ctx.close();
    }

    /* ---- 人物页：五传 + 十八群像（参见互链）+ 关系网 22/31（悬停摘语） ---- */
    console.log("pages/characters.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/characters.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("主传 5 篇（曹操/刘备/孙权/诸葛亮/司马懿）", await page.locator(".person-feature").count() === 5, "got " + await page.locator(".person-feature").count());
      ok("群像卡 18 张（十五家→十八家）", await page.locator(".person-card").count() === 18, "got " + await page.locator(".person-card").count());
      const bodyTxt = await page.locator("body").textContent();
      ok("第三轮小传：司马师在位（含「字子元」「景皇帝」）", bodyTxt.includes("司马师") && bodyTxt.includes("字子元") && bodyTxt.includes("景皇帝"));
      ok("第三轮小传：贾充在位（含「公闾」「泰始律」）", bodyTxt.includes("贾充") && bodyTxt.includes("公闾") && bodyTxt.includes("泰始律"));
      ok("第四轮新增小传：张飞/夏侯惇/刘表在位（含「字益德」「字元让」「字景升」）",
        bodyTxt.includes("字益德") && bodyTxt.includes("字元让") && bodyTxt.includes("字景升"));
      ok("关系网节点 22", await page.locator("#net-host g.node").count() === 22, "got " + await page.locator("#net-host g.node").count());
      ok("关系网连线 31", await page.locator("#net-host line.link").count() === 31, "got " + await page.locator("#net-host line.link").count());
      ok("关系网含司马师、贾充节点", await page.locator('#net-host g.node[data-id]').evaluateAll(
        gs => gs.some(g => g.textContent.includes("司马师")) && gs.some(g => g.textContent.includes("贾充"))));
      /* 第 4 轮新增：网节点点击跳转——主传 p-<id> 与群像卡 g-<id> 双通道 */
      const anchors = await page.evaluate(() =>
        ["g-xiahoudun", "g-zhangfei", "g-liubiao", "g-jiachong", "g-simashi", "p-caocao"].map(id => !!document.getElementById(id)));
      ok("跳转锚点 6 处在位（含新增三卡 g-xiahoudun/g-zhangfei/g-liubiao）", anchors.every(Boolean), JSON.stringify(anchors));
      await page.locator('#net-host g.node[data-id="xiahoudun"]').dispatchEvent("click");
      await page.waitForTimeout(80);
      ok("点夏侯惇节点 → 群像卡 #g-xiahoudun 获 flash 定位", await page.evaluate(() => document.getElementById("g-xiahoudun").classList.contains("flash")));
      await page.locator('#net-host g.node[data-id="caocao"]').dispatchEvent("click");
      await page.waitForTimeout(80);
      ok("点曹操节点 → 主传 #p-caocao 获 flash 定位", await page.evaluate(() => document.getElementById("p-caocao").classList.contains("flash")));
      /* 第 5 轮新增：群像卡「参见」互链与关系网悬停摘语 */
      const seeCount = await page.locator(".person-card .see").count();
      ok("群像卡「参见」行 6 处（关羽/张飞/赵云/周瑜/鲁肃/吕布）", seeCount === 6, "got " + seeCount);
      ok("鲁肃卡「参见」指向对照卷单刀赴会锚点", await page.evaluate(() => {
        const a = document.querySelector("#g-lusu .see a");
        return !!a && a.getAttribute("href") === "yanyi.html#cmp-dandao";
      }));
      ok("关系网节点悬停 title 含小传摘语（夏侯惇「伤左目」）", await page.evaluate(() => {
        const g = document.querySelector('#net-host g.node[data-id="xiahoudun"]');
        const t = g && g.querySelector("title");
        return !!t && t.textContent.includes("伤左目");
      }));
      /* 类型筛选：点一个非「全部」chip → 至少一条连线隐藏；回「全部」→ 全显 */
      const chips = await page.locator("#net-filters .chip").count();
      ok("关系筛选条 chip ≥ 2（全部＋类型）", chips >= 2, "got " + chips);
      if (chips >= 2) {
        await page.locator("#net-filters .chip").nth(1).click();
        await page.waitForTimeout(150);
        const hiddenLinks = await page.evaluate(() =>
          Array.from(document.querySelectorAll("#net-host line.link")).filter(l => l.style.display === "none").length);
        ok("点类型筛选 → 有连线被隐去", hiddenLinks > 0, "hidden=" + hiddenLinks);
        await page.locator("#net-filters .chip").first().click();
        await page.waitForTimeout(150);
        const hiddenAfter = await page.evaluate(() =>
          Array.from(document.querySelectorAll("#net-host line.link")).filter(l => l.style.display === "none").length);
        ok("回「全部」→ 连线全显", hiddenAfter === 0, "hidden=" + hiddenAfter);
      }
      ok("权力转移表节 #weijin 在位", await page.locator("#weijin").count() === 1);
      ok("人物页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-characters.png");
      await page.locator("#net").scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await page.locator("#net-host").screenshot({ path: path.join(SHOT_DIR, "desktop-characters-net.png") });
      await ctx.close();
    }

    /* ---- 对照页：19 事（第五轮增关羽单刀赴会） ---- */
    console.log("pages/yanyi.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/yanyi.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("对照条目 19（十八→十九）", await page.locator(".cmp").count() === 19, "got " + await page.locator(".cmp").count());
      const bodyTxt = await page.locator("body").textContent();
      ok("第三轮条目「张飞义释严颜」在位", bodyTxt.includes("张飞义释严颜"));
      ok("第四轮新条目「关羽义释曹操」在位（含《山阳公载记》）", bodyTxt.includes("关羽义释曹操") && bodyTxt.includes("山阳公载记"));
      ok("第四轮新条目「关羽辞曹」在位（含「彼各为其主」）", bodyTxt.includes("关羽辞曹") && bodyTxt.includes("彼各为其主"));
      ok("第五轮新条目「关羽单刀赴会」在位（含史文「单刀俱会」）", bodyTxt.includes("关羽单刀赴会") && bodyTxt.includes("单刀俱会"));
      ok("义释条按语补「哭郭嘉」史源（含《傅子》）", bodyTxt.includes("郭奉孝在，不使孤至此") && bodyTxt.includes("傅子"));
      ok("第五轮条目锚点在位（cmp-dandao/cmp-yishi/cmp-cicao）", await page.evaluate(() =>
        ["cmp-dandao", "cmp-yishi", "cmp-cicao"].every(id => !!document.getElementById(id))));
      ok("节题已同步「十九事勘对」", bodyTxt.includes("十九事勘对"));
      ok("桌面对照页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-yanyi.png");
      await ctx.close();
    }

    /* ---- 战役 / 舆图 / 史料 / 制度 ---- */
    console.log("pages/battles.html & map.html & sources.html & system.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/battles.html", { waitUntil: "load" });
      ok("桌面战役页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-battles.png");
      await page.goto(BASE + "/pages/map.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("舆图 SVG 渲染（#map-svg-host）", await page.locator("#map-svg-host svg").count() === 1);
      ok("桌面舆图页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-map.png");
      /* 第 5 轮新增：年号切换交互、州色、武侯墓面板 */
      ok("舆图时代切片 11 个", await page.locator("#era-chips .era-chip").count() === 11, "got " + await page.locator("#era-chips .era-chip").count());
      await page.locator("#era-chips .era-chip").nth(4).click();
      await page.waitForTimeout(150);
      ok("点 219 切片 → 信息面板含「建安二十四年」", (await page.locator("#era-info").textContent()).includes("建安二十四年"));
      ok("点 219 切片 → 益州染蜀色 #a63b2a、荆州染吴色 #3f6b52", await page.evaluate(() =>
        document.getElementById("pv-yi").getAttribute("fill") === "#a63b2a" &&
        document.getElementById("pv-jing").getAttribute("fill") === "#3f6b52"));
      ok("219 切片 chip 获 .on 态", await page.evaluate(() =>
        document.querySelectorAll("#era-chips .era-chip")[4].classList.contains("on")));
      ok("考古所见第三例：武侯墓面板 #wuhou-mu 在位", await page.locator("#wuhou-mu").count() === 1);
      await shot(page, "desktop-map-219.png");
      await page.goto(BASE + "/pages/sources.html", { waitUntil: "load" });
      ok("桌面史料页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      ok("史料卷走马楼吴简复验数据在位（有字简七万六千余枚）", (await page.locator("body").textContent()).includes("七万六千余枚"));
      await shot(page, "desktop-sources.png");
      await page.goto(BASE + "/pages/system.html", { waitUntil: "load" });
      ok("桌面制度页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "desktop-system.png");
      await ctx.close();
    }

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844：");
    {
      const { ctx, page } = await newPage({ width: 390, height: 844 }, true);

      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(300);
      ok("移动端首页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await page.click(".nav-toggle");
      await page.waitForTimeout(300);
      ok("移动目录可展开（.mainnav.open）", (await page.locator(".mainnav.open").count()) === 1);
      await shot(page, "mobile-index.png");
      await page.click(".nav-toggle");

      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      ok("移动端编年 60 条", await page.locator("#tl-host .ev").count() === 60);
      ok("移动端编年页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "mobile-timeline.png");

      await page.goto(BASE + "/pages/characters.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("移动端群像 18 卡", await page.locator(".person-card").count() === 18, "got " + await page.locator(".person-card").count());
      const netW = await page.locator("#net-host svg").evaluate(el => el.getBoundingClientRect().width);
      ok("移动端关系网 SVG 不超宽", netW <= 391, "w=" + Math.round(netW));
      ok("移动端人物页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "mobile-characters.png");

      await page.goto(BASE + "/pages/yanyi.html", { waitUntil: "load" });
      ok("移动端对照 19 事", await page.locator(".cmp").count() === 19, "got " + await page.locator(".cmp").count());
      ok("移动端对照页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "mobile-yanyi.png");

      for (const u of ["pages/battles.html", "pages/map.html", "pages/sources.html", "pages/system.html"]) {
        await page.goto(BASE + "/" + u, { waitUntil: "load" });
        ok("移动端无横向溢出 " + u, (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
        if (u === "pages/map.html") await shot(page, "mobile-map.png");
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
