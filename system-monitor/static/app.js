/* 系统资源监控前端:轮询 /api/stats 并用原生 Canvas 绘图 */
"use strict";

const POLL_MS = 2000;
const HISTORY_MS = 5 * 60 * 1000; // 历史窗口按时间(5 分钟),与采样间隔无关

// 启用 --token 时页面 URL 会带 ?token=...,API 请求需原样携带
const TOKEN = new URLSearchParams(location.search).get("token") || "";
const API_URL = "/api/stats" + (TOKEN ? "?token=" + encodeURIComponent(TOKEN) : "");
const COLORS = {
  cpu: "#38bdf8",
  mem: "#a78bfa",
  grid: "rgba(148, 163, 184, 0.12)",
  axis: "#8fa0c0",
  fillCpu: "rgba(56, 189, 248, 0.15)",
  fillMem: "rgba(167, 139, 250, 0.15)",
  gpuPalette: [
    "#38bdf8", "#f472b6", "#34d399", "#fbbf24",
    "#a78bfa", "#fb923c", "#22d3ee", "#f87171",
    "#4ade80", "#e879f9", "#facc15", "#60a5fa",
  ],
};

const history = {
  cpu: [],
  mem: [],
  disk: { read: [], write: [] },
  net: { rx: [], tx: [] },
  netPer: {},                    // 按网卡历史: { 网卡名: { rx: [], tx: [] } }
  gpu: [],                       // gpu: 每卡一个数组
};
let gpuCardsBuilt = 0;
let partKey = "";                // 分区列表的指纹,变化时才重建 DOM
let partsExpanded = false;       // 磁盘分区「展开全部」状态(默认只显示前 4 个)
const PARTS_DEFAULT = 4;         // 默认展示的分区数;API 返回全部,前端默认截取前 4
let nicKey = "";                 // 网卡集合的指纹,变化时才重建下拉框
let nicSel = "";                 // 当前选中的网卡,"" = 聚合
let nicTableKey = "";            // 网卡明细表的指纹(排序后网卡名集合),变化才重建 DOM
const procKeys = { cpu: "", mem: "" };  // 进程榜单指纹(pid 集合变化才重建 DOM)
let lastData = null;

/* ---------------- 工具 ---------------- */

const $ = (id) => document.getElementById(id);

function fmtBytes(bytes) {
  if (bytes == null) return "--";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  let i = 0, v = bytes;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function fmtUptime(sec) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return d > 0 ? `${d}天 ${h}小时` : `${h}小时 ${m}分`;
}

function setupCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(50, rect.width), h = Math.max(30, rect.height);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function pushHist(arr, v, t = Date.now()) {
  arr.push({ t, v });
  while (arr.length && arr[0].t < t - HISTORY_MS) arr.shift();  // 按时间窗口裁剪
}

/* ---------------- 折线图 ---------------- */

/** 把任意正值向上取整到 1/2/5 × 10^n,用于自动 Y 轴量程 */
function niceCeil(v) {
  if (!(v > 0)) return 1;
  const base = 10 ** Math.floor(Math.log10(v));
  const f = v / base;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * base;
}

