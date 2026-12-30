/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（第 3 轮引入，仿 sui-dynasty 惯例）
   playwright-core + 缓存 chromium headless shell；自启本地 HTTP 服务，用后即停。

   运行（均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/shot/node_modules
     node scripts/browser-regression.cjs
   可选环境变量：PW_PORT（默认 8101）、PW_CORE、CHROME_PATH。

   覆盖：
     · 桌面 1280×900 + 移动 390×844 双视口遍历全部 14 页（index + 13 pages）；
     · 断言控制台/页面错误 0（外部字体网络噪声除外）；
     · 断言无横向溢出（scrollWidth − clientWidth ≤ 1px）；
     · 第 3 轮重点：politics 票拟/批红流程·司礼监与内书堂·阁臣更替表·厂卫编制、
       emperors 十六帝「葬·」小字与十三陵对应、六时段筛选器、
       diplomacy 宝船尺度争议限定语、military 蓟镇《明史》引文；
     · 截图按项目惯例存 docs/screenshots/（ming-d-*.png / ming-m-*.png）。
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
const PORT = process.env.PW_PORT || "8101";
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");
const CHROME = process.env.CHROME_PATH ||
  path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");

/* 其余页面（遍历查错与溢出用） */
const SWEEP = [
  "pages/history.html", "pages/timeline.html", "pages/fall.html",
  "pages/economy.html", "pages/culture.html", "pages/science.html",
  "pages/architecture.html", "pages/society.html", "pages/world.html"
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
    const shot = (page, name) => page.screenshot({ path: path.join(SHOT_DIR, name) });
    const bodyText = (page) => page.locator("body").textContent();

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900：");

    /* ---- 首页 ---- */
    console.log("index.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/index.html", { waitUntil: "load" });
      await page.waitForTimeout(400);
      ok("首页 title 含「大明」", (await page.title()).includes("大明"));
      ok("导航 5 组（首页+王朝+典章+文明+四海）",
        (await page.evaluate(() => document.querySelectorAll(".nav-menu > li").length)) === 5);
      ok("宝船卡片含争议限定语「（尺度学界存疑，并存备考）」",
        (await bodyText(page)).includes("（尺度学界存疑，并存备考）"));
      ok("桌面首页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-d-home.png");
      await ctx.close();
    }

    /* ---- 政治体制页：第 3 轮深写重点 ---- */
    console.log("pages/politics.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/politics.html", { waitUntil: "load" });
      ok("政治页 h1 渲染", (await page.locator("h1").first().textContent()).includes("政治体制"));
      ok("新增小节标题 4 个（.prose h3）", (await page.locator(".prose h3").count()) === 4,
        "got " + (await page.locator(".prose h3").count()));
      const h3s = await page.locator(".prose h3").allTextContents();
      ok("四标题齐：票拟批红/司礼监内书堂/阁臣更替/厂卫编制",
        h3s.some(t => t.includes("票拟与批红")) && h3s.some(t => t.includes("司礼监与内书堂")) &&
        h3s.some(t => t.includes("阁臣的更替")) && h3s.some(t => t.includes("厂卫的编制")), h3s.join("|"));
      const txt = await bodyText(page);
      ok("含《明史·职官志序》「内阁之拟票，不得不决于内监之批红」", txt.includes("内阁之拟票，不得不决于内监之批红"));
      ok("含「三杨」与「政归内阁」", txt.includes("三杨") && txt.includes("政归内阁"));
      ok("含「部权尽归内阁」", txt.includes("部权尽归内阁"));
      ok("含「非进士不入翰林，非翰林不入内阁」", txt.includes("非进士不入翰林，非翰林不入内阁"));
      ok("含「太阿倒握，威福下移」", txt.includes("太阿倒握，威福下移"));
      ok("含六科封驳「诏旨必由六科」", txt.includes("诏旨必由六科"));
      ok("内书堂系年「宣德四年即1429年」并存异说", txt.includes("宣德四年即1429年") && txt.includes("三说并存备考"));
      ok("三厂系年：永乐十八年/成化十三年/正德三年",
        txt.includes("永乐十八年（1420）") && txt.includes("成化十三年（1477）") && txt.includes("正德三年（1508）"));
      ok("锦衣卫「刻印畀之」与刑法志「不丽於法」", txt.includes("刻印畀之") && txt.includes("不丽於法"));
      ok("表格 2 张（官制概览 + 阁臣更替）", (await page.locator("table.ming").count()) === 2);
      const gechen = page.locator("table.ming").nth(0); /* 其一节的阁臣更替表（官制概览表在其后） */
      ok("阁臣更替表 7 行", (await gechen.locator("tbody tr").count()) === 7,
        "got " + (await gechen.locator("tbody tr").count()));
      const gTxt = await gechen.textContent();
      ok("阁臣表含 解缙/李贤/严嵩/张居正/魏忠贤/枚卜",
        ["解缙", "李贤", "严嵩", "张居正", "魏忠贤", "枚卜"].every(k => gTxt.includes(k)));
      ok("桌面政治页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-d-politics.png");
      await gechen.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      await gechen.screenshot({ path: path.join(SHOT_DIR, "ming-d-politics-gechen.png") });
      await ctx.close();
    }

    /* ---- 帝王谱系页：葬陵小字 + 筛选器 ---- */
    console.log("pages/emperors.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/emperors.html", { waitUntil: "load" });
      ok("帝王卡 16 张", (await page.locator(".emperor-card").count()) === 16);
      ok("「葬·」小字 16 条", (await page.locator(".e-tomb").count()) === 16,
        "got " + (await page.locator(".e-tomb").count()));
      /* 帝名 → 陵寝 对应（第 3 轮核实：十三陵 + 孝陵/景泰陵/悬案） */
      const expect = [
        ["朱元璋", "孝陵"], ["朱允炆", "不详"], ["朱棣", "长陵"], ["朱高炽", "献陵"],
        ["朱瞻基", "景陵"], ["朱祁镇", "裕陵"], ["朱祁钰", "景泰陵"], ["朱见深", "茂陵"],
        ["朱祐樘", "泰陵"], ["朱厚照", "康陵"], ["朱厚熜", "永陵"], ["朱载坖", "昭陵"],
        ["朱翊钧", "定陵"], ["朱常洛", "庆陵"], ["朱由校", "德陵"], ["朱由检", "思陵"]
      ];
      const cards = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".emperor-card")).map(c => ({
          name: (c.querySelector(".e-name") || {}).textContent || "",
          tomb: (c.querySelector(".e-tomb") || {}).textContent || ""
        })));
      for (const [name, tomb] of expect) {
        const c = cards.find(x => x.name.includes(name));
        ok(name + " → " + tomb, !!c && c.tomb.includes(tomb), c ? c.tomb : "卡片缺失");
      }
      ok("汇总注含「天寿山唯葬十三帝」", (await bodyText(page)).includes("天寿山唯葬十三帝"));
      const visCount = () => page.evaluate(() =>
        Array.from(document.querySelectorAll(".emperor-card")).filter(el => el.style.display !== "none").length);
      for (const [f, n, label] of [["founding", 2, "开基·洪武建文"], ["heyday", 3, "鼎盛·永宣"],
        ["middle", 4, "中叶·正统弘治"], ["midlate", 3, "中晚·正德隆庆"], ["late", 4, "晚明·万历崇祯"]]) {
        await page.click('.filter-bar button[data-filter="' + f + '"]');
        await page.waitForTimeout(120);
        const v = await visCount();
        ok("筛选「" + label + "」→ " + n + " 帝", v === n, "got " + v);
      }
      await page.click('.filter-bar button[data-filter="all"]');
      await page.waitForTimeout(120);
      ok("恢复「全部」→ 16 帝", (await visCount()) === 16);
      ok("桌面帝王页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-d-emperors.png");
      await ctx.close();
    }

    /* ---- 对外交流页：宝船争议限定语 ---- */
    console.log("pages/diplomacy.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/diplomacy.html", { waitUntil: "load" });
      const txt = await bodyText(page);
      ok("含《明史》原文「大舶，修四十四丈、广十八丈者六十二」", txt.includes("大舶，修四十四丈、广十八丈者六十二"));
      ok("含「（大舶即宝船）」按语", txt.includes("（大舶即宝船）"));
      ok("含「诸说并存备考」", txt.includes("诸说并存备考"));
      const tbl = page.locator("table.ming").first();
      ok("七下西洋表 7 行（第一次—第七次）", (await tbl.locator("tbody tr").count()) === 7);
      const tTxt = await tbl.textContent();
      ok("表含「第一次」与「第七次」", tTxt.includes("第一次") && tTxt.includes("第七次"));
      ok("桌面外交页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-d-diplomacy.png");
      await ctx.close();
    }

    /* ---- 军事防务页：蓟镇引文 ---- */
    console.log("pages/military.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/military.html", { waitUntil: "load" });
      const txt = await bodyText(page);
      ok("蓟州镇卡含《明史》「在镇十六年，边备修饬，蓟门宴然」", txt.includes("在镇十六年，边备修饬，蓟门宴然"));
      ok("蓟州镇卡含「空心敌台千余座」", txt.includes("空心敌台千余座"));
      ok("桌面军事页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-d-military.png");
      await ctx.close();
    }

    /* ---- 其余 9 页遍历 ---- */
    for (const u of SWEEP) {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/" + u, { waitUntil: "load" });
      ok("h1 渲染 " + u, (await page.locator("h1").first().textContent()).trim().length > 1);
      ok("桌面无横向溢出 " + u, (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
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
      ok("移动菜单可展开（.nav-menu.open + aria-expanded=true）",
        (await page.locator(".nav-menu.open").count()) === 1 &&
        (await page.locator(".nav-toggle").getAttribute("aria-expanded")) === "true");
      await shot(page, "ming-m-home.png");
      await page.click(".nav-toggle");
      await page.waitForTimeout(200);

      await page.goto(BASE + "/pages/politics.html", { waitUntil: "load" });
      ok("移动端政治页 4 小节标题渲染", (await page.locator(".prose h3").count()) === 4);
      ok("移动端政治页无横向溢出（长文段+表格）", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-m-politics.png");

      await page.goto(BASE + "/pages/emperors.html", { waitUntil: "load" });
      ok("移动端「葬·」小字 16 条", (await page.locator(".e-tomb").count()) === 16);
      await page.click('.filter-bar button[data-filter="heyday"]');
      await page.waitForTimeout(150);
      const mVis = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".emperor-card")).filter(el => el.style.display !== "none").length);
      ok("移动端筛选「鼎盛·永宣」→ 3 帝", mVis === 3, "got " + mVis);
      ok("移动端帝王页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-m-emperors.png");

      await page.goto(BASE + "/pages/diplomacy.html", { waitUntil: "load" });
      ok("移动端外交页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-m-diplomacy.png");

      await page.goto(BASE + "/pages/military.html", { waitUntil: "load" });
      ok("移动端军事页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-m-military.png");

      for (const u of SWEEP) {
        await page.goto(BASE + "/" + u, { waitUntil: "load" });
        ok("移动端无横向溢出 " + u, (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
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
