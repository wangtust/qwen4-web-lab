/* ==========================================================================
   scripts/browser-regression.cjs — 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules → /tmp/opencode/lab-optimizer/pwtest/node_modules；
   浏览器用 ~/.cache/ms-playwright 的 chromium headless shell（1260），
   失败时回退显式 executablePath。

   覆盖（第四轮优化·流水线第 3 轮起入库，供后续轮次复跑；对应第 2 轮报告遗留问题 1 / 建议 1）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 11 页（index + 十卷）；
     · 断言控制台/页面错误 0（全站脚本零依赖；Google Fonts 为唯一外部资源，
       本环境网络可达，若断网运行此项可能因字体请求失败而报错，属环境问题）；
     · 断言无横向溢出（scrollWidth ≤ clientWidth，容差 1px）；
     · 断言站内锚点（href^="#"）全部可解析（11 页逐一检查）；
     · 期望计数独立解析（spring-autumn 双保险约定）：时间轴条目数/分类数从
       archaeology.html 源码正则统计，图片数从 data/images.json 读取，
       不与浏览器渲染值互证；
     · system.html：九卿对照表 9 行、data-tabs 选项卡切换（aria-selected +
       面板显隐）、三十六郡表 36 格、组织图节点键盘可聚焦（tabindex）、
       第 3 轮新增「按今省区筛选/高亮」（20 chips、高亮计数、aria-pressed 同步）；
        第 4 轮新增：省区筛选 aria-describedby 指向注记、组织图 tooltip
        点按/Enter 切换（触屏可达性改造的行为验证）；
     · 全站：skip-link 聚焦可见（第 3 轮新增）、筛选按钮 aria-pressed 激活态
       视觉区分（第 3 轮修复：此前 CSS 只匹配 aria-selected）；
     · archaeology.html：筛选四档计数（与源码解析一致）、「按时代跳转」锚点
       在筛选非「全部」时的自动恢复实测（第 2 轮 JS 新增逻辑的浏览器实测）；
     · terracotta.html：石甲/石胄 2:3 竖图 plate-row 加载与渲染高度记录
       （第 2 轮遗留「移动端观感目验」）、全部图片懒加载后 naturalWidth>0；
     · unification.html：互动地图（初始前230、逐年推进、事件日志 10 条、
       点击国别侧栏切换）、长平「诸说并陈」4 卡；
     · emperor.html / uprising.html：沙丘三角锚点（#shaqiu / #shaqiu-zhi-hou /
       #tuzishan）互链可解析、坑儒「诸说并陈」4 卡；
     · standards.html：秦制换算器（切维度→单位组刷新→数值换算输出）；
        第 4 轮新增「秦权量铭文赏析」三选项卡（默认面板显隐、逐帖切换
        aria-selected 唯一转移、各帖释文/藏品要点按面板作用域校验）；
     · rise.html：第 5 轮新增「都邑迁徙 · 点亮五百年」六选项卡（默认面板
        显隐、逐站切换 aria-selected 唯一转移、SVG 路线图站点联动点亮、
        各帖内容按面板作用域校验）＋移动端切换与点亮；
     · 全站选项卡键盘导航（第 6 轮新增，WAI-ARIA APG）：roving tabindex
       （选中 0／余 -1）＋ ←/→ 移焦并激活（含首尾环绕）、Home/End 首末直达
       （rise 六选项卡实测；main.js 一处改全站生效）；
     · infrastructure.html：第 6 轮新增「线路点亮 · 帝国的五条干线」五选项卡
       （计数从源码独立解析、默认面板显隐、SVG 示意图初态点亮、逐条切换
       三联验证、各帖内容按面板作用域校验、回切复原）＋移动端切换/点亮与
       窄屏字号档（.inf-net media query）；
     · 移动端：导航抽屉开合、三十六郡宽表 .tbl-wrap 内部横滚、
       plate-row 单列化、逐页滚动触发懒加载并验图；
     · reduced-motion：两视口均启用 reducedMotion:"reduce"（与全站
       prefers-reduced-motion 约定一致；此时 .rise 立即加 .in、锚点跳转
       scroll-behavior:auto，断言全部确定性）。
   自带 HTTP 服务（第 6 轮派单指定端口 8103；8102/8084 为其他常驻服务占位，
    勿用；若 8103 亦被占可改 PORT 自避让并在报告头注说明），
    结束时确保关闭服务与浏览器、无残留进程。
   截图按项目惯例存 docs/shots/（r3-<名称>-<desktop|mobile>.png）。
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
const PORT = 8103; /* 第 6 轮派单指定端口；被占时自避让修改此值 */
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "shots");

const PAGES = [
  "index.html",
  "pages/rise.html", "pages/reform.html", "pages/unification.html",
  "pages/emperor.html", "pages/system.html", "pages/standards.html",
  "pages/infrastructure.html", "pages/terracotta.html",
  "pages/uprising.html", "pages/archaeology.html"
];

