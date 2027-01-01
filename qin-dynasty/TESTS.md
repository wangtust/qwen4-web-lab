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

> 轮次口径说明：本表「基线/二轮/三轮/终轮」指 **Lighthouse 性能测试的迭代次数**，
> 与巡检/优化轮次编号、优化流水线轮次均无关（三套编号的对照见 SOURCES.md 第七节末「轮次编号对照」）。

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
- 里耶秦简配图：博物馆外观 +「九九表」简（均 CC BY 4.0，Ddayzzz）。Commons 图页对「九九表」简注「可能记载着
  九九乘法表」；该简为乘法口诀表实物一事，已据新华社每日电讯等权威报道核实（见 SOURCES.md 第五节），
  图注措辞不受影响。错金银乐府钟、四角坪遗址仍无开放许可图片，前者以引证呈现（terracotta.html）。
- 互动地图为教学示意（页面显式标注），非精确历史底图。
- headless Lighthouse 的 FCP 在个别轮次出现环境性 stall；已用对照实验与真实浏览器指标澄清，终轮双端满分。

## 7. 第二轮巡检（2026-12，优化专员 · 流水线第 1 轮）

**资源与结构自检**
- `python3 -m http.server 8103` 临时起服：11 页 + CSS/JS 全部 HTTP 200；脚本扫描全部 HTML 的
  本地 href/src 引用，`missing: NONE`；无重复 id。验证后服务器已关闭。

**史实核查（逐条交叉验证，来源见 SOURCES.md 第五节）**
- 修正：emperor.html「一个 invented 的名号」中英混入；成蟜之叛表述（「击赵，反，死屯留」）；
  扶苏/蒙恬死事细节（《李斯列传》《蒙恬列传》）；胡亥之死（阎乐逼宫、自杀）；子婴身份两说；
  unification.html 韩建立国年代（前403册侯/前375灭郑）；system.html 冯去疾职掌（右丞相，非御史大夫）；
  三十六郡表注（三十五郡＋内史）；郡数诸说（删「四十八、五十四」无据之说）；
  terracotta.html「70万刑徒」说明（《本纪》确有「天下徒送诣七十馀万人」，改引其文并存疑）；
  standards.html 删「1981年」实测年份（出处不显）；infrastructure.html 灵渠陡门年代（唐宋始见记载）
  与秦直道路床宽度（据陕西/甘肃文物部门口径）；uprising.html「斩木为兵」出处（《过秦论》）；
  archaeology.html 里耶简年代下限（二世二年·前208）与简数；index.html「36→48郡」改「36→40余郡」；
  README 色彩令牌笔误（#c9a25c→#c39a5e、删除 --patina 残句）。
- 复核无误而保留：徐广注「沙丘去长安二千余里」「年五十」；「安车第一」朱书（人民日报院方文章）；
  商鞅方升尺寸容积（上博）；俑均身高1.8米（陕西日报）；陈胜下城父之死、王凡六月（《陈涉世家》）。

**内容深化（全部新证均经双源以上核实）**
- reform.html 新增「五、军功爵：二十等爵的骨架」（《境内》赏格、二十等爵表、定型过程考辨、里耶简爵名）。
- uprising.html 新增「二、沙丘之后：二世、赵高与崩溃的朝廷」（《李斯列传》《本纪》互校，
  指鹿为马、李斯之死、公子诛杀两篇异文并记），后续各节顺延编号。
- emperor.html 沙丘节扩写：赵高身世与动机、扶苏蒙恬死事、新增「沙丘之变：一桩悬案」注
  （《赵正书》、兔子山文告、诸家讨论）；巡行与刻石表述精确化（秦七刻石、之罘射大鱼系五巡）。
- archaeology.html 时间轴新增三条（一号坑第三次发掘、礼县四角坪、二号坑高级军吏俑），
  里耶简条目扩写，「秦故地要览」增四角坪行。
