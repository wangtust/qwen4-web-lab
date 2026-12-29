/* 半导体产业史 · 首页：统计与精选里程碑 */
(function () {
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  function boot() {
    var box = document.getElementById("home-stats");
    if (box) {
      var years = SEMI.events.map(function (e) { return e.y; });
      var min = Math.min.apply(null, years), max = Math.max.apply(null, years);
      var items = [
        { v: min + "–" + max, l: "时间跨度(年)" },
        { v: String(SEMI.events.length), l: "时间轴事件(均标注来源)" },
        { v: String(SEMI.companies.length), l: "企业档案" },
        { v: String(SEMI.techs.length), l: "技术专题" },
        { v: String(SEMI.sources.length), l: "核实来源(查阅于 " + SEMI.meta.accessed + ")" }
      ];
      box.innerHTML = items.map(function (x) {
        return '<div><div class="num">' + x.v + '</div><div class="lab">' + x.l + "</div></div>";
      }).join("");
    }

    var feat = document.getElementById("home-features");
    if (feat) {
      var cards = [
        { no: "01", href: "timeline.html", t: "可筛选时间轴", d: min + "–" + max + " 年的 " + SEMI.events.length + " 个事件,按时代、技术轨道与「发明/商用/量产」类型筛选;每条事件附口径备注与来源链接。" },
        { no: "02", href: "companies.html", t: "企业档案", d: SEMI.companies.length + " 家企业与机构的转折、产品与影响：从贝尔实验室、仙童到台积电、ASML、中芯国际,可按地区与商业模式筛选。" },
        { no: "03", href: "technology.html", t: "技术专题", d: "晶体管、集成电路、CMOS、微处理器、DRAM/NAND、光刻、FinFET/GAA、Chiplet、先进封装、HBM、AI 加速器,以及 RISC-V、EDA、材料与晶圆——共 14 个专题:原理、瓶颈与里程碑。" },
        { no: "04", href: "industry.html", t: "产业链图解", d: "材料→设备→设计→制造→封测→应用的交互图解;IDM/Fabless/Foundry 模式对比与全球产业演进叙事。" }
      ];
      feat.innerHTML = cards.map(function (c) {
        return '' +
          '<article class="card"><span class="card-no">' + c.no + "</span>" +
          '<h3><a href="' + c.href + '">' + c.t + "</a></h3><p>" + c.d + "</p>" +
          '<span class="card-go">进入 →</span></article>';
      }).join("");
    }

    /* 精选里程碑 */
    var picks = document.getElementById("home-picks");
    if (picks) {
      var ids = ["ev-1947-transistor", "ev-1958-ic", "ev-1971-cpu", "ev-1987-ind", "ev-2022-node", "ev-2025-ind"];
      /* 事件 id 规则：y-tr;上面 ids 仅用于定位,找不到则按标题关键词兜底 */
      var wanted = [
        [1947, "点接触晶体管"], [1958, "首块集成电路"], [1971, "Intel 4004"],
        [1987, "台积电成立"], [2022, "3nm GAA"], [2025, "7917"]
      ];
      var html = "";
      wanted.forEach(function (w) {
        var e = SEMI.events.filter(function (x) { return x.y === w[0] && x.t.indexOf(w[1]) !== -1; })[0];
        if (!e) return;
        html += '<li><a href="timeline.html#ev-' + e.y + "-" + e.tr + '"><span class="tl-year" style="font-size:1.05rem">' + SEMI.esc(e.ylab || e.y) + "</span> " + SEMI.esc(e.t) + " " + SEMI.badge(e.ty) + "</a></li>";
      });
      picks.innerHTML = "<ul style=\"list-style:none;padding:0\">" + html + "</ul>";
    }
  }
  if (document.getElementById("home-stats")) { boot(); } else { document.addEventListener("DOMContentLoaded", boot); }
})();
