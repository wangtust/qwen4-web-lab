/*!
 * atlas.js —— 《世界人的一天》线路图（路由 atlas）
 * ------------------------------------------------------------------
 * 一张示意图：把各篇故事的地点作为节点，把跨洲贸易与文化传播
 * 作为虚线线路连起来。非精确地理投影，不宣称坐标准确。
 * 节点可点击，跳转 #read/<id>。
 */
(function () {
  'use strict';
  var esc = window.esc || function (s) { return String(s == null ? '' : s); };
  var go = window.go || function (r) { location.hash = r; };

  // 节点：示意排布（按大洲分区），非精确坐标
  var nodes = [
    { id: 'manchester', label: '曼彻斯特', x: 236, y: 92 },
    { id: 'amsterdam', label: '阿姆斯特丹', x: 288, y: 108 },
    { id: 'berlin', label: '柏林', x: 344, y: 104 },
    { id: 'venice', label: '威尼斯·里斯本·巴黎', x: 292, y: 158 },
    { id: 'florence', label: '佛罗伦萨', x: 322, y: 176 },
    { id: 'rome', label: '罗马·巴斯', x: 288, y: 190 },
    { id: 'hospitality', label: '伊斯坦布尔·安曼', x: 396, y: 168 },
    { id: 'coffee', label: '摩卡·圣保罗', x: 452, y: 262 },
    { id: 'ethiopia', label: '亚的斯亚贝巴', x: 520, y: 288 },
    { id: 'cotton', label: '达卡·古吉拉特', x: 648, y: 216 },
    { id: 'jingdezhen', label: '景德镇', x: 716, y: 186 },
    { id: 'tea', label: '京都·首尔', x: 782, y: 158 },
    { id: 'festivals', label: '乌兰巴托·东京', x: 764, y: 128 },
    { id: 'mexico', label: '墨西哥城', x: 138, y: 216 },
    { id: 'inca', label: '库斯科', x: 168, y: 330 },
    { id: 'spice', label: '班达群岛', x: 812, y: 306 },
    { id: 'silk', label: '长安·敦煌', x: 664, y: 142 },
    { id: 'paper', label: '撒马尔罕·巴格达', x: 540, y: 148 },
    { id: 'sugar', label: '加勒比', x: 235, y: 245 },
    { id: 'chocolate', label: '中美洲', x: 165, y: 250 },
    { id: 'salt', label: '长芦·丹地', x: 640, y: 320 },
    { id: 'time', label: '开封·格林尼治', x: 596, y: 96 },
    { id: 'calendar', label: '罗马·大都', x: 470, y: 120 },
    { id: 'bread', label: '凡尔赛·喇家', x: 150, y: 120 },
    { id: 'rubber', label: '马瑙斯·新加坡', x: 760, y: 260 },
    { id: 'beer', label: '两河·巴伐利亚', x: 430, y: 40 },
    { id: 'banknote', label: '成都·阿姆斯特丹', x: 820, y: 48 },
    { id: 'hanse', label: '吕贝克·卑尔根', x: 630, y: 46 },
    { id: 'gunpowder', label: '开封·君士坦丁堡', x: 545, y: 195 },
    { id: 'chess', label: '巴格达·瓦伦西亚', x: 455, y: 225 },
    { id: 'compass', label: '广州·威尼斯', x: 840, y: 205 },
    { id: 'potato', label: '安第斯·爱尔兰', x: 95, y: 378 },
    { id: 'mali', label: '廷巴克图', x: 430, y: 330 },
    { id: 'indigo', label: '孟加拉·路德维希港', x: 664, y: 252 },
    { id: 'zhenghe', label: '南京·卡利卡特', x: 756, y: 228 },
    { id: 'horse', label: '长安·大都', x: 768, y: 192 }
  ];

  // 线路：from→to，label 为线路名
  var routes = [
    { from: 'ethiopia', to: 'coffee', label: '咖啡：高原到港口' },
    { from: 'coffee', to: 'hospitality', label: '咖啡：进入宫廷与城市' },
    { from: 'hospitality', to: 'amsterdam', label: '咖啡：荷兰船把杯子带回欧洲' },
    { from: 'cotton', to: 'manchester', label: '棉布：印花布教会的机器' },
    { from: 'manchester', to: 'cotton', label: '机制棉布反哺印度' },
    { from: 'jingdezhen', to: 'amsterdam', label: '瓷器：克拉克瓷与东印度公司' },
    { from: 'jingdezhen', to: 'venice', label: '瓷器：更早走陆路与海路到意大利' },
    { from: 'tea', to: 'jingdezhen', label: '茶碗：茶与瓷互为表里' },
    { from: 'spice', to: 'amsterdam', label: '香料：VOC 的垄断与屠杀' },
    { from: 'spice', to: 'coffee', label: '香料与咖啡：同一条海路' },
    { from: 'silk', to: 'rome', label: '丝绸：从丝国到罗马' },
    { from: 'paper', to: 'venice', label: '纸的西行：Fabriano 与印刷时代' },
    { from: 'sugar', to: 'coffee', label: '殖民作物与三角贸易' },
    { from: 'chocolate', to: 'sugar', label: '甜的同盟：糖与可可' },
    { from: 'salt', to: 'venice', label: '盐：地中海盐道与盐税' },
    { from: 'salt', to: 'cotton', label: '盐：盐税与食盐进军' },
    { from: 'time', to: 'manchester', label: '时间：工厂钟声与机器时间' },
    { from: 'time', to: 'festivals', label: '时间：历法、节庆与标准时' },
    { from: 'calendar', to: 'time', label: '历法与钟：年与日' },
    { from: 'calendar', to: 'festivals', label: '节庆跟着历法走' },
    { from: 'bread', to: 'salt', label: '面包与盐：主粮的两件' },
    { from: 'bread', to: 'festivals', label: '谷物与节庆：收获与新年' },
    { from: 'rubber', to: 'sugar', label: '殖民种植园：橡胶与糖' },
    { from: 'rubber', to: 'cotton', label: '工业原料：橡胶与棉' },
    { from: 'beer', to: 'bread', label: '谷物的两面：啤酒与面包' },
    { from: 'gunpowder', to: 'silk', label: '火药西行：丝路与蒙古西征' },
    { from: 'chess', to: 'silk', label: '恰图兰卡沿丝路西行' },
    { from: 'compass', to: 'spice', label: '磁针引路：大航海与香料之路' },
    { from: 'potato', to: 'inca', label: '作物起源：马铃薯离开高原' },
    { from: 'banknote', to: 'amsterdam', label: '汇兑银行与纸币' },
    { from: 'hanse', to: 'amsterdam', label: '北欧海上商网' },
    { from: 'mali', to: 'salt', label: '跨撒哈拉：以盐易金' },
    { from: 'indigo', to: 'cotton', label: '靛蓝与棉布：印花布的蓝' },
    { from: 'indigo', to: 'sugar', label: '殖民种植园：靛蓝、糖与劳动' },
    { from: 'zhenghe', to: 'silk', label: '海上丝路：宝船与陆路互补' },
    { from: 'compass', to: 'zhenghe', label: '针路与牵星：宝船出海' },
    { from: 'horse', to: 'silk', label: '天马入关：草原路丝路' },
    { from: 'horse', to: 'gunpowder', label: '骑兵与火药西行' }
  ];

  function node(id) { for (var i = 0; i < nodes.length; i++) if (nodes[i].id === id) return nodes[i]; return null; }

  function curve(a, b) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var off = Math.min(46, len * 0.22);
    var cx = mx - dy / len * off, cy = my + dx / len * off;
    return 'M' + a.x + ',' + a.y + ' Q' + cx + ',' + cy + ' ' + b.x + ',' + b.y;
  }

  window.renderAtlas = function () {
    var stories = window.STORIES || [];
    var byId = {};
    for (var i = 0; i < stories.length; i++) byId[stories[i].id] = stories[i];
    var h = '<section class="atlas-page">';
    h += '<h1 class="atlas-title">线路图</h1>';
    h += '<p class="atlas-sub">' + nodes.length + ' 个节点，' + routes.length + ' 条虚线：咖啡、棉布、瓷器、茶、香料、盐与时间如何把不同大陆连成一件事。示意图，不宣称地理精确；点击节点阅读对应专题。</p>';
    h += '<div class="atlas-wrap"><svg viewBox="0 0 960 400" role="img" aria-label="跨洲线路示意图" preserveAspectRatio="xMidYMid meet">';
    // 分区底纹
    h += '<g class="atlas-zones" aria-hidden="true">';
    h += '<text x="250" y="60">欧洲</text><text x="560" y="352">非洲与印度洋</text>';
    h += '<text x="740" y="96">东亚</text><text x="120" y="286">美洲</text>';
    h += '</g>';
    // 线路
    for (var r = 0; r < routes.length; r++) {
      var a = node(routes[r].from), b = node(routes[r].to);
      if (!a || !b) continue;
      h += '<path class="atlas-route" d="' + curve(a, b) + '"><title>' + esc(routes[r].label) + '</title></path>';
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      h += '<text class="atlas-route-label" x="' + mx + '" y="' + (my - 6) + '" text-anchor="middle">' + esc(routes[r].label) + '</text>';
    }
    // 节点
    for (var n = 0; n < nodes.length; n++) {
      var nd = nodes[n];
      var s = byId[nd.id];
      var title = s ? s.title : nd.label;
      h += '<g class="atlas-node' + (s ? '' : ' is-draft') + '"' + (s ? ' data-go="read/' + esc(nd.id) + '"' : '') + ' tabindex="0" role="link" aria-label="' + esc(title) + (s ? '' : '（专题即将推出）') + '">';
      h += '<circle cx="' + nd.x + '" cy="' + nd.y + '" r="7"></circle>';
      h += '<circle class="atlas-halo" cx="' + nd.x + '" cy="' + nd.y + '" r="12"></circle>';
      h += '<text x="' + (nd.x + 14) + '" y="' + (nd.y + 4) + '">' + esc(nd.label) + '</text>';
      h += '</g>';
    }
    h += '</svg></div>';
    h += '<ul class="atlas-legend">';
    for (var r2 = 0; r2 < routes.length; r2++) h += '<li><span class="atlas-dash"></span>' + esc(routes[r2].label) + '</li>';
    h += '</ul></section>';
    return h;
  };
})();