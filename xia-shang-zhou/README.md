# 夏商周 · 三代证史

一个以「证据四分法」为方法论骨架的中文历史深度学习网站：夏的文献传统与二里头考古争议、商代甲骨文与青铜器、西周分封宗法礼制、周公与国人暴动、东周过渡——凡论断必附证据标签（传说／文献／实物／推断），并配遗址地图、考古年表与甲骨青铜互动展陈。

纯静态实现（原生 HTML/CSS/JS，无构建、无框架依赖），双击 `index.html` 即可离线浏览；字体在线增强，离线时回退系统宋体/楷体。

## 快速开始

```bash
# 方式一：直接打开
open index.html

# 方式二：本地服务器（推荐）
cd xia-shang-zhou
python3 -m http.server 8017 --bind 127.0.0.1
# 浏览器访问 http://127.0.0.1:8017

# 方式三：浏览器回归（内容或交互改动后运行）
export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
export NODE_PATH=/tmp/opencode/node_modules   # 含 playwright-core
node scripts/browser-regression.cjs           # 默认端口 8110，可用 XSZ_REG_PORT 覆盖
# 双视口遍历 9 页 + 关键交互与内容断言；自带 HTTP 服务，用后即停。
# 断言随内容滚动维护：增改页面数据（年表条数、地图标记数等）时须同步脚本头注登记的期望值。
```

## 目录结构

```
xia-shang-zhou/
├── index.html                  # 首页：甲骨占卜英雄区、证据四分法、三代速览、争鸣预览、大事预览
├── pages/
│   ├── xia.html                # 夏：文献传统 / 二里头考古 / 夏都争鸣全景 / 陶寺·王城岗·新砦
│   ├── shang.html              # 商：盘庚迁殷 / 殷墟发掘史 / 甲骨文与占卜流程 / 妇好三重互证 / 青铜重器
│   ├── xizhou.html             # 西周：牧野与利簋 / 周公摄政东征 / 何尊「宅兹中国」/ 分封宗法礼乐 / 金文证史
│   ├── dongzhou.html           # 过渡：国人暴动与前841 / 幽王之亡的文本谱系 / 平王东迁两种叙事 / 郑国祭祀遗址九鼎八簋 / 《系年》23章与《左传》灭息互证 / 两周之际事件链小时间轴
│   ├── timeline.html           # 考古年表：52 条，按证据类型筛选（5 个时代段）
│   ├── map.html                # 遗址地图：14 处遗址的可点击示意地图 + 详情面板 + 长江流域 3 帧文字示意
│   ├── exhibits.html           # 互动展：甲骨厅（流程/字形馆/数字）、青铜厅（器类/重器档案/兽面纹解码）
│   └── sources.html            # 史料与来源：文献解题、研究书目、网络资源、图片版权表（28 幅编目 + 备用清单 1 幅）
├── assets/
│   ├── css/style.css           # 全站设计系统「青铜窖藏」
│   ├── js/main.js              # 导航、滚动浮现、标签页、详情抽屉
│   └── images/                 # 29 幅开放许可图片（sites/ artifacts/ people/），含 2 幅 WebP
├── scripts/                    # 可复现的素材与审计脚本
│   ├── browser-regression.cjs  # 浏览器回归（playwright-core，双视口 + 交互 + 内容断言）
│   ├── search_commons.py / find_images.py / meta_images.py   # 维基共享资源检索与元数据
│   ├── download_assets.py      # 下载 + ImageMagick 优化 + 版权清单 manifest
│   ├── fill_img_table.py / fix_*.py                          # 页面数据填充与修复记录
│   └── run_lighthouse.sh       # Lighthouse 批量审计
├── docs/
│   ├── 参考资料.md              # 文献、网络资源、图片版权总表
│   ├── 参考资料-二里头条目摘录.md # MarkItDown 转换的维基条目摘录
│   ├── 工具使用记录.md          # 全流程工具日志（含失败与重试）
│   ├── 测试报告.md              # Playwright / Lighthouse 结果与截图索引
│   └── lighthouse/             # 各轮审计 JSON
├── screenshots/                # 桌面整页 ×9、移动端 ×4、交互 ×2
└── README.md
```

## 设计说明（原创，非模板）

- **概念**「青铜窖藏」：青铜时代博物馆式深色展陈。深铜绿底 `#1f2925`、骨白文字 `#ece4d0`、
  证据四色——实物·铜绿 `#7fb69d`／文献·缃金 `#d4b06a`／传说·雾青 `#93a9bf`／推断·朱砂 `#dd8a6d`，
  印章朱红 `#a03a2c`。与同级「宋·宣纸」浅色站形成明确区分。
- **字体**：标题 ZCOOL XiaoWei（回退 STZhongsong/ Songti SC），正文 Noto Serif SC／系统宋体，引文楷体。
- **结构母题**：单字印章章节标记、灼兆裂纹分隔符、竖排英雄标题、骨色字形卡。
- **动效**：仅开场一次裂纹灼兆动画 + 响应式滚动浮现；`prefers-reduced-motion` 全量降级；`<noscript>` 兜底。
- **可访问性**：跳转链接、aria 标签页/抽屉/地图标记键盘操作、对比度达标（Lighthouse a11y 100）。

## 证据四分法（全站方法论）

| 标签 | 含义 | 例 |
|---|---|---|
| 实物 | 考古出土的遗物、遗迹、测年 | 二里头宫城、利簋铭文 |
| 文献 | 传世典籍与出土文书记载 | 《史记·殷本纪》×甲骨世系 |
| 传说 | 口传与后出追述 | 玄鸟生商、烽火戏诸侯 |
| 推断 | 证据链推论，可争议 | 「二里头是夏都」 |

时间轴可按标签筛选；地图遗址标注「确认／存疑」；争鸣以双栏呈现立场与依据。

## 测试与审计

- 浏览器回归（`scripts/browser-regression.cjs`，第 3 轮入库）：双视口 9 页遍历、控制台 0 错误、
  无横向溢出，加各页关键交互与新增内容断言（第 4 轮基线 62 项，随内容滚动维护）；
  运行方式见「快速开始 · 方式三」。
- Playwright（MCP）：9 页桌面 1440×900 与 4 页移动 390×844 扫描——横向溢出 0、控制台错误 0、坏图 0；
  交互 8 项全通过（占卜、筛选、地图、标签页、字形、器类、抽屉、纹饰解码）。
- Lighthouse 12（移动端/桌面端）：首页与年表 **100/100/100**；展陈页移动 **98/100/100**。
  迭代三轮：修复对比度、favicon 404、标题层级、LCP 图片（lazy/尺寸/srcset/WebP）等。
- 详见 `docs/测试报告.md`；截图见 `screenshots/`。

## 素材与版权

29 幅图片全部来自维基共享资源开放许可（CC0／公有领域／CC BY／CC BY-SA），经 ImageMagick 优化后本地托管；
逐幅作者、许可与来源见 `pages/sources.html` 与 `docs/参考资料.md`。字形、器影、地图底图为本项目手绘示意（SVG）。
站点内容供教学学习使用；年代框架采夏商周断代工程并标注争议。
