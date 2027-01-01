/* 秦 · 玄色帝国 —— 全站交互脚本（无依赖，离线可用） */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 移动端导航 ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".mainnav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "收起 ✕" : "目录 ☰";
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && nav.classList.contains("open")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "目录 ☰";
      }
    });
  }

  /* ---------- 滚动入场 ---------- */
  if (!reduced && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".rise").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".rise").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 手风琴 ---------- */
  document.querySelectorAll(".acc-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      var open = btn.getAttribute("aria-expanded") === "true";
      var group = btn.closest(".acc");
      if (group && group.dataset.single !== "false") {
        group.querySelectorAll(".acc-btn").forEach(function (b) {
          if (b !== btn) {
            b.setAttribute("aria-expanded", "false");
            var p = document.getElementById(b.getAttribute("aria-controls"));
            if (p) p.hidden = true;
          }
        });
      }
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      if (panel) panel.hidden = open;
    });
  });

  /* ---------- 选项卡 ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (root) {
    var btns = root.querySelectorAll(".tab-btn");
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (x) { x.setAttribute("aria-selected", "false"); });
        b.setAttribute("aria-selected", "true");
        root.querySelectorAll(".tab-panel").forEach(function (p) { p.hidden = true; });
        var target = document.getElementById(b.dataset.panel);
        if (target) target.hidden = false;
      });
    });
  });

  /* ---------- 选项卡键盘导航：←/→/Home/End（WAI-ARIA APG，第七轮优化 · 流水线第 6 轮） ----------
     全站 data-tabs 统一生效（rise 都邑、standards 赏析、system 两 Tabs、infrastructure 线路等）。
     自动激活模式：方向键移动焦点并选中；roving tabindex（选中项 0、余项 -1）同步维护。 */
  document.querySelectorAll("[data-tabs]").forEach(function (root) {
    var list = root.querySelector(".tab-btns[role='tablist']") || root.querySelector(".tab-btns");
    if (!list) return;
    var btns = Array.prototype.slice.call(root.querySelectorAll(".tab-btn"));
    if (!btns.length) return;
    function syncTabindex() {
      btns.forEach(function (b) {
        b.setAttribute("tabindex", b.getAttribute("aria-selected") === "true" ? "0" : "-1");
      });
    }
    btns.forEach(function (b) { b.addEventListener("click", syncTabindex); });
    list.addEventListener("keydown", function (e) {
      var idx = btns.indexOf(document.activeElement);
      if (idx < 0) return;
      var n = btns.length, next = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % n;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + n) % n;
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = n - 1;
      if (next === null) return;
      e.preventDefault();
      btns[next].focus();
      btns[next].click();
    });
    syncTabindex();
  });

  /* ---------- rise 都邑迁徙：路线图随选项卡点亮（第 5 轮优化，流水线第 5 轮） ---------- */
  document.querySelectorAll(".cap-route").forEach(function (fig) {
    var stops = fig.querySelectorAll(".cap-stop");
    var root = fig.closest("section") || document;
    function sync(cap) {
      stops.forEach(function (s) { s.classList.toggle("on", s.getAttribute("data-cap") === cap); });
    }
    root.querySelectorAll(".tab-btn[data-cap]").forEach(function (b) {
      b.addEventListener("click", function () { sync(b.getAttribute("data-cap")); });
    });
    var sel = root.querySelector('.tab-btn[aria-selected="true"][data-cap]');
    sync(sel ? sel.getAttribute("data-cap") : (stops.length ? stops[0].getAttribute("data-cap") : ""));
  });

  /* ---------- 组织图节点键盘可查 ---------- */
  document.querySelectorAll(".org-node").forEach(function (n) {
    n.setAttribute("tabindex", "0");
  });

  /* ---------- 组织图 tooltip 触屏可达：点按/回车切换展开（第 4 轮） ---------- */
  document.querySelectorAll(".org-node").forEach(function (n) {
    function toggleTip() {
      var open = n.classList.contains("tip-open");
      document.querySelectorAll(".org-node.tip-open").forEach(function (o) { o.classList.remove("tip-open"); });
      if (!open) n.classList.add("tip-open");
    }
    n.addEventListener("click", toggleTip);
    n.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleTip(); }
    });
  });

  /* ---------- 度量衡换算器 ---------- */
  var DIMS = {
    len: { name: "长度", unitMod: "厘米", units: { "寸": 2.3192, "尺": 23.192, "丈": 231.92 } },
    vol: { name: "容量", unitMod: "毫升", units: { "升": 202.15, "斗": 2021.5 } },
    wei: { name: "重量", unitMod: "克", units: { "铢": 0.651, "两": 15.62, "斤": 250 } }
  };
  var conv = document.querySelector(".converter");
  if (conv) {
    var dimSel = conv.querySelector("[data-conv-dim]");
    var unitA = conv.querySelector("[data-conv-a]");
    var unitB = conv.querySelector("[data-conv-b]");
    var input = conv.querySelector("[data-conv-in]");
    var outBox = conv.querySelector("[data-conv-out]");
    var noteBox = conv.querySelector("[data-conv-note]");
    if (!dimSel || !unitA || !unitB || !input || !outBox || !noteBox) return;
    function fillUnits() {
      var dim = DIMS[dimSel.value];
      [unitA, unitB].forEach(function (sel, i) {
        var cur = sel.value;
        sel.innerHTML = "";
        Object.keys(dim.units).forEach(function (u) {
          var o = document.createElement("option");
          o.value = u; o.textContent = u + "（≈" + dim.units[u] + " " + dim.unitMod + "）";
          sel.appendChild(o);
        });
        if (dim.units[cur]) sel.value = cur; else sel.value = Object.keys(dim.units)[i === 0 ? 0 : Object.keys(dim.units).length - 1];
      });
      convert();
    }
    function fmt(v) {
      if (!isFinite(v)) return "—";
      var s = v >= 100 ? Math.round(v) : v >= 10 ? +v.toFixed(1) : +v.toFixed(2);
      return s.toLocaleString("zh-CN");
    }
    function convert() {
      var dim = DIMS[dimSel.value];
      var a = parseFloat(input.value);
      if (isNaN(a)) { outBox.innerHTML = "—"; return; }
      var base = a * dim.units[unitA.value];
      var v = base / dim.units[unitB.value];
      outBox.innerHTML = fmt(v) + " " + unitB.value +
        " <small>≈ " + fmt(base) + " " + dim.unitMod + "（" + unitA.value + "→" + unitB.value + "）</small>";
    }
    function note() {
      var d = dimSel.value;
      var notes = {
        len: "基准：商鞅方升铭文与实测折算，秦一尺≈23.192 厘米（六尺为步，舆六尺）。",
        vol: "基准：商鞅方升实测一升≈202.15 毫升（十六又五分之一立方寸）；秦权量铭折算一升≈200 毫升。",
        wei: "基准：秦权自铭实测折算，一斤=十六两≈250 克；一两=二十四铢。"
      };
      noteBox.textContent = notes[d];
    }
    dimSel.addEventListener("change", function () { fillUnits(); note(); });
    [unitA, unitB, input].forEach(function (el) { el.addEventListener("input", convert); });
    fillUnits(); note();
  }

  /* ---------- 考古时间轴筛选 ---------- */
  var tl = document.querySelector(".timeline-filter");
  if (tl) {
    var items = document.querySelectorAll(".tl-item");
    tl.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        tl.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        var f = b.dataset.filter;
        items.forEach(function (it) {
          var show = f === "all" || it.dataset.type === f || (f === "jiao" && it.dataset.type === "jiao");
          it.style.display = show ? "" : "none";
        });
      });
    });
  }

  /* ---------- 时间轴时代跳转：先恢复「全部」筛选，确保目标条目可见 ---------- */
  document.querySelectorAll(".tl-jump a[href^='#']").forEach(function (a) {
    a.addEventListener("click", function () {
      var allBtn = document.querySelector('.timeline-filter button[data-filter="all"]');
      if (allBtn && allBtn.getAttribute("aria-pressed") !== "true") allBtn.click();
    });
  });

  /* ---------- 三十六郡：按今省区筛选/高亮（数据标签见 system.html 与 SOURCES.md） ---------- */
  var pf = document.querySelector(".prov-filter");
  if (pf) {
    var junCells = document.querySelectorAll("#jun-table td[data-prov]");
    var provCount = pf.querySelector("[data-prov-count]");
    pf.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        pf.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        var p = b.dataset.prov;
        var n = 0;
        junCells.forEach(function (td) {
          var provs = (td.getAttribute("data-prov") || "").split(" ");
          var hit = p !== "all" && provs.indexOf(p) >= 0;
          if (hit) n++;
          td.classList.toggle("prov-hit", hit);
          td.classList.toggle("prov-dim", p !== "all" && !hit);
        });
        if (provCount) provCount.textContent = p === "all" ? "" : "共 " + n + " 郡";
      });
    });
  }

  /* ---------- 六国统一互动地图 ---------- */
  var mapRoot = document.querySelector("[data-map]");
  if (mapRoot) initMap(mapRoot);

  function initMap(root) {
    var STATES = {
      qin:  { name: "秦", color: "#b03a26", capital: "咸阳（今陕西咸阳）", fall: 0,
              note: "灭六国的主角。自前770年秦襄公受封诸侯，至前206年子婴降，立国五百六十余年；商鞅变法后富国强兵，前230年起十年间依次灭六国。" },
      han:  { name: "韩", color: "#5f7d8c", capital: "新郑（今河南新郑）", fall: 230,
              note: "七雄中最弱，夹于秦、魏、楚之间，领土屡被侵蚀。韩非曾为韩出使入秦，其书传入秦地，秦王政读后叹赏。前230年秦以内史腾将兵伐韩，虏韩王安，韩为六国首灭。" },
      zhao: { name: "赵", color: "#46617d", capital: "邯郸（今河北邯郸）", fall: 228,
              note: "赵武灵王推行“胡服骑射”，赵国军事强盛，名将廉颇、李牧先后抗秦。前260年长平之战秦将白起大破赵军，赵卒前后被坑杀者众多，元气大伤。前228年秦破邯郸，虏赵王迁；奔代的代王嘉至前222年为秦所灭。" },
      wei:  { name: "魏", color: "#7d6a45", capital: "大梁（今河南开封）", fall: 225,
              note: "战国初年经李悝变法而最强，曾为诸侯霸主；后屡败于秦，割地日削，惠王迁都大梁以避秦。前225年秦将王贲引河水灌大梁，城坏，魏王假降，魏亡。" },
      chu:  { name: "楚", color: "#6b4a5e", capital: "陈→寿春（今河南淮阳→安徽寿县）", fall: 223,
              note: "疆域最大、人口最多的南方大国。前278年秦将白起拔郢，楚被迫迁陈，后再迁寿春。前224年楚将项燕大败秦将李信军；前223年王翦、蒙武破楚，虏楚王负刍，楚亡。屈原行吟的郢都、云梦皆在其境。" },
      yan:  { name: "燕", color: "#4e6b52", capital: "蓟（今北京）", fall: 222,
              note: "召公奭之后，国势中等。前227年燕太子丹遣荆轲刺秦王，不中，反加速其亡：前226年秦拔燕都蓟，得太子丹之首，燕王喜徙居辽东；前222年秦将王贲攻辽东，虏燕王喜，燕亡。" },
      qi:   { name: "齐", color: "#3f7d7a", capital: "临淄（今山东淄博）", fall: 221,
              note: "东方强国，有海滨盐铁之利，稷下学宫盛极一时。中叶遭燕将乐毅攻破临淄，几于亡国，虽复国而势衰。统一战争中齐王建听信相国后胜，中立观望，不救四国。前221年秦将王贲自燕地南下，齐王建不战而降——六国末灭。" },
      zhou: { name: "周", color: "#55503f", capital: "巩·洛邑（今河南洛阳一带）", fall: 256,
              note: "名义上的天下共主。前771年犬戎破镐京，周平王东迁洛邑，王室遂衰，后又分裂为东、西二周小国，终为秦所灭——周天子之名实俱亡。" }
    };
    var EVENTS = [
      { y: 230, t: "灭韩", s: ["han"], d: "内史腾将兵伐韩，虏韩王安，以其地为颍川郡。六国之首灭。" },
      { y: 229, t: "李牧之死", s: [], d: "秦以万金行反间计，赵王迁听信郭开谗言，杀名将李牧。六月，王翦率军攻赵，赵势不可收拾。" },
      { y: 228, t: "破赵都", s: ["zhao"], d: "王翦破赵军，进拔邯郸，虏赵王迁，赵亡。公子嘉率宗族数百人奔代，自立为代王。" },
      { y: 227, t: "荆轲刺秦", s: [], d: "燕太子丹遣荆轲，携樊于期首级与督亢地图入秦献图，图穷匕见，不中而死。秦王震怒，使王翦、辛胜攻燕，破燕军于易水之西。" },
      { y: 226, t: "拔燕蓟", s: [], d: "王翦、辛胜破燕易水之西；王贲攻蓟，拔之，得太子丹之首。燕王喜东保辽东。" },
      { y: 225, t: "灭魏", s: ["wei"], d: "王贲伐魏，引河沟水灌大梁三月，城坏，魏王假降，魏亡。" },
      { y: 224, t: "项燕败李信", s: [], d: "秦王以李信年少壮，付兵二十万攻楚，先胜后败，项燕追亡逐北，秦军大辱。秦王亲赴频阳，请王翦出山，许以六十万众。" },
      { y: 223, t: "灭楚", s: ["chu"], d: "王翦将六十万伐楚，连战破之，取陈以南至平舆，虏楚王负刍，楚亡。" },
      { y: 222, t: "虏燕王喜·灭代", s: ["yan"], d: "王贲攻辽东，虏燕王喜；还攻代，虏代王嘉。燕、代亡。" },
      { y: 221, t: "灭齐·天下一统", s: ["qi"], d: "王贲自燕地南下入齐，齐王建不战而降，齐亡。秦王政并兼天下，改称“始皇帝”，分天下为三十六郡。" }
    ];
    var years = EVENTS.map(function (e) { return e.y; });
    var cur = years[0];

    var badge = root.querySelector(".year-badge b");
    var sub = root.querySelector(".year-badge small");
    var log = root.querySelector(".map-log");
    var sideName = root.querySelector("[data-m-name]");
    var sideEra = root.querySelector("[data-m-era]");
    var sideNote = root.querySelector("[data-m-note]");
    var sideCap = root.querySelector("[data-m-cap]");
    var prevBtn = root.querySelector("[data-m-prev]");
    var nextBtn = root.querySelector("[data-m-next]");
    var playBtn = root.querySelector("[data-m-play]");
    var resetBtn = root.querySelector("[data-m-reset]");
    var timer = null;

    function fall(year) {
      Object.keys(STATES).forEach(function (k) {
        var st = STATES[k], poly = document.getElementById("poly-" + k), lab = document.getElementById("lab-" + k);
        var dead = st.fall > 0 && st.fall >= year;
        if (poly) poly.classList.toggle("dead", dead);
        if (lab) lab.classList.toggle("dead", dead);
      });
    }
    function renderLog() {
      if (!log) return;
      log.innerHTML = "";
      EVENTS.forEach(function (e) {
        var li = document.createElement("li");
        if (e.y > cur) li.style.opacity = ".35";
        if (e.y === cur) li.className = "cur";
        li.innerHTML = "<b>前" + e.y + "</b> " + e.t;
        log.appendChild(li);
      });
    }
    function setYear(y, scrollLog) {
      cur = y;
      if (badge) badge.textContent = "前" + y + "年";
      var ev = EVENTS.filter(function (e) { return e.y === y; })[0];
      if (sub) sub.textContent = ev ? ev.t : "";
      if (sideName && ev) {
        var killed = ev.s.map(function (k) { return STATES[k].name; });
        sideName.textContent = killed.length ? "是年灭" + killed.join("、") : "是年大事";
        sideEra.textContent = "秦王政" + (247 - y) + "年 · 前" + y + "年";
        sideNote.textContent = ev.d;
        sideCap.textContent = "";
      }
      fall(y); renderLog();
      if (scrollLog && log && !reduced) log.scrollTop = log.scrollHeight;
    }
    function showState(k) {
      var st = STATES[k];
      if (!st || !sideName) return;
      sideName.textContent = st.name + "国";
      sideEra.textContent = st.fall ? "前" + st.fall + "年为秦所灭" : "统一主角";
      sideNote.textContent = st.note;
      sideCap.textContent = "都城：" + st.capital;
    }
    Object.keys(STATES).forEach(function (k) {
      var poly = document.getElementById("poly-" + k);
      if (poly) {
        poly.addEventListener("click", function () { showState(k); });
        poly.setAttribute("tabindex", "0");
        poly.setAttribute("role", "button");
        poly.setAttribute("aria-label", STATES[k].name + "国，点击查看详情");
        poly.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showState(k); }
        });
      }
    });
    if (prevBtn) prevBtn.addEventListener("click", function () { stop(); var i = years.indexOf(cur); setYear(years[Math.max(0, i - 1)], true); });
    if (nextBtn) nextBtn.addEventListener("click", function () { stop(); var i = years.indexOf(cur); setYear(years[Math.min(years.length - 1, i + 1)], true); });
    function stop() { if (timer) { clearInterval(timer); timer = null; if (playBtn) playBtn.textContent = "▶ 播放统一进程"; } }
    if (playBtn) playBtn.addEventListener("click", function () {
      if (timer) { stop(); return; }
      var i = years.indexOf(cur);
      if (i >= years.length - 1) setYear(years[0], true);
      playBtn.textContent = "⏸ 暂停";
      timer = setInterval(function () {
        var j = years.indexOf(cur);
        if (j >= years.length - 1) { stop(); return; }
        setYear(years[j + 1], true);
      }, 1600);
    });
    if (resetBtn) resetBtn.addEventListener("click", function () { stop(); setYear(years[0], false); });
    setYear(years[0], false);
  }
})();
