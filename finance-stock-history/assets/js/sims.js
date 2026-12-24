/* ============================================================
   sims.js — 教学模拟（全部为假设数据，仅用于理解机制）
   1) 订单撮合模拟器  2) 复利计算器  3) 价格 vs 总回报  4) 危机传导链
   无外部依赖；图表调用 charts.js。所有面板均标注"教学模拟"。
   ============================================================ */
(function () {
  'use strict';

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'class') n.className = attrs[k]; else if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    if (html != null) n.innerHTML = html;
    return n;
  }
  function fmt(n, d) { d = d == null ? 2 : d; return Number(n).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, function () { return ''; }).replace(/^(-?\d)/, '$1'); }
  function money(n) { return '¥' + Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 2, minimumFractionDigits: 2 }); }
  function pct(n, d) { return (n >= 0 ? '+' : '') + Number(n).toFixed(d == null ? 2 : d) + '%'; }

  /* ============================================================
     1) 订单撮合模拟器
     ============================================================ */
  function initOrderBook(root) {
    if (!root) return;
    var REF = 10.00;
    var initAsks = [[10.05, 800], [10.06, 1200], [10.08, 600], [10.10, 1500], [10.12, 900]];
    var initBids = [[10.04, 1000], [10.03, 700], [10.02, 1300], [10.00, 500], [9.98, 1100]];
    var asks, bids, trades, initMid;

    function reset() {
      asks = initAsks.map(function (a) { return { price: a[0], qty: a[1] }; });
      bids = initBids.map(function (b) { return { price: b[0], qty: b[1] }; });
      trades = [];
      initMid = (asks[0].price + bids[0].price) / 2;
      render();
    }
    function bestAsk() { return asks.length ? asks[0] : null; }
    function bestBid() { return bids.length ? bids[0] : null; }
    function mid() { var a = bestAsk(), b = bestBid(); return a && b ? (a.price + b.price) / 2 : (a ? a.price : b ? b.price : REF); }

    // 吃单：side='buy' 吃 asks；side='sell' 吃 bids。返回 {filled, vwap, levels}
    function match(side, price, qty) {
      var book = side === 'buy' ? asks : bids;
      var filled = 0, cost = 0;
      for (var i = 0; i < book.length && qty > 0;) {
        var lv = book[i];
        // 限价单：买方要求 price>=ask.price 才成交；卖方要求 price<=bid.price
        if (side === 'buy' && price != null && price < lv.price) break;
        if (side === 'sell' && price != null && price > lv.price) break;
        var take = Math.min(qty, lv.qty);
        filled += take; cost += take * lv.price; qty -= take; lv.qty -= take;
        if (lv.qty === 0) book.splice(i, 1); else i++;
      }
      return { filled: filled, vwap: filled ? cost / filled : 0, remaining: qty };
    }
    function addLevel(side, price, qty) {
      var book = side === 'buy' ? bids : asks;
      for (var i = 0; i < book.length; i++) {
        if (book[i].price === price) { book[i].qty += qty; sortBook(side); return; }
      }
      book.push({ price: price, qty: qty }); sortBook(side);
    }
    function sortBook(side) {
      var book = side === 'buy' ? bids : asks;
      book.sort(function (a, b) { return side === 'buy' ? b.price - a.price : a.price - b.price; });
    }

    function placeOrder() {
      var side = $('input[name="ob-side"]:checked', root).value;
      var type = $('select[name="ob-type"]', root).value;
      var qty = Math.max(1, parseInt($('input[name="ob-qty"]', root).value, 10) || 100);
      var price = type === 'limit' ? parseFloat($('input[name="ob-price"]', root).value) : null;
      if (type === 'limit' && (!price || isNaN(price))) { flash('请输入限价单价格'); return; }

      var res = match(side, price, qty);
      if (res.filled > 0) trades.push({ side: side, qty: res.filled, price: res.vwap, type: type });
      if (res.remaining > 0) addLevel(side === 'buy' ? 'buy' : 'sell', price, res.remaining); // 限价单剩余挂入账簿
      else if (type === 'market' && res.remaining > 0) flash('簿内流动性不足，市价单未全部成交');
      render(res);
    }

    function flash(msg) { var f = $('#ob-flash', root); if (f) { f.textContent = msg; f.style.opacity = 1; setTimeout(function () { f.style.opacity = 0; }, 2600); } }

    function renderStats(res) {
      var totalQty = trades.reduce(function (s, t) { return s + t.qty; }, 0);
      var vwap = totalQty ? trades.reduce(function (s, t) { return s + t.qty * t.price; }, 0) / totalQty : 0;
      var last = trades.length ? trades[trades.length - 1].price : mid();
      var impact = vwap ? (vwap - initMid) : 0;
      var box = $('#ob-stats', root);
      box.innerHTML =
        row('累计成交', totalQty ? totalQty + ' 股' : '—') +
        row('成交均价 VWAP', totalQty ? money(vwap) : '—') +
        row('最新价 / 中间价', money(last)) +
        row('相对初始中间价冲击', vwap ? pct((impact / initMid) * 100) : '—') +
        row('买卖价差', money(mid() + (bestAsk() ? bestAsk().price : 0) - (bestBid() ? bestBid().price : 0) - (bestAsk() && bestBid() ? bestAsk().price - bestBid().price : 0)) || '—');
      // 简化：直接显示价差
      var spread = (bestAsk() && bestBid()) ? (bestAsk().price - bestBid().price) : null;
      box.children[4].querySelector('.v').textContent = spread != null ? money(spread) : '—';
      function row(k, v) { return '<div class="row"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; }
    }

    function bookRows(list, side) {
      return list.slice(0, 5).map(function (lv, i) {
        return '<div class="book-row"><span class="lvl">' + (i + 1) + '</span><span class="px">' + lv.price.toFixed(2) + '</span><span class="qty">' + lv.qty + '</span></div>';
      }).join('') || '<div class="book-row faint">— 无挂单 —</div>';
    }

    function render(res) {
      $('#ob-asks', root).innerHTML = bookRows(asks, 'ask');
      $('#ob-bids', root).innerHTML = bookRows(bids, 'bid');
      renderStats(res);
      var log = $('#ob-log', root);
      log.innerHTML = trades.slice(-10).reverse().map(function (t) {
        return '<div class="t"><span class="' + (t.side === 'buy' ? 'buy' : 'sell') + '">' + (t.side === 'buy' ? '买入' : '卖出') + ' ' + t.qty + ' 股</span><span>@ ' + money(t.price) + '（' + (t.type === 'market' ? '市价' : '限价') + '）</span></div>';
      }).join('') || '<div class="faint">尚无成交。试试下一笔市价买单，观察盘口如何被"吃薄"。</div>';
    }

    root.innerHTML =
      '<div class="sim-controls">' +
        '<div class="field"><label>方向</label><div><label style="display:inline-flex;gap:.3em;align-items:center;margin-right:1em"><input type="radio" name="ob-side" value="buy" checked> 买入</label><label style="display:inline-flex;gap:.3em;align-items:center"><input type="radio" name="ob-side" value="sell"> 卖出</label></div></div>' +
        '<div class="field"><label for="ob-type">订单类型</label><select id="ob-type" name="ob-type"><option value="market">市价单</option><option value="limit">限价单</option></select></div>' +
        '<div class="field"><label for="ob-price">限价（元）</label><input id="ob-price" name="ob-price" type="number" step="0.01" value="10.05" min="0.01"></div>' +
        '<div class="field"><label for="ob-qty">数量（股）</label><input id="ob-qty" name="ob-qty" type="number" step="100" value="500" min="100"></div>' +
        '<div class="sim-actions"><button class="sim-btn" id="ob-place" type="button">下单</button><button class="sim-btn ghost" id="ob-reset" type="button">重置盘口</button></div>' +
      '</div>' +
      '<div id="ob-flash" class="small" style="color:var(--zhusha);opacity:0;transition:opacity .3s;height:1.2em"></div>' +
      '<div class="book"><div class="book-side ask"><h4>卖盘（Ask）</h4><div class="book-row" style="border:0;font-size:.72rem;color:var(--ink-faint)"><span>档</span><span style="text-align:right">价格</span><span style="text-align:right">数量</span></div><div id="ob-asks"></div></div>' +
      '<div class="book-side bid"><h4>买盘（Bid）</h4><div class="book-row" style="border:0;font-size:.72rem;color:var(--ink-faint)"><span>档</span><span style="text-align:right">价格</span><span style="text-align:right">数量</span></div><div id="ob-bids"></div></div></div>' +
      '<div class="grid-2" style="margin-top:1rem"><div><h4 class="small muted">成交明细（最近 10 笔）</h4><div class="trade-log" id="ob-log"></div></div><div><h4 class="small muted">统计</h4><div class="sim-output" id="ob-stats"></div></div></div>' +
      '<p class="small faint" style="margin-top:.75rem">撮合规则为简化示意（价格优先、时间优先），非真实交易所算法。盘口与成交均为假设数据，仅用于理解"订单如何变成价格"。</p>';

    $('#ob-place', root).addEventListener('click', placeOrder);
    $('#ob-reset', root).addEventListener('click', reset);
    $('select[name="ob-type"]', root).addEventListener('change', function () {
      var p = $('#ob-price', root); p.disabled = this.value !== 'limit';
    });
    $('#ob-price', root).disabled = true;
    reset();
  }

  /* ============================================================
     2) 复利计算器
     ============================================================ */
  function initCompound(root) {
    if (!root || !window.Chart) return;
    var freqMap = { 1: '按年', 2: '半年', 4: '季度', 12: '按月' };
    function compute() {
      var P = parseFloat($('#cp-p', root).value) || 0;
      var r = (parseFloat($('#cp-r', root).value) || 0) / 100;
      var y = parseInt($('#cp-y', root).value, 10) || 0;
      var n = parseInt($('#cp-n', root).value, 10) || 1;
      var comp = [], simple = [];
      for (var t = 0; t <= y; t++) {
        comp.push([t, P * Math.pow(1 + r / n, n * t)]);
        simple.push([t, P * (1 + r * t)]);
      }
      var finalC = comp[y] ? comp[y][1] : P, finalS = simple[y] ? simple[y][1] : P;
      $('#cp-out', root).innerHTML =
        '<div class="row"><span class="k">复利终值（' + freqMap[n] + '）</span><span class="v">' + money(finalC) + '</span></div>' +
        '<div class="row"><span class="k">单利终值（对比）</span><span class="v">' + money(finalS) + '</span></div>' +
        '<div class="row"><span class="k">复利多产生</span><span class="v">' + money(finalC - finalS) + '</span></div>' +
        '<div class="row"><span class="k">72 法则：约翻倍需</span><span class="v">' + (r > 0 ? (72 / (r * 100)).toFixed(1) + ' 年' : '—') + '</span></div>';
      window.Chart.line($('#cp-chart', root), {
        height: 280, areaFill: true,
        xLabel: '年', yLabel: '金额（元）',
        formatY: function (v) { return v >= 10000 ? (v / 10000).toFixed(v % 10000 === 0 ? 0 : 1) + '万' : Math.round(v); },
        series: [
          { name: '复利', color: 'var(--qinghua)', data: comp, width: 2.5 },
          { name: '单利', color: 'var(--ink-faint)', data: simple, dashed: '5 4', width: 1.5 }
        ],
        legend: true
      });
    }
    root.innerHTML =
      '<div class="sim-controls">' +
        '<div class="field"><label for="cp-p">本金（元）</label><input id="cp-p" type="number" value="10000" min="0" step="1000"></div>' +
        '<div class="field"><label for="cp-r">年化收益率（%）</label><input id="cp-r" type="number" value="6" min="0" max="30" step="0.5"></div>' +
        '<div class="field"><label for="cp-y">年数</label><input id="cp-y" type="number" value="30" min="1" max="60" step="1"></div>' +
        '<div class="field"><label for="cp-n">复利频率</label><select id="cp-n"><option value="1">按年</option><option value="2">半年</option><option value="4">季度</option><option value="12" selected>按月</option></select></div>' +
      '</div>' +
      '<figure class="chart mb-0"><div class="chart-box" id="cp-chart"></div><figcaption>横轴：年；纵轴：账户金额（元）。<span class="src">教学模拟·假设数据</span>，不代表任何真实产品收益。</figcaption></figure>' +
      '<div class="sim-output" id="cp-out" style="margin-top:.75rem"></div>' +
      '<p class="small faint" style="margin-top:.5rem">复利 = 利息再投资，"利滚利"。频率越高、时间越长，复利与单利的差距越大。72 法则：翻倍年数 ≈ 72 ÷ 年化收益率（%）。</p>';
    ['cp-p', 'cp-r', 'cp-y', 'cp-n'].forEach(function (id) { $('#' + id, root).addEventListener('input', compute); });
    compute();
  }

  /* ============================================================
     3) 价格 vs 总回报
     ============================================================ */
  function initTotalReturn(root) {
    if (!root || !window.Chart) return;
    // 假设的 20 年价格路径（元/股）与每股分红（恒定，教学用）
    var prices = [100, 108, 120, 135, 150, 165, 175, 182, 178, 160, 135, 120, 128, 145, 160, 178, 195, 210, 220, 228, 235];
    var divPerShare = 2.5; // 恒定每股分红（元）
    var years = prices.map(function (_, i) { return i; });
    var priceIdx = prices.map(function (p) { return p / prices[0] * 100; });
    // 总回报：分红再投资
    var shares = 100 / prices[0], value = 100, trIdx = [100];
    for (var t = 1; t < prices.length; t++) {
      var divCash = shares * divPerShare;      // 当年分红现金
      shares += divCash / prices[t];            // 以当年价格再投资
      value = shares * prices[t];
      trIdx.push(value / 100 * 100);
    }
    var mode = 'both';
    function seriesFor() {
      var s = [];
      if (mode === 'both' || mode === 'price') s.push({ name: '仅价格（指数化=100）', color: 'var(--ink-faint)', data: years.map(function (y, i) { return [y, priceIdx[i]]; }), width: 2 });
      if (mode === 'both' || mode === 'tr') s.push({ name: '总回报（分红再投资）', color: 'var(--qingci)', data: years.map(function (y, i) { return [y, trIdx[i]]; }), width: 2.5 });
      return s;
    }
    function draw() {
      window.Chart.line($('#tr-chart', root), {
        height: 300, xLabel: '年', yLabel: '指数（期初=100）',
        series: seriesFor(), legend: true,
        markers: [{ x: 10, y: priceIdx[10], label: '低谷', color: 'var(--zhusha)', dy: 16 }]
      });
      var lastP = priceIdx[priceIdx.length - 1], lastT = trIdx[trIdx.length - 1];
      $('#tr-out', root).innerHTML =
        '<div class="row"><span class="k">20 年后·仅价格</span><span class="v">' + lastP.toFixed(1) + '（' + pct(lastP - 100, 1) + '）</span></div>' +
        '<div class="row"><span class="k">20 年后·总回报</span><span class="v">' + lastT.toFixed(1) + '（' + pct(lastT - 100, 1) + '）</span></div>' +
        '<div class="row"><span class="k">分红贡献的差额</span><span class="v">' + (lastT - lastP).toFixed(1) + ' 点</span></div>';
      $('#tr-chart').querySelectorAll('button').forEach(function () {});
    }
    root.innerHTML =
      '<div class="sim-actions" style="margin-bottom:.75rem">' +
        '<button class="sim-btn ghost" data-mode="price" type="button">仅价格</button>' +
        '<button class="sim-btn ghost" data-mode="tr" type="button">仅总回报</button>' +
        '<button class="sim-btn" data-mode="both" type="button">两者对比</button>' +
      '</div>' +
      '<figure class="chart mb-0"><div class="chart-box" id="tr-chart"></div><figcaption>横轴：年（0–20）；纵轴：指数（期初=100）。假设股价路径与每股分红恒定（¥2.5），分红以当年价格再投资。<span class="src">教学模拟·假设数据</span>。</figcaption></figure>' +
      '<div class="sim-output" id="tr-out" style="margin-top:.75rem"></div>' +
      '<p class="small faint" style="margin-top:.5rem">"看价格"会低估长期回报：分红再投资在下跌期能买入更多股份，长期显著抬高总回报曲线。这正是指数"全收益"口径与"价格指数"口径的差异来源。</p>';
    root.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-mode');
        root.querySelectorAll('[data-mode]').forEach(function (x) { x.className = 'sim-btn ghost'; });
        b.className = 'sim-btn';
        draw();
      });
    });
    draw();
  }

  /* ============================================================
     4) 危机传导链（数据驱动）
     ============================================================ */
  var TRANSMISSION = {
    'south-sea-1720': [
      { t: '国债转换提案', d: '1720 年初，南海公司提议以股份承接约 £3100 万英国国债，前景被描绘得极其乐观。' },
      { t: '投机狂热', d: '股价自年初约 £128 一路上涨，分期付款与信贷买入推波助澜，"人人获利"的预期自我强化。', },
      { t: '信贷推高', d: '公司以股票为抵押放贷、投资者以涨幅作为买入理由，杠杆把价格越推越高。' },
      { t: '泡沫破裂', d: '1720 年夏秋，理性怀疑蔓延（《泡沫法》反而引发恐慌），股价从峰值逾 £1,000 急转直下。', crisis: true },
      { t: '股价崩盘', d: '12 月跌至约 £124，无数投资者破产，连带拖累政府债与其他股票。', crisis: true },
      { t: '信贷收缩', d: '以股票抵押的贷款违约，多家银行与票据机构受牵连，信用收紧。' },
      { t: '议会调查与立法', d: '议会调查揭示受贿与内幕交易；《泡沫法》出台， Walpole 借债务重组上台。', policy: true }
    ],
    'crash-1929': [
      { t: '股市投机与保证金交易', d: '1920 年代"繁荣"中，融资买入（保证金）普遍，股价透支基本面。' },
      { t: '10 月崩盘', d: '黑色星期四/星期一/星期二（10/24、10/28、10/29），道指三个交易日重挫，成交激增、行情迟到。', crisis: true },
      { t: '银行坏账与挤兑', d: '银行持有股票与贷款受损，储户取现，1930–33 约 9,000 余家银行停业。', crisis: true },
      { t: '货币与信贷收缩', d: '银行倒闭与金本位约束下货币供给收缩，债务实际负担加重。' },
      { t: '企业与失业', d: '投资与消费骤降，工厂减产、裁员，产出深度下滑。' },
      { t: '贸易收缩', d: 'Smoot-Hawley 关税（1930）引发报复，全球贸易塌缩，加深萧条。' },
      { t: '政策回应', d: '1933 银行假日与存款保险（FDIC）、1933/34 证券法与 SEC、放弃金本位并美元贬值。', policy: true }
    ],
    'breton-woods': [
      { t: '固定汇率体系', d: '1944 年 44 国确立：美元钉黄金（$35/盎司），各国货币钉美元，IMF/世界银行护航。' },
      { t: '贸易与资本流动', d: '战后重建与贸易扩张，美元需求上升，体系运行约三十年（1958 起可自由兑换）。' },
      { t: '美元过剩（特里芬难题）', d: '美国对外美元越来越多，超出黄金储备支撑，美元被高估。' },
      { t: '挤兑黄金', d: '60 年代起法国等国要求兑换黄金，美国黄金储备持续流失。', crisis: true },
      { t: '关闭黄金窗口', d: '1971-08-15 尼克松宣布新经济政策，暂停美元兑黄金，叠加工资物价管制与进口附加税。', crisis: true },
      { t: '固定汇率瓦解', d: '史密森尼协议试图补救失败，1973 年主要货币转向浮动汇率。' },
      { t: '体系遗产', d: '浮动汇率与资本自由流动时代开启，IMF 角色转型为监督与危机援助。', policy: true }
    ],
    'black-monday-1987': [
      { t: '估值偏高与宏观担忧', d: '1987 年夏美股估值偏高，贸易赤字与美元担忧升温，道指 8 月创历史新高后转跌。' },
      { t: '程序化交易与组合保险', d: '组合保险等程序化策略在下跌时自动卖出期货/股票，卖压自我强化（争议焦点）。' },
      { t: '卖压自我强化', d: '抛压触发更多程序化卖出，买盘撤退，价格与卖压形成正反馈。', crisis: true },
      { t: '流动性枯竭', d: '做市商与专家退缩、结算与通信拥堵，买卖价差扩大，市场功能受损。', crisis: true },
      { t: '全球连锁下跌', d: '亚洲先跌、欧洲跟跌、美国补跌，全球股市连锁下挫，单日蒸发近万亿美元市值。', crisis: true },
      { t: '政策回应', d: '美联储 10-20 声明"随时提供流动性"；此后美国引入市场-wide 熔断（1988），结算周期协调。', policy: true }
    ],
    'asian-crisis-1997': [
      { t: '资本自由流入与短期外债', d: '1990 年代资本大量流入亚洲，企业借入短期美元债务、投资地产与制造业。' },
      { t: '汇率高估与经常账户赤字', d: '盯住美元的汇率高估，出口竞争力下降，经常账户赤字累积，外汇储备不足。' },
      { t: '投机攻击', d: '1997 年 5 月起泰铢遭投机攻击，泰国消耗储备干预。', crisis: true },
      { t: '泰铢浮动', d: '1997-07-02 泰国放弃钉住、允许浮动，泰铢 7 月贬约 20%。', crisis: true },
      { t: '区域传染', d: '货币与股市连锁贬值：印尼盾、韩元、泰铢大幅下挫，股市重挫（印尼 -40%、韩 -30%、泰 -26%）。', crisis: true },
      { t: '银行与企业危机', d: '企业美元债务负担骤增、坏账上升，银行与金融公司危机，印尼政局动荡（苏哈托辞职）。' },
      { t: 'IMF 纾困与改革', d: 'IMF 推出泰/印尼/韩大规模援助包并主张紧缩与金融改革；条件与根源争议至今。马来西亚选择资本管制。', policy: true }
    ],
    'dotcom-2000': [
      { t: '低利率与"新经济"叙事', d: '1990 年代末低利率与互联网叙事叠加，资金追逐科技股，IPO 首日暴涨成常态。' },
      { t: '估值飙升', d: '纳指 1999 年涨约 86%，大量无盈利公司获得高估值，"市梦率"取代盈利指标。' },
      { t: '美联储加息', d: '1999-06 至 2000-05 六次加息（4.75%→6.5%），流动性收紧（是否为崩盘主因有争议）。' },
      { t: '估值回归', d: '2000-03-10 纳指见顶 5048.62，随后两年半跌约 78% 至 1114.11。', crisis: true },
      { t: '公司丑闻', d: '安然（2001）、世通（2002）等财务造假暴露，治理与审计缺失显现。', crisis: true },
      { t: '监管改革', d: '《萨班斯-奥克斯利法》（2002）强化审计独立与信息披露；美联储 2001 年多次降息。', policy: true }
    ],
    'gfc-2008': [
      { t: '房价上涨与次级贷款', d: '2000 年代初低利率与房价上涨催生次级房贷，贷款标准放松。' },
      { t: '证券化打包', d: '次贷被打包为 MBS/CDO 并分层出售，风险被稀释也未被真正认识，杠杆普遍。' },
      { t: '房价下跌与违约上升', d: '2006–07 房价见顶回落，次贷违约率上升，MBS/CDO 开始减值。', crisis: true },
      { t: '金融机构减值', d: '持有相关资产的银行与投资机构确认巨额损失，资本受损，同业信任崩塌。', crisis: true },
      { t: '雷曼破产与挤兑', d: '2008-09-15 雷曼破产（美国史上最大），次日货币基金"跌破 1 美元"，货币市场挤兑。', crisis: true },
      { t: '信贷收缩与实体衰退', d: '银行惜贷，信贷收缩传导至企业与家庭，支出下滑、失业上升，全球衰退。', crisis: true },
      { t: '政策回应', d: '美联储零利率（2008-12）与 QE1、TARP 7000 亿、存款保险扩展、金融机构救助与压力测试。', policy: true }
    ],
    'pandemic-2020': [
      { t: '疫情冲击与封锁', d: '2020 年初疫情扩散，多国封锁，人员流动与消费骤停。' },
      { t: '总需求骤降', d: '服务业与出行停摆，企业收入断崖，供应链中断，不确定性飙升。', crisis: true },
      { t: '油价战叠加', d: '沙特与俄罗斯减产谈判破裂，油价暴跌，进一步打击能源与风险资产。', crisis: true },
      { t: '股市急跌与熔断', d: '标普 500 33 天跌约 34%（史上最短熊市）；3 月 9/12/16/18 日四次触发熔断。', crisis: true },
      { t: '现金流与信贷压力', d: '中小企业现金流枯竭，信用利差走阔，存在演变为信贷危机的风险。' },
      { t: '政策回应', d: '美联储零利率 + 无限量 QE（2020-03）与信贷工具；CARES Act 2.2 万亿财政救助；市场 8 月收复前高。', policy: true }
    ]
  };

  function initTransmission(root, eventId) {
    if (!root) return;
    var current = eventId || null;
    var lab = root.hasAttribute('data-lab');

    function renderChain(id) {
      var chain = TRANSMISSION[id];
      var box = $('#tx-chain', root);
      if (!chain || !box) return;
      box.innerHTML = '';
      chain.forEach(function (node, i) {
        if (i > 0) box.appendChild(el('span', { class: 'chain-arrow', text: '→' }));
        var b = el('button', {
          class: 'chain-node' + (node.policy ? ' policy' : '') + (node.crisis ? ' crisis' : ''),
          type: 'button',
          'data-i': i
        });
        b.innerHTML = '<span class="cn-step">环节 ' + (i + 1) + (node.policy ? ' · 政策' : (node.crisis ? ' · 危机' : '')) + '</span><span class="cn-title">' + node.t + '</span><span class="cn-desc">' + node.d.slice(0, 26) + '…</span>';
        b.addEventListener('click', function () { showDetail(i); });
        box.appendChild(b);
      });
      showDetail(0);
      // 自动高亮（一次性，尊重 reduced motion）
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var nodes = box.querySelectorAll('.chain-node'), k = 0;
        var timer = setInterval(function () {
          nodes.forEach(function (n, idx) { n.classList.toggle('active', idx === k); });
          showDetail(k, true);
          k++;
          if (k >= nodes.length) clearInterval(timer);
        }, 1400);
      }
    }
    function showDetail(i, quiet) {
      var chain = TRANSMISSION[current];
      var node = chain[i];
      var d = $('#tx-detail', root);
      if (!d || !node) return;
      d.innerHTML = '<div class="cd-title">环节 ' + (i + 1) + '：' + node.t + (node.policy ? '（政策回应）' : (node.crisis ? '（危机环节）' : '')) + '</div><div>' + node.d + '</div>';
      if (!quiet) {
        var box = $('#tx-chain', root);
        box.querySelectorAll('.chain-node').forEach(function (n, idx) { n.classList.toggle('active', idx === i); });
      }
    }

    if (lab) {
      var ids = Object.keys(TRANSMISSION);
      root.innerHTML =
        '<div class="sim-controls"><div class="field"><label for="tx-select">选择事件</label><select id="tx-select"></select></div></div>' +
        '<div class="chain" id="tx-chain"></div>' +
        '<div class="chain-detail" id="tx-detail"></div>' +
        '<p class="small faint" style="margin-top:.75rem">点击任一环节查看说明。金色左边框为政策回应环节。链路为教学示意，简化了现实中的多重反馈与时滞。</p>';
      var sel = $('#tx-select', root);
      var meta = { 'south-sea-1720': '南海泡沫（1720）', 'crash-1929': '1929 股灾与大萧条', 'breton-woods': '布雷顿森林体系（1944–1973）', 'black-monday-1987': '黑色星期一（1987）', 'asian-crisis-1997': '亚洲金融危机（1997–98）', 'dotcom-2000': '互联网泡沫（2000–02）', 'gfc-2008': '全球金融危机（2007–09）', 'pandemic-2020': '疫情冲击（2020）' };
      ids.forEach(function (id) { var o = el('option', { value: id, text: meta[id] || id }); sel.appendChild(o); });
      sel.addEventListener('change', function () { current = sel.value; renderChain(current); });
      current = ids[0]; sel.value = current; renderChain(current);
    } else {
      root.innerHTML = '<div class="chain" id="tx-chain"></div><div class="chain-detail" id="tx-detail"></div><p class="small faint" style="margin-top:.75rem">点击任一环节查看说明。金色左边框为政策回应环节。链路为教学示意。</p>';
      if (current && TRANSMISSION[current]) renderChain(current);
    }
  }

  /* ---------- 自动初始化 ---------- */
  ready(function () {
    initOrderBook($('#sim-orderbook-body'));
    initCompound($('#sim-compound-body'));
    initTotalReturn($('#sim-totalreturn-body'));
    document.querySelectorAll('[data-transmission]').forEach(function (n) {
      initTransmission(n, n.getAttribute('data-transmission'));
    });
    document.querySelectorAll('[data-transmission-lab]').forEach(function (n) {
      n.setAttribute('data-lab', '');
      initTransmission(n, null);
    });
  });
})();
