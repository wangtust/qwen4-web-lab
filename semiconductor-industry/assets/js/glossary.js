/* 半导体产业史 · 术语表页:分组渲染 + 搜索 */
(function () {
  var state = { q: "", g: "all" };
  function boot() {
    var box = document.getElementById("gl-list");
    var count = document.getElementById("gl-count");
    if (!box) return;
    var groups = document.getElementById("gl-groups");
    var h = '<button class="fbtn" data-g="all" aria-pressed="true">全部</button>';
    SEMI.glossary.forEach(function (x, i) { h += '<button class="fbtn" data-g="' + i + '" aria-pressed="false">' + SEMI.esc(x.g) + "</button>"; });
    groups.innerHTML = h;

    function render() {
      var q = state.q.trim().toLowerCase();
      var html = "";
      var n = 0;
      SEMI.glossary.forEach(function (x, i) {
        if (state.g !== "all" && String(i) !== state.g) return;
        var items = x.items.filter(function (it) {
          if (!q) return true;
          return (it[0] + " " + it[1]).toLowerCase().indexOf(q) !== -1;
        });
        if (!items.length) return;
        n += items.length;
        html += '<section class="src-group"><h2>' + SEMI.esc(x.g) + "</h2>";
        items.forEach(function (it) {
          html += '<div class="src-item"><span class="src-id">' + SEMI.esc(it[0]) + '</span><span class="src-title" style="color:var(--tx-2)">' + SEMI.esc(it[1]) + "</span></div>";
        });
        html += "</section>";
      });
      box.innerHTML = n ? html : '<p class="empty-hint">没有匹配的术语。</p>';
      count.textContent = "共 " + SEMI.glossary.reduce(function (a, x) { return a + x.items.length; }, 0) + " 条,当前显示 " + n + " 条";
    }

    groups.addEventListener("click", function (e) {
      var b = e.target.closest(".fbtn");
      if (!b) return;
      state.g = b.getAttribute("data-g");
      groups.querySelectorAll(".fbtn").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      render();
    });
    document.getElementById("gl-q").addEventListener("input", function () { state.q = this.value; render(); });
    render();
  }
  if (document.readyState !== "loading") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
