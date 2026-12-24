# 测试记录（TESTS）

环境：macOS（Apple Silicon）· Chrome（Playwright MCP 与 Lighthouse 12.8 共用）·
预览服务器 `python3 -m http.server`（ThreadingHTTPServer，127.0.0.1:8765）·
截图存于 `docs/shots/`，Lighthouse 报告存于 `docs/lh-*.json`。

## 1. 全站冒烟（Playwright MCP）

| 项 | 桌面 1440×900 | 移动 390×844 |
|---|---|---|
| 11 页横向溢出（scrollWidth−clientWidth） | 全部 0 | 全部 0（system 页曾溢出 42px，修复后 0） |
| 控制台 error | 0 | 0 |
| 图片加载 | 13/13 URL 均 200（curl 复核；lazy 图首屏外未计） | 同 |
| 内链/资源引用 | `broken refs: NONE`（脚本校验全部 href/src 落盘存在） | 同 |

## 2. 交互测试（逐项实测）

| 组件 | 操作 | 结果 |
|---|---|---|
| 统一地图 | 连点"后一年"×5 | 前225年，侧栏"是年灭魏·秦王政22年"，大事记同步高亮 ✔ |
| 统一地图 | 连点×8（至前222） | 韩/赵/魏/燕灰沉、齐/楚存色（修复判定方向 bug 后正确）✔ |
| 统一地图 | 点击 #poly-han | 侧栏切换为"韩国"小传 ✔ |
| 统一地图 | 播放按钮 | 1.6s/年自动推进，可暂停/重置 ✔（代码路径与手动一致） |
| 统一地图 | 键盘 focus 多边形 | `document.activeElement.id === "poly-qin"` ✔ |
| 考古时间轴 | 筛选 考古/传世/全部 | 20 条中 kao=7、chuan=9、all=20（两证=4）✔ |
| 制度页 | 选项卡"秦代郡县" | tab-jun 显示、tab-feng 隐藏 ✔ |
| 变法页 | 手风琴第二条 | 展开且多条并存（data-single="false" 设计）✔ |
| 度量衡换算器 | 2斤→斤 / 斤→两 / 5升→斗 | "2 斤 ≈ 500 克" / "32 两 ≈ 500 克" / "0.5 斗 ≈ 1,011 毫升" ✔ |
| 组织图 | hover 节点 | tooltip opacity 0→1 ✔；移动端 tooltip 不再撑破视口 ✔ |
| 移动抽屉 | 点击"目录" | 11 个链接展开/收起 ✔（截图 mobile-index-nav.png） |
| 入场动画 | prefers-reduced-motion | CSS 降级为无动画；IO 缺失时直接显示 ✔ |

## 3. Lighthouse 迭代（桌面 + 移动）

| 轮次 | 性能 | 可访问 | 最佳实践 | 备注 |
|---|---|---|---|---|
| 基线 | 55 | 92 | 96 | FCP 20.6s（headless 伪影，见下）；a11y：对比度、标题跳级、label、链接下划线 |
| 二轮 | 95 | 95 | 96 | 对比度令牌提亮（--silk-faint→#9a9078）、标题层级重排（h1→h2→h3）、正文链接加下划线 |
| 三轮 | 55 | 100 | 100 | a11y/bp 满分；FCP 仍现 20.6s——对照实验定位 |
| 对照实验 | — | — | — | 空白页 0.6s；仅字体 0.6s；CSS+JS 1.1s；字体+CSS 3.7s →  stall 与 headless 光栅化相关（backdrop-filter＋字体切换叠加），非站点缺陷（真实浏览器 DCL 114ms / load 530ms） |
| 终轮 | **100** | **100** | **100** | 措施：移除顶栏 backdrop-filter、降低 hero text-shadow、字体 CSS 非阻塞（media=print+onload）+ preload、资源加 ?v=2；FCP 1.1s、TBT 0 |
| 终轮·移动 | **100** | **100** | **100** | form-factor=mobile 同配置 |

## 4. 测试中发现并修复的缺陷

1. **地图灭国判定方向反了**（`fall <= year` → `fall >= year`）：公元前纪年越大越早，首测发现前225年时韩赵仍"存活"。
2. **SVG 黄河曲流打结**：贝塞尔控制点回折产生线结；重绘曲流并整体东移赵境避让。
3. **组织图 tooltip 移动端溢出 42px**：改为移动端 static 定位、随 .org 全宽。
4. **换算器缺 `data-conv-b` 选择器** → JS 空指针、换算器瘫痪；补标记并加 `if (!dimSel||…) return` 守卫；
   另修复 `dim.mod` 误作单位名/函数源码的输出 bug（重写为 `fmt()` + unitMod）。
5. **Chrome 启发式缓存执行旧 JS**：测试输出与磁盘代码不一致；资源引用加版本串 `?v=2` 解决。
6. **Commons API 429 限流**：退避重试 + 搜索失败时改 `categorymembers`；标题需归一化 `File:` 前缀（首版因此全量误判"许可不合格"）。
7. **ImageMagick `.raw` 扩展名**被误判为 RAW 格式致优化失败：改为直接写 `.jpg` 后原地优化。
8. 生成文本瑕疵约 40 处（占位问号/中英混入/自纠残留）：`scripts/scan_defects.py` 扫描 + 逐处修复，终扫 ALL-CLEAN。

## 5. 截图清单（docs/shots/）

- `final-index-desktop.png` / `final-index-mobile.png`：首页巨幕（玄黑+朱印+竖排引文）
- `final-unification-desktop.png` / `final-unification-mobile.png`：互动地图整页
- `map-initial.png` / `map-year222.png` / `map-year226.png`：地图迭代证据（初始/前222/修复前）
- `final-system-desktop.png`：三公九卿组织图+郡县金字塔
- `final-archaeology-desktop.png`：双证据时间轴
- `final-terracotta-desktop.png`：兵马俑卷图版
- `final-standards-mobile.png` / `final-converter.png`：换算器（修复后）
- `mobile-index-nav.png` / `mobile-unification.png`：移动端抽屉与地图

## 6. 已知限制

- 秦长城无开放许可照片（搜索仅得 PDF/非开放文件），以引证呈现。
- 里耶秦简配图为"里耶秦简博物馆"外观（实物简牍开放许可图未见）。
- 互动地图为教学示意（页面显式标注），非精确历史底图。
- headless Lighthouse 的 FCP 在个别轮次出现环境性 stall；已用对照实验与真实浏览器指标澄清，终轮双端满分。
