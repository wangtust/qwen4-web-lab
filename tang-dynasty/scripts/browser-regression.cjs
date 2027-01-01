/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules   # playwright-core 确在此处；
                                                  # /tmp/opencode/shot/node_modules 无 playwright 包
     node scripts/browser-regression.cjs > /tmp/reg.log 2>&1; tail -30 /tmp/reg.log
   ⚠️ 运维注记（accelerator r3 教训）：输出不可管道给 head——SIGPIPE 会打断
   finally 清理、泄漏测试服务；日志重定向到文件再 tail/grep。

   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑；第 4、5 轮扩充）：
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 13 页（index + 12 子页）；
     · 断言控制台/页面错误 0（外部字体 fonts.googleapis/gstatic 加载失败
       单独计数不计入——本页群引 Google Fonts，离线环境下属预期）；
     · 断言无横向溢出：桌面 scrollWidth ≤ clientWidth（容差 1px）；移动
       因抽屉导航关闭态位于画布外，用「横向不可滚动」功能断言 + 元素级
       越界检查（排除 #siteNav 抽屉与 .tbl-wrap 等可滚动容器）双重保障；
     · 每页断言页内锚点（a[href^="#"]）全部有对应 id；
     · 每页断言 <img> 全部加载成功（分步滚动触发 lazy 后检查）；
     · 静态跨页锚点：全部 *.html#anchor 引用（含 ev-* 与节锚）逐一解析
         目标页并核对 id（第 4 轮由「仅 ev-*、timeline 两类」泛化为任意页面间锚）；
     · index：12 门卡片、4 条 hero-fact、页脚来源链接；
     · emperors：世系表 tbody 21 行（21 帝口径，含武则天）、caption 表题、
       9 张帝卡、54 枚事件 chip 的跨页锚点；
     · timeline：条目数与过滤计数均从 data/tl/*.json 独立推导（勿抄页面）；
         4 时代段、6 过滤钮；过滤「军事」→ 数据源计数条可见；全部展开/收起；
         #ev-690 跨页锚点打开并高亮目标条目；第 4 轮新增 904 迁都/弑帝、
         905 白马驿条目与 id 在位；第 5 轮新增 882 赐名全忠/889 灭秦宗权/
         897 灭兖郓/900 刘季述幽帝/901 劫帝凤翔/903 还京/904 杀崔胤与
         884—907 无 decade 级空白检查（数据源推导）；第 6 轮新增 851 置归义军/
         859 宣宗崩·王宗实立懿宗/863 南诏两陷交趾/863 归义军复凉州/866 高骈复
         安南/866 论恐热死·吐蕃衰绝六条目与 ev-868a 庞勋增补、848—907 无
         decade 级空白（数据源推导）、ev-900/901/903 详介 ≤250 字与枝节移入
         要点后仍在位（数据源推导）；
     · figures：卡片数与 data/figures.json 一致、5 分组、韦庄/韩偓在位，
         第 3 轮韩偓「一说844」注与狄仁杰/高仙芝/上官婉儿扩写在位，
         第 4 轮孙思邈传（生年两说/大医精诚/千金命名/妙应真人）在位，
         第 5 轮魏征三镜论/二百余事/良臣忠臣/停婚、郭子仪「再造」/
         「权倾天下」在位，第 6 轮刘蕡卡（大和对策/赠左谏议大夫）在位、
         页首计数「二十七位」；
     · sources：图像表 35 行（与 images_meta.json status=ok 一致）、21 条
       要籍/资源条目；
     · history/economy：户口口径「一百九十三万三千一百三十四」在位；
     · culture/science：引文框在位（史才三长 / 大医精诚）；第 4 轮晚唐
         「温李」与《花间》后传段落及 culture→figures 跨页链接在位；
         第 5 轮香奁体段、孙思邈生年三说按语与 science→figures 链接在位；
     · military：七节（含第 3 轮新增南诏、渤海两节）、新增史实在位与
         大和三年（829）王嵯巅入蜀校订口径在位；第 4 轮七处核订口径
         （渤海朝献分记合计、容斋随笔卷四条、世隆/酋龙、盟书出处）在位；
     · 移动端：导航抽屉开合（siteNav.open + aria-expanded）、宽表横滚
       （overflow-x 可滚 + scrollLeft 实际可动）、年表过滤；
     · 截图按实验室惯例存 research/shots/（<名称>-<desktop|mobile>.png）。
   自带 HTTP 服务（端口 8103——第 6 轮按任务书改址；8102 为其他 worktree
   常驻开发服务、8084 为用户服务，均不可占不可杀；如再冲突改 PORT 常量
   并在本头注说明），结束时确保关闭服务与浏览器、无残留进程。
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
const PORT = 8103;
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "research", "shots");

const PAGES = [
  "index.html",
  "pages/history.html", "pages/emperors.html", "pages/timeline.html",
  "pages/politics.html", "pages/economy.html", "pages/society.html",
  "pages/culture.html", "pages/arts.html", "pages/military.html",
  "pages/science.html", "pages/figures.html", "pages/sources.html"
];
/* 子页 → 导航高亮文字（main.js 以 pathname 匹配加 .active） */
const NAV_LABEL = {
  "index.html": "首页",
  "pages/history.html": "历史沿革", "pages/emperors.html": "帝王谱系",
  "pages/timeline.html": "大事编年", "pages/politics.html": "政治制度",
  "pages/economy.html": "经济社会", "pages/society.html": "社会生活",
  "pages/culture.html": "文化艺术", "pages/arts.html": "艺术美学",
  "pages/military.html": "军事外交", "pages/science.html": "科学技术",
  "pages/figures.html": "历史人物", "pages/sources.html": "史料文献"
};