- terracotta.html 增绿面跪射俑（1999）、《本纪》陵墓营建引文；standards.html 增方升「重泉/临」流转；
  infrastructure.html 灵渠增史禄、三大水利工程、2018世界灌溉工程遗产。

## 8. 第三轮优化自检（2026-12，优化专员 · 流水线第 2 轮）

**环境**：本环境无 Chromium/Playwright（缺 libnspr4），未做浏览器实测；以下为静态校验 + HTTP 自检。

**静态检查（全部通过）**
- `python3 scripts/scan_defects.py`：ALL-CLEAN（0 条标记；本轮编辑中曾误入 3 处英文残词，均已即时清除）。
- 11 页标签平衡自检（自定义脚本，含隐式闭合容差）：全部 OK。
- 内链/锚点校验：全部 href/src 落盘存在；新锚点 id（shaqiu、shaqiu-zhi-hou、tuzishan、tl-chu、
  tl-tongyi、tl-wan、tl-shaqiu、tl-fajue）均存在，跨页锚点（emperor.html#shaqiu 等）可解析。
- `node --check assets/js/main.js`：通过；`python3 -m py_compile scripts/fetch_images2.py`：通过。
- HTTP 自检：`python3 -m http.server 8103` 临时起服，11 页 + CSS/JS + 新增 4 图 + 激活 2 图全部 200；用后已停服。

**图像增补（4 张新图，许可逐张登记 SOURCES.md 第三节）**
- `scripts/fetch_images2.py`（新增）：import 复用 fetch_images.py 的 api/info_of/许可过滤
  （Public domain/CC0/CC BY/CC BY-SA、宽≥600），只追加不覆盖 data/images.json 既有 13 条。
- 新增：stone/shijia.jpg（CC0，Gary Todd）、stone/shizhou.jpg（CC0，Gary Lee Todd）、
  terracotta/acrobat.jpg（CC0，Gary Todd）、bamboo/jiujiu.jpg（CC BY 4.0，Ddayzzz）；images.json 13→17 条。
- 同时激活两张此前未上页面的既有图：bamboo/liye.jpg、bamboo/shuihudi.jpg。
- 本环境无 ImageMagick：保留 Commons 1920px 缩略图（单张 0.5—1.3MB），未做二次压缩。

**互动与结构**
- system.html：新增「秦—汉九卿名称对照 / 改称沿革」选项卡（复用 data-tabs 与既有 JS，无新交互代码）。
- archaeology.html：新增「按时代跳转」锚点 4 枚 + .tl-jump 样式（本轮唯一新增 CSS）+
  .tl-item scroll-margin-top 防顶栏遮挡；main.js 增 8 行：点跳转锚点先恢复「全部」筛选，确保目标可见。
- 卡片组复用既有 .card/.accent/.note/.grid.c2 组件：unification.html 长平坑杀数 4 卡、
  emperor.html 坑儒对象 4 卡；无新组件。
- 交叉链接闭环：emperor.html#shaqiu ↔ uprising.html#shaqiu-zhi-hou ↔ archaeology.html#tuzishan
  （沙丘条目、兔子山条目、悬案注、考古回声注四处互链）。

**内容新增（来源见 SOURCES.md 第六节）**
- system.html 九卿对照表 9 行（奉常→太常…治粟内史→大司农），改称系年逐条照录《汉书·百官公卿表》；
  治粟内史改称《史记》《汉书》差一年之处注明从《表》。
- terracotta.html 新增「三、三坑之外：俑坑家族的『新成员』」节（K9801/K9901/K0006），原三/四/五节顺延为四/五/六；
  青铜节末增错金银乐府钟段（1976年飤官遗址出土、订正《汉书·礼乐志》、1986被盗1998追回）。
