/* lab: pim — PIM-DM 泛洪/剪枝逐步演示（含 RPF 检查说明） */
window.CW = window.CW || {};
CW.labs = CW.labs || {};
CW.labs.pim = (function () {
  const esc = CW.render.esc;

  const NODES = [
    { id: "S", x: 62, y: 152, type: "host", label: "S 源主机", sub: "192.0.2.10" },
    { id: "R1", x: 205, y: 152, type: "router" },
    { id: "R2", x: 348, y: 66, type: "router" },
    { id: "R3", x: 348, y: 238, type: "router" },
    { id: "R4", x: 492, y: 66, type: "router" },
    { id: "R5", x: 492, y: 238, type: "router" },
    { id: "G1", x: 598, y: 152, type: "group", label: "G1 接收者" },
  ];
  const EDGES = [
    ["S", "R1"], ["R1", "R2"], ["R1", "R3"], ["R2", "R4"], ["R3", "R5"], ["R4", "G1"],
  ];
  const key = (a, b) => [a, b].sort().join("-");
  const pos = {}; NODES.forEach(n => pos[n.id] = n);

  const STEPS = [
    {
      title: "准备：初始状态",
      text: `源主机 <b>S（192.0.2.10）</b>开始向组播组 <b>G（239.0.0.1）</b>发送数据（教学用管理域范围地址）。R4 局域网中已有接收者通过 <b>IGMP</b> 报告入组；R5 局域网没有任何接收者。PIM-DM（密集模式）的假设是"组播接收者到处都有"，因此初始策略是<b>先泛洪、再剪枝</b>。此时网络中还没有 (S,G) 表项。`,
      active: [], pruned: [], msgs: []
    },
    {
      title: "第 1 步：R1 接收并做 RPF 检查，向下游泛洪",
      text: `数据包到达 R1。<b>RPF 检查</b>（Reverse Path Forwarding，逆向路径转发）：数据包进入 R1 的接口，恰好就是 R1 到源 S 的最短路径接口（沿单播路由表反查）→ 检查通过，接收。DM 规则：把数据包<b>复制并转发到除入接口外的所有 PIM 邻居接口</b>（R2、R3 方向）。RPF 同时起到防环与防重复转发的作用。`,
      active: ["S-R1"], pruned: [],
      msgs: [{ a: "S", b: "R1", label: "数据报 (S,G)", kind: "data" }]
    },
    {
      title: "第 2 步：R2、R3 继续泛洪，数据到达 G1（也到达无接收者的 R5）",
      text: `R2、R3 各自对入接口做 RPF 检查（朝向源 S 的路径都经过 R1）→ 通过，继续向外泛洪：R2→R4，R3→R5。R4 的局域网上有 IGMP 成员，数据交付给接收者 G1；<b>此刻 R5 方向也在转发数据，但那里根本没有接收者</b>——这就是密集模式"先污染后治理"的代价，也是下一步剪枝要解决的。`,
      active: ["S-R1", "R1-R2", "R1-R3", "R2-R4", "R4-G1", "R3-R5"], pruned: [],
      msgs: [
        { a: "S", b: "R1", label: "(S,G)", kind: "data" },
        { a: "R1", b: "R2", label: "(S,G)", kind: "data" },
        { a: "R1", b: "R3", label: "(S,G)", kind: "data" },
        { a: "R2", b: "R4", label: "(S,G)", kind: "data" },
        { a: "R4", b: "G1", label: "(S,G)", kind: "data" },
        { a: "R3", b: "R5", label: "(S,G)", kind: "data" },
      ]
    },
    {
      title: "第 3 步：无接收者的分支发送 Prune（剪枝）",
      text: `R5 下游没有任何 IGMP 成员 → R5 沿 (S,G) 的<b>上游</b>接口向 R3 发送 <b>Prune(S,G)</b> 消息。R3 收到后，检查自己朝向源 S 的 RPF 接口指向 R1，于是继续向 R1 发送 Prune。（多台路由器共享同一条下游总线时还有"剪枝重接/覆盖"机制，为简化略去。）注意方向：<b>数据向下泛洪，Prune 向上游发送</b>。`,
      active: ["S-R1", "R1-R2", "R1-R3", "R2-R4", "R4-G1", "R3-R5"], pruned: [],
      msgs: [
        { a: "R1", b: "R2", label: "(S,G)", kind: "data" },
        { a: "R2", b: "R4", label: "(S,G)", kind: "data" },
        { a: "R4", b: "G1", label: "(S,G)", kind: "data" },
        { a: "R5", b: "R3", label: "Prune(S,G)", kind: "prune" },
        { a: "R3", b: "R1", label: "Prune(S,G)", kind: "prune" },
      ]
    },
    {
      title: "第 4 步：R1 剪枝生效，分发树收敛到需要的分支",
      text: `R1 收到 Prune 后，在朝向 R3 的接口上建立 (S,G) 剪枝状态，<b>停止向 R3 方向转发</b>该组数据；R3 也随之停止向 R5 转发。数据现在只沿 S→R1→R2→R4→G1 前进，形成以源为根的<b>源树（SPT，(S,G) 表项）</b>。剪枝有超时（默认约 210 秒）：超时后恢复泛洪，若接收者仍需要数据则用 <b>graft（接枝）</b>立即重新接回——这就是 DM 的"泛洪—剪枝—接枝"循环。`,
      active: ["S-R1", "R1-R2", "R2-R4", "R4-G1"], pruned: ["R1-R3", "R3-R5"],
      msgs: [
        { a: "S", b: "R1", label: "(S,G)", kind: "data" },
        { a: "R1", b: "R2", label: "(S,G)", kind: "data" },
        { a: "R2", b: "R4", label: "(S,G)", kind: "data" },
        { a: "R4", b: "G1", label: "(S,G)", kind: "data" },
      ]
    },
  ];

  function markerDef() {
    return `<defs>
      <marker id="pm-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker>
      <marker id="pm-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:#b07d1a"/></marker>
    </defs>`;
  }

  function drawSvg(step) {
    let out = markerDef();
    const activeSet = new Set(step.active), prunedSet = new Set(step.pruned);
    EDGES.forEach(([a, b]) => {
      const k = key(a, b);
      const A = pos[a], B = pos[b];
      let stroke = "var(--line)", wdt = 1.6, dash = "";
      if (prunedSet.has(k)) { stroke = "#b9c6d1"; wdt = 1.8; dash = ' stroke-dasharray="6 5"'; }
      else if (activeSet.has(k)) { stroke = "var(--accent)"; wdt = 2.6; }
      out += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" style="stroke:${stroke};stroke-width:${wdt}"${dash}/>`;
      if (prunedSet.has(k)) {
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        out += `<text x="${mx}" y="${my - 8}" text-anchor="middle" style="font-size:11px;fill:#8296a6;stroke:var(--surface);stroke-width:3;paint-order:stroke">已剪枝</text>`;
      }
    });
    step.msgs.forEach(m => {
      const A = pos[m.a], B = pos[m.b];
      const isPrune = m.kind === "prune";
      // 缩短到形状边缘附近
      const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
      const pad = m.b === "G1" || m.a === "G1" ? 26 : 20;
      const x1 = A.x + dx / len * pad, y1 = A.y + dy / len * pad;
      const x2 = B.x - dx / len * pad, y2 = B.y - dy / len * pad;
      out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="stroke:${isPrune ? "#b07d1a" : "var(--accent)"};stroke-width:${isPrune ? 2 : 0};stroke-dasharray:${isPrune ? "5 4" : "0"}" marker-end="url(#${isPrune ? "pm-p" : "pm-a"})" fill="none"/>`;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      out += `<text x="${mx}" y="${my - 7}" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:${isPrune ? "#8a6116" : "var(--accent-deep)"};stroke:var(--surface);stroke-width:3.5;paint-order:stroke">${esc(m.label)}</text>`;
    });
    NODES.forEach(n => {
      if (n.type === "router") {
        out += `<circle cx="${n.x}" cy="${n.y}" r="17" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/>`;
        out += `<text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:var(--ink-strong)">${n.id}</text>`;
      } else if (n.type === "host") {
        out += `<rect x="${n.x - 27}" y="${n.y - 15}" width="54" height="30" rx="5" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.6"/>`;
        out += `<text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:var(--accent-deep)">S</text>`;
        out += `<text x="${n.x}" y="${n.y + 32}" text-anchor="middle" style="font-size:11px;fill:var(--muted)">S 源主机</text>`;
        out += `<text x="${n.x}" y="${n.y + 46}" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--muted)">192.0.2.10</text>`;
      } else {
        out += `<rect x="${n.x - 30}" y="${n.y - 16}" width="60" height="32" rx="16" style="fill:var(--gold-soft);stroke:#c9971f;stroke-width:1.6"/>`;
        out += `<text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#8a6116">G1</text>`;
        out += `<text x="${n.x}" y="${n.y + 33}" text-anchor="middle" style="font-size:11px;fill:var(--muted)">接收者</text>`;
      }
    });
    return `<svg viewBox="0 0 640 300" width="640" height="300" role="img" xmlns="http://www.w3.org/2000/svg">${out}</svg>`;
  }

  function mount(root) {
    let i = 0;
    function draw() {
      const st = STEPS[i];
      root.innerHTML = `
      <div class="lab-ui">
        <div class="row">
          <button class="btn btn-soft" id="pim-prev" type="button" ${i === 0 ? "disabled" : ""}>← 上一步</button>
          <button class="btn btn-primary" id="pim-next" type="button" ${i === STEPS.length - 1 ? "disabled" : ""}>下一步 →</button>
          <button class="btn btn-soft" id="pim-reset" type="button">重置</button>
          <span class="lab-note" style="margin:0">第 <b>${i + 1}</b> / ${STEPS.length} 步</span>
        </div>
        <div class="figbox"><div class="fig-inner">${drawSvg(st)}</div>
        <figcaption class="fig-cap"><b>图：</b>PIM-DM 演示拓扑。青色实线 = 数据流沿之泛洪；橙色虚线箭头 = Prune 消息（逆着数据方向、指向上游）；灰色虚线 = 已剪枝分支。组地址 239.0.0.1 为管理域范围组播地址（教学示例），源/目的均为文档地址。</figcaption></div>
        <div class="step-panel" role="status"><b>${esc(st.title)}</b><div style="margin-top:6px">${st.text}</div></div>
        <div class="lab-note">两条控制平面要分清：<b>IGMP</b>（RFC 2236/3376）管理"主机 ↔ 本地路由器"的组成员关系；<b>PIM</b>（DM：RFC 3973，实验性；SM：RFC 7761）管理"路由器 ↔ 路由器"的分发树构建。本实验为 PIM-DM 的教学简化：省略了断言（Assert）、嫁接细节与超时计时器。</div>
      </div>`;
      root.querySelector("#pim-prev").addEventListener("click", () => { if (i > 0) { i--; draw(); } });
      root.querySelector("#pim-next").addEventListener("click", () => { if (i < STEPS.length - 1) { i++; draw(); } });
      root.querySelector("#pim-reset").addEventListener("click", () => { i = 0; draw(); });
    }
    draw();
  }

  return { id: "pim", title: "PIM-DM 泛洪与剪枝逐步演示", chapter: 4, summary: "四步演示密集模式组播：RPF 检查 → 全网泛洪 → 无接收者分支发送 Prune → 分发树剪枝收敛；区分 IGMP 成员管理与 PIM 组播路由。", mount };
})();