/* ---------- 期望值独立解析（不依赖浏览器渲染结果） ---------- */
const ARCH = fs.readFileSync(path.join(ROOT, "pages", "archaeology.html"), "utf8");
const TL_TOTAL = (ARCH.match(/class="tl-item/g) || []).length;
const TL_BY_TYPE = {};
for (const t of ["chuan", "kao", "jiao"]) {
  TL_BY_TYPE[t] = (ARCH.match(new RegExp('data-type="' + t + '"', "g")) || []).length;
}
const TL_JUMPS = (ARCH.match(/class="tl-jump"/) ? (ARCH.match(/<a href="#tl-[^"]+">/g) || []).length : 0);
const IMAGES = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "images.json"), "utf8"));
const N_IMG = IMAGES.length;
const NEW_IMGS = ["stone/shijia.jpg", "stone/shizhou.jpg", "terracotta/acrobat.jpg", "bamboo/jiujiu.jpg"];
/* 第 6 轮：infrastructure 线路点亮的期望值从源码独立解析（不与浏览器渲染互证） */
const INFRA = fs.readFileSync(path.join(ROOT, "pages", "infrastructure.html"), "utf8");
const NET_TABS = (INFRA.match(/data-panel="net-/g) || []).length;
const NET_STOPS = (INFRA.match(/class="cap-stop" data-cap=/g) || []).length;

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
  const errors = [];      // 站点 JS/控制台错误（硬性 0）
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
      page.setDefaultTimeout(8000); /* 断言失败快速失败，不拖满 30s */
      page.on("console", m => { if (m.type() === "error") errors.push(page.url() + " :: " + m.text().slice(0, 160)); });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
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
    /* 锚点完整性：页内所有 href^="#" 均可解析到元素 */
    async function anchorCheck(page, label) {
      const bad = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('a[href^="#"]'))
          .map(a => a.getAttribute("href"))
          .filter(h => h.length > 1 && !document.querySelector(decodeURIComponent(h)))
          .filter((v, i, arr) => arr.indexOf(v) === i);
      });
      ok(label + "：页内锚点全部可解析", bad.length === 0, bad.join(","));
    }
    /* 滚动整页触发懒加载，返回未加载图片的 src 列表 */
    async function loadAllImages(page) {
      await page.evaluate(async () => {
        window.scrollTo(0, 0);
        await new Promise(r => setTimeout(r, 120));
        const h = document.documentElement.scrollHeight;
        for (let y = 0; y <= h; y += 500) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
        window.scrollTo(0, h);
        await new Promise(r => setTimeout(r, 400));
      });
      return await page.evaluate(() =>
        Array.from(document.querySelectorAll("img"))
          .filter(im => !im.complete || im.naturalWidth === 0)
          .map(im => im.getAttribute("src"))
      );
    }
    async function bodyHas(page, ...strs) {
      const txt = await page.locator("body").textContent();
      return strs.every(s => txt.includes(s));
    }

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900 · 11 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await goto(dpage, u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      await anchorCheck(dpage, u);
    }

    /* ---------- 桌面：首页 ---------- */
    console.log("index.html:");
    await goto(dpage, "index.html");
    ok("主导航 11 项（总览 + 十卷）", (await dpage.locator(".mainnav a").count()) === 11,
      "got " + (await dpage.locator(".mainnav a").count()));
    ok("九卷巡览卡片 9 张", (await dpage.locator(".volumes .volume").count()) === 9,
      "got " + (await dpage.locator(".volumes .volume").count()));
    ok("「两个秦」对照卡 2 张（秦国/秦朝）", (await dpage.locator(".qin-card").count()) === 2);
    /* 第 3 轮新增：skip-link 键盘可达（真实 Tab 路径；skip-link 为首页首个可聚焦元素。
       注：headless shell 中程序化 focus 后 :focus 计算样式需等下一帧才刷新，
       用键盘 Tab 更贴近真实用户且时序确定） */
    ok("skip-link 在位且指向 #main",
      await dpage.evaluate(() => {
        const el = document.querySelector(".skip-link");
        return !!el && el.getAttribute("href") === "#main" && !!document.getElementById("main");
      }));
    await dpage.keyboard.press("Tab");
    await dpage.waitForTimeout(120);
    ok("Tab 首聚焦即 skip-link 且滑入可见（left≥0）",
      await dpage.evaluate(() => {
        const el = document.activeElement;
        const r = el.getBoundingClientRect();
        return el.classList.contains("skip-link") && r.left >= 0 && r.width > 0;
      }));
    await dpage.evaluate(() => document.activeElement.blur());
    ok("reduced-motion 下 .rise 全部立即入场（.in）",
      await dpage.evaluate(() => Array.from(document.querySelectorAll(".rise")).every(el => el.classList.contains("in"))));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-index-desktop.png") });

    /* ---------- 桌面：rise.html 都邑迁徙互动（第 5 轮新增） ---------- */
    console.log("rise.html:");
    await goto(dpage, "pages/rise.html");
    ok("都邑迁徙选项卡 6 枚（data-tabs 组，按钮带 data-cap）",
      (await dpage.locator("[data-tabs] .tab-btn").count()) === 6,
      "got " + (await dpage.locator("[data-tabs] .tab-btn").count()));
    ok("默认「秦亭」面板可见、余五面隐藏",
      await dpage.evaluate(() => {
        const ids = ["cap-qinting", "cap-qianwei", "cap-kaiguo", "cap-yong", "cap-liyang", "cap-xianyang"];
        const vis = ids.filter(id => { const p = document.getElementById(id); return p && !p.hidden; });
        return vis.length === 1 && vis[0] === "cap-qinting";
      }));
    ok("路线图 5 站点且首站（秦亭）点亮",
      await dpage.evaluate(() => {
        const stops = document.querySelectorAll(".cap-route .cap-stop");
        const on = Array.from(stops).filter(s => s.classList.contains("on")).map(s => s.dataset.cap);
        return stops.length === 5 && on.length === 1 && on[0] === "qinting";
      }));
    async function capClick(panel, cap, label) {
      await dpage.locator('[data-panel="' + panel + '"]').click();
      await dpage.waitForTimeout(150);
      const r = await dpage.evaluate(() => {
        const ids = ["cap-qinting", "cap-qianwei", "cap-kaiguo", "cap-yong", "cap-liyang", "cap-xianyang"];
        const vis = ids.filter(id => { const p = document.getElementById(id); return p && !p.hidden; }).join(",");
        const sel = Array.from(document.querySelectorAll('[data-tabs] .tab-btn[aria-selected="true"]'))
          .map(b => b.dataset.panel).join(",");
        const on = Array.from(document.querySelectorAll(".cap-route .cap-stop.on")).map(s => s.dataset.cap).join(",");
        return { vis, sel, on };
      });
      ok(label + "：仅目标面板可见", r.vis === panel, JSON.stringify(r));
      ok(label + "：aria-selected 唯一且指向目标", r.sel === panel, JSON.stringify(r));
      ok(label + "：路线图点亮对应站点", r.on === cap, JSON.stringify(r));
    }
    await capClick("cap-kaiguo", "qianwei", "切换「始国 · 襄公」");
    ok("始国帖：岐以西之封 + 「于是始国」+ 未记迁都（面板作用域）",
      await dpage.locator("#cap-kaiguo").evaluate(el => {
        const t = el.textContent;
        return ["岐以西", "于是始国", "未记另有迁都"].every(s => t.includes(s));
      }));
    await capClick("cap-yong", "yong", "切换「雍 · 德公」");
    ok("雍帖：前677 + 凤翔 + 十九位国君 + 秦公一号大墓（面板作用域）",
      await dpage.locator("#cap-yong").evaluate(el => {
        const t = el.textContent;
        return ["前677", "凤翔", "十九位国君", "秦公一号大墓"].every(s => t.includes(s));
      }));
    await capClick("cap-liyang", "liyang", "切换「栎阳 · 献公」");
    ok("栎阳帖：阎良 + 前383 + 止从死 + 「改革之都」（面板作用域）",
      await dpage.locator("#cap-liyang").evaluate(el => {
        const t = el.textContent;
        return ["阎良", "前383", "止从死", "改革之都"].every(s => t.includes(s));
      }));
    await capClick("cap-xianyang", "xianyang", "切换「咸阳 · 孝公」");
    ok("咸阳帖：窑店 + 前350 + 冀阙 + 「咸阳北坂」（面板作用域）",
      await dpage.locator("#cap-xianyang").evaluate(el => {
        const t = el.textContent;
        return ["窑店", "前350", "冀阙", "咸阳北坂"].every(s => t.includes(s));
      }));
    await dpage.locator(".cap-route").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r5-rise-capitals-desktop.png") });
    await dpage.locator('[data-panel="cap-qinting"]').click();
    await dpage.waitForTimeout(150);
    ok("秦亭帖回切：张家川/清水县两说 + 附庸（面板作用域）",
      await dpage.locator("#cap-qinting").evaluate(el => {
        const t = el.textContent;
        return ["张家川", "清水县", "附庸"].every(s => t.includes(s));
      }));
    ok("切回「秦亭」→ 面板复原（首站可见、余隐藏）+ 路线图复位",
      await dpage.evaluate(() => {
        const ids = ["cap-qianwei", "cap-kaiguo", "cap-yong", "cap-liyang", "cap-xianyang"];
        const hidden = ids.every(id => document.getElementById(id).hidden);
        const on = Array.from(document.querySelectorAll(".cap-route .cap-stop.on")).map(s => s.dataset.cap).join(",");
        return !document.getElementById("cap-qinting").hidden && hidden && on === "qinting";
      }));

    /* ---------- 桌面：选项卡键盘导航（第 6 轮新增，WAI-ARIA APG；main.js 一处改全站生效） ---------- */
    console.log("rise.html 选项卡键盘导航:");
    await dpage.evaluate(() => document.querySelector('[data-panel="cap-qinting"]').focus());
    ok("roving tabindex：选中项 0、余 -1",
      await dpage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll("[data-tabs] .tab-btn"));
        return btns.length === 6 && btns[0].getAttribute("tabindex") === "0"
          && btns.slice(1).every(b => b.getAttribute("tabindex") === "-1");
      }));
    await dpage.keyboard.press("ArrowRight");
    await dpage.waitForTimeout(120);
    ok("ArrowRight：移焦并选中第 2 站（汧渭），面板同步显隐",
      await dpage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll("[data-tabs] .tab-btn"));
        return document.activeElement === btns[1] && btns[1].getAttribute("aria-selected") === "true"
          && !document.getElementById("cap-qianwei").hidden && document.getElementById("cap-qinting").hidden;
      }));
    await dpage.keyboard.press("ArrowLeft");
    await dpage.waitForTimeout(120);
    ok("ArrowLeft：回到第 1 站（秦亭）且面板复原",
      await dpage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll("[data-tabs] .tab-btn"));
        return document.activeElement === btns[0] && btns[0].getAttribute("aria-selected") === "true"
          && !document.getElementById("cap-qinting").hidden;
      }));
    await dpage.keyboard.press("End");
    await dpage.waitForTimeout(120);
    ok("End：直达末站（咸阳）",
      await dpage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll("[data-tabs] .tab-btn"));
        return document.activeElement === btns[5] && btns[5].getAttribute("aria-selected") === "true"
          && !document.getElementById("cap-xianyang").hidden;
      }));
    await dpage.keyboard.press("Home");
    await dpage.waitForTimeout(120);
    ok("Home：直达首站（秦亭）",
      await dpage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll("[data-tabs] .tab-btn"));
        return document.activeElement === btns[0] && btns[0].getAttribute("aria-selected") === "true";
      }));
    await dpage.keyboard.press("ArrowLeft");
    await dpage.waitForTimeout(120);
    ok("ArrowLeft 自首站环绕至末站（首尾环绕）",
      await dpage.evaluate(() => {
        const btns = Array.from(document.querySelectorAll("[data-tabs] .tab-btn"));
        return document.activeElement === btns[5] && btns[5].getAttribute("aria-selected") === "true"
          && !document.getElementById("cap-xianyang").hidden;
      }));

    /* ---------- 桌面：infrastructure.html 线路点亮（第 6 轮新增） ---------- */
    console.log("infrastructure.html:");
    await goto(dpage, "pages/infrastructure.html");
    ok("线路点亮选项卡 " + NET_TABS + " 枚、示意图 " + NET_STOPS + " 站（源码独立解析值）",
      (await dpage.locator("[data-tabs] .tab-btn").count()) === NET_TABS
      && (await dpage.locator(".inf-net .cap-stop").count()) === NET_STOPS,
      "dom tabs=" + (await dpage.locator("[data-tabs] .tab-btn").count())
      + " src=" + NET_TABS + " | dom stops=" + (await dpage.locator(".inf-net .cap-stop").count()) + " src=" + NET_STOPS);
    ok("默认「驰道」面板可见、余四面隐藏",
      await dpage.evaluate(() => {
        const ids = ["net-chidao", "net-zhidao", "net-lingqu", "net-zhengguo", "net-changcheng"];
        const vis = ids.filter(id => { const p = document.getElementById(id); return p && !p.hidden; });
        return vis.length === 1 && vis[0] === "net-chidao";
      }));
    ok("示意图初态：仅驰道线路点亮",
      await dpage.evaluate(() => {
        const on = Array.from(document.querySelectorAll(".inf-net .cap-stop.on")).map(s => s.dataset.cap);
        return on.length === 1 && on[0] === "chidao";
      }));
    async function netClick(panel, cap, label) {
      await dpage.locator('[data-panel="' + panel + '"]').click();
      await dpage.waitForTimeout(150);
      const r = await dpage.evaluate(() => {
        const ids = ["net-chidao", "net-zhidao", "net-lingqu", "net-zhengguo", "net-changcheng"];
        const vis = ids.filter(id => { const p = document.getElementById(id); return p && !p.hidden; }).join(",");
        const sel = Array.from(document.querySelectorAll('[data-tabs] .tab-btn[aria-selected="true"]'))
          .map(b => b.dataset.panel).join(",");
        const on = Array.from(document.querySelectorAll(".inf-net .cap-stop.on")).map(s => s.dataset.cap).join(",");
        return { vis, sel, on };
      });
      ok(label + "：仅目标面板可见", r.vis === panel, JSON.stringify(r));
      ok(label + "：aria-selected 唯一且指向目标", r.sel === panel, JSON.stringify(r));
      ok(label + "：示意图点亮对应线路", r.on === cap, JSON.stringify(r));
    }
    await netClick("net-zhidao", "zhidao", "切换「直道」");
    ok("直道帖：九原 + 千八百里 + 桦树沟 + 甘泉（面板作用域）",
      await dpage.locator("#net-zhidao").evaluate(el => {
        const t = el.textContent;
        return ["九原", "千八百里", "桦树沟", "甘泉"].every(s => t.includes(s));
      }));
    await netClick("net-lingqu", "lingqu", "切换「灵渠」");
    ok("灵渠帖：36.4公里 + 湘江 + 漓江 + 史禄（面板作用域）",
      await dpage.locator("#net-lingqu").evaluate(el => {
        const t = el.textContent;
        return ["36.4公里", "湘江", "漓江", "史禄"].every(s => t.includes(s));
      }));
    await netClick("net-zhengguo", "zhengguo", "切换「郑国渠」");
    ok("郑国渠帖：郑国 + 瓠口 + 三百里 + 疲秦（面板作用域）",
      await dpage.locator("#net-zhengguo").evaluate(el => {
        const t = el.textContent;
        return ["郑国", "瓠口", "三百里", "疲秦"].every(s => t.includes(s));
      }));
    await netClick("net-changcheng", "changcheng", "切换「长城」");
    ok("长城帖：临洮 + 辽东 + 万余里 + 秦、赵、燕（面板作用域）",
      await dpage.locator("#net-changcheng").evaluate(el => {
        const t = el.textContent;
        return ["临洮", "辽东", "万余里", "秦、赵、燕"].every(s => t.includes(s));
      }));
    await dpage.locator(".inf-net").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r6-infrastructure-routes-desktop.png") });
    await dpage.locator('[data-panel="net-chidao"]').click();
    await dpage.waitForTimeout(150);
    ok("驰道帖：燕齐 + 吴楚 + 五十步 + 咸阳（面板作用域）",
      await dpage.locator("#net-chidao").evaluate(el => {
        const t = el.textContent;
        return ["燕齐", "吴楚", "五十步", "咸阳"].every(s => t.includes(s));
      }));
    ok("回切「驰道」→ 面板复原（仅驰道可见）+ 示意图复位驰道点亮",
      await dpage.evaluate(() => {
        const ids = ["net-zhidao", "net-lingqu", "net-zhengguo", "net-changcheng"];
        const hidden = ids.every(id => document.getElementById(id).hidden);
        const on = Array.from(document.querySelectorAll(".inf-net .cap-stop.on")).map(s => s.dataset.cap).join(",");
        return !document.getElementById("net-chidao").hidden && hidden && on === "chidao";
      }));

    /* ---------- 桌面：system.html 九卿选项卡 + 三十六郡 ---------- */
    console.log("system.html:");
    await goto(dpage, "pages/system.html");
    ok("data-tabs 选项卡组 2 组（九卿对照 + 分封郡县之辩）",
      (await dpage.locator("[data-tabs]").count()) === 2, "got " + (await dpage.locator("[data-tabs]").count()));
    const jqPanel = dpage.locator("#tab-jiuqing");
    ok("九卿对照表 9 行（秦汉九卿齐备）", (await jqPanel.locator("tbody tr").count()) === 9,
      "got " + (await jqPanel.locator("tbody tr").count()));
    ok("组织图节点全部可聚焦（tabindex=0）",
      await dpage.evaluate(() => Array.from(document.querySelectorAll(".org-node")).every(n => n.getAttribute("tabindex") === "0")));
    /* 选项卡切换：改称沿革 */
    await dpage.locator('[data-panel="tab-gaige"]').click();
    await dpage.waitForTimeout(150);
    ok("切换「改称沿革」→ 面板显隐正确",
      await dpage.evaluate(() => document.getElementById("tab-jiuqing").hidden && !document.getElementById("tab-gaige").hidden));
    ok("切换「改称沿革」→ aria-selected 转移",
      await dpage.evaluate(() => {
        const g = document.querySelector('[data-panel="tab-gaige"]'), j = document.querySelector('[data-panel="tab-jiuqing"]');
        return g.getAttribute("aria-selected") === "true" && j.getAttribute("aria-selected") === "false";
      }));
    ok("改称沿革含四批改称系年（前144/前143/前137/前104）",
      await bodyHas(dpage, "前144", "前143", "前137", "前104"));
    await dpage.locator('[data-panel="tab-jiuqing"]').click();
    await dpage.waitForTimeout(150);
    ok("切回「秦—汉九卿名称对照」→ 面板复原",
      await dpage.evaluate(() => !document.getElementById("tab-jiuqing").hidden && document.getElementById("tab-gaige").hidden));
    /* 三十六郡表 */
    const junCells = await dpage.evaluate(() => {
      const th = Array.from(document.querySelectorAll("#jun-table th")).find(t => t.textContent.includes("三十六郡"));
      if (!th) return null;
      const table = th.closest("table");
      return { cells: table.querySelectorAll("tbody td").length, header: th.getAttribute("colspan") };
    });
    ok("三十六郡表 36 格（裴骃集解 35 郡 + 内史）", junCells && junCells.cells === 36, JSON.stringify(junCells));
    ok("三十六郡表头 colspan=6", junCells && junCells.header === "6");
    /* 第 3 轮新增：按今省区筛选/高亮 */
    ok("三十六郡 36 格全部带 data-prov 标签",
      (await dpage.locator("#jun-table td[data-prov]").count()) === 36,
      "got " + (await dpage.locator("#jun-table td[data-prov]").count()));
    ok("省区 chips = 全部 + 19 省区", (await dpage.locator(".prov-filter button").count()) === 20,
      "got " + (await dpage.locator(".prov-filter button").count()));
    ok("每个 chip 省区在表内至少有一郡（无空 chip）",
      await dpage.evaluate(() => {
        const provs = new Set();
        document.querySelectorAll("#jun-table td[data-prov]").forEach(td =>
          td.getAttribute("data-prov").split(" ").forEach(p => provs.add(p)));
        return Array.from(document.querySelectorAll(".prov-filter button"))
          .filter(b => b.dataset.prov !== "all").every(b => provs.has(b.dataset.prov));
      }));
    async function provClick(prov, expectN, label) {
      await dpage.locator('.prov-filter button[data-prov="' + prov + '"]').click();
      await dpage.waitForTimeout(120);
      const r = await dpage.evaluate(() => ({
        hit: document.querySelectorAll("#jun-table td.prov-hit").length,
        dim: document.querySelectorAll("#jun-table td.prov-dim").length,
        count: (document.querySelector("[data-prov-count]").textContent || "").trim(),
        pressed: (document.querySelector('.prov-filter button[aria-pressed="true"]') || {}).dataset
          ? document.querySelector('.prov-filter button[aria-pressed="true"]').dataset.prov : null
      }));
      ok(label + "：高亮 " + expectN + " 郡、其余置灰、计数与 aria-pressed 同步",
        r.hit === expectN && r.dim === 36 - expectN && r.count === "共 " + expectN + " 郡" && r.pressed === prov,
        JSON.stringify(r));
    }
    /* 省区 chips 键盘焦点样式（同走全局 :focus-visible） */
    await dpage.evaluate(() => document.querySelector('.prov-filter button[data-prov="河北"]').focus({ focusVisible: true }));
    await dpage.waitForTimeout(250);
    ok("省区 chip 键盘焦点有可见 outline",
      await dpage.evaluate(() => {
        const b = document.querySelector('.prov-filter button[data-prov="河北"]');
        const cs = getComputedStyle(b);
        return b.matches(":focus") && parseFloat(cs.outlineWidth) >= 2 && cs.outlineStyle !== "none";
      }));
    await dpage.evaluate(() => document.activeElement.blur());
    await provClick("河北", 5, "筛选「河北」");
    await provClick("内蒙古", 10, "筛选「内蒙古」");
    await dpage.locator("#jun-table").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-system-prov-desktop.png") });
    await provClick("山东", 6, "筛选「山东」");
    await dpage.locator('.prov-filter button[data-prov="all"]').click();
    await dpage.waitForTimeout(120);
    ok("复位「全部」→ 无高亮/置灰、计数清空",
      await dpage.evaluate(() => document.querySelectorAll("#jun-table td.prov-hit, #jun-table td.prov-dim").length === 0
        && (document.querySelector("[data-prov-count]").textContent || "").trim() === ""));
    /* 第 4 轮新增：省区筛选 aria-describedby 指向注记（r3 建议 5） */
    ok("省区筛选 aria-describedby 指向存在的注记（含「写意示意」）",
      await dpage.evaluate(() => {
        const pf = document.querySelector(".prov-filter");
        const id = pf && pf.getAttribute("aria-describedby");
        const note = id && document.getElementById(id);
        return !!note && note.textContent.includes("写意示意");
      }));
    /* 第 4 轮新增：组织图 tooltip 触屏可达（点按切换；reduced-motion 下过渡 0.01ms，读数确定） */
    const orgN = await dpage.locator(".org-node").count();
    ok("组织图节点 ≥3（供 tooltip 切换测试）", orgN >= 3, "got " + orgN);
    await dpage.evaluate(() => document.querySelectorAll(".org-node")[0].click());
    await dpage.waitForTimeout(120);
    ok("点按组织图节点 → tooltip 展开（.tip-open + opacity=1）",
      await dpage.evaluate(() => {
        const a = document.querySelectorAll(".org-node")[0], b = document.querySelectorAll(".org-node")[1];
        return a.classList.contains("tip-open") && getComputedStyle(a.querySelector(".tip")).opacity === "1"
          && !b.classList.contains("tip-open");
      }));
    await dpage.evaluate(() => document.querySelectorAll(".org-node")[1].click());
    await dpage.waitForTimeout(120);
    ok("点按另一节点 → 展开态移动至新节点",
      await dpage.evaluate(() => {
        const a = document.querySelectorAll(".org-node")[0], b = document.querySelectorAll(".org-node")[1];
        return b.classList.contains("tip-open") && !a.classList.contains("tip-open")
          && getComputedStyle(b.querySelector(".tip")).opacity === "1";
      }));
    await dpage.evaluate(() => document.querySelectorAll(".org-node")[1].click());
    await dpage.waitForTimeout(120);
    ok("再点同节点 → tooltip 收起（无 .tip-open 残留）",
      await dpage.evaluate(() => document.querySelectorAll(".org-node.tip-open").length === 0));
    await dpage.evaluate(() => document.querySelectorAll(".org-node")[2].focus());
    await dpage.keyboard.press("Enter");
    await dpage.waitForTimeout(120);
    ok("组织图节点 Enter 键展开 tooltip（键盘路径）",
      await dpage.evaluate(() => {
        const n = document.querySelectorAll(".org-node")[2];
        return n.classList.contains("tip-open") && getComputedStyle(n.querySelector(".tip")).opacity === "1";
      }));
    await dpage.evaluate(() => document.querySelectorAll(".org-node.tip-open").forEach(o => o.classList.remove("tip-open")));
    await dpage.locator("#tab-jiuqing").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-system-tabs-desktop.png") });

    /* ---------- 桌面：archaeology.html 筛选 + 时代跳转自动恢复 ---------- */
    console.log("archaeology.html:");
    await goto(dpage, "pages/archaeology.html");
    ok("时间轴条目 " + TL_TOTAL + " 条（源码解析值）", (await dpage.locator(".tl-item").count()) === TL_TOTAL,
      "got " + (await dpage.locator(".tl-item").count()));
    ok("分类计数：传世 " + TL_BY_TYPE.chuan + " / 考古 " + TL_BY_TYPE.kao + " / 互勘 " + TL_BY_TYPE.jiao,
      TL_BY_TYPE.chuan + TL_BY_TYPE.kao + TL_BY_TYPE.jiao === TL_TOTAL && TL_TOTAL === 23,
      JSON.stringify(TL_BY_TYPE));
    ok("时代跳转锚点 4 枚", (await dpage.locator(".tl-jump a").count()) === 4 && TL_JUMPS === 4,
      "dom=" + (await dpage.locator(".tl-jump a").count()) + " src=" + TL_JUMPS);
    /* 第 3 轮修复验证：aria-pressed 激活态此前无 CSS（只有 aria-selected 有），现应有视觉区分 */
    ok("筛选按钮激活态有视觉区分（aria-pressed 背景色 ≠ 未激活）",
      await dpage.evaluate(() => {
        const on = document.querySelector('.timeline-filter button[aria-pressed="true"]');
        const off = document.querySelector('.timeline-filter button[aria-pressed="false"]');
        if (!on || !off) return false;
        return getComputedStyle(on).backgroundColor !== getComputedStyle(off).backgroundColor;
      }));
    /* 第 2 轮建议 5 复查：.tl-jump 跳转锚点键盘焦点样式（全局 :focus-visible 规则） */
    await dpage.evaluate(() => document.querySelector(".tl-jump a").focus({ focusVisible: true }));
    await dpage.waitForTimeout(250);
    ok("`.tl-jump` 锚点键盘焦点有可见 outline（全局 :focus-visible）",
      await dpage.evaluate(() => {
        const a = document.querySelector(".tl-jump a");
        const cs = getComputedStyle(a);
        return a.matches(":focus") && parseFloat(cs.outlineWidth) >= 2 && cs.outlineStyle !== "none";
      }));
    await dpage.evaluate(() => document.activeElement.blur());
    /* 筛选各档 */
    async function filterCount(f) {
      await dpage.locator('.timeline-filter button[data-filter="' + f + '"]').click();
      await dpage.waitForTimeout(150);
      return await dpage.evaluate((ft) => {
        const items = Array.from(document.querySelectorAll(".tl-item"));
        return {
          visible: items.filter(it => it.style.display !== "none").length,
          allPressed: document.querySelector('.timeline-filter button[data-filter="all"]').getAttribute("aria-pressed")
        };
      }, f);
    }
    let fc = await filterCount("chuan");
    ok("筛选「传世史籍」→ 可见 " + TL_BY_TYPE.chuan + " 条", fc.visible === TL_BY_TYPE.chuan, JSON.stringify(fc));
    fc = await filterCount("kao");
    ok("筛选「考古出土」→ 可见 " + TL_BY_TYPE.kao + " 条", fc.visible === TL_BY_TYPE.kao, JSON.stringify(fc));
    fc = await filterCount("jiao");
    ok("筛选「两证互勘」→ 可见 " + TL_BY_TYPE.jiao + " 条", fc.visible === TL_BY_TYPE.jiao, JSON.stringify(fc));
    /* 核心实测：筛选非「全部」时点击时代跳转 → 自动恢复「全部」且目标可见 */
    async function jumpTest(hash, targetId, label) {
      /* 先置一个非全部筛选（上一条 filterCount 已置 jiao，此处显式再置以确保状态） */
      await dpage.locator('.timeline-filter button[data-filter="jiao"]').click();
      await dpage.waitForTimeout(120);
      await dpage.locator('.tl-jump a[href="' + hash + '"]').click();
      await dpage.waitForTimeout(600); /* reduced-motion 下 scroll-behavior:auto，仍留缓冲 */
      const r = await dpage.evaluate((id) => {
        const el = document.getElementById(id);
        if (!el) return { found: false };
        const rect = el.getBoundingClientRect();
        return {
          found: true,
          display: getComputedStyle(el).display,
          allPressed: document.querySelector('.timeline-filter button[data-filter="all"]').getAttribute("aria-pressed"),
          jiaoPressed: document.querySelector('.timeline-filter button[data-filter="jiao"]').getAttribute("aria-pressed"),
          inView: rect.top < window.innerHeight && rect.bottom > 0
        };
      }, targetId);
      ok(label + "：筛选自动恢复「全部」（aria-pressed=true）", r.found && r.allPressed === "true" && r.jiaoPressed === "false", JSON.stringify(r));
      ok(label + "：目标条目可见且滚入视口", r.found && r.display !== "none" && r.inView, JSON.stringify(r));
    }
    await jumpTest("#tl-fajue", "tl-fajue", "跳转「现代发掘」(kao 条目，自 jiao 筛选)");
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-archaeology-jump-desktop.png") });
    await jumpTest("#tl-wan", "tl-wan", "跳转「焚书至秦亡」(chuan 条目，自 jiao 筛选)");
    await jumpTest("#tl-chu", "tl-chu", "跳转「秦的崛起」(chuan 条目)");
    await dpage.locator('.timeline-filter button[data-filter="all"]').click();
    await dpage.waitForTimeout(150);
    ok("复位「全部」→ 23 条全可见", (await filterCount("all")).visible === TL_TOTAL);

    /* ---------- 桌面：unification.html 地图 + 争议卡 ---------- */
    console.log("unification.html:");
    await goto(dpage, "pages/unification.html");
    ok("互动地图在位（[data-map]）", (await dpage.locator("[data-map]").count()) === 1);
    ok("初始年份前230年", (await dpage.locator(".year-badge b").textContent()).includes("前230"));
    ok("事件日志 10 条（前230—前221）", (await dpage.locator(".map-log li").count()) === 10,
      "got " + (await dpage.locator(".map-log li").count()));
    await dpage.locator("[data-m-next]").click();
    await dpage.waitForTimeout(150);
    ok("逐年推进 → 前229年（李牧之死）",
      (await dpage.locator(".year-badge b").textContent()).includes("前229")
      && (await dpage.locator(".year-badge small").textContent()).includes("李牧之死"));
    await dpage.locator("#poly-zhao").click();
    await dpage.waitForTimeout(150);
    ok("点击赵国 → 侧栏切换为赵国详情", (await dpage.locator("[data-m-name]").textContent()).includes("赵"));
    ok("赵国侧栏含邯郸都城", (await dpage.locator("[data-m-cap]").textContent()).includes("邯郸"));
    const debateN = await dpage.evaluate(() => {
      const grids = Array.from(document.querySelectorAll(".grid.c2"));
      const g = grids.find(g => g.textContent.includes("长平"));
      return g ? g.querySelectorAll(".card").length : -1;
    });
    ok("长平「诸说并陈」4 卡", debateN === 4, "got " + debateN);
    await dpage.locator(".grid.c2").first().scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-unification-debate-desktop.png") });
    await dpage.locator("[data-map]").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-unification-map-desktop.png") });

    /* ---------- 桌面：emperor / uprising 沙丘三角 ---------- */
    console.log("emperor.html / uprising.html:");
    await goto(dpage, "pages/emperor.html");
    ok("沙丘节锚点 #shaqiu 在位", (await dpage.locator("#shaqiu").count()) === 1);
    const kengruN = await dpage.evaluate(() => {
      const grids = Array.from(document.querySelectorAll(".grid.c2"));
      const g = grids.find(g => g.textContent.includes("坑儒") || g.textContent.includes("坑术士"));
      return g ? g.querySelectorAll(".card").length : -1;
    });
    ok("坑儒「诸说并陈」4 卡", kengruN === 4, "got " + kengruN);
    ok("沙丘悬案注互链 archaeology#tuzishan", await dpage.evaluate(() => {
      const a = Array.from(document.querySelectorAll('a[href*="archaeology.html#tuzishan"]'));
      return a.length > 0;
    }));
    await dpage.locator("#shaqiu").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-emperor-shaqiu-desktop.png") });
    await goto(dpage, "pages/uprising.html");
    ok("第二节锚点 #shaqiu-zhi-hou 在位", (await dpage.locator("#shaqiu-zhi-hou").count()) === 1);
    ok("回链 emperor.html#shaqiu", await dpage.evaluate(() =>
      Array.from(document.querySelectorAll('a[href*="emperor.html#shaqiu"]')).length > 0));
    await dpage.locator("#tuzishan, a[href*='archaeology.html#tuzishan']").first().scrollIntoViewIfNeeded().catch(() => {});

    /* ---------- 桌面：terracotta.html 图版行（石甲/石胄竖图） ---------- */
    console.log("terracotta.html:");
    await goto(dpage, "pages/terracotta.html");
    ok("plate-row 图版行 2 组（跪射/立射 + 石甲/石胄）", (await dpage.locator(".plate-row").count()) === 2,
      "got " + (await dpage.locator(".plate-row").count()));
    const badImgs = await loadAllImages(dpage);
    ok("全部图片加载完成（naturalWidth>0，" + (await dpage.locator("img").count()) + " 张）", badImgs.length === 0, badImgs.join(","));
    const plateMetrics = await dpage.evaluate(() => {
      const im = document.querySelector('img[src*="shijia"]');
      const im2 = document.querySelector('img[src*="shizhou"]');
      if (!im || !im2) return null;
      const r1 = im.getBoundingClientRect(), r2 = im2.getBoundingClientRect();
      return { w1: Math.round(r1.width), h1: Math.round(r1.height), w2: Math.round(r2.width), h2: Math.round(r2.height) };
    });
    ok("石甲/石胄竖图（高>宽，2:3 观感）", plateMetrics && plateMetrics.h1 > plateMetrics.w1 && plateMetrics.h2 > plateMetrics.w2,
      JSON.stringify(plateMetrics));
    console.log("    [记录] 桌面石甲渲染 " + (plateMetrics ? plateMetrics.w1 + "×" + plateMetrics.h1 : "?")
      + "，石胄 " + (plateMetrics ? plateMetrics.w2 + "×" + plateMetrics.h2 : "?"));
    await dpage.locator('img[src*="shijia"]').scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(250);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r3-terracotta-plates-desktop.png") });

    /* ---------- 桌面：standards.html 秦权量铭文赏析选项卡（第 4 轮新增） ---------- */
    console.log("standards.html:");
    await goto(dpage, "pages/standards.html");
    ok("权量铭文赏析选项卡 3 枚（data-tabs 组）",
      (await dpage.locator("[data-tabs] .tab-btn").count()) === 3,
      "got " + (await dpage.locator("[data-tabs] .tab-btn").count()));
    ok("默认「十八年铭」面板可见、余两面隐藏",
      await dpage.evaluate(() => {
        const vis = id => { const p = document.getElementById(id); return !!p && !p.hidden; };
        return vis("tab-ins-sheng") && !vis("tab-ins-zhao") && !vis("tab-ins-ban");
      }));
    async function insClick(panel, label) {
      await dpage.locator('[data-panel="' + panel + '"]').click();
      await dpage.waitForTimeout(150);
      const r = await dpage.evaluate(() => {
        const ids = ["tab-ins-sheng", "tab-ins-zhao", "tab-ins-ban"];
        const vis = ids.filter(id => { const p = document.getElementById(id); return p && !p.hidden; }).join(",");
        const sel = Array.from(document.querySelectorAll('[data-tabs] .tab-btn[aria-selected="true"]'))
          .map(b => b.dataset.panel).join(",");
        return { vis, sel };
      });
      ok(label + "：仅目标面板可见", r.vis === panel, JSON.stringify(r));
      ok(label + "：aria-selected 唯一且指向目标", r.sel === panel, JSON.stringify(r));
    }
    await insClick("tab-ins-zhao", "切换「二十六年诏刻」");
    ok("诏刻帖：四十字诏文关键句 + 隗状/王绾校勘 + 「临」字两说（面板作用域）",
      await dpage.locator("#tab-ins-zhao").evaluate(el => {
        const t = el.textContent;
        return ["尽并兼天下诸侯", "黔首大安", "隗状", "王绾", "陕西大荔东", "河北临城"].every(s => t.includes(s));
      }));
    await insClick("tab-ins-ban", "切换「诏版与权量铭文格式」");
    ok("格式帖：六例藏品收藏单位齐备（面板作用域）",
      await dpage.locator("#tab-ins-ban").evaluate(el => {
        const t = el.textContent;
        return ["中国国家博物馆", "故宫博物院", "河南博物院", "镇原县博物馆", "台北故宫博物院", "东北师范大学"].every(s => t.includes(s));
      }));
    ok("格式帖：二世元年诏 + 吴昌硕/齐白石评述（面板作用域）",
      await dpage.locator("#tab-ins-ban").evaluate(el => {
        const t = el.textContent;
        return ["制诏丞相斯、去疾", "吴昌硕", "齐白石", "纵横平直，一任自然", "胎息于斯"].every(s => t.includes(s));
      }));
    ok("格式帖：藏品示例表 6 行",
      (await dpage.locator("#tab-ins-ban table.data tbody tr").count()) === 6,
      "got " + (await dpage.locator("#tab-ins-ban table.data tbody tr").count()));
    await dpage.locator("#tab-ins-ban").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "r4-standards-inscriptions-desktop.png") });
    await dpage.locator('[data-panel="tab-ins-sheng"]').click();
    await dpage.waitForTimeout(150);
    ok("切回「十八年铭」→ 面板复原（余两帖隐藏）",
      await dpage.evaluate(() => !document.getElementById("tab-ins-sheng").hidden
        && document.getElementById("tab-ins-zhao").hidden && document.getElementById("tab-ins-ban").hidden));
    ok("十八年铭帖：释文关键句 + 重泉 + 率/遣异文（面板作用域）",
      await dpage.locator("#tab-ins-sheng").evaluate(el => {
        const t = el.textContent;
        return ["大良造鞅", "十六尊（寸）五分尊（寸）壹为升", "重泉", "一作「遣」", "丘光明"].every(s => t.includes(s));
      }));

    await dctx.close();

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844 · 11 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await goto(mpage, u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(mpage);
      ok("移动无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
    }

    /* ---------- 移动：导航抽屉 ---------- */
    console.log("index.html 移动:");
    await goto(mpage, "index.html");
    await mpage.locator(".nav-toggle").click();
    await mpage.waitForTimeout(200);
    ok("移动菜单可展开（.mainnav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.querySelector(".mainnav"), t = document.querySelector(".nav-toggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    ok("按钮文案变「收起 ✕」", (await mpage.locator(".nav-toggle").textContent()).includes("收起"));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "r3-index-mobile-nav.png") });
    await mpage.locator(".nav-toggle").click();
    ok("移动菜单可收起", await mpage.evaluate(() => !document.querySelector(".mainnav").classList.contains("open")));

    /* ---------- 移动：逐页滚动触发懒加载并验图 ---------- */
    console.log("移动端逐页图片懒加载:");
    for (const u of PAGES) {
      await goto(mpage, u);
      const bad = await loadAllImages(mpage);
      ok("移动图片全部加载 " + u, bad.length === 0, bad.join(","));
    }

    /* ---------- 移动：system 选项卡 + 宽表横滚 ---------- */
    console.log("system.html 移动:");
    await goto(mpage, "pages/system.html");
    await mpage.locator('[data-panel="tab-gaige"]').click();
    await mpage.waitForTimeout(150);
    ok("移动选项卡切换可用", await mpage.evaluate(() => !document.getElementById("tab-gaige").hidden && document.getElementById("tab-jiuqing").hidden));
    await mpage.locator('[data-panel="tab-jiuqing"]').click();
    /* 第 3 轮新增：移动端省区筛选 */
    await mpage.locator('.prov-filter button[data-prov="陕西"]').click();
    await mpage.waitForTimeout(150);
    ok("移动省区筛选可用（陕西 → 汉中/上郡/内史 3 郡高亮）",
      await mpage.evaluate(() => document.querySelectorAll("#jun-table td.prov-hit").length === 3
        && (document.querySelector("[data-prov-count]").textContent || "").includes("3")));
    await mpage.locator('.prov-filter button[data-prov="all"]').click();
    await mpage.waitForTimeout(120);
    const wrap = await mpage.evaluate(() => {
      const w = document.querySelector(".tbl-wrap");
      if (!w) return null;
      const before = w.scrollLeft;
      w.scrollLeft = 200;
      return { sw: w.scrollWidth, cw: w.clientWidth, ox: getComputedStyle(w).overflowX, moved: w.scrollLeft > before };
    });
    if (wrap && wrap.sw > wrap.cw) {
      ok("三十六郡宽表 .tbl-wrap overflow-x:auto", ["auto", "scroll"].includes(wrap.ox), JSON.stringify(wrap));
      ok("三十六郡宽表可实际横滚（scrollLeft 可动）", wrap.moved, JSON.stringify(wrap));
    } else {
      ok("三十六郡宽表窄屏未溢出或无 .tbl-wrap（记录）", true);
    }
    await mpage.locator(".tbl-wrap").first().scrollIntoViewIfNeeded().catch(() => {});
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "r3-system-mobile.png") });

    /* ---------- 移动：archaeology 筛选 + 跳转 ---------- */
    console.log("archaeology.html 移动:");
    await goto(mpage, "pages/archaeology.html");
    await mpage.locator('.timeline-filter button[data-filter="kao"]').click();
    await mpage.waitForTimeout(150);
    await mpage.locator('.tl-jump a[href="#tl-chu"]').click();
    await mpage.waitForTimeout(600);
    ok("移动：筛选 kao 时跳转 chuan 锚点 → 自动恢复「全部」",
      await mpage.evaluate(() => document.querySelector('.timeline-filter button[data-filter="all"]').getAttribute("aria-pressed") === "true"));
    ok("移动：跳转目标 tl-chu 可见",
      await mpage.evaluate(() => {
        const el = document.getElementById("tl-chu");
        const r = el.getBoundingClientRect();
        return getComputedStyle(el).display !== "none" && r.top < window.innerHeight && r.bottom > 0;
      }));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "r3-archaeology-mobile.png") });

    /* ---------- 移动：terracotta 石甲/石胄观感（第 2 轮遗留目验项） ---------- */
    console.log("terracotta.html 移动:");
    await goto(mpage, "pages/terracotta.html");
    const mobPlate = await mpage.evaluate(() => {
      const row = document.querySelectorAll(".plate-row")[1]; /* 第二组：石甲/石胄 */
      const im = row.querySelector('img[src*="shijia"]');
      const cs = getComputedStyle(row);
      const r = im.getBoundingClientRect();
      return { cols: cs.gridTemplateColumns.split(" ").length, w: Math.round(r.width), h: Math.round(r.height), imgW: im.naturalWidth };
    });
    ok("移动 plate-row 单列化（1 列）", mobPlate.cols === 1, JSON.stringify(mobPlate));
    ok("移动石甲图宽 ≤ 视口", mobPlate.w <= 390, JSON.stringify(mobPlate));
    console.log("    [记录] 移动石甲渲染 " + mobPlate.w + "×" + mobPlate.h + "（原图宽 " + mobPlate.imgW + "px）——第 2 轮遗留「约800px 观感」实测值");
    await mpage.locator('img[src*="shijia"]').scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(250);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "r3-terracotta-mobile.png") });

    /* ---------- 移动：standards 换算器 ---------- */
    console.log("standards.html 移动:");
    await goto(mpage, "pages/standards.html");
    await mpage.locator("[data-conv-dim]").selectOption("wei");
    await mpage.waitForTimeout(150);
    ok("换算器切「重量」→ 单位组刷新为铢/两/斤",
      await mpage.evaluate(() => {
        const a = document.querySelector("[data-conv-a]");
        return Array.from(a.options).map(o => o.value).join(",") === "铢,两,斤";
      }));
    /* 秦制一两=二十四铢（本页事实卡自述）：24 铢 → 1 两 */
    await mpage.locator("[data-conv-b]").selectOption("两");
    await mpage.locator("[data-conv-in]").fill("24");
    await mpage.waitForTimeout(150);
    ok("换算器：24 铢 → 1 两（一两=二十四铢，输出在位）",
      await mpage.evaluate(() => {
        const out = document.querySelector("[data-conv-out]").textContent;
        return out !== "—" && /1\s*两/.test(out);
      }));
    ok("换算器输出附公制折算（≈15.62 克基准）",
      await mpage.evaluate(() => document.querySelector("[data-conv-out]").textContent.includes("克")));
    /* 第 4 轮新增：移动端权量铭文赏析选项卡 */
    await mpage.locator('[data-panel="tab-ins-zhao"]').click();
    await mpage.waitForTimeout(150);
    ok("移动：权量铭文选项卡切换可用（诏刻帖可见）",
      await mpage.evaluate(() => !document.getElementById("tab-ins-zhao").hidden
        && document.getElementById("tab-ins-sheng").hidden));
    await mpage.locator('[data-panel="tab-ins-ban"]').click();
    await mpage.waitForTimeout(150);
    const banWrap = await mpage.evaluate(() => {
      const p = document.getElementById("tab-ins-ban");
      const w = p.querySelector(".tbl-wrap");
      if (!w) return null;
      return { sw: w.scrollWidth, cw: w.clientWidth, ox: getComputedStyle(w).overflowX };
    });
    ok("移动：格式帖藏品表在 .tbl-wrap 内（窄屏可横滚）",
      !!banWrap && ["auto", "scroll"].includes(banWrap.ox), JSON.stringify(banWrap));
    if (banWrap && banWrap.sw > banWrap.cw) {
      const moved = await mpage.evaluate(() => {
        const w = document.querySelector("#tab-ins-ban .tbl-wrap");
        const b = w.scrollLeft; w.scrollLeft = 120;
        return w.scrollLeft > b;
      });
      ok("移动：藏品表可实际横滚（scrollLeft 可动）", moved);
    } else {
      ok("移动：藏品表窄屏未溢出（记录）", true);
    }
    await mpage.locator("#tab-ins-ban").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "r4-standards-inscriptions-mobile.png") });

    /* ---------- 移动：rise 都邑迁徙选项卡（第 5 轮新增） ---------- */
    console.log("rise.html 移动:");
    await goto(mpage, "pages/rise.html");
    await mpage.locator('[data-panel="cap-liyang"]').click();
    await mpage.waitForTimeout(150);
    ok("移动：都邑迁徙选项卡切换可用（栎阳帖可见、秦亭帖隐藏）",
      await mpage.evaluate(() => !document.getElementById("cap-liyang").hidden
        && document.getElementById("cap-qinting").hidden));
    ok("移动：路线图同步点亮栎阳站",
      await mpage.evaluate(() => {
        const on = Array.from(document.querySelectorAll(".cap-route .cap-stop.on")).map(s => s.dataset.cap);
        return on.length === 1 && on[0] === "liyang";
      }));
    await mpage.locator(".cap-route").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "r5-rise-capitals-mobile.png") });

    /* ---------- 移动：infrastructure 线路点亮 + 窄屏字号档（第 6 轮新增） ---------- */
    console.log("infrastructure.html 移动:");
    await goto(mpage, "pages/infrastructure.html");
    ok("移动：示意图窄屏字号档生效（.inf-net cap-name ≥ 20px，390px 视口 ≤ 640 媒体查询）",
      await mpage.evaluate(() => parseFloat(getComputedStyle(document.querySelector(".inf-net .cap-name")).fontSize) >= 20));
    await mpage.locator('[data-panel="net-lingqu"]').click();
    await mpage.waitForTimeout(150);
    ok("移动：线路点亮选项卡切换可用（灵渠帖可见、驰道帖隐藏）",
      await mpage.evaluate(() => !document.getElementById("net-lingqu").hidden
        && document.getElementById("net-chidao").hidden));
    ok("移动：示意图同步点亮灵渠线路",
      await mpage.evaluate(() => {
        const on = Array.from(document.querySelectorAll(".inf-net .cap-stop.on")).map(s => s.dataset.cap);
        return on.length === 1 && on[0] === "lingqu";
      }));
    await mpage.locator(".inf-net").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "r6-infrastructure-routes-mobile.png") });
    await mctx.close();

    /* ---------- 总结 ---------- */
    ok("控制台/页面错误 0 条", errors.length === 0, errors.slice(0, 5).join(" | "));
    console.log("\n图片元数据核对：images.json " + N_IMG + " 条；第 2 轮新增 4 图在档："
      + NEW_IMGS.every(f => IMAGES.some(m => m.file && m.file.endsWith(f))));
    ok("images.json 条目数 17（第 2 轮登记值）", N_IMG === 17, "got " + N_IMG);
  } catch (e) {
    fail++;
    console.error("FATAL: " + (e && e.stack || e));
  } finally {
    if (browser) await browser.close().catch(() => {});
    try { server.kill("SIGTERM"); } catch (e) { /* ignore */ }
    clearTimeout(guard);
  }
  console.log("\n结果：通过 " + pass + " / 失败 " + fail + "（共 " + (pass + fail) + " 断言）");
  process.exit(fail ? 1 : 0);
})();
