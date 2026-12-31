/* ==========================================================================
   scripts/browser-regression.cjs —— 浏览器级回归（第 3 轮引入，仿 sui-dynasty 惯例）
   playwright-core + 缓存 chromium headless shell；自启本地 HTTP 服务，用后即停。

   运行（均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules
     node scripts/browser-regression.cjs
   可选环境变量：PW_PORT（默认 8101）、PW_CORE、CHROME_PATH。

   覆盖：
     · 桌面 1280×900 + 移动 390×844 双视口遍历全部 14 页（index + 13 pages）；
     · 断言控制台/页面错误 0（外部字体网络噪声除外）；
     · 断言无横向溢出（scrollWidth − clientWidth ≤ 1px）；
     · 第 3 轮重点：politics 票拟/批红流程·司礼监与内书堂·阁臣更替表·厂卫编制、
       emperors 十六帝「葬·」小字与十三陵对应、六时段筛选器、
       diplomacy 宝船尺度争议限定语、military 蓟镇《明史》引文；
      · 第 4 轮重点：politics 晚明党争专节（东林书院/五党表/三案/乙丑丙寅诏狱/逆案顺案）、
        economy 白银流入数据表（渠道数额与出处）、emperors 代宗卡谥号庙号校订；
      · 第 5 轮重点：fall 党争/白银卡互链（politics#dangzheng / economy#baiyin）、
        emperors 建文帝下落之谜附节（两说并列）、politics 内书堂三说决谳（实录卷次）、
        economy 白银表国内银矿对照行；
      · 第 6 轮重点：fall 复社收束节 #fushe（建社两说/复社案/抗清/顺治九年取缔＋双向互链）、
        timeline 土木/一条鞭法/甲申三条目挂《明史》原文（tl-src）、
        economy 月港行直核《东西洋考·饷税考》（删旧「年均百万两」转引口径）、
        politics 党争节末反向互链 fall#fushe；
      · 第 6 轮回归工程：fullPage 基线截图（reduced-motion 模拟，ming-d-*-full.png）；
        元素特写先偏移出 sticky 导航再截图（elemShot）；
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

/* 其余页面（遍历查错与溢出用；economy 第 4 轮起有专属断言块，移出遍历） */
const SWEEP = [
  "pages/history.html", "pages/timeline.html", "pages/fall.html",
  "pages/culture.html", "pages/science.html",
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
  /* 硬超时保险：任何异常都确保服务与浏览器退出（第 6 轮：fullPage 基线纳入后放宽至 480s） */
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { server.kill("SIGKILL"); } catch (e) {}
    process.exit(2);
  }, 480000);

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
    /* 元素特写：先把元素顶边移到 sticky 导航（--nav-h，64px）之下，避免导航遮顶（第 6 轮） */
    async function elemShot(page, locator, name) {
      await locator.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      try {
        const box = await locator.boundingBox();
        if (box) {
          const navH = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 64);
          if (box.y < navH + 12) {
            await page.evaluate(dy => window.scrollBy(0, dy), -(navH + 12 - box.y));
            await page.waitForTimeout(250);
          }
        }
      } catch (e) { /* 偏移失败不阻塞截图 */ }
      await locator.screenshot({ path: path.join(SHOT_DIR, name) });
    }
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
      ok("小节标题 9 个（.prose h3：第3轮4个 + 第4轮党争5个）", (await page.locator(".prose h3").count()) === 9,
        "got " + (await page.locator(".prose h3").count()));
      const h3s = await page.locator(".prose h3").allTextContents();
      ok("四标题+党争五标题齐：票拟批红/司礼监内书堂/阁臣更替/厂卫编制/东林书院/五党/三案/诏狱/逆案顺案",
        h3s.some(t => t.includes("票拟与批红")) && h3s.some(t => t.includes("司礼监与内书堂")) &&
        h3s.some(t => t.includes("阁臣的更替")) && h3s.some(t => t.includes("厂卫的编制")) &&
        h3s.some(t => t.includes("东林书院")) && h3s.some(t => t.includes("五党")) &&
        h3s.some(t => t.includes("三案")) && h3s.some(t => t.includes("诏狱")) &&
        h3s.some(t => t.includes("逆案、顺案")), h3s.join("|"));
      const txt = await bodyText(page);
      ok("含《明史·职官志序》「内阁之拟票，不得不决于内监之批红」", txt.includes("内阁之拟票，不得不决于内监之批红"));
      ok("含「三杨」与「政归内阁」", txt.includes("三杨") && txt.includes("政归内阁"));
      ok("含「部权尽归内阁」", txt.includes("部权尽归内阁"));
      ok("含「非进士不入翰林，非翰林不入内阁」", txt.includes("非进士不入翰林，非翰林不入内阁"));
      ok("含「太阿倒握，威福下移」", txt.includes("太阿倒握，威福下移"));
      ok("含六科封驳「诏旨必由六科」", txt.includes("诏旨必由六科"));
      /* 第 5 轮：内书堂三说决谳（旧断言「宣德四年即1429年并存异说」已被新文本取代） */
      ok("内书堂三说：职官志宣德四年原文＋明会要宣德元年＋菽园杂记正统说",
        txt.includes("宣德四年，特设内书堂") && txt.includes("宣德元年七月，始立内书堂") &&
        txt.includes("菽园杂记") && txt.includes("三说并非互斥"));
      ok("内书堂教习次第：刘翀首、陈山继（《明宣宗实录》卷一九、卷五九）",
        txt.includes("刘翀") && txt.includes("《明宣宗实录》卷一九、卷五九"));
      ok("三厂系年：永乐十八年/成化十三年/正德三年",
        txt.includes("永乐十八年（1420）") && txt.includes("成化十三年（1477）") && txt.includes("正德三年（1508）"));
      ok("锦衣卫「刻印畀之」与刑法志「不丽於法」", txt.includes("刻印畀之") && txt.includes("不丽於法"));
      /* ---- 第 4 轮：晚明党争专节 ---- */
      ok("东林党之名出处：《明史·孙丕扬传》「南北言官群击李三才」句", txt.includes("南北言官群击李三才、王元翰，连及里居顾宪成"));
      ok("五党《明史》引文「务以攻东林排异己为事」", txt.includes("务以攻东林排异己为事"));
      ok("东林书院：杨时讲学遗址 + 万历三十二年重建 + 顾宪成名联",
        txt.includes("杨时") && txt.includes("万历三十二年（1604）") && txt.includes("风声雨声读书声声声入耳"));
      ok("国本之争：太后「尔亦都人子！」", txt.includes("尔亦都人子"));
      ok("梃击案：王之采「梃击之案自是起」", txt.includes("王之采") && txt.includes("梃击之案自是起"));
      ok("三案与《三朝要典》：「东林党一时间元气大伤」", txt.includes("三朝要典") && txt.includes("东林党一时间元气大伤"));
      ok("诏狱：六君子/后七君子/五人之墓/「东林杀我」",
        txt.includes("东林六君子") && txt.includes("后七君子") && txt.includes("五人之墓") && txt.includes("东林杀我"));
      ok("逆案：「此皆奸党颂疏，可案名悉入」+ 二百六十余人", txt.includes("此皆奸党颂疏，可案名悉入") && txt.includes("二百六十余人"));
      ok("翻案：《明史》「国亡乃止」+ 阮大铖/马士英/「逆案无得滥雪」",
        txt.includes("国亡乃止") && txt.includes("阮大铖") && txt.includes("马士英") && txt.includes("逆案无得滥雪"));
      ok("顺案：「彼攻逆案，吾作顺案相对耳」+ 光时亨/龚鼎孳/周钟",
        txt.includes("彼攻逆案，吾作顺案相对耳") && txt.includes("光时亨") && txt.includes("龚鼎孳") && txt.includes("周钟"));
      ok("表格 3 张（阁臣更替 + 官制概览 + 五党）", (await page.locator("table.ming").count()) === 3);
      const wudang = page.locator("table.ming").nth(2);
      ok("五党表 5 行（浙齐楚宣昆）", (await wudang.locator("tbody tr").count()) === 5,
        "got " + (await wudang.locator("tbody tr").count()));
      const wTxt = await wudang.textContent();
      ok("五党表含 沈一贯/亓诗教/官应震/汤宾尹/顾天峻",
        ["沈一贯", "亓诗教", "官应震", "汤宾尹", "顾天峻"].every(k => wTxt.includes(k)));
      await elemShot(page, wudang, "ming-d-politics-wudang.png");
      const gechen = page.locator("table.ming").nth(0); /* 其一节的阁臣更替表（官制概览表在其后） */
      ok("阁臣更替表 7 行", (await gechen.locator("tbody tr").count()) === 7,
        "got " + (await gechen.locator("tbody tr").count()));
      const gTxt = await gechen.textContent();
      ok("阁臣表含 解缙/李贤/严嵩/张居正/魏忠贤/枚卜",
        ["解缙", "李贤", "严嵩", "张居正", "魏忠贤", "枚卜"].every(k => gTxt.includes(k)));
      ok("桌面政治页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-d-politics.png");
      await elemShot(page, gechen, "ming-d-politics-gechen.png");
      /* 第 5 轮：党争专节锚点（fall 页互链目标） */
      ok("党争专节锚点 #dangzheng 存在", (await page.locator("#dangzheng").count()) === 1);
      await page.goto(BASE + "/pages/politics.html#dangzheng");
      await page.waitForTimeout(500);
      ok("锚点跳转 #dangzheng 落入视口", await page.evaluate(() => {
        const el = document.getElementById("dangzheng");
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      }));
      /* 第 6 轮：党争节末反向互链（fall 页复社节） */
      ok("党争专节末互链 fall.html#fushe（复社终章）", (await page.locator('a[href="fall.html#fushe"]').count()) === 1);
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
      /* 第 4 轮：代宗卡谥号庙号校订（成化复帝号 / 弘光上庙号，不再有「迟三百年」误述） */
      const eTxt = await bodyText(page);
      ok("代宗卡：成化复帝号谥「恭仁康定景皇帝」", eTxt.includes("恭仁康定景皇帝"));
      ok("代宗卡：越百八十七年、弘光元年上庙号「代宗」", eTxt.includes("百八十七年") && eTxt.includes("弘光元年"));
      ok("代宗卡：已删除未核的「迟三百年」「谥仅一」表述", !eTxt.includes("迟三百年") && !eTxt.includes("谥仅一"));
      ok("汇总注含「天寿山唯葬十三帝」", eTxt.includes("天寿山唯葬十三帝"));
      /* 第 5 轮：建文帝下落之谜附节（两说并列，含本纪/实录/纪事本末/神宗实录原文） */
      ok("建文下落之谜附节 #jianwen 存在", (await page.locator("#jianwen").count()) === 1);
      ok("建文两说：《明史》本纪「宫中火起，帝不知所终」", eTxt.includes("宫中火起，帝不知所终"));
      ok("建文两说：自焚说（太宗实录/王鸿绪稿/朝鲜诏书）",
        eTxt.includes("明太宗实录") && eTxt.includes("王鸿绪") && eTxt.includes("阖宫自己焚燃"));
      ok("建文两说：出亡说（杨行祥案/滇黔巴蜀/度牒应文/神乐观）",
        eTxt.includes("杨行祥") && eTxt.includes("滇、黔、巴、蜀") && eTxt.includes("应文") && eTxt.includes("神乐观"));
      ok("建文两说：胡濙宣府夜对「漏下四鼓」", eTxt.includes("胡濙") && eTxt.includes("漏下四鼓"));
      ok("建文两说：张居正「国史不载此事」", eTxt.includes("国史不载此事"));
      ok("建文两说：乾隆元年追谥「恭闵惠皇帝」", eTxt.includes("恭闵惠皇帝"));
      ok("建文卡含「下落两说」锚点链接", (await page.locator('.emperor-card a[href="#jianwen"]').count()) === 1);
      const jw = page.locator("#jianwen");
      await elemShot(page, jw, "ming-d-emperors-jianwen.png");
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

    /* ---- 经济社会页：第 4 轮白银流入数据表 ---- */
    console.log("pages/economy.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/economy.html", { waitUntil: "load" });
      ok("经济页表格恰 1 张（白银流入数据表）", (await page.locator("table.ming").count()) === 1);
      const tbl = page.locator("table.ming").first();
      ok("白银表 7 行（6 渠道 + 国内银矿对照行）", (await tbl.locator("tbody tr").count()) === 7,
        "got " + (await tbl.locator("tbody tr").count()));
      const tTxt = await tbl.textContent();
      ok("表含 马尼拉大帆船/日本白银/欧洲白银/月港/双屿 渠道",
        ["马尼拉大帆船", "日本白银", "欧洲白银", "月港", "双屿"].every(k => tTxt.includes(k)));
      ok("表含大帆船数额 500万/1200万比索", tTxt.includes("500万比索") && tTxt.includes("1200万比索"));
      ok("表含日本银数额（李伯重 350—430万两 / 人行估算约8000万两）",
        tTxt.includes("350—430万两") && tTxt.includes("约8000万两"));
      /* 第 5 轮：国内银矿对照行（梁方仲/全汉昇/《天工开物》/王士性） */
      ok("国内银矿对照行：《天工开物》「不敌云南之半」+ 王士性《方舆崖略》",
        tTxt.includes("国内银矿") && tTxt.includes("不敌云南之半") && tTxt.includes("方舆崖略"));
      /* 第 6 轮：月港行直核《东西洋考》卷七《饷税考》（任务 3，下调旧转引口径） */
      ok("月港行：《东西洋考》卷七《饷税考》原始出处＋饷税递增资数（隆庆六年初征～万历四十三年减额）",
        tTxt.includes("东西洋考") && tTxt.includes("饷税考") && tTxt.includes("隆庆六年") && tTxt.includes("二万三千四百两"));
      const txt = await bodyText(page);
      ok("旧「月港年均百万两」转引口径已删（径正：查无一手出处）", !txt.includes("百万两"));
      ok("注含太仓粟/冏寺金互证与《明史·纪事本末》出处、冏寺即太仆寺",
        txt.includes("太仓粟可支十年") && txt.includes("明史·纪事本末") && txt.includes("冏寺即太仆寺"));
      ok("注含 history/fall 互链", (await page.locator('a[href="history.html"]').count()) >= 1 &&
        (await page.locator('a[href="fall.html"]').count()) >= 1);
      ok("注说明国内银矿为对照项（岁课年均约十万两 vs 外流）", txt.includes("对照项") && txt.includes("年均约十万两"));
      ok("白银节锚点 #baiyin 存在（fall 页互链目标）", (await page.locator("#baiyin").count()) === 1);
      ok("桌面经济页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-d-economy.png");
      await elemShot(page, tbl, "ming-d-economy-table.png");
      await ctx.close();
    }

    /* ---- 其余 8 页遍历 ---- */
    for (const u of SWEEP) {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/" + u, { waitUntil: "load" });
      ok("h1 渲染 " + u, (await page.locator("h1").first().textContent()).trim().length > 1);
      ok("桌面无横向溢出 " + u, (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await ctx.close();
    }

    /* ---- 衰亡与余晖页：第 6 轮复社收束节＋第 5 轮互链 ---- */
    console.log("pages/fall.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/fall.html", { waitUntil: "load" });
      ok("党争互链 politics.html#dangzheng 共 2 处（党争倾轧卡＋复社节）",
        (await page.locator('a[href="politics.html#dangzheng"]').count()) === 2,
        "got " + (await page.locator('a[href="politics.html#dangzheng"]').count()));
      ok("「白银危机」卡互链 economy.html#baiyin", (await page.locator('a[href="economy.html#baiyin"]').count()) === 1);
      const fTxt = await bodyText(page);
      ok("复社收束节 #fushe 存在", (await page.locator("#fushe").count()) === 1);
      ok("复社建社两说：《明史》崇祯元年系年＋崇祯二年尹山大会（熊开元支持）",
        fTxt.includes("崇祯元年以选贡生入都") && fTxt.includes("尹山大会") && fTxt.includes("熊开元"));
      ok("复社名义与规模：「吾以嗣东林也」/两千余人/从之者几万余人",
        fTxt.includes("吾以嗣东林也") && fTxt.includes("两千余人") && fTxt.includes("从之者几万余人"));
      ok("复社案：陆文声疏「倡复社，乱在下」＋「迁延久之」＋溥卒后「事犹未竟」",
        fTxt.includes("陆文声") && fTxt.includes("倡复社，乱在下") && fTxt.includes("迁延久之") && fTxt.includes("事犹未竟"));
      ok("抗清骨干：陈子龙/夏允彝/顾炎武/吴应箕＋「将以见先朝于地下」",
        ["陈子龙", "夏允彝", "顾炎武", "吴应箕"].every(k => fTxt.includes(k)) && fTxt.includes("将以见先朝于地下"));
      ok("顺治九年取缔（卧碑令原文）＋顺治十七年再申禁",
        fTxt.includes("顺治九年（1652）") && fTxt.includes("生员不许纠党多人") && fTxt.includes("顺治十七年") && fTxt.includes("著严行禁止"));
      ok("复社节首段互链 politics 专节", (await page.locator('#fushe a[href="politics.html#dangzheng"]').count()) === 1);
      await shot(page, "ming-d-fall.png");
      await page.goto(BASE + "/pages/fall.html#fushe");
      await page.waitForTimeout(500);
      ok("锚点跳转 #fushe 落入视口", await page.evaluate(() => {
        const el = document.getElementById("fushe");
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      }));
      const fus = page.locator("#fushe");
      await elemShot(page, fus, "ming-d-fall-fushe.png");
      await ctx.close();
    }

    /* ---- 大事年表页：第 6 轮条目挂《明史》原文 ---- */
    console.log("pages/timeline.html:");
    {
      const { ctx, page } = await newPage({ width: 1280, height: 900 });
      await page.goto(BASE + "/pages/timeline.html", { waitUntil: "load" });
      const tTxt = await bodyText(page);
      ok("土木之变条目挂《明史·于谦传》「京师，天下根本」", tTxt.includes("明史·于谦传") && tTxt.includes("京师，天下根本"));
      ok("一条鞭法条目挂《明史·食货志》「嘉靖间数行数止」", tTxt.includes("明史·食货志") && tTxt.includes("嘉靖间数行数止"));
      ok("甲申国变条目挂《明史·庄烈帝本纪》「帝崩于万岁山」", tTxt.includes("明史·庄烈帝本纪") && tTxt.includes("帝崩于万岁山"));
      ok("桌面年表页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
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
      ok("移动端政治页 9 小节标题渲染", (await page.locator(".prose h3").count()) === 9);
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

      await page.goto(BASE + "/pages/economy.html", { waitUntil: "load" });
      ok("移动端经济页无横向溢出（白银表在 .table-wrap 内滚动）", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-m-economy.png");

      await page.goto(BASE + "/pages/military.html", { waitUntil: "load" });
      ok("移动端军事页无横向溢出", (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      await shot(page, "ming-m-military.png");

      for (const u of SWEEP) {
        await page.goto(BASE + "/" + u, { waitUntil: "load" });
        ok("移动端无横向溢出 " + u, (await overflowPx(page)) <= 1, "overflow=" + (await overflowPx(page)) + "px");
      }
      await ctx.close();
    }

    /* ================= 第 6 轮回归工程：fullPage 基线截图 =================
       reduced-motion 模拟：.reveal 元素免 IntersectionObserver 即全可见，
       截图确定性强，可作后续轮次像素对比基线（ming-d-*-full.png）。 */
    console.log("fullPage 基线（桌面 1280 宽，reduced-motion）：");
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
      const page = await ctx.newPage();
      page.setDefaultNavigationTimeout(30000);
      const FULL = [
        ["../index.html", "ming-d-home-full.png"],
        ["pages/history.html", "ming-d-history-full.png"],
        ["pages/emperors.html", "ming-d-emperors-full.png"],
        ["pages/timeline.html", "ming-d-timeline-full.png"],
        ["pages/fall.html", "ming-d-fall-full.png"],
        ["pages/politics.html", "ming-d-politics-full.png"],
        ["pages/military.html", "ming-d-military-full.png"],
        ["pages/economy.html", "ming-d-economy-full.png"],
        ["pages/culture.html", "ming-d-culture-full.png"],
        ["pages/science.html", "ming-d-science-full.png"],
        ["pages/architecture.html", "ming-d-architecture-full.png"],
        ["pages/society.html", "ming-d-society-full.png"],
        ["pages/diplomacy.html", "ming-d-diplomacy-full.png"],
        ["pages/world.html", "ming-d-world-full.png"]
      ];
      for (const [u, name] of FULL) {
        await page.goto(BASE + "/" + u, { waitUntil: "load" });
        await page.waitForTimeout(350);
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: true });
        ok("fullPage 截图 " + name + "（页高 " + h + "px）",
          fs.existsSync(path.join(SHOT_DIR, name)) && h > 900);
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