function drawLineChart(canvas, series, opts = {}) {
  const { ctx, w, h } = setupCanvas(canvas);
  ctx.clearRect(0, 0, w, h);

  const padL = opts.padL ?? 34, padR = 8, padT = 8, padB = 8;
  const iw = w - padL - padR, ih = h - padT - padB;
  let yMax = opts.yMax;
  if (yMax == null) {  // 自动量程:取数据峰值向上取整(速率类图表用)
    let peak = 0;
    for (const s of series) for (const p of s.data || []) if (p.v > peak) peak = p.v;
    yMax = niceCeil(peak);
  }
  const fmtY = opts.yFormat || ((v) => String(Math.round(v)));

  // 网格与 Y 轴刻度
  ctx.strokeStyle = COLORS.grid;
  ctx.fillStyle = COLORS.axis;
  ctx.font = "10px sans-serif";
  ctx.lineWidth = 1;
  const steps = 4;
  for (let i = 0; i <= steps; i++) {
    const y = padT + (ih * i) / steps;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(fmtY(yMax - (yMax * i) / steps), padL - 5, y);
  }

  // 时间轴:右端为"现在",左端为 HISTORY_MS 前;数据点按时间戳定位
  const t0 = Date.now() - HISTORY_MS;
  const xAt = (t) => padL + iw * Math.min(1, Math.max(0, (t - t0) / HISTORY_MS));

  // 数据系列
  for (const s of series) {
    const data = s.data;
    if (!data || !data.length) continue;
    const n = data.length;
    const yAt = (v) => padT + ih - (Math.min(v, yMax) / yMax) * ih;

    if (s.fill) {
      ctx.beginPath();
      ctx.moveTo(xAt(data[0].t), yAt(data[0].v));
      for (let i = 1; i < n; i++) ctx.lineTo(xAt(data[i].t), yAt(data[i].v));
      ctx.lineTo(xAt(data[n - 1].t), padT + ih);
      ctx.lineTo(xAt(data[0].t), padT + ih);
      ctx.closePath();
      ctx.fillStyle = s.fill;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(xAt(data[0].t), yAt(data[0].v));
    for (let i = 1; i < n; i++) ctx.lineTo(xAt(data[i].t), yAt(data[i].v));
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = "round";
    ctx.stroke();

    // 最新值圆点
    ctx.beginPath();
    ctx.arc(xAt(data[n - 1].t), yAt(data[n - 1].v), 2.6, 0, Math.PI * 2);
    ctx.fillStyle = s.color;
    ctx.fill();
  }
}

/* ---------------- CPU 每核心热力图 ---------------- */

function heatColor(v) {
  // 0-100 → 深蓝 → 黄 → 红
  const t = Math.max(0, Math.min(100, v)) / 100;
  let r, g, b;
  if (t < 0.5) {
    const k = t / 0.5;
    r = Math.round(30 + k * (251 - 30));
    g = Math.round(58 + k * (191 - 58));
    b = Math.round(95 + k * (36 - 95));
  } else {
    const k = (t - 0.5) / 0.5;
    r = Math.round(251 + k * (248 - 251));
    g = Math.round(191 + k * (113 - 191));
    b = Math.round(36 + k * (113 - 36));
  }
  return `rgb(${r},${g},${b})`;
}

function drawHeatmap(canvas, perCore) {
  if (!perCore || !perCore.length) return;
  const { ctx, w, h } = setupCanvas(canvas);
  const n = perCore.length;
  // 窄屏自适应:间距收紧 + 按最小格宽反排列数(style.css 在窄屏同步加高画布),
  // 保证 255 核在 390px 视口下格子仍可读
  const gap = w < 420 ? 1 : 2;
  const minCell = 11; // 可接受的最小格子宽度(px)
  const cols = Math.max(1, Math.min(n, Math.floor((w + gap) / (minCell + gap))));
  const rows = Math.ceil(n / cols);
  const cw = (w - gap * (cols - 1)) / cols;
  const ch = Math.max(5, Math.min(16, h / rows - gap));
  canvas._heatGeom = { cols, rows, cw, ch, gap }; // 供回归测试读取实际布局

  ctx.clearRect(0, 0, w, h);
  perCore.forEach((v, i) => {
    const c = i % cols, r = Math.floor(i / cols);
    ctx.fillStyle = heatColor(v);
    const x = c * (cw + gap), y = r * (ch + gap);
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(x, y, cw, ch, 2);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, cw, ch);
    }
  });
}

/* ---------------- 内存环形图 ---------------- */

function drawDonut(canvas, pct) {
  const size = 180;
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== size * dpr) {
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2, cy = size / 2, r = size / 2 - 12, lw = 14;
  // 底环
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = lw;
  ctx.stroke();
  // 进度环
  const p = Math.max(0, Math.min(100, pct)) / 100;
  if (p > 0) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, "#a78bfa");
    grad.addColorStop(1, "#38bdf8");
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    ctx.strokeStyle = grad;
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

/* ---------------- 磁盘分区列表 ---------------- */

