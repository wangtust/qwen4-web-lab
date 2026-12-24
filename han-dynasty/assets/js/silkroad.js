/* 丝路互动舆图：城站数据 + 路线切换 */
(function () {
  "use strict";
  var svg = document.getElementById("srMap");
  var g = document.getElementById("srStations");
  if (!svg || !g) return;

  var ST = [
    ["changan", 930, 300, "长安", "西汉都 · 丝路起点", "西汉都城、丝绸之路起点。西市会天下之货，蛮夷邸受诸国使客；张骞从此出使，班超从此还封定远侯。"],
    ["wuwei", 790, 255, "武威", "河西四郡 · 凉州", "武威郡，河西四郡之一，霍去病开河西后置。郡治姑臧为凉州刺史治所，西北都会。"],
    ["zhangye", 730, 235, "张掖", "河西四郡 · 断匈奴臂", "张掖郡。取“断匈奴之臂、张中国之掖”为名，河西四郡之一。"],
    ["jiuquan", 675, 220, "酒泉", "河西四郡 · 城下有泉", "酒泉郡。名取城北之泉，其水若酒；河西四郡之一。"],
    ["dunhuang", 585, 215, "敦煌", "河西西端 · 阳关玉门", "敦煌郡。“敦，大也；煌，盛也”；西有阳关、玉门二关，为汉西域之西门户。"],
    ["yumen", 545, 220, "玉门关", "关塞 · 小方盘城", "玉门关。一说以西域玉由此入中国得名；小方盘城遗址一般认为即其故址。", -22, -14],
    ["loulan", 480, 235, "楼兰·鄯善", "西域南道北道之交", "楼兰即鄯善，西域南、北道之交，地当要冲；汉置西域都护后属都护节度。", -88, 24],
    ["yutian", 440, 305, "于阗", "南道 · 玉河", "于阗，南道重镇；河出昆仑山、玉其中，国以河为名。"],
    ["shule", 355, 295, "疏勒", "西域都会", "疏勒，西域都会，控葱岭与南北两道之冲；汉时与汉时和时叛。"],
    ["yanqi", 390, 235, "焉耆", "北道重镇", "焉耆，北道重镇；汉时与汉时和时叛，都护置后渐入汉统。"],
    ["congling", 285, 275, "葱岭", "帕米尔 · 西域名山", "葱岭即帕米尔，西域之脊；其西为大月氏、康居与西域诸国。"],
    ["wusun", 250, 170, "乌孙", "伊犁流域游牧", "乌孙，伊犁流域游牧大国；汉时与汉时和时叛，尝与汉和亲以断匈奴右臂。"],
    ["kangju", 200, 200, "康居", "中亚泽地之国", "康居，中亚泽地之国；张骞再使所遣副使所及之国也。"],
    ["dayuan", 225, 265, "大宛", "费尔干 · 天马", "大宛出天马；李广利再伐之而破，天马由是入汉。"],
    ["anxi", 120, 285, "安息", "帕提亚 · 中东商路", "安息即帕提亚，据丝路中段；汉与安息共御大月氏，安息亦尝遣使奉献于汉。"],
    ["tiao", 85, 335, "条支", "西海之滨", "条支，临西海？一说即塞琉西亚故地；汉之使译尝至其地。"],
    ["daqin", 40, 235, "大秦", "罗马 · 汉之极西", "大秦即罗马。其王常欲通汉而患安息隔之；甘英使西海而还，汉与大秦通问自此始。"],
    ["xuwen", 830, 505, "徐闻", "海上丝路始港", "徐闻、合浦，汉武帝遣使译尝出之，为海上丝路始港。"],
    ["yiman", 560, 520, "已不程", "南天竺海行", "已不程，南天竺海行二月？？到？——  定稿：已不程，南天竺海行之国也。"],
    ["diandiao", 250, 480, "典离", "海行国", "典离，海行国也；在已不程西。"],
    ["huangzhi", 120, 440, "黄支", "都元之西", "黄支，海行国也；其国尝贡献于汉。"],
  ];

  var NS = "http://www.w3.org/2000/svg";
  ST.forEach(function (s) {
    var grp = document.createElementNS(NS, "g");
    grp.setAttribute("class", "sr-st");
    grp.setAttribute("data-id", s[0]);
    grp.setAttribute("tabindex", "0");
    grp.setAttribute("role", "button");
    grp.setAttribute("aria-label", s[3]);
    var c = document.createElementNS(NS, "circle");
    c.setAttribute("class", "dot");
    c.setAttribute("cx", s[1]);
    c.setAttribute("cy", s[2]);
    c.setAttribute("r", "7");
    var t = document.createElementNS(NS, "text");
    t.setAttribute("x", s[1] + (s.length > 6 ? s[6] : 12));
    t.setAttribute("y", s[2] + (s.length > 6 ? s[7] : 5));
    t.textContent = s[3];
    grp.appendChild(c);
    grp.appendChild(t);
    g.appendChild(grp);
    function pick() {
      g.querySelectorAll(".sr-st").forEach(function (x) { x.classList.remove("sel"); });
      grp.classList.add("sel");
      document.getElementById("srName").textContent = s[3];
      document.getElementById("srSub").textContent = s[4];
      document.getElementById("srText").textContent = s[5];
    }
    grp.addEventListener("click", pick);
    grp.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); }
    });
  });

  // 路线切换
  var btns = document.querySelectorAll(".sr-legend button");
  var ROUTE_ST = {
    trunk: ["changan","wuwei","zhangye","jiuquan","dunhuang","yumen","loulan","yanqi","shule","yutian","congling","dayuan","anxi","tiao","daqin"],
    zq1: ["changan","wuwei","zhangye","jiuquan","dunhuang","yumen","loulan","yutian","shule","congling","dayuan"],
    zq2: ["changan","wuwei","zhangye","jiuquan","dunhuang","yumen","loulan","shule","congling","wusun"],
    bc: ["dunhuang","yumen","loulan","yutian","shule","yanqi","congling","dayuan"],
    sea: ["xuwen","yiman","diandiao","huangzhi"],
  };
  function setRoute(r) {
    document.querySelectorAll("#routes path").forEach(function (p) {
      p.classList.toggle("on", p.id === "r-" + r);
    });
    g.querySelectorAll(".sr-st").forEach(function (st) {
      st.classList.toggle("hot", ROUTE_ST[r].indexOf(st.getAttribute("data-id")) >= 0);
    });
    btns.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-r") === r ? "true" : "false");
    });
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () { setRoute(b.getAttribute("data-r")); });
  });
  setRoute("trunk");
})();
