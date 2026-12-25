/* svgkit.js — 原创示意图生成器（拓扑/协议栈/报文首部/时间轴/环）
   全部内联 SVG，使用 CSS 变量配色，随主题一致；无外部资源 */
window.CW = window.CW || {};
CW.svg = (function () {
  let _uid = 0;
  const uid = () => "sk" + (++_uid);
  const S = 'style="font-family:var(--sans);font-size:12px;fill:var(--ink)"';
  const SB = 'style="font-family:var(--sans);font-size:12.5px;font-weight:700;fill:var(--ink-strong)"';
  const SM = 'style="font-family:var(--mono);font-size:11.5px;fill:var(--ink)"';
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  function wrap(w, h, inner) {
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
  }
  function marker() {
    const id = uid();
    return { id, def: `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker></defs>` };
  }

  /* ---------- 拓扑图 ----------
     nodes: [{id,x,y,label,type:"host|server|router|switch|cloud|group",hl?}]
     edges: [{a,b,label?,dash?,both?}] 坐标为画布像素 */
  function topo({ w = 640, h = 280, nodes = [], edges = [], legend = true }) {
    const m = marker();
    const byId = {}; nodes.forEach(n => byId[n.id] = n);
    let out = m.def;
    // 边
    edges.forEach(e => {
      const A = byId[e.a], B = byId[e.b]; if (!A || !B) return;
      out += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="var(--muted)" stroke-width="${e.w || 1.6}" ${e.dash ? 'stroke-dasharray="5 4"' : ""} ${e.both ? `marker-start="url(#${m.id})" marker-end="url(#${m.id})"` : `marker-end="url(#${m.id})"`}/>`;
      if (e.label) {
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
        out += `<text x="${mx}" y="${my - 5}" text-anchor="middle" ${SM} style="font-family:var(--mono);font-size:11px;fill:var(--muted)" stroke="var(--surface)" stroke-width="3" paint-order="stroke">${esc(e.label)}</text>`;
      }
    });
    // 节点
    nodes.forEach(n => {
      const fill = n.hl ? "var(--accent-soft)" : "var(--surface)";
      const stroke = n.hl ? "var(--accent)" : "var(--ink-strong)";
      if (n.type === "router") {
        out += `<circle cx="${n.x}" cy="${n.y}" r="18" style="fill:${fill};stroke:${stroke};stroke-width:1.6"/>`;
        out += `<text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:${n.hl ? "var(--accent-deep)" : "var(--ink-strong)"}">R</text>`;
      } else if (n.type === "cloud") {
        out += `<ellipse cx="${n.x}" cy="${n.y}" rx="52" ry="24" style="fill:${fill};stroke:${stroke};stroke-width:1.6;stroke-dasharray:4 3"/>`;
        out += `<text x="${n.x}" y="${n.y + 4}" text-anchor="middle" ${SB}>${esc(n.label || "Internet")}</text>`;
      } else if (n.type === "server") {
        out += `<rect x="${n.x - 16}" y="${n.y - 20}" width="32" height="40" rx="4" style="fill:${fill};stroke:${stroke};stroke-width:1.6"/>`;
        out += `<line x1="${n.x - 10}" y1="${n.y - 10}" x2="${n.x + 10}" y2="${n.y - 10}" style="stroke:${stroke};stroke-width:1.4"/>`;
        out += `<line x1="${n.x - 10}" y1="${n.y}" x2="${n.x + 10}" y2="${n.y}" style="stroke:${stroke};stroke-width:1.4"/>`;
        out += `<circle cx="${n.x - 6}" cy="${n.y + 11}" r="2" style="fill:var(--accent)"/>`;
      } else if (n.type === "group") {
        out += `<rect x="${n.x - 30}" y="${n.y - 17}" width="60" height="34" rx="17" style="fill:${fill};stroke:${stroke};stroke-width:1.6"/>`;
        out += `<text x="${n.x}" y="${n.y + 4}" text-anchor="middle" ${SB}>${esc(n.label || "组")}</text>`;
      } else { // host / switch：矩形
        out += `<rect x="${n.x - 26}" y="${n.y - 15}" width="52" height="30" rx="5" style="fill:${fill};stroke:${stroke};stroke-width:1.6"/>`;
        out += `<text x="${n.x}" y="${n.y + 4.5}" text-anchor="middle" ${S}>${esc(n.label || "")}</text>`;
      }
      if (n.type !== "cloud" && n.type !== "group" && n.sub) {
        out += `<text x="${n.x}" y="${n.y + 34}" text-anchor="middle" ${SM}>${esc(n.sub)}</text>`;
      } else if (n.label && (n.type === "router")) {
        out += `<text x="${n.x}" y="${n.y + 34}" text-anchor="middle" ${S}>${esc(n.label)}</text>`;
      }
    });
    if (legend) {
      out += `<g style="font-size:11px;fill:var(--muted)"><circle cx="16" cy="${h - 12}" r="6" style="fill:var(--surface);stroke:var(--ink-strong)"/><text x="28" y="${h - 8}">路由器</text><rect x="76" y="${h - 18}" width="16" height="12" rx="3" style="fill:var(--surface);stroke:var(--ink-strong)"/><text x="98" y="${h - 8}">主机/服务器</text><line x1="176" y1="${h - 12}" x2="206" y2="${h - 12}" stroke="var(--muted)" stroke-width="1.6" marker-end="url(#${m.id})"/><text x="212" y="${h - 8}">数据流向</text></g>`;
    }
    return wrap(w, h, out);
  }

  /* ---------- 协议栈/封装 ----------
     layers: [{name, pdu, note?}] 自上而下 */
  function stack({ w = 620, layers = [] }) {
    const bh = 52, gap = 10, top = 8;
    const h = top * 2 + layers.length * (bh + gap);
    let out = "";
    layers.forEach((L, i) => {
      const y = top + i * (bh + gap);
      out += `<rect x="16" y="${y}" width="330" height="${bh}" rx="6" style="fill:${i % 2 ? "var(--surface)" : "var(--accent-soft)"};stroke:${i % 2 ? "var(--line)" : "var(--accent-line)"};stroke-width:1.4"/>`;
      out += `<text x="34" y="${y + 22}" ${SB}>${esc(L.name)}</text>`;
      if (L.note) out += `<text x="34" y="${y + 40}" style="font-size:11.5px;fill:var(--muted)">${esc(L.note)}</text>`;
      out += `<path d="M 350 ${y + bh / 2} L 386 ${y + bh / 2}" style="stroke:var(--accent);stroke-width:1.6" marker-end="url(#ar)"/>`;
      out += `<rect x="392" y="${y + 8}" width="${Math.max(90, (L.pdu || "").length * 13 + 24)}" height="${bh - 16}" rx="14" style="fill:var(--surface);stroke:var(--line);stroke-width:1.2"/>`;
      out += `<text x="${392 + Math.max(90, (L.pdu || "").length * 13 + 24) / 2}" y="${y + bh / 2 + 4.5}" text-anchor="middle" ${SM}>${esc(L.pdu || "")}</text>`;
    });
    out = `<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker></defs>` + out;
    out += `<text x="16" y="${h - 2}" style="font-size:11px;fill:var(--muted)">左：协议层；右：该层的协议数据单元（PDU）</text>`;
    return wrap(w, h, out);
  }

  /* ---------- 首部字段网格 ---------- */
  function headerGrid({ w = 640, title, rows }) {
    // rows: [[{name, bits, hl?}]] 每行 bits 之和应为 32
    const rh = 36, top = title ? 30 : 8;
    const h = top + rows.length * rh + 10;
    let out = "";
    if (title) out += `<text x="8" y="18" ${SB}>${esc(title)}</text>`;
    rows.forEach((cells, r) => {
      const y = top + r * rh;
      let x = 8; const total = cells.reduce((s, c) => s + c.bits, 0) || 32;
      cells.forEach(c => {
        const cw = (w - 16) * c.bits / total;
        out += `<rect x="${x}" y="${y}" width="${cw}" height="${rh}" style="fill:${c.hl ? "var(--accent-soft)" : "var(--surface)"};stroke:var(--ink-strong);stroke-width:1.2"/>`;
        const cx = x + cw / 2;
        if (cw > 66) {
          out += `<text x="${cx}" y="${y + 15}" text-anchor="middle" style="font-size:11.5px;font-weight:600;fill:var(--ink-strong)">${esc(c.name)}</text>`;
          out += `<text x="${cx}" y="${y + 29}" text-anchor="middle" ${SM}>${c.bits} bit</text>`;
        } else {
          out += `<text x="${cx}" y="${y + 15}" text-anchor="middle" style="font-size:10.5px;fill:var(--ink-strong)">${esc(c.name)}</text>`;
          out += `<text x="${cx}" y="${y + 28}" text-anchor="middle" style="font-family:var(--mono);font-size:9.5px;fill:var(--muted)">${c.bits}</text>`;
        }
        x += cw;
      });
    });
    return wrap(w, h, out);
  }
  const ipHeader = () => headerGrid({
    title: "IPv4 首部（固定部分 20 字节 = 160 bit）",
    rows: [
      [{ name: "版本", bits: 4 }, { name: "首部长度", bits: 4 }, { name: "服务类型 TOS/DSCP", bits: 8 }, { name: "总长度", bits: 16 }],
      [{ name: "标识", bits: 16 }, { name: "标志", bits: 3 }, { name: "片偏移", bits: 13 }],
      [{ name: "生存时间 TTL", bits: 8, hl: true }, { name: "协议", bits: 8, hl: true }, { name: "首部检验和", bits: 16 }],
      [{ name: "源地址", bits: 32 }],
      [{ name: "目的地址", bits: 32 }],
    ]
  });
  const ipv6Header = () => headerGrid({
    title: "IPv6 基本首部（固定 40 字节，无检验和、无分片字段）",
    rows: [
      [{ name: "版本", bits: 4 }, { name: "流量类别", bits: 8 }, { name: "流标签", bits: 20 }],
      [{ name: "有效载荷长度", bits: 16 }, { name: "下一个首部", bits: 8 }, { name: "跳限制", bits: 8, hl: true }],
      [{ name: "源地址", bits: 128 }],
      [{ name: "目的地址", bits: 128 }],
    ]
  });

  /* ---------- 时间轴 ---------- */
  function timeline({ events = [], w = null }) {
    const gap = 152, pad = 40;
    w = w || pad * 2 + (events.length - 1) * gap + 60;
    const h = 190, y = 92;
    let out = `<line x1="14" y1="${y}" x2="${w - 14}" y2="${y}" style="stroke:var(--accent-line);stroke-width:2.5"/>`;
    events.forEach((ev, i) => {
      const x = pad + i * gap;
      const up = i % 2 === 0;
      out += `<circle cx="${x}" cy="${y}" r="7" style="fill:var(--accent);stroke:var(--surface);stroke-width:2.5"/>`;
      out += `<line x1="${x}" y1="${up ? y - 12 : y + 12}" x2="${x}" y2="${up ? y - 30 : y + 30}" style="stroke:var(--muted);stroke-width:1.2"/>`;
      const ty = up ? y - 38 : y + 44;
      out += `<text x="${x}" y="${ty}" text-anchor="middle" style="font-family:var(--mono);font-size:13px;font-weight:700;fill:var(--accent-deep)">${esc(ev.year)}</text>`;
      const words = String(ev.text || "");
      for (let k = 0; k < Math.ceil(words.length / 9); k++) {
        out += `<text x="${x}" y="${ty + (up ? -17 : 17) + k * 15}" text-anchor="middle" style="font-size:11.5px;fill:var(--ink)">${esc(words.slice(k * 9, (k + 1) * 9))}</text>`;
      }
    });
    return wrap(w, h, out);
  }

  /* ---------- 环（Chord 指纹环） ----------
     nodes: [{id, label?, hl?}] 按 m=2^k 均布；arcs: [{from,to,label?}] 沿环顺时针 */
  function ring({ w = 560, nodes = [], arcs = [], m = 8 }) {
    const cx = w / 2, cy = 220, r = 150;
    let out = `<circle cx="${cx}" cy="${cy}" r="${r}" style="fill:none;stroke:var(--line);stroke-width:2"/>`;
    const pos = [];
    nodes.forEach((n, i) => {
      const a = -Math.PI / 2 + (i / m) * Math.PI * 2;
      const x = cx + r * Math.cos(a), yv = cy + r * Math.sin(a);
      pos.push({ x, y: yv, a });
      const fill = n.hl ? "var(--accent)" : "var(--surface)";
      const txt = n.hl ? "#fff" : "var(--ink-strong)";
      out += `<circle cx="${x}" cy="${yv}" r="15" style="fill:${fill};stroke:${n.hl ? "var(--accent-deep)" : "var(--ink-strong)"};stroke-width:1.6"/>`;
      out += `<text x="${x}" y="${yv + 4}" text-anchor="middle" style="font-family:var(--mono);font-size:11px;font-weight:700;fill:${txt}">${esc(n.id)}</text>`;
      const lx = cx + (r + 30) * Math.cos(a), ly = cy + (r + 30) * Math.sin(a);
      out += `<text x="${lx}" y="${ly + 4}" text-anchor="middle" style="font-size:11px;fill:var(--muted)">${esc(n.label || "")}</text>`;
    });
    const mk = marker(); out = mk.def + out;
    arcs.forEach(ar => {
      const fi = nodes.findIndex(n => String(n.id) === String(ar.from));
      const ti = nodes.findIndex(n => String(n.id) === String(ar.to));
      if (fi < 0 || ti < 0) return;
      const steps = ((ti - fi) % m + m) % m; if (steps === 0) return;
      const a0 = pos[fi].a, a1 = a0 + (steps / m) * Math.PI * 2;
      const rm = r * 0.55;
      const mx = cx + rm * Math.cos((a0 + a1) / 2), my = cy + rm * Math.sin((a0 + a1) / 2);
      out += `<path d="M ${pos[fi].x} ${pos[fi].y} Q ${mx} ${my} ${pos[ti].x} ${pos[ti].y}" style="fill:none;stroke:var(--accent);stroke-width:1.6;stroke-dasharray:5 4" marker-end="url(#${mk.id})"/>`;
      if (ar.label) out += `<text x="${mx}" y="${my - 6}" text-anchor="middle" style="font-size:11px;fill:var(--accent-deep);stroke:var(--surface);stroke-width:3;paint-order:stroke">${esc(ar.label)}</text>`;
    });
    return wrap(w, 440, out);
  }

  return { topo, stack, ipHeader, ipv6Header, headerGrid, timeline, ring, uid };
})();
