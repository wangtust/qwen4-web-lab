/* 春秋战国专题站 · 交互脚本（无依赖） */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 移动端导航 ---------- */
  var toggle = $(".nav-toggle"), nav = $(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
    });
  }

  /* ---------- 目录 scrollspy ---------- */
  var tocLinks = $$(".toc a");
  if (tocLinks.length) {
    var secs = tocLinks.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
    var spy = function () {
      var y = window.scrollY + 120, cur = secs[0];
      secs.forEach(function (s) { if (s.offsetTop <= y) cur = s; });
      tocLinks.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + cur.id); });
    };
    window.addEventListener("scroll", spy, { passive: true });
    spy();
  }

  /* ---------- 浮现 ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 选项卡 ---------- */
  $$("[data-tabs]").forEach(function (box) {
    var btns = $$("[data-tab]", box), panels = $$("[data-panel]", box);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
        panels.forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== b.getAttribute("data-tab"); });
      });
    });
  });

  /* ---------- 时代盘（首页） ---------- */
  var dial = $("#dial");
  if (dial) {
    var MIN = 221, MAX = 770;                 // 公元前
    var pos = function (y) { return (MAX - y) / (MAX - MIN) * 100; };

    /* 局势概说（示意性分段，边界从略） */
    var SEG = [
      [770, 686, "周室东迁", "平王东迁洛邑，王师仍为诸侯名义所共主"],
      [685, 644, "齐桓公霸", "管仲相齐，尊王攘夷，九合诸侯"],
      [643, 637, "霸主空悬", "桓公身后诸子争位；宋襄公欲代兴，泓之战而败"],
      [636, 629, "晋文公霸", "城濮一战退楚师，温之会请隧，遂主中原"],
      [628, 614, "秦穆公霸西戎", "用由余、百里奚，东进受阻乃向西发展"],
      [613, 591, "楚庄王霸", "邲之战败晋，问鼎中原，一鸣惊人"],
      [590, 547, "晋楚争霸", "晋六卿日强，楚令尹盛，诸侯莫适从"],
      [546, 476, "春秋晚期", "弭兵之会；吴楚迭盛；晋政在六卿，公室卑"],
      [506, 473, "吴越兴", "柏举入郢；越灭吴，观兵江淮，周元王赐胙命伯"],
      [475, 404, "战国初", "三家分晋之局已成；郑亡于韩；大夫执国命"],
      [403, 355, "三晋列诸侯", "周威烈王命韩赵魏为诸侯；变法次第展开"],
      [354, 342, "齐魏争衡", "桂陵、马陵两役，魏霸衰落，齐代兴"],
      [341, 289, "齐秦两强", "秦商鞅变法最强；齐稷下养士；苏秦张仪游列国"],
      [288, 262, "秦独强", "五国攻齐，齐仅存二城；秦向东扩张无阻"],
      [260, 230, "长平以后", "赵军四十余万丧于秦；六国无抗秦之力"],
      [229, 222, "秦灭六国", "韩、赵、燕、魏、楚相继亡"],
      [221, 221, "天下一统", "秦王政灭齐，号始皇帝"]
    ];
    var seg = function (y) {
      for (var i = SEG.length - 1; i >= 0; i--) if (y <= SEG[i][0] + 0 && y >= SEG[i][1]) return SEG[i];
      return SEG[SEG.length - 1];
    };

    /* 大事记（年份, 事, 类） */
    var EV = [
      [770, "周平王东迁洛邑，东周始", "周"],
      [707, "繻葛之战，郑伯射王中肩，王室权威扫地", "战"],
      [685, "齐桓公即位，任管仲", "齐"],
      [651, "葵丘之会，桓公霸业之盛", "盟"],
      [643, "齐桓公卒，五子争位，霸业中衰", "齐"],
      [638, "宋楚泓之战，襄公伤股而死", "战"],
      [636, "晋文公重耳即位", "晋"],
      [632, "城濮之战，晋文公退三舍而胜楚", "战"],
      [621, "秦穆公卒，以子车氏三良殉葬，霸业西止", "秦"],
      [606, "楚庄王观兵周疆，问鼎之大小轻重", "盟"],
      [597, "邲之战，楚败晋，庄王问鼎中原", "战"],
      [594, "鲁初税亩，宣私田，井田制坏之始", "经"],
      [591, "楚庄王卒（《史记》纪位二十三年）", "楚"],
      [575, "鄢陵之战，晋却楚师（楚共王时期）", "战"],
      [562, "鲁作三军，公室四分", "经"],
      [546, "宋向戌弭兵之会，晋楚共政", "盟"],
      [536, "郑子产铸刑书，公布成文法", "法"],
      [513, "晋铸刑鼎，宣尼非之", "法"],
      [506, "吴师入郢，楚几亡", "战"],
      [496, "越王勾践即位（在位约前496—前464）", "越"],
      [473, "越灭吴，勾践观兵徐州，号霸主", "战"],
      [475, "传统以为春秋战国分界之年（另有前481/453/403诸说）", "周"],
      [453, "韩赵魏灭智氏，三分其地，晋名实亡", "战"],
      [403, "周威烈王命韩赵魏为诸侯，三晋列大夫为诸侯", "周"],
      [386, "楚悼王用吴起变法（年份诸说前386—前382）", "法"],
      [376, "晋静公为家人，晋后绝祀（一说前349）", "晋"],
      [356, "秦孝公行商鞅第一次变法", "法"],
      [353, "桂陵之战，齐败魏（围魏救赵）", "战"],
      [350, "商鞅第二次变法：迁都咸阳，开阡陌", "法"],
      [341, "马陵之战，魏败，太子申被虏，庞涓死", "战"],
      [338, "秦孝公卒；商鞅车裂（人死法存）", "秦"],
      [334, "徐州相王：齐魏互相承认王号（魏惠王改元后元）", "纵"],
      [334, "苏秦说六国合纵（一说前333—前332；马王堆帛书或推后）", "纵"],
      [313, "张仪诈楚：商于之地六百里（前313—前311间）", "横"],
      [314, "齐乘燕乱入燕，几灭之", "战"],
      [307, "赵武灵王胡服骑射", "赵"],
      [284, "燕乐毅五国攻齐，下七十余城", "战"],
      [279, "田单火牛复齐；燕昭王卒", "战"],
      [278, "白起拔楚郢，楚迁陈；屈原赴江", "战"],
      [260, "长平之战，赵卒四十余万坑杀（数字存争议）", "战"],
      [257, "信陵君窃符救赵，却秦于邯郸", "战"],
      [256, "秦灭西周国", "周"],
      [249, "吕不韦灭东周，周亡", "周"],
      [246, "秦王政即位，年十三", "秦"],
      [233, "韩非死于秦（李斯遗药；《史记》）", "法"],
      [230, "内史腾灭韩，置颍川郡", "战"],
      [228, "王翦破赵，虏赵王迁", "战"],
      [223, "王翦、蒙武灭楚，虏负刍", "战"],
      [222, "王翦、王贲取辽东、代、广阳，燕王喜亡", "战"],
      [221, "王贲灭齐；天下一统，号始皇帝", "战"]
    ];
    var marks = [770, 707, 685, 651, 632, 606, 594, 536, 506, 473, 453, 403, 356, 341, 284, 260, 221];
    var input = $("input", dial);
    var yearEl = $(".dial-year .y", dial);
    var eraEl = $(".dial-year .p", dial);
    var hegEl = $(".dial-year .heg", dial);
    var evBox = $(".dial-events", dial);
    var markBox = $(".dial-marks", dial);
    var trackA = $(".era-a", dial), trackB = $(".era-b", dial);

    /* 时代区间底色（以 475 为界，示意） */
    trackA.style.left = pos(770) + "%"; trackA.style.width = (pos(476) - pos(770)) + "%";
    trackB.style.left = pos(475) + "%"; trackB.style.width = (pos(221) - pos(475)) + "%";

    marks.forEach(function (y) {
      var s = document.createElement("span");
      s.className = "tick";
      s.style.left = pos(y) + "%";
      s.setAttribute("aria-hidden", "true");
      markBox.appendChild(s);
    });
    var jumpBox = $(".dial-jumps", dial);
    var jumpBtns = [];
    [770, 651, 632, 475, 403, 356, 260, 221].forEach(function (y) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = "前" + y;
      b.addEventListener("click", function () { input.value = MAX - y; render(y); });
      jumpBox.appendChild(b); jumpBtns.push(b);
    });

    function eraName(y) {
      if (y >= 476) return "春秋（传统分期）";
      if (y >= 222) return "战国";
      return "秦 · 大一统";
    }
    function nearest(y) {
      var best = null, bd = 1e9;
      EV.forEach(function (e) {
        var d = Math.abs(e[0] - y);
        if (d < bd) { bd = d; best = e; }
      });
      return { e: best, d: bd };
    }
    function render(y) {
      yearEl.textContent = "前" + y;
      input.setAttribute("aria-valuetext", "公元前" + y + "年");
      eraEl.textContent = eraName(y);
      var s = seg(y);
      hegEl.innerHTML = "局势 · " + s[2] + "<br>" + s[3];
      var near = [];
      EV.forEach(function (e) { if (Math.abs(e[0] - y) <= 9) near.push(e); });
      near.sort(function (a, b) { return Math.abs(a[0] - y) - Math.abs(b[0] - y); });
      var html = near.slice(0, 3).map(function (e) {
        return '<div class="dial-ev' + (e[0] === y ? " now" : "") + '"><span class="ey">前' + e[0] + '</span><span class="et">' + e[1] + "</span></div>";
      }).join("");
      if (!html) {
        var n = nearest(y);
        html = '<div class="dial-ev"><span class="ey">前' + n.e[0] + '</span><span class="et">最近大事 · ' + n.e[1] + "</span></div>";
      }
      evBox.innerHTML = html;
      jumpBtns.forEach(function (b) { b.classList.toggle("on", b.textContent === "前" + y); });
    }
    var yOf = function (v) { return MAX - (+v); };
    input.addEventListener("input", function () { render(yOf(input.value)); });
    render(yOf(input.value));
  }

  /* ---------- 大事年表筛选（门类／时代＋关键词＋年代跳转） ---------- */
  var tl = $(".tl");
  if (tl) {
    var chips = $$(".filters button");
    var items = $$("li", tl);
    var kwInput = $(".tl-search");
    /* 第 5 轮：关键词匹配高亮——先解开旧 <mark>，再对可见条目内命中处包 <mark>；
       仅操作文本节点，不改 textContent 与 .unc 的 title，筛选语义不受影响 */
    var unwrapMarks = function (li) {
      $$("mark.tl-kwhl", li).forEach(function (m) {
        var p = m.parentNode;
        p.replaceChild(document.createTextNode(m.textContent), m);
        p.normalize();
      });
    };
    var highlightText = function (li, q) {
      var walker = document.createTreeWalker(li, NodeFilter.SHOW_TEXT, null);
      var nodes = [], n;
      while ((n = walker.nextNode())) {
        if (n.nodeValue.toLowerCase().indexOf(q) !== -1) nodes.push(n);
      }
      nodes.forEach(function (node) {
        var text = node.nodeValue, low = text.toLowerCase();
        var frag = document.createDocumentFragment(), pos = 0, idx;
        while ((idx = low.indexOf(q, pos)) !== -1) {
          if (idx > pos) frag.appendChild(document.createTextNode(text.slice(pos, idx)));
          var mk = document.createElement("mark");
          mk.className = "tl-kwhl";
          mk.textContent = text.slice(idx, idx + q.length);
          frag.appendChild(mk);
          pos = idx + q.length;
        }
        if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
        node.parentNode.replaceChild(frag, node);
      });
    };
    var apply = function () {
      var act = chips.filter(function (c) { return c.getAttribute("aria-pressed") === "true"; })[0];
      var f = act.getAttribute("data-f");
      var q = kwInput ? kwInput.value.trim().toLowerCase() : "";
      var n = 0;
      var shown = [];
      items.forEach(function (li) {
        var y = +li.getAttribute("data-year");
        var cat = li.getAttribute("data-cat");
        var ok = true;
        if (f === "all") ok = true;
        else if (f === "chunqiu") ok = y >= 476;
        else if (f === "zhanguo") ok = y < 476 && y >= 222;
        else if (f === "qin") ok = y < 222;
        else ok = cat === f;
        if (ok && q) ok = li.textContent.toLowerCase().indexOf(q) !== -1;
        li.hidden = !ok; if (ok) { n++; shown.push(li); }
      });
      items.forEach(unwrapMarks);
      if (q) shown.forEach(function (li) { highlightText(li, q); });
      var empty = $(".tl-empty");
      if (empty) empty.hidden = n !== 0;
      var count = $(".tl-count");
      if (count) count.textContent = n;
    };
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        chips.forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        c.setAttribute("aria-pressed", "true");
        apply();
      });
    });
    if (kwInput) {
      kwInput.addEventListener("input", apply);
      kwInput.addEventListener("search", apply);   /* 搜索框原生清除按钮 */
    }
    apply();

    /* 年代跳转：跳到 data-year 最接近的条目；先清除筛选以免目标被藏 */
    var jInput = $("#tl-jump-input"), jBtn = $(".tl-jump-btn");
    var jTimer = null;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var jump = function () {
      if (!jInput) return;
      var v = parseInt(jInput.value, 10);
      if (isNaN(v)) { jInput.focus(); return; }
      v = Math.max(221, Math.min(841, v));
      jInput.value = v;
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-f") === "all" ? "true" : "false"); });
      if (kwInput) kwInput.value = "";
      apply();
      var best = null, bd = 1e9;
      items.forEach(function (li) {
        var d = Math.abs(+li.getAttribute("data-year") - v);
        if (d < bd) { bd = d; best = li; }
      });
      if (!best) return;
      best.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      items.forEach(function (li) { li.classList.remove("tl-hit"); });
      best.classList.add("tl-hit");
      /* 第 5 轮：跳转落点微标注——落点条目非所查年份时标注「距所查年份最近」（恰中不标） */
      items.forEach(function (li) {
        var old = li.querySelector(".tl-near");
        if (old) old.parentNode.removeChild(old);
      });
      if (bd > 0) {
        var note = document.createElement("span");
        note.className = "tl-near";
        note.textContent = "距所查前" + v + "年最近（差" + bd + "年" + (bd > 1 ? "s" : "") + "）";
        best.appendChild(note);
      }
      clearTimeout(jTimer);
      jTimer = setTimeout(function () { best.classList.remove("tl-hit"); }, 2000);
    };
    if (jBtn) jBtn.addEventListener("click", jump);
    if (jInput) jInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); jump(); } });
  }
})();
