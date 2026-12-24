# 工具使用记录（TOOLLOG）

本次会话（2026-12-23 → 2026-12-24）按阶段记录所用工具与目的。检索均设超时与有限重试；失败后更换方法。

## 阶段一 · 史实核查（websearch）

| # | 查询 | 目的 | 结果 |
|---|---|---|---|
| 1 | 春秋五霸 四种说法 孟子 荀子 史记 太白阴经 | 核实五霸异说谱系 | 得到《荀》《墨》/赵岐/《白虎通》/颜师古/王褒/顾炎武六系名单（来源见 REFERENCES 三-1~4） |
| 2 | 李悝 魏文侯 变法 《法经》 尽地力之教 | 核实李悝变法四事与《法经》六篇 | 《晋书·刑法志》句、平籴三熟三饥、武卒、约前422 任命 |
| 3 | 长平之战 尸骨坑 考古 高平 永录 1995 | 核实考古细节 | 1995-05-12 发现、1号坑尺寸、130+个体、发掘简报出处、2020 尸骨层、40万之疑 |
| 4 | （后补）临淄/秦郡数等 | 评估是否需检索 | 判断为「加存疑标记即可」，未再检索，控制重复检索 |

## 阶段二 · 图像素材（shell + python + Wikimedia API）

| 步骤 | 工具/命令 | 说明 |
|---|---|---|
| 1 | `scripts/search_commons.py`（commons search API） | 首轮检索 33 词；部分命中（商鞅方升、楚漆棺），多数 429/空 |
| 2 | `scripts/search_commons2.py`、`search3.py`、`search4.py`、`search5.py` | 降速重试与换词；命中勾践剑、蚁鼻钱、明刀、圜钱、半两、睡虎地秦简、长平示意图、孔子像 |
| 3 | `scripts/cat_probe.py`（categorymembers API） | search 接口 busy 时改走分类接口，命中编钟、蚁鼻钱、明刀、长平图 |
| 4 | `scripts/download_assets.py` | 经 `Special:FilePath?width=` 下载 11 幅；3 幅失败（429/文件名截断） |
| 5 | 内联重试脚本 | 修正两幅文件名后补下 2 幅；编钟图 429 未再命中（待补） |
| 6 | ImageMagick | `magick <in> -auto-orient -resize '1600x1600>' -strip -interlace Plane -quality 82 <out>`；PNG 单独处理。目录合计 3.2MB |
| 7 | `docs/CREDITS.md` | 逐幅记录作者/许可/来源 URL |

## 阶段三 · 站点构建（write/edit + shell）

- 设计系统 `assets/css/style.css`（漆器主题 token、组件、响应式、reduced-motion）。
- 交互 `assets/js/main.js`（时代盘/筛选/选项卡/scrollspy/浮现/抽屉导航）。
- 12 个 HTML（首页＋十一卷）。每页写完后运行 `scripts/lint.sh`
  （grep 生成噪声模式 `——不：`、`？——` 等），发现即修，最终全绿。

## 阶段四 · 验证（Playwright MCP + Lighthouse）

- 本地服务器：`python3 -m http.server 8799`（初用 8791，发现被并行会话服务占用后换端口重跑）。
- Playwright：`browser_navigate / browser_resize / browser_take_screenshot(scale:"css") / browser_console_messages(level) / browser_evaluate(function:string)`；
  桌面 1440×900 与移动 390×844；检查横向溢出（scrollWidth vs clientWidth）、控制台错误、时代盘交互（设 value→dispatch input→读回年份/局势）。
- Lighthouse：`npx -y lighthouse <url> --output=json --chrome-flags="--headless"`（Chrome 13.x 环境已有）。
- 详细结果与迭代见 `docs/TESTS.md`。

## 阶段五 · 迭代修复（Lighthouse 第一轮发现项）

- 可访问性：刻度钮→装饰 tick＋跳转筹码、tab 角色补全、行内链接下划线、favicon、红底白字对比度（深朱砂 #A83A22）。
- 功能：修复时代盘滑块值域与读数映射脱节 bug（node --check 复核语法）。
- 复测：index 移动/桌面与 states 移动 a11y 100 / bp 100 / seo 100 / perf 99–100。详见 `docs/TESTS.md`。

## 未使用/评估后不用

- **Context7**：本站为纯静态站，未引入第三方库，无需查库文档（按需原则→未触发）。
- **MarkItDown**：无待转换的本地文档（史料均在线核查），未触发。
