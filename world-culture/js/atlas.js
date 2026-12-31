/*!
 * atlas.js —— 《世界人的一天》线路图（路由 atlas）
 * ------------------------------------------------------------------
 * 一张示意图：把各篇故事的地点作为节点，把跨洲贸易与文化传播
 * 作为虚线线路连起来。非精确地理投影，不宣称坐标准确。
 * 节点可点击，跳转 #read/<id>。
 * r5 减密：routes 中标 hover:true 的线路（中部最密 3 条：机制棉布反哺印度/
 * 恰图兰卡沿丝路西行/酒与油：同一套双耳瓶骨架）不渲染常驻标签，悬停线路
 * 显示标签（样式见 css .atlas-route-hover）；图例始终列全部线路，信息不丢失。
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
    { id: 'horse', label: '长安·大都', x: 768, y: 192 },
    { id: 'wine', label: '高加索·罗马', x: 500, y: 215 }
  ];

  // 线路：from→to，label 为线路名
  var routes = [
    { from: 'ethiopia', to: 'coffee', label: '咖啡：高原到港口' },
    { from: 'coffee', to: 'hospitality', label: '咖啡：进入宫廷与城市' },
    { from: 'hospitality', to: 'amsterdam', label: '咖啡：荷兰船把杯子带回欧洲' },
    { from: 'cotton', to: 'manchester', label: '棉布：印花布教会的机器' },
    { from: 'manchester', to: 'cotton', label: '机制棉布反哺印度', hover: true },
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
    { from: 'chess', to: 'silk', label: '恰图兰卡沿丝路西行', hover: true },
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
    { from: 'horse', to: 'gunpowder', label: '骑兵与火药西行' },
    { from: 'wine', to: 'rome', label: '酒与油：同一套双耳瓶骨架', hover: true },
    { from: 'wine', to: 'sugar', label: '殖民作物：酒、糖与种植园劳动' }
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
  /* 二次贝塞尔曲线上 t 处的点（与 curve 同参） */
  function curvePoint(a, b, t) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    var dx = b.x - a.x, dy = b.y - a.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var off = Math.min(46, len * 0.22);
    var cx = mx - dy / len * off, cy = my + dx / len * off;
    var u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y };
  }

  /* ---- 标签防碰撞布局引擎 ----
   * 每个标签预生成一组候选位（按优先级排列），先「最长优先」贪心占位，
   * 再迭代松弛：凡与它标签/圆点相撞者，改取其候选表中第一个完全空位。
   * 宽度用 canvas 实测（与 SVG getBBox 一致），jsdom 无 canvas 时回退估算。
   * 坐标均为 viewBox（0 0 960 400）用户空间。 */
  var LINE_H = 17, PAD = 1;
  function labelW(s, fs) {
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c === 32) w += fs * 0.35;
      else if (c > 0x7f) w += fs * 0.92;
      else if ((c >= 65 && c <= 90) || (c >= 48 && c <= 57)) w += fs * 0.85;
      else w += fs * 0.6;
    }
    return w;
  }
  var _mctx;
  function textW(s, fs, bold) {
    try {
      if (typeof document !== 'undefined' && document.createElement) {
        if (_mctx === undefined) {
          var cv = document.createElement('canvas');
          _mctx = cv.getContext ? cv.getContext('2d') : null;
        }
        if (_mctx) {
          var fam = '"Songti SC","Noto Serif CJK SC",serif';
          try { var cs = getComputedStyle(document.body); if (cs && cs.fontFamily) fam = cs.fontFamily; } catch (e) {}
          _mctx.font = (bold ? 'bold ' : '') + fs + 'px ' + fam;
          var w = _mctx.measureText(s).width;
          if (w > 0) return w;
        }
      }
    } catch (e) { /* 回退 */ }
    return labelW(s, fs);
  }
  function ovDepth(a, b) {
    var ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    var oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return (ox > 0 && oy > 0) ? Math.min(ox, oy) : 0;
  }
  function inView(r) { return r.x >= 2 && r.y >= 2 && r.x + r.w <= 958 && r.y + r.h <= 398; }
  /* obstacles：圆点占位框数组；items：{cands:[rect], pos} 数组（就地写 pos） */
  function layoutLabels(obstacles, items) {
    function collides(r, self) {
      for (var i = 0; i < obstacles.length; i++) if (ovDepth(r, obstacles[i]) > PAD) return true;
      for (var j = 0; j < items.length; j++) {
        if (items[j] === self || items[j].pos == null) continue;
        if (ovDepth(r, items[j].pos) > PAD) return true;
      }
      return false;
    }
    function depthOf(r, self) {
      var d = 0;
      for (var i = 0; i < obstacles.length; i++) { var o = ovDepth(r, obstacles[i]); if (o > d) d = o; }
      for (var j = 0; j < items.length; j++) {
        if (items[j] === self || items[j].pos == null) continue;
        var o2 = ovDepth(r, items[j].pos); if (o2 > d) d = o2;
      }
      return d;
    }
    /* 贪心：按传入顺序，各取第一个空位候选；无空位则取最小重叠候选 */
    for (var g = 0; g < items.length; g++) {
      var it = items[g], best = null, bestD = Infinity;
      for (var k = 0; k < it.cands.length; k++) {
        var c = it.cands[k];
        if (!inView(c)) continue;
        var d = depthOf(c, it);
        if (d <= PAD) { best = c; break; }
        if (d < bestD) { bestD = d; best = c; }
      }
      it.pos = best || it.cands[0];
    }
    /* 松弛：相撞者先试候选位，候选皆撞则环形搜索；至多 80 轮 */
    function ringSearch(it) {
      for (var ring = 6; ring <= 72; ring += 6) {
        for (var ang = 0; ang < 16; ang++) {
          var a2 = ang * Math.PI / 8;
          var r2 = { x: it.pos.x + Math.round(Math.cos(a2) * ring), y: it.pos.y + Math.round(Math.sin(a2) * ring * 0.55), w: it.pos.w, h: it.pos.h };
          if (inView(r2) && !collides(r2, it)) return r2;
        }
      }
      return null;
    }
    for (var round = 0; round < 80; round++) {
      var moved = false;
      for (var m = 0; m < items.length; m++) {
        var item = items[m];
        if (item.pos == null || !collides(item.pos, item)) continue;
        var found = null;
        for (var k2 = 0; k2 < item.cands.length; k2++) {
          var c2 = item.cands[k2];
          if (inView(c2) && !collides(c2, item)) { found = c2; break; }
        }
        if (!found) found = ringSearch(item);
        if (found) { item.pos = found; moved = true; }
      }
      if (!moved) break;
    }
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
    // ---- 标签布局：障碍（节点圆点占位）+ 节点/线路标签候选位 ----
    var obstacles = [];
    for (var oc = 0; oc < nodes.length; oc++) obstacles.push({ x: nodes[oc].x - 10, y: nodes[oc].y - 10, w: 20, h: 20 });
    // 节点标签（14px bold，anchor=start）：右/左/上/下/右上/右下 候选
    var nodeItems = [];
    for (var n = 0; n < nodes.length; n++) {
      var nd = nodes[n];
      var w = textW(nd.label, 14, true);
      nodeItems.push({
        id: nd.id, w: w, h: LINE_H, pos: null,
        cands: [
          { x: nd.x + 15, y: nd.y + 5 - 13, w: w, h: LINE_H },
          { x: nd.x - 15 - w, y: nd.y + 5 - 13, w: w, h: LINE_H },
          { x: nd.x - w / 2, y: nd.y - 14 - 13, w: w, h: LINE_H },
          { x: nd.x - w / 2, y: nd.y + 16 - 13, w: w, h: LINE_H },
          { x: nd.x + 12, y: nd.y - 10 - 13, w: w, h: LINE_H },
          { x: nd.x + 12, y: nd.y + 22 - 13, w: w, h: LINE_H }
        ]
      });
    }
    // 线路标签（11px，anchor=middle）：沿曲线 5 个位置 × 4 档垂直偏移 + 2 个水平逃逸位；中点上方优先。
    // r5 减密：标 hover:true 的线路（中部最密的 3 条）不渲染常驻标签、不参与占位，
    // 改为悬停显示（图例仍列全部线路，信息不丢失；路径 <title> 兜底）。
    var routeItems = [];
    var hoverRoutes = [];
    for (var r = 0; r < routes.length; r++) {
      var a = node(routes[r].from), b = node(routes[r].to);
      if (!a || !b) continue;
      if (routes[r].hover) { hoverRoutes.push({ a: a, b: b, label: routes[r].label }); continue; }
      var lw = textW(routes[r].label, 11, false);
      var cands = [];
      var tsL = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8];
      var dysL = [-8, 20, -20, 32];
      for (var ti = 0; ti < tsL.length; ti++)
        for (var di = 0; di < dysL.length; di++) {
          var pt = curvePoint(a, b, tsL[ti]);
          cands.push({ x: pt.x - lw / 2, y: pt.y + dysL[di] - 10, w: lw, h: 14 });
        }
      var pm = curvePoint(a, b, 0.5);
      cands.push({ x: pm.x - lw - 12, y: pm.y - 18, w: lw, h: 14 });
      cands.push({ x: pm.x + 12, y: pm.y - 18, w: lw, h: 14 });
      routeItems.push({ a: a, b: b, label: routes[r].label, w: lw, h: 14, pos: null, cands: cands });
    }
    // 布局：节点标签优先（锚点），线路标签按长度降序（难者先占）
    var routeOrdered = routeItems.slice().sort(function (p, q) { return q.w - p.w; });
    layoutLabels(obstacles, nodeItems.concat(routeOrdered));
    // 渲染：先全部线路（虚线在下、标签在上），再节点
    for (var r3 = 0; r3 < routeItems.length; r3++) {
      var ri = routeItems[r3];
      h += '<path class="atlas-route" d="' + curve(ri.a, ri.b) + '"><title>' + esc(ri.label) + '</title></path>';
      h += '<text class="atlas-route-label" x="' + (ri.pos.x + ri.w / 2) + '" y="' + (ri.pos.y + 10) + '" text-anchor="middle">' + esc(ri.label) + '</text>';
    }
    // 悬停线路：虚线 + 加宽透明命中区（易悬停）+ 悬停才显示的标签（曲线中点上方）
    for (var r4 = 0; r4 < hoverRoutes.length; r4++) {
      var hr = hoverRoutes[r4];
      var pm4 = curvePoint(hr.a, hr.b, 0.5);
      h += '<g class="atlas-route-hover">';
      h += '<path class="atlas-route" d="' + curve(hr.a, hr.b) + '"><title>' + esc(hr.label) + '</title></path>';
      h += '<path class="atlas-route-hit" d="' + curve(hr.a, hr.b) + '"><title>' + esc(hr.label) + '</title></path>';
      h += '<text class="atlas-route-label is-hover" x="' + pm4.x + '" y="' + (pm4.y - 8) + '" text-anchor="middle">' + esc(hr.label) + '</text>';
      h += '</g>';
    }
    var nodeLabelPos = {};
    for (var ni = 0; ni < nodeItems.length; ni++) nodeLabelPos[nodeItems[ni].id] = { x: nodeItems[ni].pos.x, y: nodeItems[ni].pos.y + 13 };
    // 节点
    for (var n2 = 0; n2 < nodes.length; n2++) {
      var nd2 = nodes[n2];
      var s = byId[nd2.id];
      var title = s ? s.title : nd2.label;
      h += '<g class="atlas-node' + (s ? '' : ' is-draft') + '"' + (s ? ' data-go="read/' + esc(nd2.id) + '"' : '') + ' tabindex="0" role="link" aria-label="' + esc(title) + (s ? '' : '（专题即将推出）') + '">';
      h += '<circle cx="' + nd2.x + '" cy="' + nd2.y + '" r="7"></circle>';
      h += '<circle class="atlas-halo" cx="' + nd2.x + '" cy="' + nd2.y + '" r="12"></circle>';
      var lp = nodeLabelPos[nd2.id];
      h += '<text x="' + lp.x + '" y="' + lp.y + '">' + esc(nd2.label) + '</text>';
      h += '</g>';
    }
    h += '</svg></div>';
    h += '<ul class="atlas-legend">';
    for (var r2 = 0; r2 < routes.length; r2++) h += '<li><span class="atlas-dash"></span>' + esc(routes[r2].label) + '</li>';
    h += '</ul></section>';
    return h;
  };
})();