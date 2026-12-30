# 五代十国 · 乱离与再造（907—979）深度学习站

一个以"乱离—再造"为轴的中文历史深度学习网站：唐末背景、五代更替、十国并行、
藩镇兵制、南方经济文化、后周显德改革、宋之建立与统一，兼收多轨政权时间轴、
年代切换疆域示意、政权继承图与南北对比四组交互。

纯静态实现：无构建、无依赖，双击 `index.html` 即可离线浏览
（在线字体为 Google Fonts 之 Noto Serif SC / Ma Shan Zheng，离线自动回退系统楷体/宋体）。

## 快速开始

```bash
# 方式一：直接打开
open index.html

# 方式二：本地服务器（推荐）
cd five-dynasties-ten-kingdoms
python3 -m http.server 8021
# 浏览器访问 http://127.0.0.1:8021
```

## 文件组织

```
five-dynasties-ten-kingdoms/
├── index.html              # 首页：导论、十门导航、户口速览、图像精选
├── favicon.ico
├── README.md               # 本文件
├── pages/                  # 十一卷
│   ├── timeline.html       # 卷一 时空演变：年代疆域图＋多轨时间轴＋继承图＋大事编年＋帝系表
│   ├── background.html     # 卷二 唐末乱局：藩镇、宦官与神策军、黄巢、朱温
│   ├── dynasties.html      # 卷三 五代更替：梁唐晋汉周五篇＋五德正统表＋正统之辨
│   ├── kingdoms.html       # 卷四 十国并行：兴亡总表、十篇小传、并立关系
│   ├── fanzhen.html        # 卷五 藩镇兵制：牙兵、禁军两司、更戍、三代兵制对照
│   ├── south.html          # 卷六 江南春秋：水利、海贸、秘色瓷、刻经印经、词画、敦煌
│   ├── reforms.html        # 卷七 显德改革：整军、限佛、均税、疏河、修法、北伐
│   ├── song.html           # 卷八 宋兴统一：陈桥、收权、先南后北、战争年表
│   ├── compare.html        # 对照 南北对比：户口条形图、五维两栏、结构结论
│   ├── figures.html        # 人物 十七篇小传
│   └── sources.html        # 史料 典籍解题、研究书目、图像版权登记
├── assets/
│   ├── css/style.css       # 全站设计系统（铁墨×秘色×朱砂；响应式；reduced-motion）
│   ├── js/main.js          # 通用交互：导航、返回顶部、滚动浮现、锚点补偿
│   ├── js/data.js          # 数据层：政权、年代疆域、大事、继承关系
│   ├── js/timeline.js      # 卷一渲染：地图、多轨时间轴、继承图、编年筛选
│   └── images/             # 十二幅开放许可图像（credits.json 逐幅登记版权）
├── scripts/                # 图像下载与压缩脚本（可复现素材采集）；browser-regression.cjs 浏览器回归（双视口遍历、溢出与控制台断言、截图）
└── docs/                   # 参考资料、工具记录、测试报告、Lighthouse 报告、截图
```

## 设计说明

- **色彩**：铁墨（#1b2023，北方兵戈）× 素绢（#f2f3ee，页底）× 秘色（#3e6b5f，南方窑火）
  × 朱砂（#a83b2a，印章与旗色）× 鎏金（#8c6d2f，点缀）。
- **政权旗色**：十五个政权各有一色，贯通时间轴、疆域图、继承图三处交互，形成一致的视觉语法。
- **字体**：Noto Serif SC（正文/标题）＋ Ma Shan Zheng（题字、印文、数字）。
- **母题**：印玺式卷标、竖排题字、冰裂与莲瓣意象（越窑秘色之联想），避免模板化卡片堆砌。
- **无障碍**：键盘焦点可见、图斑可 Tab 聚焦、`prefers-reduced-motion` 降级、移动端菜单可展开。

## 数据与版权

- 图像十二幅，全部来自 Wikimedia Commons 开放许可（公有领域 / CC0 / CC BY / CC BY-SA），
  逐幅登记于 `pages/sources.html` 与 `assets/images/credits.json`；下载脚本见 `scripts/`。
- 疆域图为**示意性手绘**，非精确政区边界；户口数据取《册府元龟》《中国大百科全书》等，
  仅作结构比较（见卷一/对照页注）。
- 史料以《旧五代史》《新五代史》《资治通鉴》《五代会要》《十国春秋》为基准，
  详见 `docs/references.md`。

## 测试

- Playwright（桌面 1440×900 / 移动 390×844）：导航、地图年代切换、编年筛选、
  移动端菜单、横向溢出与控制台错误检查，截图见 `docs/screenshots/`。
- Lighthouse（performance / accessibility / best-practices / seo）报告见 `docs/lighthouse-*.json`，
  结果摘录见 `docs/test-report.md`。

本站仅供学习研究，非商业用途。