- unification.html「长平坑杀数」诸说并陈 4 卡 + 本文立场段；emperor.html「坑儒对象」诸说并陈 4 卡 + 读法注。
- **径正**：emperor.html 原「后世学者（如钱穆、余英时）各有辩难」——二人对坑儒对象的具体论断未能核实
  （钱穆可考之疑在长平数字），已改为只列核实过的学者（顾颉刚、李开元、辛德勇、朱彝尊等）。
- archaeology.html 兔子山条目扩写（增「秦二世元年文告」木牍与沙丘悬案互链）；沙丘条目增两卷互链。

## 9. 第四轮优化自检（2026-12，优化专员 · 流水线第 3 轮）

**环境（本轮起具备浏览器实测条件）**
- playwright-core（/tmp/opencode/node_modules，多路径回退）+ chromium headless shell 1260
  （~/.cache/ms-playwright），LD_LIBRARY_PATH 指向 /tmp/opencode/shot/libs（补 libnspr4 等）。
- 第 2 轮「本环境无浏览器、仅静态校验」的限制本轮已消除。

**浏览器级回归（新增 scripts/browser-regression.cjs，入库供后续轮次复跑）**
- 桌面 1280×900 + 移动 390×844 双视口遍历全部 11 页；两视口均 reducedMotion:"reduce"
  （与全站 prefers-reduced-motion 约定一致，锚点跳转 scroll-behavior:auto，断言全部确定性）。
- **结果：135 断言全部通过**（通过 135 / 失败 0）。要点：
  - 控制台/页面错误 0；11 页双端无横向溢出（scrollWidth−clientWidth ≤1px）；站内锚点全部可解析。
  - 期望计数独立解析（源码正则 + images.json，不与渲染值互证）：时间轴 23 条（传世9/考古10/互勘4）、
    跳转锚点 4 枚、图片 17 张。
  - system.html：九卿选项卡切换（面板显隐 + aria-selected 转移）、九卿表 9 行、三十六郡表 36 格、
    组织图节点 tabindex、**新增省区筛选**（20 chips、河北5郡/内蒙古10郡/山东6郡高亮计数与置灰、
    aria-pressed 同步、复位清空、移动端可用）。
  - archaeology.html：**「按时代跳转」在筛选非「全部」时的自动恢复实测通过**（第 2 轮 JS 新增逻辑，
    jiao/kao/chuan 三种筛选下分别点击跳转锚点，均恢复「全部」且目标滚入视口）；
    筛选四档计数与源码解析一致；**修复验证**：筛选按钮 aria-pressed 激活态此前无 CSS（只匹配
    aria-selected），本轮补样式后断言激活/未激活背景色可区分。
  - unification.html：地图初始前230、逐年推进前229（李牧之死）、事件日志 10 条、点击赵国侧栏切换、
    长平「诸说并陈」4 卡；emperor/uprising：沙丘三角锚点互链、坑儒 4 卡。
  - standards.html：换算器切维度→单位组刷新（铢/两/斤）→ 24 铢→1 两（一两=二十四铢）。
  - terracotta.html：全部图片懒加载后 naturalWidth>0；石甲/石胄 2:3 竖图渲染实测——
    **桌面双列 391×585/张，移动单列 342×512**；第 2 轮担忧的「plate-row 内高约 800px」未出现
    （CSS width:100% 按列宽等比缩放，双端图高均 ≤585px），截图存档供目验复核。
  - 移动端：导航抽屉开合（aria-expanded + 文案切换）、三十六郡宽表 .tbl-wrap 内部横滚可动、
    逐页滚动触发懒加载全部图片通过。
  - 首页 skip-link：Tab 首聚焦即中且滑入可见（left≥0）。注：headless shell 中程序化 focus 后
    :focus 计算样式需等下一帧刷新（真实浏览器同步重排，非产品缺陷），故断言用真实 Tab 路径。
  - 键盘焦点样式复查（第 2 轮建议 5）：`.tl-jump` 跳转锚点与省区 chip 聚焦均有可见 outline
    （全局 `:focus-visible` 规则，outline≥2px solid）。
