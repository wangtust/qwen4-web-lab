/* ==========================================================================
   scripts/browser-regression.cjs — 浏览器级回归（playwright-core + 缓存 chromium）
   运行（需以下环境，均为本机既有资源，不写入仓库）：
     export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
     export NODE_PATH=/tmp/opencode/node_modules
     node scripts/browser-regression.cjs
   playwright-core 解析顺序：NODE_PATH → /tmp/opencode/node_modules →
   /tmp/opencode/shot/node_modules；浏览器用 ~/.cache/ms-playwright 的
   chromium headless shell（1260），失败时回退显式 executablePath。

   覆盖（第 3 轮起，供后续轮次复跑；第 4 轮扩充，见 ★ 标记）：
     · 自启双实例（测毕自停）：无 token 8110 口（--interval 0.5 短采样）
       + 带 token 8111 口；PYTHONPATH=/tmp/opencode/pylibs 提供 psutil；
     · HTTP 层：/api/stats 形状与本机事实（255 核、pernic 含 bond0/lo，
       pernic 含 errin/errout/dropin/dropout 累计计数——另起 psutil 子进程
       独立核对网卡集合与计数器单调性）、
       ?nic= 过滤与同帧一致性、未知 nic 404（含中文参数
       状态行安全）、token 实例 401/200 全路径；
     · ★ API 返回全部分区：另起 python3 子进程用 psutil 独立计数/排序，
       与 API 返回逐一对比（验证「全部」而非截断前 4）；
     · ★ 进程列表 processes：count/top_cpu/top_mem 形状、降序、字段类型、
       条目数 ≤8；浏览器层行数与同帧 API 交叉核对（含页内 fmtBytes）；
     · 桌面 1280×900 与移动 390×844 双视口：控制台/页面错误 0（零容忍）、
       无横向溢出、连接状态、KPI 格式与来源核对、CPU/内存/磁盘/网络/GPU
       五卡片渲染（含按颜色计数的曲线像素证据）；
     · ★ 磁盘「展开全部」：本机恰 4 分区、按钮不触发（r3 径拒理由），
       按 r3 报告 §五.1 方案 page.route 拦截 /api/stats 注入 6 分区合成帧，
       验证默认前 4 不变、按钮出现/展开/收起、根分区 KPI 取「/」；
     · 时间轴曲线推进：--interval 0.5 下跑数周期，断言历史点数增长、
       时间戳前进、全部落在 5 分钟窗内、画布像素随时间变化；
     · 网卡下拉：选项数 = pernic+1，bond0/lo 切换后 KPI 与逐网卡口径
       一致（用页内 fmtBytes 交叉核对）、切回聚合恢复、每网卡历史积累；
     · ★ 网卡明细表：行数 = pernic 网卡数、列数 7、行序 = 累计流量降序
       （同帧 lastData 独立推导）、bond0 累计值与 fmtBytes 交叉、丢包/错误
       单元格 = dropin+dropout / errin+errout 且 >0 时 warn 高亮（数量与
       同帧推导一致）；route 拦截注入合成网卡验证 escHtml（标签名按字面
       文本渲染、无 img 注入、onerror 未触发）与 warn 显示；移动 390px
       卡片内横向滚动（overflow-x:auto）不撑破页面；
     · 255 核热力图：_heatGeom 实际布局自洽（不溢出不缺格）、像素覆盖、
       桌面/移动格子尺寸差异、390px 可读性（cw≥10 且 ch≥12）、
       setViewportSize 改宽后列数自适应（resize 重绘）；
     · token 页面：URL 带 token → 连接成功（API 透传端到端）、API_URL
       构造正确；无 token / 错 token → 401；
     · 截图按实验室惯例存 research/shots/（<名称>-<desktop|mobile>.png）。
   结束时确保关闭两实例服务与浏览器、清理 __pycache__、无残留进程。
   ========================================================================== */
const path = require("path");
const fs = require("fs");
const os = require("os");
const { spawn, spawnSync } = require("child_process");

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
const SHOT_DIR = path.join(ROOT, "research", "shots");
const PYLIBS = "/tmp/opencode/pylibs";           // psutil 所在位置（README 依赖节）
const PORT_A = Number(process.env.SM_PORT_A || 8110);  // 无 token 实例（短采样）
const PORT_B = Number(process.env.SM_PORT_B || 8111);  // 带 token 实例
const TOKEN = "sm0k3t";
const BASE_A = "http://127.0.0.1:" + PORT_A;
const BASE_B = "http://127.0.0.1:" + PORT_B;

/* 本机事实（2026-12 实测，psutil 7.2.2）：255 逻辑核、11 网卡含 bond0/lo */
const EXPECT_CORES = 255;

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}

/* ---------- 双实例服务管理 ---------- */
function spawnServer(port, extraArgs, tag) {
  const log = fs.createWriteStream(`/tmp/opencode/sm-server-${tag}-${port}.log`);
  const child = spawn(
    "python3",
    ["server.py", "--host", "127.0.0.1", "--port", String(port), ...extraArgs],
    { cwd: ROOT, env: { ...process.env, PYTHONPATH: PYLIBS }, stdio: ["ignore", "pipe", "pipe"] }
  );
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  child.on("exit", (code) => { if (code !== 0 && code !== null) console.error(`  !! 服务 ${tag}(${port}) 异常退出 code=${code}，见 /tmp/opencode/sm-server-${tag}-${port}.log`); });
  return child;
}

async function waitForApi(base, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const res = await fetch(base + "/api/stats");
      if (res.ok) return await res.json();
    } catch (e) { /* 重试 */ }
    await new Promise(r => setTimeout(r, 250));
  }
  return null;
}

/* 画布像素统计：不透明像素占比 + 指定颜色（曲线主色）像素计数 */
function canvasProbeScript(color) {
  return `(() => {
    const c = document.querySelector(${JSON.stringify(color.sel)});
    if (!c) return null;
    const ctx = c.getContext("2d");
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let painted = 0, colored = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 0) painted++;
      ${color.rgb ? `if (d[i + 3] > 200 && Math.abs(d[i] - ${color.rgb[0]}) <= ${color.tol} && Math.abs(d[i + 1] - ${color.rgb[1]}) <= ${color.tol} && Math.abs(d[i + 2] - ${color.rgb[2]}) <= ${color.tol}) colored++;` : ""}
    }
    return { painted, colored, total: c.width * c.height, ratio: painted / (c.width * c.height) };
  })()`;
}