/* 数据层期望值（从数据文件读取，保证与渲染一致） */
const FIG = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "figures.json"), "utf8"));
const N_FIG = FIG.sections.reduce((a, s) => a + s.people.length, 0);
const IMG_META = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "images_meta.json"), "utf8"));
const N_IMG_OK = IMG_META.filter(r => r.status === "ok").length;

/* timeline.html 的事件 id 集合（供跨页锚点静态核对） */
const TL_HTML = fs.readFileSync(path.join(ROOT, "pages", "timeline.html"), "utf8");
const TL_IDS = new Set(Array.from(TL_HTML.matchAll(/id="(ev-[^"]+)"/g)).map(m => m[1]));

/* 第 4 轮：timeline 条目数与分类计数从 data/tl/*.json 独立推导（期望值勿抄页面） */
const TL_ALL = fs.readdirSync(path.join(ROOT, "data", "tl"))
  .filter(f => f.endsWith(".json"))
  .flatMap(f => JSON.parse(fs.readFileSync(path.join(ROOT, "data", "tl", f), "utf8")));
const TL_DATA_N = TL_ALL.length;
const TL_MIL_N = TL_ALL.filter(e => e.cat === "military").length;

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

  const FONT_RE = /fonts\.(googleapis|gstatic)\.com/;
  let browser = null;
  const errors = [];      // 站点 JS/控制台错误（硬性 0）
  const fontErrors = [];  // 外部字体加载失败（离线环境预期内，仅记录）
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
      page.setDefaultTimeout(8000); /* 断言失败快速失败 */
      page.on("console", m => {
        if (m.type() !== "error") return;
        const txt = m.text();
        if (FONT_RE.test(txt)) fontErrors.push(page.url() + " :: " + txt.slice(0, 120));
        else errors.push(page.url() + " :: " + txt.slice(0, 160));
      });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    /* 分步滚动触发 lazy 图像，再检查全部图像加载完成。
       注：本页 CSS 有 html{scroll-behavior:smooth}，直接 scrollTo 会动画化、
       快速连跳不能到位，须先临时置 auto（accelerator r3 同款处理）。 */
    async function loadAllImages(page) {
      await page.evaluate(async () => {
        document.documentElement.style.scrollBehavior = "auto";
        const h = document.documentElement.scrollHeight;
        for (let y = 0; y <= h; y += Math.round(window.innerHeight * 0.8)) {
          window.scrollTo(0, y);
          await new Promise(r => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(300);
      return await page.evaluate(() =>
        Array.from(document.images).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute("src")));
    }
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

    /* ================= 桌面视口 1280×900 ================= */
    console.log("桌面 1280×900 · 13 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await goto(dpage, u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      const badAnchors = await anchorsOk(dpage);
      ok("页内锚点无断链 " + u, badAnchors.length === 0, badAnchors.join(","));
      const badImgs = await loadAllImages(dpage);
      ok("图像全部加载 " + u, badImgs.length === 0, badImgs.join(","));
      ok("导航高亮正确 " + u,
        await dpage.evaluate(label => {
          const a = Array.from(document.querySelectorAll(".site-nav a")).find(x => x.classList.contains("active"));
          return !!a && a.textContent.trim() === label;
        }, NAV_LABEL[u]), NAV_LABEL[u]);
    }

    /* ---------- 静态跨页锚点核对（第 4 轮泛化：全部 *.html#anchor，含 ev-* 与节锚） ---------- */
    console.log("跨页锚点静态核对:");
    {
      const FILE_IDS = {};
      for (const f of PAGES) {
        const src = fs.readFileSync(path.join(ROOT, f), "utf8");
        FILE_IDS[f] = new Set(Array.from(src.matchAll(/id="([^"]+)"/g)).map(m => m[1]));
      }
      let bad = 0, total = 0;
      for (const f of PAGES) {
        const src = fs.readFileSync(path.join(ROOT, f), "utf8");
        const base = path.dirname(f);
        for (const m of src.matchAll(/href="([^"]+\.html)#([a-zA-Z0-9_-]+)"/g)) {
          total++;
          const target = path.normalize(path.join(base, m[1]));
          if (!FILE_IDS[target]) { bad++; console.error("  ✗ 跨页锚点目标页未纳入扫描 " + f + " → " + m[0]); continue; }
          if (!FILE_IDS[target].has(m[2])) { bad++; console.error("  ✗ 跨页锚点缺失 " + f + " → " + m[0]); }
        }
      }
      ok("跨页锚点全部命中（ev-* 与节锚，" + total + " 处引用）", bad === 0, bad + " 处缺失");
    }

    /* ---------- 桌面：首页 ---------- */
    console.log("index.html:");
    await goto(dpage, "index.html");
    ok("十二门卡片 12 张", (await dpage.locator(".gate").count()) === 12, "got " + (await dpage.locator(".gate").count()));
    ok("hero-fact 4 条", (await dpage.locator(".hero-fact").count()) === 4);
    ok("页脚指向史料来源页", (await dpage.locator(".footer-bottom a[href*='sources.html']").count()) === 1);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "index-desktop.png") });

    /* ---------- 桌面：帝王谱系（21 帝口径） ---------- */
    console.log("emperors.html:");
    await goto(dpage, "pages/emperors.html");
    const empRows = await dpage.locator(".tbl tbody tr").count();
    ok("世系表 21 行（21 帝口径）", empRows === 21, "got " + empRows);
    ok("表题明示「二十一位」", (await dpage.locator(".tbl caption").textContent()).includes("二十一位"));
    ok("武则天行在位（高宗与中宗之间）",
      await dpage.evaluate(() => {
        const names = Array.from(document.querySelectorAll(".tbl tbody tr td b")).map(b => b.textContent.trim());
        const i = names.indexOf("武则天");
        return i > 0 && names[i - 1] === "高宗" && names[i + 1] === "中宗";
      }));
    ok("帝卡 9 张", (await dpage.locator(".emp-card").count()) === 9);
    ok("事件 chip 54 枚", (await dpage.locator(".ev-chip").count()) === 54, "got " + (await dpage.locator(".ev-chip").count()));
    ok("殇帝附注在位（不入表口径）", await bodyHas(dpage, "殇帝李重茂", "不入本纪"));
    await dpage.locator(".tbl").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "emperors-table-desktop.png") });

    /* ---------- 桌面：大事编年（过滤 + 展开 + 跨页锚点打开） ---------- */
    console.log("timeline.html:");
    await goto(dpage, "pages/timeline.html");
    const tlN = await dpage.locator("details.tl-item").count();
    ok("编年条目 " + TL_DATA_N + " 条（与 data/tl 一致）", tlN === TL_DATA_N, "got " + tlN);
    ok("时代段 4 段", (await dpage.locator(".tl-era").count()) === 4);
    ok("过滤按钮 6 枚（全部 + 5 类）", (await dpage.locator(".tl-btn[data-filter]").count()) === 6);
    await dpage.locator('.tl-btn[data-filter="military"]').click();
    await dpage.waitForTimeout(250);
    const milVis = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("details.tl-item")).filter(d => !d.classList.contains("hidden")).length);
    ok("过滤「军事」→ " + TL_MIL_N + " 条可见（数据源推导）", milVis === TL_MIL_N, "got " + milVis);
    await dpage.locator('.tl-btn[data-filter="all"]').click();
    await dpage.waitForTimeout(200);
    await dpage.locator("#expandAll").click();
    await dpage.waitForTimeout(200);
    ok("全部展开 → " + TL_DATA_N + " 条 open", await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("details.tl-item")).every(d => d.open)));
    await dpage.locator("#collapseAll").click();
    await dpage.waitForTimeout(200);
    ok("全部收起 → 0 条 open", await dpage.evaluate(() =>
      Array.from(document.querySelectorAll("details.tl-item")).every(d => !d.open)));
    await goto(dpage, "pages/timeline.html#ev-690");
    ok("跨页锚点 #ev-690 自动展开目标条目",
      await dpage.evaluate(() => { const d = document.getElementById("ev-690"); return d && d.open; }));
    ok("第 4 轮新增：904 迁都/弑帝、905 白马驿条目在位",
      await bodyHas(dpage, "朱温迫迁都洛阳", "朱温弑唐昭宗", "白马驿之祸"));
    ok("第 4 轮新增条目 id 在位（ev-904a/ev-904b/ev-905）", await dpage.evaluate(() =>
      ["ev-904a", "ev-904b", "ev-905"].every(id => !!document.getElementById(id))));
    ok("第 5 轮新增：882 赐名全忠/889 灭秦宗权/897 灭兖郓/900 刘季述幽帝/901 劫帝凤翔/903 还京/904 杀崔胤条目在位",
      await bodyHas(dpage, "朱温降唐 · 赐名全忠", "朱温灭秦宗权", "朱温灭兖郓", "刘季述幽唐昭宗", "韩全诲劫帝幸凤翔", "昭宗还京 · 宦官之祸终", "朱温杀崔胤"));
    ok("第 5 轮新增条目 id 在位（ev-882/ev-889/ev-897/ev-900/ev-901/ev-903/ev-904c）", await dpage.evaluate(() =>
      ["ev-882", "ev-889", "ev-897", "ev-900", "ev-901", "ev-903", "ev-904c"].every(id => !!document.getElementById(id))));
    ok("第 5 轮精化：ev-904a 纥干山雀语与张廷范御营使在位",
      await bodyHas(dpage, "纥干山头冻杀雀", "张廷范为御营使"));
    {
      const yrs = [...new Set(TL_ALL.map(e => parseInt(e.year)).filter(y => y >= 884 && y <= 907))].sort((a, b) => a - b);
      let maxGap = 0;
      for (let i = 1; i < yrs.length; i++) maxGap = Math.max(maxGap, yrs[i] - yrs[i - 1]);
      ok("884—907 无 decade 级空白（最大间隔 " + maxGap + " 年，数据源推导）", maxGap < 10);
    }
    ok("第 6 轮新增：851 置归义军/859 宣宗崩·王宗实立懿宗/863 南诏两陷交趾/863 归义军复凉州/866 高骈复安南/866 论恐热死·吐蕃衰绝条目在位",
      await bodyHas(dpage, "置归义军", "宣宗崩 · 王宗实立懿宗", "南诏两陷交趾 · 蔡袭死战", "归义军复凉州", "高骈复安南 · 静海军立", "论恐热死 · 吐蕃衰绝"));
    ok("第 6 轮新增条目 id 在位（ev-851/ev-859/ev-863a/ev-863b/ev-866a/ev-866b）", await dpage.evaluate(() =>
      ["ev-851", "ev-859", "ev-863a", "ev-863b", "ev-866a", "ev-866b"].every(id => !!document.getElementById(id))));
    ok("第 6 轮精化：ev-868a 庞勋增补变乱远因（募兵戍桂/久戍不代/银刀军旧怨）",
      await bodyHas(dpage, "分八百人别戍桂州", "已戍六岁", "银刀军素骄"));
    ok("第 6 轮瘦身：ev-900/901/903 详介 ≤250 字（数据源推导）", (() => {
      const slim = TL_ALL.filter(e => ["ev-900", "ev-901", "ev-903"].includes(e.id));
      return slim.length === 3 && slim.every(e => e.detail.length <= 250);
    })());
    ok("第 6 轮瘦身：问安宫/市卖人肉枝节移入要点后仍在页面",
      await bodyHas(dpage, "问安宫", "市中卖人肉"));
    {
      const yrs = [...new Set(TL_ALL.map(e => parseInt(e.year)).filter(y => y >= 848 && y <= 907))].sort((a, b) => a - b);
      let maxGap = 0;
      for (let i = 1; i < yrs.length; i++) maxGap = Math.max(maxGap, yrs[i] - yrs[i - 1]);
      ok("848—907 无 decade 级空白（最大间隔 " + maxGap + " 年，数据源推导）", maxGap < 10);
    }
    await dpage.evaluate(() => window.scrollTo(0, 0));
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "timeline-desktop.png") });

    /* ---------- 桌面：历史沿革 / 经济社会（户口口径） ---------- */
    console.log("history.html / economy.html:");
    await goto(dpage, "pages/history.html");
    ok("户口新口径「一百九十三万三千一百三十四」在位", await bodyHas(dpage, "一百九十三万三千一百三十四"));
    ok("引文框 ≥4（含户口校勘按语）", (await dpage.locator(".quote").count()) >= 4);
    ok("深造之问 ≥4", (await dpage.locator(".sikao").count()) >= 4);
    await goto(dpage, "pages/economy.html");
    ok("户口新口径与 history 页一致", await bodyHas(dpage, "一百九十三万三千一百三十四"));
    ok("户口表存在", (await dpage.locator(".tbl").count()) === 1);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "economy-desktop.png") });

    /* ---------- 桌面：文化 / 科学（引文框） ---------- */
    console.log("culture.html / science.html:");
    await goto(dpage, "pages/culture.html");
    ok("引文框在位（史学节）", (await dpage.locator(".quote").count()) >= 1);
    ok("「三长」说引文出自《旧唐书·刘子玄传》", await bodyHas(dpage, "三长", "刘子玄", "刘知几"));
    ok("第 4 轮新增：晚唐「温李」与《花间》后传", await bodyHas(dpage, "温李", "花间集", "赵崇祚", "温韦"));
    ok("第 4 轮新增：culture→figures 跨页链接在位",
      (await dpage.locator('a[href="figures.html#shiren"]').count()) >= 1);
    ok("第 5 轮新增：香奁体条目与《香奁集》集名体性（沧浪诗话/梦溪笔谈一说）在位",
      await bodyHas(dpage, "香奁体", "沧浪诗话", "裾裙脂粉", "梦溪笔谈", "嫁名"));
    await goto(dpage, "pages/science.html");
    ok("引文框在位（医药节）", (await dpage.locator(".quote").count()) >= 1);
    ok("「大医精诚」引文在位", await bodyHas(dpage, "大医精诚", "凡大医治病"));
    ok("第 5 轮新增：孙思邈生年三说按语在位",
      await bodyHas(dpage, "孙思邈生年按语", "581", "541", "560 以前", "中国医学史略", "病梨树赋序"));
    ok("第 5 轮新增：science→figures 跨页链接在位",
      (await dpage.locator('a[href="figures.html#gaoseng"]').count()) >= 1);

    /* ---------- 桌面：军事外交（含新增南诏/渤海节） ---------- */
    console.log("military.html:");
    await goto(dpage, "pages/military.html");
    const milSections = ["bingzhi", "tongyi", "xiyu", "tubo", "nanzhao", "bohai", "sizhou"];
    for (const id of milSections) {
      ok("节在位 #" + id, (await dpage.locator("section#" + id).count()) === 1);
    }
    ok("目录 7 项同步", (await dpage.locator(".toc a").count()) === 7, "got " + (await dpage.locator(".toc a").count()));
    ok("南诏节：天宝三征在位", await bodyHas(dpage, "天宝战争", "西洱河"));
    ok("南诏节：韦皋筹边与重归于好在位", await bodyHas(dpage, "韦皋", "重归于好"));
    ok("渤海节：大氏建国与册封在位", await bodyHas(dpage, "大氏", "渤海国王"));
    ok("渤海节：五京十五府六州与海东盛国", await bodyHas(dpage, "五京", "十五府", "海东盛国"));
    ok("南诏节：大和三年（829）王嵯巅入蜀（通鉴校订口径）", await bodyHas(dpage, "大和三年（829）", "王嵯巅", "愿陛下诛之"));
    ok("第 4 轮核订：渤海朝献分记合计九十九次", await bodyHas(dpage, "分记合计九十九次", "史家失传"));
    ok("第 4 轮核订：容斋随笔卷四「李宓伐南诏」条", await bodyHas(dpage, "容斋随笔》卷四「李宓伐南诏」", "师非胜归明甚"));
    ok("第 4 轮核订：世隆/酋龙与卢携豆卢瑑语", await bodyHas(dpage, "大中十三年（859）", "酋龙", "两陷安南、邕管，一入黔中，四犯西川"));
    ok("第 4 轮核订：点苍山盟书出处改题", await bodyHas(dpage, "《旧唐书》《通鉴》作如此"));
    try {
      await dpage.locator("#nanzhao").scrollIntoViewIfNeeded({ timeout: 3000 });
      await dpage.waitForTimeout(200);
      await dpage.screenshot({ path: path.join(SHOT_DIR, "military-nanzhao-desktop.png") });
    } catch (e) { console.error("  !! 南诏节截图跳过: " + e.message.split("\n")[0]); }

    /* ---------- 桌面：人物（26 传，与 figures.json 一致） ---------- */
    console.log("figures.html:");
    await goto(dpage, "pages/figures.html");
    const figN = await dpage.locator(".p-card").count();
    ok("人物卡 " + N_FIG + " 张（与 figures.json 一致）", figN === N_FIG, "got " + figN);
    ok("分组 5 组", (await dpage.locator(".p-grid").count()) === 5);
    ok("晚唐新增韦庄/韩偓在位", await bodyHas(dpage, "韦庄", "韩偓", "秦妇吟"));
    ok("页首计数「二十七位」", await bodyHas(dpage, "二十七位"));
    ok("第 6 轮新增：刘蕡卡在位（大和对策/李郃厚颜/赠左谏议大夫）与深造之问相应",
      await bodyHas(dpage, "刘蕡", "宫闱将变", "刘蕡下第，我辈登科", "赠左谏议大夫", "预言宦官之祸"));
    ok("第 3 轮新增：韩偓生年「一说844」注", await bodyHas(dpage, "842（一说844）—923"));
    ok("第 3 轮扩写：狄仁杰「姑侄与母子孰亲」/「废朝三日」", await bodyHas(dpage, "姑侄与母子孰亲", "废朝三日"));
    ok("第 3 轮扩写：高仙芝卒于756/潼关冤杀", await bodyHas(dpage, "卒于756", "边令诚", "其声振地"));
    ok("第 3 轮扩写：上官婉儿 664—710/斩于旗下", await bodyHas(dpage, "664—710", "斩于旗下", "掖庭"));
    ok("第 4 轮扩写：孙思邈生年两说/大医精诚/千金命名/妙应真人",
      await bodyHas(dpage, "581（一说541）—682", "大医精诚", "人命至重，有贵千金", "妙应真人"));
    ok("第 5 轮扩写：魏征三镜论/二百余事/良臣忠臣/停婚在位",
      await bodyHas(dpage, "以铜为镜", "前后二百余事", "使臣为良臣", "停衡山公主之婚"));
    ok("第 5 轮扩写：郭子仪再造/权倾天下三不语在位",
      await bodyHas(dpage, "实由卿再造", "权倾天下而朝不忌", "功盖一代而主不疑"));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "figures-desktop.png") });

    /* ---------- 桌面：史料文献（图像表 35 行） ---------- */
    console.log("sources.html:");
    await goto(dpage, "pages/sources.html");
    const imgRows = await dpage.locator("#images .tbl tbody tr").count();
    ok("图像表 " + N_IMG_OK + " 行（与 images_meta.json ok 一致）", imgRows === N_IMG_OK, "got " + imgRows);
    ok("要籍/资源条目 21 条", (await dpage.locator(".src-item").count()) === 21);
    ok("图像表含确证条目（步辇图字节比对）", await bodyHas(dpage, "Buliantu", "477,705"));
    await dpage.locator("#images").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(200);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "sources-images-desktop.png") });

    /* ---------- 桌面：艺术（图像密集页） ---------- */
    await goto(dpage, "pages/arts.html");
    ok("fig-frame 13 处", (await dpage.locator(".fig-frame").count()) === 13);
    await dctx.close();

    /* ================= 移动视口 390×844 ================= */
    console.log("移动 390×844 · 13 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await goto(mpage, u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const canScrollX = await mpage.evaluate(() => {
        window.scrollTo(500, 0);
        const x = window.scrollX;
        window.scrollTo(0, 0);
        return x;
      });
      ok("移动横向不可滚动 " + u, canScrollX === 0, "scrollX=" + canScrollX);
      const badEls = await mpage.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bad = [];
        document.querySelectorAll("body *").forEach(el => {
          if (el.closest("#siteNav") || el.closest(".tbl-wrap")) return; /* 抽屉与横滚容器豁免 */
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
      ok("移动元素级无越界 " + u, badEls.length === 0, badEls.slice(0, 5).join(","));
    }

    /* ---------- 移动：导航抽屉开合 ---------- */
    console.log("index.html 移动:");
    await goto(mpage, "index.html");
    await mpage.locator("#navToggle").click();
    await mpage.waitForTimeout(250);
    ok("移动菜单可展开（siteNav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.getElementById("siteNav"), t = document.getElementById("navToggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "index-mobile-nav.png") });
    await mpage.locator("#navToggle").click();
    await mpage.waitForTimeout(200);
    ok("移动菜单可收起", await mpage.evaluate(() => !document.getElementById("siteNav").classList.contains("open")));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "index-mobile.png") });

    /* ---------- 移动：宽表横滚（emperors / economy / politics / sources） ---------- */
    console.log("宽表格移动端:");
    for (const u of ["pages/emperors.html", "pages/economy.html", "pages/politics.html", "pages/sources.html"]) {
      await goto(mpage, u);
      const wraps = await mpage.locator(".tbl-wrap").count();
      ok(u + "：存在 .tbl-wrap（" + wraps + " 处）", wraps > 0);
      let needScroll = 0, badOx = [];
      for (let i = 0; i < wraps; i++) {
        const w = mpage.locator(".tbl-wrap").nth(i);
        const d = await w.evaluate(el => ({
          sw: el.scrollWidth, cw: el.clientWidth, ox: getComputedStyle(el).overflowX
        }));
        if (d.sw > d.cw) {
          needScroll++;
          if (!["auto", "scroll"].includes(d.ox)) badOx.push(i + ":" + d.ox);
        }
      }
      ok(u + "：溢出表格 overflow-x 均为 auto/scroll（" + needScroll + " 处需横滚）", badOx.length === 0, badOx.join(","));
      const moved = await mpage.locator(".tbl-wrap").first().evaluate(el => {
        if (el.scrollWidth <= el.clientWidth) return true; /* 无需滚动视为通过 */
        el.scrollLeft = 200;
        return el.scrollLeft > 0;
      });
      ok(u + "：表格可实际横向滚动（scrollLeft 可动）", moved);
    }
    await goto(mpage, "pages/emperors.html");
    await mpage.locator(".tbl").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "emperors-table-mobile.png") });

    /* ---------- 移动：年表过滤与人物页 ---------- */
    await goto(mpage, "pages/timeline.html");
    await mpage.locator('.tl-btn[data-filter="military"]').click();
    await mpage.waitForTimeout(250);
    ok("移动过滤「军事」→ " + TL_MIL_N + " 条可见", await mpage.evaluate(n =>
      Array.from(document.querySelectorAll("details.tl-item")).filter(d => !d.classList.contains("hidden")).length === n, TL_MIL_N));
    await mpage.locator('.tl-btn[data-filter="all"]').click();
    await mpage.evaluate(() => window.scrollTo(0, 0));
    await mpage.waitForTimeout(200);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "timeline-mobile.png") });

    await goto(mpage, "pages/figures.html");
    ok("移动人物卡 " + N_FIG + " 张", (await mpage.locator(".p-card").count()) === N_FIG);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "figures-mobile.png") });

    await goto(mpage, "pages/military.html");
    try {
      await mpage.locator("#bohai").scrollIntoViewIfNeeded({ timeout: 3000 });
      await mpage.waitForTimeout(200);
      await mpage.screenshot({ path: path.join(SHOT_DIR, "military-bohai-mobile.png") });
    } catch (e) { console.error("  !! 渤海节截图跳过: " + e.message.split("\n")[0]); }
    await mctx.close();
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => { /* ignore */ });
    server.kill("SIGKILL");
  }

  console.log("\n站点控制台/页面错误: " + errors.length + "（应为 0；外部字体加载失败另计 " + fontErrors.length + " 条，不计入）");
  errors.forEach(e => console.error("  ERR " + e));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();
