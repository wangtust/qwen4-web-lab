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
    "artifacts/oracle-bone-1.jpg": "殷墟甲骨卜辞（特写）",
    "artifacts/oracle-bone-2.jpg": "牛肩胛骨卜骨",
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
        attr = r["attribution"]
        if " | " in attr:
            artist, url = attr.rsplit(" | ", 1)
        else:
            artist, url = attr, ""
        desc = DESC.get(local, local)
        rows.append(
            "<tr><td>{0}</td><td>{1}</td><td>{2}</td><td>{3}</td><td><a href=\"{4}\" rel=\"noopener\">维基共享资源</a></td></tr>".format(
                local.replace("assets/images/", ""), desc,
                artist or "佚名", r["license"], url or "#"))

s = io.open("pages/sources.html", encoding="utf-8").read()
s = s.replace("<!--IMAGE_ROWS-->", "\n          ".join(rows))
io.open("pages/sources.html", "w", encoding="utf-8").write(s)
print("inserted", len(rows), "rows")