- 截图 12 张存 docs/shots/（r3-*.png：index/system-tabs/system-prov/archaeology-jump/
  terracotta-plates/unification-debate/unification-map/emperor-shaqiu 桌面端 + index-nav/
  system/archaeology/terracotta 移动端）。
- 测试服端口 8117，用毕即停；无残留进程。

**图片压缩（第 2 轮遗留 2）**
- 4 张新图（shijia/shizhou/acrobat/jiujiu）PIL 重压缩：最长边 1200px、JPEG q78、渐进、optimize；
  合计 3707KB → 584KB（−84%）；PSNR 原尺寸 32.3—42.2dB、按页面显示宽度（~500px）复核 34.4—38.8dB。
  压缩前原图备份于 /tmp/opencode/qin-orig/（仓库外）。data/images.json 四条 bytes 已同步。

**新增与修复（前端）**
- system.html：三十六郡表「按今省区筛选/高亮」——20 枚 chips + 36 格 data-prov 标签 +
  计数 aria-live + 写意示意注记；main.js 增 22 行；style.css 增 .prov-* 样式。
- 全站 11 页：skip-link「跳到主要内容」（<body> 后首元素 + main#main）+ .skip-link 聚焦样式。
- style.css：.tab-btn[aria-pressed="true"] 激活态（修复考古页筛选无视觉反馈）。

**静态检查**
- `python3 scripts/scan_defects.py`：0 条标记。
- **径正**：SOURCES.md 图片说明原称「第二轮优化增补的 4 张」——按同文第六节标题（「第三轮优化来源
  （优化流水线第 2 轮）」）应为第三轮优化（流水线第 2 轮）所增，已改并双编号标注。

**轮次口径统一（第 2 轮遗留 5）**
- 自本轮起文档标题一律双编号（「第四轮优化自检（流水线第 3 轮）」）；TESTS §3 Lighthouse 表加
  「性能测试迭代次数」口径说明；对照表存 SOURCES.md 第七节末。历史章节标题保留原题、加括注。

## 10. 第五轮优化自检（2026-12，优化专员 · 流水线第 4 轮）

**本轮主线**：standards.html 新增「秦权量铭文赏析」三选项卡（r3 建议 1 主线）；
组织图 tooltip 触屏可达改造 + 省区筛选 aria-describedby（r3 建议 5）。

**浏览器级回归（scripts/browser-regression.cjs 复跑 + 扩断言）**
- 环境同第 3 轮（playwright-core + chromium headless shell 1260 + LD_LIBRARY_PATH）；
  测试端口按本轮派单改用 **8104**（脚本 PORT 常量已改，头注注明 8102/8084 勿占）；
  输出重定向 /tmp/reg4-qin.log 后 tail 复核（不接 head，防 SIGPIPE 破坏 finally 清理）。
- **结果：156 断言全部通过（通过 156 / 失败 0）= 135 基线 + 21 条第 4 轮新增**。
- 第 4 轮新增断言（以 r3 省区筛选「四联验证」为模板扩展）：
  - standards 桌面（12 条）：选项卡 3 枚；默认面板显隐；逐帖切换「仅目标面板可见 +
    aria-selected 唯一转移」双联验证；三帖内容按**面板作用域**校验（诏刻帖含四十字诏文
    关键句 + 隗状/王绾校勘 + 「临」字两说；格式帖含六例收藏单位 + 二世诏 + 吴/齐评述 +
    藏品表 6 行；十八年铭帖含释文关键句 + 重泉 + 率/遣异文 + 丘光明）；切回复原。
  - standards 移动（3 条）：选项卡切换可用；格式帖藏品表在 .tbl-wrap 内（窄屏 overflow-x
    auto）且 scrollLeft 实际可动。
  - system 桌面（6 条）：省区筛选 aria-describedby 指向存在的注记（含「写意示意」）；
    组织图 tooltip 点按展开（.tip-open + opacity=1）→ 点按他节点展开态移动 → 再点收起 →
    Enter 键展开（键盘路径）。reduced-motion 下过渡 0.01ms，读数确定。
