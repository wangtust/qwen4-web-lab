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
  ['跨洲贸易','城市与贸易','橡胶：黑金与红橡胶']
]
const ids = ["hospitality","rome","florence","amsterdam","manchester","berlin","coffee","festivals","tea","mexico","ethiopia","venice","jingdezhen","cotton","inca","spice","silk","paper","sugar","salt","chocolate","time","calendar","bread","rubber"]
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
  venice:['amsterdam'], amsterdam:['venice','spice'],
  spice:['amsterdam','coffee','rubber'],
  silk:['cotton','paper'], paper:['silk'], sugar:['spice','coffee','chocolate','rubber'],
  salt:['sugar','bread'], chocolate:['sugar','mexico','coffee'], mexico:['chocolate'],
  coffee:['chocolate'],
  time:['festivals','manchester','calendar'], festivals:['time','calendar','bread'],
  calendar:['time','festivals'], bread:['salt','festivals'],
  rubber:['sugar','spice','cotton'],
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
