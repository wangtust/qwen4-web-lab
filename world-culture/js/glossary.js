/*!
 * glossary.js —— 《世界人的一天》术语表（路由 glossary）
 * 汇集各篇出现的外来术语与专名，注明出处篇目；顶部输入框可即时过滤。
 */
(function () {
  'use strict';
  var esc = window.esc || function (s) { return String(s == null ? '' : s); };

  window.GLOSSARY = [
    { term: 'calico', orig: 'calico', story: 'cotton', def: '源自印度港口卡利卡特（Calicut）的音译，后为平纹棉布的泛称；1700 与 1721 年英国《棉布法》曾禁止其进口与穿着。' },
    { term: 'chintz', orig: 'chīnt / chintz', story: 'cotton', def: '印地语意为“有斑点的”，指印度绘印、上光棉布；17 世纪风靡欧洲，因冲击本土毛纺丝纺业而遭立法排斥。' },
    { term: 'muslin', orig: 'muslin', story: 'cotton', def: '极细棉布；达卡细棉布每平方英寸 800—1200 根纱，其棉种与技艺到 20 世纪初几近失传。' },
    { term: 'khadi', orig: 'khadi', story: 'cotton', def: '手纺手织土布；甘地使纺车与土布成为抵制英布、象征独立运动的旗帜。' },
    { term: '财富外流论', orig: 'drain theory', story: 'cotton', def: '瑙罗吉提出：英国统治使印度财富流向英国；其 1901 年著作系统阐述。' },
    { term: '塞斯特斯', orig: 'sesterces', story: 'cotton', def: '罗马铜币；老普利尼抱怨每年有一亿塞斯特斯流向印度与东方——“黄金外流”论的先声。' },
    { term: '高岭', orig: 'kaolin', story: 'jingdezhen', def: '浮梁县高岭所产瓷土；英文 kaolin 即其音译，是世界上第一种以原产地命名的矿物。' },
    { term: '二元配方', orig: '', story: 'jingdezhen', def: '瓷石与高岭土按比例混合的制瓷工艺，提升耐火度，使大件器得以烧成；一般认为元明时期成熟。' },
    { term: '青花', orig: '', story: 'jingdezhen', def: '以钴料在坯上作画、罩透明釉一次高温烧成；14 世纪在景德镇成熟，钴料一般认为来自西亚。' },
    { term: '克拉克瓷', orig: 'Kraak porcelain', story: 'jingdezhen', def: '专为欧洲市场烧造的外销瓷，因葡萄牙商船（Kraak/carrack）得名。' },
    { term: '奇普', orig: 'quipu / khipu', story: 'inca', def: '结绳记录装置：主绳垂副绳，以结型、颜色、位置与绳长编码；多数记录十进位数字，能否记录语言仍是未决争论。' },
    { term: '查斯基', orig: 'chasqui', story: 'inca', def: '印加驿传跑者；接力站间距诸说并存（约 2.5—9 公里），昼夜运转。' },
    { term: '楚尼奥', orig: 'chuño', story: 'inca', def: '高原冻干马铃薯：夜冻昼晒、踩踏挤水而成，可保存数年乃至数十年。' },
    { term: '米塔', orig: 'mit\'a', story: 'inca', def: '轮班劳役税，十五至五十岁男性轮番服役；须与强制移民实边的“米特马”（mitma）区分。' },
    { term: '艾尼', orig: 'ayni', story: 'inca', def: '安第斯个人间互惠互助，与集体劳作“明卡”（mink\'a）一起，构成再分配之外的水平网络。' },
    { term: '塔万廷苏尤', orig: 'Tawantinsuyu', story: 'inca', def: '克丘亚语“四方的联合”，印加帝国自称；四“方”以库斯科为中心展开。' },
    { term: '阿兹勒赫', orig: 'azulejo', story: 'venice', def: '伊比利亚锡釉彩画瓷砖，源自阿拉伯语 al-zillīj（“磨光的石头”）；在葡萄牙成为写在立面上的公共记忆。' },
    { term: 'poubelle', orig: 'poubelle', story: 'venice', def: '法语“垃圾桶”；源自推行强制有盖垃圾桶法令的塞纳省省长普贝勒之名。' },
    { term: '一期一会', orig: '', story: 'tea', def: '茶会不可重来，主客以全部心意成就一次相会；系于千利休一系茶风的核心理想。' },
    { term: ' kimjang', orig: 'kimjang', story: 'tea', def: '深秋社区集体腌泡菜并分享的协作节律；2013 年列入教科文组织人类非物质文化遗产。' },
    { term: 'qahwa', orig: 'qahwa / kahve', story: 'hospitality', def: '阿拉伯语“咖啡”，经土耳其语 kahve 进入欧洲语系；也指海湾地区待客的小杯浓咖啡礼仪。' },
    { term: 'zarf', orig: 'zarf', story: 'coffee', def: '十八世纪为烫手的瓷咖啡杯发明的金属杯托，把杯子套在其中端持，保护手指。' },
    { term: '便士大学', orig: 'penny university', story: 'coffee', def: '1652 年伦敦咖啡馆兴起后的俗称：付一便士即可入内旁听新闻与议论。' },
    { term: 'ofrenda', orig: 'ofrenda', story: 'mexico', def: '亡灵节家庭祭坛：万寿菊、遗照与亡者生前爱吃的食物，是节日最私密具体的舞台。' },
    { term: '卡特里娜', orig: 'La Catrina', story: 'mexico', def: '波萨达铜版画中的盛装骷髅，原为讥讽附庸风雅者，经里维拉壁画升格为墨西哥民族身份象征。' },
    { term: 'VOC', orig: 'Vereenigde Oostindische Compagnie', story: 'amsterdam', def: '荷兰东印度公司，1602 年成立、获二十一年亚洲贸易垄断；1799 年解散，把运河之城推上贸易之巅。' },
    { term: '丝国', orig: 'Seres / Sericum', story: 'silk', def: '古希腊罗马对中国“丝国”的称呼；英语 silk 与之同源——词源本身就是古代东西联系的化石。' },
    { term: '丝绸之路', orig: 'Seidenstraße', story: 'silk', def: '德国地理学家李希霍芬 19 世纪末在《中国》中发明的词——近代学术概念，不是古人的自述。' },
    { term: '水印', orig: 'watermark', story: 'paper', def: '造纸时用电线标记在纸上压出的半透明图记，最初是作坊商标；如今是古纸断代最有用的工具。' },
    { term: 'sharkara', orig: 'śarkara', story: 'sugar', def: '梵语“碎砾、糖砂”，世界语言中“糖”一词的共同祖先；英语 candy 则源自 khanda（冰糖）。' },
    { term: '蔡侯纸', orig: '', story: 'paper', def: '蔡伦105年奏上之纸；考古证明纸早于他，故他是改进与推广者，而非发明者。' },
    { term: '杜环', orig: 'Du Huan', story: 'paper', def: '怛罗斯之战被俘、归后著《经行记》的唐将；记被俘工匠为丝织、画工、金银匠而未及纸匠——“俘匠传纸”说之反证。' },
    { term: '盐税', orig: 'gabelle', story: 'salt', def: '法国旧制度盐税：地区价差巨大、走私成风，是激起民怨与大革命的元素之一；1790 年革命政权废除。' },
    { term: '可可饮料', orig: 'xocolātl', story: 'chocolate', def: '前哥伦布时代中美洲苦味可可饮的纳瓦特尔语名称；英语 chocolate 的词源（纳瓦特尔语 xocolātl 等）仍有争议。' },
    { term: '天衡', orig: '', story: 'time', def: '水运仪象台“水轮—秤漏—杆系”控制机构：使水轮只许间歇步进，是世界上最早有明确结构记载的擒纵机构。' },
    { term: '时刻宣告人', orig: 'muwaqqit', story: 'time', def: '伊斯兰清真寺的计时员：依太阳与星辰位置判定礼拜时刻与朝向；每日五次礼拜使“时间”成为宗教义务。' },
    { term: '时差方程', orig: 'equation of time', story: 'time', def: '日晷时与钟点时之差，随季节变化、最多约十六分钟；提醒我们“钟上的十二点”未必是“太阳当顶”。' },
    { term: '闰月', orig: 'intercalation', story: 'calendar', def: '阴阳合历为对齐回归年而插入的额外月；中国约每二至三年一闰，犹太历置普尔月，规则各异而目的相同。' },
    { term: '节气', orig: 'solar terms / jiéqì', story: 'calendar', def: '把黄道分作二十四段的太阳坐标：立春、春分、大暑……藏在农历里的纯太阳历，指导农事。' },
    { term: '希吉拉', orig: 'Hijra', story: 'calendar', def: '622年穆罕默德迁徙麦地那；后为伊斯兰历元年——纯阴历因此与季节脱钩，斋月在四季中轮转。' },
    { term: '面包计量法', orig: 'assize of bread', story: 'bread', def: '中世纪英格兰把面包重量与价格同麦价挂钩的法度；名义年份1266，实为晚出汇编的断代。' },
    { term: '面包与马戏', orig: 'panem et circenses', story: 'bread', def: '尤维纳尔讽喻罗马：给得起粮食与娱乐的子民懒得问权力从何而来——粮食即政治。' },
    { term: '流血的木头', orig: 'caoutchouc', story: 'rubber', def: '原住民对橡胶树的称呼，经法国测量队进入欧洲；英语 rubber 一词在1770—1778年间因擦铅笔痕的用途而普及。' },
    { term: '硫化', orig: 'vulcanization', story: 'rubber', def: '硫磺与橡胶共热使其耐冷耐热、弹性可复；以火神 Vulcan 命名，把橡胶从奇品变成工业材料。' },
    { term: '干面', orig: 'itriyya', story: 'bread', def: '阿拉伯语对干面条的称呼：1154年 al-Idrisi 记录西西里 Trabia 批量生产并出口，早于马可·波罗返威尼斯一百多年。' },
    { term: '盐走私者', orig: 'faux-saunage', story: 'salt', def: '法语「私盐」：利用旧制度 gabelle 各税区差价走私盐的人；税差本身就是走私的动机。' },
    { term: '调温', orig: 'conching', story: 'chocolate', def: '以 conche 机搅拌充气巧克力浆的工序，林特1879年发明，赋予丝滑质地，是瑞士巧克力的技术根基。' },
    { term: '闰秒', orig: 'leap second', story: 'time', def: '为协调原子时与地球自转而给 UTC 增补的秒，1972年被接受；因积累误差，计划于2035年取消。' }
  ];

  window.renderGlossary = function () {
    var h = '<section class="glossary-page">';
    h += '<h1 class="glossary-title">术语表</h1>';
    h += '<p class="glossary-sub">全站出现的 ' + window.GLOSSARY.length + ' 个外来术语与专名，各附一句解释与出处篇目。输入即可过滤。</p>';
    h += '<form class="glossary-form" role="search"><input id="glossary-q" type="search" placeholder="过滤术语、原文或篇目" aria-label="过滤术语"></form>';
    h += '<dl class="glossary-list" id="glossary-list">';
    for (var i = 0; i < window.GLOSSARY.length; i++) {
      var g = window.GLOSSARY[i];
      var s = null;
      var st = window.STORIES || [];
      for (var j = 0; j < st.length; j++) if (st[j].id === g.story) s = st[j];
      h += '<div class="glossary-item" data-hay="' + esc((g.term + ' ' + g.orig + ' ' + (s ? s.title : '')).toLowerCase()) + '">';
      h += '<dt class="glossary-term">' + esc(g.term) + (g.orig ? '<span class="glossary-orig">' + esc(g.orig) + '</span>' : '') + '</dt>';
      h += '<dd class="glossary-def">' + esc(g.def) + '</dd>';
      if (s) h += '<dd class="glossary-src"><a href="#read/' + esc(s.id) + '">' + esc(s.title) + ' →</a></dd>';
      h += '</div>';
    }
    h += '</dl></section>';
    return h;
  };

  // 过滤：就地隐藏不匹配项
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'glossary-q') return;
    var q = e.target.value.trim().toLowerCase();
    var items = document.querySelectorAll('#glossary-list .glossary-item');
    for (var i = 0; i < items.length; i++) {
      var hay = items[i].getAttribute('data-hay') || '';
      items[i].hidden = q && hay.indexOf(q) < 0;
    }
  });
})();