function renderPartitions(parts) {
  const list = $("partList");
  const canExpand = parts.length > PARTS_DEFAULT;
  const shown = canExpand && !partsExpanded ? parts.slice(0, PARTS_DEFAULT) : parts;
  const key = parts.map((p) => p.mount).join(",") + "|" + shown.length;
  if (key !== partKey) {  // 分区集合或展示条数变化时才重建 DOM,避免打断进度条过渡
    partKey = key;
    list.innerHTML = shown
      .map(
        (p, i) => `
      <div class="part-row" title="${p.device} · ${p.fstype}">
        <span class="part-mount">${p.mount}</span>
        <div class="gpu-bar"><i id="partBar${i}" style="width:0%"></i></div>
        <span class="val" id="partVal${i}">--</span>
      </div>`
      )
      .join("");
  }
  shown.forEach((p, i) => {
    $(`partBar${i}`).style.width = Math.min(100, p.percent) + "%";
    $(`partVal${i}`).textContent =
      `${p.percent.toFixed(0)}% · ${fmtBytes(p.used)} / ${fmtBytes(p.total)}`;
  });
  // >4 个分区时提供「展开全部/收起」;≤4 个时隐藏(默认行为与前 4 展示保持不变)
  const btn = $("partMoreBtn");
  btn.hidden = !canExpand;
  if (canExpand) btn.textContent = partsExpanded ? "收起" : `展开全部(${parts.length})`;
}

/* ---------------- 网卡下拉 ---------------- */

function renderNicOptions(nics) {
  const key = nics.map((x) => x.name).join(",");
  if (key === nicKey) return;   // 集合未变就不动下拉框,避免打断用户选择
  nicKey = key;
  const sel = $("netNicSel");
  // 网卡名来自内核接口命名(字符集受限但非本进程可控),与明细表同纪律转义;
  // value 属性经浏览器解析后还原为原名,selectOption/选中逻辑不受影响
  sel.innerHTML =
    `<option value="">全部网卡(聚合)</option>` +
    nics.map((x) => `<option value="${escHtml(x.name)}">${escHtml(x.name)}</option>`).join("");
  if (nicSel && !nics.some((x) => x.name === nicSel)) nicSel = "";  // 网卡消失时退回聚合
  sel.value = nicSel;
}

/* ---------------- 网卡明细表 ---------------- */

/** 全部网卡一表:按累计流量(rx_total+tx_total)降序、同值按名字升序——活跃网卡在前。
 *  丢包/错误为内核驱动累计计数(自网卡注册起,只增;驱动重载/网桥重建可能清零),
 *  >0 时以 warn 色标出。网卡名虽来自内核(字符集受限),仍统一走 escHtml 转义。 */
function renderNicTable(nics) {
  const wrap = $("nicTableWrap");
  if (!nics.length) {  // 服务刚启动、尚无网卡数据
    if (nicTableKey !== "__empty__") {
      nicTableKey = "__empty__";
      wrap.innerHTML = `<div class="proc-empty">采集中…</div>`;
    }
    return;
  }
  const sorted = nics.slice().sort(
    (a, b) => (b.rx_total + b.tx_total) - (a.rx_total + a.tx_total)
      || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
  );
  const key = sorted.map((x) => x.name).join(",");
  if (key !== nicTableKey) {  // 网卡集合或顺序变化才重建 DOM;仅数值变化时原位更新
    nicTableKey = key;
    wrap.innerHTML =
      `<table class="nic-table">
        <thead><tr>
          <th>网卡</th><th>接收速率</th><th>发送速率</th>
          <th title="自网卡注册以来累计接收字节(驱动统计,只增;重载/重建可能清零)">累计接收</th>
          <th title="自网卡注册以来累计发送字节(驱动统计,只增;重载/重建可能清零)">累计发送</th>
          <th title="dropin + dropout:累计接收丢包">丢包</th>
          <th title="errin + errout:累计收发错误">错误</th>
        </tr></thead>
        <tbody>${sorted.map((x, i) => `
          <tr>
            <td class="nic-name" title="${escHtml(x.name)}">${escHtml(x.name)}</td>
            <td id="nicRx${i}">--</td><td id="nicTx${i}">--</td>
            <td id="nicRxTot${i}">--</td><td id="nicTxTot${i}">--</td>
            <td id="nicDrop${i}">--</td><td id="nicErr${i}">--</td>
          </tr>`).join("")}
        </tbody>
      </table>`;
  }
  sorted.forEach((x, i) => {
    $(`nicRx${i}`).textContent = fmtBytes(x.rx_bps) + "/s";
    $(`nicTx${i}`).textContent = fmtBytes(x.tx_bps) + "/s";
    $(`nicRxTot${i}`).textContent = fmtBytes(x.rx_total);
    $(`nicTxTot${i}`).textContent = fmtBytes(x.tx_total);
    const drop = (x.dropin ?? 0) + (x.dropout ?? 0);
    const err = (x.errin ?? 0) + (x.errout ?? 0);
    const dEl = $(`nicDrop${i}`), eEl = $(`nicErr${i}`);
    dEl.textContent = String(drop);
    eEl.textContent = String(err);
    dEl.classList.toggle("warn", drop > 0);
    eEl.classList.toggle("warn", err > 0);
  });
}

