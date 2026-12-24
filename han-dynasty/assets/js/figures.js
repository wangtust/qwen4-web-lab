/* 人物关系图谱：四组网络 + 侧栏小传 */
(function () {
  "use strict";
  var G = {};

  G.chu = {
    label: "楚汉功臣",
    nodes: [
      { id: "liubang", x: 450, y: 240, name: "刘邦", sub: "汉高祖", bio: "泗水亭长起，入关约法三章；垓下灭楚即皇帝位。用人而能纳谏，其得天下在制度与人望。" },
      { id: "xiangyu", x: 700, y: 150, name: "项羽", sub: "西楚霸王", bio: "起于江东，巨鹿破秦；分封十八侯而天下遂乱。勇冠三军而不善用人，终自刎垓下。" },
      { id: "zhangliang", x: 250, y: 120, name: "张良", sub: "谋圣", bio: "韩国贵族，博浪沙椎秦失败后佐刘邦；帷幄之谋为汉所出，功成后辟谷从赤松子游。" },
      { id: "xiaohé", x: 220, y: 300, name: "萧何", sub: "丞相", bio: "秦吏出身，入关先收律令图籍；镇关中、漕粮兵源，汉之根本所系。月下追韩信，进贤自代。" },
      { id: "hanxin", x: 480, y: 90, name: "韩信", sub: "大将", bio: "淮阴少年，忍胯下之辱；登坛拜将后北举燕赵、东击齐，垓下会师。卒为吕后所斩。" },
      { id: "fanzeng", x: 820, y: 300, name: "范增", sub: "亚父", bio: "项羽谋主，玉玦三举而项王不悟；去项羽后死于途，楚业遂衰。" },
      { id: "pengyue", x: 640, y: 400, name: "彭越", sub: "梁王", bio: "巨野泽中打渔，楚汉间扰楚粮道；汉兴被醢，夷其族。" },
      { id: "lvzhi", x: 300, y: 420, name: "吕雉", sub: "吕后", bio: "刘邦皇后，惠帝时临朝称制；性刚毅，诛韩信、彭越，然其政尚清净，与民休息。" }
    ],
    edges: [
      ["liubang", "xiangyu", "鸿门对手"],
      ["liubang", "zhangliang", "帷幄君臣"],
      ["liubang", "xiaohé", "关中留守"],
      ["liubang", "hanxin", "三杰将"],
      ["liubang", "lvzhi", "夫妻"],
      ["liubang", "pengyue", "梁王"],
      ["xiangyu", "fanzeng", "亚父"],
      ["hanxin", "xiaohé", "月下追"],
      ["hanxin", "xiangyu", "亡楚将"]
    ]
  };

  G.wudi = {
    label: "汉武朝堂",
    nodes: [
      { id: "wudi", x: 450, y: 230, name: "刘彻", sub: "汉武帝", bio: "十六岁即位，内法外儒；北击匈奴、通西域、平南越，置十三州部。晚年下轮台诏，悔远征。" },
      { id: "weiqing", x: 220, y: 130, name: "卫青", sub: "大司马", bio: "骑奴出身，皇后卫子夫之兄；七出匈奴，河南、漠北皆元勋，仁而下士。" },
      { id: "huoqubing", x: 680, y: 120, name: "霍去病", sub: "骠骑将军", bio: "卫青之甥；河西、漠北再破匈奴，封狼居胥而还，年二十四而卒。" },
      { id: "zhangqian", x: 180, y: 330, name: "张骞", sub: "博望侯", bio: "两次使西域，凿空之业开；持汉节不失。" },
      { id: "simaqian", x: 420, y: 420, name: "司马迁", sub: "太史令", bio: "继父志著史记；为李陵辩护下狱，发愤成一家之言。" },
      { id: "dongzs", x: 700, y: 330, name: "董仲舒", sub: "江都相", bio: "天人三策请罢黜百家、表章六经；儒术定一尊。" },
      { id: "sanghy", x: 250, y: 450, name: "桑弘羊", sub: "治粟都尉", bio: "洛阳贾人子，以计算得幸；均输平准、以计算得幸；均输平准、盐铁之利，为汉财政之本。" }
    ],
    edges: [
      ["wudi", "weiqing", "舅氏将"],
      ["wudi", "huoqubing", "皇后之甥"],
      ["wudi", "zhangqian", "遣使"],
      ["wudi", "simaqian", "太史令"],
      ["wudi", "dongzs", "对策"],
      ["wudi", "sanghy", "财计"],
      ["weiqing", "huoqubing", "舅甥"]
    ]
  };

  G.xin = {
    label: "新莽与中兴",
    nodes: [
      { id: "wangmang", x: 620, y: 160, name: "王莽", sub: "新帝", bio: "元后之侄，恭俭下士而代汉；托古改制，币制数改而遂亡。" },
      { id: "wangzhengjun", x: 380, y: 100, name: "王政君", sub: "太皇太后", bio: "历元、成、哀、平与新五朝；王莽即借太后之名而行禅代。" },
      { id: "liukan", x: 200, y: 250, name: "刘衎", sub: "汉平帝", bio: "九岁即位，王莽辅政；新莽之代，实基于此。" },
      { id: "liuxiu", x: 640, y: 380, name: "刘秀", sub: "汉光武", bio: "起于南阳，昆阳之战以少胜多；25年即位，中兴汉室。" },
      { id: "liuyuan", x: 380, y: 420, name: "刘玄", sub: "更始帝", bio: "汉室宗室；23年入长安称更始帝，后为刘秀所代。" },
      { id: "fengyi", x: 160, y: 420, name: "冯异", sub: "云台二十八将之一。" }
    ],
    edges: [
      ["wangzhengjun", "wangmang", "姑侄"],
      ["wangmang", "liukan", "辅政"],
      ["wangmang", "liuxiu", "僭敌"],
      ["liuxiu", "liuyuan", "同宗"],
      ["liuxiu", "fengyi", "云台"]
    ]
  };

  G.xiyu = {
    label: "东汉经营西域",
    nodes: [
      { id: "banchao", x: 300, y: 160, name: "班超", sub: "定远侯", bio: "投笔从戎；以吏士数十定西域；封定远侯。" },
      { id: "bangu", x: 620, y: 120, name: "班固", sub: "兰台令史", bio: "著《汉书》；从军燕然，铭功刻石。" },
      { id: "banyong", x: 300, y: 380, name: "班勇", sub: "西域长史", bio: "班超之子；复通西域，置西域长史。" },
      { id: "ganying", x: 560, y: 320, name: "甘英", sub: "使者", bio: "永元九年（97）使大秦，抵西海而还。" },
      { id: "douXian", x: 760, y: 260, name: "窦宪", sub: "车骑将军", bio: "永元元年（89）与南匈奴联军破北匈奴；燕然勒功。" },
      { id: "cailun", x: 140, y: 280, name: "蔡伦", sub: "尚方令", bio: "元兴元年（105）奏纸，天下称蔡侯纸。" }
    ],
    edges: [
      ["banchao", "bangu", "兄弟"],
      ["banchao", "banyong", "父子"],
      ["banchao", "ganying", "遣使"],
      ["douXian", "bangu", "幕府铭"],
      ["douXian", "banchao", "同朝"],
      ["cailun", "bangu", "同朝"]
    ]
  };

  var svg = document.getElementById("fgSvg");
  var tabs = document.querySelectorAll(".fg-tabs button");
  var panel = document.getElementById("fgPanel");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg";
  var cur = null;

  function render(key) {
    cur = key;
    var g = G[key];
    svg.innerHTML = "";
    if (panel) {
      panel.innerHTML = "<h2>" + g.label + "</h2><p class='fg-sub'>点击节点读小传</p><p>网络中每一点为一人；连线为二人之关系，选中即亮。小传据《史记》《汉书》《后汉书》要义缀述。</p>";
    }
    var edgeEls = [];
    g.edges.forEach(function (e) {
      var a = g.nodes.find(function (n) { return n.id === e[0]; });
      var b = g.nodes.find(function (n) { return n.id === e[1]; });
      if (!a || !b) return;
      var line = document.createElementNS(NS, "line");
      line.setAttribute("x1", a.x); line.setAttribute("y1", a.y);
      line.setAttribute("x2", b.x); line.setAttribute("y2", b.y);
      line.setAttribute("class", "fg-edge");
      line.setAttribute("data-a", e[0]); line.setAttribute("data-b", e[1]);
      svg.appendChild(line);
      var t = document.createElementNS(NS, "text");
      t.setAttribute("x", (a.x + b.x) / 2); t.setAttribute("y", (a.y + b.y) / 2 - 4);
      t.setAttribute("class", "fg-ewm");
      t.setAttribute("data-a", e[0]); t.setAttribute("data-b", e[1]);
      t.textContent = e[2];
      svg.appendChild(t);
      edgeEls.push(line);
    });
    g.nodes.forEach(function (n) {
      var grp = document.createElementNS(NS, "g");
      grp.setAttribute("class", "fg-node");
      grp.setAttribute("tabindex", "0");
      grp.setAttribute("role", "button");
      grp.setAttribute("aria-label", n.name);
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", n.x); c.setAttribute("cy", n.y); c.setAttribute("r", "26");
      var t1 = document.createElementNS(NS, "text");
      t1.setAttribute("x", n.x); t1.setAttribute("y", n.y + 5);
      t1.setAttribute("class", "fg-name");
      t1.textContent = n.name;
      grp.appendChild(c); grp.appendChild(t1);
      grp.addEventListener("click", function () { select(n, grp); });
      grp.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(n, grp); }
      });
      svg.appendChild(grp);
    });

    function select(n, grp) {
      svg.querySelectorAll(".fg-node").forEach(function (x) { x.classList.remove("sel"); });
      grp.classList.add("sel");
      svg.querySelectorAll(".fg-edge").forEach(function (l) {
        var on = l.getAttribute("data-a") === n.id || l.getAttribute("data-b") === n.id;
        l.classList.toggle("on", on);
      });
      svg.querySelectorAll(".fg-ewm").forEach(function (t) {
        var on = t.getAttribute("data-a") === n.id || t.getAttribute("data-b") === n.id;
        t.classList.toggle("on", on);
      });
      panel.innerHTML = "<h2>" + n.name + "</h2><p class='fg-sub'>" + n.sub + "</p><p>" + n.bio + "</p>";
    }
  }

  tabs.forEach(function (b) {
    b.addEventListener("click", function () {
      tabs.forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      render(b.getAttribute("data-g"));
    });
  });
  if (tabs.length) render(tabs[0].getAttribute("data-g"));
})();
