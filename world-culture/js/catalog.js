const catalog = [
  ['世界风俗','饮食与待客','饮用咖啡的礼仪','炭火上的土耳其咖啡壶','阿拉伯咖啡壶和小杯'],
  ['欧洲历史','日常生活','罗马浴场的日常','刮具与油瓶','柱廊下的浴池'],
  ['欧洲历史','艺术与技艺','佛罗伦萨的画坊','研磨颜料的学徒','托比亚斯与鱼的题材想象'],
  ['欧洲历史','城市与贸易','阿姆斯特丹的运河与港口','运河开挖现场','沿河的商人住宅'],
  ['欧洲历史','日常生活','曼彻斯特的棉纺厂','工人穿的皮木屐','纺纱车间'],
  ['欧洲历史','战争与政治','柏林墙两侧的生活','边界的瞭望塔','墙上的纸条与鲜花'],
  ['跨洲贸易','城市与贸易','一杯咖啡的世界史','也门的咖啡交易','成熟的咖啡果'],
  ['世界风俗','节庆与信仰','春天如何开始','蒙古国的哈萨克家庭迎接春日','日本赏樱便当'],
  ['世界风俗','饮食与待客','从茶室到泡菜坛','京都茶室','腌制泡菜'],
  ['世界风俗','节庆与信仰','墨西哥的亡灵节','万寿菊和纪念祭坛'],
  ['跨洲贸易','饮食与待客','两种咖啡馆','埃塞俄比亚的咖啡仪式','伦敦咖啡馆'],
  ['欧洲历史','城市与贸易','欧洲城市的公共空间','威尼斯的水道','巴黎露天市场','葡萄牙瓷砖外墙'],
  ['跨洲贸易','艺术与技艺','一器与国同名：景德镇的千年窑火'],
  ['跨洲贸易','城市与贸易','从恒河三角洲到曼彻斯特：一块布的世界史'],
  ['世界风俗','日常生活','结绳、驿道与冻干薯：一个没有文字的帝国'],
  ['跨洲贸易','城市与贸易','香料群岛：以血腥守卫的气味'],
  ['跨洲贸易','艺术与技艺','丝国与丝路：一根丝的两千年'],
  ['跨洲贸易','艺术与技艺','纸：从茧到古腾堡'],
  ['跨洲贸易','饮食与待客','糖：最甜也最暴烈的贸易'],
  ['跨洲贸易','饮食与待客','盐：最古老的战略物资'],
  ['跨洲贸易','饮食与待客','可可：从苦祭饮到大众甜块'],
  ['世界风俗','日常生活','时间：从敲钟到标准时'],
  ['世界风俗','日常生活','历法：如何决定一年的开始'],
  ['世界风俗','饮食与待客','面包：生命之粮与价格的政治'],
  ['跨洲贸易','城市与贸易','橡胶：黑金与红橡胶'],
  ['世界风俗','饮食与待客','啤酒：从液体面包到纯净法'],
  ['欧洲历史','战争与政治','火药：从炼丹炉到欧洲炮台'],
  ['跨洲贸易','城市与贸易','指南针：从司南传说到罗盘出海'],
  ['跨洲贸易','饮食与待客','马铃薯：从的的喀喀湖到爱尔兰大饥荒'],
  ['欧洲历史','城市与贸易','纸币：从交子到金匠银行的纸上信用'],
  ['欧洲历史','城市与贸易','鲱鱼、汉萨与北欧的海上商网'],
  ['世界风俗','日常生活','国际象棋：从恰图兰卡到云端对弈'],
  ['跨洲贸易','城市与贸易','黄金、盐与骆驼：曼萨·穆萨与跨撒哈拉商路'],
  ['跨洲贸易','城市与贸易','靛蓝：从恒河染缸到苯胺工厂'],
  ['跨洲贸易','城市与贸易','宝船：郑和七下西洋与海上丝路的鼎盛'],
  ['跨洲贸易','战争与政治','马：从草原到火药时代'],
  ['跨洲贸易','饮食与待客','葡萄酒：从高加索到新世界的瓶子']
]
const ids = ["hospitality","rome","florence","amsterdam","manchester","berlin","coffee","festivals","tea","mexico","ethiopia","venice","jingdezhen","cotton","inca","spice","silk","paper","sugar","salt","chocolate","time","calendar","bread","rubber","beer","gunpowder","compass","potato","banknote","hanse","chess","mali","indigo","zhenghe","horse","wine"]
const extraImages = [[0,6],[1],[2,4],[3,5,7]]
// 新增三篇的配图：全部来自维基共享资源的开放许可照片，保留作者与协议署名
const newChapterImages = {
  jingdezhen: [
    {file:'e12-0', caption:'景德镇昌江东岸：城、塔与远山', credit:'JHH755 · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:景德镇市昌江东岸.JPG', detail:'昌江是景德镇的水路动脉：瓷石、釉果与窑柴顺流进镇，瓷器再经它下水北上的旧日景象已不可见，江畔仍立着纪念窑业的塔。'},
    {file:'e12-1', caption:'明成化年间景德镇窑白瓷碗，釉面开片', credit:'Gary Lee Todd · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Ming_Jingdezhen_Porcelain,_Chenghua_Reign_05.jpg', detail:'釉面开片本是冷却时应力形成的裂纹，宋代却被赏为"冰裂"之美；后世景德镇窑仿烧不辍，成为一种主动的装饰。'},
    {file:'e12-2', caption:'明永乐年间青花碗，内画笔花、外绘蕉叶', credit:'World Imaging · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Blue_and_white_bowl_Jingdezhen_Ming_Yongle_1403_1424.jpg', detail:'青花以钴料在坯上作画、罩透明釉一次高温烧成；永乐、宣德两朝用进口钴料，发色浓艳，世有"永宣青花"之称。'}
  ],
  cotton: [
    {file:'e13-0', caption:'拉贾斯坦邦巴格鲁村：匠人以木版在棉布上压印', credit:'Anildiggiwal · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Woman_doing_Block_Printing_at_Bagru_village,_Jaipur,_India.jpg', detail:'巴格鲁的木版印花以防染浆与染料叠印，一匹布要经多块木版、多道工序与晾晒；这门手艺至今仍在拉贾斯坦邦运转。'},
    {file:'e13-1', caption:'1770—1800 年代的印花棉布夹克与披肩，MoMu 藏', credit:'Hugo Maertens · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Jacket_and_shawl_in_chintz,_skirt_in_glazed_printed_cotton,_1770-1800._MoMu_-_Fashion_Museum_Province_of_Antwerp,_www.momu.be._Photo_by_Hugo_Maertens,_Bruges..jpg', detail:'18 世纪欧洲以穿印度印花棉布（chintz）为尚；这种喜好威胁到本土毛纺与丝纺业，英国随后以立法将进口棉布挡在门外。'},
    {file:'e13-2', caption:'东印度公司帆船"海王星号"离岸，Thomas Luny 绘', credit:'Thomas Luny · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Portrait_of_the_East_Indiaman_Neptune_in_two_positions_off_the_Downs.jpg', detail:'18—19 世纪，东印度公司的帆船把棉布、瓷器与茶叶往返于欧洲与亚洲之间；画中船尾的红底旗即公司的红船旗。'}
  ],
  chocolate: [
    {file:'e20-0', caption:'可可树与果实', credit:'Luisovalles · CC BY 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Matadecacao.jpg', detail:'可可荚直接长在树干上；豆是货币，荚是饮料。'},
    {file:'e20-1', caption:'现代黑巧克力排', credit:'Mx. Granger · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Green_and_Black%27s_dark_chocolate_bar_2.jpg', detail:'从苦祭饮到大众甜块：压榨、回脂与调温把巧克力变成固体。'}
  ],
  salt: [
    {file:'e19-0', caption:'Khewra 岩盐矿（巴基斯坦Salt Range）', credit:'James St. John · CC BY 2.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Rock_salt_(halitite)_(Billianwala_Salt_Member,_Salt_Range_Formation,_Ediacaran_to_Lower_Cambrian;_Khewra_Salt_Mine,_Salt_Range,_Pakistan)_14.jpg', detail:'岩盐矿层是地质年代的蒸发残留；人类采盐已有数千年。'},
    {file:'e19-1', caption:'甘地“食盐进军”（Salt March，公有领域）', credit:'Yann · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Marche_sel.jpg', detail:'1930年甘地率众步行至丹地取盐，打破英属印度盐法垄断。'}
  ],
  time: [
    {file:'e21-0', caption:'水运仪象台现代复原（依据《新仪象法要》）', credit:'Gary Todd · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Water-powered_Astronomical_Clock_Tower_(9834297426).jpg', detail:'复原台高约十二米、分三层：顶层浑仪、中层浑象、底层报时木人与水轮；「天衡」擒纵使水轮只许间歇步进。'},
    {file:'e21-1', caption:'苏颂《新仪象法要》中的水运仪象台图', credit:'苏颂 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Clock_Tower_from_Su_Song%27s_Book_desmear.JPG', detail:'《新仪象法要》是中国现存最详细的古代天文仪器「图说」，六十余幅图逐层记录构造，是后世复原的主要依据。'},
    {file:'e21-2', caption:'算法里《智器必备之书》「象载水钟」书影（大都会艺术博物馆藏）', credit:'算法里 / The Metropolitan Museum of Art · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:%22The_Elephant_Clock%22,_Folio_from_a_Book_of_the_Knowledge_of_Ingenious_Mechanical_Devices_by_al-Jazari_MET_57.51.23.jpg', detail:'象身藏水箱、龙吐水、顶鸟衔牌报时：伊斯兰世界的水钟把测量、演示与娱乐合于一器。'},
    {file:'e21-3', caption:'惠更斯像（卡斯帕·内谢尔绘，1671年）', credit:'Caspar Netscher · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Caspar_Netscher_-_Christiaan_Huygens,_the_astronomer,_1671.jpg', detail:'惠更斯1656年制成第一台摆钟，也曾发现土卫六；摆与游丝让机械计时精确了三百年。'},
    {file:'e21-4', caption:'哈里森H4航海钟（格林尼治皇家博物馆藏）', credit:'Tatters ❀ · CC BY-SA 2.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Clock_that_changed_the_world_(H4,_1759)_-_Flickr_-_Tatters_%E2%9D%80.jpg', detail:'H4形如一只放大的怀表，航程两个多月误差仅约五秒；「钟法」解经度由它证明可行。'}
  ],
  calendar: [
    {file:'e22-0', caption:'恺撒大理石胸像（罗马式肖像类型）', credit:'Ángel M. Felicísimo · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Retrato_de_Julio_C%C3%A9sar_(26724093101)_(cropped).jpg', detail:'前45年凯撒在 Sosigenes 协助下行儒略历：把「年」交给太阳，每四年一闰。'},
    {file:'e22-1', caption:'1582年10月：儒略历与格里高利历对照表（跳过5—14日）', credit:'Andrej Jakobčič · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Koledar_1582_oktober.png', detail:'10月4日之后直接是10月15日：消失的是编号，不是日子；日的连续从未中断。'},
    {file:'e22-2', caption:'登封观星台：郭守敬高表观测处', credit:'Windmemories · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:20250608_Gaocheng_Observatory_01.jpg', detail:'元代郭守敬在此测影定冬至，成就《授时历》365.2425天的回归年值，早格里高利历三百年。'}
  ],
  bread: [
    {file:'e23-0', caption:'13世纪诗篇佩瑟插图中把面包送入烤炉的面包师', credit:'Bruges Public Library · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Baker_baking_bread_in_an_oven_-_miniature_in_a_13th_century_psalter.jpg', detail:'中世纪城市里，面包师行会与面包计量法共同管理「一条面包该有多重」。'},
    {file:'e23-1', caption:'1847年但泽面包骚动铜版画（《伦敦新闻画报》）', credit:'The Illustrated London News · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Bread_Riots_at_Stettin,_24th_April_1847_(engraving).jpg', detail:'1847年欧洲谷价与面包价格骚动连锁，次年革命爆发：面包价格是社会契约的温度计。'},
    {file:'e23-2', caption:'1789年10月巴黎妇女步行凡尔赛（革命时代铜版画）', credit:'佚名 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:A_Versailles,_%C3%A0_Versailles_5_octobre_1789_-_Restoration.jpg', detail:'缺粮与面粉价格把妇女拖向凡尔赛，迫使王室回城——面包骚动即政治。'}
  ],
  rubber: [
    {file:'e24-0', caption:'橡胶树（Hevea brasiliensis）植物图版', credit:'Franz Eugen Köhler · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Hevea_brasiliensis_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-071.jpg', detail:'亚马逊的原产树：野生割胶供养了19世纪末的黑金热，种子后来改变了整个产业地理。'},
    {file:'e24-1', caption:'查尔斯·固特异肖像（Southworth & Hawes 摄影）', credit:'Southworth & Hawes · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Southworth_and_Hawes_-_Charles_Goodyear_(Zeno_Fotografie)_crop.png', detail:'硫化工艺的关键人物：1839年摸索、1844年专利；一生困于债务与诉讼。'},
    {file:'e24-2', caption:'马瑙斯亚马逊剧院内部', credit:'Ridiculopathy · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Interior_of_Teatro_Amazonas,_Manaus,_Brazil_10.jpg', detail:'1896年落成的歌剧院：橡胶财富的直接产物，意大利大理石与金属穹顶。'},
    {file:'e24-3', caption:'福特兰迪亚（Fordlandia）1934年航拍', credit:'Ford Motor Company · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Aerial_View_of_Fordlandia,_Brazil,_1934.jpg', detail:'福特把种植园橡胶搬回亚马逊的尝试：管理移植与病虫害使其于1945年放弃。'},
    {file:'e24-4', caption:'比利时国王 Leopold II 肖像（Bassano 摄，1889年）', credit:'Alexander Bassano · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Leopold_II,_King_of_the_Belgians_by_Alexander_Bassano_(1889).jpg', detail:'刚果自由邦（1885—1908）是他的私人财产：橡胶配额与惩罚性远征构成「红橡胶」的恶名。'}
  ],
  sugar: [
    {file:'e18-0', caption:'白糖、原糖、红糖与拉帕多拉糖', credit:'Romain Behar · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Sucre_blanc_cassonade_complet_rapadura.jpg', detail:'从脱色白糖到未精炼的拉帕多拉：糖的加工程度，就是它与土地和劳动的距离。'},
    {file:'e18-1', caption:'甘蔗（Köhler 植物图版，公有领域）', credit:'Franz Eugen Köhler · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Saccharum_officinarum_-_K%C3%B6hler%E2%80%93s_Medizinal-Pflanzen-125.jpg', detail:'甘蔗是糖的原料；它从新几内亚出发，经印度、阿拉伯世界抵达加勒比。'},
    {file:'e18-2', caption:'糖蜜（blackstrap molasses）', credit:'Badagnani · CC BY 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Blackstrapmolasses.JPG', detail:'糖蜜是结晶糖的副产物，在北美酿成朗姆酒，是三角贸易的一环。'}
  ],
  paper: [
    {file:'e17-0', caption:'蔡伦画像', credit:'佚名 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Cai-lun.jpg', detail:'改进并推广造纸法的东汉宦官；考古证明纸早于他，他是放大器的角色。'},
    {file:'e17-1', caption:'传统造纸：从纸浆槽中捞纸', credit:'Matti&Keti · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Paper_museum_20250309_144543.jpg', detail:'捞纸（sheet formation）是造纸最古老的一步；水碓与胶施后来把纸变成工业。'},
    {file:'e17-2', caption:'古腾堡《圣经》（Lenox 副本）', credit:'NYC Wanderer (Kevin Eng) · CC BY-SA 2.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Gutenberg_Bible,_Lenox_Copy,_New_York_Public_Library,_2009._Pic_01.jpg', detail:'42 行圣经：铅字与螺旋压印机，托住它的是廉价稳定的纸。'}
  ],
  silk: [
    {file:'e16-0', caption:'嫘祖教民蚕桑（《廿一史通俗衍义》木刻插图）', credit:'佚名 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:黃帝妃西陵氏教民蚕（廿一史通俗衍義）.jpg', detail:'传说黄帝之妃嫘祖发现野茧可缫；“丝”字从糸，是汉字保存的记忆。'},
    {file:'e16-1', caption:'敦煌莫高窟壁画：张骞出使西域（局部）', credit:'公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:ZhangQianTravels.jpg', detail:'莫高窟壁画以张骞“凿空”为题——唐人记忆里的汉使，保存在沙漠洞窟的壁上。'},
    {file:'e16-2', caption:'拜占庭泥金手抄本细密画（巴黎诗章集）', credit:'公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Paris_psaulter_gr139_fol7v.jpg', detail:'金底细密画与宫廷人物——蚕种入拜占庭后，帝国成为西方数百年丝织与染色的中心。'}
  ],
  spice: [
    {file:'e15-0', caption:'从班达大岛望班达内拉岛与比利时堡', credit:'Mark Richards · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:BandaBesarIslandSeenFromFortBelgica.JPG', detail:'比利时堡是印尼群岛保存最完好的荷兰堡垒之一；从堡墙望出去，是破火山口潟湖与肉豆蔻园。'},
    {file:'e15-1', caption:'肉豆蔻果实：外皮、假种皮（肉豆蔻衣）与种子（肉豆蔻）', credit:'Slashme · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Nutmeg_fruit_seed_and_aril.jpg', detail:'一枚果实两种香料：种子是肉豆蔻，包着它的绯红假种皮干后成为肉豆蔻衣。'},
    {file:'e15-2', caption:'班达群岛中央破火山口里的活火山班达阿皮', credit:'Mark Richards · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:BandaVolcano.JPG', detail:'班达阿皮至今活跃；火山灰让岛屿土壤肥沃，肉豆蔻树还依赖肯那里树（Canarium indicum）的遮荫。'}
  ],
  inca: [
    {file:'e14-0', caption:'印加道路（Qhapaq Ñan）旁的多边形石墙', credit:'Nina Reicer · CC BY 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Qhapaq_%C3%91an_Chinchaysuyo,_Conquista_street,_Marzo_2026_03.jpg', detail:'印加石墙不用灰浆，石块磨拼得严密无缝，地震时反而不易倾倒；道路沿线的驿站与储仓由米塔劳役维护。'},
    {file:'e14-1', caption:'基普（quipu）：主绳上垂下成束的染色副绳', credit:'Claus Ableiter · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Inca_Quipu.jpg', detail:'结绳以结型、颜色、位置与绳长构成编码；计数功能证据充分，但它能否记录语言，学界仍有争论。'},
    {file:'e14-2', caption:'冻干马铃薯 chuño，装袋待售', credit:'Eric in SF · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Chu%C3%B1o.jpg', detail:'chuño 借高原夜冻昼晒、反复踩踏脱水制成，可保存数年，是印加帝国的备荒粮与远行粮。'}
  ],
  beer: [
    {file:'e25-0', caption:'魏恩海姆修道院铜版画（1690年）', credit:'Ertl/Kraus · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Kupferstich_-_Kloster_Weihenstephan_-_Ertl.jpg', detail:'弗赖辛附近的魏恩海姆山本笃会修道院于1040年获得酿酒售酒之权；今天的巴伐利亚国立啤酒厂自认为它的继承者，自称世界最老的仍在营运的啤酒厂。'},
    {file:'e25-1', caption:'啤酒花球果特写', credit:'H. Zell · CC BY-SA 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Humulus_lupulus_012.jpg', detail:'啤酒花逐步取代格里特（gruit，芳香植物混合物）成为啤酒的苦味与防腐来源；与后来的制冷、纯酵母培养一起，使啤酒成为可长途运输的饮料。'},
    {file:'e25-2', caption:'1516年巴伐利亚《纯净法》刊印文本', credit:'佚名 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Reinheitsgebot.jpg', detail:'法令由威廉四世与路德维希十世在英戈尔施塔特颁布，规定啤酒只能以大麦、啤酒花与水酿造；「Reinheitsgebot」之名与「世界最古老食品法」的名号皆属后世建构。'},
    {file:'e25-3', caption:'约斯特·阿曼木刻《酿洒匠》（The Brewer，16世纪）', credit:'Jost Amman · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:The_Brewer_designed_and_engraved_in_the_Sixteenth._Century_by_J_Amman.png', detail:'16世纪酒坊内部：左侧拱门后一人持械搅槽，中央酿洒匠俯身大桶操作，前景桶板桶箍堆叠、长梯通往阁楼——糖化、装桶与箍桶同处一室。此类行业木刻是理解工业前酿造劳作的图像来源；画面以男性匠作为主，恰与本章「中晚期行业渐落入男性行会之手」一线相映。'}
  ],
  gunpowder: [
    {file:'e26-0', caption:'敦煌壁画中的火枪与手雷（局部，10世纪）', credit:'佚名 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:FireLanceAndGrenade10thCenturyDunhuang.jpg', detail:'这幅壁画是已知最早的「火枪」图像之一：抛射火球与管形喷火器在10世纪的战场上已经出现，火药武器随后发展为从火枪到火铳的火器系列。'},
    {file:'e26-1', caption:'《火龙经》「冲阵火葫芦」图', credit:'佚名（《火龙经》插图） · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Chinese_hand_cannon_with_pellets.jpg', detail:'《火龙经》保存了大量明初火器图：「冲阵火葫芦」是发射铅弹的瓶形手铳，可见14世纪火药武器已形成为管火器系列。'},
    {file:'e26-2', caption:'15世纪手抄本插图：城墙被火炮击破，军队从缺口突入', credit:'佚名 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:15jh_castle_siege.jpg', detail:'图稿出自曾属英王爱德华四世的手抄本（今藏索恩博物馆）：城墙已被火炮打开缺口，持手炮的士兵与弓弩手提供掩护——火药武器由此终结城堡时代。'}
  ],
  compass: [
    {file:'e27-0', caption:'「司南」现代复原模型（昆士兰大学物理博物馆）', credit:'维基共享资源 · CC BY-SA 3.0', url:'https://commons.wikimedia.org/wiki/File:Model_Si_Nan_of_Han_Dynasty.jpg', detail:'勺形司南是据《论衡》等文献记载的现代复原品；考古从未出土战国或汉代实物，勺、斗、车三说至今并存。'},
    {file:'e27-1', caption:'中国航海罗盘，约1760年（格林尼治国家航海博物馆藏）', credit:'Victoria C · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Chinese_Mariner%27s_Compass_c._1760_(NAV0240),_National_Maritime_Museum.JPG', detail:'宋代起水浮磁针成为远洋船舶常规装备；罗盘经伊斯兰世界西传，与海图配合，为大航海时代准备了技术条件。'},
    {file:'e27-2', caption:'古旧中国罗盘（河南开封拍摄）', credit:'Yug（推定） · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Antic_chinese_Compass.jpg', detail:'罗盘（luopan）把磁针与盘面粉向刻度整合为一器；航海罗盘与堪舆罗盘同源而分流。'}
  ],
  potato: [
    {file:'e28-0', caption:'林奈收藏的马铃薯（Solanum tuberosum）图版', credit:'Linnaeus · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Naturalis_Biodiversity_Center_-_L.0939623_-_Vreugdenhil,_J._-_Solanum_tuberosum_Linnaeus_-_Artwork.jpeg', detail:'马铃薯学名 Solanum tuberosum 由林奈确立；的的喀喀湖畔驯化的块茎由此进入林奈分类体系的「户籍」，并走向全球。'},
    {file:'e28-1', caption:'《爱尔兰农人一家发现薯种窖患疫病》（约1847年）', credit:'Daniel MacDonald · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:An_Irish_Peasant_Family_Discovering_the_Blight_of_their_Store_by_Daniel_MacDonald.jpg', detail:'1845年夏，欧洲马铃薯田开始腐烂；病原后被确定为致病疫霉（Phytophthora infestans）；依赖 Lumper 单一品种的爱尔兰农户最先感到寒意。'},
    {file:'e28-2', caption:"Bridget O'Donnell 与她的孩子们（《伦敦新闻画报》1849年12月22日）", credit:'Illustrated London News · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Irish_potato_famine_Bridget_O%27Donnel.jpg', detail:'奥唐奈一家因欠租被逐出小屋，婴儿死于去济贫院路上；她的证词经画报刊出，成为大饥荒流传最广的一手见证之一。'}
  ],
  banknote: [
    {file:'e29-0', caption:'北宋纸币印版（中国印刷博物馆藏，北京）', credit:'Popolon · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Beijing.China_printing_museum.Plate_of_Paper_money.Northern_Song_Dynasty.jpg', detail:'印版凸雕面额文字与装饰图案；交子、会子由民间私券走向官印纸币，雕版印刷是纸币得以大量流通的物质基础。'},
    {file:'e29-1', caption:'英格兰银行首张1英镑券（1797年，英格兰银行博物馆藏）', credit:'Joyofmuseums · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:The_First_%C2%A31_note,_1797_-_Bank_of_England_Museum_-_Joy_of_Museums.jpg', detail:'1797年2月，在战争财政与黄金挤兑压力下，英格兰银行停止兑付现金（「限制发行期」），首次发行1英镑票——纸币从「持票即兑金属币」的凭证，变成不再以黄金为准备的信用工具。'},
    {file:'e29-2', caption:'法国土地赋券（assignat）15苏（1790年代）', credit:'Gatteaux/Gérard · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Assignat_de_15_sols.jpg', detail:'土地赋券原以没收的教会土地为担保，发行很快失控、贬值剧烈；「货币过多追逐货物过少」自此成为各国货币思想里的标准教训。'}
  ],
  hanse: [
    {file:'e30-0', caption:'吕贝克霍尔斯滕门', credit:'Günter Schnitzler · CC BY-SA 3.0 de · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Holstentor_in_L%C3%BCbeck.jpg', detail:'吕贝克有「汉萨之王」之称；双塔霍尔斯滕门（约1464—1478）是城市象征，门上刻着汉萨谚语「Concordia domi forisque」（内外和谐）。'},
    {file:'e30-1', caption:'卑尔根汉萨码头（Bryggen，夜景）', credit:'Smtunli · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Bryggen_Hanseatic_wharf_at_night_Bergen_Norway.jpg', detail:'Bryggen 是汉萨在挪威的商站（Kontor）；德意志商人在此数百年存储转运鱼干与谷物，享有治外特权；木屋群1979年列入世界遗产。'},
    {file:'e30-2', caption:'历史版画：阿姆斯特丹鲱鱼清理与盐渍作坊（Haringpakkerij）', credit:'佚名 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Haringpakkerij_(Nu_Prins_Hendrikkade)_-_Amsterdam.PNG', detail:'鲱鱼必须捕获当日去脏盐渍才能久存远运；荷兰「加布灵」（gabling）腌法后来打破汉萨的波罗的海垄断，阿姆斯特丹成为新鲱鱼贸易中心。'}
  ],
  chess: [
    {file:'e31-0', caption:'《王书》插图叶「布斯鲁格米尔赢得棋戏」（约1300—30年，大都会艺术博物馆藏）', credit:'大都会艺术博物馆 · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:%22Buzurgmihr_Masters_the_Game_of_Chess%22,_Folio_from_a_Shahnama_(Book_of_Kings)_MET_DP159353.jpg', detail:'《王书》保存象棋传入伊朗的传说：印度王送棋谜为难萨珊朝廷，维齐尔布斯鲁格米尔看破棋盘埋伏、为国解围。博物馆注明故事历史性存疑，但它恰好见证象棋「源于印度」的自我叙事。'},
    {file:'e31-1', caption:'阿方索十世《游戏之书》fol. 0044R：西班牙的穆斯林下棋（约1283年）', credit:'Alfonso X · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Book_of_chess_and_dice,_page_0044R._Arab_Muslims_in_Spain.jpg', detail:'卡斯蒂利亚的阿方索十世在托莱多书坊编纂的《游戏之书》把象棋、骰子与棋桌的插图和规则汇编一体；画中穆斯林人物正是象棋经安达卢西亚进入欧洲的中间环节。'},
    {file:'e31-2', caption:'刘易斯棋子（约1150—1200年，大英博物馆藏）', credit:'Joyofmuseums · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Lewis_Chessmen_-_British_Museum_-_Joy_of_Museums_2.jpg', detail:'海象牙与鲸齿雕成，1831年发现于苏格兰外赫布里底群岛刘易斯岛；套件中有皱眉的「狂战士」守卫棋子——欧洲中世纪象棋最有名的存世成套棋子。'}
  ],
  mali: [
    {file:'e32-0', caption:'加泰罗尼亚海图中的曼萨·穆萨（1375年，法国国家图书馆藏）', credit:'Abraham Cresques（归于） · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Catalan_Atlas_BNF_Sheet_6_Mansa_Musa_(cropped).jpg', detail:'1375年加泰罗尼亚海图上，穆萨持金坐像，旁注大意：此王因境内黄金丰沛，是这一带最高贵、最富有的君主——欧洲对非洲君主财富的最早「肖像」。'},
    {file:'e32-1', caption:'马里杰内大清真寺', credit:'Brittany Danisch · CC BY 2.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Great_Mosque_of_Djenne.jpg', detail:'现存建筑为1907年第三次重建，是全球最大的土坯（adobe）建筑；每年抹泥节全镇共同给寺墙重新抹灰，是曼丁卡建筑的活传统。'},
    {file:'e32-2', caption:'修复师整理廷巴克图手稿（2019年）', credit:'Mark Fischer · CC BY-SA 2.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Timbuktu_Manuscript_(48522180467).jpg', detail:'廷巴克图家族数百年保存数十万部阿拉伯语手稿，涵盖法律、天文、医学与诗歌；2012年冲突中保护者把逾20万部偷运至巴马科——手稿是跨撒哈拉商路最珍贵的「货物」之一。'}
  ],
  indigo: [
    {file:'e33-0', caption:'蓝染：织物自发酵染缸中提起（2024年）', credit:'Markmcnbowe97 · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Indigo_dyed_fabric_is_raised_from_the_dye_vat.jpg', detail:'靛蓝不溶于水，须经发酵还原成「白靛」才能上染；织物出缸接触空气，又氧化回不溶的蓝——这一步化学，两千年未变。'},
    {file:'e33-1', caption:'印度阿拉哈巴德的靛蓝工厂：工人搅拌染缸（1877年）', credit:'Oscar Mallitte · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:08-Indigo-factory-(beating-the-Vats)-bw.jpg', detail:'这是1877年印度靛蓝种植与加工的影像记录：种植园经济巅峰期，恒河三角洲的靛蓝经工厂打块、装船，供往欧洲染坊——也供往1859年「蓝色兵变」后的调查卷宗。'},
    {file:'e33-2', caption:'葛饰北斋《神奈川冲浪里》（《富岳三十六景》，约1830—1832年）', credit:'Katsushika Hokusai · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Great_Wave_off_Kanagawa2.jpg', detail:'画中饱和的蓝，是靛蓝与新传入的合成颜料普鲁士蓝的叠加：大都会博物馆的光谱分析证实，「蓝绘」从植物蓝走进合成蓝，就从这幅画开始被世界记住。'}
  ],
  zhenghe: [
    {file:'e34-0', caption:'郑和宝船（模型，展品）', credit:'Mike Peel · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Zheng_He%27s_Treasure_Ship_1.jpg', detail:'《明史》记宝船「修四十四丈，广十八丈者六十二」，折合约130余米；现代船坞考古与造船史研究多认为实际尺度约60—75米——模型的姿态，正是这场争论的注脚。'},
    {file:'e34-1', caption:'《郑和航海图》（茅坤图，收入《武备志》）满剌加一页', credit:'Mao Yuanyi 等 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Mao_Kun_map_-_Malacca.png', detail:'原图是长约560米的卷轴，以二十四方位针位记航向、以「更数」计程，并标水深与导航地标；满剌加（马六甲）是船队出入印度洋的总锚地，图上并见射箭山、毘宋屿等地名。'},
    {file:'e34-2', caption:'南京牛首山南麓郑和墓（衣冠冢，1985年依伊斯兰式重建）', credit:'Peter Pang · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Zheng_He%27s_tomb%2C_Nanjing.jpg', detail:'1433年郑和病逝于归途古里（今卡利卡特），部下携其头发、靴帽归葬于此；坟冢空葬衣冠，船队自此再未出海——「宣德化而柔远人」的远航，止于一份沉默的账目。'}
  ],
  horse: [
    {file:'e35-0', caption:'商代车马坑：车舆朽痕、青铜车器与马骨架原位保存（殷墟，安阳）', credit:'Gary Todd · CC0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Shang_Chariot_from_Yinxu_(Anyang)_02.jpg', detail:'木质车舆的朽痕与随葬青铜器、马骨在坑中原位保存；殷墟车马坑是中国迄今所见最早的畜力车实物标本，其结构与南乌拉尔、鲁查申的战车几乎相同——「西来说」的依据正在这类细节里。'},
    {file:'e35-1', caption:'铜奔马（马踏飞燕，东汉，1969年武威雷台汉墓出土，甘肃省博物馆藏）', credit:'G41rn8 · CC BY-SA 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Gansu_Museum_2007_257.jpg', detail:'三足腾空、一蹄踏于飞鸟之上：汉人对「天马」的想象凝成一只青铜蹄——武帝苦求大宛马而不得的神速，两百年后在河西的青铜里完成。'},
    {file:'e35-2', caption:'飒露紫浮雕（昭陵六骏之一，贞观十年636年，宾夕法尼亚大学博物馆藏）', credit:'SnowFire · CC BY 4.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Emperor_Taizong_Horse_Relief_Saluzi.jpg', detail:'六骏中唯一有人像的一块：丘行恭俯身为中箭的坐骑拔箭。1914年它被盗卖海外，世纪之隔仍立在费城，望着关中平原。'},
    {file:'e35-3', caption:'波兰枪骑兵与 wz.35 反坦克枪（1938年华沙军训照片）', credit:'波兰陆军部 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Polski_u%C5%82an_z_karabinem_przeciwpancernym_UR.jpg', detail:'「长矛冲坦克」神话里的骑兵，背上背的是反坦克枪：1939年的波兰骑兵是现代化部队，长矛与坦克的悲壮画面是战后宣传的摆拍。'}
  ],
  wine: [
    {file:'e36-0', caption:'罗马陶片山（Monte Testaccio）：碎陶台地被草土覆盖，底部露出层叠陶片', credit:'Lalupa（推定）· 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Testaccio_monte_dei_cocci_051204-12-13.JPG', detail:'约一至三世纪罗马以破碎双耳瓶堆成的人工丘，高约三十五米；绝大多数残片是运橄榄油的 Dressel 20 型——酒与油共用同一套海上容器骨架。'},
    {file:'e36-1', caption:'亚美尼亚 Areni-1 洞穴入口：世界已知最早酿酒设施所在', credit:'Serouj · CC BY 3.0 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Areni-1_cave_entrance.jpg', detail:'洞内出土约前4100—前4000年的石砌发酵池与压榨台，残留物检出酒石酸与 malvidin，经测年确认为已知最早酿酒作坊。'},
    {file:'e36-2', caption:'酒神狄奥尼索斯大理石像（卢浮宫藏）', credit:'Marie-Lan Nguyen · CC BY 2.5 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Dionysos_Louvre_Ma87_n2.jpg', detail:'希腊的饮酒阵（symposium）与酒神祭仪绑定：酒须兑水饮用，不兑水被视为蛮族；戏剧亦由酒神祭仪演化而来。'},
    {file:'e36-3', caption:'根瘤蚜（Dactylosphaera vitifolii）1890年科学图版', credit:'未知作者 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Dactylosphaera_vitifolii_MKL_Bd._13_1890_%28128905688%29.jpg', detail:'原产北美的蚜虫，1863年在法国首录后毁掉欧洲大半葡萄园；嫁接美洲抗性砧木是标准解方，也永久改变了世界葡萄园的砧木地图。'},
    {file:'e36-4', caption:'残缺陶土浮雕：萨提尔操作柳条垫葡萄酒榨（罗马，公元1世纪，大英博物馆藏）', credit:'未知作者 · 照片 Jastrow · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Satyrs_vine_press_BM_D550.jpg', detail:'浮雕残片但榨台结构可辨：圆柳条垫层层堆叠，萨提耳自侧面操作；原件在大英博物馆第69展厅（Hamilton 收藏，Cat. Terracottas D 550）。酒榨出现在神话人物手中，与本章的酒神祭仪一线相映。'},
    {file:'e36-5', caption:'《非常时祷书》九月页：葡萄采收（约1412—1416年，尚蒂伊孔代博物馆藏）', credit:'林堡兄弟 · 公有领域 · 维基共享资源', url:'https://commons.wikimedia.org/wiki/File:Les_Tr%C3%A8s_Riches_Heures_du_duc_de_Berry_septembre.jpg', detail:'九月页绘葡萄采收：五人采葡萄，果篮先倒入骡背筐、再倾入牛车上的发酵桶；背景是安茹的索米尔城堡——当地中世纪时已产酒。修道院与庄园葡萄园「哪一畦酿哪种酒」的经验，正有赖于这类图像与契据的共同记录。'}
  ]
}
const drawings = ['待客的咖啡壶','罗马浴场','佛罗伦萨画师','运河与货船','木屐和纺织厂','柏林墙与纸条','也门港口','樱花下的野餐']
const image = (file, caption, credit = 'AI 场景示意') => ({src:'assets/'+file+'.webp', caption, credit})
const museum = 'https://blog.scienceandindustrymuseum.org.uk/clogs-child-poverty/'
const tourism = 'https://www.japan.travel/en/sg/story/time-japans-favourite-spring-activity-hanami-manners-and-what-br/'
const details = {
  bath: '留意池边的柱廊和建筑剖面。沃克塞特的浴场建筑群还设有食品市场，购物和沐浴可以在同一次出门时完成。',
  tobias: '先看右侧少年手里的鱼，再找左下角的小狗。画中鱼鳞的反光格外细致。有人推测鱼和狗出自年轻的达·芬奇之手，画作的馆藏署名仍是韦罗基奥画坊。',
  clogs: '这双木屐约制于1870年。皮革鞋面和木底适合潮湿的街道。它曾由查特街贫民学校借给买不起鞋的儿童。',
  stamp: '这处印记写着学校的缩写和借用条件。把鞋拿去典当可以换来一笔急用的钱，学校明确禁止这么做。',
  wall: '这段遗迹位于柏林尼德基希纳街，靠近马丁·格罗皮乌斯博物馆。今天，参观者可以沿着昔日的边界步行。',
  santos: '照片中可以看到码头、货物和停泊的帆船。咖啡从圣保罗州的种植园运到桑托斯港，再通过海运送往欧洲。',
  picnic: '赏花的人们把席子铺在树下。选择野餐地点时，先确认公园对铺毯、饮食和垃圾处理的规定。',
  bento: '赏花时可以自备饭菜，也可以在百货商店或熟食店购买应季便当。日本国家旅游局提醒，午餐时分的年节摊位常要排队。'
}
const archives = {
  amsterdam: [['canals','阿姆斯特丹同心运河环俯瞰','Andrés Barrios · CC BY-SA 4.0 · 维基共享资源','https://commons.wikimedia.org/wiki/File:Imagen_de_los_canales_concéntricos_en_Ámsterdam.png']],
  hospitality: [['cezve','土耳其咖啡与铜壶（cezve）','Eaeeae · CC BY-SA 3.0 · 维基共享资源','https://commons.wikimedia.org/wiki/File:T%C3%BCrk_Kahvesi_-_Bakir_Cezve.jpg']],
  ethiopia: [['jebena','埃塞俄比亚咖啡壶 jebena','Pete · CC BY-SA 3.0 · 维基共享资源','https://commons.wikimedia.org/wiki/File:Jebena_Ethiopian_coffee_pot.jpg']],
  mexico: [['catrina','卡特里娜形象——波萨达铜版画的视觉后裔','Paolaricaurte · CC BY-SA 4.0 · 维基共享资源','https://commons.wikimedia.org/wiki/File:Catrina_3.jpg']],
  tea: [['rikyu','千利休肖像，长谷川等伯绘（公有领域）','长谷川等伯 · 公有领域 · 维基共享资源','https://commons.wikimedia.org/wiki/File:Sen_no_Rikyu_JPN_(cropped).jpg']],
  venice: [['rialto','横跨大运河的里亚托桥','kallerna · CC BY-SA 4.0 · 维基共享资源','https://commons.wikimedia.org/wiki/File:Rialto_2025_4.jpg']],
  rome: [['bath','罗马时代的沃克塞特浴场复原模型','英格兰遗产机构','https://www.english-heritage.org.uk/learn/story-of-england/romans/roman-bathing/']],
  florence: [['tobias','韦罗基奥画坊《托比亚斯与天使》','伦敦国家美术馆 · NG781','https://www.nationalgallery.org.uk/paintings/workshop-of-andrea-del-verrocchio-tobias-and-the-angel']],
  manchester: [['clogs','约1870年的儿童皮木屐','曼彻斯特科学与工业博物馆',museum],['stamp','木屐上的借用印记','曼彻斯特科学与工业博物馆',museum]],
  berlin: [['wall','尼德基希纳街保存的柏林墙遗迹','dpa · 柏林市政府','https://www.berlin.de/en/attractions-and-sights/3561866-3104052-berlin-wall.en.html']],
  coffee: [['santos','巴西桑托斯港的咖啡装运','维基共享资源 · 布朗大学图书馆','https://library.brown.edu/create/fivecenturiesofchange/chapters/chapter-3/coffee/']],
  festivals: [['picnic','日本公园里的赏樱野餐','日本国家旅游局',tourism],['bento','赏花便当','日本国家旅游局',tourism]]
}
// 延伸阅读：主题互参（贸易史↔工厂史、瓷器↔茶、水城↔水城）
const related = {
  cotton:['manchester','rubber'], manchester:['cotton','time'],
  jingdezhen:['tea'], tea:['jingdezhen'],
  venice:['amsterdam','compass'], amsterdam:['venice','spice','banknote','hanse'],
  spice:['amsterdam','coffee','rubber'],
  silk:['cotton','paper','gunpowder','chess','zhenghe','horse'], paper:['silk','banknote'], sugar:['spice','coffee','chocolate','rubber','wine'],
  salt:['sugar','bread','mali','hanse'], chocolate:['sugar','mexico','coffee'], mexico:['chocolate'],
  coffee:['chocolate'], indigo:['cotton','sugar'], zhenghe:['silk','compass'], horse:['silk','gunpowder'],
  time:['festivals','manchester','calendar'], festivals:['time','calendar','bread'],
  calendar:['time','festivals'], bread:['salt','festivals','beer'],
  rubber:['sugar','spice','cotton'],
  inca:['potato'], beer:['bread','wine'], gunpowder:['silk','horse'], compass:['venice','zhenghe'], potato:['inca'],
  banknote:['amsterdam','paper'], hanse:['amsterdam','salt'], chess:['silk'], mali:['salt'], wine:['beer','sugar'],
}
for (const story of STORIES) {
  const i = ids.indexOf(story.id)
  const [group,theme,title,...captions] = catalog[i]
  Object.assign(story,{group, theme, title})
  if (related[story.id]) story.related = related[story.id]
  story.images = i < 8
    ? [image('b'+i,captions[1]), image('a'+i,captions[0]), image('d'+i,drawings[i],'AI 插画')]
    : i < 12
      ? extraImages[i-8].map((n,k)=>image('c'+n,captions[k]))
      : newChapterImages[story.id].map(o=>({...image(o.file,o.caption,o.credit),url:o.url,detail:o.detail}))
  if (i === 3) story.images.push(image('hero','阿姆斯特丹运河晨景'))
  for (const [file,caption,credit,url] of archives[story.id] || []) {
    story.images.push({...image(file,caption,credit),url,detail:details[file]})
  }
  for (const photo of story.images) {
    photo.type = photo.url ? '馆藏与照片' : photo.credit === 'AI 插画' ? '插画' : '场景示意'
  }
}