/* ---------------- 进程榜单 ---------------- */

/** 进程名/用户名来自 /proc,可能含特殊字符,入 DOM 前转义防注入 */
function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function renderProcList(listId, keyName, rows, valFn) {
  const el = $(listId);
  if (!rows.length) {  // 服务刚启动、进程线程尚未出首帧
    if (procKeys[keyName] !== "__empty__") {
      procKeys[keyName] = "__empty__";
      el.innerHTML = `<div class="proc-empty">采集中…</div>`;
    }
    return;
  }
  const key = rows.map((r) => r.pid + ":" + r.name).join(",");
  if (key !== procKeys[keyName]) {  // 榜单成员变化才重建;仅数值变化时原位更新
    procKeys[keyName] = key;
    el.innerHTML = rows
      .map(
        (r) => `
      <div class="proc-row" title="${r.pid} · ${escHtml(r.name)} · ${escHtml(r.user)}">
        <span class="proc-name">${escHtml(r.name)}</span>
        <span class="proc-user">${escHtml(r.user)}</span>
        <span class="val">${valFn(r)}</span>
      </div>`
      )
      .join("");
  } else {
    rows.forEach((r, i) => { el.children[i].lastElementChild.textContent = valFn(r); });
  }
}

/* ---------------- GPU 卡片 ---------------- */

function buildGpuCards(devices) {
  const grid = $("gpuGrid");
  grid.innerHTML = "";
  history.gpu.length = 0;
  devices.forEach((d, i) => {
    const color = COLORS.gpuPalette[i % COLORS.gpuPalette.length];
    const el = document.createElement("div");
    el.className = "gpu-item";
    el.innerHTML = `
      <div class="gpu-title">
        <span class="gpu-name" style="color:${color}">GPU ${d.index}</span>
        <span class="gpu-model">${d.name || ""}</span>
      </div>
      <div class="gpu-bar-row">
        <span class="lbl">利用率</span>
        <div class="gpu-bar"><i id="gpuUtilBar${i}" style="width:0%"></i></div>
        <span class="val" id="gpuUtilVal${i}">--%</span>
      </div>
      <div class="gpu-bar-row">
        <span class="lbl">显存</span>
        <div class="gpu-bar"><i id="gpuMemBar${i}" style="width:0%"></i></div>
        <span class="val" id="gpuMemVal${i}">--</span>
      </div>
      <div class="gpu-bar-row">
        <span class="lbl">温度</span>
        <div class="gpu-bar"><i class="temp" id="gpuTempBar${i}" style="width:0%"></i></div>
        <span class="val" id="gpuTempVal${i}">--°C</span>
      </div>
      <div class="gpu-meta">
        <span>功耗 <b id="gpuPwr${i}">--</b></span>
        <span>模式 ${d.mode || "-"}</span>
        <span id="gpuPerf${i}">--</span>
      </div>`;
    grid.appendChild(el);
    history.gpu.push([]);
  });
  gpuCardsBuilt = devices.length;

  // 图例
  $("gpuLegend").innerHTML = devices
    .map((d, i) => `<i class="sw" style="background:${COLORS.gpuPalette[i % COLORS.gpuPalette.length]}"></i>${d.index}`)
    .join("");
}

function updateGpuCards(devices) {
  if (devices.length !== gpuCardsBuilt) buildGpuCards(devices);
  devices.forEach((d, i) => {
    const util = d.util ?? 0;
    const memPct = d.mem_percent ?? 0;
    const temp = d.temp ?? 0;
    $(`gpuUtilBar${i}`).style.width = util + "%";
    $(`gpuUtilVal${i}`).textContent = util.toFixed(1) + "%";
    $(`gpuMemBar${i}`).style.width = memPct + "%";
    $(`gpuMemVal${i}`).textContent =
      d.mem_used_mib != null
        ? `${fmtBytes(d.mem_used_mib * 1024 ** 2)} / ${fmtBytes(d.mem_total_mib * 1024 ** 2)}`
        : memPct.toFixed(0) + "%";
    $(`gpuTempBar${i}`).style.width = Math.min(100, temp) + "%";
    $(`gpuTempVal${i}`).textContent = temp.toFixed(0) + "°C";
    $(`gpuPwr${i}`).textContent =
      d.power != null && d.power_cap
        ? `${d.power.toFixed(0)} / ${d.power_cap.toFixed(0)} W`
        : "--";
    $(`gpuPerf${i}`).textContent = d.perf ? `性能 ${d.perf}` : "";
  });
}

