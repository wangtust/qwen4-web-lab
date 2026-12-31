# 梦华宋史 · 宋朝（960—1279）深度学习研究站

一个以传统美学为设计语言的宋史学习网站。纯静态实现，无需构建、无依赖，
双击 `index.html` 即可离线浏览（字体在线增强，离线时自动回退系统宋体/楷体）。

## 快速开始

```bash
# 方式一：直接打开
open index.html

# 方式二：本地服务器（推荐，避免个别浏览器的本地文件限制）
cd song-dynasty
python3 -m http.server 8000
# 浏览器访问 http://localhost:8000
```

## 文件组织

```
song-dynasty/
├── index.html              # 首页：总览、十进门类导航、清明上河图长卷、学习路径
├── README.md               # 本文件
├── pages/                  # 十大内容页
│   ├── timeline.html       # 卷一 大事编年（960—1279 五十四件大事，可筛选；附十八帝世系表）
│   ├── politics.html       # 卷二 政治制度（二府三司、官职差遣、路州县、科举、党争）
│   ├── economy.html        # 卷三 经济社会（占城稻、商业革命、交子、市舶司、榷场）
│   ├── culture.html        # 卷四 文化学术（理学、宋词、古文、史学、书院）
│   ├── arts.html           # 卷五 艺术美学（山水、风俗画、书法、五大名窑、四般闲事）
│   ├── science.html        # 卷六 科学技术（三大发明、梦溪笔谈、水运仪象台、营造法式）
│   ├── society.html        # 卷七 社会生活（夜市、瓦子、饮食、节日、城市治理）
│   ├── military.html       # 卷八 军事外交（兵制、宋辽夏金和战、岁币清单、崖山）
│   ├── figures.html        # 卷九 历史人物（18 位人物小传，含四帝御容）
│   └── sources.html        # 卷十 史料文献（典籍解题、研究书目、数字资源）
├── assets/
│   ├── css/style.css       # 全站样式（宣纸底/松烟墨/朱砂印设计系统）
│   ├── js/main.js          # 交互（导航、进度条、目录高亮、年表筛选、滚动浮现）
│   └── images/             # 素材（23 幅，来自维基共享资源·公有领域或自由授权；机器可读登记见 data/image-credits.json）
│       ├── paintings/      # 清明上河图、谿山行旅图、千里江山图、寒食帖、万壑松风 等 8 幅
│       ├── portraits/      # 宋太祖/仁宗/徽宗/高宗 御容 4 幅
│       ├── artifacts/      # 汝窑、建盏、定窑、龙泉青瓷 4 件 + 南海Ⅰ号 1 幅
│       ├── books/          # 营造法式、梦溪笔谈 书影 + 水运仪象台结构图 1 幅
│       ├── architecture/   # 岳麓书院讲堂、白鹿洞书院山门 2 幅（第 3 轮新增）
│       └── maps/           # 北宋东京开封示意
├── scripts/                # 素材下载与回归脚本（可复现）
│   ├── download_assets.py
│   ├── download_assets2.py
│   ├── download_assets3.py
│   ├── download_assets4.py
│   ├── download_assets5.py # 第 3 轮：书院/仪器/沉船四类新图
│   ├── image_credits.py    # 第 4 轮：Commons API＋感知哈希比对，生成机器可读图像登记
│   └── browser-regression.cjs # 第 3 轮：浏览器级回归（双视口）；第 4 轮增登记与溯源断言
├── docs/screenshots/       # 浏览器回归截图（desktop-/mobile- 前缀）
└── data/                   # 结构化数据：image-credits.json（23 幅图像机器可读登记，第 4 轮）
```

## 设计说明

- **色彩**：宣纸（#f6f1e3）为底，松烟墨（#2b2620）为文，朱砂（#9e3a2f）为印，
  青花青（#33565f）为饰，缃色（#a5823c）为点。
- **字体**：标题用 Ma Shan Zheng（书法体）+ 思源宋体/系统宋体回退；
  正文宋体，引文与印章用楷体。
- **版式**：竖排卷目、印章元素、界栏线、留白——取线装书意趣。
- **交互**：阅读进度条、目录 scrollspy、年表五色筛选、滚动浮现动画，
  均原生 JavaScript，无框架依赖。

## 内容原则

- 每页含「史料」引文框（原文节引）与「深造之问」思考题，供深度学习。
- 史实经多源比对；存疑处标注「传为」「或云」「或为追述」。
- 数据采点均有出处，重要结论建议回到原始典籍核验（见 sources.html）。

## 素材与版权

- 图片全部来自 [Wikimedia Commons](https://commons.wikimedia.org/)，经压缩优化；
  许可含公有领域与 CC BY-SA 等（**并非全部公有领域**），逐幅作者、许可与文件页见
  机器可读登记 [`data/image-credits.json`](data/image-credits.json)（23 幅：文件→作者→许可→文件页，
  附本地 sha256），由 `scripts/image_credits.py` 经 Commons API 与感知哈希比对生成，可复跑核验。
- 人类可读的配图登记与数据溯源表见 [史料文献篇](pages/sources.html) 凡例与〈数据溯源〉节。
- 在线字体来自 Google Fonts（Noto Serif SC / Ma Shan Zheng），离线时自动回退。
- 本站仅供学习研究，非商业用途。

## 浏览器兼容

Chrome / Edge / Safari / Firefox 现代版本。移动端自适应（≤860px 单栏、抽屉导航）。
