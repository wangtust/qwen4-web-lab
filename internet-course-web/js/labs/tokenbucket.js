/* lab: tokenbucket — 令牌桶参数交互演算：突发容忍 vs 承诺速率；srTCM/trTCM 三色监管逐步仿真（RFC 2697/2698）；
   令牌桶整形排队仿真（教学模型：入队→按令牌节奏 FIFO 出队→队列深度/时延/抖动统计，与监管模式并列切换）；
   监管 vs 整形「一键对照」：同流量两模式并列表（第 4 轮新增）+「按当前参数对照」入口与
   「端系统反应」对照行（第 5 轮新增，s5「预测并验证」note 的实验化） */
window.CW = window.CW || {};
CW.labs = CW.labs || {};
CW.labs.tokenbucket = (function () {
  const U = CW.labui, esc = CW.render.esc;
  const MBPS = 125000; // 1 Mbps = 125000 字节/秒（RFC 2697 §2：速率按 IP 报文字节计，含 IP 头、不含链路层头）

  const fmt = (x) => {
    if (!Number.isFinite(x)) return "—";
    const r = Math.round(x * 10) / 10;
    /* 0 < |x| < 0.05 时一位小数会显示成「0」（如 0.01 s 显示「≈ 0 秒」造成困惑），
       改保留 2–3 位小数；其余沿用一位小数/整数口径 */
    if (r === 0 && x > 0) return x < 0.01 ? x.toFixed(3) : x.toFixed(2);
    return Number.isInteger(r) ? String(r) : r.toFixed(1);
  };
  const fmtInt = (x) => Math.round(x).toLocaleString("zh-CN");
  function rowStep(no, title, body) {
    return `<div class="step-panel"><b>步骤 ${no}｜${title}</b><div style="margin-top:6px">${body}</div></div>`;
  }
  function numErr(msg) { return `<div class="lab-err" role="alert"><b>输入不合法：</b>${esc(msg)}</div>`; }
  function readNum(root, id, min, max, what) {
    const s = root.querySelector(id).value.trim();
    if (!/^\d+(\.\d+)?$/.test(s)) return { ok: false, err: `「${what}」须为非负数（${s || "空"}）` };
    const v = parseFloat(s);
    if (v < min || v > max) return { ok: false, err: `「${what}」${v} 超出允许范围 ${min}–${max}` };
    return { ok: true, v };
  }

  /* ================= Part 1：单桶突发容忍速算 ================= */
  function renderBurst(out, r, B, E) {
    // r,E: Mbps；B: KB（1KB=1000B，教学口径）
    const rBps = r * MBPS, drainBps = (E - r) * MBPS;
    const tMax = B * 1000 / drainBps; // 秒
    let h = "";
    h += rowStep(1, "承诺速率 = 长期通过率上限",
      `令牌以 <b>r = ${fmt(r)} Mbps = ${fmtInt(rBps)} 字节/秒</b> 的速率落入桶中。桶深有限，所以<b>任何长时间尺度的平均通过率都不可能超过 r</b>——这就是“承诺速率”（committed rate）的含义。`);
    h += rowStep(2, "桶满 = 瞬时突发上限",
      `桶满时可一次性放行 <b>${fmtInt(B * 1000)} 字节</b>（= 桶深 B）。这就是突发容忍：空闲时攒下的令牌，允许在突发时一次性花掉。`);
    h += rowStep(3, "以 E 速率突发：桶以 (E − r) 的净速率被掏空",
      `突发速率 <b>E = ${fmt(E)} Mbps</b> > r：每秒到达 ${fmtInt(E * MBPS)} 字节，每秒只补充 ${fmtInt(rBps)} 字节令牌，桶以 <b>${fmtInt(drainBps)} 字节/秒</b> 净消耗。<br>` +
      `可维持时间 <b>t = B ÷ (E − r) = ${fmtInt(B * 1000)} ÷ ${fmtInt(drainBps)} ≈ <span class="ok">${fmt(tMax)} 秒</span></b>；此后桶空，超出部分被丢弃（监管）或排队（整形）。`);
    h += rowStep(4, "反向公式：要吸收多长的突发，就要多深的桶",
      `若希望速率为 E 的突发持续 <b>T 秒</b>不被丢，需桶深 <b>B ≥ (E − r) × T</b>。例：E=${fmt(E)}、r=${fmt(r)}、T=2s → B ≥ ${fmtInt(drainBps * 2)} 字节 ≈ ${fmt(drainBps * 2 / 1000)} KB。`);
    // 图：令牌余量随时间下降
    const w = 640, hh = 220, x0 = 46, x1 = w - 16, y0 = 20, y1 = hh - 34;
    const tEnd = tMax * 1.35;
    const X = (t) => x0 + (t / tEnd) * (x1 - x0);
    const Y = (tk) => y1 - (tk / (B * 1000)) * (y1 - y0);
    let svg = `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" style="stroke:var(--muted);stroke-width:1.4"/><line x1="${x0}" y1="${y1}" x2="${x0}" y2="${y0}" style="stroke:var(--muted);stroke-width:1.4"/>`;
    svg += `<text x="${x0 - 8}" y="${y0 + 4}" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">令牌</text>`;
    svg += `<text x="${x1}" y="${y1 + 22}" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">时间（秒）</text>`;
    svg += `<polyline points="${X(0)},${Y(B * 1000)} ${X(tMax)},${Y(0)} ${X(tEnd)},${Y(0)}" style="fill:none;stroke:var(--accent);stroke-width:2.4"/>`;
    svg += `<line x1="${X(tMax)}" y1="${y0}" x2="${X(tMax)}" y2="${y1}" style="stroke:#b42318;stroke-width:1.2;stroke-dasharray:4 4"/>`;
    svg += `<text x="${X(tMax) + 5}" y="${y0 + 12}" style="font-size:10.5px;fill:#b42318">t ≈ ${fmt(tMax)} s 后桶空</text>`;
    svg += `<text x="${X(tMax * 0.45)}" y="${Y(B * 1000 * 0.55)}" style="font-size:10.5px;fill:var(--accent-deep)">净消耗率 E−r = ${fmt(E - r)} Mbps</text>`;
    svg += `<circle cx="${X(0)}" cy="${Y(B * 1000)}" r="4" style="fill:var(--accent)"/><text x="${X(0) + 8}" y="${Y(B * 1000) + 14}" style="font-size:10.5px;fill:var(--ink-strong)">桶满 ${fmtInt(B * 1000)} B 起突发</text>`;
    svg += `</svg>`;
    h += `<div class="fig-inner" style="margin-top:10px">${svg}</div>`;
    out.innerHTML = h;
  }

  function renderBurstReverse(out, r, E, T) {
    const drainBps = (E - r) * MBPS;
    const bMin = drainBps * T;
    out.innerHTML = `<div class="lab-out"><span class="ok">需要桶深 B ≥ ${fmtInt(bMin)} 字节 ≈ ${fmt(bMin / 1000)} KB</span>：` +
      `速率 E=${fmt(E)} Mbps 的突发持续 ${fmt(T)} 秒，超出承诺部分 (E−r)=${fmt(E - r)} Mbps 全部要靠桶内储备吸收。<br>` +
      `<span class="lab-note">反过来：给定桶深 B，可维持的突发时长 t = B ÷ (E − r)。桶深就是“用缓冲换突发容忍”的定价。</span></div>`;
  }

  /* ================= Part 2：srTCM / trTCM 三色仿真 ================= */
  const COLORS = { green: { label: "绿 green", fill: "#1a7f37" }, yellow: { label: "黄 yellow", fill: "#b07d1a" }, red: { label: "红 red", fill: "#b42318" } };

  function buildArrivals(S, dtMs, N, t0, K) {
    const arr = [];
    for (let i = 0; i < N; i++) arr.push({ t: i * dtMs, size: S });
    for (let i = 0; i < K; i++) arr.push({ t: t0, size: S, burst: true });
    arr.sort((a, b) => a.t - b.t);
    return arr;
  }

  function simulate(mode, p, arr) {
    // p: {cir,cbs,ebs} 或 {cir,cbs,pir,pbs}；单位 Mbps / 字节
    const events = [];
    let Tc = p.cbs, Te = mode === "sr" ? p.ebs : 0, Tp = mode === "tr" ? p.pbs : 0;
    let tPrev = 0;
    const refill = (dtMs) => {
      if (dtMs <= 0) return;
      const sec = dtMs / 1000;
      if (mode === "sr") {
        // RFC 2697 §3：C、E 两桶共享 CIR 补充；先补 C（至 CBS），余量补 E（至 EBS）
        let add = p.cir * MBPS * sec;
        const c = Math.min(add, p.cbs - Tc); Tc += c; add -= c;
        const e = Math.min(add, p.ebs - Te); Te += e;
      } else {
        // RFC 2698 §3：P、C 两桶各自独立补充
        Tc += Math.min(p.cir * MBPS * sec, p.cbs - Tc);
        Tp += Math.min(p.pir * MBPS * sec, p.pbs - Tp);
      }
    };
    for (const a of arr) {
      refill(a.t - tPrev); tPrev = a.t;
      const before = { Tc, Te, Tp };
      let color;
      if (mode === "sr") {
        // RFC 2697 §3（color-blind）：Tc−B≥0 → 绿；否则 Te−B≥0 → 黄；否则红
        if (Tc >= a.size) { color = "green"; Tc -= a.size; }
        else if (Te >= a.size) { color = "yellow"; Te -= a.size; }
        else color = "red";
      } else {
        // RFC 2698 §3（color-blind）：Tp−B<0 → 红；否则 Tc−B<0 → 黄（扣 Tp）；否则绿（双扣）
        if (Tp < a.size) color = "red";
        else if (Tc < a.size) { color = "yellow"; Tp -= a.size; }
        else { color = "green"; Tp -= a.size; Tc -= a.size; }
      }
      events.push({ t: a.t, size: a.size, burst: !!a.burst, color, before, after: { Tc, Te, Tp } });
    }
    return events;
  }

  function actionOf(color) {
    return { green: "通过（承诺速率内）", yellow: "通过但降优先/标记（超承诺、未超峰值）", red: "丢弃（承诺与峰值都超）" }[color];
  }

  function renderSim(out, mode, p, arr, events) {
    const isSr = mode === "sr";
    let h = "";
    // 参数与算法依据
    h += rowStep(1, isSr ? "srTCM（单速三色，RFC 2697）参数" : "trTCM（双速三色，RFC 2698）参数",
      (isSr
        ? `CIR = <b>${fmt(p.cir)} Mbps</b>（=${fmtInt(p.cir * MBPS)} 字节/秒，C/E 两桶共享）、承诺突发 <b>CBS = ${fmtInt(p.cbs)} B</b>、超额突发 <b>EBS = ${fmtInt(p.ebs)} B</b>。初始两桶满（Tc=CBS、Te=EBS）；color-blind 模式。`
        : `CIR = <b>${fmt(p.cir)} Mbps</b>（CBS = ${fmtInt(p.cbs)} B）、PIR = <b>${fmt(p.pir)} Mbps</b>（PBS = ${fmtInt(p.pbs)} B）。P 桶按 PIR、C 桶按 CIR <b>各自独立</b>补充；初始两桶满；color-blind 模式。`) +
      `<div class="lab-note" style="margin-top:6px">判定规则（RFC 原文 color-blind）：${isSr
        ? "Tc ≥ 报文 → 绿并扣 Tc；否则 Te ≥ 报文 → 黄并扣 Te；否则红（不扣）。"
        : "Tp < 报文 → 红；否则 Tc < 报文 → 黄（扣 Tp）；否则绿（Tp、Tc 双扣）。"}</div>`);

    // 到达序列
    const steadyBps = arr.length ? arr[0].size : 0;
    h += rowStep(2, "输入流量",
      `报文大小 <b>${fmtInt(steadyBps)} B</b>；稳态间隔见参数；突发 ${events.filter(e => e.burst).length ? `在 t=${fmt(arr.find(e => e.burst).t)} ms 集中到达 ${events.filter(e => e.burst).length} 个` : "无"}。令牌与报文均按<b>字节</b>计（含 IP 头、不含链路层头，RFC 2697 §2）。`);

    // 逐包表（限 50 行）
    const CAP = 50;
    const show = events.slice(0, CAP);
    h += `<div class="tbl-wrap" style="margin-top:10px"><table class="tbl mono"><thead><tr><th>#</th><th>到达(ms)</th><th>大小(B)</th>` +
      (isSr ? `<th>判前 Tc</th><th>判前 Te</th>` : `<th>判前 Tp</th><th>判前 Tc</th>`) +
      `<th>颜色</th><th>判后令牌</th><th>处置</th></tr></thead><tbody>`;
    show.forEach((e, i) => {
      const c = COLORS[e.color];
      const before = isSr ? `${fmt(e.before.Tc)} / ${fmt(e.before.Te)}` : `${fmt(e.before.Tp)} / ${fmt(e.before.Tc)}`;
      const after = isSr ? `Tc=${fmt(e.after.Tc)}　Te=${fmt(e.after.Te)}` : `Tp=${fmt(e.after.Tp)}　Tc=${fmt(e.after.Tc)}`;
      h += `<tr${e.burst ? ' class="hl"' : ""}><td>${i + 1}${e.burst ? "★" : ""}</td><td>${fmt(e.t)}</td><td>${fmtInt(e.size)}</td><td>${before}</td><td><b style="color:${c.fill}">${e.color}</b></td><td>${after}</td><td style="font-family:var(--sans)">${actionOf(e.color)}</td></tr>`;
    });
    h += `</tbody></table></div>`;
    if (events.length > CAP) h += `<div class="lab-note">报文较多，表中仅显示前 ${CAP} 条；统计按全部 ${events.length} 条计。</div>`;

    // 统计与解读
    const cnt = { green: 0, yellow: 0, red: 0 };
    events.forEach(e => cnt[e.color]++);
    const total = events.length || 1;
    h += rowStep(3, "逐包判定统计",
      `<span style="color:#1a7f37;font-weight:700">绿 ${cnt.green}</span> · <span style="color:#b07d1a;font-weight:700">黄 ${cnt.yellow}</span> · <span style="color:#b42318;font-weight:700">红 ${cnt.red}</span>（共 ${events.length} 个；绿占 ${Math.round(cnt.green / total * 100)}%）<br>` +
      (cnt.red
        ? `<b style="color:#b42318">出现红报文：</b>${isSr ? "同时超出 CBS 与 EBS 的容量" : "超出峰值（PIR/PBS）"}——按 RFC 2697 §5 的典型服务策略应<b>丢弃</b>；若映射到 AF PHB（RFC 2597），红色对应最高丢弃优先级。`
        : cnt.yellow
          ? `<b style="color:#b07d1a">出现黄报文：</b>${isSr ? "超出承诺突发 CBS，但 EBS 仍有储备" : "超出承诺 CIR、但未超峰值 PIR"}——可转发（尽力而为/降丢弃优先级），代价是突发越限时网络开始“记账”。`
          : `<span class="ok">全绿：</span>流量完全落在承诺范围内（含初始满桶的缓冲），监管器无需惩罚——这也是“桶深 ≥ 最大报文、速率留余量”的配置意义。`));

    // 图：承诺桶令牌曲线 + 到达点
    const w = 640, hh = 250, x0 = 46, x1 = w - 16, y0 = 26, y1 = hh - 52;
    const tEnd = Math.max(1, events.length ? events[events.length - 1].t : 0) * 1.08 + 1;
    const maxTok = Math.max(p.cbs, ...(events.map(e => Math.max(e.before.Tc, isSr ? e.before.Te : e.before.Tp))), 1);
    const X = (t) => x0 + (t / tEnd) * (x1 - x0);
    const Y = (tk) => y1 - (tk / maxTok) * (y1 - y0);
    let svg = `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" style="stroke:var(--muted);stroke-width:1.4"/><line x1="${x0}" y1="${y1}" x2="${x0}" y2="${y0}" style="stroke:var(--muted);stroke-width:1.4"/>`;
    svg += `<text x="${x0 - 8}" y="${y0 + 4}" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">令牌(B)</text>`;
    svg += `<text x="${x1}" y="${y1 + 24}" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">时间（ms）</text>`;
    svg += `<line x1="${x0}" y1="${Y(p.cbs)}" x2="${x1}" y2="${Y(p.cbs)}" style="stroke:var(--line);stroke-width:1.2;stroke-dasharray:4 4"/><text x="${x1 - 4}" y="${Y(p.cbs) - 5}" text-anchor="end" style="font-size:10px;fill:var(--muted)">CBS=${fmtInt(p.cbs)}</text>`;
    // 承诺桶 C 的阶梯曲线（事件点之间令牌连续增长，用阶梯近似）
    let pts = `${X(0)},${Y(p.cbs)}`;
    events.forEach(e => { pts += ` ${X(e.t)},${Y(e.before.Tc)} ${X(e.t)},${Y(e.after.Tc)}`; });
    svg += `<polyline points="${pts}" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;
    if (isSr) {
      let ptsE = `${X(0)},${Y(p.ebs)}`;
      events.forEach(e => { ptsE += ` ${X(e.t)},${Y(e.before.Te)} ${X(e.t)},${Y(e.after.Te)}`; });
      svg += `<polyline points="${ptsE}" style="fill:none;stroke:#b07d1a;stroke-width:1.6;stroke-dasharray:5 4"/>`;
      svg += `<text x="${x0 + 6}" y="${y0 + 2}" style="font-size:10.5px;fill:var(--accent-deep)">— 承诺桶 C（Tc）</text><text x="${x0 + 150}" y="${y0 + 2}" style="font-size:10.5px;fill:#b07d1a">- - 超额桶 E（Te）</text>`;
    } else {
      let ptsP = `${X(0)},${Y(p.pbs)}`;
      events.forEach(e => { ptsP += ` ${X(e.t)},${Y(e.before.Tp)} ${X(e.t)},${Y(e.after.Tp)}`; });
      svg += `<polyline points="${ptsP}" style="fill:none;stroke:#b07d1a;stroke-width:1.6;stroke-dasharray:5 4"/>`;
      svg += `<text x="${x0 + 6}" y="${y0 + 2}" style="font-size:10.5px;fill:var(--accent-deep)">— 承诺桶 C（CIR/CBS）</text><text x="${x0 + 170}" y="${y0 + 2}" style="font-size:10.5px;fill:#b07d1a">- - 峰值桶 P（PIR/PBS）</text>`;
    }
    // 到达点（着色）画在轴下方一行
    events.slice(0, 300).forEach(e => {
      svg += `<circle cx="${X(e.t)}" cy="${y1 + 12}" r="4" style="fill:${COLORS[e.color].fill}"/>`;
    });
    svg += `<text x="${x0}" y="${y1 + 30}" style="font-size:10.5px;fill:var(--muted)">● 到达报文（按判定颜色）：共 ${events.length} 个${events.length > 300 ? "（图仅画前 300 个）" : ""}</text>`;
    svg += `</svg>`;
    h += `<div class="fig-inner" style="margin-top:10px">${svg}</div>`;
    out.innerHTML = h;
  }

  /* ================= Part 3：令牌桶整形（排队等令牌）逐包仿真 =================
     教学模型（非某单一 RFC 算法）：报文到达即入队；队头报文取够等量令牌才出队
     （FIFO）；队列字节数超过上限 Q 时尾丢弃。对应课件 pp.41 GTS「延时输出、削峰填谷」，
     与 pp.38 CAR「超限即罚」的监管模式形成对照。令牌补充与监管模式同口径（速率按字节计）。 */
  function simulateShape(p, arr) {
    // p: {r, b, q}——整形速率(Mbps)、桶深(B)、队列上限(B)；arr 与监管模式共用 buildArrivals
    const rBps = p.r * MBPS;
    const results = [];                 // 逐包：{arr,size,burst,dep,qAfter,delay,dropped}
    const curve = [];                   // 队列深度采样 [t, qBytes]
    let T = p.b, tTok = 0;              // 令牌数与结算时刻（初始满桶）
    let qBytes = 0, maxQBytes = 0, maxQPkts = 0;
    let sent = 0, dropped = 0, sumDelay = 0, sumDelay2 = 0, maxDelay = 0, minDelay = Infinity;
    const sendDelays = [];               // 按发送顺序记录的时延（供相邻抖动统计）
    let now = 0, ai = 0;
    const queue = [];
    while (ai < arr.length || queue.length) {
      const tArr = ai < arr.length ? arr[ai].t : Infinity;
      let tDep = Infinity;              // 队头满足令牌的时刻
      if (queue.length) {
        const need = queue[0].size - T;
        tDep = need <= 1e-9 ? now : now + need / rBps * 1000;
      }
      if (tArr <= tDep) {
        // 到达（可能多个）：先入队；队列满则尾丢弃
        while (ai < arr.length && arr[ai].t <= tArr) {
          const a = arr[ai++];
          if (a.t > tTok) { T = Math.min(p.b, T + rBps * (a.t - tTok) / 1000); tTok = a.t; }
          if (a.t > now) now = a.t;
          if (qBytes + a.size > p.q) {
            dropped++;
            results.push({ arr: a.t, size: a.size, burst: !!a.burst, dep: null, qAfter: qBytes, dropped: true });
          } else {
            qBytes += a.size;
            const rec = { arr: a.t, size: a.size, burst: !!a.burst, dep: undefined, qAfter: qBytes, dropped: false };
            queue.push(rec); results.push(rec);
            if (qBytes > maxQBytes) maxQBytes = qBytes;
            if (queue.length > maxQPkts) maxQPkts = queue.length;
            curve.push([a.t, qBytes]);
          }
        }
      } else {
        // 等待令牌后出队（可能连续多个）
        if (tDep > tTok) { T = Math.min(p.b, T + rBps * (tDep - tTok) / 1000); tTok = tDep; }
        now = tDep;
        while (queue.length && T >= queue[0].size - 1e-9) {
          const h = queue.shift(); qBytes -= h.size;
          T = Math.max(0, T - h.size);
          h.dep = now; h.delay = now - h.arr;
          sent++; sumDelay += h.delay; sumDelay2 += h.delay * h.delay; sendDelays.push(h.delay);
          if (h.delay > maxDelay) maxDelay = h.delay;
          if (h.delay < minDelay) minDelay = h.delay;
          curve.push([now, qBytes]);
        }
      }
    }
    const lastT = results.length ? Math.max(results[results.length - 1].arr, maxDelay > 0 ? now : 0) : 0;
    /* 抖动统计（两种口径，第 4 轮新增）：
       ① 相邻报文时延差均值 jitterAdj——对应课件 pp.6「同一数据流不同分组的时延之差」的直接统计；
       ② 时延标准差 stdDelay——统计学口径的抖动（总体标准差，仅计发送报文）。 */
    const avgDelay = sent ? sumDelay / sent : 0;
    const stdDelay = sent ? Math.sqrt(Math.max(0, sumDelay2 / sent - avgDelay * avgDelay)) : 0;
    let jitterAdj = 0;
    for (let i = 1; i < sendDelays.length; i++) jitterAdj += Math.abs(sendDelays[i] - sendDelays[i - 1]);
    if (sendDelays.length > 1) jitterAdj /= sendDelays.length - 1;
    return { results, curve, sent, dropped, maxQBytes, maxQPkts, maxDelay, minDelay: sent ? minDelay : 0, avgDelay, stdDelay, jitterAdj, lastT: now };
  }

  function renderShape(out, p, arr, sim, traffic) {
    const { results, curve, sent, dropped, maxQBytes, maxQPkts, maxDelay, minDelay, avgDelay, stdDelay, jitterAdj, lastT } = sim;
    // traffic: {s, dt}——报文大小与稳态间隔；由此换算输入/输出速率（Mbps，1 Mbps = 10^6 bit/s）
    const inMbps = traffic.dt > 0 ? traffic.s * 8 / (1000 * traffic.dt) : 0;
    const sentBytes = sent * (arr.length ? arr[0].size : 0);
    const outMbps = lastT > 0 ? sentBytes * 8 * 1000 / (lastT * 1e6) : 0;
    let h = "";
    // 模型与参数
    h += rowStep(1, "整形模型与参数（教学模型）",
      `整形速率 <b>r = ${fmt(p.r)} Mbps</b>（=${fmtInt(p.r * MBPS)} 字节/秒）、桶深 <b>B = ${fmtInt(p.b)} B</b>（初始满桶）、队列上限 <b>Q = ${fmtInt(p.q)} B</b>。` +
      `报文到达即<b>入队</b>；队头报文取够等量令牌才<b>出队</b>（FIFO）；队列字节数超过 Q 时新到报文<b>尾丢弃</b>。` +
      `<div class="lab-note" style="margin-top:6px">与监管的对照：监管（srTCM/trTCM）对每个报文<b>即时判定</b>绿/黄/红，超限直接丢弃或降级、<b>不排队</b>；整形让超限报文<b>排队等令牌</b>，输出速率被平滑到 ≤ r，代价是<b>时延与缓冲</b>。课件对照：pp.38 CAR（入向监管、超限惩罚）vs pp.41 GTS（出向整形、延时输出削峰填谷）。</div>`);

    // 输入流量
    const burstN = results.filter(e => e.burst).length;
    h += rowStep(2, "输入流量",
      `报文大小 <b>${fmtInt(traffic.s)} B</b>、稳态间隔 <b>${fmt(traffic.dt)} ms</b> → 稳态输入速率 ≈ <b>${fmt(inMbps)} Mbps</b>；` +
      `突发 ${burstN ? `${burstN} 个集中到达（t=${fmt(results.find(e => e.burst).arr)} ms）` : "无"}。` +
      `令牌与报文均按<b>字节</b>计（含 IP 头、不含链路层头，与 RFC 2697 §2 同口径）。`);

    // 逐包表（限 50 行）
    const CAP = 50;
    const show = results.slice(0, CAP);
    h += `<div class="tbl-wrap" style="margin-top:10px"><table class="tbl mono"><thead><tr><th>#</th><th>到达(ms)</th><th>大小(B)</th><th>入队后队列(B)</th><th>出队(ms)</th><th>时延(ms)</th><th>结果</th></tr></thead><tbody>`;
    show.forEach((e, i) => {
      const res = e.dropped
        ? `<b style="color:#b42318">尾丢弃</b>`
        : `<span style="color:#1a7f37">发送</span>`;
      h += `<tr${e.burst ? ' class="hl"' : ""}><td>${i + 1}${e.burst ? "★" : ""}</td><td>${fmt(e.arr)}</td><td>${fmtInt(e.size)}</td><td>${fmtInt(e.qAfter)}</td>` +
        (e.dropped ? `<td>—</td><td>—</td>` : `<td>${fmt(e.dep)}</td><td>${fmt(e.delay)}</td>`) +
        `<td style="font-family:var(--sans)">${res}</td></tr>`;
    });
    h += `</tbody></table></div>`;
    if (results.length > CAP) h += `<div class="lab-note">报文较多，表中仅显示前 ${CAP} 条；统计按全部 ${results.length} 条计。</div>`;

    // 统计与解读
    h += rowStep(3, "仿真统计",
      `发送 <span style="color:#1a7f37;font-weight:700">${sent}</span> · 尾丢弃 <span style="color:#b42318;font-weight:700">${dropped}</span>（共 ${results.length} 个）<br>` +
      `最大时延 <b>${fmt(maxDelay)} ms</b> · 平均时延 <b>${fmt(avgDelay)} ms</b>（仅计发送报文）<br>` +
      `抖动（相邻报文时延差均值）<b>${fmt(jitterAdj)} ms</b> · 时延标准差 <b>${fmt(stdDelay)} ms</b><br>` +
      `（课件 pp.6：抖动=同一数据流不同分组的时延之差；上行为两种统计口径。时延范围 ${fmt(minDelay)}–${fmt(maxDelay)} ms）<br>` +
      `最大队列深度 <b>${fmtInt(maxQBytes)} B</b>（${maxQPkts} 个报文，上限 Q=${fmtInt(p.q)} B）<br>` +
      `平均输出速率 ≈ <b>${fmt(outMbps)} Mbps</b>（输入 ≈ ${fmt(inMbps)} Mbps${inMbps > p.r ? "，被整形到 ≤ r=" + fmt(p.r) + " Mbps" : "，未超 r，无需整形"})；输出持续时间 ≈ ${fmt(lastT)} ms<br>` +
      (dropped
        ? `<b style="color:#b42318">出现尾丢弃：</b>输入持续超过整形速率 r，队列被填满——要么加大 Q（更深缓冲=更大时延），要么降低输入速率；丢弃的报文需由上层（如 TCP）重传，这正是“整形不丢包”承诺的边界。`
        : maxDelay > 0.5
          ? `<span class="ok">全部发送、无丢弃：</span>突发被队列吸收、按令牌节奏平滑输出（削峰填谷），代价体现在最大/平均时延上——整形的“免费平滑”是用缓冲和时延换来的。`
          : `<span class="ok">全部发送且几乎零时延：</span>输入未超过整形速率（含初始满桶缓冲），队列几乎不积压——令牌桶“攒信誉”时整形与监管表现一致。`));

    // 图：队列深度阶梯曲线
    const w = 640, hh = 250, x0 = 46, x1 = w - 16, y0 = 26, y1 = hh - 52;
    const tEnd = Math.max(1, lastT) * 1.06 + 1;
    const maxY = Math.max(p.q, maxQBytes, 1);
    const X = (t) => x0 + (t / tEnd) * (x1 - x0);
    const Y = (qb) => y1 - (qb / maxY) * (y1 - y0);
    let svg = `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<line x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}" style="stroke:var(--muted);stroke-width:1.4"/><line x1="${x0}" y1="${y1}" x2="${x0}" y2="${y0}" style="stroke:var(--muted);stroke-width:1.4"/>`;
    svg += `<text x="${x0 - 8}" y="${y0 + 4}" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">队列(B)</text>`;
    svg += `<text x="${x1}" y="${y1 + 24}" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">时间（ms）</text>`;
    if (curve.length) {
      let pts = `${X(0)},${Y(0)}`;
      curve.forEach(([t, qb]) => { pts += ` ${X(t)},${Y(qb)}`; });
      svg += `<polyline points="${pts}" style="fill:none;stroke:var(--accent);stroke-width:2"/>`;
    }
    svg += `<line x1="${x0}" y1="${Y(p.q)}" x2="${x1}" y2="${Y(p.q)}" style="stroke:#b42318;stroke-width:1.2;stroke-dasharray:4 4"/><text x="${x1 - 4}" y="${Y(p.q) - 5}" text-anchor="end" style="font-size:10px;fill:#b42318">队列上限 Q=${fmtInt(p.q)}</text>`;
    if (maxQBytes > 0) svg += `<circle cx="${X(curve.find(c => c[1] === maxQBytes)[0])}" cy="${Y(maxQBytes)}" r="4" style="fill:#b07d1a"/><text x="${X(curve.find(c => c[1] === maxQBytes)[0]) + 6}" y="${Y(maxQBytes) - 8}" style="font-size:10.5px;fill:#b07d1a">峰值 ${fmtInt(maxQBytes)} B @ ${fmt(curve.find(c => c[1] === maxQBytes)[0])} ms</text>`;
    svg += `<text x="${x0}" y="${y1 + 30}" style="font-size:10.5px;fill:var(--muted)">— 队列深度（字节）随时间：入队上跳、出队下跳；平台段=令牌节奏决定</text>`;
    svg += `</svg>`;
    h += `<div class="fig-inner" style="margin-top:10px">${svg}</div>`;
    out.innerHTML = h;
  }

  /* ================= Part 4：监管 vs 整形「一键对照」（第 4 轮新增） =================
     同一条流量分别跑 srTCM 监管（RFC 2697 §3 color-blind）与令牌桶整形（教学模型），
     并列表呈现两类代价：监管=绿/黄/红计数（即时判定、超限即罚、不排队）；
     整形=时延/抖动/尾丢弃（排队平滑、无丢弃但付出缓冲代价）。
     对应课件 pp.38 CAR（入向监管）vs pp.41 GTS（出向整形）的对照（pp.38–43 为图片页）。
     默认对照流量的期望值经三法交叉验证（站点事件驱动 / 独立毫秒步进 / 手推时延序列，
     见第 4 轮报告）：监管 绿41/黄7/红0；整形 发送48/丢弃0/最大时延56ms/平均16.625ms/
     标准差20.482ms/相邻差均值1.787ms/峰值队列9,000B。 */
  function renderCompare(out, traffic, pSR, pSH, srEvents, shapeSim) {
    const inMbps = traffic.dt > 0 ? traffic.s * 8 / (1000 * traffic.dt) : 0;
    const cnt = { green: 0, yellow: 0, red: 0 };
    srEvents.forEach(e => cnt[e.color]++);
    const { sent, dropped, maxQBytes, maxDelay, minDelay, avgDelay, stdDelay, jitterAdj, lastT } = shapeSim;
    const sentBytes = sent * (srEvents.length ? srEvents[0].size : 0);
    const outMbps = lastT > 0 ? sentBytes * 8 * 1000 / (lastT * 1e6) : 0;
    let h = "";
    h += rowStep(1, "一键对照：同一条流量，监管与整形两种处理",
      `同一输入：报文 <b>${fmtInt(traffic.s)} B</b>、稳态间隔 <b>${fmt(traffic.dt)} ms</b>（稳态 ≈ ${fmt(inMbps)} Mbps）+ 集中突发，共 <b>${srEvents.length}</b> 个报文。` +
      `监管侧 srTCM：CIR=<b>${fmt(pSR.cir)} Mbps</b>、CBS=<b>${fmtInt(pSR.cbs)} B</b>、EBS=<b>${fmtInt(pSR.ebs)} B</b>（初始满桶、color-blind）；` +
      `整形侧：r=<b>${fmt(pSH.r)} Mbps</b>、B=<b>${fmtInt(pSH.b)} B</b>（初始满桶）、Q=<b>${fmtInt(pSH.q)} B</b>。`);
    h += `<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr>` +
      `<th style="width:13%"></th><th>监管 srTCM（入向 · CAR，课件 pp.38）</th><th>整形 令牌桶（出向 · GTS，课件 pp.41）</th></tr></thead><tbody>` +
      `<tr><td>机制</td><td>逐包<b>即时判定</b>绿/黄/红，超限即罚（丢弃/降级），<b>不排队</b></td><td>报文<b>入队</b>→按令牌节奏 FIFO <b>出队</b>，输出平滑到 ≤ r</td></tr>` +
      `<tr><td>本次判定</td><td><b style="color:#1a7f37">绿 ${cnt.green}</b> · <b style="color:#b07d1a">黄 ${cnt.yellow}</b> · <b style="color:#b42318">红 ${cnt.red}</b>（共 ${srEvents.length} 个）</td>` +
      `<td><b style="color:#1a7f37">发送 ${sent}</b> · 尾丢弃 <b style="color:#b42318">${dropped}</b>（共 ${srEvents.length} 个）</td></tr>` +
      `<tr><td>超限报文</td><td>黄 ${cnt.yellow} 个转发但降优先/记账；红报文按 RFC 2697 §5 典型策略<b>丢弃</b></td><td>仅队列满时尾丢弃；被丢报文需上层（如 TCP）重传</td></tr>` +
      `<tr><td>时延</td><td>无排队时延；丢失靠<b>端到端重传</b>弥补</td><td>最大时延 <b>${fmt(maxDelay)} ms</b> · 平均时延 <b>${fmt(avgDelay)} ms</b>（范围 ${fmt(minDelay)}–${fmt(maxDelay)} ms，仅计发送报文）</td></tr>` +
      `<tr><td>抖动</td><td>不排队，无整形附加抖动（丢失表现为端到端重传）</td><td>相邻报文时延差均值 <b>${fmt(jitterAdj)} ms</b> · 标准差 <b>${fmt(stdDelay)} ms</b>（pp.6 抖动=同流分组时延之差）</td></tr>` +
      `<tr><td>缓冲</td><td>不缓存报文（CBS/EBS 是令牌额度，不是缓冲区）</td><td>峰值队列 <b>${fmtInt(maxQBytes)} B</b>（上限 Q=${fmtInt(pSH.q)} B）</td></tr>` +
      `<tr><td>输出速率</td><td>硬限制在 CIR=${fmt(pSR.cir)} Mbps，超出部分不转发</td><td>平滑到 ≤ r=${fmt(pSH.r)} Mbps（仿真窗口平均输出 ≈ ${fmt(outMbps)} Mbps）</td></tr>` +
      /* 端系统反应对照行（第 5 轮新增）：s5「预测并验证」note 的实验化——
         监管丢包 → 发送端收到丢包信号 → 端到端收敛；整形不丢包 → 接收端抖动缓冲加深。 */
      `<tr><td>端系统反应（s5「预测并验证」）</td>` +
      `<td>${cnt.red ? `红 ${cnt.red} 个被丢：` : `若出现红丢包：`}发送端收到丢包信号（重复确认/超时）→ 快速重传/降窗，<b>端到端</b>收敛——丢包即拥塞信号</td>` +
      `<td>${dropped ? `本次 ${dropped} 个尾丢弃（仍需上层重传兜底）；` : `本次不丢包：`}流保持速率但经历额外时延与抖动 → <b>接收端</b>播放缓冲需加深吸收</td></tr>` +
      `</tbody></table></div>`;
    h += rowStep(2, "对照解读",
      `同是这 ${srEvents.length} 个报文，两种“超限处理”：<br>` +
      `· <b>监管</b>给黄报文“降级”（转发但记账，本次 ${cnt.yellow} 个），红报文直接丢弃（本次 ${cnt.red} 个）——若流量持续超限，红报文会出现，TCP 收到丢包信号（重复确认/超时）后<b>端到端</b>快速重传/降窗收敛；<br>` +
      `· <b>整形</b>不丢包（本次丢弃 ${dropped} 个），但突发报文付出最高 ${fmt(maxDelay)} ms 时延与 ${fmt(jitterAdj)} ms 相邻抖动，由接收端播放缓冲吸收——“免费平滑”是用缓冲和时延换来的。<br>` +
      `部署位置（课件 pp.64–65）：监管在上级-下级相连的<b>入接口</b>（保护瓶颈上游）；整形在下级朝上级的<b>出接口</b>（适配较慢下游）。两者不是二选一，常配合使用。记法：<b>进</b>的管（监管/惩罚），<b>出</b>的顺（整形/平滑）。`);
    h += `<div class="lab-note" style="margin-top:8px">依据：监管侧按 RFC 2697 §3 color-blind 算法判定（令牌按字节计、含 IP 头不含链路层头）；整形侧为教学模型（FIFO+令牌调度+尾丢弃），无单一 RFC 对应。对照视图与单模式仿真共用同一到达序列构造。两个入口：「一键对照」先填入一组推荐对照参数再对照；「按当前参数对照」不改动参数区，直接按当前值对照——先点场景按钮改参数、再按当前参数对照，可观察同一流量下判定随参数的迁移。</div>`;
    out.innerHTML = h;
  }

  function mount(root) {
    root.innerHTML = `
    <div class="lab-ui" id="tbk-ui">
      <b style="font-size:14px;color:var(--ink-strong)">一、单桶直觉：突发容忍 vs 承诺速率</b>
      <div class="row" style="margin-top:8px">
        <label>承诺速率 r (Mbps) <input type="text" id="tbk-r" value="10" size="5" aria-label="承诺速率 Mbps"></label>
        <label>桶深 B (KB) <input type="text" id="tbk-b" value="12.5" size="5" aria-label="桶深 KB"></label>
        <label>突发速率 E (Mbps) <input type="text" id="tbk-e" value="20" size="5" aria-label="突发速率 Mbps"></label>
        <button class="btn btn-primary" id="tbk-go" type="button">演算</button>
        <button class="btn btn-soft" id="tbk-reset" type="button">重置</button>
      </div>
      <div class="row" role="group" aria-label="示例">
        <span class="lab-note" style="margin:0">试一例：</span>
        <button class="bm-btn tbk-pre1" data-r="10" data-b="12.5" data-e="20">10M 承诺 + 12.5KB 桶 + 20M 突发</button>
        <button class="bm-btn tbk-pre1" data-r="100" data-b="200" data-e="155">100M 承诺 + 200KB 桶 + 155M 突发</button>
        <button class="bm-btn tbk-pre1" data-r="2" data-b="1" data-e="10">2M 承诺 + 1KB 桶 + 10M 突发</button>
      </div>
      <div id="tbk-out"></div>
      <div class="row" style="margin-top:14px">
        <span class="lab-note" style="margin:0">反向速算（用上方 r、E）：要吸收多久的突发？</span>
        <label>突发时长 T (s) <input type="text" id="tbk-t" value="2" size="5" aria-label="突发时长秒"></label>
        <button class="btn btn-soft" id="tbk-rev" type="button">求所需桶深</button>
      </div>
      <div id="tbk-rev-out"></div>
      <div class="lab-note">令牌桶 vs 漏桶：漏桶计量器（严格恒速输出、无储备）突发容忍为零——超出的要么排队（整形，添时延）要么丢弃；令牌桶的特色是<b>攒信誉</b>：空闲时段的令牌留给突发时段花，桶深即突发容忍度。二者常合用于“监管入向、整形出向”（本章 s5、s7）。</div>

      <hr style="border:0;border-top:1px solid var(--line);margin:22px 0">
      <b style="font-size:14px;color:var(--ink-strong)">二、监管与整形仿真：srTCM（RFC 2697）/ trTCM（RFC 2698）/ 令牌桶整形（教学模型）</b>
      <div class="row" style="margin-top:8px" role="radiogroup" aria-label="仿真模式">
        <label><input type="radio" name="tbk-mode" id="tbk-m-sr" value="sr" checked> srTCM 单速三色（CIR/CBS/EBS）</label>
        <label><input type="radio" name="tbk-mode" id="tbk-m-tr" value="tr"> trTCM 双速三色（CIR/CBS/PIR/PBS）</label>
        <label><input type="radio" name="tbk-mode" id="tbk-m-shape" value="shape"> 令牌桶整形（排队等令牌）</label>
      </div>
      <div class="row" id="tbk-sr-params">
        <label>CIR (Mbps) <input type="text" id="tbk-cir" value="1" size="5" aria-label="CIR Mbps"></label>
        <label>CBS (B) <input type="text" id="tbk-cbs" value="2000" size="6" aria-label="CBS 字节"></label>
        <label>EBS (B) <input type="text" id="tbk-ebs" value="10000" size="6" aria-label="EBS 字节"></label>
      </div>
      <div class="row" id="tbk-tr-params" style="display:none">
        <label>CIR (Mbps) <input type="text" id="tbk-cir2" value="1" size="5" aria-label="CIR Mbps"></label>
        <label>CBS (B) <input type="text" id="tbk-cbs2" value="2000" size="6" aria-label="CBS 字节"></label>
        <label>PIR (Mbps) <input type="text" id="tbk-pir" value="2" size="5" aria-label="PIR Mbps"></label>
        <label>PBS (B) <input type="text" id="tbk-pbs" value="8000" size="6" aria-label="PBS 字节"></label>
      </div>
      <div class="row" id="tbk-sh-params" style="display:none">
        <label>整形速率 r (Mbps) <input type="text" id="tbk-sh-r" value="1" size="5" aria-label="整形速率 Mbps"></label>
        <label>桶深 B (B) <input type="text" id="tbk-sh-b" value="2000" size="6" aria-label="整形桶深字节"></label>
        <label>队列上限 Q (B) <input type="text" id="tbk-sh-q" value="16000" size="6" aria-label="队列上限字节"></label>
        <span class="lab-note" style="margin:0">报文入队→按令牌节奏 FIFO 出队；队列满则尾丢弃</span>
      </div>
      <div class="row">
        <label>报文大小 S (B) <input type="text" id="tbk-s" value="1000" size="6" aria-label="报文大小字节"></label>
        <label>稳态间隔 Δt (ms) <input type="text" id="tbk-dt" value="10" size="5" aria-label="稳态间隔毫秒"></label>
        <label>稳态报文数 N <input type="text" id="tbk-n" value="40" size="5" aria-label="稳态报文数"></label>
        <label>突发起点 t₀ (ms) <input type="text" id="tbk-t0" value="250" size="5" aria-label="突发起点毫秒"></label>
        <label>突发报文数 K <input type="text" id="tbk-k" value="8" size="5" aria-label="突发报文数"></label>
        <button class="btn btn-primary" id="tbk-sim" type="button">仿真</button>
      </div>
      <div class="row" role="group" aria-label="场景预设">
        <span class="lab-note" style="margin:0">场景：</span>
        <button class="bm-btn tbk-scene" data-sr="1">稳态≈承诺（全绿）</button>
        <button class="bm-btn tbk-scene" data-sr="1" data-burst="1">稳态+小突发（见黄）</button>
        <button class="bm-btn tbk-scene" data-sr="1" data-over="1">稳态超承诺（迟早见红）</button>
        <button class="bm-btn tbk-scene" data-tr="1">trTCM：超 CIR 未超 PIR（见黄）</button>
        <button class="bm-btn tbk-scene" data-shape="1">整形：突发排队平滑（见时延）</button>
        <button class="bm-btn tbk-scene" data-shape="2">整形：持续超速率（队列满→尾丢弃）</button>
        <button class="bm-btn tbk-scene" data-cmp="1">一键对照：监管 vs 整形（同流量）</button>
        <button class="bm-btn tbk-scene" data-cmpnow="1">按当前参数对照</button>
      </div>
      <div id="tbk-sim-out"></div>
      <div class="lab-note">依据：srTCM/trTCM 按 RFC 2697（INFORMATIONAL）/RFC 2698（INFORMATIONAL）§3 的 color-blind 算法逐包演算（令牌按字节计、速率含 IP 头不含链路层头、初始桶满）；color-aware 模式需上游预着色，见原文。颜色在 AF PHB 中对应丢弃优先级（RFC 2597）。建议 CBS/EBS（PBS）≥ 最大报文尺寸（RFC 2697 §2/2698 §2）。<b>整形模式为教学模型</b>（FIFO 队列+令牌调度+尾丢弃），无单一 RFC 对应算法，课件对应 pp.41 GTS 与 pp.38 CAR 的对照（pp.38–43 为图片页）。本实验完全在浏览器内模拟。</div>
    </div>`;

    const out = root.querySelector("#tbk-out");
    const revOut = root.querySelector("#tbk-rev-out");
    const simOut = root.querySelector("#tbk-sim-out");

    function calcBurst() {
      const r = readNum(root, "#tbk-r", 0.001, 100000, "承诺速率 r");
      const b = readNum(root, "#tbk-b", 0.001, 1000000, "桶深 B");
      const e = readNum(root, "#tbk-e", 0.001, 1000000, "突发速率 E");
      if (!r.ok || !b.ok || !e.ok) { out.innerHTML = numErr(!r.ok ? r.err : (!b.ok ? b.err : e.err)); return; }
      if (e.v <= r.v) { out.innerHTML = numErr(`突发速率 E（${e.v}）必须大于承诺速率 r（${r.v}），否则不构成突发`); return; }
      renderBurst(out, r.v, b.v, e.v);
    }
    function calcReverse() {
      const r = readNum(root, "#tbk-r", 0.001, 100000, "承诺速率 r");
      const e = readNum(root, "#tbk-e", 0.001, 1000000, "突发速率 E");
      const t = readNum(root, "#tbk-t", 0.001, 10000, "突发时长 T");
      if (!r.ok || !e.ok || !t.ok) { revOut.innerHTML = numErr(!r.ok ? r.err : (!e.ok ? e.err : t.err)); return; }
      if (e.v <= r.v) { revOut.innerHTML = numErr(`E（${e.v}）须大于 r（${r.v}）`); return; }
      renderBurstReverse(revOut, r.v, e.v, t.v);
    }
    root.querySelector("#tbk-go").addEventListener("click", calcBurst);
    root.querySelector("#tbk-rev").addEventListener("click", calcReverse);
    root.querySelectorAll(".tbk-pre1").forEach(btn => btn.addEventListener("click", () => {
      root.querySelector("#tbk-r").value = btn.dataset.r;
      root.querySelector("#tbk-b").value = btn.dataset.b;
      root.querySelector("#tbk-e").value = btn.dataset.e;
      calcBurst();
      out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
    root.querySelector("#tbk-reset").addEventListener("click", () => {
      root.querySelector("#tbk-r").value = "10";
      root.querySelector("#tbk-b").value = "12.5";
      root.querySelector("#tbk-e").value = "20";
      root.querySelector("#tbk-t").value = "2";
      out.innerHTML = ""; revOut.innerHTML = "";
    });

    function setMode(mode) {
      root.querySelector("#tbk-sr-params").style.display = mode === "sr" ? "" : "none";
      root.querySelector("#tbk-tr-params").style.display = mode === "tr" ? "" : "none";
      root.querySelector("#tbk-sh-params").style.display = mode === "shape" ? "" : "none";
    }
    /* 显式设置单选组：浏览器原生 radio 会自动互斥，此处显式取消其余项，
       保证场景按钮在任意点击次序下模式判定一致（亦兼容无原生互斥的测试桩） */
    function setRadio(mode) {
      root.querySelector("#tbk-m-sr").checked = mode === "sr";
      root.querySelector("#tbk-m-tr").checked = mode === "tr";
      root.querySelector("#tbk-m-shape").checked = mode === "shape";
      setMode(mode);
    }
    root.querySelector("#tbk-m-sr").addEventListener("change", () => setMode("sr"));
    root.querySelector("#tbk-m-tr").addEventListener("change", () => setMode("tr"));
    root.querySelector("#tbk-m-shape").addEventListener("change", () => setMode("shape"));

    function runSim() {
      const mode = root.querySelector("#tbk-m-tr").checked ? "tr"
        : root.querySelector("#tbk-m-shape").checked ? "shape" : "sr";
      setMode(mode);
      const isSr = mode === "sr";
      const ids = isSr
        ? { cir: "#tbk-cir", cbs: "#tbk-cbs", x: "#tbk-ebs", xName: "EBS" }
        : mode === "tr"
          ? { cir: "#tbk-cir2", cbs: "#tbk-cbs2", pir: "#tbk-pir", pbs: "#tbk-pbs" }
          : { r: "#tbk-sh-r", b: "#tbk-sh-b", q: "#tbk-sh-q" };
      const s = readNum(root, "#tbk-s", 1, 9000, "报文大小 S");
      const dt = readNum(root, "#tbk-dt", 0.1, 10000, "稳态间隔 Δt");
      const n = readNum(root, "#tbk-n", 1, 200, "稳态报文数 N");
      const t0 = readNum(root, "#tbk-t0", 0, 100000, "突发起点 t₀");
      const k = readNum(root, "#tbk-k", 0, 200, "突发报文数 K");
      const trafficOk = s.ok && dt.ok && n.ok && t0.ok && k.ok;
      const trafficErr = !s.ok ? s.err : (!dt.ok ? dt.err : (!n.ok ? n.err : (!t0.ok ? t0.err : k.err)));
      if (mode === "shape") {
        const r = readNum(root, "#tbk-sh-r", 0.001, 100000, "整形速率 r");
        const b = readNum(root, "#tbk-sh-b", 1, 100000000, "桶深 B");
        const q = readNum(root, "#tbk-sh-q", 1, 100000000, "队列上限 Q");
        if (!r.ok || !b.ok || !q.ok) { simOut.innerHTML = numErr(!r.ok ? r.err : (!b.ok ? b.err : q.err)); return; }
        if (!trafficOk) { simOut.innerHTML = numErr(trafficErr); return; }
        if (s.ok && b.v < s.v) { simOut.innerHTML = numErr(`桶深 B（${b.v} B）必须 ≥ 报文大小 S（${s.v} B），否则报文永远等不到足够令牌`); return; }
        if (q.v < s.v) { simOut.innerHTML = numErr(`队列上限 Q（${q.v} B）必须 ≥ 报文大小 S（${s.v} B），否则报文无法入队`); return; }
        const arr = buildArrivals(s.v, dt.v, n.v, t0.v, k.v);
        const sim = simulateShape({ r: r.v, b: b.v, q: q.v }, arr);
        renderShape(simOut, { r: r.v, b: b.v, q: q.v }, arr, sim, { s: s.v, dt: dt.v });
        return;
      }
      const cir = readNum(root, ids.cir, 0.001, 100000, "CIR");
      const cbs = readNum(root, ids.cbs, 1, 100000000, "CBS");
      if (!cir.ok || !cbs.ok) { simOut.innerHTML = numErr(!cir.ok ? cir.err : cbs.err); return; }
      let p = { cir: cir.v, cbs: cbs.v };
      if (isSr) {
        const ebs = readNum(root, "#tbk-ebs", 0, 100000000, "EBS");
        if (!ebs.ok) { simOut.innerHTML = numErr(ebs.err); return; }
        if (cbs.v <= 0 && ebs.v <= 0) { simOut.innerHTML = numErr("CBS 与 EBS 至少一个大于 0（RFC 2697 §2）"); return; }
        p.ebs = ebs.v;
      } else {
        const pir = readNum(root, "#tbk-pir", 0.001, 100000, "PIR");
        const pbs = readNum(root, "#tbk-pbs", 1, 100000000, "PBS");
        if (!pir.ok || !pbs.ok) { simOut.innerHTML = numErr(!pir.ok ? pir.err : pbs.err); return; }
        if (pir.v < cir.v) { simOut.innerHTML = numErr(`PIR（${pir.v}）必须 ≥ CIR（${cir.v}）（RFC 2698 §2）`); return; }
        p.pir = pir.v; p.pbs = pbs.v;
      }
      if (!trafficOk) {
        simOut.innerHTML = numErr(trafficErr);
        return;
      }
      const arr = buildArrivals(s.v, dt.v, n.v, t0.v, k.v);
      const events = simulate(mode, p, arr);
      renderSim(simOut, mode, p, arr, events);
    }
    root.querySelector("#tbk-sim").addEventListener("click", runSim);

    /* 一键对照（第 4 轮）：监管侧读 srTCM 参数行、整形侧读整形参数行——「一键对照」按钮内
       填入推荐值（与「稳态+小突发」「整形场景①」同参数，期望值三法交叉验证）；
       「按当前参数对照」（第 5 轮）不写入任何参数，直接按参数区当前值对照；
       两者均不改动当前模式单选：对照视图与单模式视图并列存在。 */
    function runCompare() {
      const s = readNum(root, "#tbk-s", 1, 9000, "报文大小 S");
      const dt = readNum(root, "#tbk-dt", 0.1, 10000, "稳态间隔 Δt");
      const n = readNum(root, "#tbk-n", 1, 200, "稳态报文数 N");
      const t0 = readNum(root, "#tbk-t0", 0, 100000, "突发起点 t₀");
      const k = readNum(root, "#tbk-k", 0, 200, "突发报文数 K");
      const trafficOk = s.ok && dt.ok && n.ok && t0.ok && k.ok;
      const trafficErr = !s.ok ? s.err : (!dt.ok ? dt.err : (!n.ok ? n.err : (!t0.ok ? t0.err : k.err)));
      const cir = readNum(root, "#tbk-cir", 0.001, 100000, "CIR");
      const cbs = readNum(root, "#tbk-cbs", 1, 100000000, "CBS");
      const ebs = readNum(root, "#tbk-ebs", 0, 100000000, "EBS");
      const r = readNum(root, "#tbk-sh-r", 0.001, 100000, "整形速率 r");
      const b = readNum(root, "#tbk-sh-b", 1, 100000000, "桶深 B");
      const q = readNum(root, "#tbk-sh-q", 1, 100000000, "队列上限 Q");
      if (!trafficOk) { simOut.innerHTML = numErr(trafficErr); return; }
      if (!cir.ok || !cbs.ok || !ebs.ok) {
        simOut.innerHTML = numErr(!cir.ok ? cir.err : (!cbs.ok ? cbs.err : ebs.err)); return;
      }
      if (cbs.v <= 0 && ebs.v <= 0) { simOut.innerHTML = numErr("CBS 与 EBS 至少一个大于 0（RFC 2697 §2）"); return; }
      if (!r.ok || !b.ok || !q.ok) { simOut.innerHTML = numErr(!r.ok ? r.err : (!b.ok ? b.err : q.err)); return; }
      if (b.v < s.v) { simOut.innerHTML = numErr(`桶深 B（${b.v} B）必须 ≥ 报文大小 S（${s.v} B），否则报文永远等不到足够令牌`); return; }
      if (q.v < s.v) { simOut.innerHTML = numErr(`队列上限 Q（${q.v} B）必须 ≥ 报文大小 S（${s.v} B），否则报文无法入队`); return; }
      const arr = buildArrivals(s.v, dt.v, n.v, t0.v, k.v);
      const srEvents = simulate("sr", { cir: cir.v, cbs: cbs.v, ebs: ebs.v }, arr);
      const shapeSim = simulateShape({ r: r.v, b: b.v, q: q.v }, arr);
      renderCompare(simOut, { s: s.v, dt: dt.v }, { cir: cir.v, cbs: cbs.v, ebs: ebs.v }, { r: r.v, b: b.v, q: q.v }, srEvents, shapeSim);
    }

    root.querySelectorAll(".tbk-scene").forEach(btn => btn.addEventListener("click", () => {
      const set = (id, v) => { root.querySelector(id).value = v; };
      if (btn.dataset.cmpnow) {
        // 按当前参数对照（第 5 轮）：不写入任何参数，直接以参数区/流量区当前值对照
        runCompare();
        simOut.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      if (btn.dataset.cmp) {
        // 推荐对照参数：与「稳态+小突发」（监管侧）及「整形场景①」（整形侧）同一组参数与流量
        set("#tbk-s", "1000"); set("#tbk-dt", "10"); set("#tbk-n", "40"); set("#tbk-t0", "250"); set("#tbk-k", "8");
        set("#tbk-cir", "1"); set("#tbk-cbs", "2000"); set("#tbk-ebs", "10000");
        set("#tbk-sh-r", "1"); set("#tbk-sh-b", "2000"); set("#tbk-sh-q", "16000");
        runCompare();
        simOut.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }
      if (btn.dataset.shape) {
        setRadio("shape");
        if (btn.dataset.shape === "2") {
          // 持续超速率：1000B/5ms = 1.6Mbps > r=1M，队列逐渐积压；Q=8000 填满后尾丢弃
          set("#tbk-sh-r", "1"); set("#tbk-sh-b", "2000"); set("#tbk-sh-q", "8000");
          set("#tbk-s", "1000"); set("#tbk-dt", "5"); set("#tbk-n", "80"); set("#tbk-t0", "0"); set("#tbk-k", "0");
        } else {
          // 与「稳态+小突发」同流量：稳态 0.8Mbps < r；250ms 处 8 连发靠桶+令牌平滑，见时延不丢包
          set("#tbk-sh-r", "1"); set("#tbk-sh-b", "2000"); set("#tbk-sh-q", "16000");
          set("#tbk-s", "1000"); set("#tbk-dt", "10"); set("#tbk-n", "40"); set("#tbk-t0", "250"); set("#tbk-k", "8");
        }
      } else if (btn.dataset.tr) {
        setRadio("tr");
        set("#tbk-cir2", "1"); set("#tbk-cbs2", "2000"); set("#tbk-pir", "2"); set("#tbk-pbs", "8000");
        set("#tbk-s", "1000"); set("#tbk-n", "60"); set("#tbk-t0", "0"); set("#tbk-k", "0");
        // 稳态 1000B/6ms ≈ 1.33Mbps：超 CIR(1M) 未超 PIR(2M) → 初始几包绿、随后转黄
        set("#tbk-dt", "6");
      } else if (btn.dataset.over) {
        setRadio("sr");
        set("#tbk-cir", "1"); set("#tbk-cbs", "2000"); set("#tbk-ebs", "4000");
        set("#tbk-s", "1000"); set("#tbk-dt", "5"); set("#tbk-n", "80"); set("#tbk-t0", "0"); set("#tbk-k", "0");
        // 1000B/5ms = 1.6Mbps > CIR 1M：初始满桶撑一段，随后 Te 耗尽 → 红
      } else if (btn.dataset.burst) {
        setRadio("sr");
        set("#tbk-cir", "1"); set("#tbk-cbs", "2000"); set("#tbk-ebs", "10000");
        set("#tbk-s", "1000"); set("#tbk-dt", "10"); set("#tbk-n", "40"); set("#tbk-t0", "250"); set("#tbk-k", "8");
        // 稳态 0.8Mbps < CIR 全绿；250ms 处 8 连发：C 桶（2000B）只够 2 个，其余靠 E 桶 → 黄
      } else {
        setRadio("sr");
        set("#tbk-cir", "1"); set("#tbk-cbs", "4000"); set("#tbk-ebs", "4000");
        set("#tbk-s", "1000"); set("#tbk-dt", "10"); set("#tbk-n", "40"); set("#tbk-t0", "0"); set("#tbk-k", "0");
        // 1000B/10ms = 0.8Mbps < CIR 1M，桶满起步 → 全绿
      }
      runSim();
      simOut.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));

    calcBurst();  // 初始演示
    runSim();      // 初始演示
  }

  return { id: "tokenbucket", title: "令牌桶参数演算", chapter: 6, summary: "单桶突发容忍 vs 承诺速率速算；srTCM/trTCM（RFC 2697/2698）三色监管逐包仿真（绿/黄/红判定）；令牌桶整形排队仿真（队列深度/时延/抖动统计）；「一键对照」同流量两模式并列表——监管：绿黄红计数，整形：时延/抖动/丢弃，对照课件 pp.38 CAR 与 pp.41 GTS；另有「按当前参数对照」入口与「端系统反应」对照行（s5「预测并验证」的实验化）。", mount };
})();
