/* 半导体产业史 · 技术专题页：目录与渲染 */
(function () {
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }

  function msHTML(m) {
    return '<li><span class="my">' + SEMI.esc(m.y) + "</span><span>" + SEMI.esc(m.t) + " " + SEMI.badge(m.ty) + "</span></li>";
  }

  function boot() {
    var toc = document.getElementById("tech-toc");
    var main = document.getElementById("tech-main");
    if (!toc || !main) return;

    var tocH = "", mainH = "";
    SEMI.techs.forEach(function (t, i) {
      tocH += '<a href="#tech-' + t.id + '">' + SEMI.esc(t.name) + "</a>";
      var pr = t.principle.map(function (p) { return "<p>" + SEMI.esc(p) + "</p>"; }).join("");
      var lin = t.lineage ? '<p class="tech-h">技术谱系</p><ul class="tech-ms">' + t.lineage.map(msHTML).join("") + "</ul>" : "";
      var fr = t.frontier ? '<p class="tech-h">前沿观察</p><ul>' + t.frontier.map(function (f) { return "<li>" + SEMI.esc(f) + "</li>"; }).join("") + "</ul>" : "";
      var bn = t.bottleneck.map(function (b) { return "<li>" + SEMI.esc(b) + "</li>"; }).join("");
      var ms = t.milestones.map(msHTML).join("");
      var cos = t.companies.map(function (id) {
        return '<a href="companies.html#co-' + id + '">' + SEMI.esc(SEMI.companyName(id)) + "</a>";
      }).join("");
      var src = SEMI.srcLinks(t.src);
      mainH += '' +
        '<section class="tech-section" id="tech-' + t.id + '">' +
          "<h2>" + SEMI.esc(t.name) + "</h2>" +
          '<p class="tech-en">' + SEMI.esc(t.en) + "</p>" +
          '<p class="tech-lede">' + SEMI.esc(t.lede) + "</p>" +
          '<p class="tech-h">原理</p>' + pr + lin +
          '<p class="tech-h">瓶颈与挑战</p><ul>' + bn + "</ul>" + fr +
          '<p class="tech-h">关键里程碑(发明 / 商用 / 量产)</p><ul class="tech-ms">' + ms + "</ul>" +
          '<p class="tech-h">相关企业</p><div class="tech-companies">' + cos + "</div>" +
          (src ? '<p class="tech-src">来源：' + src + "</p>" : "") +
        "</section>";
    });
    toc.innerHTML = tocH;
    main.innerHTML = mainH;

    /* 目录高亮(点击)与滚动监听 */
    var links = toc.querySelectorAll("a");
    function setActive(id) {
      links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + id); });
    }
    links.forEach(function (a) {
      a.addEventListener("click", function () { setActive(a.getAttribute("href").slice(1)); });
    });
    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
      }, { rootMargin: "-20% 0px -70% 0px" });
      SEMI.techs.forEach(function (t) {
        var el = document.getElementById("tech-" + t.id);
        if (el) obs.observe(el);
      });
    }
    if (location.hash && location.hash.indexOf("#tech-") === 0) {
      setActive(location.hash.slice(1));
      var el = document.querySelector(location.hash);
      if (el) setTimeout(function () { el.scrollIntoView(); }, 60);
    }
  }
  if (document.getElementById("tech-toc")) { boot(); } else { document.addEventListener("DOMContentLoaded", boot); }
})();