- 新增截图 2 张存 docs/shots/：r4-standards-inscriptions-desktop.png /
  r4-standards-inscriptions-mobile.png（登记于第 5 节截图清单口径，本轮以 r4- 前缀）。
- 清场核验：ps 复核无残留 http/chrome 进程（不用 pgrep -f，防自匹配——spring-autumn r4 教训）；
  ss 确认 8104/8117 已释放。

**新增内容（前端/内容）**
- standards.html：新增「四、秦权量铭文赏析（点击对照）」节（原四/五/六节顺延为五/六/七；
  站内无指向本页内锚点的链接，重编号无破坏——grep 全库核验）；三帖释文与藏品信息全部
  核实自博物馆官网/图录与多篇独立来源（逐条见 SOURCES.md 第八节）；本卷史源清单同步扩充。
  「临」之地望两说矛盾（陕西大荔东 vs 河北临城）、二世诏「始皇/始皇帝」一字出入均并列注明。
- system.html：省区筛选 aria-describedby="prov-note" 指向注记段（注记段加 id）。
- main.js：组织图节点 tooltip 点按/Enter 切换（.tip-open；互斥展开）；
  style.css：.org-node.tip-open .tip 显隐、cursor:pointer、.src-note 注记样式。

**未采项（宁缺毋滥）**
- 派单所提「上林／欧浴铜权」释文核不到来源，未写入页面（仅做格式说明与已核实藏品示例）。
- r3 建议 2 地图升级未做（都邑今地坐标未核实、图集版权未解决）。
- Lighthouse 本机仍无环境，登记从缺（沿 r3 遗留 1）。

## 11. 第六轮优化自检（2027-01，优化专员 · 流水线第 5 轮）

**主题**：r4 建议 1 主线——rise 页「都邑迁徙 · 点亮五百年」互动（六站选项卡＋SVG 路线图联动点亮）；
回归基线 156→**179**。前会话（同轮）于核实阶段流死、未落任何改动；本会话重启后从头执行，
核实与落笔并行（首笔源文件改动先行，坐标核实同块并行完成）。

**改动**：
- pages/rise.html：新增「都邑迁徙 · 点亮五百年」节（#capitals）——六站选项卡（秦亭／汧渭／始国／雍／
  栎阳／咸阳）＋SVG 路线图（.cap-route，五站）＋逐站面板（都邑／今地／要点／意义，《秦本纪》引文两段）；
  meta description 与本卷史源清单同步扩充。**雍为新增节点**：正文原仅「汧渭→栎阳」脉络，
  补秦德公前677 迁雍—前383 一段（秦都定都时间最久、十九位国君、秦公一号大墓）。
- assets/js/main.js：＋约 14 行「路线图随选项卡点亮」联动（.cap-route；class 切换、无动画）。
- assets/css/style.css：.cap-panel／.cap-route／.cap-stop 样式（末段，注轮次）。
- scripts/browser-regression.cjs：基线 156→179（＋23）；PORT 8104→8101（第 5 轮派单指定）；
  头注覆盖清单同步。
- SOURCES.md：新增第九节（逐站来源＋矛盾并陈＋核不到登记）。README.md：rise／SOURCES／main.js 三行描述更新。

**核实纪律（先核后写）**：
- 雍（北大考古＋维基两条＋腾讯新闻）、栎阳（维基专门条目＋新华网＋澎湃＋文汇＋百度百科）、
  咸阳（百度百科＋文物网＋维基＋陕西省地情网＋新浪）均两个以上独立来源。
- 矛盾并陈／不采：栎阳今地（阎良区 vs 维基「秦国」条「临潼区北」）、栎阳为都年数（25/33/34 年）、
  雍为都年数（294 年 vs 维基「雍城」条 255 年说）、咸阳迁都年（前350 十二年说 vs 百度「前349 十三年」说）
  ——四组矛盾一律不采争议值，页面只用多源支持说或留白。
