#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""开发期组装脚本：把 tools/frag/<page>.html 内容片段套上统一的
head / nav / pager / footer 模板，生成 pages/<page>.html。
用法：python3 tools/build.py [page1.html page2.html ...]（缺省构建全部）
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRAG_DIR = os.path.join(ROOT, "tools", "frag")
OUT_DIR = os.path.join(ROOT, "pages")

HEAD = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%239d2f2a'/%3E%3Crect x='5' y='5' width='22' height='22' rx='3' fill='none' stroke='%23f8f1e0' stroke-width='2'/%3E%3C/svg%3E">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600;700;900&family=ZCOOL+XiaoWei&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/css/style.css">
</head>
<body{accent}>
"""

NAV = """
<header class="nav">
  <div class="nav-inner">
    <a class="brand" href="../index.html"><span class="seal">明</span><span class="brand-name">大明<small>DYNASTY OF MING · 1368—1644</small></span></a>
    <button class="nav-toggle" aria-label="打开菜单" aria-expanded="false"><span></span><span></span><span></span></button>
    <ul class="nav-menu">
      <li><a href="../index.html">首页</a></li>
      <li><button aria-haspopup="true">王朝</button>
        <ul class="dropdown">
          <li><a href="history.html">历史概览</a></li>
          <li><a href="emperors.html">帝王谱系</a></li>
          <li><a href="timeline.html">大事年表</a></li>
          <li><a href="fall.html">衰亡与余晖</a></li>
        </ul>
      </li>
      <li><button aria-haspopup="true">典章</button>
        <ul class="dropdown">
          <li><a href="politics.html">政治体制</a></li>
          <li><a href="military.html">军事防务</a></li>
          <li><a href="economy.html">经济社会</a></li>
        </ul>
      </li>
      <li><button aria-haspopup="true">文明</button>
        <ul class="dropdown">
          <li><a href="culture.html">文化艺文</a></li>
          <li><a href="science.html">科学技术</a></li>
          <li><a href="architecture.html">建筑营造</a></li>
          <li><a href="society.html">社会生活</a></li>
        </ul>
      </li>
      <li><button aria-haspopup="true">四海</button>
        <ul class="dropdown">
          <li><a href="diplomacy.html">对外交流</a></li>
          <li><a href="world.html">放眼世界</a></li>
        </ul>
      </li>
    </ul>
  </div>
</header>
"""

FOOTER = """
<footer class="footer">
  <div class="footer-grid">
    <div>
      <div class="f-brand">
        <span class="seal">明</span>
        <span class="brand-name">大明 · 日月山河<small>DYNASTY OF MING · 1368—1644</small></span>
      </div>
      <p class="f-desc">一座建在浏览器里的明朝博物馆。以传统美学为骨、以翔实史料为魂，全景呈现大明王朝的兴亡治乱与文明气象。内容依据正史与权威公开资料整理，供学习欣赏。</p>
    </div>
    <div>
      <h4>王朝</h4>
      <ul>
        <li><a href="history.html">历史概览</a></li>
        <li><a href="emperors.html">帝王谱系</a></li>
        <li><a href="timeline.html">大事年表</a></li>
        <li><a href="fall.html">衰亡与余晖</a></li>
      </ul>
    </div>
    <div>
      <h4>典章 · 文明</h4>
      <ul>
        <li><a href="politics.html">政治体制</a></li>
        <li><a href="military.html">军事防务</a></li>
        <li><a href="economy.html">经济社会</a></li>
        <li><a href="culture.html">文化艺文</a></li>
        <li><a href="science.html">科学技术</a></li>
        <li><a href="architecture.html">建筑营造</a></li>
        <li><a href="society.html">社会生活</a></li>
      </ul>
    </div>
    <div>
      <h4>四海</h4>
      <ul>
        <li><a href="diplomacy.html">对外交流</a></li>
        <li><a href="world.html">放眼世界</a></li>
      </ul>
      <h4 style="margin-top:22px">主要参考</h4>
      <ul>
        <li><a href="https://zh.wikipedia.org/wiki/%E6%98%8E%E6%9C%9D" target="_blank" rel="noopener">《明史》及正史文献</a></li>
        <li><a href="https://www.ncha.gov.cn/" target="_blank" rel="noopener">国家文物局 · 长城测绘数据</a></li>
      </ul>
    </div>
  </div>
  <div class="footer-bottom">
    <span>© <span data-year>2026</span> 大明 · 日月山河 —— 传统文化主题学习网站</span>
    <span class="seal small" style="transform:rotate(-4deg)">{seal}</span>
  </div>
</footer>

<button class="backtop" aria-label="返回顶部">↑</button>
<script src="../assets/js/main.js"></script>
</body>
</html>
"""

PAGER = """
<nav class="pager wrap">
  <a href="{prev_href}"><div class="p-dir">上一页</div><div class="p-name">{prev_name}</div></a>
  <a class="next" href="{next_href}"><div class="p-dir">下一页</div><div class="p-name">{next_name}</div></a>
