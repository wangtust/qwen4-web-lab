# 工具使用记录 · TOOLLOG

按时间顺序记录本站制作过程中使用的工具与关键操作（含失败与改道）。

## 1. 设计与规范

- 读取 `~/.config/opencode/skills/frontend-design/SKILL.md` 与 `~/.config/opencode/AGENTS.md`；
- 对照同级站点 `../song-dynasty/`（梦华宋史）的页面深度与文件组织，确立本站差异化方向：
  宋站为「宣纸线装书」意象，本站另立「工程图纸 / 运河图版」意象，避免模板复制。

## 2. 史料核校（网络检索）

- `websearch` 两次查询无结果（搜索引擎不可用）→ **改道**：直接用 `webfetch` /
  Python `urllib` 调用中文维基百科 API（`action=query&prop=extracts`）抓取条目纯文本；
- 分批抓取并本地缓存：隋朝、隋唐大运河、隋炀帝、科举制度、赵州桥、隋灭陈之战、
  杨玄感、裴矩、隋与高句丽的战争、隋末民变、李渊、开皇律、定鼎门、含嘉仓城遗址、
  回洛仓城遗址、洛口仓之战、李密、宇文化及、江都兵变、隋炀帝墓、隋文帝、遣隋使、
  广通渠、隋唐洛阳城遗址；
- 命中 Wikipedia API 429 限流若干次 → 改 `scripts/fetch_meta*.py`（指数退避 + 1.1–3.5s 间隔）重试；
- `MarkItDown` 未使用：所抓条目均为维基纯文本（explaintext），无需文档转换。

## 3. 图片获取与优化（Wikimedia Commons）

- `scripts/search_commons.py` / `fetch_meta.py` / `fetch_meta2.py` / `fetch_meta3.py`：
  Commons API 检索候选 + `imageinfo` 取许可（LicenseShortName/Artist）与 1200–1280px 缩略图 URL；
- `scripts/download_assets.py` / `download_retry.py`：批量下载；
  首轮 9/18 成功后遭 429 → **改道**：`Special:FilePath` 端点仍限流 →
  最终按 MD5 哈希路径直连 `upload.wikimedia.org`（`/tmp/direct_dl.py`）补齐；
- ImageMagick 7 优化：`-auto-orient -strip -resize '1400x1400>' -quality 80`，
  形势图 PNG 转 JPG（1.3MB→167KB）；总计 17 幅、约 3.5MB；
- 许可清单落盘 `data/images.json` 与 `docs/CREDITS.md`。

## 4. 站点构建

- 原生 HTML/CSS/JS 手写（无框架、无构建步骤）；
- `Context7` 未调用：本站未引入任何第三方库/框架 API，纯平台特性
  （IntersectionObserver、SVG、CSS 变量），无需查库文档；
- 自研交互：运河地图点击/键盘操作、后世线位叠加、编年筛选、三省六部流程、
  两帝维度切换、户口图滚动动画、移动端抽屉。

## 5. 测试与审计

- `python3 -m http.server 8791` 本地服务（8765 被同级秦站占用，**改道**换端口）；
- Playwright MCP（`browser_navigate/resize/take_screenshot/evaluate/console_messages/network_requests`）：
  桌面 1440×900 与移动 390×844 双档截图、控制台错误扫描、横向溢出扫描、
  交互逐项验证（详见 `docs/TESTING.md`）；
- Lighthouse CLI（`/Users/shuai/.local/bin/lighthouse`，headless Chrome）：
  首审 首页 95/94/100/100 → 修复对比度、标题层级、标签不匹配、图片尺寸、
  页脚层级、img 高度提示 6 类问题 → 复审 首页与运河页 95/100/100/100（两轮迭代）。

## 6. 已知限制

- Wikipedia 条目与正史原文存在口径差（如征辽还军人数），本站保留多口径并标注；
- 运河/割据地图为写意示意，非实测比例（页面已注明）；
- `luoyang-tang.jpg`（隋唐洛阳城历史图）因源站限流未获取，以定鼎门遗址照片替代。
