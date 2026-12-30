/* 迁徙路线交互：按钮开关 + 路线描画动画 + 说明面板 */
(function () {
  "use strict";
  var DESC = {
    r1: ["五胡内迁", "东汉以来，匈奴、鲜卑、羯、氐、羌次第内徙：南匈奴居西河美稷，鲜卑南压塞内，氐羌入关中，皆杂居郡县。八王之乱相互攻伐、争引外兵，内迁诸部遂各建国——十六国的舞台，先被迁徙写好了底稿。"],
    r2: ["永嘉南渡 · 衣冠南渡", "311 年洛阳陷落后，中原士族与散户相率南奔：或走寿阳、广陵一线渡江，或出襄阳、荆州而上。侨置州郡所以安置流民，白籍所以豁免租调，土断所以编户齐民——制度把流亡一代代变成土著。"],
    r3: ["汉人北走", "南渡之外亦有北走：部分汉人留居华北，或投和龙（北燕），或仕于北朝诸政权的吏治之中。平城与邺城的制度营建，正靠着这批南来北去的能吏与文人。"],
    r4: ["北魏迁都：平城—洛阳", "398 年道武帝都平城，偏霸北土；493—494 年孝文帝托南伐之名迁都洛阳，随即禁胡语、改服制、定姓族。一条自北向南的线，把鲜卑政权带进华夏礼制的中心。"],
    r5: ["丝路东传", "自姑臧、敦煌东入长安的，不只有商队：鸠摩罗什东行入秦译经，法显由陆路西行、由海路东返，石窟工匠与乐人亦随商队东来。信仰与技艺沿同一批道路东传。"]
  };
  var panel = document.getElementById("route-desc");
  var btns = document.querySelectorAll(".route-btns .chip");
  if (!panel || !btns.length) return;

  function setRoute(key, on) {
    document.querySelectorAll('.route[data-route="' + key + '"]').forEach(function (p) {
      p.classList.toggle("shown", on);
      if (on) {
        p.classList.remove("animated");
        void p.getBoundingClientRect(); /* 重启动画 */
        p.classList.add("animated");
      }
    });
    document.querySelectorAll('.rlabel[data-route="' + key + '"]').forEach(function (t) {
      t.classList.toggle("shown", on);
    });
  }
  /* 说明面板跟随当前激活路线栈：开启入栈、关闭出栈；
     栈空时回到初始默认（r1），避免"路线已隐、说明犹旧"的不一致 */
  var stack = ["r1"];
  function syncPanel() {
    var key = stack.length ? stack[stack.length - 1] : "r1";
    var d = DESC[key];
    if (d) panel.innerHTML = "<b>" + d[0] + "</b>　——　" + d[1];
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      var key = b.getAttribute("data-route");
      setRoute(key, on);
      if (on) { stack.push(key); } else { stack = stack.filter(function (k) { return k !== key; }); }
      syncPanel();
    });
  });
})();
