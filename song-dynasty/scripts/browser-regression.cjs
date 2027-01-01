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
     · 桌面 1280×900 与移动 390×844 双视口遍历全部 11 页；
     · 断言控制台/页面错误 0（外部字体加载失败除外，单独计数）；
     · 断言无横向溢出：桌面 scrollWidth ≤ clientWidth；移动因抽屉导航
       关闭态越界已在 style.css 以 html{overflow-x:clip} 修复（第 3 轮），
       另加元素级越界检查（排除 .site-nav 与可滚动容器内部）双重保障；
     · 每页断言目录锚点（.toc a[href^="#"]）全部有对应 id（站内断链检测）；
     · 年表交互：六枚筛选按钮、政治子集筛选、复原；1043 条含 #qingli 内链；
     · 第 2—3 轮新增内容在位断言：庆历新政节（#qingli）十事表 10 行、
       党争史料框；culture 伍节三小节（白鹿洞与岳麓/朱张会讲/朱陆之前夜）；
       figures 18 传 + 4 御容卡；sources 典籍 12 / 书目 9 / 数字资源 7 计数；
     · 第 4 轮新增：sources #shuju-suyuan 数据溯源登记 ≥25 行；军事岁币表 7 行；
       economy/military/timeline 径正后口径在位；data/image-credits.json
       机器可读图像登记 23 幅、每幅含作者/许可/文件页、无未决（文件级断言）；
     · 第 5 轮新增：sources #shuju-suyuan-2 社会·科技溯源登记 ≥18 行；society 瓦子数
       （不下有十七处）/勾栏容量（可容数千人）/交通规则（仪制令）径正口径、414 类降格
       （页面无「414」）；science 毕昇卷次（卷十八《技艺》）/统天历（三百八十余年）/
       贾宪（早帕斯卡六百余年）/应县木塔（世界最高木塔）/朱熹语溯源径正口径在位；
      · 第 6 轮新增（点状回溯）：sources #shuju-suyuan-3 点状溯源登记 ≥11 行；
        politics 路数径正（熙宁七年二十三路/南宋初十五路，无「偏安十六路」）、通判引文
        径正（无「黄纸断公事」）、科举名额挂出处、党碑口径（无「三立党人碑」）、梁焘籍贯
        径正（郓州须城，无「桂林梁焘」）；figures 黄天荡口径（兵号十万/四十八日/不敢复渡江，
        无「百计突围不得」）；arts 王希孟蔡京跋出处、汝窑「贡御仅约二十年」（无「十八年窑事」）；
        culture 陆游八十五卷九千三百余首、通鉴注家降格（无「注家百余家」）；
     · 全部 <img> 逐段下滚触发 loading="lazy" 后加载成功；
     · 移动端菜单开合（aria-expanded）；
     · 截图按惯例存 docs/screenshots/（desktop- 与 mobile- 前缀）。
   自带 HTTP 服务（端口默认 8173，可 export REG_PORT 覆盖），结束时确保关闭服务与浏览器、无残留进程。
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
const PORT = Number(process.env.REG_PORT || 8173);
const BASE = "http://127.0.0.1:" + PORT;
const SHOT_DIR = path.join(ROOT, "docs", "screenshots");

