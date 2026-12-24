/* 隋史 · 交互脚本（原生 JS，无依赖） */
(function () {
  "use strict";

  /* ---------- 移动端导航抽屉 ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var navScroll = document.querySelector(".nav-scroll");
  if (navToggle && navScroll) {
    navToggle.addEventListener("click", function () {
      var open = navScroll.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.textContent = open ? "关闭" : "目录";
    });
    navScroll.addEventListener("click", function (e) {
      if (e.target.tagName === "A" && window.innerWidth <= 1080) {
        navScroll.classList.remove("open");
        navToggle.textContent = "目录";
      }
    });
  }

  /* ---------- 导航高亮（按当前页） ---------- */
  var path = location.pathname.replace(/\\/g, "/");
  var page = path.slice(path.lastIndexOf("/") + 1) || "index.html";
  document.querySelectorAll(".nav-list a").forEach(function (a) {
    var href = a.getAttribute("href") || "";
    var target = href.slice(href.lastIndexOf("/") + 1);
    if (target === page || (page === "" && target === "index.html")) a.classList.add("active");
  });

  /* ---------- 滚动浮现 ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 时间轴筛选 ---------- */
  var filterBar = document.querySelector(".filter-bar");
  if (filterBar) {
    filterBar.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-f]");
      if (!btn) return;
      filterBar.querySelectorAll("button").forEach(function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      var f = btn.getAttribute("data-f");
      document.querySelectorAll(".tl-item").forEach(function (it) {
        it.style.display = (f === "all" || it.classList.contains(f)) ? "" : "none";
      });
    });
  }

  /* ---------- 运河地图交互 ---------- */
  var segData = {
    guangtong: {
      name: "广通渠", years: "开皇三年—四年（583—584）开凿",
      rows: [
        ["主持", "隋文帝命宇文恺、郭衍循汉代漕渠故道开凿"],
        ["走向", "自大兴城西北引渭水，东经霸陵、新丰、郑县、华阳，至潼关随渭水入黄河"],
        ["作用", "关中仰给关东赋税，而渭水“流浅沙深、常阻漕运”；此渠打通长安—潼关水道，是隋代运河工程的序幕"],
        ["后世", "又名富民渠、永通渠；唐代屡加疏凿，漕车岁运江湘之粟，皆赖此渠入关"]
      ]
    },
    tongji: {
      name: "通济渠", years: "大业元年（605）开凿",
      rows: [
        ["走向", "西段自洛阳西郊引谷水、洛水入黄河；东段自荥阳汜水镇东北引黄河水，循汴水（蒗荡渠故道）东南流，经汴州、宋州、宿州、泗州，于盱眙西北入淮河"],
        ["工程", "沿渠筑御道、植柳护岸；同年发淮南民十余万众拓治山阳渎，取直直达长江，不复绕绕射阳湖"],
        ["作用", "连接黄河—淮河，是漕运干道；又称汴渠、汴河，唐以后成为帝国生命线，“汴河东南、国仰为命”"],
        ["代价", "史载役丁月度至二百万，炀帝循行巡幸皆仰给于渠；民力耗竭于此，民变亦起于此"]
      ]
    },
    shanyangdu: {
      name: "山阳渎（邗沟故道）", years: "开皇七年（587）拓治 · 大业元年（605）展宽取直",
      rows: [
        ["源流", "前身是春秋前486年吴王夫差所开邗沟；隋为兴兵伐陈而拓广之"],
        ["走向", "北起山阳（今江苏淮安），南至于扬子（今江苏仪征）入江，直抵江都（今扬州）"],
        ["作用", "沟通江淮；隋伐陈、隋征高丽、中唐以后漕军粮东线皆由此"],
        ["后世", "唐以后又称楚州渎、运河；今里运河仍为京杭大运河组成部分，是隋代线位延续至今的河段"]
      ]
    },
    jiangnanhe: {
      name: "江南河", years: "大业六年（610）开凿",
      rows: [
        ["走向", "北起京口（镇江）引长江水，经常州（毗陵）、苏州、嘉兴，南至余杭（杭州）入钱塘江"],
        ["规模", "长八百余里，广十余丈"],
        ["作用", "把太湖平原粮赋之区直接接入江都—洛阳干线；余杭由是成为运河终端与巡游目的地"],
        ["后世", "镇江—杭州一段即今江南运河所承，沿用至今"]
      ]
    },
    yongji: {
      name: "永济渠", years: "大业四年（608）开凿",
      rows: [
        ["动员", "发河北诸郡男女百余万"],
        ["走向", "引黄河支流沁水，南至黄河北岸，北接淇水、卫水（今卫河）一线，直达涿郡（今河北、北京一带）"],
        ["作用", "为东征高句丽集结涿郡、转运军资而开；又北通塞外——611年炀帝即乘龙舟由此赴涿郡"],
        ["后世", "永济渠故道历代淤废、分段改流；金元以后别引沁、卫，直口河、通惠河等迭改线位，北段已非隋之故迹"]
      ]
    },
    later: {
      name: "元·济州河—明清京杭线（叠加层）", years: "元代至元间次第开凿 · 明清两代屡更直线",
      rows: [
        ["线位之变", "以大都（北京）为重心，截径直穿山东，不再绕道洛阳——隋线围绕两京的「曲」，让位于直线之「直」"],
        ["构成水道", "元代次第开凿济州河、会通河、通惠河（通惠河1293年成，郭守敬主持），南北直道于是成型"],
        ["隋线命运", "隋唐大运河部分河段渐失通航功能，五代、宋逐渐荒废；惟古邗沟、江南河等段沿用，并入今京杭大运河"],
        ["今日对照", "京杭大运河南北逾一千七百公里，仍是南水北调东线输水与北煤南运的骨干通道"]
      ]
    }
  };

  var mapSvg = document.getElementById("canalMap");
  if (mapSvg) {
    var panel = document.getElementById("segPanel");
    function renderSeg(key) {
      var d = segData[key];
      if (!d || !panel) return;
      var html = "<h3>" + d.name + "</h3><div class='seg-years'>" + d.years + "</div><dl>";
      d.rows.forEach(function (r) { html += "<dt>" + r[0] + "</dt><dd>" + r[1] + "</dd>"; });
      html += "</dl>";
      panel.innerHTML = html;
      mapSvg.querySelectorAll(".canal-seg, .later-seg").forEach(function (g) { g.classList.remove("on"); });
      var el = mapSvg.querySelector('[data-seg="' + key + '"]');
      if (el) el.classList.add("on");
    }
    mapSvg.querySelectorAll("[data-seg]").forEach(function (g) {
      g.addEventListener("click", function () { renderSeg(g.getAttribute("data-seg")); });
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); renderSeg(g.getAttribute("data-seg")); }
      });
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
    });
    renderSeg("tongji");
  }

  /* 后世运河叠加开关 */
  document.querySelectorAll("[data-overlay]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-overlay");
      var on = btn.classList.toggle("on");
      document.querySelectorAll('[data-layer="' + key + '"]').forEach(function (g) {
        g.style.display = on ? "" : "none";
      });
    });
  });

  /* ---------- 三省六部流程 ---------- */
  var flowData = {
    emperor: ["皇帝", "军国大政所自出。三省奏事皆须奉旨；北周“六官”既废，相权一分为三，皇帝总揽大纲——三省制的确立，本身即是皇权强化的产物。"],
    zhongshu: ["内史省（中书省）", "决策起草。置内史令（中书令）、内史侍郎（中书侍郎）。凡诏令诰命皆其所草。隋初因避讳改称内史省，大业三年（607）更定官制后复中书之名。"],
    menxia: ["门下省", "审议封驳。置纳言（侍中）、门下侍郎。诏敕有不便者，门下省得涂奏执奏——即“封驳”，是三省互相制约的关键环节。"],
    shangshu: ["尚书省", "行政执行，“事无不总”。置尚书令（常虚置）、左右仆射。下辖六部、九寺、五监，为帝国行政总枢纽。"],
    liu: ["六部", "尚书省下设六曹：吏部、度支（大业改民部）、礼部、兵部、都官（大业改刑部）、工部。每曹辖四司，共二十四司。"],
    yushi: ["御史台", "监察。御史大夫掌“邦国刑宪典章，以肃正朝廷”；另有都水台（监）掌河道运输与沟渠灌溉——运河即有专职中央机构管理。"]
  };
  var flowDetail = document.getElementById("flowDetail");
  document.querySelectorAll(".flow-node[data-k], .ministry[data-k]").forEach(function (n) {
    n.addEventListener("click", function () {
      var k = n.getAttribute("data-k");
      var box = n.closest(".flow") || document;
      box.querySelectorAll(".flow-node, .ministry").forEach(function (x) { x.classList.remove("on"); });
      n.classList.add("on");
      if (flowDetail) {
        var d = flowData[k];
        if (d) flowDetail.innerHTML = "<b>" + d[0] + "</b>　" + d[1];
      }
    });
  });

  /* ---------- 人口图表动画 ---------- */
  var chart = document.getElementById("popChart");
  if (chart && "IntersectionObserver" in window) {
    var bars = chart.querySelectorAll(".bar-pop, .bar-kou");
    bars.forEach(function (b) { b.setAttribute("data-h", b.getAttribute("height")); b.setAttribute("height", 0); });
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        cio.unobserve(en.target);
        bars.forEach(function (b, i) {
          setTimeout(function () {
            b.style.transition = "height .7s ease";
            b.setAttribute("height", b.getAttribute("data-h"));
          }, i * 60);
        });
      });
    }, { threshold: 0.2 });
    cio.observe(chart);
  }

  /* ---------- 帝王对比维度切换 ---------- */
  var cmpBar = document.querySelector(".cmp-dims");
  if (cmpBar) {
    cmpBar.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-d]");
      if (!btn) return;
      cmpBar.querySelectorAll("button").forEach(function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      var d = btn.getAttribute("data-d");
      document.querySelectorAll(".cmp-body [data-dim]").forEach(function (el) {
        el.style.display = el.getAttribute("data-dim") === d ? "" : "none";
      });
    });
  }

})();
