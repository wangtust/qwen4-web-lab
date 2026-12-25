/* lab: dijkstra — 链路状态选路（Dijkstra）逐步演示 */
window.CW = window.CW || {};
CW.labs = CW.labs || {};
CW.labs.dijkstra = (function () {
  const esc = CW.render.esc;

  /* 固定拓扑（度量=费用，数值越小越优） */
  const NODES = [
    { id: "A", x: 70, y: 150, label: "A", type: "router" },
    { id: "B", x: 235, y: 62, label: "B", type: "router" },
    { id: "C", x: 235, y: 238, label: "C", type: "router" },
    { id: "D", x: 405, y: 62, label: "D", type: "router" },
    { id: "E", x: 405, y: 238, label: "E", type: "router" },
    { id: "F", x: 565, y: 150, label: "F", type: "router" },
  ];
  const EDGES = [
    { a: "A", b: "B", w: 4 }, { a: "A", b: "C", w: 2 }, { a: "B", b: "C", w: 1 },
    { a: "B", b: "D", w: 5 }, { a: "C", b: "D", w: 8 }, { a: "C", b: "E", w: 10 },
    { a: "D", b: "E", w: 3 }, { a: "D", b: "F", w: 6 }, { a: "E", b: "F", w: 2 },
  ];
  const SRC = "A";

  function buildSteps() {
    const adj = {};
    NODES.forEach(n => adj[n.id] = []);
    EDGES.forEach(e => { adj[e.a].push({ v: e.b, w: e.w }); adj[e.b].push({ v: e.a, w: e.w }); });
    const ids = NODES.map(n => n.id);
    const dist = {}, prev = {}, Np = [];
    ids.forEach(v => { dist[v] = Infinity; prev[v] = null; });
    dist[SRC] = 0;
    const steps = [];
    const snap = (extra) => ({
      dist: Object.assign({}, dist), prev: Object.assign({}, prev), Np: Np.slice(), ...extra
    });
    steps.push(snap({ selected: null, improved: [], text: `初始化：源节点 ${SRC} 的距离置 D(${SRC})=0，其余节点为 ∞；已确认集合 N′ 为空。下一轮将选出距离最小的节点加入 N′。` }));
    while (Np.length < ids.length) {
      let u = null, best = Infinity;
      ids.forEach(v => { if (!Np.includes(v) && dist[v] < best) { best = dist[v]; u = v; } });
      if (u === null) break;
      Np.push(u);
      const improved = [];
      adj[u].forEach(({ v, w }) => {
        if (Np.includes(v)) return;
        const nd = dist[u] + w;
        if (nd < dist[v]) {
          improved.push({ v, from: dist[v], to: nd, via: u, w });
          dist[v] = nd; prev[v] = u;
        }
      });
      const impText = improved.length
        ? improved.map(x => `D(${x.v}) 由 ${x.from === Infinity ? "∞" : x.from} 更新为 ${x.to}（经 ${x.via}，费用 ${x.w}）`).join("；")
        : "本次没有更新任何邻居";
      steps.push(snap({
        selected: u, improved: improved.map(x => x.v),
        text: `第 ${Np.length} 轮：在未确认节点中选距离最小者 <b>${u}</b>（D=${best === Infinity ? "∞" : best}），加入 N′。松弛 ${u} 的邻居：${impText}。`
      }));
    }
    steps[steps.length - 1].final = true;
    steps[steps.length - 1].text += ` 所有节点均已确认，算法结束。到各节点的最短路径前缀已稳定。`;
    return steps;
  }

  function topoSvg(step) {
    const nodes = NODES.map(n => Object.assign({}, n, {
      hl: step.Np.includes(n.id),
    }));
    return CW.svg.topo({ w: 640, h: 300, nodes, edges: EDGES.map(e => ({ a: e.a, b: e.b, label: String(e.w) })), legend: false });
  }

  function tableHtml(step, prevStep) {
    const ids = NODES.map(n => n.id);
    let h = `<div class="tbl-wrap"><table class="tbl mono"><thead><tr><th>目的</th>` +
      ids.map(v => `<th${v === SRC ? "" : ""}>${v}</th>`).join("") + `</tr></thead><tbody>`;
    h += `<tr><td>D(v)</td>` + ids.map(v => {
      const d = step.dist[v];
      const changed = prevStep && step.improved.includes(v);
      return `<td${changed ? ' style="background:var(--accent-soft);font-weight:700"' : ""}>${d === Infinity ? "∞" : d}</td>`;
    }).join("") + `</tr>`;
    h += `<tr><td>p(v)</td>` + ids.map(v => {
      const p = step.prev[v];
      const changed = prevStep && step.improved.includes(v);
      return `<td${changed ? ' style="background:var(--accent-soft);font-weight:700"' : ""}>${p || (v === SRC ? "—" : "—")}</td>`;
    }).join("") + `</tr>`;
    h += `<tr><td>N′</td>` + ids.map(v => `<td>${step.Np.includes(v) ? "✓" : ""}</td>`).join("") + `</tr>`;
    h += `</tbody></table></div>`;
    return h;
  }

  function pathTo(step, v) {
    if (v === SRC || step.dist[v] === Infinity) return v === SRC ? SRC : "∞";
    const parts = []; let cur = v;
    while (cur) { parts.unshift(cur); cur = step.prev[cur]; }
    return parts.join("→") + `（费用 ${step.dist[v]}）`;
  }

  function mount(root) {
    const steps = buildSteps();
    let i = steps.length - 1; // 默认停在最后一步，可回退
    function draw() {
      const st = steps[i], prev = i > 0 ? steps[i - 1] : null;
      root.innerHTML = `
      <div class="lab-ui">
        <div class="row">
          <button class="btn btn-soft" id="dk-prev" type="button" ${i === 0 ? "disabled" : ""}>← 上一步</button>
          <button class="btn btn-primary" id="dk-next" type="button" ${i === steps.length - 1 ? "disabled" : ""}>下一步 →</button>
          <button class="btn btn-soft" id="dk-reset" type="button">从头演示</button>
          <span class="lab-note" style="margin:0">第 <b>${i + 1}</b> / ${steps.length} 步　源节点：<b>${SRC}</b>　青色节点 = 已加入 N′</span>
        </div>
        <div class="figbox"><div class="fig-inner">${topoSvg(st)}</div>
          <figcaption class="fig-cap"><b>图：</b>链路状态拓扑，边上数字为链路度量（费用）。OSPF 类协议中每个路由器 flooding LSDB 后各自独立运行本算法。</figcaption></div>
        <div class="step-panel" id="dk-text" role="status">${st.text}</div>
        ${tableHtml(st, prev)}
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>到</th><th>当前最短路径（Dijkstra 树）</th></tr></thead><tbody>
        ${NODES.map(n => n.id === SRC ? "" : `<tr><td class="mono">${n.id}</td><td class="mono">${esc(pathTo(st, n.id))}</td></tr>`).join("")}
        </tbody></table></div>
        <div class="lab-note">规则：每轮把"距离最小且未确认"的节点加入 N′（此后不再改变），再用它松弛邻居；被更新的单元格青色高亮。若两步之间某距离未变，说明旧路径仍最优。依据：Dijkstra 1959；OSPF 见 RFC 2328（附录 D 即最短路径优先计算）。</div>
      </div>`;
      root.querySelector("#dk-prev").addEventListener("click", () => { if (i > 0) { i--; draw(); } });
      root.querySelector("#dk-next").addEventListener("click", () => { if (i < steps.length - 1) { i++; draw(); } });
      root.querySelector("#dk-reset").addEventListener("click", () => { i = 0; draw(); });
    }
    draw();
  }

  return { id: "dijkstra", title: "链路状态选路逐步演示", chapter: 3, summary: "在 6 节点拓扑上逐步执行 Dijkstra：每轮选择最小距离节点、松弛邻居、更新距离表，展示最短路径树如何生长。", mount };
})();
