import csv
import io

DESC = {
    "sites/erlitou.jpg": "二里头遗址（宫殿区一带）",
    "sites/erlitou-distribution.svg": "二里头文化遗址分布图",
    "sites/wangchenggang-pottery.jpg": "王城岗出土网格纹灰陶鼎",
    "sites/wangchenggang-site.jpg": "登封王城岗城址",
    "sites/yanshi-shangcheng.jpg": "偃师商城遗址",
    "sites/zhengzhou-shangcheng.jpg": "郑州商城遗址",
    "sites/yinxu-museum.jpg": "殷墟博物馆（今貌）",
    "sites/fu-hao-tomb.jpg": "妇好墓（殷墟小屯 M5）",
    "sites/liulihe.jpg": "琉璃河遗址（燕国）",
    "artifacts/houmuwu-ding.jpg": "后母戊鼎",
    "artifacts/si-yang-fang-zun.jpg": "四羊方尊",
    "artifacts/fu-hao-xiao-zun.jpg": "妇好鸮尊",
    "artifacts/li-gui.jpg": "利簋",
    "artifacts/he-zun.jpg": "何尊",
    "artifacts/he-zun-inscription.jpg": "何尊内底铭文",
    "artifacts/mao-gong-ding.jpg": "毛公鼎",
    "artifacts/da-yu-ding.jpg": "大盂鼎",
    "artifacts/lai-pan.jpg": "逨盘",
    "artifacts/guo-jizi-bai-pan.jpg": "虢季子白盘",
    "artifacts/hu-shi-ren-you.jpg": "虎食人卣",
    "artifacts/oracle-bone-1.webp": "殷墟甲骨卜辞（特写）",
    "artifacts/oracle-bone-2.webp": "牛肩胛骨卜骨",
    "artifacts/liu-ding.jpg": "带兽面纹的青铜器（备用图）",
    "artifacts/jinhou-bianzhong.jpg": "晋侯苏编钟",
    "people/zhou-gong.jpg": "周公旦纪念像",
    "people/wu-ding.jpg": "武丁画像（明刻版画）",
    "people/fu-hao.jpg": "妇好纪念像",
    "people/zhao-gong.jpg": "召公奭纪念像",
    "people/king-zhao.jpg": "周昭王画像（后世绘）",
}

