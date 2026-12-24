# 测试结果 · TESTING

测试环境：macOS · Chrome（Playwright MCP headless）· 本地服务 `python3 -m http.server 8791`
测试日期：2026-12-24

## 一、Lighthouse 审计（桌面 preset，headless Chrome）

| 页面 | 性能 | 可访问性 | 最佳实践 | SEO |
|---|---|---|---|---|
| 首页 index.html（首审） | 95 | 94 | 100 | 100 |
| 首页 index.html（迭代后） | 95 | **100** | **100** | 100 |
| 运河 canal.html（首审） | 96 | 99 | 96 | 100 |
| 运河 canal.html（迭代后） | 95 | **100** | **100** | 100 |

完整 JSON：`docs/lighthouse-index.json`、`docs/lighthouse-canal.json`。

**迭代修复清单（第一轮 → 第二轮）：**
1. `color-contrast`：页脚/弱文字对比不足 → `--muted` 加深至 `#4e5c63`、`--faint` 至 `#556066`、`--ochre` 至 `#8a6a28`；
2. `heading-order`：卡片/小传/步骤的 h4 跳级 → 统一 h2→h3 层级，页脚 h5→h4→h3 归位；
3. `label-content-name-mismatch`：brand 链接与导航按钮的 aria-label 与可见文本不符 → 移除冗余 aria-label；SVG 运河段去除与可见文本不一致的 aria-label（以内容命名）；
4. `unsized-images`：17 幅 `<img>` 注入实测 `width/height`（magick identify），并加全局 `img{height:auto}` 消除属性高度提示造成的比例失真（`image-aspect-ratio`）；
5. `favicon.ico` 404 → 内联 SVG 数据 URI 图标（朱砂「隋」印）。

## 二、Playwright 功能测试

**桌面 1440×900 / 移动 390×844：**

| 检查项 | 结果 |
|---|---|
| 11 页加载 | 全部 200，无控制台错误（favicon 修复后 0 错误） |
| 横向溢出 | 桌面/移动均 `scrollWidth == innerWidth`（1440/390），无文档级溢出 |
| 资源加载 | 17 幅图片全部 200；无 4xx/5xx（favicon 修复后） |
| 运河图点击 | 点击「永济渠」→ 面板标题更新为永济渠、渠段高亮（`.on`）✓ |
| 后世线叠加 | 点击「叠加：元明清京杭直线」→ 虚线层显示/隐藏 ✓ |
| 编年筛选 | 「工程营建」过滤：37 条 → 6 条 ✓；恢复「全部」✓ |
| 三省六部流程 | 点击「门下省」→ 详情框更新为门下省职能 ✓ |
| 两帝对比 | 点击「待民之力」→ 16 个维度块收敛为 2 块（文帝/炀帝各一）✓ |
| 户口图动画 | 滚动触发后 7 根柱高度就位（164/226/251/260/251/52/63）✓ |
| 移动抽屉导航 | 「目录」→ open=true、按钮文案变「关闭」→ 再点关闭 ✓ |
| 键盘可访问 | 运河段 `tabindex=0 role=button`，Enter/Space 触发 ✓ |

## 三、截图位置

`docs/screenshots/`（15 幅）：

- 桌面（1440×900）：`sui-d-home.png` `sui-d-timeline.png` `sui-d-unification.png`
  `sui-d-politics.png` `sui-d-economy.png` `sui-d-canal.png` `sui-d-military.png`
  `sui-d-culture.png` `sui-d-figures.png` `sui-d-fall.png` `sui-d-sources.png`
- 移动（390×844）：`sui-m-home.png` `sui-m-canal.png` `sui-m-timeline.png` `sui-m-figures.png`

## 四、视觉复核记录

- 首屏标题断行过碎 → 改为三行排式「隋史·/三十八年，/制度千年」；
- 首屏写意图误绘「大兴—洛阳直连」（史无此渠）→ 改为大兴城西「广通渠」短段、
  涿郡移至洛阳东北（符合地理）；
- 移动端首屏复核：统计牌双列、抽屉按钮、地图方向均正常。
