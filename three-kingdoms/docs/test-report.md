# 测试报告

环境：macOS · Chromium（Playwright MCP 1.66 内置）· Lighthouse 12 · 本地服务 `python3 -m http.server 8123`。
日期：2026-12-23 ／ 24。

## 一、功能与质量巡检（逐页）

| 页面 | 横向溢出 | 控制台错误 | 坏图 | 交互抽检 |
|---|---|---|---|---|
| index | 无（1440/390） | 0 | 0 | 八门链接、势力条、reveal 显现 |
| timeline | 无 | 0 | 0 | 五类筛选切换、分期带渲染（58 事） |
| map | 无 | 0 | 0 | 11 切片切换、219/280 着色、自动推演按钮、悬停州名 |
| battles | 无 | 0 | 0 | 三役标签切换、阶段前后翻页、箭头动画 |
| characters | 无 | 0 | 0 | 关系网 20 节点 26 边、拖拽、邻接高亮、类型筛选、人名跳转 |
| system | 无 | 0 | 0 | 目录锚点、户口表、图像 |
| yanyi | 无 | 0 | 0 | 十一事三栏渲染、筛选？（无筛选，纯展示） |
| sources | 无 | 0 | 0 | 四证图像、版权面板 |

移动端（390×844）另检：index / timeline / map / characters / battles 均无横向溢出；
汉堡目录展开收起正常；舆图与关系网在窄屏下改为纵向堆叠。

## 二、截图清单（screenshots/）

- 桌面全页：desktop-index / -timeline / -map / -map-219 / -battles / -characters / -characters-net / -system / -yanyi / -sources
- 移动全页：mobile-index / -timeline / -map / -characters / -battles

## 三、Lighthouse（performance / accessibility / best-practices）

| 页面 | 轮次 | perf | a11y | bp |
|---|---|---|---|---|
| index | 首轮 | 100 | 93 | 100 |
| timeline | 首轮 | 100 | 90 | 100 |
| index | 迭代后 | 100 | 100 | 96 |
| timeline | 迭代后 | 100 | 100 | 100 |

迭代所修：`.gate .no` 与页脚 `.legal` 对比度（提至 ≥4.5:1）；页脚 h4→h3 消除标题跳级；
图像补 width/height；内文链接加下划线（link-in-text-block）。

迭代后余留 best-practices 提示（非缺陷性）：
- `uses-long-cache-ttl`、`cache-insight`：python http.server 不发缓存头；部署到静态托管即消。
- `uses-text-compression`：同上，服务器未启用 gzip。
- `unminified-css` / `unused-css-rules`：无构建策略的取舍；CSS 单文件约 24KB，收益有限。
- `modern-image-formats`：为兼容离线与旧内核保留 JPEG。

## 四、已知限制

1. 舆图为写意示意（页内与图注均已声明），非精确历史边界；州界参照两汉十三州部之意。
2. 《洛神赋图》仅得摹本局部；走马楼吴简图未获开放许可，以文字替代。
3. 人口、兵力诸数取通说并注“通说／约”，降籍数字依《蜀记》《晋阳秋》原文。
4. 关系网为学习用简化模型（21 人、26 边），非完整人物谱系。
