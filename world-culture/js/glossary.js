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
    { term: '闰秒', orig: 'leap second', story: 'time', def: '为协调原子时与地球自转而给 UTC 增补的秒，1972年被接受；因积累误差，计划于2035年取消。' },
    { term: '纯净法', orig: 'Reinheitsgebot', story: 'beer', def: '1516年巴伐利亚啤酒法：只许以大麦、啤酒花与水酿造；「Reinheitsgebot」之名与「世界最古老食品法」的名号皆属后世建构，1487年慕尼黑法令更早。' },
    { term: '液体面包', orig: 'liquid bread', story: 'beer', def: '啤酒营养价值的比喻；维基词典收录的最早书证在1841年。' },
    { term: '酿洒妇人', orig: 'alewife', story: 'beer', def: '英格兰中世纪女性酿造兼卖酒者，亦称 brewster；家庭酿造长期是女性的灶台事业，「长舌妇人」是后世的漫画形象。' },
    { term: '伏火', orig: 'fuhuo', story: 'gunpowder', def: '唐代炼丹「伏」硝石、硫黄烈性的工艺；反复伏火实验中硝、硫、炭的组合相继现身，「火药」之名由此见于记载。' },
    { term: '回回炮', orig: 'huihui pao', story: 'gunpowder', def: '元初亦思马因与阿老瓦丁从西域带来的配重式抛石机，1273年用于襄阳之战——「西技东送」的罕见案例，与火药西传构成反向镜像。' },
    { term: '佛朗机', orig: 'fo-lang-chi', story: 'gunpowder', def: '明代对葡萄牙耳膛炮的称呼；1523年新会西草湾缴获后朝廷钦准如式制造，火绳枪随后经同一路线传入中国。' },
    { term: '司南', orig: 'si nan', story: 'compass', def: '《论衡》所记勺形指向器；考古从未出土实物，勺、斗、车三说并存，博物馆的勺形「司南」皆为现代复原。' },
    { term: '指南鱼', orig: 'zhi nan yu', story: 'compass', def: '薄铁叶剪鱼、烧红北向淬冷、置水面上指南；1044年《武经总要》载其法，是用地磁场人工磁化的最早记载。' },
    { term: '磁偏角', orig: 'magnetic declination', story: 'compass', def: '磁针所指与真南之间的夹角；沈括《梦溪笔谈》约1088年已记「常微偏东」，「哥伦布发现磁偏角」属夸大。' },
    { term: 'Lumper', orig: 'lumper', story: 'potato', def: '饥荒前爱尔兰种植最广的马铃薯品种，1808年克莱尔郡农业调查已见记载；约三分之一人口只种这一种，极端依赖出于贫困而非口味。' },
    { term: '爱尔兰大饥荒', orig: 'An Gorta Mór', story: 'potato', def: '爱尔兰语「大饥荒」：1845—1852年约百万人死亡、约两百万海外移居；饥荒全程爱尔兰仍在向英国出口粮食。' },
    { term: '交子', orig: 'jiaozi', story: 'banknote', def: '北宋成都民间富户十六户（一说十余户）联保发行的存款凭证，后官办设益州交子务（公历1024年）；官交子以国家信用背书，是世界最早的纸币。' },
    { term: '汇兑银行', orig: 'Wisselbank', story: 'banknote', def: '1609年设立的阿姆斯特丹银行，把各地杂币折成银行货币清算，使该城成为欧洲的商业结算中心。' },
    { term: '土地赋券', orig: 'assignat', story: 'banknote', def: '法国大革命政府以没收教会土地为担保发行的债券；发行失控后剧烈贬值，成为通胀的代名词。' },
    { term: '汉萨', orig: 'Hanse', story: 'hanse', def: '以吕贝克为核心的北欧与波罗的海城市商网；无军队、无常设行政机构，靠大会与禁运协调，称雄波罗的海与北海约五百年。' },
    { term: '商站', orig: 'Kontor', story: 'hanse', def: '汉萨的对外商站：诺夫哥罗德、卑尔根、伦敦、布鲁日四大商站是汉萨特权的飞地，伦敦商站即 Steelyard。' },
    { term: '伦敦商站', orig: 'Steelyard', story: 'hanse', def: '汉萨伦敦商站之名；Kingsford 判其源自中古低地德语 Stâlhof（「样本院」，挂样封印验货）而非「钢之码地」的误译。' },
    { term: '恰图兰卡', orig: 'chaturanga', story: 'chess', def: '梵语「四肢」，本指步兵、骑兵、象兵、战车四兵种；演化为兵、马、象、车的象棋祖先在印度形成，经波斯西传。' },
    { term: 'Shatranj', orig: 'shatranj', story: 'chess', def: '波斯—阿拉伯形式的象棋；阿拉伯征服后在伊斯兰世界兴盛，check、checkmate 与多数棋子名称出自这一层。' },
    { term: '将死', orig: 'checkmate', story: 'chess', def: '主流词源为阿拉伯语「国王无助/束手无策」；「国王死了」是经阿拉伯世界形成的民间词源。' },
    { term: '疯后象棋', orig: 'mad queen chess', story: 'chess', def: '约1475年在西班牙瓦伦西亚王国定型的快速象棋：后（原为只斜走一格的「谋士」）与象获得现代走法，棋局节奏完全重构，最早描写新规则的文献是寓言诗《爱之象棋》。' },
    { term: '曼萨', orig: 'mansa', story: 'mali', def: '曼丁卡语王号，约当「国王」或「大王」；最著名持有者曼萨·穆萨一世以1324年朝觐名动伊斯兰世界。' },
    { term: '格里奥', orig: 'griot', story: 'mali', def: '曼丁卡口头诗人与谱系专家；《松迪亚塔》史诗经格里奥口传，其与史实的边界须谨慎辨析。' },
    { term: '廷巴克图', orig: 'Timbuktu', story: 'mali', def: '撒哈拉南缘城市，跨撒哈拉金盐商路与手稿文化的中心；家族数百年保存数十万部阿拉伯语手稿。' },
    { term: '靛蓝', orig: 'indigo', story: 'indigo', def: '由真靛、anil、菘蓝、蓼蓝等植物制取的蓝色染料；染液须发酵还原成可溶的「白靛」（leuco-indigo）才能上染，出缸氧化后又回到不溶的蓝。' },
    { term: '苯胺紫', orig: 'mauveine', story: 'indigo', def: '1856年珀金在试图合成奎宁失败后发现的第一个合成染料，取自锦葵花名 mauve；煤焦石染料工业由此开端。' },
    { term: '玛雅蓝', orig: 'Maya blue', story: 'indigo', def: '玛雅人以靛蓝与凹凸棒石黏土（palygorskite）复合加热制成的颜料，耐腐蚀、不褪色，被称为先于时代的纳米复合材料。' },
    { term: '蓝色兵变', orig: 'Nil Bidroha / Indigo Revolt', story: 'indigo', def: '1859—1860年孟加拉反靛蓝种植园的农民运动，以拒种与请愿为主，促成1860年靛蓝委员会调查，但未能根除种植业。' },
    { term: '合成靛蓝', orig: 'synthetic indigo', story: 'indigo', def: 'BASF 1897年推出的工业合成靛蓝（Heumann-Pfleger 工艺）；此后的二十年间，世界天然靛蓝产量从约1.9万吨跌不足千吨。' },
    { term: '宝船', orig: 'bao chuan', story: 'zhenghe', def: '郑和船队的旗舰；《明史》记其「修四十四丈，广十八丈」，现代船坞考古与造船史研究多认为实际尺度约60—75米。' },
    { term: '针路', orig: 'zhen lu', story: 'zhenghe', def: '以罗经针位（航向）与更数（一更时航程）记录的航路；《武备志》所收《郑和航海图》即以针路记针位与更数，收入地名五百余个。' },
    { term: '牵星板', orig: 'qian xing ban', story: 'zhenghe', def: '牵星术测星辰高度以定纬度的仪器；《郑和航海图》附五十处牵星观测，船队火长以此导航。' },
    { term: '旧港宣慰司', orig: 'Jiu gang xuan wei si', story: 'zhenghe', def: '郑和剿灭海寇陈祖义后，明廷在巨港（旧港）设置的宣慰使司，任当地华人领袖施进卿；是中原王朝经略南海海外的行政见证。' },
    { term: '三语碑', orig: 'Galle Trilingual Inscription', story: 'zhenghe', def: '1409年郑和船队在锡兰山伽耳所立，以汉、泰米尔、波斯文并列赞佛、毗湿奴与真主；2025年列入教科文组织《世界记忆名录》。' },
    { term: '海禁', orig: 'haijin', story: 'zhenghe', def: '明禁民间私出海通番：最早明文诏令为洪武四年（1371）「仍禁濒海民不得私出海」；所禁者「民之私出海」，朝廷下西洋不在禁例；「片板不许下海」系后世夸大，内海采捕与邻省贩籴本自许行；隆庆元年（1567）部分开海，准贩东西二洋。' },
    { term: '朝贡', orig: 'tributary system', story: 'zhenghe', def: '属国以「贡」名义来庭，朝廷以「厚往薄来」酬答；明代「贡舶与市舶一事」，朝贡贸易是海禁之下唯一合法的海外贸易，勘合制度验证贡船真伪。' },
    { term: '宝船厂', orig: 'Baochuan chang', story: 'zhenghe', def: '南京为官造郑和宝船的造船厂；2003—2004 年南京宝船厂遗址考古出土造船坞池，宝船尺度之争由此再启。' },
    { term: '站赤', orig: 'jam / jamci', story: 'horse', def: '蒙古语「驿传」音译；《元史·兵志》：「元制站赤者，驿传之译名也」；全国设站近一千四百处，有马站、牛站、车站乃至狗站；使臣凭铺马圣旨与金、银字圆符换马取食。' },
    { term: '茶马司', orig: 'Chama si', story: 'horse', def: '宋管理茶马交易的机构；元丰四年（1081）茶场司与买马司合并为都大提举茶马司；名山茶专用易马，岁买马额号称「国马之源」。' },
    { term: '保马法', orig: 'Bao ma fa', story: 'horse', def: '北宋马政：保甲户许养马，官给马或给钱并免赋役，马死则按价赔偿；初衷「隐兵于农」，执行沦为摊派扰民，元祐年间废止。' },
    { term: '市舶司', orig: 'shibo si', story: 'zhenghe', def:'历代在海港设置的海上外贸管理机构：唐显庆六年（661）广州设市舶使（一说开元年间首设，尚非常设）；北宋开宝四年（971）设广州市舶司，南宋增至八处；元设市舶提举司于广州、泉州、杭州、庆元、上海、澉浦、温州七处，世纪末仅存三处；明初罢复无常（洪武七年罢三司、永乐元年复置）；清康熙二十四年（1685）改设江、浙、闽、粤四海关，市舶司遂废。' },
    { term: '勘合', orig: 'kanhe', story: 'zhenghe', def: '验证用的分割符信：分为两半（半印骑缝），一半付外方、一半留作底簿，相见勘验相合为准。明廷以之验证贡舶与日本贸易船，赐勘合于室町幕府，每船携一道，比验于布政司与礼部底簿；嘉靖二年（1523）宁波之乱后日本勘合贸易中止。勘合亦用于驿传与调兵。' },
    { term: '急递铺', orig: 'ji di pu', story: 'horse', def: '元代专递官文书的接力机构：《元史·兵志》「元制，设急递铺，以达四方文书之往来」；每十里或十五里、二十五里设一铺，铺兵昼夜接力（一说一昼夜行四百里）；至元九年（1272）一度改名通远铺。与掌接待官员、运送物资的站赤分工不同；明承其制，与驿站、递运所并称邮驿三大机构。' }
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