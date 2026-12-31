/* 五代十国 · 数据层：政权、地图年代、大事、继承关系
   坐标为示意性平面坐标（1000×720），非精确政区边界。 */
window.DATA = (function () {
  "use strict";

  /* ---------- 政权底色（旗色） ---------- */
  var COLORS = {
    liang: "#b08a3e", tang: "#9c4a3c", jin: "#64798c", han: "#414a52", zhou: "#3e6b5f",
    song: "#cf4a2e",
    wu: "#6fa287", nantang: "#2f5d74", wuyue: "#c9a227", min: "#b5651d",
    chu: "#a5623e", nanhan: "#177e89", qianshu: "#7b5ea7", houshu: "#5e4488",
    nanping: "#8a8f5c", beihan: "#3d4a63", liao: "#4a4458", guiyi: "#7d6653",
    tibet: "#c3c7bc", uighur: "#cdD0c6"
  };

  /* ---------- 基础图斑（示意） ---------- */
  var SHAPES = {
    liao:      [[600,58],[770,46],[868,112],[846,206],[748,246],[662,226],[612,160]],
    beihan:    [[452,212],[508,202],[530,248],[508,292],[458,288],[436,250]],
    core:      [[498,278],[622,268],[684,300],[694,362],[642,402],[560,412],[498,392],[468,330]],
    core959:   [[498,238],[560,228],[622,238],[676,262],[694,320],[688,368],[640,402],[558,412],[496,392],[466,330],[470,272]],
    wu:        [[598,338],[700,328],[742,368],[722,420],[650,432],[598,402]],
    nantang:   [[556,348],[678,338],[732,378],[724,452],[650,484],[568,462],[536,400]],
    nantang958:[[568,368],[672,360],[716,392],[706,452],[640,478],[576,458],[548,408]],
    wuyue:     [[678,418],[760,408],[792,458],[762,512],[700,512],[668,470]],
    min:       [[658,478],[730,468],[752,528],[712,570],[660,552],[642,510]],
    shu:       [[268,398],[382,388],[432,440],[422,522],[350,562],[278,532],[248,460]],
    nanhan:    [[478,578],[622,568],[682,610],[652,662],[560,682],[478,652],[456,610]],
    chu:       [[478,448],[580,438],[622,478],[602,540],[520,560],[468,520],[458,478]],
    nanping:   [[478,408],[532,402],[548,440],[520,466],[478,460],[462,434]],
    guiyi:     [[88,218],[192,208],[222,250],[190,292],[108,292],[72,254]],
    tibet:     [[98,330],[322,318],[402,380],[382,482],[280,542],[148,520],[76,430]],
    uighur:    [[98,118],[262,108],[302,160],[250,202],[128,202],[76,160]]
  };

  /* ---------- 政权元数据 ---------- */
  var REGIMES = {
    liang:    { name: "后梁", color: COLORS.liang,    years: "907—923",  capital: "汴州（开封）", founder: "朱温", note: "53 年乱世开篇。朱温篡唐，都汴州，与河东李氏争天下二十余年。" },
    tang:     { name: "后唐", color: COLORS.tang,     years: "923—936",  capital: "洛阳", founder: "李存勖", note: "沙陀李克用、李存勖父子所建，灭梁入洛阳，国号仍称唐。926 年兴教门之变而亡。" },
    jin:      { name: "后晋", color: COLORS.jin,      years: "936—947",  capital: "汴州（开封）", founder: "石敬瑭", note: "石敬瑭借契丹兵灭唐称帝，割燕云十六州，认辽主为父，947 为辽所灭。" },
    han:      { name: "后汉", color: COLORS.han,      years: "947—950",  capital: "汴州（开封）", founder: "刘知远", note: "五代最短命王朝，仅四年。刘知远趁辽军北撤入汴建汉。" },
    zhou:     { name: "后周", color: COLORS.zhou,     years: "951—960",  capital: "汴州（开封）", founder: "郭威", note: "郭威建周，传世宗柴荣，改革整军、均田、限佛，为宋统一奠基。" },
    song:     { name: "宋",   color: COLORS.song,     years: "960—",     capital: "汴州（开封）", founder: "赵匡胤", note: "陈桥兵变代周。行'先南后北'，979 灭北汉，结束中原分裂。" },
    wu:       { name: "吴（杨吴）", color: COLORS.wu, years: "902—937",  capital: "扬州→金陵", founder: "杨行密", note: "唐末杨行密据江淮，封吴王。937 年为徐知诰（李昪）所代。" },
    nantang:  { name: "南唐", color: COLORS.nantang, years: "937—975",  capital: "金陵（江宁府）", founder: "李昪", note: "十国国力最强者，中主后去帝号称唐国主。词赋甲于东南，975 年亡于宋。" },
    wuyue:    { name: "吴越", color: COLORS.wuyue,    years: "907—978",  capital: "杭州", founder: "钱镠", note: "钱镠据两浙，保境安民，筑捍海石塘。978 年钱俶纳土归宋，全土入宋。" },
    min:      { name: "闽",   color: COLORS.min,      years: "893—945",  capital: "长乐（后迁福州）", founder: "王审知", note: "王氏据福建，兴学劝桑。内乱后 945 为南唐所灭。" },
    chu:      { name: "楚",   color: COLORS.chu,      years: "907—951",  capital: "长沙", founder: "马殷", note: "马氏据湖南，兴茶业、通邻好。951 年为南唐所乘而亡。" },
    nanhan:   { name: "南汉", color: COLORS.nanhan,   years: "917—971",  capital: "兴王府（广州）", founder: "刘䶮", note: "刘氏据岭南五十年，'岭表无事'。971 年宋军克广州而降。" },
    qianshu:  { name: "前蜀", color: COLORS.qianshu,  years: "907—925",  capital: "成都", founder: "王建", note: "王建据西川称帝，国险民众。925 年后唐灭之。" },
    houshu:   { name: "后蜀", color: COLORS.houshu,   years: "934—965",  capital: "成都", founder: "孟知祥", note: "孟氏据两川，毋昭裔刻蜀石经。965 年宋灭之。" },
    nanping:  { name: "南平（荆南）", color: COLORS.nanping, years: "907—963", capital: "江陵", founder: "高季兴", note: "高氏据荆南，'四分五裂之国'，叠事三国自保。963 年宋军假道即收其地。" },
    beihan:   { name: "北汉", color: COLORS.beihan,   years: "951—979",  capital: "太原（晋阳）", founder: "刘崇", note: "十国唯一北方政权，依契丹以抗周宋。979 年宋太宗亲征而灭，十国终。" },
    liao:     { name: "辽（契丹）", color: COLORS.liao, years: "916—",   capital: "上京临潢府", founder: "耶律阿保机", note: "916 年耶律阿保机称帝建契丹，947 年改国号辽。得燕云十六州后与宋对峙。" },
    guiyi:    { name: "归义军", color: COLORS.guiyi,  years: "851—",     capital: "沙州（敦煌）", founder: "张议潮", note: "张氏、曹氏相继据敦煌，联姻回鹘于阗，奉中原正朔，延续近二百年。" },
    tibet:    { name: "吐蕃分裂", color: COLORS.tibet, years: "—", capital: "—", founder: "—", note: "赞普王朝崩溃后，青藏高原分裂为诸部政权。" },
    uighur:   { name: "回鹘", color: COLORS.uighur,   years: "—", capital: "—", founder: "—", note: "漠北回鹘汗国崩溃后，甘州、西州回鹘与高昌回鹘并立。" }
  };

  /* ---------- 年代疆域（示意） ---------- */
  var ERAS = [
    {
      year: 907, label: "907 · 梁晋对峙",
      caption: "朱温篡唐建梁，李存勖承晋王位，天下二分于汴与晋；杨吴、前蜀、钱氏吴越各据一方，契丹方立。",
      regions: [
        { id: "liang", shape: "core" }, { id: "wu", shape: "wu" }, { id: "qianshu", shape: "shu" },
        { id: "wuyue", shape: "wuyue" }, { id: "min", shape: "min" }, { id: "chu", shape: "chu" },
        { id: "nanping", shape: "nanping" }, { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 923, label: "923 · 后唐灭梁",
      caption: "李存勖灭梁称帝，建号唐，都洛阳；北方粗定，南方诸国仍各自为政。",
      regions: [
        { id: "tang", shape: "core" }, { id: "wu", shape: "wu" }, { id: "qianshu", shape: "shu" },
        { id: "wuyue", shape: "wuyue" }, { id: "min", shape: "min" }, { id: "chu", shape: "chu" },
        { id: "nanping", shape: "nanping" }, { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 936, label: "936 · 石晋割地",
      caption: "石敬瑭灭唐建晋，以燕云十六州赂契丹；李昪代吴建齐（后改唐），南唐将兴。",
      regions: [
        { id: "jin", shape: "core" }, { id: "wu", shape: "wu" }, { id: "houshu", shape: "shu" },
        { id: "wuyue", shape: "wuyue" }, { id: "min", shape: "min" }, { id: "chu", shape: "chu" },
        { id: "nanhan", shape: "nanhan" }, { id: "nanping", shape: "nanping" },
        { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 947, label: "947 · 辽入汴梁",
      caption: "契丹南征灭晋，俘石重贵；刘知远入汴建汉。闽亡于唐，楚危在旦夕。",
      regions: [
        { id: "han", shape: "core" }, { id: "nantang", shape: "nantang" }, { id: "houshu", shape: "shu" },
        { id: "wuyue", shape: "wuyue" }, { id: "chu", shape: "chu" }, { id: "nanhan", shape: "nanhan" },
        { id: "nanping", shape: "nanping" }, { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 959, label: "959 · 世宗北伐",
      caption: "周世宗北伐：辽关南守臣相继以城降，关南入周；六月世宗病返，数月后崩逝，再数月陈桥兵变。",
      regions: [
        { id: "zhou", shape: "core959" }, { id: "nantang958", shape: "nantang958" }, { id: "houshu", shape: "shu" },
        { id: "wuyue", shape: "wuyue" }, { id: "chu", shape: "chu" }, { id: "nanhan", shape: "nanhan" },
        { id: "nanping", shape: "nanping" }, { id: "beihan", shape: "beihan" },
        { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 960, label: "960 · 宋周鼎革",
      caption: "陈桥兵变，赵匡胤代周建宋；北汉依辽如故，宋承周制，统一之局已定。",
      regions: [
        { id: "song", shape: "core959" }, { id: "nantang958", shape: "nantang958" }, { id: "houshu", shape: "shu" },
        { id: "wuyue", shape: "wuyue" }, { id: "chu", shape: "chu" }, { id: "nanhan", shape: "nanhan" },
        { id: "nanping", shape: "nanping" }, { id: "beihan", shape: "beihan" },
        { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 965, label: "965 · 宋灭后蜀",
      caption: "宋灭后蜀得两川，荆湖已平，长江上中游皆入宋版图；南唐、吴越犹存。",
      regions: [
        { id: "song", shape: "core959" }, { id: "songshu", shape: "shu" }, { id: "nantang958", shape: "nantang958" },
        { id: "wuyue", shape: "wuyue" }, { id: "songchu", shape: "chu" }, { id: "nanhan", shape: "nanhan" },
        { id: "beihan", shape: "beihan" }, { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 971, label: "971 · 宋平岭南",
      caption: "潘美克广州，刘鋹降，南汉亡；岭南五十年'岭表无事'之局终。",
      regions: [
        { id: "song", shape: "core959" }, { id: "songshu", shape: "shu" }, { id: "songnanhan", shape: "nanhan" },
        { id: "nantang958", shape: "nantang958" }, { id: "wuyue", shape: "wuyue" },
        { id: "beihan", shape: "beihan" }, { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 975, label: "975 · 江南平",
      caption: "平蜀后十年，曹彬下金陵，李煜出降，南唐亡；'多少恨，昨夜梦魂中'。",
      regions: [
        { id: "song", shape: "core959" }, { id: "songshu", shape: "shu" }, { id: "songnanhan", shape: "nanhan" },
        { id: "songsouth", shape: "nantang958" }, { id: "wuyue", shape: "wuyue" },
        { id: "beihan", shape: "beihan" }, { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    },
    {
      year: 979, label: "979 · 十国终",
      caption: "宋太宗灭北汉，五代十国分裂终结；宋旋攻辽，有高梁河之役，燕云终宋之世未复。",
      regions: [
        { id: "song", shape: "core959" }, { id: "songshu", shape: "shu" }, { id: "songnanhan", shape: "nanhan" },
        { id: "songsouth", shape: "nantang958" }, { id: "songbeihan", shape: "beihan" },
        { id: "liao", shape: "liao" }, { id: "guiyi", shape: "guiyi" }
      ]
    }
  ];
  /* 宋属图斑统一用宋色 */
  ["songshu", "songchu", "songnanhan", "songsouth", "songbeihan"].forEach(function (k) {
    SHAPES[k] = SHAPES[k === "songshu" ? "shu" : k === "songchu" ? "chu" : k === "songnanhan" ? "nanhan" : k === "songsouth" ? "nantang958" : "beihan"];
    REGIMES[k] = { name: "宋", color: COLORS.song };
  });
  REGIMES.nantang958 = { name: "南唐（去帝号后）", color: COLORS.nantang };

  /* ---------- 大事编年 ---------- */
  var EVENTS = [
    { y: 902, t: "杨行密封吴王，杨吴成形", d: "唐封据有江淮之杨行密为吴王，扬州为都，江淮半独立。", k: "sys" },
    { y: 904, t: "朱温弑唐昭宗", d: "朱温遣蒋玄晖弑昭宗，迁都洛阳，长安宫室拆毁；唐室名存实亡。", k: "war" },
    { y: 905, t: "白马驿之祸", d: "裴枢等三十余名朝士被杀于滑州白马驿，投尸黄河；李振所谓'此辈常自言清流，可投之河，使为浊流'。千年门阀士族至此扫地的。", k: "war" },
    { y: 907, t: "朱温篡唐建梁", d: "唐哀帝禅位，后梁建，都汴州；五代始。同年王建称帝于成都（前蜀），钱镠受封吴越王兼淮南节度使。", k: "sys" },
    { y: 910, t: "钱镠筑捍海石塘", d: "竹笼石塘法成杭州城基，'钱王射潮'传说由此；西湖置撩湖兵。", k: "culture" },
    { y: 916, t: "耶律阿保机称帝", d: "契丹建国，都上京临潢府；燕云之祸始此。", k: "sys" },
    { y: 917, t: "刘䶮称帝，国号越", d: "刘龑于广州称帝，国号大越，改元乾亨；次年改国号曰汉，史称南汉。", k: "sys" },
    { y: 923, t: "后唐灭梁，李存勖称帝", d: "四月存勖即皇帝位于魏州，国号唐，改元同光；十月奇袭汴州灭梁，末帝为部将皇甫麟所弑；都洛阳。", k: "war" },
    { y: 925, t: "后唐灭前蜀", d: "郭崇韬克成都，王衍降；得两川，后唐疆土由此极盛，后人谓'五代领域无盛于此者'。", k: "war" },
    { y: 926, t: "兴教门之变", d: "魏博牙兵叛，李嗣源反；伶人郭从谦作乱，庄宗李存勖中流矢死于绛霄殿，'数十伶人困之'。", k: "war" },
    { y: 932, t: "后唐始刻九经", d: "冯道、李愚奏请依石经文字刻《九经》印板，国子监校刊；历四朝二十一年，至后周广顺三年成。", k: "culture" },
    { y: 934, t: "孟知祥建后蜀；李从珂自立", d: "孟知祥据两川称帝，是后蜀；李从珂杀唐闵帝自立，是后唐末帝。", k: "war" },
    { y: 936, t: "石敬瑭建后晋，割燕云", d: "以十六州赂契丹，称'儿皇帝'；后唐亡于李从珂自焚。", k: "sys" },
    { y: 937, t: "李昪代吴建齐", d: "徐知诰受吴禅，国号大齐；后复姓李，改唐，史称南唐。", k: "sys" },
    { y: 938, t: "燕云十六州入辽", d: "晋割地完成；契丹得关以南平原，宋后来百年不得其险。", k: "sys" },
    { y: 945, t: "南唐灭闽", d: "闽内乱，南唐取福州；泉漳旋为留从效、陈洪进等镇将所据，978 年陈洪进纳土。", k: "war" },
    { y: 947, t: "辽灭晋入汴，后汉建", d: "耶律德光执石重贵，灭晋；刘知远入汴建汉，改元乾祐；辽主改国号曰辽，北返后死去。", k: "war" },
    { y: 950, t: "隐帝诛杨史，郭威反", d: "刘承祐杀杨邠、史弘肇等并及郭威家属；威起兵入汴，隐帝死；次年建周。", k: "war" },
    { y: 951, t: "后周建，北汉立", d: "郭威称帝，国号周；刘崇据太原称帝，依契丹，是北汉。楚亡于南唐。", k: "sys" },
    { y: 953, t: "九经刻成", d: "广顺三年田敏进印板九经各二部；乱世官刻成，'虽乱世，九经传布甚广'。", k: "culture" },
    { y: 954, t: "高平之战", d: "北汉合辽军侵周，柴荣亲征，赵匡胤先登，樊爱能等退保者斩之；世宗由是整禁军。", k: "war" },
    { y: 955, t: "世宗限佛", d: "存寺 2694，废 30336，僧尼还俗 61200；禁私度，铸铜像为钱。'三武一宗'之一。", k: "sys" },
    { y: 956, t: "简阅禁军，募天下壮士", d: "世宗谓'凡兵务精不务多'；选诸镇精锐补禁军，老弱羸者斥去之，禁军由是精整。", k: "sys" },
    { y: 958, t: "《大周刑统》颁行；淮南入周", d: "南唐去唐国号、献江北十四州；均定河南六十州田赋，颁《均田图》。", k: "sys" },
    { y: 959, t: "世宗北伐，关南入周", d: "世宗亲征，辽关南守臣以城相继来降；六月病返汴京，秋崩逝，年三十九。", k: "war" },
    { y: 960, t: "陈桥兵变，宋建", d: "镇、定二州警报契丹与北汉入寇，赵匡胤率军出师；至开封东北陈桥驿，诸将黄袍加身，还京代周。", k: "war" },
    { y: 961, t: "杯酒释兵权；平李筠、李重进", d: "释石守信等典禁兵者兵权；李筠据潞州、李重进据扬州相继反，太祖亲征平之。", k: "sys" },
    { y: 963, t: "宋平荆湖，假途灭虢", d: "宋以讨张文表为名，命慕容延钊、李处耘借道荆南：高继冲出迎，纳牌印，荆南三州十七县、户十四万二千三百随入宋版；张文表既平，军仍进克朗州，周保权降，尽复湖南旧地，凡得州十四、监一、县六十六、户九万七千三百八十八（《长编》卷四；《宋史·地理志》作“州十五”、《新五代史》作“十州”，《十国春秋》卷七〇注“欧阳史作十州，宋太祖纪作州十四，今从宋地理志”——诸书州数异，今从《长编》）。初置诸州通判。", k: "war" },
    { y: 965, t: "宋灭后蜀", d: "王全斌、刘光义分路入蜀，孟昶降；自出师至降才六十六日，得州四十五、县一百九十八（《长编》作四十六州、二百四十县）。", k: "war" },
    { y: 965, t: "吴越印造宝箧印经", d: "钱俶印《宝箧印经》八万四千卷，藏于宝塔（愿文系乙丑岁，即乾德三年）；吴越刻经印经甲于东南。", k: "culture" },
    { y: 970, t: "宋征南汉", d: "潘美发潭州，破贺州、韶州，象阵败；次年克广州。", k: "war" },
    { y: 971, t: "南汉亡", d: "刘鋹降，南汉亡，得州六十、县二百十四、户十七万余，岭南皆入版图。", k: "war" },
    { y: 974, t: "宋大举伐南唐", d: "曹彬、潘美率马步军约十万水陆东下；宋军自荆湖沿江而下，克池州、采石，筑浮梁跨江济师。", k: "war" },
    { y: 975, t: "金陵破，南唐亡", d: "采石济师、秦淮火攻；朱令赟援军号十五万，败没于皖口；李煜率臣僚诣军门请罪，江南入宋版籍。", k: "war" },
    { y: 978, t: "钱俶纳土归宋", d: "陈洪进献漳泉；钱俶上表纳所管十三州、军、八十六县、五十五万余户——全土入宋，兵不血刃。", k: "sys" },
    { y: 979, t: "宋灭北汉，十国终", d: "太宗亲征，石岭关败辽援；刘继元降，五代十国分裂终结。宋乘胜攻辽，战于高梁河，失利。", k: "war" }
  ];

  /* ---------- 继承关系（节点+边） ---------- */
  var SUCC_NODES = [
    { id: "tang0", label: "唐", sub: "618—907", x: 60, y: 40, w: 92, color: "#8a8f5c" },
    { id: "liang", label: "后梁", sub: "907—923", x: 200, y: 40, w: 92, color: COLORS.liang },
    { id: "tang", label: "后唐", sub: "923—936", x: 340, y: 40, w: 92, color: COLORS.tang },
    { id: "jin", label: "后晋", sub: "936—947", x: 480, y: 40, w: 92, color: COLORS.jin },
    { id: "han", label: "后汉", sub: "947—950", x: 620, y: 40, w: 92, color: COLORS.han },
    { id: "zhou", label: "后周", sub: "951—960", x: 760, y: 40, w: 92, color: COLORS.zhou },
    { id: "song", label: "宋", sub: "960—", x: 900, y: 40, w: 92, color: COLORS.song },
    { id: "qianshu", label: "前蜀", sub: "907—925", x: 200, y: 170, w: 92, color: COLORS.qianshu },
    { id: "houshu", label: "后蜀", sub: "934—965", x: 420, y: 170, w: 92, color: COLORS.houshu },
    { id: "wu", label: "吴", sub: "902—937", x: 200, y: 250, w: 92, color: COLORS.wu },
    { id: "nantang", label: "南唐", sub: "937—975", x: 420, y: 250, w: 92, color: COLORS.nantang },
    { id: "wuyue", label: "吴越", sub: "907—978", x: 620, y: 170, w: 92, color: COLORS.wuyue },
    { id: "min", label: "闽", sub: "893—945", x: 620, y: 250, w: 92, color: COLORS.min },
    { id: "chu", label: "楚", sub: "907—951", x: 760, y: 250, w: 92, color: COLORS.chu },
    { id: "nanping", label: "南平", sub: "907—963", x: 760, y: 330, w: 92, color: COLORS.nanping },
    { id: "nanhan", label: "南汉", sub: "917—971", x: 620, y: 330, w: 92, color: COLORS.nanhan },
    { id: "beihan", label: "北汉", sub: "951—979", x: 480, y: 330, w: 92, color: COLORS.beihan }
  ];
  var SUCC_EDGES = [
    { from: "tang0", to: "liang", label: "禅代 907", kind: "shan" },
    { from: "liang", to: "tang", label: "李存勖灭梁 923", kind: "war" },
    { from: "tang", to: "jin", label: "石敬瑭灭唐 936", kind: "war" },
    { from: "jin", to: "han", label: "刘知远拒辽入汴 947", kind: "war" },
    { from: "han", to: "zhou", label: "郭威建周 951", kind: "shan" },
    { from: "zhou", to: "song", label: "陈桥兵变 960", kind: "shan" },
    { from: "tang0", to: "qianshu", label: "王建据蜀", kind: "fan" },
    { from: "qianshu", to: "houshu", label: "后唐灭前蜀·孟知祥留据", kind: "war" },
    { from: "houshu", to: "song", label: "965 宋灭", kind: "war" },
    { from: "tang0", to: "wu", label: "杨行密据江淮", kind: "fan" },
    { from: "wu", to: "nantang", label: "李昪代吴 937", kind: "shan" },
    { from: "nantang", to: "song", label: "975 宋灭", kind: "war" },
    { from: "tang0", to: "wuyue", label: "钱镠据两浙", kind: "fan" },
    { from: "wuyue", to: "song", label: "978 纳土", kind: "shan" },
    { from: "tang0", to: "min", label: "王审知据闽", kind: "fan" },
    { from: "min", to: "nantang", label: "945 南唐取闽", kind: "war" },
    { from: "tang0", to: "chu", label: "马殷据湖南", kind: "fan" },
    { from: "chu", to: "nantang", label: "951 南唐取楚", kind: "war" },
    { from: "tang0", to: "nanping", label: "高季兴据荆南", kind: "fan" },
    { from: "nanping", to: "song", label: "963 宋并", kind: "war" },
    { from: "tang0", to: "nanhan", label: "刘䶮据岭南", kind: "fan" },
    { from: "nanhan", to: "song", label: "971 宋灭", kind: "war" },
    { from: "han", to: "beihan", label: "951 刘崇依辽", kind: "fan" },
    { from: "beihan", to: "song", label: "979 宋灭", kind: "war" }
  ];

  return { COLORS: COLORS, SHAPES: SHAPES, REGIMES: REGIMES, ERAS: ERAS, EVENTS: EVENTS, SUCC_NODES: SUCC_NODES, SUCC_EDGES: SUCC_EDGES };
})();
