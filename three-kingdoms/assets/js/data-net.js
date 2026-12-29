/* 人物关系网：节点与关系（k: 君臣/亲缘/盟友/仇敌/对手/交好） */
window.NET_NODES = [
 {id:"caocao",n:"曹操",f:"wei",t:"主",r:3},{id:"xunyu",n:"荀彧",f:"wei",t:"谋",r:2},
 {id:"zhangliao",n:"张辽",f:"wei",t:"将",r:2},{id:"xiahoudun",n:"夏侯惇",f:"wei",t:"将",r:2},
 {id:"simayi",n:"司马懿",f:"jin",t:"主",r:3},{id:"simashi",n:"司马师",f:"jin",t:"主",r:2},
 {id:"simazhao",n:"司马昭",f:"jin",t:"主",r:2},{id:"jiachong",n:"贾充",f:"jin",t:"谋",r:2},
 {id:"liubei",n:"刘备",f:"shu",t:"主",r:3},{id:"zhugeliang",n:"诸葛亮",f:"shu",t:"谋",r:3},
 {id:"guanyu",n:"关羽",f:"shu",t:"将",r:3},{id:"zhangfei",n:"张飞",f:"shu",t:"将",r:2},
 {id:"zhaoyun",n:"赵云",f:"shu",t:"将",r:2},{id:"fazheng",n:"法正",f:"shu",t:"谋",r:1},
 {id:"sunce",n:"孙策",f:"wu",t:"主",r:2},{id:"sunquan",n:"孙权",f:"wu",t:"主",r:3},
 {id:"zhouyu",n:"周瑜",f:"wu",t:"谋",r:3},{id:"lusu",n:"鲁肃",f:"wu",t:"谋",r:2},
 {id:"luxun",n:"陆逊",f:"wu",t:"谋",r:2},{id:"lvbu",n:"吕布",f:"qun",t:"雄",r:2},
 {id:"yuanshao",n:"袁绍",f:"qun",t:"雄",r:2},{id:"liubiao",n:"刘表",f:"qun",t:"雄",r:1}
];
window.NET_LINKS = [
 {a:"caocao",b:"xunyu",k:"君臣",l:"如子房"},
 {a:"caocao",b:"zhangliao",k:"君臣"},{a:"caocao",b:"xiahoudun",k:"亲缘",l:"宗族"},
 {a:"caocao",b:"liubei",k:"对手"},{a:"caocao",b:"yuanshao",k:"对手",l:"官渡"},
 {a:"caocao",b:"lvbu",k:"仇敌",l:"缢杀于市"},{a:"caocao",b:"simayi",k:"君臣",l:"辟之不出"},
 {a:"simayi",b:"simashi",k:"亲缘",l:"长子"},{a:"simayi",b:"simazhao",k:"亲缘",l:"次子"},
 {a:"simashi",b:"simazhao",k:"亲缘",l:"兄弟"},
 {a:"simashi",b:"jiachong",k:"君臣",l:"参军事"},{a:"simazhao",b:"jiachong",k:"君臣",l:"心腹"},
 {a:"liubei",b:"zhugeliang",k:"君臣",l:"如鱼得水"},{a:"liubei",b:"guanyu",k:"亲缘",l:"恩若兄弟"},
 {a:"liubei",b:"zhangfei",k:"亲缘"},{a:"liubei",b:"zhaoyun",k:"君臣"},
 {a:"liubei",b:"fazheng",k:"君臣"},{a:"liubei",b:"sunquan",k:"盟友",l:"孙刘联合"},
 {a:"liubei",b:"liubiao",k:"盟友",l:"依表屯新野"},{a:"guanyu",b:"caocao",k:"君臣",l:"降汉不降曹"},
 {a:"zhugeliang",b:"simayi",k:"对手",l:"渭水相持"},
 {a:"sunce",b:"sunquan",k:"亲缘",l:"兄弟"},{a:"sunquan",b:"zhouyu",k:"君臣"},
 {a:"sunquan",b:"lusu",k:"君臣",l:"榻上策"},{a:"sunquan",b:"luxun",k:"君臣"},
 {a:"zhouyu",b:"liubei",k:"盟友",l:"协同抗操"},{a:"zhouyu",b:"caocao",k:"仇敌",l:"赤壁"},
 {a:"lusu",b:"liubei",k:"交好",l:"一见如故"},{a:"luxun",b:"liubei",k:"仇敌",l:"夷陵"},
 {a:"yuanshao",b:"lvbu",k:"盟友",l:"礼遇"},{a:"lvbu",b:"liubei",k:"盟友",l:"小沛依公"}
];
window.NET_KCOLOR = {"君臣":"#8f6f1c","亲缘":"#a63b2a","盟友":"#3f6b52","仇敌":"#7c2a1d","对手":"#2f4d6d","交好":"#b98a2f"};
