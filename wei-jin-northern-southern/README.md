# 崖壁经变 · 魏晋南北朝（220—589）深度学习专题站

一个以"绢纸为底、墨为骨、朱砂为印、石绿主南朝、土金主北魏"为设计语言的原创中文历史学习网站。
纯静态实现：无构建、无依赖框架，双击 `index.html` 或起本地服务器即可浏览。

## 快速开始

```bash
# 方式一：本地服务器（推荐，带 gzip 与缓存头）
python3 scripts/serve.py          # 默认 http://127.0.0.1:8734
PORT=8800 python3 scripts/serve.py

# 方式二：任意静态服务器
python3 -m http.server 8000       # 然后访问 http://localhost:8000

# 方式三：直接双击 index.html（离线亦可，在线时字体增强）
open index.html
```

## 文件组织

```
wei-jin-northern-southern/
├── index.html               首页：开卷 hero、时代总览、六条学习路径、本期视觉、引文带
├── pages/
│   ├── timeline.html        多轨王朝时间轴（58 件大事 × 四轨，可筛选；js/timeline.js 渲染）
│   ├── dynasties.html       政权谱系（交互式 SVG 谱系图 + 十六国表 + 南/北朝表 + 制度志八卡）
│   ├── migration.html       迁徙路线交互图（五条路线描画动画）+ 南渡制度 + 融合证物
│   ├── grottoes.html        佛教石窟艺术展（莫高/云冈/龙门/麦积山/炳灵寺/天梯山六馆 + 灯箱）
│   ├── culture.html         文学·书法·科技·宗教四卷（人物卡、图版、引文）
│   └── sources.html         史料·研究·数字入口 + 全 27 帧图像版权表（自动生成）
├── assets/
│   ├── css/style.css        设计系统源文件；style.min.css 为 esbuild 压缩产物（页面引用后者）
│   ├── js/main.js           导航/灯箱/滚动显现（reveal 尊重 prefers-reduced-motion）
│   ├── js/timeline.js       时间轴数据与渲染
│   ├── js/lineage.js        谱系节点详情
│   ├── js/migration.js      路线开关与描画
│   ├── js/grottoes.js       六馆标签（含键盘左右切换）
│   └── images/              27 帧开放许可图像（grottoes/painting/figures/artifacts/maps），
│                            每帧另有 @760 缩略图用于卡片；版权见 docs/image-manifest.json
├── scripts/                 研究与构建脚本（检索、下载、HTML 修补、版权表生成、本地服务器）
├── docs/                    image-manifest.json、参考资料、工具使用记录、测试报告
├── screenshots/             桌面 7 帧 + 移动 4 帧整页截图
└── README.md                本文件
```

## 设计与实现要点

- **配色**：绢纸 `#f2eee1` / 墨 `#26221a` / 朱砂 `#a03c2e` / 石绿 `#2f6f6a`（南朝轨）/ 土金 `#a8802e`（北朝轨）/ 土褐 `#8a5a33`（十六国轨）/ 黛青 hero 底。轨别颜色在时间轴、谱系、卡片左边条三处一致。
- **字体**：标题与印章用楷体族（Kaiti SC/STKaiti 回退）、正文宋体族（Noto Serif SC 在线增强、离线回退系统宋体）；hero 大写字用毛笔体 Ma Shan Zheng（在线）。
- **版式**：竖排卷名 + 朱砂印为全站签名元素；"卷一/卷二"中文数字分节（内容确为序列）；图版细线框、无圆角阴影套件；动效仅两处编排瞬间（开卷显影、迁徙路线描画），且尊重减少动态偏好。
- **交互**：时间轴轨别筛选、谱系节点点击/键盘激活、迁徙路线多选叠加描画、石窟六馆标签（方向键可换）、全站图片灯箱（Esc 关闭）、移动端折叠导航。
- **无障碍**：对比度达 WCAG AA（Lighthouse accessibility 100）、语义heading层级、aria 标注、键盘可达。

## 内容与史实说明

- 年代、制度、石窟数据以正史（《宋书》《魏书》《晋书》等）与权威公开资料（ UNESCO 亚太遗培中心、新华社、高校工程史栏目等）核对，来源见 `docs/参考资料.md`。
- 2026-12 第二轮核查修正：炳灵寺世遗年份（2014，非 2020）与第169窟"建弘元年"题记、隋灭陈兵力（五十一万八千）、《水经注》成书系年（正光年间）、后赵/冉魏/夏/西秦终局、寇谦之受箓与鸠摩罗什入关年份、太武灭佛因果等；版权表作者列改为纯文本署名。
- 2026-12 第三轮深化：4 幅存量图像全部启用（迁徙页参考舆图双帧、文化卷女史箴图中段与北魏铜弥勒像）；文化卷增"魏晋风度·清谈"小节（《世说新语》品藻／任诞引文经维基文库原文核实）；制度志增"太学·乡学与北朝儒林"卡（刘献之、李业兴据《魏书》《北史》核实）；石窟卷莫高／云冈馆补考古新进展小字带（云冈 3D 打印复制窟、数字敦煌 300 窟采集）并并列造像数两说。
- 2026-12 第四轮（优化流水线第 3 轮）：北魏铜弥勒像"弥勒"鉴定补第二独立来源（台座太平真君四年 443 铭愿文"弥勒下生"，据国指定文化财等数据库／文化遺産オンライン／e 国宝，与九州国立博物馆 C3 官方图像逐特征比对确认为同一尊；图注并列"立佛／如来像"一说）；文化卷清谈节增《任诞》首则"竹林七贤"（维基文库原文核实）；卷四弥勒像改全幅特写图版以平衡双列；展示层图像全站切换 WebP（`<picture>`＋jpg 回退，-32%）；浏览器级回归脚本入库（`scripts/browser-regression.cjs`，103 断言）并重截 11 帧截图。
- 图像全部来自 Wikimedia Commons / 维基百科条目页，许可含 PD、CC0、CC BY、CC BY-SA；逐帧作者、许可、来源页见 `pages/sources.html` 版权表与 `docs/image-manifest.json`。
- 本站为学习性重构：个别考古细节（如个别洞窟编号、铭文年份）从通行说法，若需论文级引证请以原典与研究院年报为准。

## 测试与审计摘要

- Playwright（headless Chromium）桌面 1440×900 与移动 390×844 全页截图 11 帧；
  七页横向溢出检查（scrollWidth == clientWidth）、控制台错误 0、坏图 0、
  交互（筛选/节点/路线/标签/灯箱/移动菜单）逐项通过。详见 `docs/测试报告.md`。
- 2026-12-30 第三轮回归：`scripts/browser-regression.cjs`（playwright-core＋headless shell 1260，
  供后续轮次复跑）103 断言全过——双视口 7 页无横向溢出、控制台 0 错误、13 URL 全 200、
  交互逐项断言（期望计数从 timeline.js／manifest 独立解析）；11 帧截图重截；
  展示层 26 帧图像切换 WebP（`<picture>`＋jpg 回退，合计 -32%）。
- Lighthouse 12（performance / accessibility / best-practices / seo）：
  迭代前 index 73/93/96/100 → 迭代后 index 99/100/100/100，timeline 99/100/100/100，grottoes 97/100/100/100。
  迭代动作：字体非阻塞、脚本 defer、CSS 压缩、gzip+缓存头服务器、img 显式宽高与 height:auto、
  对比度令牌调整、heading 层级修正、灯箱占位 img 尺寸。
