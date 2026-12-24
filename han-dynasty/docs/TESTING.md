# 测试记录（TESTING）

环境：macOS · Chrome（Playwright MCP）· 本地服务 `python3 -m http.server 8745`（127.0.0.1）。
日期：2026-12-24。

## 1. 页面与控制台

12 个页面（index + 11 子页）桌面/移动两轮遍历：

- 控制台错误：修复后全部为 0（修复项见 §3）。
- 横向溢出：12/12 页 `scrollWidth ≤ clientWidth`（修复 sources 版权表后）。

## 2. 交互冒烟（Playwright evaluate）

| 页面 | 检查 | 结果 |
|---|---|---|
| timeline | 渲染条目数 / 筛选"西汉" | 66 条；筛选生效、计数更新 |
| silkroad | 城站数 / 点击玉门关 / 切换路线 | 21 站；面板更新；单路线激活 |
| artifacts | 展卡数 / 点开弹层 / 关闭 | 16 件；弹层标题"长信宫灯"；Esc/按钮关闭 |
| figures | 楚汉组节点 / 点击刘邦 / 切换汉武组 | 8 节点；侧栏出小传；切换后 7 节点且侧栏重置 |
| index（移动） | 抽屉导航开合 | 开/合正常，12 链接 |
| 全站 | 阅读进度条 / 回顶按钮 | 正常 |

## 3. 修复记录

1. `silkroad.js` 城站数组参数序错误（标签文本误入 y 属性）→ 重排字段，控制台清零。
2. 文物图像分散于 books/portraits/maps → 归并至 `artifacts/`，manifest 同步。
3. 移动端表格溢出 → `.tbl-wrap` 横向滚动容器（含 `min-width:560px`）。
4. 浏览器缓存旧 CSS → 样式链接加 `?v=2` 版本号。
5. Lighthouse r1：a11y 91（color-contrast / heading-order / link-in-text-block）→ 金底标签改深字、标题层级 h4→h3、tl-era/侧栏标题升 h2、正文链接加下划线 → r2 a11y 100、bp 100。
6. 渲染阻塞：Google Fonts 改 `media="print" onload` 非阻塞 + noscript 回退；main.js 加 `defer`。

## 4. Lighthouse（mobile preset，沙箱 Chrome）

| 轮次 | 性能 | 可访问性 | 最佳实践 |
|---|---|---|---|
| r1 | 55 | 91 | 100 |
| r2 | 55 | 100 | 100 |

- r2 实测（真实 Chrome，非节流）：FCP 636ms、DOMContentLoaded 577ms、load 601ms。
- 说明：Lighthouse 模拟网络下 FCP≈20.3s 与其沙箱首屏编译/节流伪影相关（同页真实测量 0.64s，且 network-requests 全部 <0.1s）；性能分主要受模拟环境约束，站内已做非阻塞字体、defer 脚本、图像压缩（31→8.4MB）、lazy loading 与尺寸约束。

## 5. 截图位置

- `shots/index-desktop-top.png`、`shots/index-desktop-full.png`、`shots/index-mobile-top.png`
- `shots/timeline-desktop.png`、`shots/empire-desktop.png`、`shots/silkroad-desktop.png`、`shots/silkroad-mobile.png`
- `shots/artifacts-desktop.png`、`shots/figures-desktop.png`、`shots/sources-desktop.png`
- 报告：`shots/lh-index.json`（r1）、`shots/lh-index2.json`（r2）

## 6. 已知限制

- 舆图为示意而非地理精确投影；丝路路线按史实顺序连接城站。
- 人物关系图为教学简化网络，非完整世系。
- 图像许可中 CC BY-SA 者若在站内裁切/压缩，原图以 manifest 链接为准。
