# 测试结果（Playwright + Lighthouse）

测试日期：2026-12-23 → 2026-12-24。环境：macOS、Chrome（Playwright MCP 驱动）、Lighthouse 13.9.1。
本地服务器：`python3 -m http.server 8799 --bind 127.0.0.1`（项目根目录）。

> 端口备注：最初使用 8791，后发现该端口被另一并行会话的服务占用（响应目录为其他项目，
> 导致首轮测试数据无效）。已kill 本项目旧进程、改用 8799 并重跑全部测试。下文所有数据均为 8799 端口的有效结果。

## 一、布局与溢出（Playwright）

### 桌面 1440×900
12 个页面（index + 11 卷）逐页检测 `documentElement.scrollWidth vs clientWidth`：
**全部无横向溢出**（sw==cw==1440）。每页 H1 正确渲染。

### 移动 390×844
同法逐页检测：**12/12 无横向溢出**（sw==cw==390）。

### 控制台
桌面与移动两轮全页遍历后 `browser_console_messages(level=error/warning)`：
**0 错误、0 警告**。

## 二、交互检查（Playwright evaluate/click）

| 交互 | 方法 | 结果 |
|---|---|---|
| 时代盘滑块 | 设 value=0 / 549 并派发 input | 读数「前770」/「前221」；era 标签、局势、事件卡联动正确 |
| 时代盘跳转筹码 | 点击第 6 枚筹码（前356） | 读数「前356」，滑块位置 75.4% 与读数一致（值域映射修复后） |
| 编年筛选 | 点击「变法」 | 显示 3 条（前386 吴起、前356 商鞅、前350 商鞅二次） |
| 七雄地图选项卡 | 点击「前300 · 中期」 | 面板切换，SVG 图层正确（越亡、中山存） |
| 移动端抽屉导航 | 点击 .nav-toggle | 抽屉展开（见截图 17） |
| 目录 scrollspy / 浮现 | 滚动 | 高亮与浮现正常（reduced-motion 下禁用） |

## 三、截图清单（docs/screenshots/）

| 文件 | 内容 |
|---|---|
| 01-home-desktop-top.png | 首页首屏·桌面（竖排标题、时代盘入口） |
| 02-home-mobile-top.png | 首页首屏·移动 |
| 11-home-desktop-full.png | 首页整页·桌面 |
| 12-states-map-mid.png | 七雄页·前300 中期示意地图（选项卡交互后） |
| 13-timeline-filter.png | 编年页·筛选「变法」后 |
| 14-changping-desktop.png | 长平页·桌面 |
| 15-states-mobile.png | 七雄页·移动 |
| 16-timeline-mobile.png | 编年页·移动 |
| 17-index-mobile-nav.png | 首页·移动抽屉导航展开 |
| 18-ritual-coins.png | 礼与财页·货币图组 |
| 19-home-mobile-dial.png | 首页·移动时代盘（筹码、读数、局势卡） |

## 四、Lighthouse（performance / accessibility / best-practices / seo）

### 第一轮（迭代前）
| 页面 | perf | a11y | bp | seo |
|---|---|---|---|---|
| index·mobile | 100 | 92 | 96 | 100 |
| index·desktop | 99 | 92 | 96 | 100 |
| states·mobile | 100 | 87 | 96 | 100 |

主要失败项：
- `label-content-name-mismatch`：时代盘刻度钮 aria-label 与可见文本不一致；
- `target-size`：滑块与刻度钮触控尺寸/间距不足；
- `aria-allowed-attr` / `aria-required-children`：选项卡缺 role=tab/tabpanel；
- `link-in-text-block`：行内链接仅靠颜色区分；
- `errors-in-console`：favicon 404。

### 修复（迭代一轮）
1. 刻度钮改为装饰性 tick（aria-hidden）＋新增 8 枚「跳转筹码」按钮（≥38px 触控、可见文本即 accessible name）；
2. 滑块高度 44px；
3. states 页选项卡补 `role="tab"` / `role="tabpanel"`；
4. 行内链接加下划线（不依赖颜色）；
5. 全站补内联 SVG favicon，消除 404；
6. 红底白字元素（印章、章节号、选中选项卡、skip 链接）改用深朱砂 `#A83A22` 以满足对比度；
7. **顺带修复功能 bug**：时代盘滑块值域与读数映射不一致（滑块位置与年份读数脱节），已修并重测。

### 第二轮（迭代后）
| 页面 | perf | a11y | bp | seo |
|---|---|---|---|---|
| index·mobile | 100 | **100** | **100** | 100 |
| index·desktop | 100 | **100** | **100** | 100 |
| states·mobile | 99 | **100** | **100** | 100 |

剩余未满分项为数值型性能洞察（states 页 FCP/TBT：三幅内联 SVG 的解析成本；index 页
network-dependency-tree 洞察），不影响类别得分；如后续优化，可将后两个地图面板改为惰性渲染。

## 五、结论

- 布局：桌面/移动双端 12 页零溢出、零控制台错误。
- 交互：时代盘、编年筛选、地图选项卡、抽屉导航均验证通过。
- 审计：一轮迭代后 accessibility 87–92 → 100，best-practices 96 → 100，性能 99–100，SEO 100。
