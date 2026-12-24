# 礼崩乐坏 · 春秋战国（前770—前221）

一个纯静态的中文历史深度学习专题站。无构建、无框架依赖：双击 `index.html`
或用任意本地服务器即可离线阅读（在线时加载网络字体，离线自动回退系统宋体/楷体）。

## 快速开始

```bash
# 方式一：直接打开
open index.html

# 方式二：本地服务器（推荐；端口可自选，测试用 8799）
python3 -m http.server 8799
# 浏览器访问 http://127.0.0.1:8799/
```

## 内容地图（十一卷）

| 卷 | 页面 | 主题 |
|---|---|---|
| 首页 | `index.html` | 时代盘（前770—前221 可拖动）、十门导航、三条线索、实物与不确定性示范 |
| 一 | `pages/timeline.html` | 大事编年（可筛选：时代／门类）、年代学体例 |
| 二 | `pages/dongzhou.html` | 东周与王室的坠落：东迁、繻葛、借王名、周分裂与两亡 |
| 三 | `pages/hegemons.html` | 春秋五霸的六种名单与霸主机制 |
| 四 | `pages/states.html` | 战国七雄卡片＋分时段疆域示意地图（前403／前300／前233） |
| 五 | `pages/reforms.html` | 六国变法接力与比较表 |
| 六 | `pages/diplomacy.html` | 合纵连横、帛书年代重写、外交互动事件表、远交近攻 |
| 七 | `pages/changping.html` | 长平之战专题：过程、坑杀之疑、永录尸骨坑考古 |
| 八 | `pages/schools.html` | 诸子十家概览、焦点比较、学派与变法对应、稷下学宫 |
| 九 | `pages/ritual-economy.html` | 井田、初税亩、刑书刑鼎、列鼎、铁牛、刀布圜金与城市 |
| 十 | `pages/unification.html` | 秦灭六国顺序、帝制郡县书同文度量衡、代价与秦制遗产 |
| 十一 | `pages/sources.html` | 传世／出土文献、考古、年代学层级、存疑清单、书目 |

## 设计说明

- **概念**：楚漆器美学——漆黑为地、朱砂画之、错金为饰。取意于战国楚地漆棺（见首页图）。
- **色彩**：漆墨 `#17110C` 为底，简帛 `#EBDFC4` 为文，朱砂 `#C24A2E` 为印与强调，
  错金 `#C9A254` 为链接与刻度；七雄各有一色用于卡片与地图。
- **字体**：标题 ZCOOL XiaoWei（回退楷体），正文 Noto Serif SC（回退宋体）。
- **版式**：竖排首屏标题、印章式章节号、界栏与织纹底、留白克制的漆面卡片。
- **交互**（原生 JS，`assets/js/main.js`）：首页时代盘（拖动/刻度跳转/局势概说）、
  编年筛选、七雄地图选项卡、目录 scrollspy、移动端抽屉导航、滚动浮现（尊重 `prefers-reduced-motion`）。

## 不确定性体例

全站以 `<span class="unc">`（悬停显示争议摘要）与「一说／存疑」文字标注年代与边界的不确定；
`pages/sources.html` 第五节为「存疑清单」索引。春秋/战国分界、周分裂、苏秦年代、
长平数字、秦郡数等皆两说以上并存。**承认不确定，是本站的方法论立场。**

## 文件组织

```
spring-autumn-warring-states/
├── index.html              # 首页
├── pages/                  # 十一卷内容页
├── assets/
│   ├── css/style.css       # 设计系统
│   ├── js/main.js          # 交互
│   └── images/             # 开放许可图像（10 幅，版权见 docs/CREDITS.md）
├── scripts/                # 素材检索/下载/噪声检查脚本（可复现）
├── docs/                   # CREDITS / REFERENCES / TOOLLOG / TESTS / 截图
└── README.md
```

## 版权

- 文字：本站原创概述；古籍引文以通行本为据。
- 图像：维基共享资源开放许可（CC0 / CC BY-SA），逐幅记录于 `docs/CREDITS.md`。
- 代码：MIT 式自由使用（教学用途，欢迎fork与改造）。

## 验证

- Playwright 桌面（1440×900）与移动（390×844）：12 页零横向溢出、零控制台错误；
  时代盘／编年筛选／地图选项卡／抽屉导航交互均验证通过。
- Lighthouse 一轮迭代后：index 移动/桌面 与 states 移动 = 性能 99–100、可访问性 100、
  最佳实践 100、SEO 100。
- 截图（11 幅）见 `docs/screenshots/`；完整数据见 `docs/TESTS.md`。