rows = []
with io.open("scripts/image_manifest.csv", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        local = r["local"]
        if local.endswith("oracle-bone-1.jpg"):
            local = "sites-keep"  # 不会命中
        if "oracle-bone" in local:
            local = local.replace(".jpg", ".webp")
        attr = r["attribution"]
        artist, url = attr.rsplit(" | ", 1) if " | " in attr else (attr, "")
        rows.append("| `{0}` | {1} | {2} | {3} | [来源]({4}) |".format(
            local, DESC.get(local, local), artist or "佚名", r["license"], url or "#"))

HEAD = """# 参考资料

夏商周专题网站的史料、研究与影像来源总表。站内对应页面为 `pages/sources.html`（含同样的图片版权表）。

## 一、核心传世文献（解题摘要）

- **《尚书》**：部分篇章先秦古文书写，今文较可信；伪《古文尚书》为东晋后出、明清定伪。保存《禹贡》《汤誓》《牧誓》《盘庚》《召诰》《洛诰》《酒诰》等最早政治文书。
- **《诗经》**：西周初至春秋中叶结集；《商颂》《周颂》为祭祀乐歌，《大雅》存周族起源记忆。
- **《左传》《国语》**：战国前期成书；「铸鼎象物」「封建亲戚，以藩屏周」「道路以目」诸说所出。
- **《史记》**：西汉前期；《五帝》《夏》《殷》《周》本纪及世家、十二诸侯年表。商王世系已因甲骨文获证；夏本纪尚无出土文字对应。
- **《逸周书》**：战国抄合；《世俘》《度邑》记克商与营洛。真伪杂糅，逐篇辨析。
- **「三礼」**：战国至西汉的礼制设计；不可径视为西周实制。
- **《公羊传》何休注**：「礼祭，天子九鼎，诸侯七，大夫五，元士三也」——用鼎等级的明确出处（汉人追述；列鼎制度实定於西周中期以后）。
- **《荀子·儒效》**：「立七十一国，姬姓独居五十三人」。
- **《孟子》**：井田蓝图「方里而井，井九百亩，其中为公田」；是否实行聚讼至今。
- **《竹书纪年》**：古本已佚，今本为后人辑复；夏积年四百七十余年说所本。
- **《吕氏春秋·疑似》**：「幽王击鼓」故事最早完整情节（尚无烽火）。
- **《穆天子传》**：战国文本、西晋出土；神话地理，不可作信史。

## 二、出土文书与金文（本站重点征引）

- **甲骨文**：殷墟约 16 万片；著录总汇《甲骨文合集》；妇好卜辞二百余片（征伐、生育、疾病）；「妇好娩嘉」卜辞及验辞。
- **金文**：利簋（克商「甲子朝」）、何尊（「宅兹中国」）、大盂鼎（康王册命 291 字）、毛公鼎（宣王训诫近 500 字）、逨盘（诸王世系）、虢季子白盘（宣武功 110 字）、晋侯苏编钟（晋国乐悬）。
- **清华简《系年》**：2008 年入藏；第二章记西周覆亡、二王并立与平王东迁，与《史记》歧异。

## 三、现代研究（选）

王国维《殷卜辞中所见先公先王考》《续考》《殷周制度论》（1917）；董作宾甲骨断代五期说；徐旭生 1959「夏墟」调查；邹衡「郑亳说」与二里头夏都说（1977 起）；许宏《关于二里头为早商都邑的假说》（《南方文物》2015 年第 3 期）及「有条件的不可知论」诸文；陈民镇《「二里头商都说」的再检视》（《华夏考古》2020 年第 2 期）；王震中《论二里头乃夏朝后期王都及「夏」与「中国」》（2022）；孙庆伟《鼏宅禹迹》；陈相龙等《二里头遗址聚落演变的考古年代学研究》（《考古》2026）；夏商周断代工程专家组《夏商周断代工程报告》（2000）；中国社会科学院考古研究所《二里头（1999—2006）》（2014）、《殷墟妇好墓》（1980）；《剑桥中国古代史》（1999）等海外立场。

## 四、权威网络资源（访问于 2026 年 12 月）

1. 国家文物局〈河南偃师二里头遗址〉 ncha.gov.cn
2. 中国社科院考古所〈探索中国上古时期的年表——《夏商周断代工程报告》发布〉 kaogu.cssn.cn
3. 中国国家博物馆〈「利」青铜簋〉藏品页、〈证古泽今——甲骨文文化展〉 chnmuseum.cn
4. 宝鸡市文物局：首批禁止出国（境）展览文物（利簋、后母戊鼎） wwj.baoji.gov.cn
5. 安阳市政府网站〈「后母戊」青铜方鼎〉 anyang.gov.cn
6. 河南省文物局〈行走河南·读懂中国丨走近殷墟甲骨文〉系列 wwj.henan.gov.cn
7. 中国社会科学网：〈夏代有无之争的症结所在〉〈鼎与中华民族的精神特质〉〈「二里头商都说」的再检视〉 cssn.cn
8. 澎湃新闻：许宏、赵海涛访谈〈二里头与夏商分界的新视角〉 thepaper.cn
9. 中国文物网：许宏〈学术史视角下的二里头「商都说」与「夏都说」〉 wenwuchina.com
10. 光明网：〈契文双甲子 学苑一葩新〉等 gmrb.cn
11. 识典古籍《史记·周本纪》 shidianguji.com；GitHub「shiji-kb」《史记》知识库
12. 清华简《系年》与两周之际编年论文 PDF xsyk021.com
13. 安阳师范学院「殷契文渊」甲骨大数据平台

## 五、图片与版权总表

全部图片来自维基共享资源（Wikimedia Commons）开放许可作品，经 ImageMagick 优化后本地托管；署名与许可如下。原创部分（甲骨裂纹、字形、器影、地图底图）为本项目手绘 SVG，不在此表。

| 本地文件 | 内容 | 作者 | 许可 | 来源 |
|---|---|---|---|---|
"""

TAIL = """

> 许可说明：CC0／Public domain 为公有领域贡献；CC BY 须署名；CC BY-SA 须署名且相同方式共享。
> 本站以教学为目的署名使用，未对原图作修改性创作（仅等比缩放与压缩）。
"""

io.open("docs/参考资料.md", "w", encoding="utf-8").write(HEAD + "\n".join(rows) + TAIL)
print("rows:", len(rows))