/* ---------------- 数据接收与渲染 ---------------- */

function ingest(data) {
  // 只负责"收数据 + 记历史",可安全重复调用
  lastData = data;
  const { cpu, mem, gpu } = data;
  const t = Date.now();
  pushHist(history.cpu, cpu.percent, t);
  pushHist(history.mem, mem.percent, t);
  if (data.net) {
    pushHist(history.net.rx, data.net.rx_bps ?? 0, t);
    pushHist(history.net.tx, data.net.tx_bps ?? 0, t);
    for (const nic of data.net.pernic || []) {  // 按网卡历史,供下拉切换
      let h = history.netPer[nic.name];
      if (!h) h = history.netPer[nic.name] = { rx: [], tx: [] };
      pushHist(h.rx, nic.rx_bps ?? 0, t);
      pushHist(h.tx, nic.tx_bps ?? 0, t);
    }
  }
  if (data.disk) {
    pushHist(history.disk.read, data.disk.read_bps ?? 0);
    pushHist(history.disk.write, data.disk.write_bps ?? 0);
  }
  if (gpu.available && gpu.devices.length) {
    if (gpu.devices.length !== gpuCardsBuilt) buildGpuCards(gpu.devices);
    gpu.devices.forEach((d, i) => pushHist(history.gpu[i], d.util ?? 0));
  }
}

