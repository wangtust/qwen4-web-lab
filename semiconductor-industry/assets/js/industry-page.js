/* 半导体产业史 · 产业链页：交互图解 / 商业模式 / 全球演进 / 数据 */
(function () {
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  var NODE_W = 148, NODE_H = 92, GAP = 38, X0 = 11, Y0 = 46;

  function chainSVG() {
    var n = SEMI.chain.length;
    var w = X0 * 2 + n * NODE_W + (n - 1) * GAP;
    var s = '<svg class="chain-svg" viewBox="0 0 ' + w + " 190\" role=\"group\" aria-label=\"产业链环节图\">";
    s += "<defs><marker id=\"ah\" viewBox=\"0 0 10 10\" refX=\"8\" refY=\"5\" markerWidth=\"7\" markerHeight=\"7\" orient=\"auto-start-reverse\"><path d=\"M0,0 L10,5 L0,10 z\" class=\"chain-arrow-head\"/></marker></defs>";
    SEMI.chain.forEach(function (c, i) {
      var x = X0 + i * (NODE_W + GAP);
      var y = Y0;
      if (i < n - 1) {
        var ax = x + NODE_W + 4, bx = x + NODE_W + GAP - 4, my = y + NODE_H / 2;
        s += '<line class="chain-arrow" x1="' + ax + '" y1="' + my + '" x2="' + bx + '" y2="' + my + '" marker-end="url(#ah)"/>';
      }
      s += '<g class="chain-node" data-stage="' + c.id + '" tabindex="0" role="button" aria-label="' + SEMI.esc(c.name) + '">' +
        '<rect x="' + x + '" y="' + y + '" width="' + NODE_W + '" height="' + NODE_H + '"/>' +
        '<text x="' + (x + 12) + '" y="' + (y + 22) + '" font-size="11" fill="#737b86">0' + (i + 1) + "</text>" +
        '<text x="' + (x + NODE_W / 2) + '" y="' + (y + 48) + '" font-size="17" text-anchor="middle" font-weight="700">' + SEMI.esc(c.name) + "</text>" +
        '<text class="cn-sub" x="' + (x + NODE_W / 2) + '" y="' + (y + 70) + '" text-anchor="middle">' + SEMI.esc(c.en) + "</text>" +
        "</g>";
    });
    s += "</svg>";
    return s;
  }

  function panelHTML(c) {
    var key = c.key.map(function (k) { return "<li>" + SEMI.esc(k) + "</li>"; }).join("");
    var cos = (c.companies || []).map(function (id) {
      return '<a class="tag" href="companies.html#co-' + id + '" style="text-decoration:none">' + SEMI.esc(SEMI.companyName(id)) + "</a>";
    }).join("") || '<span class="tag">—(材料环节未单独建站档案)</span>';
    var src = SEMI.srcLinks(c.src);
    return '' +
      "<h3>" + SEMI.esc(c.name) + "</h3>" +
      '<p class="cp-en">' + SEMI.esc(c.en) + "</p>" +
      "<p>" + SEMI.esc(c.desc) + "</p>" +
      '<div class="cp-cols"><div>' +
        "<h4>关键工艺 / 产品</h4><ul>" + key + "</ul>" +
        "<h4>瓶颈</h4><p>" + SEMI.esc(c.bottleneck) + "</p>" +
      "</div><div>" +
        "<h4>代表企业</h4><p>" + cos + "</p>" +
        (src ? "<h4>来源</h4><p class=\"tech-src\">" + src + "</p>" : "") +
      "</div></div>";
  }

  function selectStage(id) {
    var c = SEMI.chain.filter(function (x) { return x.id === id; })[0] || SEMI.chain[0];
    var panel = document.getElementById("chain-panel");
    if (panel) panel.innerHTML = panelHTML(c);
    var nodes = document.querySelectorAll(".chain-node");
    nodes.forEach(function (g) { g.classList.toggle("on", g.getAttribute("data-stage") === c.id); });
  }

  function boot() {
    var svgBox = document.getElementById("chain-svg");
    if (svgBox) {
      svgBox.innerHTML = chainSVG();
      svgBox.addEventListener("click", function (e) {
        var g = e.target.closest(".chain-node");
        if (g) selectStage(g.getAttribute("data-stage"));
      });
      svgBox.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          var g = e.target.closest(".chain-node");
          if (g) { e.preventDefault(); selectStage(g.getAttribute("data-stage")); }
        }
      });
      var initial = "materials";
      if (location.hash && location.hash.indexOf("#stage-") === 0) initial = location.hash.slice(7);
      selectStage(initial);
    }

    /* 商业模式 */
    var mg = document.getElementById("model-grid");
    if (mg) {
      mg.innerHTML = SEMI.models.map(function (m) {
        var ex = m.examples.map(function (id) {
          return '<a class="tag" href="companies.html#co-' + id + '" style="text-decoration:none">' + SEMI.esc(SEMI.companyName(id)) + "</a>";
        }).join("");
        return '' +
          '<article class="model-card" id="model-' + m.id + '">' +
            "<h3>" + SEMI.esc(m.name) + "</h3>" +
            '<p class="mk-en">' + SEMI.esc(m.en) + "</p>" +
            "<p>" + SEMI.esc(m.desc) + "</p>" +
            '<p class="era-stat">' + SEMI.esc(m.era) + "</p>" +
            "<h4 style=\"font-size:.86rem;color:#737b86;margin:12px 0 6px;font-weight:500\">代表企业</h4><p>" + ex + "</p>" +
          "</article>";
      }).join("");
    }

    /* 全球演进 */
    var el = document.getElementById("era-narrative");
    if (el) {
      el.innerHTML = '<div class="era-list">' + SEMI.erasNarrative.map(function (e) {
        return '' +
          '<div class="era-item">' +
            '<span class="era-period">' + SEMI.esc(e.period) + "</span>" +
            "<h3>" + SEMI.esc(e.title) + "</h3>" +
            "<p>" + SEMI.esc(e.text) + "</p>" +
            '<p class="era-stat">' + SEMI.esc(e.stat) + "</p>" +
          "</div>";
      }).join("") + "</div>";
    }

    /* 数据条 */
    var st = document.getElementById("stat-strip");
    if (st) {
      st.innerHTML = SEMI.stats.map(function (x) {
        var s = x.s ? ' · <a href="sources.html#' + x.s + '">' + SEMI.esc(SEMI.srcLabel(x.s)) + "</a>" : "";
        return '<div><div class="sv">' + x.v + '</div><div class="sl">' + SEMI.esc(x.l) + s + "</div></div>";
      }).join("");
    }
  }
  if (document.getElementById("chain-svg")) { boot(); } else { document.addEventListener("DOMContentLoaded", boot); }
})();
