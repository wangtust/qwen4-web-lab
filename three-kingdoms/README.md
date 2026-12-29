# 三国史乘 · 三国历史深度学习站（184—280）

纯静态中文历史学习网站：以「汉漆与简牍」为设计意象（黑漆地、朱金章、简牍黄纸面、竖排卷目、篆刻印），
覆盖东汉末至西晋统一的九十七年。无构建、无依赖、无外部字体与 CDN，双击 `index.html` 或起本地服务器即可离线浏览。

## 快速开始

```bash
# 方式一：直接打开
open index.html            # macOS
# 方式二：本地服务器（推荐）
python3 -m http.server 8123 --bind 127.0.0.1
# 浏览器访问 http://127.0.0.1:8123
```

## 页面结构

| 路径 | 内容 |
|---|---|
| `index.html` | 首页：八门导航、总览底数、三种读法、本期一图 |
| `pages/timeline.html` | 卷一 大事编年：184—280 五十八事，六期分段，五类筛选；附「东汉末与三国界限」四说 |
| `pages/map.html` | 卷二 动态势力舆图：十一个时代切片、州域染易、自动推演；读图要旨、考古所见 |
| `pages/battles.html` | 卷三 战役解说：官渡／赤壁／夷陵分阶段（含行军攻守示意 SVG、兵力考疑）、三役比较、要役简表 |
| `pages/characters.html` | 卷四 人物志：五传＋十三群像＋二十一人力导向关系网（拖拽／邻接高亮／类型筛选） |
| `pages/system.html` | 卷五 制度与经济：九品中正、军制、律令、屯田蜀锦、户口表、科技、四邻 |
| `pages/yanyi.html` | 卷六 史实与演义：十二事三栏勘对（演义／史籍／按语）＋读法四论 |
| `pages/sources.html` | 卷七 史料与版权：典籍解题、考古四证、图像版权、书目与数字资源 |

## 文件组织

```
three-kingdoms/
├── index.html
├── pages/            八个内容页
├── assets/
│   ├── css/style.css     全站设计系统（汉漆·简牍）
│   ├── js/               main / timeline / map / battles / net / data-*（内容数据）
│   ├── images/           九幅开放许可图像（paintings / artifacts / portraits / books）
│   └── favicon.svg
├── scripts/          素材抓取与优化脚本（可复现）
├── docs/             references / tools-log / test-report / image-manifest / lighthouse 报告
└── screenshots/      Playwright 桌面与移动端截图
```

## 设计说明

- **色彩**：黑漆 `#211611` 为地，简牍黄 `#efe3c6` 为面，朱砂 `#a63b2a` 为章，#b98a2f 金 `#b98a2f` 为饰；
  势力色：曹魏玄青 `#2f4d6d`、蜀汉朱砂、孙吴松绿 `#3f6b52`、司马晋鎏金 `#8f6f1c`。
- **字体**：系统字族——标题楷体（Kaiti SC/STKaiti），正文宋体（Songti SC/STSong/Noto Serif CJK），无网络字体，离线一致。
- **版式**：竖排卷目标、回纹与界栏线、篆刻式印章块；方形面板、细金线，无圆角卡片堆砌。
- **交互**：时代切片舆图（含自动推演）、战役阶段导航与箭头动画、力导向关系网、编年筛选、阅读进度条；
  全部原生 JavaScript；`prefers-reduced-motion` 下动效自动关闭。

## 数据与史实

- 内容数据在 `assets/js/data-*.js`，文字为本站原创撰述；引文与史断注明出处（《三国志》及裴注、《后汉书》、《通鉴》、《汉晋春秋》、《华阳国志》等）。
- 关键史实（蜀吴户口、七擒孟获出处、吕伯奢三版本、朱然墓、走马楼吴简、五星锦等）经联网核验，见 `docs/references.md`。
- 舆图为写意示意，非精确历史边界，页内已声明。

## 验证

- Playwright（Chromium）桌面 1440×900 与移动 390×844 全页巡检：无横向溢出、无控制台错误、无坏图；截图见 `screenshots/`。
- Lighthouse 12：首页与编年页 Performance 100 / Accessibility 100 / Best Practices ≥96，报告见 `docs/`。
- 详见 `docs/test-report.md`。
