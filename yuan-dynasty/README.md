# 大元纪 · 元朝（1206—1368）深度学习站

一座建在浏览器里的元史博物馆：以「元青花」为视觉语言、以可靠史料为骨架、
以交互可视化为翼，全景呈现大蒙古国与元朝近一百六十二年的兴亡治乱。
纯静态实现，无构建、无依赖、无追踪——双击 `index.html` 即可离线浏览
（联网时加载 Google Fonts 字体，离线自动回退系统楷体/宋体）。

## 快速开始

```bash
# 方式一：直接打开
open index.html

# 方式二：本地服务器（推荐）
cd yuan-dynasty
python3 -m http.server 8791
# 浏览器访问 http://127.0.0.1:8791
```

## 目录结构

```
yuan-dynasty/
├── index.html               首页：巨幕「元」、数字看大元、十四卷导航、年表轨道、史学之问、学习路径
├── README.md                本文件
├── pages/                   十四卷
│   ├── timeline.html        卷一 大事编年（66 件大事，五类筛选 + 检索 + 锚点）
│   ├── empire.html          卷二 兴元：蒙古兴起与建元（含「元朝是不是中国王朝」之争）
│   ├── kublai.html          卷三 世祖专页：忽必烈
│   ├── emperors.html        卷四 帝王世系（世系图 + 十一帝帝卡 + 继承六模式）
│   ├── politics.html        卷五 治理与行省（一省三院、十一行省、投下怯薛、达鲁花赤、科举学校）
│   ├── society.html         卷六 社会与人口（户口之谜、「四等人制」辨析、色目、驱口、宗教）
│   ├── economy.html         卷七 经济：纸币、漕运与市井（中统钞至至正变钞、海运、农书）
│   ├── traffic.html         卷八 交通与丝绸之路（站赤、两都驿路、海上丝路、行纪）
│   ├── culture.html         卷九 民族与文化交流（回回、八思巴字、帝师、佛道之辩、西学东来）
│   ├── arts.html            卷十 元曲与艺术（杂剧散曲、赵孟頫与元四家、元青花、永乐宫）
│   ├── science.html         卷十一 科学技术（授时历、四海测验、农书木活字、四元玉鉴）
│   ├── military.html        卷十二 军事与外交（军制、征日本、四出征伐、朝贡使节）
│   ├── fall.html            卷十三 衰亡：元末与明（河患、变钞、红巾军、北元余绪）
│   └── sources.html         卷十四 史料与研究（元史其书、术语表、书目、图片许可表）
├── assets/
│   ├── css/style.css        全站设计系统（瓷白/钴蓝/织金/釉里红；LXGW WenKai TC + Noto Serif SC）
│   ├── js/main.js           共享交互：导航、目录 scrollspy、滚动浮现、术语弹出卡、筛选
│   ├── js/timeline*.js      编年数据（66 件）与渲染脚本
│   └── images/              38 幅图像，全部来自 Wikimedia Commons（逐图标注许可）
├── scripts/                 素材与质检脚本（检索、下载、优化、质量检查，可复现）
├── data/                    images.json（图片出处元数据）、检索候选、Lighthouse 报告
└── docs/                    PLAN.md（计划）、REFERENCES.md（参考）、TESTS.md（测试记录）、shots/（截图）
```

## 设计说明

- **色彩**：瓷白（#f2f5f2）为底、苏麻离青/钴蓝（#23508f）为主、织金（#9c7a26）为点、
  釉里红（#8e3227）只用于「争议」——取元青花「白地蓝花、一点红」之意，
  与姊妹站（宋/明/清/唐）的宣纸暖底朱红体系明确区分。
- **字体**：展示与引文用 LXGW WenKai TC（楷体意趣，呼应赵孟頫「复古」书学），
  正文 Noto Serif SC；均配系统回退，离线可读。
- **母题**：海水云纹边饰（内联 SVG）、瓷盘式圆角描边卡片、钴蓝「印」式卷次章；
  首页巨幕为巨字「元」+「大哉乾元，万物资始」（1271 年国号所本，《周易·乾·彖传》）。
- **三层标注**：全站以「史实 / 争议 / 诸家观点」三色框区分确定性等级；
  争议只列有出处的分歧，不采小说家言。
- **交互**：编年筛选与检索、术语虚线弹出卡（键盘可触发）、世系图、帝卡、
  目录 scrollspy、滚动浮现（尊重 prefers-reduced-motion）、移动端抽屉目录与横滑导航。

## 内容原则

- 关键数据注明出处与统计局限（如 1290 年户口不含蒙古部民、宣政院辖地、云南等）。
- 年代除特别注明外为公历；元代内置年号大事并注于释文。
- 多语种史料互证：《元史》、《蒙古秘史》、《史集》、《高丽史》与欧洲、日本行记对勘。

## 素材与版权

- 图片全部来自 Wikimedia Commons（公有领域或 CC 许可），逐图标注于图注与
  `pages/sources.html` 的许可表；元数据见 `data/images.json`。
- 下载与优化脚本见 `scripts/`（commons_search*.py、wiki_images.py、download_assets.py、
  fix_images.py、check_quality.py），可复现全部素材获取过程。
- 字体 LXGW WenKai TC、Noto Serif SC 均为 SIL OFL 1.1。
- 本站仅供学习研究，非商业用途。

## 测试与质量

- Playwright 实测 15 个页面：0 控制台错误、0 破图；编年筛选/检索/锚点、术语卡、
  移动端目录与导航均验证通过（记录见 `docs/TESTS.md`）。
- 编年数据静态校验（CI 式，无需浏览器）：`node scripts/check_timeline.cjs`——
  18 项（总数/id 唯一与格式/字段齐全/五类计数/阶段引用与年份区间/争议按语计数/
  首页锚点无悬空/脚本引入顺序）；增删事件或争议按语后须同步脚本头部基线常量
  （脚本内已注明），可直接挂 CI 或 pre-commit。
  浏览器级回归：`node scripts/browser-regression.cjs`（需 playwright-core 与
  chromium 缓存；端口以 `PW_PORT` 指定，默认 8791；记录见 `docs/TESTS.md`）。
- Lighthouse：首页移动端 性能 91 / 可访问性 100 / 最佳实践 100 / SEO 100；
  编年页桌面 性能 97 / 可访问性 100。
- 浏览器兼容：Chrome / Edge / Safari / Firefox 现代版本；移动端 ≤960px 单栏、
  ≤640px 单列卡片。