function refresh() {
  const data = lastData;
  if (!data) return;
  const { host, cpu, mem, gpu } = data;

  // 顶栏
  $("hostInfo").textContent =
    `${host.hostname} · ${host.cpu_model} · ${host.cpu_count} 核 · 运行 ${fmtUptime(host.uptime)}`;
  $("clock").textContent = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  $("footNote").textContent =
    `数据每 ${data.interval || 2} 秒刷新 · CPU/内存/磁盘/网络来自 psutil,GPU 来自 rocm-smi`;

  // CPU
  $("cpuPct").textContent = cpu.percent.toFixed(1) + "%";
  $("cpuLoad").textContent = cpu.loadavg.map((x) => x.toFixed(1)).join(" / ");
  $("cpuFreq").textContent = cpu.freq ? (cpu.freq.current / 1000).toFixed(2) + " GHz" : "--";
  $("cpuCoreCount").textContent = cpu.per_core.length;
  drawLineChart($("cpuChart"), [
    { data: history.cpu, color: COLORS.cpu, fill: COLORS.fillCpu },
  ], { yMax: 100 });
  drawHeatmap($("cpuHeatmap"), cpu.per_core);

  // 内存
  $("memPct").textContent = mem.percent.toFixed(1) + "%";
  $("memUsed").textContent = `${fmtBytes(mem.used)} / ${fmtBytes(mem.total)}`;
  $("memSwap").textContent = mem.swap_total > 0
    ? `${fmtBytes(mem.swap_used)} / ${fmtBytes(mem.swap_total)}`
    : "未启用";
  $("memDonutPct").textContent = mem.percent.toFixed(0) + "%";
  drawDonut($("memDonut"), mem.percent);
  drawLineChart($("memChart"), [
    { data: history.mem, color: COLORS.mem, fill: COLORS.fillMem },
  ], { yMax: 100 });

  // 磁盘
  if (data.disk) {
    const parts = data.disk.partitions || [];
    if (parts.length) {
      renderPartitions(parts);
      const root = parts.find((p) => p.mount === "/") || parts[0];
      $("diskPct").textContent = root.percent.toFixed(1) + "%";
      $("diskUsed").textContent = `${fmtBytes(root.used)} / ${fmtBytes(root.total)}`;
    } else {
      $("partMoreBtn").hidden = true;  // 无分区(防御):隐藏按钮
    }
    $("diskIO").textContent =
      `${fmtBytes(data.disk.read_bps)}/s / ${fmtBytes(data.disk.write_bps)}/s`;
    drawLineChart($("diskChart"), [
      { data: history.disk.read, color: "#34d399" },
      { data: history.disk.write, color: "#fbbf24" },
    ], { yFormat: fmtBytes, padL: 46 });
  }

  // 网络(聚合口径,或下拉框选中的网卡)
  if (data.net) {
    const nics = data.net.pernic || [];
    renderNicOptions(nics);
    renderNicTable(nics);  // 明细表恒显全部网卡,与下拉选择无关
    const nic = nics.find((x) => x.name === nicSel);
    const nh = nic ? history.netPer[nic.name] : null;
    $("netRx").textContent = fmtBytes(nic ? nic.rx_bps : data.net.rx_bps) + "/s";
    $("netTx").textContent = fmtBytes(nic ? nic.tx_bps : data.net.tx_bps) + "/s";
    $("netTotals").textContent =
      `${fmtBytes(nic ? nic.rx_total : data.net.rx_total)} / ${fmtBytes(nic ? nic.tx_total : data.net.tx_total)}`;
    drawLineChart($("netChart"), [
      { data: nh ? nh.rx : history.net.rx, color: "#38bdf8" },
      { data: nh ? nh.tx : history.net.tx, color: "#f472b6" },
    ], { yFormat: fmtBytes, padL: 46 });
  }

  // 进程(放在 GPU 之前:GPU 不可用时 refresh 会提前 return,不受影响)
  if (data.processes) {
    const pr = data.processes;
    $("procCount").textContent = pr.count ? String(pr.count) : "--";
    renderProcList("procCpuList", "cpu", pr.top_cpu || [], (r) => r.cpu.toFixed(1) + "%");
    renderProcList("procMemList", "mem", pr.top_mem || [], (r) => fmtBytes(r.rss));
  }

  // GPU
  const errEl = $("gpuError");
  if (!gpu.available) {
    errEl.hidden = false;
    errEl.textContent = "⚠ GPU 数据不可用:" + (gpu.error || "未知错误");
    $("gpuCount").textContent = "";
    return;
  }
  errEl.hidden = true;
  const devs = gpu.devices || [];
  if (!devs.length) {
    errEl.hidden = false;
    errEl.textContent = "⚠ rocm-smi 可用,但未解析到 GPU 设备";
    $("gpuCount").textContent = "";
    return;
  }
  $("gpuCount").textContent = `(${devs.length} 张 ${devs[0].name || ""})`;
  updateGpuCards(devs);

  const avgUtil = devs.reduce((s, d) => s + (d.util ?? 0), 0) / devs.length;
  const usedMiB = devs.reduce((s, d) => s + (d.mem_used_mib ?? 0), 0);
  const totalMiB = devs.reduce((s, d) => s + (d.mem_total_mib ?? 0), 0);
  const maxTemp = Math.max(...devs.map((d) => d.temp ?? 0));
  $("gpuAvgUtil").textContent = avgUtil.toFixed(1) + "%";
  $("gpuMemTotal").textContent = totalMiB
    ? `${fmtBytes(usedMiB * 1024 ** 2)} / ${fmtBytes(totalMiB * 1024 ** 2)}`
    : "--";
  $("gpuMaxTemp").textContent = maxTemp.toFixed(0) + "°C";

  drawLineChart(
    $("gpuChart"),
    history.gpu.map((series, i) => ({
      data: series,
      color: COLORS.gpuPalette[i % COLORS.gpuPalette.length],
    })),
    { yMax: 100 }
  );
}

/* ---------------- 轮询 ---------------- */

let pollMs = POLL_MS;
let pollTimer = null;

async function poll() {
  try {
    const res = await fetch(API_URL, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    ingest(data);
    refresh();
    $("statusDot").className = "dot ok";
    $("statusText").textContent = "已连接";
    // 跟随服务端采样间隔,避免空轮询或刷新滞后
    const want = Math.max(500, Math.round((data.interval || 2) * 1000));
    if (want !== pollMs) {
      pollMs = want;
      clearInterval(pollTimer);
      pollTimer = setInterval(poll, pollMs);
    }
  } catch (e) {
    $("statusDot").className = "dot err";
    $("statusText").textContent = "连接失败,重试中…";
  }
}

window.addEventListener("resize", refresh);
$("netNicSel").addEventListener("change", (e) => { nicSel = e.target.value; refresh(); });
$("partMoreBtn").addEventListener("click", () => { partsExpanded = !partsExpanded; refresh(); });

poll();
pollTimer = setInterval(poll, pollMs);