</nav>
"""

# 页面配置：名称 -> (标题, 描述, 主题色, 页脚印, 上一页[文件名, 显示名], 下一页)
PAGES = {
    "emperors.html": ("帝王谱系 · 十六帝 —— 大明 · 日月山河",
        "明朝十六位皇帝全谱系：洪武、建文、永乐、仁宣、正统景泰、成化弘治、正德嘉靖、隆庆万历、泰昌天启崇祯，在位年表与一生功过；附建文帝下落之谜两说。",
        "", "帝", ("history.html", "历史概览 · 兴亡十段"), ("timeline.html", "大事年表")),
    "timeline.html": ("大事年表 · 二百七十六年 —— 大明 · 日月山河",
        "明朝大事年表：从1368年应天称帝到1644年甲申国变，含南明余脉，编年一体览王朝兴衰。",
        "indigo", "年", ("emperors.html", "帝王谱系 · 十六帝"), ("fall.html", "衰亡与余晖")),
    "fall.html": ("衰亡与余晖 · 甲申国变 —— 大明 · 日月山河",
        "明朝为何灭亡：阉祸、党争、流寇、辽饷、小冰期与甲申国变；南明十七年余晖、复社终章与历史遗产。",
        "", "亡", ("timeline.html", "大事年表"), ("politics.html", "政治体制")),
    "politics.html": ("政治体制 · 皇权下的帝国机器 —— 大明 · 日月山河",
        "明朝政治制度：废丞相设内阁、司礼监批红、厂卫特务、六科十三道言官、晚明党争、科举八股与《大明律》。",
        "indigo", "政", ("fall.html", "衰亡与余晖"), ("military.html", "军事防务")),
    "military.html": ("军事防务 · 卫所九边与狼烟烽火 —— 大明 · 日月山河",
        "明朝军事：卫所制与募兵、九边重镇、京营三大营、戚家军与抗倭、红夷炮与车营、辽东关宁防线。",
        "", "军", ("politics.html", "政治体制"), ("economy.html", "经济社会")),
    "economy.html": ("经济社会 · 白银帝国与市井繁华 —— 大明 · 日月山河",
        "明朝经济：一条鞭法、白银流入、商帮市镇、资本主义萌芽、下西洋贸易与隆庆开关。",
        "gold", "商", ("military.html", "军事防务"), ("culture.html", "文化艺文")),
    "culture.html": ("文化艺文 · 心学小说与昆腔画派 —— 大明 · 日月山河",
        "明代文化：程朱理学与阳明心学、三大奇书与话文小说、昆曲传奇、吴门浙派绘画、文徵明董其昌书法。",
        "celadon", "文", ("economy.html", "经济社会"), ("science.html", "科学技术")),
    "science.html": ("科学技术 · 格物穷理与天工开物 —— 大明 · 日月山河",
        "明代科技：李时珍《本草纲目》、宋应星《天工开物》、徐光启《农政全书》、《永乐大典》与西学东渐。",
        "", "技", ("culture.html", "文化艺文"), ("architecture.html", "建筑营造")),
    "history.html": ("历史概览 · 王朝兴亡十段 —— 大明 · 日月山河",
        "明朝二百七十六年十段历史：洪武开基、靖难之役、永乐盛世、仁宣之治、土木之变、弘治中兴、正德嘉靖、隆万中兴、泰昌天启、崇祯亡国。",
        "indigo", "史", ("../index.html", "返回首页"), ("emperors.html", "帝王谱系 · 十六帝")),
    "architecture.html": ("建筑营造 · 紫禁城与万里长墙 —— 大明 · 日月山河",
        "明代建筑：紫禁城、明长城、明孝陵与十三陵、天坛地坛、无梁殿、江南园林与北京四合院。",
        "gold", "筑", ("science.html", "科学技术"), ("society.html", "社会生活")),
    "society.html": ("社会生活 · 衣冠服饰与市井烟火 —— 大明 · 日月山河",
        "明代社会：士农工商等级、衣冠服饰、节令婚丧、饮食茶酒、戏曲娱乐、宗教信仰与女性生活。",
        "celadon", "俗", ("architecture.html", "建筑营造"), ("diplomacy.html", "对外交流")),
    "diplomacy.html": ("对外交流 · 郑和云帆与四夷宾服 —— 大明 · 日月山河",
        "明代对外关系：朝贡体系、郑和七下西洋、勘合贸易、倭寇与海禁、传教士东来与澳门开埠。",
        "indigo", "使", ("society.html", "社会生活"), ("world.html", "放眼世界")),
    "world.html": ("放眼世界 · 同时期的欧洲与亚洲 —— 大明 · 日月山河",
        "全球视野下的大明：永乐的宝船与哥伦布的旗舰、白银流入马尼拉大帆船、西学东渐与明清之际的世界格局。",
        "", "寰", ("diplomacy.html", "对外交流"), ("../index.html", "返回首页")),
}


def build(name: str) -> None:
    title, desc, accent, seal, (ph, pn), (nh, nn) = PAGES[name]
    frag_path = os.path.join(FRAG_DIR, name)
    if not os.path.exists(frag_path):
        print(f"跳过 {name}：片段不存在")
        return
    with open(frag_path, encoding="utf-8") as f:
        frag = f.read()

    accent_attr = f' data-accent="{accent}"' if accent else ""
    nav = NAV
    if f'href="{name}"' in nav:
        nav = nav.replace(f'href="{name}"', f'href="{name}" class="active"', 1)
    pager = PAGER.format(prev_href=ph, prev_name=pn, next_href=nh, next_name=nn)
    footer = FOOTER.format(seal=seal)
    head = HEAD.format(title=title, desc=desc, accent=accent_attr)

    out = head + nav + frag + pager + footer
    out_path = os.path.join(OUT_DIR, name)
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(out)
    print(f"已生成 {out_path}（{len(out)} 字符）")


if __name__ == "__main__":
    targets = sys.argv[1:] or sorted(PAGES)
    for t in targets:
        build(t)
