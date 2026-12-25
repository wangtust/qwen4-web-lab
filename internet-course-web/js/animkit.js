/* animkit.js — 动画原理图引擎：分步揭示 + 报文运动 + 曲线绘制 + 逐步字幕 + 重播
   约定：SVG 内元素用 data-rv="K"（第 K 步起显示）、data-hop="K|x|y;…"（第 K 步移动到该坐标）、
   data-pkt="K|fx|fy|tx|ty"（第 K 步从 fx,fy 运动到 tx,ty 的报文点）、data-draw="K"（第 K 步起描边绘制）；
   字幕用隐藏 span data-cap="K"（正文为字幕文本），播放器写入 [data-capline]。
   prefers-reduced-motion 时直接呈现终态、不播放。 */
window.CW = window.CW || {};
CW.anim = (function () {
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  let _u = 0; const uid = () => "an" + (++_u);
  const reduced = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const STEP_MS = 1500, HOLD_MS = 2400;

  /* ---------- 播放器 ---------- */
  function mountAll(scope) {
    (scope || document).querySelectorAll(".animfig:not([data-anim-mounted])").forEach(mount);
  }
  function mount(fig) {
    fig.setAttribute("data-anim-mounted", "1");
    const svg = fig.querySelector("svg"); if (!svg) return;
    const rvEls = [...svg.querySelectorAll("[data-rv]")];
    const unrvEls = [...svg.querySelectorAll("[data-unrv]")];
    const hopEls = [...svg.querySelectorAll("[data-hop]")];
    const pktEls = [...svg.querySelectorAll("[data-pkt]")];
    const drawEls = [...svg.querySelectorAll("[data-draw]")];
    const capEls = [...fig.querySelectorAll("[data-cap]")];
    drawEls.forEach(p => {
      try {
        const L = p.getTotalLength() || 600;
        p.style.strokeDasharray = String(L);
        p.style.strokeDashoffset = String(L);
      } catch (e) { /* 非几何元素忽略 */ }
    });
    const hopPlan = hopEls.map(el => {
      const pts = el.getAttribute("data-hop").split(";").map(s => {
        const [k, xy] = s.split("|");
        const [x, y] = String(xy).split(",").map(Number);
        return [+k, x, y];
      }).sort((a, b) => a[0] - b[0]);
      return { el, pts };
    });
    const caps = capEls.map(e => ({ k: +e.getAttribute("data-cap"), t: e.textContent }));
    const capSlot = fig.querySelector("[data-capline]");
    const steps = Math.max(0,
      ...rvEls.map(e => +e.getAttribute("data-rv")),
      ...unrvEls.map(e => +e.getAttribute("data-unrv")),
      ...hopPlan.flatMap(h => h.pts.map(p => p[0])),
      ...pktEls.map(e => +e.getAttribute("data-pkt").split("|")[0]),
      ...drawEls.map(e => +e.getAttribute("data-draw")),
      ...caps.map(c => c.k), 0);
    let t = 0, timer = null, playing = false;

    function apply(k) {
      rvEls.forEach(e => e.classList.toggle("on", k >= +e.getAttribute("data-rv")));
      unrvEls.forEach(e => e.classList.toggle("off", k >= +e.getAttribute("data-unrv")));
      drawEls.forEach(p => { p.style.strokeDashoffset = (k >= +p.getAttribute("data-draw")) ? "0" : p.style.strokeDasharray; });
      hopPlan.forEach(({ el, pts }) => {
        let pos = null;
        for (const p of pts) if (p[0] <= k) pos = p;
        if (pos) el.style.transform = `translate(${pos[1]}px, ${pos[2]}px)`;
        else el.style.transform = "";
      });
      pktEls.forEach(p => {
        const [K, fx, fy, tx, ty] = p.getAttribute("data-pkt").split("|").map(Number);
        if (k === K) {
          p.classList.add("live");
          p.style.transition = "none";
          p.style.transform = `translate(${fx}px, ${fy}px)`;
          requestAnimationFrame(() => requestAnimationFrame(() => {
            p.style.transition = ""; p.style.transform = `translate(${tx}px, ${ty}px)`;
          }));
        } else {
          p.classList.remove("live");
          p.style.transition = "none";
          p.style.transform = `translate(${fx}px, ${fy}px)`;
        }
      });
      if (capSlot) {
        let txt = "";
        caps.forEach(c => { if (c.k <= k) txt = c.t; });
        capSlot.textContent = txt;
      }
    }
    function stopTimer() { if (timer) { clearTimeout(timer); timer = null; } }
    function setInd() {
      const ind = fig.querySelector("[data-anim-ind]");
      if (ind) ind.textContent = `步 ${Math.min(t, steps)}/${steps}${playing ? "" : " · 已暂停"}`;
    }
    function syncBtn() {
      const b = fig.querySelector("[data-anim-pause]");
      if (b) b.textContent = playing ? "⏸ 暂停" : "▶ 播放";
    }
    function tick() {
      if (!playing) return;
      if (t <= steps) { apply(t); t++; timer = setTimeout(tick, STEP_MS); }
      else timer = setTimeout(() => { t = 0; apply(0); timer = setTimeout(tick, STEP_MS); }, HOLD_MS);
      setInd();
    }
    function play() { if (playing) return; playing = true; stopTimer(); timer = setTimeout(tick, 250); syncBtn(); setInd(); }
    function pause() { playing = false; stopTimer(); syncBtn(); setInd(); }
    function toggle() { playing ? pause() : play(); }
    function stepBy(d) {
      pause();
      t = Math.max(0, Math.min(steps, t + d));
      apply(t); setInd();
    }
    function restart() {
      stopTimer(); t = 0; apply(0);
      if (!reduced()) { playing = true; timer = setTimeout(tick, 250); }
      syncBtn(); setInd();
    }

    if (!reduced()) {
      const ctrl = document.createElement("div");
      ctrl.className = "anim-ctrl";
      ctrl.setAttribute("role", "group");
      ctrl.setAttribute("aria-label", "动画播放控制");
      ctrl.innerHTML = '<button type="button" data-anim-pause>⏸ 暂停</button><button type="button" data-anim-step>⏭ 单步</button><button type="button" data-anim-back>⏮ 上一步</button><span data-anim-ind></span>';
      const capline = fig.querySelector("[data-capline]");
      if (capline) fig.insertBefore(ctrl, capline); else fig.appendChild(ctrl);
      ctrl.querySelector("[data-anim-pause]").addEventListener("click", toggle);
      ctrl.querySelector("[data-anim-step]").addEventListener("click", () => stepBy(1));
      ctrl.querySelector("[data-anim-back]").addEventListener("click", () => stepBy(-1));
      fig.setAttribute("tabindex", "0");
      fig.setAttribute("aria-label", "动画示意图。键盘：空格 播放/暂停，左右方向键 单步，R 重播");
      fig.addEventListener("keydown", (e) => {
        if (e.key === " ") { e.preventDefault(); toggle(); }
        else if (e.key === "ArrowRight") { e.preventDefault(); stepBy(1); }
        else if (e.key === "ArrowLeft") { e.preventDefault(); stepBy(-1); }
        else if (e.key === "r" || e.key === "R") { e.preventDefault(); restart(); }
      });
    }
    const btn = fig.querySelector("[data-anim-replay]");
    if (btn) btn.addEventListener("click", restart);
    apply(0);
    if (reduced()) {
      apply(steps);
      const last = caps.filter(c => c.k <= steps).pop();
      if (capSlot) capSlot.textContent = last ? last.t : "";
    } else {
      playing = true; timer = setTimeout(tick, 500); syncBtn(); setInd();
    }
  }

  /* ---------- 生成器公共件 ---------- */
  function marker(color) {
    const id = uid();
    return { id, def: `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:${color || "var(--accent)"}"/></marker></defs>` };
  }
  const capsHtml = (msgs) => msgs.map(m => m.cap ? `<span data-cap="${m.step}" hidden>${esc(m.cap)}</span>` : "").join("");
  function nodeShape(n) {
    if (n.type === "router") {
      return `<circle cx="${n.x}" cy="${n.y}" r="17" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/>` +
        `<text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:var(--ink-strong)">${esc(n.label || "")}</text>`;
    }
    if (n.type === "cloud") {
      return `<ellipse cx="${n.x}" cy="${n.y}" rx="52" ry="24" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.4;stroke-dasharray:4 3"/>` +
        `<text x="${n.x}" y="${n.y + 4}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">${esc(n.label || "Internet")}</text>`;
    }
    if (n.type === "group") {
      return `<rect x="${n.x - 30}" y="${n.y - 16}" width="60" height="32" rx="16" style="fill:var(--gold-soft);stroke:#c9971f;stroke-width:1.5"/>` +
        `<text x="${n.x}" y="${n.y + 4}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#8a6116">${esc(n.label || "")}</text>`;
    }
    return `<rect x="${n.x - 30}" y="${n.y - 15}" width="60" height="30" rx="5" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/>` +
      `<text x="${n.x}" y="${n.y + 4}" text-anchor="middle" style="font-size:11.5px;fill:var(--ink-strong)">${esc(n.label || "")}</text>`;
  }
  function wrap(w, h, inner) {
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }

  /* ---------- 时序图（握手/ARP/DNS/DHCP/IGMP/打洞…） ----------
     actors:[{id,label}]  msgs:[{a,b,label,step,cap?,color?,dash?}] */
  function seq(p) {
    const w = p.w || 640, rowH = p.rowH || 46, top = p.top || 58;
    const actors = p.actors, msgs = p.msgs;
    const xs = {};
    actors.forEach((a, i) => { xs[a.id] = actors.length === 1 ? w / 2 : 70 + i * ((w - 140) / (actors.length - 1)); });
    const h = top + msgs.length * rowH + 24;
    const mk = marker();
    let out = mk.def;
    actors.forEach(a => {
      out += `<rect x="${xs[a.id] - 52}" y="10" width="104" height="28" rx="5" style="fill:var(--accent-soft);stroke:var(--accent-line);stroke-width:1.3"/>`;
      out += `<text x="${xs[a.id]}" y="29" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">${esc(a.label)}</text>`;
      out += `<line x1="${xs[a.id]}" y1="38" x2="${xs[a.id]}" y2="${h - 12}" style="stroke:var(--line);stroke-width:1.4;stroke-dasharray:3 4"/>`;
    });
    msgs.forEach((m, i) => {
      const st = m.step != null ? m.step : i + 1;
      const y = top + 6 + i * rowH;
      const color = m.color || "var(--accent)";
      out += `<g data-rv="${st}">`;
      out += `<line x1="${xs[m.a]}" y1="${y}" x2="${xs[m.b]}" y2="${y}" style="stroke:${color};stroke-width:1.8" ${m.dash ? 'stroke-dasharray="5 4"' : ""} marker-end="url(#${mk.id})"/>`;
      const mx = (xs[m.a] + xs[m.b]) / 2;
      out += `<text x="${mx}" y="${y - 6}" text-anchor="middle" style="font-family:var(--mono);font-size:11px;fill:var(--ink-strong);stroke:var(--surface);stroke-width:3;paint-order:stroke">${esc(m.label)}</text>`;
      out += `</g>`;
    });
    return wrap(w, h, out) + capsHtml(msgs);
  }

  /* ---------- 拓扑 + 报文运动 ----------
     nodes/edges 同 svgkit.topo 风格；msgs:[{from,to,label,step,cap?,color?,dash?,pkt?}] */
  function topo(p) {
    const w = p.w || 640, h = p.h || 300;
    const pos = {}; p.nodes.forEach(n => pos[n.id] = n);
    const mk = marker();
    let out = mk.def;
    (p.edges || []).forEach(e => {
      const A = pos[e.a], B = pos[e.b]; if (!A || !B) return;
      out += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" style="stroke:var(--line);stroke-width:1.6" ${e.dash ? 'stroke-dasharray="5 4"' : ""}/>`;
    });
    p.nodes.forEach(n => out += nodeShape(n));
    (p.msgs || []).forEach(m => {
      const A = pos[m.from], B = pos[m.to]; if (!A || !B) return;
      const st = m.step != null ? m.step : 1;
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      const pad = 22;
      const x1 = A.x + dx / len * pad, y1 = A.y + dy / len * pad;
      const x2 = B.x - dx / len * pad, y2 = B.y - dy / len * pad;
      const color = m.color || "var(--accent)";
      out += `<g data-rv="${st}">`;
      out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${color};stroke-width:1.8" ${m.dash ? 'stroke-dasharray="5 4"' : ""} marker-end="url(#${mk.id})"/>`;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      // 标签沿运动方向的左侧垂直偏移：同边正/反向消息的标签分处线两侧，避免叠字
      const px = -(y2 - y1) / len, py = (x2 - x1) / len;
      out += `<text x="${mx + px * 13}" y="${my + py * 13 + 4}" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep);stroke:var(--surface);stroke-width:3.5;paint-order:stroke">${esc(m.label)}</text>`;
      out += `</g>`;
      if (m.pkt) {
        out += `<circle class="pkt" r="5.5" cx="0" cy="0" data-pkt="${st}|${x1}|${y1}|${x2}|${y2}" style="fill:${m.color || "var(--accent)"}"/>`;
      }
    });
    return wrap(w, h, out) + capsHtml(p.msgs || []);
  }

  /* ---------- 曲线绘制（拥塞窗口/RED 阈值…） ----------
     paths:[{pts:[[x,y]…],color,label?,draw,dash?}] marks:[{x,y,label,color,step}] vlines:[{x,label,color,step}] */
  function curve(p) {
    const w = p.w || 640, h = p.h || 260;
    let out = `<line x1="34" y1="${h - 32}" x2="${w - 14}" y2="${h - 32}" style="stroke:var(--muted);stroke-width:1.4"/>`;
    out += `<line x1="34" y1="${h - 32}" x2="34" y2="14" style="stroke:var(--muted);stroke-width:1.4"/>`;
    out += `<text x="10" y="24" style="font-size:11px;fill:var(--muted)">${esc(p.ylabel || "")}</text>`;
    out += `<text x="${w - 16}" y="${h - 12}" text-anchor="end" style="font-size:11px;fill:var(--muted)">${esc(p.xlabel || "时间")}</text>`;
    (p.vlines || []).forEach(v => {
      out += `<g data-rv="${v.step || 1}"><line x1="${v.x}" y1="20" x2="${v.x}" y2="${h - 32}" style="stroke:${v.color || "#b42318"};stroke-width:1.2;stroke-dasharray:4 4"/>`;
      out += `<text x="${v.x + 5}" y="30" style="font-size:10.5px;fill:${v.color || "#b42318"}">${esc(v.label)}</text></g>`;
    });
    (p.paths || []).forEach(pa => {
      const d = pa.pts.map((pt, i) => (i ? "L" : "M") + pt[0] + " " + pt[1]).join(" ");
      out += `<path d="${d}" data-draw="${pa.draw || 1}" style="fill:none;stroke:${pa.color || "var(--accent)"};stroke-width:2.4" ${pa.dash ? 'stroke-dasharray="6 5"' : ""}/>`;
    });
    // 路径标签改放左上角图例区（带色段），避免与曲线/标记文字叠印
    (p.paths || []).forEach((pa, pi) => {
      if (!pa.label) return;
      const ly = 44 + pi * 16;
      out += `<g data-rv="${pa.draw || 1}"><line x1="46" y1="${ly - 4}" x2="66" y2="${ly - 4}" style="stroke:${pa.color || "var(--accent)"};stroke-width:2.4"/><text x="72" y="${ly}" style="font-size:11px;fill:var(--ink-strong)">${esc(pa.label)}</text></g>`;
    });
    (p.marks || []).forEach(mk => {
      out += `<g data-rv="${mk.step || 1}"><circle cx="${mk.x}" cy="${mk.y}" r="4.5" style="fill:${mk.color || "#b42318"}"/>`;
      if (mk.label) out += `<text x="${mk.x + 8}" y="${mk.y + 16}" style="font-size:10.5px;fill:${mk.color || "#b42318"};stroke:var(--surface);stroke-width:3;paint-order:stroke">${esc(mk.label)}</text></g>`;
    });
    return wrap(w, h, out) + capsHtml(p.msgs || p.caps || []);
  }

  /* ---------- 指纹环跳转（Chord） ----------
     ids:[] 按均布角度；jumps:[{from,to,step,cap?}] */
  function ring(p) {
    const w = p.w || 560, cx = w / 2, cy = 200, r = 140, m = p.m || p.ids.length;
    const mk = marker();
    let out = mk.def + `<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:none;stroke:var(--line);stroke-width:2"/>`;
    const pos = {};
    p.ids.forEach((id, i) => {
      const a = -Math.PI / 2 + (i / m) * Math.PI * 2;
      const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      pos[id] = { x, y };
      out += `<circle cx="${x}" cy="${y}" r="14" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/>`;
      out += `<text x="${x}" y="${y + 4}" text-anchor="middle" style="font-family:var(--mono);font-size:11px;font-weight:700;fill:var(--ink-strong)">${esc(id)}</text>`;
      const lx = cx + (r + 26) * Math.cos(a), ly = cy + (r + 26) * Math.sin(a);
      out += `<text x="${lx}" y="${ly + 4}" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">${esc(p.labels && p.labels[id] || "")}</text>`;
    });
    (p.jumps || []).forEach(j => {
      const A = pos[j.from], B = pos[j.to]; if (!A || !B) return;
      const st = j.step || 1;
      const mx = cx + (A.x + B.x) / 2 - cx, my = cy + (A.y + B.y) / 2 - cy;
      const qx = cx + mx * 0.45, qy = cy + my * 0.45;
      out += `<g data-rv="${st}"><path d="M ${A.x} ${A.y} Q ${qx} ${qy} ${B.x} ${B.y}" style="fill:none;stroke:${j.color || "var(--accent)"};stroke-width:2;stroke-dasharray:5 4" marker-end="url(#${mk.id})"/>`;
      out += `<text x="${qx}" y="${qy - 8}" text-anchor="middle" style="font-size:10.5px;fill:var(--accent-deep);stroke:var(--surface);stroke-width:3;paint-order:stroke">${esc(j.label || "")}</text></g>`;
    });
    return wrap(w, 400, out) + capsHtml(p.jumps || []);
  }

  /* ---------- 令牌桶（场景固定 + 分步判定） ---------- */
  function bucket() {
    const w = 640, h = 260;
    let out = `<rect x="18" y="52" width="118" height="46" rx="6" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.4"/>`;
    out += `<text x="77" y="72" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">令牌投放器</text>`;
    out += `<text x="77" y="88" text-anchor="middle" style="font-family:var(--mono);font-size:11px;fill:var(--accent-deep)">速率 r</text>`;
    out += `<line x1="136" y1="75" x2="212" y2="75" style="stroke:var(--accent);stroke-width:2" marker-end="url(#bka)"/>`;
    out += `<rect x="216" y="34" width="132" height="88" rx="8" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/>`;
    out += `<text x="282" y="54" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--ink-strong)">桶（深 B）</text>`;
    for (let i = 0; i < 4; i++) {
      out += `<circle class="token" cx="${240 + i * 28}" cy="66" r="5" style="fill:var(--accent);animation-delay:${(i * 0.45).toFixed(2)}s"/>`;
    }
    out += `<text x="356" y="60" style="font-size:10.5px;fill:var(--muted)">桶满则新令牌</text><text x="356" y="74" style="font-size:10.5px;fill:var(--muted)">溢出丢弃</text>`;
    out += `<rect x="40" y="176" width="128" height="40" rx="6" data-rv="1" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>`;
    out += `<text data-rv="1" x="104" y="193" text-anchor="middle" style="font-size:11.5px;font-weight:600;fill:var(--ink-strong)">报文到达</text>`;
    out += `<text data-rv="1" x="104" y="208" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">需 n 字节令牌</text>`;
    out += `<g data-rv="2"><line x1="168" y1="186" x2="252" y2="126" style="stroke:var(--muted);stroke-width:1.6;stroke-dasharray:4 3" marker-end="url(#bka)"/><text x="196" y="172" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">取令牌</text></g>`;
    out += `<g data-rv="3"><polygon points="420,168 486,168 500,196 486,224 420,224 406,196" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.4"/><text x="453" y="192" text-anchor="middle" style="font-size:11px;font-weight:600;fill:var(--ink-strong)">令牌够吗？</text><text x="453" y="208" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:var(--muted)">B 中剩余 ≥ n ？</text></g>`;
    out += `<g data-rv="4"><line x1="500" y1="182" x2="560" y2="182" style="stroke:var(--accent);stroke-width:2" marker-end="url(#bka)"/><text x="566" y="186" style="font-size:11px;fill:var(--accent-deep)">通过</text><text x="566" y="200" style="font-size:10px;fill:var(--accent-deep)">（整形：暂存等令牌）</text></g>`;
    out += `<g data-rv="4"><line x1="453" y1="224" x2="453" y2="244" style="stroke:#b42318;stroke-width:2" marker-end="url(#bkr)"/><text x="462" y="252" style="font-size:10.5px;fill:#b42318">不够：监管→丢弃/降级；整形→入队</text></g>`;
    out = `<defs><marker id="bka" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker><marker id="bkr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:#b42318"/></marker></defs>` + out;
    const caps = [
      { step: 1, cap: "步骤 1：一个 n 字节的报文到达，需要取走等量令牌。" },
      { step: 2, cap: "步骤 2：向桶申请 n 枚令牌（令牌按速率 r 持续落入，桶深 B 封顶）。" },
      { step: 3, cap: "步骤 3：判定桶中令牌是否足够。" },
      { step: 4, cap: "步骤 4：够→通过/转发（整形场景下不够则入队等令牌）；不够→监管丢弃或降级、整形排队平滑。" },
    ];
    return wrap(w, h, out) + capsHtml(caps);
  }

  return { mountAll, seq, topo, curve, ring, bucket };
})();