- 核不到留白：平阳今地、汧渭具体城址、中间站点（「九都八迁」类说）——节末 src-note 明示。
- r4 建议 2 地图升级两条件（坐标逐一核实＋版权表述）仍不齐：今地核实部分本轮已完成（SOURCES 第九节），
  版权表述未解决——继续登记不做。

**回归**：179 断言全绿（桌面 1280×900＋移动 390×844，reducedMotion:"reduce"；
新增 23＝桌面 21〔选项卡计数／默认显隐／路线图初态／四站切换三联〔显隐＋aria＋点亮〕／
各帖内容面板作用域／回切复原〕＋移动 2〔切换／点亮〕）；首跑即全绿。
输出重定向 /tmp/reg5-qin.log 后 tail 复核（未接 head）；测毕 ps/ss 复核：无残留进程、8101/8104 释放、
8102（pid 1404677）/8084 外部服务未动。截图 r5-rise-capitals-{desktop,mobile}.png ×2 存 docs/shots/。
Lighthouse：本机仍无 CLI，登记从缺（沿 r3/r4 遗留）。

**已知限制（登记）**：移动端 .cap-route SVG 文字随视口缩约 0.6 倍（名可辨、年号偏小）——
写意示意图，信息主体在选项卡面板；如后续升级可加窄屏字号档。

## 12. 第七轮优化自检（2027-01，优化专员 · 流水线第 6 轮）

**改动**：infrastructure.html 新增「线路点亮 · 帝国的五条干线」节（#routes）：五干线选项卡
（复用 data-tabs）＋完全自绘 SVG 示意图（.inf-net，复用 .cap-route 点亮机制，main.js 零新增）
＋逐线面板（史实全部承正文既有核实内容，零新增史实）；main.js 全站选项卡键盘导航
（←/→/↑/↓ 含首尾环绕、Home/End、roving tabindex；WAI-ARIA APG）；style.css 末段
.inf-net 样式＋窄屏字号档（≤640px）；README/SOURCES 同步。

**核实纪律**：本轮零新增史实——五线端点/里数/考古材料均承正文已核内容；示意图版权口径
「完全自绘写意、不转绘已刊行地图集」三处明示（SOURCES 第十节）；都江堰非路线不入图、
灵渠兴工年代诸说从正文主线——取舍理由均留档。

**回归**：179→**209** 断言全绿（桌面 1280×900＋移动 390×844，reducedMotion:"reduce"；
PORT 8103〔派单指定〕）。新增 30＝桌面 27〔键盘导航 6〔roving tabindex／→／←／End／Home／
首站←环绕末站〕＋infrastructure 21〔计数从源码独立解析／默认显隐／初态点亮／四线切换三联
〔显隐＋aria＋点亮〕／五帖内容面板作用域／回切复原〕〕＋移动 3〔窄屏字号档／切换／点亮〕。
旧断言语义全保留（179 基线未删未改）。输出重定向 /tmp/reg6-qin.log 后 tail 复核（未接 head）；
测毕 ps/ss 复核：无残留进程、8103 释放、8102（pid 1404677）/8084 外部服务未动。
截图 r6-infrastructure-routes-{desktop,mobile}.png ×2 存 docs/shots/（桌面为长城点亮态、
移动为灵渠点亮态，目验无标签重叠、无溢出）。Lighthouse：本机仍无 CLI，登记从缺（沿 r3—r5）。

**已知限制（登记）**：①rise 页 .cap-route 移动端文字偏小未动（本轮字号档仅施于 .inf-net，
避免扰动 r5 已验收布局）；②示意图写意、非按比例，端点位置关系依大势（figcaption 明示）；
③unification 地图升级与秦都邑坐标小地图继续登记不做（SOURCES 第十节）。
