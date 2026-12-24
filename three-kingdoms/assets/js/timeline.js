/* 大事编年渲染：分段、筛选 */
(function () {
  "use strict";
  var BANDS = [
    {t:"乱起", s:184, e:189, d:"黄巾倡乱·董卓入洛·州郡各据"},
    {t:"群雄", s:190, e:199, d:"关东起兵·迎都于许·袁曹争衡"},
    {t:"中原", s:200, e:208, d:"官渡定北方·赤壁成鼎足"},
    {t:"三足", s:209, e:220, d:"收荆益·失荆州·汉魏革命"},
    {t:"三国", s:221, e:249, d:"二帝并立·南征北伐·高陵变起"},
    {t:"归一", s:250, e:280, d:"司马氏专魏·蜀亡·晋代魏·吴亡"}
  ];
  var CATS = {all:"全部", war:"战争", politics:"政治·制度", figures:"人物", culture:"文化", economy:"经济民生"};

  function build() {
    var host = document.getElementById("tl-host");
    if (!host) return;
    var evs = [].concat(window.TL_A, window.TL_B, window.TL_C, window.TL_D)
      .sort(function (a, b) { return a.y - b.y; });
    var bi = 0;
    BANDS.forEach(function (band) {
      var list = evs.filter(function (e) { return e.y >= band.s && e.y <= band.e; });
      if (!list.length) return;
      var h = document.createElement("div");
      h.className = "tl-era";
      h.innerHTML = band.t + " · " + band.s + "—" + band.e + "<small>" + band.d + "</small>";
      host.appendChild(h);
      var wrap = document.createElement("div");
      wrap.className = "tl-list";
      list.forEach(function (e) {
        var a = document.createElement("div");
        a.className = "ev " + e.c;
        a.setAttribute("data-c", e.c);
        var tags = e.f.map(function (f) {
          return "<span class='f-tag f-" + f + "'>" + (window.FACTION[f] || f) + "</span>";
        }).join(" ");
        var xref = e.xref ? " <a href='" + e.xref + "'>▶ 详见战役解说</a>" : "";
        a.innerHTML =
          "<div class='year'>" + e.y + "<small>" + e.ny + "</small></div>" +
          "<div class='node'></div>" +
          "<div class='card'><h3>" + e.t + "<span class='tags'>" + tags + "</span></h3>" +
          "<p>" + e.x + xref + "</p><div class='cite'>" + e.s + "</div></div>";
        wrap.appendChild(a);
      });
      host.appendChild(wrap);
    });
    /* 筛选 */
    var chips = document.getElementById("tl-filters");
    Object.keys(CATS).forEach(function (k) {
      var b = document.createElement("button");
      b.className = "chip" + (k === "all" ? " on" : "");
      b.textContent = CATS[k];
      b.setAttribute("data-k", k);
      b.addEventListener("click", function () {
        chips.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        document.querySelectorAll("#tl-host .ev").forEach(function (e) {
          e.classList.toggle("hidden", k !== "all" && e.getAttribute("data-c") !== k);
        });
      });
      chips.appendChild(b);
    });
  }
  if (document.readyState !== "loading") build();
  else document.addEventListener("DOMContentLoaded", build);
})();
