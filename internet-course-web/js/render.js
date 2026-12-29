/* render.js — 内容块渲染器：数据 → HTML（内容与界面分离的核心） */
window.CW = window.CW || {};
CW.render = (function () {
  const esc = (s) => String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* 内联语法：**粗体**、`代码`、[文字](#/route)、[文字](rfcNNNN)、[文字](https://...) */
  function inline(text) {
    let s = esc(text);
    s = s.replace(/`([^`]+)`/g, (m, c) => `<code>${c}</code>`);
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, target) => {
      if (/^#\//.test(target)) return `<a href="${target}">${label}</a>`;
      const rfc = target.match(/^rfc(\d+)$/i);
      if (rfc) return `<a href="https://www.rfc-editor.org/info/rfc${rfc[1]}" target="_blank" rel="noopener">${label}</a>`;
      if (/^https?:\/\//.test(target)) return `<a href="${target}" target="_blank" rel="noopener">${label}</a>`;
      return label;
    });
    return s;
  }

  const NOTE_LABEL = { myth: "常见误区", history: "历史技术", extra: "补充", tip: "提示" };

  function block(b, ctx) {
    ctx = ctx || {};
    switch (b.t) {
      case "p": return `<p>${inline(b.text)}</p>`;
      case "h3": {
        const id = (ctx.idPrefix || "blk") + "-h" + (ctx.i != null ? ctx.i : Math.random());
        return `<h3 class="blk-h" id="${id}" data-anchor="${id}">${inline(b.text)}</h3>`;
      }
      case "list": {
        const tag = b.ordered ? "ol" : "ul";
        return `<${tag}>${b.items.map(i => `<li>${inline(i)}</li>`).join("")}</${tag}>`;
      }
      case "steps":
        return `<ol class="steps">${b.items.map(it =>
          `<li><span class="st-t">${inline(it.t)}</span>${inline(it.d || "")}</li>`).join("")}</ol>`;
      case "table": {
        const rows = b.rows.map((r, ri) =>
          `<tr${r && r.__hl ? ' class="hl"' : ""}>${(r.__hl ? r.cells : r).map(c => `<td>${inline(c)}</td>`).join("")}</tr>`).join("");
        return `<div class="tbl-wrap"><table class="tbl${b.mono ? " mono" : ""}">${b.caption ? `<caption>${inline(b.caption)}</caption>` : ""}${b.head ? `<thead><tr>${b.head.map(h => `<th>${inline(h)}</th>`).join("")}</tr></thead>` : ""}<tbody>${rows}</tbody></table></div>`;
      }
      case "note": {
        const kind = NOTE_LABEL[b.kind] ? b.kind : "tip";
        return `<div class="note note-${kind}"><span class="note-tag">${NOTE_LABEL[kind]}</span>${b.title ? `<span class="note-title">${inline(b.title)}</span>` : ""}<p>${inline(b.text)}</p></div>`;
      }
      case "term":
        return `<div class="term-card"><span class="tc-name">${esc(b.term)}</span>${b.en ? `<span class="tc-en">${esc(b.en)}</span>` : ""}<div>${inline(b.def)}</div></div>`;
      case "fig": {
        const kit = b.kit;
        let svg = "";
        if (kit === "topo") svg = CW.svg.topo(b.params || {});
        else if (kit === "stack") svg = CW.svg.stack(b.params || {});
        else if (kit === "ipheader") svg = CW.svg.ipHeader();
        else if (kit === "ipv6header") svg = CW.svg.ipv6Header();
        else if (kit === "timeline") svg = CW.svg.timeline(b.params || {});
        else if (kit === "ring") svg = CW.svg.ring(b.params || {});
        else if (kit === "grid") svg = CW.svg.headerGrid(b.params || {});
        else if (kit === "aseq") svg = CW.anim.seq(b.params || {});
        else if (kit === "atopo") svg = CW.anim.topo(b.params || {});
        else if (kit === "acurve") svg = CW.anim.curve(b.params || {});
        else if (kit === "aring") svg = CW.anim.ring(b.params || {});
        else if (kit === "abucket") svg = CW.anim.bucket(b.params || {});
        else return `<div class="empty">未知示意图类型：${esc(kit)}</div>`;
        const anim = /^(aseq|atopo|acurve|aring|abucket)$/.test(kit);
        const replay = anim ? `<span class="anim-bar"><button type="button" class="bm-btn anim-replay" data-anim-replay>↻ 重播</button></span>` : "";
        return `<figure class="figbox${anim ? " animfig" : ""}"><div class="fig-inner">${svg}</div>${anim ? `<div class="capline" data-capline></div>` : ""}<figcaption class="fig-cap"><b>图：</b>${inline(b.caption || "")}${replay}</figcaption></figure>`;
      }
      case "anim":
        return `<figure class="figbox animfig"><div class="fig-inner">${b.html}</div><div class="capline" data-capline></div><figcaption class="fig-cap"><b>图：</b>${inline(b.caption || "")}<span class="anim-bar"><button type="button" class="bm-btn anim-replay" data-anim-replay>↻ 重播</button></span></figcaption></figure>`;
      case "svg":
        return `<figure class="figbox"><div class="fig-inner">${b.html}</div>${b.caption ? `<figcaption class="fig-cap"><b>图：</b>${inline(b.caption)}</figcaption>` : ""}</figure>`;
      case "code":
        return `<pre class="codeblock">${b.caption ? `<span class="cap">${esc(b.caption)}</span>` : ""}${esc(b.text)}</pre>`;
      case "lab":
        return `<div class="labbox" data-lab="${esc(b.id)}"><div class="lab-head"><span class="lab-badge">实验</span><span data-lab-title>${esc(b.id)}</span><a class="lab-open" href="#/labs/${esc(b.id)}">独立打开 ↗</a></div><div class="lab-body" data-lab-mount></div>${b.note ? `<div class="lab-body" style="padding-top:0"><div class="lab-note">${inline(b.note)}</div></div>` : ""}</div>`;
      default:
        return `<div class="empty">未知内容块类型：${esc(b.t)}</div>`;
    }
  }

  function blocks(list, ctx) {
    return (list || []).map((b, i) => block(b, Object.assign({}, ctx, { i }))).join("\n");
  }

  /* 收集节内 h3 锚点（用于"本节导览"） */
  function anchors(list, secId) {
    const out = [];
    (list || []).forEach((b, i) => { if (b.t === "h3") out.push({ id: `${secId}-h${i}`, text: b.text }); });
    return out;
  }

  return { esc, inline, block, blocks, anchors, NOTE_LABEL };
})();
