/* 文物展陈：数据 + 筛选 + 展签弹层 */
(function () {
  "use strict";
  var ITEMS = [
    { img: "changxin-lamp.jpg", t: "长信宫灯", era: "xh", eraT: "西汉", cat: "bronze", catT: "青铜",
      meta: "1968年河北满城刘胜墓出土，河北博物院藏。",
      desc: "宫女跪坐持灯，右臂实为烟道；灯罩可开合以调光照方向与亮度，烟溶臂中而室内无烟。",
      cred: "维基共享资源 · CC BY 3.0 · Wjjksjzs" },
    { img: "bronze-horse.jpg", t: "铜奔马（马踏飞燕）", era: "dh", eraT: "东汉", cat: "bronze", catT: "青铜",
      meta: "甘肃武威雷台汉墓出土，甘肃省博物院藏。",
      desc: "一足踏燕而全身重心恰落于三足与燕之上，力学与想象俱妙，亦称马超龙雀。",
      cred: "维基共享资源 · CC BY-SA 4.0 · G41rn8" },
    { img: "jade-suit.jpg", t: "玉衣", era: "xh", eraT: "西汉", cat: "other", catT: "葬制",
      meta: "汉代王侯墓出土。",
      desc: "玉衣按等级以金、银、铜缕缀玉成片，覆被全身，为汉代最高葬制。",
      cred: "维基共享资源 · CC BY-SA 3.0 · Zcm11" },
    { img: "mawangdui-banner.jpg", t: "T 形帛画", era: "xh", eraT: "西汉", cat: "silk", catT: "丝帛",
      meta: "马王堆一号汉墓出土，湖南博物院藏。",
      desc: "画分天上、人间、地下三段，为引魂升天之铭旌。",
      cred: "维基共享资源 · 公有领域" },
    { img: "gauze-gown.jpg", t: "素纱襌衣", era: "xh", eraT: "西汉", cat: "silk", catT: "织物",
      meta: "马王堆一号汉墓出土，湖南博物院藏。",
      desc: "衣重仅四十余克，薄纱如雾，代表西汉丝织之极。",
      cred: "维基共享资源 · CC BY-SA 4.0 · Siyuwj" },
    { img: "jialiang.jpg", t: "新莽嘉量", era: "xm", eraT: "新莽", cat: "bronze", catT: "青铜",
      meta: "新莽始建国元年造，台北故宫博物院藏。",
      desc: "合龠、合、升、斗、斛于一器，为度量衡之标准器，见王莽标准化之理想。",
      cred: "维基共享资源 · CC BY-SA 4.0 · Jason22" },
    { img: "wuzhu-coin.jpg", t: "五铢钱", era: "xh", eraT: "西汉", cat: "bronze", catT: "青铜",
      meta: "西汉元狩五年始铸。",
      desc: "文曰五铢，重如其名；行用七百年余，为中国最久久之铜钱。",
      cred: "维基共享资源 · CC BY 3.0 · ja:user:As6022014" },
    { img: "han-mirror.jpg", t: "规矩镜（TLV 镜）", era: "xh", eraT: "西汉", cat: "bronze", catT: "青铜",
      meta: "汉代铜镜之典型。",
      desc: "镜背博局纹与四神、规矩纹组合，与汉人天圆地方之宇宙观相关。",
      cred: "维基共享资源 · 公有领域" },
    { img: "han-lacquer.jpg", t: "彩绘漆棺", era: "xh", eraT: "西汉", cat: "other", catT: "漆木",
      meta: "马王堆一号汉墓出土。",
      desc: "漆棺重彩，云气纹流转，为汉漆工之代表。",
      cred: "维基共享资源 · CC BY-SA 4.0 · 猫猫的日记本" },
    { img: "wuliang-stone.jpg", t: "武梁祠石刻", era: "dh", eraT: "东汉", cat: "stone", catT: "石刻",
      meta: "山东嘉祥武梁祠。",
      desc: "祠壁石刻记帝王、列女、刺客与车马出行，为汉画史之宝。",
      cred: "维基共享资源 · CC BY-SA 4.0 · Zhangzhugang" },
    { img: "jiuzhang.jpg", t: "《九章算术》书影", era: "dh", eraT: "东汉", cat: "paper", catT: "纸书",
      meta: "集结于东汉。",
      desc: "九章、二百四十六问，为中国算经之祖，后有刘徽注。",
      cred: "维基共享资源 · 公有领域" },
    { img: "shiji.jpg", t: "《史记》书影", era: "xh", eraT: "西汉", cat: "paper", catT: "纸书",
      meta: "西汉司马迁撰。",
      desc: "纪传体之祖，百三十篇，记自黄帝至汉武帝。",
      cred: "维基共享资源 · 公有领域" },
    { img: "papermaking.jpg", t: "蔡伦造纸图", era: "dh", eraT: "东汉", cat: "paper", catT: "图籍",
      meta: "传统绘像。",
      desc: "元兴元年（105）蔡伦奏上其纸，天下称蔡侯纸。",
      cred: "维基共享资源 · 公有领域" },
    { img: "suwu.jpg", t: "苏武持节图", era: "xh", eraT: "西汉", cat: "other", catT: "绘画",
      meta: "传统绘像。",
      desc: "武留匈奴十九年而节不失，归汉为中国气节之象征。",
      cred: "维基共享资源 · 公有领域" },
    { img: "yumen-pass.jpg", t: "玉门关故址", era: "xh", eraT: "西汉", cat: "stone", catT: "遗址",
      meta: "甘肃敦煌小方盘城。",
      desc: "汉玉门关为西域门户；小方盘城土坯夯筑，遗址尚存。",
      cred: "维基共享资源 · CC BY-SA 3.0 · 张骐" },
    { img: "xiyu-duhufu.jpg", t: "西域城国图（纪元前后）", era: "xh", eraT: "西汉", cat: "paper", catT: "图籍",
      meta: "塔里木盆地城国之分布。",
      desc: "城国星布；汉置都护以统之，西域正式入中国行政版图。",
      cred: "维基共享资源 · 公有领域" },
  ];

  var grid = document.getElementById("gallery");
  if (!grid) return;
  var ERA_TAG = { xh: "e-xh", dh: "e-dh" };

  grid.innerHTML = ITEMS.map(function (it, i) {
    var eraTag = it.era === "xm" ? "" : (ERA_TAG[it.era] || "");
    return '<button class="art-card" data-i="' + i + '" data-era="' + it.era + '" data-cat="' + it.cat + '">' +
      '<span class="ph"><img src="../assets/images/artifacts/' + it.img + '" alt="' + it.t + '" loading="lazy"></span>' +
      '<span class="bd"><h3>' + it.t + '</h3><p class="meta">' + it.meta + '</p>' +
      '<span class="dotline"><i class="' + eraTag + '">' + it.eraT + '</i><i>' + it.catT + '</i></span></span></button>';
  }).join("");

  var count = document.getElementById("arCount");
  var btns = document.querySelectorAll(".tl-filter button");
  function apply(f) {
    var n = 0;
    grid.querySelectorAll(".art-card").forEach(function (c) {
      var show = f === "all" || c.getAttribute("data-era") === f || c.getAttribute("data-cat") === f;
      c.hidden = !show;
      if (show) n++;
    });
    if (count) count.textContent = "共 " + n + " 件";
  }
  btns.forEach(function (b) {
    b.addEventListener("click", function () {
      btns.forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      apply(b.getAttribute("data-f"));
    });
  });
  apply("all");

  // 弹层
  var modal = document.getElementById("arModal");
  var lastFocus = null;
  function open(i) {
    var it = ITEMS[i];
    document.getElementById("arImg").src = "../assets/images/artifacts/" + it.img;
    document.getElementById("arImg").alt = it.t;
    document.getElementById("arEra").textContent = it.eraT + " · " + it.catT;
    document.getElementById("arTitle").textContent = it.t;
    document.getElementById("arMeta").textContent = it.meta;
    document.getElementById("arDesc").textContent = it.desc;
    document.getElementById("arCred").textContent = "图像：" + it.cred;
    modal.hidden = false;
    lastFocus = document.activeElement;
    document.getElementById("arClose").focus();
  }
  function close() {
    modal.hidden = true;
    if (lastFocus) lastFocus.focus();
  }
  grid.addEventListener("click", function (e) {
    var card = e.target.closest(".art-card");
    if (card) open(parseInt(card.getAttribute("data-i"), 10));
  });
  document.getElementById("arClose").addEventListener("click", close);
  modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !modal.hidden) close();
  });
})();