(async () => {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const srvA = spawnServer(PORT_A, ["--interval", "0.5"], "notoken");
  const srvB = spawnServer(PORT_B, ["--token", TOKEN, "--interval", "1"], "token");
  /* 硬超时保险：任何异常都确保服务与浏览器退出 */
  const guard = setTimeout(() => {
    console.error("TIMEOUT: 强制退出");
    try { srvA.kill("SIGKILL"); srvB.kill("SIGKILL"); } catch (e) { /* ignore */ }
    process.exit(2);
  }, 300000);

  let browser = null;
  const errors = [];      // 站点 JS/控制台错误（硬性 0；本站无外部资源）
  /* 负路径预留：阶段 4 会故意主 frame 导航到 401 页面（无 token/错 token），
     Chromium 会对每次这样的导航记一条 "status of 401" 控制台消息——这是
     预期行为而非站点缺陷（401 错误页为自包含 HTML，无任何子资源），
     按次数放行；多出的 401 记录仍会计入 errors。 */
  let expect401Nav = 0;
  try {
    /* ================= 阶段 0：服务就绪 ================= */
    console.log("阶段 0 · 双实例服务:");
    const statsA0 = await waitForApi(BASE_A, 15000);
    ok("无 token 实例就绪（端口 " + PORT_A + "，interval 0.5）", !!statsA0);
    /* token 实例的 /api/stats 需带 token，用根路径探测就绪 */
    let readyB = false;
    {
      const t0 = Date.now();
      while (Date.now() - t0 < 15000) {
        try {
          const res = await fetch(BASE_B + "/?token=" + TOKEN);
          if (res.status === 200) { readyB = true; break; }
        } catch (e) { /* 重试 */ }
        await new Promise(r => setTimeout(r, 250));
      }
    }
    ok("带 token 实例就绪（端口 " + PORT_B + "）", readyB);
    if (!statsA0 || !readyB) throw new Error("服务未就绪，后续阶段跳过");

    /* ================= 阶段 1：HTTP 层（无浏览器） ================= */
    console.log("阶段 1 · HTTP 层（无 token 实例）:");
    let resp = await fetch(BASE_A + "/");
    let html = await resp.text();
    ok("GET / → 200 且含标题「系统资源监控」", resp.status === 200 && html.includes("系统资源监控"), "HTTP " + resp.status);
    ok("GET /app.js → 200", (await fetch(BASE_A + "/app.js")).status === 200);
    ok("GET /style.css → 200", (await fetch(BASE_A + "/style.css")).status === 200);
    ok("HEAD /api/stats → 200", (await fetch(BASE_A + "/api/stats", { method: "HEAD" })).status === 200);

    const stats = statsA0;
    ok("/api/stats 顶层字段齐全（host/cpu/mem/disk/net/gpu/processes）",
      ["host", "cpu", "mem", "disk", "net", "gpu", "processes"].every(k => k in stats));
    ok("host.cpu_count 与 per_core 长度自洽（" + stats.cpu.per_core.length + "）",
      stats.host.cpu_count === stats.cpu.per_core.length);
    ok("逻辑核数 = " + EXPECT_CORES + "（本机实测）", stats.cpu.per_core.length === EXPECT_CORES,
      "got " + stats.cpu.per_core.length);
    const nicNames = stats.net.pernic.map(x => x.name);
    ok("pernic 含 bond0 与 lo（本机实测 " + nicNames.length + " 网卡）",
      nicNames.includes("bond0") && nicNames.includes("lo"), nicNames.join(","));
    ok("分区条目形状完整（mount/device/fstype/total>0/percent）",
      stats.disk.partitions.length >= 1
      && stats.disk.partitions.every(p =>
        p.mount && p.device && p.fstype != null && p.total > 0 && typeof p.percent === "number"),
      "n=" + stats.disk.partitions.length);
    /* ★ 独立来源核对「API 返回全部分区」：另起 python3 子进程直接 psutil 计数,
       不经过被测服务的 HTTP 层;同时验证挂载点顺序 = 容量降序 */
    const pyParts = spawnSync("python3", ["-c",
      "import json, psutil\n" +
      "out = []\n" +
      "for p in psutil.disk_partitions(all=False):\n" +
      "    try: u = psutil.disk_usage(p.mountpoint)\n" +
      "    except OSError: continue\n" +
      "    if u.total > 0: out.append({'mount': p.mountpoint, 'total': u.total})\n" +
      "out.sort(key=lambda x: -x['total'])\n" +
      "print(json.dumps(out))"],
      { encoding: "utf8", env: { ...process.env, PYTHONPATH: PYLIBS }, timeout: 15000 });
    let pyMounts = null;
    try { pyMounts = JSON.parse(pyParts.stdout).map(x => x.mount); } catch (e) { /* 解析失败按失败断言处理 */ }
    ok("★ API 分区数 = psutil 独立计数（返回全部而非截断前 4）",
      pyMounts !== null && pyMounts.length === stats.disk.partitions.length,
      "psutil=" + (pyMounts ? pyMounts.length : "ERR") + " api=" + stats.disk.partitions.length);
    ok("★ API 分区顺序与 psutil 容量降序一致（" + (pyMounts || []).join(",") + "）",
      pyMounts !== null && JSON.stringify(pyMounts) === JSON.stringify(stats.disk.partitions.map(p => p.mount)));
    /* ★ 网卡明细数据源核对:另起 python3 子进程独立读 pernic(不经被测 HTTP 层)。
       累计计数器单调增——API 帧(statsA0)先于独立帧采集,故每网卡六项计数应 API ≤ 独立 */
    const pyNic = spawnSync("python3", ["-c",
      "import json, psutil\n" +
      "out = {}\n" +
      "for name, c in (psutil.net_io_counters(pernic=True) or {}).items():\n" +
      "    out[name] = [c.bytes_recv, c.bytes_sent, c.errin, c.errout, c.dropin, c.dropout]\n" +
      "print(json.dumps(out))"],
      { encoding: "utf8", env: { ...process.env, PYTHONPATH: PYLIBS }, timeout: 15000 });
    let pyNicMap = null;
    try { pyNicMap = JSON.parse(pyNic.stdout); } catch (e) { /* 解析失败按失败断言处理 */ }
    ok("★ pernic 条目形状完整（含 errin/errout/dropin/dropout,均为非负整数）",
      stats.net.pernic.length > 0 && stats.net.pernic.every(p =>
        typeof p.name === "string"
        && typeof p.rx_bps === "number" && p.rx_bps >= 0
        && typeof p.tx_bps === "number" && p.tx_bps >= 0
        && ["rx_total", "tx_total", "errin", "errout", "dropin", "dropout"]
          .every(k => Number.isInteger(p[k]) && p[k] >= 0)),
      "n=" + stats.net.pernic.length);
    ok("★ pernic 网卡集合 = psutil 独立读取（" + (pyNicMap ? Object.keys(pyNicMap).length : "ERR") + " 网卡）",
      pyNicMap !== null && JSON.stringify([...nicNames].sort()) === JSON.stringify(Object.keys(pyNicMap).sort()),
      "api=" + nicNames.length + " py=" + (pyNicMap ? Object.keys(pyNicMap).length : "ERR"));
    ok("★ pernic 累计计数器单调（API 帧 ≤ 独立帧:rx/tx 字节与 err/drop 六项）",
      pyNicMap !== null && stats.net.pernic.every(p => {
        const q = pyNicMap[p.name];
        return q && p.rx_total <= q[0] && p.tx_total <= q[1]
          && p.errin <= q[2] && p.errout <= q[3] && p.dropin <= q[4] && p.dropout <= q[5];
      }));
    ok("聚合口径帧 net.nic === null", stats.net.nic === null, String(stats.net.nic));
    ok("interval 参数透传（0.5）", stats.interval === 0.5, String(stats.interval));

    console.log("阶段 1 · HTTP 层（★ 进程列表 processes）:");
    /* 进程线程启动后约 1s 才出首帧（预热 + 短窗口差分）;就绪前 count=0,轮询等待 */
    let statsP = stats;
    for (let i = 0; i < 40 && !(statsP.processes && statsP.processes.count > 0); i++) {
      await new Promise(r => setTimeout(r, 250));
      statsP = await fetch(BASE_A + "/api/stats").then(r => r.json());
    }
    const pr = statsP.processes || {};
    const prAll = [...(pr.top_cpu || []), ...(pr.top_mem || [])];
    ok("★ processes.count > 0（本机实测数千进程,现 " + pr.count + "）", pr.count > 0, String(pr.count));
    ok("★ top_cpu/top_mem 各 1..8 条且非空",
      (pr.top_cpu || []).length >= 1 && (pr.top_cpu || []).length <= 8
      && (pr.top_mem || []).length >= 1 && (pr.top_mem || []).length <= 8,
      "cpu=" + (pr.top_cpu || []).length + " mem=" + (pr.top_mem || []).length);
    ok("★ 进程条目字段齐全（pid>0/name/user/cpu≥0/rss≥0）",
      prAll.length > 0 && prAll.every(r =>
        Number.isInteger(r.pid) && r.pid > 0
        && typeof r.name === "string" && r.name.length > 0
        && typeof r.user === "string"
        && typeof r.cpu === "number" && r.cpu >= 0
        && Number.isInteger(r.rss) && r.rss >= 0));
    ok("★ top_cpu 按 cpu 降序、top_mem 按 rss 降序（同值 pid 升序稳定）",
      (pr.top_cpu || []).every((r, i, a) => i === 0 || a[i - 1].cpu >= r.cpu)
      && (pr.top_mem || []).every((r, i, a) => i === 0 || a[i - 1].rss >= r.rss));

    console.log("阶段 1 · HTTP 层（?nic= 查询参数）:");
    const b0 = await fetch(BASE_A + "/api/stats?nic=bond0").then(r => r.json());
    const b0ref = b0.net.pernic.find(x => x.name === "bond0");
    ok("?nic=bond0 → 200 且 net.nic 标明口径", b0.net.nic === "bond0");
    ok("bond0 帧 rx/tx 四字段与同帧 pernic 明细一致",
      b0.net.rx_total === b0ref.rx_total && b0.net.tx_total === b0ref.tx_total
      && b0.net.rx_bps === b0ref.rx_bps && b0.net.tx_bps === b0ref.tx_bps);
    ok("?nic= 下 pernic 仍保留全部网卡（" + b0.net.pernic.length + "）",
      b0.net.pernic.length === nicNames.length);
    const r404a = await fetch(BASE_A + "/api/stats?nic=nope999");
    ok("未知网卡 ?nic=nope999 → 404", r404a.status === 404, "HTTP " + r404a.status);
    const r404b = await fetch(BASE_A + "/api/stats?nic=" + encodeURIComponent("联网"));
    ok("中文网卡参数 → 404（状态行 latin-1 安全，不崩溃）", r404b.status === 404, "HTTP " + r404b.status);
    ok("404 后服务仍正常（GET /api/stats → 200）", (await fetch(BASE_A + "/api/stats")).status === 200);

    console.log("阶段 1 · HTTP 层（带 token 实例）:");
    resp = await fetch(BASE_B + "/");
    const body401 = await resp.text();
    ok("无 token GET / → 401（响应体非空）", resp.status === 401 && body401.length > 0, "HTTP " + resp.status);
    ok("无 token GET /api/stats → 401", (await fetch(BASE_B + "/api/stats")).status === 401);
    ok("无 token HEAD / → 401", (await fetch(BASE_B + "/", { method: "HEAD" })).status === 401);
    ok("错 token GET / → 401", (await fetch(BASE_B + "/?token=wrong")).status === 401);
    ok("错 token GET /api/stats → 401", (await fetch(BASE_B + "/api/stats?token=wrong")).status === 401);
    ok("对 token GET / → 200", (await fetch(BASE_B + "/?token=" + TOKEN)).status === 200);
    const bStats = await fetch(BASE_B + "/api/stats?token=" + TOKEN).then(r => r.json());
    ok("对 token GET /api/stats → 200 且结构完整", bStats.cpu && Array.isArray(bStats.net.pernic));
    ok("对 token GET /app.js → 200（静态文件同样过鉴权）",
      (await fetch(BASE_B + "/app.js?token=" + TOKEN)).status === 200);
    ok("对 token HEAD /api/stats → 200",
      (await fetch(BASE_B + "/api/stats?token=" + TOKEN, { method: "HEAD" })).status === 200);
    const setCookie = (await fetch(BASE_B + "/?token=" + TOKEN)).headers.get("set-cookie") || "";
    ok("对 token 响应下发 sm_token 会话 cookie（HttpOnly）",
      /sm_token=/.test(setCookie) && /HttpOnly/.test(setCookie), setCookie.slice(0, 60));
    ok("cookie 可访问 /style.css（浏览器子资源场景）",
      (await fetch(BASE_B + "/style.css", { headers: { Cookie: "sm_token=" + TOKEN } })).status === 200);
    ok("错 cookie → 401",
      (await fetch(BASE_B + "/style.css", { headers: { Cookie: "sm_token=wrong" } })).status === 401);
    ok("无查询 token 但带有效 cookie → 200（cookie 全路径鉴权）",
      (await fetch(BASE_B + "/", { headers: { Cookie: "sm_token=" + TOKEN } })).status === 200);

    /* ================= 阶段 2：浏览器 · 桌面 1280×900 ================= */
    console.log("阶段 2 · 浏览器桌面 1280×900:");
    browser = await chromium.launch({ args: ["--no-sandbox"] }).catch(async (e) => {
      const exe = path.join(os.homedir(), ".cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell");
      if (fs.existsSync(exe)) return chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
      throw e;
    });

    async function newPage(viewport) {
      const ctx = await browser.newContext({ viewport });
      const page = await ctx.newPage();
      page.setDefaultTimeout(8000); /* 断言失败快速失败，不拖满 30s */
      page.on("console", m => {
        if (m.type() !== "error") return;
        const txt = m.text().slice(0, 160);
        if (expect401Nav > 0 && txt.includes("status of 401")) { expect401Nav--; return; }
        const loc = m.location() || {};
        errors.push(page.url() + " :: " + txt + " @" + (loc.url || "?"));
      });
      page.on("pageerror", e => errors.push(page.url() + " :: PAGEERROR " + e.message));
      return { ctx, page };
    }
    /* 横向溢出检查：返回最大溢出像素（≤1 视为通过） */
    async function overflowPx(page) {
      return await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
    }
    async function waitConnected(page, base, qs) {
      const resp = await page.goto(base + (qs || ""), { waitUntil: "domcontentloaded", timeout: 20000 });
      await page.waitForFunction(
        () => { const el = document.getElementById("statusText"); return el && el.textContent === "已连接"; },
        { timeout: 15000 }
      ).catch(() => { /* 由后续断言报失败 */ });
      return resp;
    }
    /* 网卡切换后 KPI 与逐网卡口径交叉核对（用页内 fmtBytes 保证格式一致） */
    async function nicKpiCheck(page, nicName) {
      return await page.evaluate((name) => {
        const nic = lastData.net.pernic.find(x => x.name === name);
        if (!nic) return { err: "lastData 无该网卡" };
        const fmt = window.fmtBytes || fmtBytes;
        return {
          rxOk: document.getElementById("netRx").textContent === fmt(nic.rx_bps) + "/s",
          txOk: document.getElementById("netTx").textContent === fmt(nic.tx_bps) + "/s",
          totOk: document.getElementById("netTotals").textContent ===
            fmt(nic.rx_total) + " / " + fmt(nic.tx_total),
        };
      }, nicName);
    }

    const { ctx: dctx, page: dpage } = await newPage({ width: 1280, height: 900 });
    await waitConnected(dpage, BASE_A + "/");
    ok("页面可达且状态「已连接」", (await dpage.locator("#statusText").textContent()) === "已连接");
    ok("状态点为 ok 样式", (await dpage.locator("#statusDot").getAttribute("class")) === "dot ok");
    ok("<html lang=zh-CN> 与 viewport meta 在位", await dpage.evaluate(() =>
      document.documentElement.lang === "zh-CN"
      && !!document.querySelector('meta[name="viewport"][content*="width=device-width"]')));
    const hostInfo = await dpage.locator("#hostInfo").textContent();
    ok("顶栏主机信息含 hostname 与核数", hostInfo.includes(stats.host.hostname) && hostInfo.includes(stats.host.cpu_count + " 核"), hostInfo.slice(0, 80));
    ok("页脚刷新间隔跟随 --interval（0.5 秒）", (await dpage.locator("#footNote").textContent()).includes("0.5 秒"));
    ok("时钟为 HH:MM:SS 格式", /^\d{2}:\d{2}:\d{2}$/.test((await dpage.locator("#clock").textContent()).trim()));

    /* --- CPU 卡片 --- */
    ok("CPU 占用率为百分比格式", /^\d+(\.\d+)?%$/.test((await dpage.locator("#cpuPct").textContent()).trim()));
    ok("负载为三段式（x / y / z）", /^\d+(\.\d+)? \/ \d+(\.\d+)? \/ \d+(\.\d+)?$/.test((await dpage.locator("#cpuLoad").textContent()).trim()));
    ok("核心计数 = " + EXPECT_CORES, (await dpage.locator("#cpuCoreCount").textContent()).trim() === String(EXPECT_CORES));

    const heatD = await dpage.evaluate(() => {
      const c = document.getElementById("cpuHeatmap");
      const g = c._heatGeom;
      const r = c.getBoundingClientRect();
      return g ? { ...g, cssW: r.width, cssH: r.height, n: lastData.cpu.per_core.length } : null;
    });
    ok("热力图实际布局可读（_heatGeom 在位）", !!heatD, "无 _heatGeom");
    if (heatD) {
      ok("桌面格子尺寸：列 ≥30 且 cw≥10、ch≥12", heatD.cols >= 30 && heatD.cw >= 10 && heatD.ch >= 12,
        JSON.stringify({ cols: heatD.cols, cw: +heatD.cw.toFixed(1), ch: +heatD.ch.toFixed(1) }));
      ok("桌面布局自洽：格数覆盖全部核心且不溢出画布",
        heatD.cols * heatD.rows >= heatD.n
        && heatD.rows * heatD.ch + (heatD.rows - 1) * heatD.gap <= heatD.cssH + 0.5
        && heatD.cw * heatD.cols + (heatD.cols - 1) * heatD.gap <= heatD.cssW + 0.5,
        JSON.stringify({ ...heatD, cw: +heatD.cw.toFixed(1), ch: +heatD.ch.toFixed(1) }));
    }
    const heatPix = await dpage.evaluate(canvasProbeScript({ sel: "#cpuHeatmap" }));
    ok("热力图画布有实际像素（覆盖 ≥55%）", heatPix && heatPix.ratio >= 0.55, heatPix ? "ratio=" + heatPix.ratio.toFixed(2) : "无画布");

    /* --- 时间轴曲线推进（interval 0.5 跑数周期） --- */
    const hist1 = await dpage.evaluate(() => ({ n: history.cpu.length, last: history.cpu[history.cpu.length - 1].t, win: HISTORY_MS }));
    const chartUrl1 = await dpage.evaluate(() => document.getElementById("cpuChart").toDataURL());
    await dpage.waitForTimeout(3000); /* 约 6 个采样周期 */
    const hist2 = await dpage.evaluate(() => ({ n: history.cpu.length, last: history.cpu[history.cpu.length - 1].t, now: Date.now(), win: HISTORY_MS, oldest: history.cpu[0].t }));
    ok("历史点数随采样增长（" + hist1.n + " → " + hist2.n + "）", hist2.n > hist1.n);
    ok("最新时间戳前进约 3 秒（曲线随时间窗推进）",
      hist2.last - hist1.last >= 2000 && hist2.last - hist1.last <= 6000,
      "Δ=" + (hist2.last - hist1.last) + "ms");
    ok("历史全部落在 5 分钟窗内（HISTORY_MS=" + hist2.win + "）",
      hist2.win === 300000 && hist2.oldest >= hist2.now - hist2.win - 1000);
    const chartUrl2 = await dpage.evaluate(() => document.getElementById("cpuChart").toDataURL());
    ok("CPU 画布像素随时间变化（实时重绘）", chartUrl1 !== chartUrl2);
    /* 曲线主色像素：此时已有约 4s/8 个采样点（5 分钟窗内右端短段 + 最新值圆点） */
    const cpuPix0 = await dpage.evaluate(canvasProbeScript({ sel: "#cpuChart", rgb: [56, 189, 248], tol: 12 }));
    ok("CPU 曲线已渲染（主色像素 ≥15）", cpuPix0 && cpuPix0.colored >= 15, cpuPix0 ? "colored=" + cpuPix0.colored : "无画布");

    /* --- 内存 / 磁盘卡片 --- */
    ok("内存占用率为百分比格式", /^\d+(\.\d+)?%$/.test((await dpage.locator("#memPct").textContent()).trim()));
    ok("内存已用/总量含分隔符", (await dpage.locator("#memUsed").textContent()).includes("/"));
    ok("Swap 显示「已用/总量」或「未启用」", /^(未启用|.+) \/ .+$/.test((await dpage.locator("#memSwap").textContent()).trim()));
    const donutPix = await dpage.evaluate(canvasProbeScript({ sel: "#memDonut" }));
    ok("内存环形图渲染（覆盖 ≥10%）", donutPix && donutPix.ratio >= 0.1, donutPix ? "ratio=" + donutPix.ratio.toFixed(2) : "无画布");
    const memPix = await dpage.evaluate(canvasProbeScript({ sel: "#memChart", rgb: [167, 139, 250], tol: 12 }));
    ok("内存曲线已渲染（主色像素 ≥15）", memPix && memPix.colored >= 15, memPix ? "colored=" + memPix.colored : "无画布");
    const partRows = await dpage.locator(".part-row").count();
    const expectPartRows = Math.min(4, stats.disk.partitions.length);
    ok("★ 分区默认展示 min(4, API 数) 行（" + partRows + " = " + expectPartRows + "）", partRows === expectPartRows,
      "rows=" + partRows + " api=" + stats.disk.partitions.length);
    const partBtnHidden = await dpage.locator("#partMoreBtn").isHidden();
    ok("★ 分区 ≤4 时「展开全部」按钮隐藏（默认行为不变）",
      partBtnHidden === (stats.disk.partitions.length <= 4), "hidden=" + partBtnHidden + " n=" + stats.disk.partitions.length);
    ok("分区值格式「n% · x / y」", /^\d+% · .+ \/ .+$/.test((await dpage.locator("#partVal0").textContent()).trim()));
    ok("磁盘 I/O 为「x/s / y/s」格式", /\/s \/ .+\/s/.test((await dpage.locator("#diskIO").textContent()).trim()));
    const diskPix = await dpage.evaluate(canvasProbeScript({ sel: "#diskChart" }));
    ok("磁盘 I/O 图表渲染（有像素）", diskPix && diskPix.painted > 500, diskPix ? "painted=" + diskPix.painted : "无画布");

    /* --- ★ 进程卡片（同帧 lastData 交叉核对;进程线程首帧约需 1s,先等待） --- */
    await dpage.waitForFunction(
      () => lastData && lastData.processes && lastData.processes.count > 0, { timeout: 15000 }
    ).catch(() => { /* 由后续断言报失败 */ });
    const procChk = await dpage.evaluate(() => {
      const pr = lastData.processes;
      const cpuRows = [...document.querySelectorAll("#procCpuList .proc-row")];
      const memRows = [...document.querySelectorAll("#procMemList .proc-row")];
      const fmt = window.fmtBytes || fmtBytes;
      const c0 = pr.top_cpu[0] || {}, m0 = pr.top_mem[0] || {};
      return {
        count: pr.count,
        countOk: document.getElementById("procCount").textContent === String(pr.count),
        cpuN: cpuRows.length, expectCpuN: Math.min(8, pr.top_cpu.length),
        memN: memRows.length, expectMemN: Math.min(8, pr.top_mem.length),
        cpuValOk: cpuRows.length > 0 && cpuRows[0].querySelector(".val").textContent === c0.cpu.toFixed(1) + "%",
        memValOk: memRows.length > 0 && memRows[0].querySelector(".val").textContent === fmt(m0.rss),
        nameOk: cpuRows.length > 0 && cpuRows[0].querySelector(".proc-name").textContent === c0.name,
        userOk: cpuRows.length > 0 && cpuRows[0].querySelector(".proc-user").textContent === c0.user,
        titleOk: cpuRows.length > 0 && cpuRows[0].getAttribute("title").startsWith(c0.pid + " · "),
      };
    });
    ok("★ 进程总数 KPI = 同帧 processes.count（" + procChk.count + "）", procChk.countOk);
    ok("★ CPU 榜行数 = min(8, top_cpu 长度)（" + procChk.cpuN + " = " + procChk.expectCpuN + "）",
      procChk.expectCpuN > 0 && procChk.cpuN === procChk.expectCpuN);
    ok("★ 内存榜行数 = min(8, top_mem 长度)（" + procChk.memN + " = " + procChk.expectMemN + "）",
      procChk.expectMemN > 0 && procChk.memN === procChk.expectMemN);
    ok("★ CPU 榜首行值 = top_cpu[0].cpu（同帧交叉核对）", procChk.cpuValOk);
    ok("★ 内存榜首行值 = fmtBytes(top_mem[0].rss)（页内 fmtBytes 交叉核对）", procChk.memValOk);
    ok("★ 首行进程名/用户/title(pid 前缀)与 API 一致", procChk.nameOk && procChk.userOk && procChk.titleOk);

    /* --- 网络卡片与网卡下拉 --- */
    ok("下行速率以 /s 结尾", (await dpage.locator("#netRx").textContent()).trim().endsWith("/s"));
    const optN = await dpage.locator("#netNicSel option").count();
    ok("网卡下拉选项 = pernic + 聚合（" + optN + " = " + (nicNames.length + 1) + "）", optN === nicNames.length + 1, "got " + optN);
    await dpage.locator("#netNicSel").selectOption("bond0");
    await dpage.waitForTimeout(150);
    const chkB0 = await nicKpiCheck(dpage, "bond0");
    ok("切换 bond0 → KPI 与逐网卡口径一致", chkB0 && !chkB0.err && chkB0.rxOk && chkB0.txOk && chkB0.totOk, JSON.stringify(chkB0));
    await dpage.locator("#netNicSel").selectOption("lo");
    await dpage.waitForTimeout(150);
    const chkLo = await nicKpiCheck(dpage, "lo");
    ok("切换 lo → KPI 与逐网卡口径一致", chkLo && !chkLo.err && chkLo.rxOk && chkLo.txOk && chkLo.totOk, JSON.stringify(chkLo));
    await dpage.waitForTimeout(2500); /* 让 bond0 积累每网卡历史 */
    const perNicHist = await dpage.evaluate(() => (history.netPer.bond0 ? history.netPer.bond0.rx.length : 0));
    ok("bond0 每网卡历史随采样积累（≥3 点）", perNicHist >= 3, "got " + perNicHist);
    await dpage.locator("#netNicSel").selectOption("");
    await dpage.waitForTimeout(150);
    const chkAgg = await dpage.evaluate(() => {
      const fmt = window.fmtBytes || fmtBytes;
      const net = lastData.net;
      return document.getElementById("netRx").textContent === fmt(net.rx_bps) + "/s"
        && document.getElementById("netTotals").textContent === fmt(net.rx_total) + " / " + fmt(net.tx_total);
    });
    ok("切回聚合 → KPI 恢复聚合口径", chkAgg);
    const netPix = await dpage.evaluate(canvasProbeScript({ sel: "#netChart" }));
    ok("网络带宽图渲染（有像素）", netPix && netPix.painted > 500, netPix ? "painted=" + netPix.painted : "无画布");

    /* --- ★ 网卡明细表(同帧 lastData 交叉:行数/列数/顺序/数值/warn 高亮全部独立推导) --- */
    const nicTableChk = await dpage.evaluate(() => {
      const nics = lastData.net.pernic;
      const rows = [...document.querySelectorAll("#nicTableWrap .nic-table tbody tr")];
      const thN = document.querySelectorAll("#nicTableWrap .nic-table thead th").length;
      const sorted = nics.slice().sort(
        (a, b) => (b.rx_total + b.tx_total) - (a.rx_total + a.tx_total)
          || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
      );
      const fmt = window.fmtBytes || fmtBytes;
      const orderOk = rows.length === nics.length
        && rows.every((tr, i) => tr.children[0].textContent === sorted[i].name);
      const bond0Row = rows.find(tr => tr.children[0].textContent === "bond0");
      const bond0 = nics.find(x => x.name === "bond0");
      const totOk = !!(bond0Row && bond0
        && bond0Row.children[3].textContent === fmt(bond0.rx_total)
        && bond0Row.children[4].textContent === fmt(bond0.tx_total));
      const rateOk = rows.every((tr, i) =>
        tr.children[1].textContent === fmt(sorted[i].rx_bps) + "/s"
        && tr.children[2].textContent === fmt(sorted[i].tx_bps) + "/s");
      const dropOk = rows.every((tr, i) => {
        const x = sorted[i];
        const drop = (x.dropin ?? 0) + (x.dropout ?? 0);
        const err = (x.errin ?? 0) + (x.errout ?? 0);
        return tr.children[5].textContent === String(drop)
          && tr.children[5].classList.contains("warn") === (drop > 0)
          && tr.children[6].textContent === String(err)
          && tr.children[6].classList.contains("warn") === (err > 0);
      });
      const warnN = document.querySelectorAll("#nicTableWrap .nic-table td.warn").length;
      const expectWarnN = nics.reduce((s, x) =>
        s + ((x.dropin ?? 0) + (x.dropout ?? 0) > 0 ? 1 : 0)
          + ((x.errin ?? 0) + (x.errout ?? 0) > 0 ? 1 : 0), 0);
      return { rowN: rows.length, nicN: nics.length, thN, orderOk, totOk, rateOk, dropOk,
        warnN, expectWarnN, firstName: rows[0] ? rows[0].children[0].textContent : null };
    });
    ok("★ 网卡明细表行数 = pernic 网卡数（" + nicTableChk.rowN + " = " + nicTableChk.nicN + "）",
      nicTableChk.rowN === nicTableChk.nicN && nicTableChk.rowN > 0,
      "rows=" + nicTableChk.rowN);
    ok("★ 网卡明细表列数 = 7（网卡/收率/发率/累计收/累计发/丢包/错误）",
      nicTableChk.thN === 7, "th=" + nicTableChk.thN);
    ok("★ 表行序 = 同帧累计流量降序推导（首行 " + nicTableChk.firstName + "）",
      nicTableChk.orderOk);
    ok("★ bond0 行累计收/发 = fmtBytes(同帧 rx_total/tx_total)", nicTableChk.totOk);
    ok("★ 全行速率与丢包/错误单元格 = 同帧独立推导（warn 高亮 " + nicTableChk.warnN + " = " + nicTableChk.expectWarnN + "）",
      nicTableChk.rateOk && nicTableChk.dropOk && nicTableChk.warnN === nicTableChk.expectWarnN,
      JSON.stringify({ rateOk: nicTableChk.rateOk, dropOk: nicTableChk.dropOk }));

    /* --- GPU 卡片（GPU 帧可能晚于服务就绪，轮询至 available） --- */
    let statsLive = await fetch(BASE_A + "/api/stats").then(r => r.json());
    for (let i = 0; i < 40 && !(statsLive.gpu && statsLive.gpu.available); i++) {
      await dpage.waitForTimeout(250);
      statsLive = await fetch(BASE_A + "/api/stats").then(r => r.json());
    }
    const devN = statsLive.gpu.available ? statsLive.gpu.devices.length : 0;
    ok("GPU 可用且解析到设备（" + devN + " 张）", statsLive.gpu.available && devN > 0, JSON.stringify(statsLive.gpu.error));
    if (devN > 0) {
      const cardN = await dpage.locator(".gpu-item").count();
      ok("GPU 卡片数与 API 一致（" + cardN + " = " + devN + "）", cardN === devN);
      ok("GPU 计数文案含「(" + devN + " 张」", (await dpage.locator("#gpuCount").textContent()).includes("(" + devN + " 张"));
      ok("GPU 利用率值格式", /^\d+(\.\d+)?%$/.test((await dpage.locator("#gpuUtilVal0").textContent()).trim()));
      ok("GPU 温度值格式", /^\d+°C$/.test((await dpage.locator("#gpuTempVal0").textContent()).trim()));
      ok("GPU 功耗值格式（x / y W）", /^\d+(\.\d+)? \/ \d+(\.\d+)? W$/.test((await dpage.locator("#gpuPwr0").textContent()).trim()));
      ok("GPU 平均利用率/最高温度 KPI 在位",
        /^\d+(\.\d+)?%$/.test((await dpage.locator("#gpuAvgUtil").textContent()).trim())
        && /°C$/.test((await dpage.locator("#gpuMaxTemp").textContent()).trim()));
      ok("图例色块 = 卡片数（" + devN + "）", (await dpage.locator("#gpuLegend .sw").count()) === devN);
      const gpuPix = await dpage.evaluate(canvasProbeScript({ sel: "#gpuChart" }));
      ok("GPU 历史图渲染（有像素）", gpuPix && gpuPix.painted > 500, gpuPix ? "painted=" + gpuPix.painted : "无画布");
    }
    const ovD = await overflowPx(dpage);
    ok("桌面无横向溢出", ovD <= 1, "overflow=" + ovD + "px");
    await dpage.screenshot({ path: path.join(SHOT_DIR, "index-desktop.png"), fullPage: true });
    await dpage.locator("#cpuCard").screenshot({ path: path.join(SHOT_DIR, "cpu-heatmap-desktop.png") });
    await dpage.locator("#procCard").screenshot({ path: path.join(SHOT_DIR, "proc-card-desktop.png") });

    /* ================= 阶段 2b:磁盘「展开全部」(route 拦截注入 6 分区) =================
       本机恰 4 分区,按钮永不触发(r3 诚实径拒的理由);按 r3 报告 §五.1 方案,
       拦截 /api/stats 注入 6 分区合成帧,验证:默认前 4 不变、按钮出现/展开/收起、
       根分区 KPI 取「/」。合成数据自洽:used=30% total、percent=30.0。 */
    console.log("阶段 2b · 磁盘分区「展开全部」（合成 6 分区）:");
    const synParts = [
      ["/", "/dev/mapper/syn--vg-root", "ext4", 800],
      ["/home", "/dev/synx1", "ext4", 600],
      ["/data", "/dev/mapper/syn--vg-data", "xfs", 400],
      ["/backup", "/dev/synx2", "ext4", 200],
      ["/var", "/dev/synx3", "ext4", 100],
      ["/srv", "/dev/synx4", "vfat", 50],
    ].map(([mount, device, fstype, gib]) => ({
      mount, device, fstype,
      total: gib * 1024 ** 3,
      used: Math.round(gib * 1024 ** 3 * 0.3),
      free: gib * 1024 ** 3 - Math.round(gib * 1024 ** 3 * 0.3),
      percent: 30.0,
    }));
    const { ctx: rctx, page: rpage } = await newPage({ width: 1280, height: 900 });
    await rpage.route(/\/api\/stats/, async (route) => {
      const resp = await route.fetch();
      const body = await resp.json();
      body.disk.partitions = synParts;
      await route.fulfill({
        status: resp.status(),
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        body: JSON.stringify(body),
      });
    });
    await waitConnected(rpage, BASE_A + "/");
    ok("★ 合成 6 分区:默认仍只展示前 4 行（默认行为不变）",
      (await rpage.locator(".part-row").count()) === 4);
    const moreBtn = rpage.locator("#partMoreBtn");
    ok("★ 合成 6 分区:「展开全部(6)」按钮出现",
      (await moreBtn.isVisible()) && (await moreBtn.textContent()).includes("展开全部(6)"),
      await moreBtn.textContent());
    ok("★ 合成 6 分区:根分区 KPI 取「/」（30.0%,与合成数据独立推导一致）",
      (await rpage.locator("#diskPct").textContent()).trim() === "30.0%",
      await rpage.locator("#diskPct").textContent());
    await moreBtn.click();
    await rpage.waitForTimeout(200);
    ok("★ 点击展开 → 6 行全部可见", (await rpage.locator(".part-row").count()) === 6);
    ok("★ 展开后按钮文案变「收起」", (await moreBtn.textContent()).trim() === "收起");
    const lastMount = (await rpage.locator(".part-row .part-mount").nth(5).textContent()).trim();
    ok("★ 第 6 行挂载点为合成分区 /srv", lastMount === "/srv", lastMount);
    await rpage.locator("#diskCard").screenshot({ path: path.join(SHOT_DIR, "disk-expanded-desktop.png") });
    await moreBtn.click();
    await rpage.waitForTimeout(200);
    ok("★ 再点收起 → 恢复前 4 行", (await rpage.locator(".part-row").count()) === 4);
    ok("★ 收起后按钮恢复「展开全部(6)」", (await moreBtn.textContent()).includes("展开全部(6)"));
    await rctx.close();

    /* ================= 阶段 2c:网卡明细表合成帧(escHtml + 丢包/错误显示) =================
       真实网卡名由内核生成(字符集受限),注入路径无法用真实数据验证;沿用阶段 2b 的
       route 拦截方案注入合成网卡:一条标签名(验证按字面文本渲染而非 DOM 元素)、
       一条 errin/errout>0、一条 dropin/dropout>0(验证 warn 高亮)。累计流量排序:
       synnic0=17000 > 标签名行=1500 > synnic1=10。 */
    console.log("阶段 2c · 网卡明细表（合成网卡,escHtml 验证）:");
    const XSS_NAME = '<img src=x onerror="window.__nicXss=1">';
    const synNics = [
      { name: XSS_NAME, rx_bps: 10, tx_bps: 5, rx_total: 1000, tx_total: 500, errin: 0, errout: 0, dropin: 0, dropout: 0 },
      { name: "synnic0", rx_bps: 20, tx_bps: 10, rx_total: 9000, tx_total: 8000, errin: 1, errout: 2, dropin: 0, dropout: 0 },
      { name: "synnic1", rx_bps: 0, tx_bps: 0, rx_total: 7, tx_total: 3, errin: 0, errout: 0, dropin: 40, dropout: 2 },
    ];
    const { ctx: nctx, page: npage } = await newPage({ width: 1280, height: 900 });
    await npage.route(/\/api\/stats/, async (route) => {
      const resp = await route.fetch();
      const body = await resp.json();
      body.net.pernic = synNics;
      await route.fulfill({
        status: resp.status(),
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
        body: JSON.stringify(body),
      });
    });
    await waitConnected(npage, BASE_A + "/");
    await npage.waitForTimeout(300);
    const synChk = await npage.evaluate((xss) => {
      const rows = [...document.querySelectorAll("#nicTableWrap .nic-table tbody tr")];
      const names = rows.map(tr => tr.children[0].textContent);
      const byName = Object.fromEntries(rows.map(tr => [tr.children[0].textContent, tr]));
      const syn0 = byName["synnic0"], syn1 = byName["synnic1"];
      return {
        rowN: rows.length,
        xssLiteral: names.includes(xss),
        imgN: document.querySelectorAll("#nicTableWrap img, #netNicSel img").length,
        xssFired: window.__nicXss === 1,
        syn0Err: syn0 ? syn0.children[6].textContent : null,
        syn0Warn: syn0 ? syn0.children[6].classList.contains("warn") : null,
        syn1Drop: syn1 ? syn1.children[5].textContent : null,
        syn1Warn: syn1 ? syn1.children[5].classList.contains("warn") : null,
        topName: rows[0] ? rows[0].children[0].textContent : null,
        optN: document.querySelectorAll("#netNicSel option").length,
      };
    }, XSS_NAME);
    ok("★ 合成网卡:明细表行数 = 3", synChk.rowN === 3, "got " + synChk.rowN);
    ok("★ 合成网卡:标签名按字面文本渲染（escHtml 生效）", synChk.xssLiteral);
    ok("★ 合成网卡:无 img 元素注入（明细表/下拉框）、onerror 未触发",
      !synChk.xssFired && synChk.imgN === 0,
      JSON.stringify({ fired: synChk.xssFired, imgs: synChk.imgN }));
    ok("★ 合成网卡:synnic0 错误列 = errin+errout = 3 且 warn 高亮",
      synChk.syn0Err === "3" && synChk.syn0Warn === true,
      JSON.stringify({ err: synChk.syn0Err, warn: synChk.syn0Warn }));
    ok("★ 合成网卡:synnic1 丢包列 = dropin+dropout = 42 且 warn 高亮",
      synChk.syn1Drop === "42" && synChk.syn1Warn === true,
      JSON.stringify({ drop: synChk.syn1Drop, warn: synChk.syn1Warn }));
    ok("★ 合成网卡:按累计流量降序（首行 synnic0=17000）且下拉选项 = 合成 3 + 聚合",
      synChk.topName === "synnic0" && synChk.optN === 4,
      JSON.stringify({ top: synChk.topName, optN: synChk.optN }));
    await npage.locator("#netCard").screenshot({ path: path.join(SHOT_DIR, "nic-table-desktop.png") });
    await nctx.close();

    /* ================= 阶段 3：浏览器 · 移动 390×844 ================= */
    console.log("阶段 3 · 浏览器移动 390×844:");
    const { ctx: mctx, page: mpage } = await newPage({ width: 390, height: 844 });
    await waitConnected(mpage, BASE_A + "/");
    const ovM = await overflowPx(mpage);
    ok("移动无横向溢出", ovM <= 1, "overflow=" + ovM + "px");
    ok("移动状态「已连接」", (await mpage.locator("#statusText").textContent()) === "已连接");

    const heatM = await mpage.evaluate(() => {
      const c = document.getElementById("cpuHeatmap");
      const g = c._heatGeom;
      const r = c.getBoundingClientRect();
      return g ? { ...g, cssW: r.width, cssH: r.height } : null;
    });
    ok("移动热力图画布加高（≥180px，媒体查询生效）", heatM && heatM.cssH >= 180, heatM ? "cssH=" + heatM.cssH : "无布局");
    if (heatM && heatD) {
      ok("390px 视口格子可读：cw≥10 且 ch≥12 且行数 ≤13",
        heatM.cw >= 10 && heatM.ch >= 12 && heatM.rows <= 13,
        JSON.stringify({ cols: heatM.cols, rows: heatM.rows, cw: +heatM.cw.toFixed(1), ch: +heatM.ch.toFixed(1) }));
      ok("移动列数 < 桌面列数（按屏宽自适应：" + heatM.cols + " < " + heatD.cols + "）", heatM.cols < heatD.cols);
    }
    /* resize 自适应：改宽视口 → 重绘后列数回升；还原后再降回 */
    await mpage.setViewportSize({ width: 1280, height: 900 });
    await mpage.waitForTimeout(400);
    const heatWide = await mpage.evaluate(() => document.getElementById("cpuHeatmap")._heatGeom.cols);
    ok("视口加宽至 1280 → 列数自适应回升（≥30）", heatWide >= 30, "cols=" + heatWide);
    await mpage.setViewportSize({ width: 390, height: 844 });
    await mpage.waitForTimeout(400);
    const heatBack = await mpage.evaluate(() => document.getElementById("cpuHeatmap")._heatGeom.cols);
    ok("视口还原 390 → 列数收回（≤30）", heatBack <= 30, "cols=" + heatBack);

    const optM = await mpage.locator("#netNicSel option").count();
    ok("移动网卡下拉选项 = pernic + 聚合（" + optM + "）", optM === nicNames.length + 1);
    await mpage.locator("#netNicSel").selectOption("bond0");
    await mpage.waitForTimeout(150);
    const chkM = await nicKpiCheck(mpage, "bond0");
    ok("移动切换 bond0 → KPI 与逐网卡口径一致", chkM && !chkM.err && chkM.rxOk && chkM.txOk && chkM.totOk, JSON.stringify(chkM));
    await mpage.locator("#netNicSel").selectOption("");
    /* --- ★ 网卡明细表(移动):行数一致;窄屏在卡片内横向滚动,不撑破页面(全局溢出断言兜底) --- */
    const nicTableM = await mpage.evaluate(() => {
      const wrap = document.getElementById("nicTableWrap");
      return {
        rows: wrap.querySelectorAll(".nic-table tbody tr").length,
        sw: wrap.scrollWidth, cw: wrap.clientWidth,
        ovx: getComputedStyle(wrap).overflowX,
      };
    });
    ok("★ 移动网卡明细表行数 = pernic 网卡数（" + nicTableM.rows + "）",
      nicTableM.rows === nicNames.length, "rows=" + nicTableM.rows);
    ok("★ 移动明细表卡片内横向滚动（overflow-x:auto 且内容宽于容器）",
      nicTableM.ovx === "auto" && nicTableM.sw > nicTableM.cw,
      JSON.stringify(nicTableM));
    const cardM = await mpage.locator(".gpu-item").count();
    ok("移动 GPU 卡片与 API 一致（" + cardM + "）", cardM === devN);
    await mpage.waitForFunction(
      () => lastData && lastData.processes && lastData.processes.count > 0, { timeout: 15000 }
    ).catch(() => { /* 由后续断言报失败 */ });
    const procRowsM = await mpage.locator("#procCpuList .proc-row").count();
    ok("★ 移动进程榜有渲染（行数 ≥1）", procRowsM >= 1, "rows=" + procRowsM);
    await mpage.screenshot({ path: path.join(SHOT_DIR, "index-mobile.png"), fullPage: true });
    await mpage.locator("#cpuCard").screenshot({ path: path.join(SHOT_DIR, "cpu-heatmap-mobile.png") });
    await mctx.close();

    /* ================= 阶段 4：token 页面 URL 透传 ================= */
    console.log("阶段 4 · token 页面（带 token 实例 " + PORT_B + "）:");
    const { ctx: tctx, page: tpage } = await newPage({ width: 1280, height: 900 });
    const respT = await waitConnected(tpage, BASE_B, "/?token=" + TOKEN);
    ok("带 token 页面可达（HTTP 200）", respT && respT.status() === 200);
    ok("带 token 页面状态「已连接」（API 透传端到端生效）",
      (await tpage.locator("#statusText").textContent()) === "已连接");
    ok("API_URL 自动附加 token", (await tpage.evaluate(() => API_URL)) === "/api/stats?token=" + TOKEN);
    ok("带 token 页面 KPI 正常渲染", /^\d+(\.\d+)?%$/.test((await tpage.locator("#cpuPct").textContent()).trim()));
    await tpage.screenshot({ path: path.join(SHOT_DIR, "token-connected-desktop.png") });
    /* 同上下文此前已凭 token 下发会话 cookie,先清空模拟"新访客"再测负路径 */
    await tpage.context().clearCookies();
    expect401Nav = 2; /* 下面两次导航各产生一条预期的 401 控制台记录 */
    const respNo = await tpage.goto(BASE_B + "/", { waitUntil: "domcontentloaded" });
    ok("去 token 访问（新访客,无会话 cookie）→ 401", respNo && respNo.status() === 401,
      respNo ? "HTTP " + respNo.status() : "goto 失败");
    const respBad = await tpage.goto(BASE_B + "/?token=wrong", { waitUntil: "domcontentloaded" });
    ok("错 token 访问 → 401", respBad && respBad.status() === 401, respBad ? "HTTP " + respBad.status() : "goto 失败");
    await tctx.close();
    await dctx.close();
  } catch (e) {
    fail++;
    console.error("  !! 致命错误: " + (e && e.stack || e));
  } finally {
    clearTimeout(guard);
    if (browser) await browser.close().catch(() => { /* ignore */ });
    for (const srv of [srvA, srvB]) {
      try { srv.kill("SIGTERM"); } catch (e) { /* ignore */ }
    }
    await new Promise(r => setTimeout(r, 800)); /* 等 SIGTERM 优雅退出 */
    for (const srv of [srvA, srvB]) {
      try { if (srv.exitCode === null) srv.kill("SIGKILL"); } catch (e) { /* ignore */ }
    }
    /* py_compile/直接运行可能生成 __pycache__，收尾清理（根 .gitignore 已覆盖，这里求干净） */
    try { fs.rmSync(path.join(ROOT, "__pycache__"), { recursive: true, force: true }); } catch (e) { /* ignore */ }
  }

  console.log("\n站点控制台/页面错误: " + errors.length + "（本站无外部资源，应为 0）");
  errors.forEach(e => console.error("  ERR " + e));
  console.log(`\n${pass} passed, ${fail} failed${errors.length ? "（含 " + errors.length + " 个控制台错误）" : ""}`);
  process.exit(fail || errors.length ? 1 : 0);
})();