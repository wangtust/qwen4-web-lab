# 汉家四百年 · 西汉—新莽—东汉 深度学习专题站

纯静态中文历史学习网站：以**西汉、新莽、东汉**三段为正架，覆盖楚汉战争、文景之治、汉武帝、昭宣中兴、王莽与新莽、光武中兴、汉匈关系、丝绸之路、张骞班超、制度经济、科技艺术与汉末局势。
无构建、无框架依赖；双击 `index.html` 或起本地服务器即可离线浏览（在线字体缺失时自动回退系统楷体/宋体）。

## 快速开始

```bash
cd han-dynasty
python3 -m http.server 8745
# 浏览器访问 http://127.0.0.1:8745
```

## 文件组织

```
han-dynasty/
├── index.html               首页：三汉比例带、门类导航、文物掠影、学习路径
├── pages/
│   ├── timeline.html        卷一 双汉编年（66 事可筛选 + 两汉帝王世系表）
│   ├── empire.html          卷二 三汉兴衰（楚汉—文景—武—昭宣—新莽—光武明章）
│   ├── war.html             卷三 战争·汉匈（楚汉要役、和亲、反击、东汉解决方案）
│   ├── silkroad.html        卷四 丝绸之路（互动舆图：五组路线 + 21 城站）
│   ├── system.html          卷五 政治制度（三公九卿、州部刺史、察举、内外朝）
│   ├── economy.html         卷六 经济民生（农水、盐铁均输、五铢、王田、庄园）
│   ├── culture.html         卷七 科技艺术（造纸、九章、内经伤寒、史汉、赋与乐府）
│   ├── artifacts.html       卷八 文物展陈（16 件数字展陈，筛选 + 展签弹层）
│   ├── latehan.html         卷九 汉末局势（党锢—黄巾—董卓—三分—禅代）
│   ├── figures.html         卷十 人物关系（四组关系网络 + 小传侧栏）
│   └── sources.html         卷十一 史料与版权（书目、考古报告、34 件图像许可清单）
├── assets/
│   ├── css/                 style.css（设计系统）+ silkroad/artifacts/figures 三套页样式
│   ├── js/                  main.js + timeline/silkroad/artifacts/figures 四套交互脚本
│   └── images/              34 幅图像（portraits / artifacts / maps 三类）+ manifest.json
├── scripts/                 素材抓取与修复脚本（可复现下载）
├── shots/                   测试截图与 Lighthouse 报告
├── docs/                    参考资料 / 工具使用记录 / 测试记录
└── README.md
```

## 设计说明（玄漆丹绘）

- **色彩**：玄漆 `#191008` 为幕、素绢 `#f1e9d6` 为席；朱漆 `#9c2c1c`（西汉）、铜绿 `#4a6f63`（新莽）、泥金 `#a8802c`（东汉）作时代编码，全站统一（首页比例带、编年轴、展签、关系图）。
- **字体**：标题 ZCOOL XiaoWei（汉魏碑刻意趣的开源字），正文 Noto Serif SC；离线回退系统楷/宋。
- **版式**：漆面板章节头 + 绢底正文；瓦当圆导航、简牍竖排引文框、印章元素；界栏线取汉简牍意趣。
- **交互**（原生 JS）：编年筛选、丝路舆图城站与路线切换、文物展签弹层、人物关系网络、移动端抽屉导航、阅读进度条；均尊重 `prefers-reduced-motion`。

## 内容与考据原则

- 史实以《史记》《汉书》《后汉书》及考古报告为据；每页大事/文物标出处。
- 存疑处标"或云""传为"；纪年依通行纪年表（见 `pages/sources.html`）。
- 图像全部来自维基共享资源等开放许可来源，逐件在 `pages/sources.html#credits` 标注文件、作者与许可；机器可读清单见 `assets/images/manifest.json`。

## 浏览器兼容

Chrome / Edge / Safari / Firefox 现代版本；移动端 ≤860px 单栏、抽屉导航；表格横向滚动容器防溢出。
