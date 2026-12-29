/* 半导体产业史 · 来源页：分组渲染 */
(function () {
  var GROUPS = [
    { id: "official", name: "一、企业官方档案 / 新闻室 / 年报", desc: "优先级最高：企业自述的成立、发布与量产信息。注意企业公告常带营销口径(如「全球首个」),本站在时间轴中并列呈现不同口径。" },
    { id: "museum", name: "二、博物馆 / 学术论文 / 专利机构", desc: "Computer History Museum、IEEE(Spectrum/RESONANCE/IEDM)、Nature 系列、ETHW 里程碑、日本半导体博物馆、DPMA、ISCA 论文等,用于交叉核对与原始细节。" },
    { id: "std", name: "三、行业组织与标准", desc: "SIA(全球销售额)、JEDEC(HBM 标准)、UCIe(Chiplet 互连)等;销售额存在 SIA/WSTS 修订差异,文中已注明。" },
    { id: "policy", name: "四、政府与政策", desc: "CHIPS 法案(CRS)、实体清单(美国商务部)、BIS 出口管制规则原文(联邦公报 89 FR 96830 等,含 2024-12-02「12·2」规则)、大基金三期(路透报道)等。" },
    { id: "wiki", name: "五、百科交叉核对(Wikipedia)", desc: "仅用于交叉核对与补充线索;凡与官方/学术来源冲突处,以官方/学术为准并在时间轴备注中说明。" },
    { id: "media", name: "六、媒体交叉核对", desc: "路透、韩联社、EE Times、财新等,用于补充报道日期与口径差异(如 Mate 60「未发先售」日期、三大存储厂 HBM4 量产先后、4004 芯片面积、NVIDIA 市值突破日)。" }
  ];

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  function boot() {
    var box = document.getElementById("src-list");
    if (!box) return;
    var html = "";
    GROUPS.forEach(function (g) {
      var items = SEMI.sources.filter(function (s) { return s.g === g.id; });
      if (!items.length) return;
      html += '<section class="src-group" id="grp-' + g.id + '"><h2>' + g.name + '</h2><p class="sg-desc">' + g.desc + "(" + items.length + " 条)</p>";
      items.forEach(function (s) {
        html += '' +
          '<div class="src-item" id="' + s.id + '">' +
            '<span class="src-id">' + s.id + "</span>" +
            '<span class="src-title"><a href="' + s.u + '" target="_blank" rel="noopener">' + SEMI.esc(s.t) + "</a></span>" +
            '<span class="src-pub">' + SEMI.esc(s.p) + " · 查阅日期 " + s.a + "</span>" +
            '<span class="src-used">用途：' + SEMI.esc(s.used) + "</span>" +
          "</div>";
      });
      html += "</section>";
    });
    box.innerHTML = html;
  }
  if (document.getElementById("src-list")) { boot(); } else { document.addEventListener("DOMContentLoaded", boot); }
})();
