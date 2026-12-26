# 梦回大唐 · 唐朝（618—907）全景学习站

一个以「长安坊市」为设计意象的唐史学习网站。纯静态实现：无构建、无依赖，
双击 `index.html` 即可离线浏览（在线字体为 Google Fonts，离线时自动回退系统宋体/楷体）。

## 快速开始

```bash
# 方式一：直接打开
open index.html

# 方式二：本地服务器（推荐）
cd tang-dynasty
python3 -m http.server 8000
# 浏览器访问 http://localhost:8000
```

## 文件组织

```
tang-dynasty/
├── index.html              # 首页：总览、十二门类导航、展品三例、学习路径
├── README.md               # 本文件
├── pages/                  # 十二个内容页
│   ├── history.html        # 卷一 历史沿革（立国—贞观—武周—开元—安史—衰亡）
│   ├── emperors.html       # 卷二 帝王谱系（21 帝世系表 + 重点帝王小传；
│   │                       #   「关键事件」为事件签，点击跳转编年页自动展开详介）
│   ├── timeline.html       # 卷三 大事编年（46 件大事，五类可筛选；每条可点击展开详介：
│   │                       #   背景叙述 + 要点 + 「深造之径」跨页链接；
│   │                       #   支持 #ev-XXX 锚点跨页打开并高亮目标事件）
│   ├── politics.html       # 卷四 政治制度（三省六部、科举、地方、兵制、宦官、党争）
│   ├── economy.html        # 卷五 经济社会（均田租庸调、货币、两税法、丝路与海运）
│   ├── society.html        # 卷六 社会生活（坊市宵禁、胡风胡食、节令、女性、移民）
│   ├── culture.html        # 卷七 文化艺术（唐诗四期、古文、传奇、三教、史学）
│   ├── arts.html           # 卷八 艺术美学（书画、三彩、石刻、乐舞、建筑）
│   ├── military.html       # 卷九 军事外交（兵制之变、四夷、怛罗斯、吐蕃、外交秩序）
│   ├── science.html        # 卷十 科学技术（天文历法、医药、数学、印刷、地理）
│   ├── figures.html        # 卷十一 历史人物（24 位人物小传）
│   └── sources.html        # 卷十二 史料文献（要籍解题、数字资源、图像来源表）
├── assets/
│   ├── css/style.css       # 全站样式（绫罗底/牡丹绛/鎏金/三彩设计系统）
│   ├── js/main.js          # 交互（导航、进度条、目录高亮、年表筛选、滚动浮现）
│   └── images/             # 30 幅素材，全部来自维基共享资源（许可见 data/images_meta.json）
│       ├── portraits/      # 帝王像 17 幅
│       ├── paintings/      # 绘画 5 幅（步辇图、八十七神仙卷、五牛图、周昉、阙楼壁画）
│       ├── calligraphy/    # 书法 3 幅（多宝塔碑、自叙帖、欧书心经）
│       ├── artifacts/      # 文物 4 幅（三彩骆驼、玛瑙杯、秘色瓷、昭陵六骏）
│       ├── dunhuang/       # 敦煌壁画 1 幅（莫高窟第159窟）
│       ├── architecture/   # 建筑 2 幅（佛光寺、大明宫）
│       ├── books/          # 典籍 1 幅（金刚经刻本）
│       └── maps/           # 地图 2 幅（唐疆域、唐长安）
├── data/
│   ├── images_meta.json    # 图像元数据：来源页、许可、作者、下载地址（可复现）
│   ├── figures.json        # 人物页卡片数据（gen_figures.py 的输入）
│   └── tl/                 # 编年详介数据（01–06 六个分片，gen_timeline.py 的输入）
└── scripts/
    ├── download_assets.py  # 素材下载（Commons API，限宽缩略图、429 退避）
    ├── retry_assets.py     # 补充下载（Special:FilePath 通道）
    ├── gen_figures.py      # 由 figures.json 生成人物卡片
    ├── gen_timeline.py     # 由 data/tl/*.json 重建编年页事件列表（含展开详介）
    └── check_site.py       # 全站自检：链接/锚点/图片/残片/JS 语法
```

## 设计说明

- **色彩**：绫罗（#f8f2e2）为底，墨（#28211c）为文，牡丹绛（#97202f）为主，
  鎏金（#b28a3e）为饰，三彩绿/琥珀（#5f7047 / #b4762a）点缀——取唐三彩与宫廷绫锦之意。
- **字体**：标题 ZCOOL XiaoWei + 正文思源宋体；印章与榜书用 Ma Shan Zheng；引文用楷体。
- **版式意象**：首页与内页页 hero 以细金线「坊市格线」暗纹呼应长安里坊；
  门类卡以鎏金顶线模拟坊门；内页目录为 scrollspy 侧栏。
- **交互**：阅读进度条、年表五类筛选与逐条展开详介（含全部展开/收起）、目录高亮、滚动浮现、移动端抽屉导航；
  全部原生 JavaScript，无框架依赖；尊重 `prefers-reduced-motion`。

## 内容原则

- 每页含「史料」引文框（原文节引）与「深造之问」思考题，供深度学习。
- 史实经多源比对；存疑处标「或」「传为」「一说」，不伪造引文。
- 图像版权：全部来自维基共享资源，公有领域或 CC 许可；
  完整来源、许可与作者见 `data/images_meta.json` 与「史料文献」页图像来源表。

## 自检与验证

```bash
python3 scripts/check_site.py   # 链接、锚点、图片、残片、JS 语法全检
```

浏览器兼容：Chrome / Edge / Safari / Firefox 现代版本；移动端自适应（≤860px 单栏、抽屉导航）。