const PAGES = [
  "index.html",
  "pages/timeline.html", "pages/politics.html", "pages/economy.html",
  "pages/culture.html", "pages/arts.html", "pages/science.html",
  "pages/society.html", "pages/military.html", "pages/figures.html",
  "pages/sources.html"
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
  fs.mkdirSync(SHOT_DIR, { recursive: true });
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
    /* 元素级溢出检查（移动端用）：html 已 overflow-x:clip，scrollWidth 被钳制，
       故逐元素测右缘；排除画布外抽屉 .site-nav 与可滚动容器（.tbl-wrap 等）内部元素 */
    async function elementOverflow(page) {
      return await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const bad = [];
        document.querySelectorAll("body *").forEach(el => {
          if (el.closest(".site-nav")) return;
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
    }
    /* 当前页所有 <img> 是否加载成功。注意：全站 html{scroll-behavior:smooth}，
       连续 scrollTo 会变成动画、深层 lazy 图不入 viewport 而不触发加载——
       检查期间临时置 auto，逐段下滚触发 loading="lazy"，带重试 */
    async function imgsOk(page) {
      for (let round = 0; round < 3; round++) {
        await page.evaluate(async () => {
          document.documentElement.style.scrollBehavior = "auto";
          const h = document.documentElement.scrollHeight;
          for (let y = 0; y <= h; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
          await new Promise(r => setTimeout(r, 300));
        });
        await page.waitForTimeout(1200);
        const bad = await page.evaluate(() => Array.from(document.images).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute("src")));
        if (bad.length === 0) return [];
        if (round === 2) return bad;
      }
      return [];
    }
    /* 目录锚点完整性：.toc 内每个 #链接都有对应 id */
    async function tocAnchorsOk(page) {
      return await page.evaluate(() => {
        const bad = [];
        document.querySelectorAll('.toc a[href^="#"]').forEach(a => {
          const id = a.getAttribute("href").slice(1);
          if (!document.getElementById(id)) bad.push(a.getAttribute("href"));
        });
        return bad;
      });
    }
    async function bodyHas(page, ...strs) {
      const txt = await page.locator("body").textContent();
      return strs.every(s => txt.includes(s));
    }

    async function gotoRetry(page, url, tries) {
      let resp = null;
      for (let i = 0; i < (tries || 2); i++) {
        resp = await page.goto(url, { waitUntil: "networkidle", timeout: 20000 }).catch(e => null);
        if (resp && resp.ok()) return resp;
        await page.waitForTimeout(500);
      }
      return resp;
    }

    /* ---------- 桌面视口：11 页遍历（溢出 + 控制台 + 图像 + 锚点） ---------- */
    console.log("桌面 1280×900 · 11 页遍历:");
    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    for (const u of PAGES) {
      const resp = await gotoRetry(dpage, BASE + "/" + u);
      ok("页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      const ov = await overflowPx(dpage);
      ok("无横向溢出 " + u, ov <= 1, "overflow=" + ov + "px");
      const badAnchors = await tocAnchorsOk(dpage);
      ok("目录锚点无断链 " + u, badAnchors.length === 0, badAnchors.join(","));
      const badImgs = await imgsOk(dpage);
      ok("图像全部加载 " + u, badImgs.length === 0, badImgs.join(","));
    }

    /* ---------- 桌面：首页与导航 ---------- */
    console.log("index.html 断言:");
    await dpage.goto(BASE + "/index.html", { waitUntil: "networkidle" });
    ok("首页标题含「梦华宋史」", (await dpage.title()).includes("梦华宋史"));
    ok("主导航 11 项（首页+十卷）", (await dpage.locator(".site-nav a").count()) === 11, "got " + (await dpage.locator(".site-nav a").count()));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-index.png") });

    /* ---------- 桌面：年表筛选交互 ---------- */
    console.log("timeline.html 交互:");
    await dpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    const tlBtns = await dpage.locator(".tl-btn").count();
    ok("筛选按钮 6 枚（全部+五类）", tlBtns === 6, "got " + tlBtns);
    const tlAll = await dpage.locator(".tl-item").count();
    ok("大事条目 ≥ 50（现 54）", tlAll >= 50, "got " + tlAll);
    await dpage.locator(".tl-btn[data-filter='politics']").click();
    await dpage.waitForTimeout(200);
    const tlPol = await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).filter(i => !i.classList.contains("hidden")).length);
    const tlPolExpect = await dpage.locator(".tl-item.c-politics").count();
    ok("政治筛选：可见数 = c-politics 数且 < 全部", tlPol === tlPolExpect && tlPol > 0 && tlPol < tlAll,
      "vis=" + tlPol + " exp=" + tlPolExpect + " all=" + tlAll);
    await dpage.locator(".tl-btn[data-filter='all']").click();
    await dpage.waitForTimeout(200);
    ok("筛选复原为全部", (await dpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).filter(i => !i.classList.contains("hidden")).length)) === tlAll);
    ok("1043 庆历新政条含 politics.html#qingli 内链",
      await dpage.locator(".tl-item a[href='politics.html#qingli']").count() >= 1);
    ok("十八帝世系表 18 行", (await dpage.locator("#emperors table.doc tbody tr").count()) === 18,
      "got " + (await dpage.locator("#emperors table.doc tbody tr").count()));
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-timeline.png") });

    /* ---------- 桌面：第 2—3 轮新增内容断言 ---------- */
    console.log("新增内容断言（桌面）:");
    await dpage.goto(BASE + "/pages/politics.html", { waitUntil: "networkidle" });
    ok("politics #qingli 锚点在位", await dpage.locator("#qingli").count() === 1);
    ok("庆历新政十事表 10 行", await dpage.locator("#qingli table.doc tbody tr").count() === 10,
      "got " + (await dpage.locator("#qingli table.doc tbody tr").count()));
    ok("十事目次齐全", await bodyHas(dpage, "明黜陟", "抑侥幸", "精贡举", "择官长", "均公田", "厚农桑", "修武备", "减徭役", "覃恩信", "重命令"));
    ok("党争史料在位（君子之党/苟朋而为善）", await bodyHas(dpage, "君子之党", "苟朋而为善"));
    ok("新政失败编年在位（庆历五年正月）", await bodyHas(dpage, "庆历五年"));
    await dpage.locator("#qingli").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-politics-qingli.png") });

    await dpage.goto(BASE + "/pages/culture.html", { waitUntil: "networkidle" });
    ok("culture 伍节三小节在位", await bodyHas(dpage, "白鹿洞与岳麓", "朱张会讲", "朱陆之前夜"));
    ok("朱张会讲史实在位（1167/饮池水立涸）", await bodyHas(dpage, "乾道三年", "饮池水立涸"));
    ok("鹅湖之会 1175 在位", await bodyHas(dpage, "1175", "鹅湖"));
    await dpage.locator("#shuyuan").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-culture-shuyuan.png") });

    await dpage.goto(BASE + "/pages/figures.html", { waitUntil: "networkidle" });
    ok("figures 小传 18 篇", (await dpage.locator(".person-block").count()) === 18, "got " + (await dpage.locator(".person-block").count()));
    ok("御容卡 4 幅", (await dpage.locator(".person-card").count()) === 4, "got " + (await dpage.locator(".person-card").count()));
    ok("hero 计数「18 位关键人物」", await bodyHas(dpage, "18 位关键人物"));
    await dpage.locator(".person-hero-row").scrollIntoViewIfNeeded();
    await dpage.waitForTimeout(300);
    await dpage.screenshot({ path: path.join(SHOT_DIR, "desktop-figures.png") });

    await dpage.goto(BASE + "/pages/sources.html", { waitUntil: "networkidle" });
    const srcItems = await dpage.locator("section .source-list .source-item").count();
    ok("sources 典籍+书目共 21 条（12+9）", srcItems === 21, "got " + srcItems);
    ok("数字资源 7 处", (await dpage.locator(".res-links a").count()) === 7, "got " + (await dpage.locator(".res-links a").count()));

    /* ---------- 桌面：第 4 轮新增内容与登记断言 ---------- */
    console.log("第 4 轮新增内容断言（桌面）:");
    ok("sources #shuju-suyuan 锚点在位", await dpage.locator("#shuju-suyuan").count() === 1);
    const suyuanRows = await dpage.locator("#shuju-suyuan table.doc tbody tr").count();
    ok("数据溯源登记 ≥ 25 行", suyuanRows >= 25, "got " + suyuanRows);
    await dpage.goto(BASE + "/pages/military.html", { waitUntil: "networkidle" });
    ok("军事岁币表 7 行", (await dpage.locator("table.doc tbody tr").count()) === 7,
      "got " + (await dpage.locator("table.doc tbody tr").count()));
    ok("军事宋蒙战争年限径正（四十六年）", await bodyHas(dpage, "四十六年（1234—1279）"));
    ok("军事嘉定行含犒军钱三百万", await bodyHas(dpage, "犒军钱三百万"));
    await dpage.goto(BASE + "/pages/economy.html", { waitUntil: "networkidle" });
    ok("经济户口口径（太平兴国五年/大观四年）", await bodyHas(dpage, "太平兴国五年", "大观四年（1110）"));
    ok("经济商税税率口径（每千钱算二十/三十）", await bodyHas(dpage, "每千钱算二十", "每千钱算三十"));
    await dpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    ok("编年 1066 条含崇文院书局", await bodyHas(dpage, "崇文院"));
    ok("编年 1084 条赐名系治平四年", await bodyHas(dpage, "治平四年（1067）"));
    /* 机器可读图像登记（文件级） */
    let credits = null;
    try { credits = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "image-credits.json"), "utf8")); } catch (e) { /* 下方断言报错 */ }
    ok("data/image-credits.json 可解析", !!credits && Array.isArray(credits.images));
    if (credits) {
      ok("图像登记 23 幅", credits.images.length === 23, "got " + credits.images.length);
      ok("每幅有作者/许可/文件页", credits.images.every(im => im.commons && /^https?:/.test(im.commons.page || "") && (im.commons.license || "").length > 0));
      ok("无未决图像", (credits.unresolved || []).length === 0, JSON.stringify(credits.unresolved || []));
    }

    /* ---------- 桌面：第 5 轮新增内容与登记断言（society/science 溯源） ---------- */
    console.log("第 5 轮新增内容断言（桌面）:");
    await dpage.goto(BASE + "/pages/sources.html", { waitUntil: "networkidle" });
    ok("sources #shuju-suyuan-2 锚点在位", await dpage.locator("#shuju-suyuan-2").count() === 1);
    const suyuan2Rows = await dpage.locator("#shuju-suyuan-2 table.doc tbody tr").count();
    ok("社会/科技溯源登记 ≥ 18 行", suyuan2Rows >= 18, "got " + suyuan2Rows);
    await dpage.goto(BASE + "/pages/society.html", { waitUntil: "networkidle" });
    ok("社会瓦子数径正（不下有十七处）", await bodyHas(dpage, "不下有十七处"));
    ok("社会勾栏容量口径（可容数千人）", await bodyHas(dpage, "可容数千人"));
    ok("社会交通规则溯《仪制令》", await bodyHas(dpage, "仪制令", "孔承恭"));
    ok("社会饮食 414 类降格（改引原文）", await bodyHas(dpage, "不能尽述"));
    ok("社会页已无「414 类」", await dpage.evaluate(() => !document.body.innerText.includes("414")));
    await dpage.goto(BASE + "/pages/science.html", { waitUntil: "networkidle" });
    ok("科技毕昇卷次径正（卷十八《技艺》）", await bodyHas(dpage, "卷十八《技艺》"));
    ok("科技统天历年数径正（三百八十余年）", await bodyHas(dpage, "三百八十余年"));
    ok("科技贾宪年数径正（早帕斯卡六百余年）", await bodyHas(dpage, "早帕斯卡（1654）六百余年"));
    ok("科技应县木塔口径（世界最高木塔）", await bodyHas(dpage, "世界最高木塔"));
    ok("科技朱熹语溯源（朱子经济文衡类编）", await bodyHas(dpage, "朱子经济文衡类编"));

    /* ---------- 桌面：第 6 轮新增内容与登记断言（点状回溯） ---------- */
    console.log("第 6 轮新增内容断言（桌面）:");
    await dpage.goto(BASE + "/pages/sources.html", { waitUntil: "networkidle" });
    ok("sources #shuju-suyuan-3 锚点在位", await dpage.locator("#shuju-suyuan-3").count() === 1);
    const suyuan3Rows = await dpage.locator("#shuju-suyuan-3 table.doc tbody tr").count();
    ok("点状溯源登记 ≥ 11 行", suyuan3Rows >= 11, "got " + suyuan3Rows);
    await dpage.goto(BASE + "/pages/politics.html", { waitUntil: "networkidle" });
    ok("政治路数径正（熙宁七年二十三路）", await bodyHas(dpage, "熙宁七年（1074）", "南宋初年仅存十五路"));
    ok("政治页已无「偏安十六路」", await dpage.evaluate(() => !document.body.innerText.includes("偏安十六路")));
    ok("政治通判引文径正（与守臣通签书施行）", await bodyHas(dpage, "与守臣通签书施行"));
    ok("政治页已无乱码引文「黄纸断公事」", await dpage.evaluate(() => !document.body.innerText.includes("黄纸断公事")));
    ok("政治科举名额挂出处（十余人/限四百人）", await bodyHas(dpage, "每科所取进士不过十余人", "进士限四百人"));
    ok("政治党碑口径径正（端礼门、文德殿门东壁）", await bodyHas(dpage, "碑先后立于端礼门、文德殿门东壁"));
    ok("政治页已无「三立党人碑」", await dpage.evaluate(() => !document.body.innerText.includes("三立党人碑")));
    ok("政治梁焘籍贯径正（郓州须城）", await bodyHas(dpage, "郓州须城"));
    ok("政治页已无「桂林梁焘」误系", await dpage.evaluate(() => !document.body.innerText.includes("桂林梁焘")));
    await dpage.goto(BASE + "/pages/figures.html", { waitUntil: "networkidle" });
    ok("人物黄天荡口径径正（兵号十万/四十八日）", await bodyHas(dpage, "兵号十万", "四十八日", "不敢复渡江"));
    ok("人物页已无「百计突围不得」", await dpage.evaluate(() => !document.body.innerText.includes("百计突围不得")));
    await dpage.goto(BASE + "/pages/arts.html", { waitUntil: "networkidle" });
    ok("艺术王希孟挂蔡京跋出处", await bodyHas(dpage, "希孟年十八岁"));
    ok("艺术汝窑口径径正（贡御仅约二十年）", await bodyHas(dpage, "贡御仅约二十年"));
    ok("艺术页已无「十八年窑事」", await dpage.evaluate(() => !document.body.innerText.includes("十八年窑事")));
    await dpage.goto(BASE + "/pages/culture.html", { waitUntil: "networkidle" });
    ok("文化陆游口径径正（八十五卷九千三百余首）", await bodyHas(dpage, "八十五卷存诗九千三百余首"));
    ok("文化通鉴注家降格（注者纷纷）", await bodyHas(dpage, "注者纷纷"));
    ok("文化页已无「注家百余家」", await dpage.evaluate(() => !document.body.innerText.includes("注家百余家")));
    await dctx.close();

    /* ---------- 移动视口：11 页遍历 + 菜单开合 ---------- */
    console.log("移动 390×844 · 11 页遍历:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    for (const u of PAGES) {
      const resp = await gotoRetry(mpage, BASE + "/" + u);
      ok("移动页面可达 " + u, resp && resp.ok(), resp ? "HTTP " + resp.status() : "goto 失败");
      /* 移动端横向溢出已由 html{overflow-x:clip} 修复（第 3 轮）。注意 Chromium
         对 clip 元素的 scrollWidth 仍报布局溢出值，故改功能断言：横向不可滚动 */
      const canScrollX = await mpage.evaluate(() => {
        window.scrollTo(500, 0);
        const x = window.scrollX;
        window.scrollTo(0, 0);
        return x;
      });
      ok("移动横向不可滚动 " + u, canScrollX === 0, "scrollX=" + canScrollX);
      const badEls = await elementOverflow(mpage);
      ok("移动元素级无越界 " + u, badEls.length === 0, badEls.slice(0, 5).join(","));
    }
    await mpage.goto(BASE + "/index.html", { waitUntil: "networkidle" });
    await mpage.evaluate(() => window.scrollTo(0, 600));
    await mpage.waitForTimeout(200);
    ok("sticky 页眉在 overflow-x:clip 下仍吸附（top=0）",
      await mpage.evaluate(() => Math.abs(document.querySelector(".site-header").getBoundingClientRect().top) <= 1));
    await mpage.evaluate(() => window.scrollTo(0, 0));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-index.png") });
    await mpage.locator(".nav-toggle").click();
    await mpage.waitForTimeout(250);
    ok("移动菜单可展开（nav.open + aria-expanded）",
      await mpage.evaluate(() => {
        const nav = document.querySelector(".site-nav"), t = document.querySelector(".nav-toggle");
        return nav.classList.contains("open") && t.getAttribute("aria-expanded") === "true";
      }));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-index-nav.png") });
    await mpage.locator(".nav-toggle").click();
    ok("移动菜单可收起", await mpage.evaluate(() => !document.querySelector(".site-nav").classList.contains("open")));

    await mpage.goto(BASE + "/pages/politics.html", { waitUntil: "networkidle" });
    await mpage.locator("#qingli").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    ok("移动端 #qingli 表格在位（十事表）", await mpage.locator("#qingli table.doc tbody tr").count() === 10);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-politics-qingli.png") });

    await mpage.goto(BASE + "/pages/culture.html", { waitUntil: "networkidle" });
    await mpage.locator("#shuyuan").scrollIntoViewIfNeeded();
    await mpage.waitForTimeout(300);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-culture-shuyuan.png") });

    await mpage.goto(BASE + "/pages/timeline.html", { waitUntil: "networkidle" });
    await mpage.locator(".tl-btn[data-filter='tech']").click();
    await mpage.waitForTimeout(200);
    ok("移动端科技筛选可用", await mpage.evaluate(() =>
      Array.from(document.querySelectorAll(".tl-item")).some(i => !i.classList.contains("hidden") && i.classList.contains("c-tech"))));
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-timeline.png") });

    await mpage.goto(BASE + "/pages/figures.html", { waitUntil: "networkidle" });
    await mpage.screenshot({ path: path.join(SHOT_DIR, "mobile-figures.png") });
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
