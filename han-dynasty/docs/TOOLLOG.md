# 工具使用记录（TOOLLOG）

按时间顺序记录本项目实际使用的工具与用途。原则：检索有界、输出精简、失败换路。

## 1. 阅读与规划
- `read`：读取 `~/.config/opencode/skills/frontend-design/SKILL.md`、`~/.config/opencode/AGENTS.md`；读取同级 `song-dynasty` 站结构（index/pages/assets 组织、README 体例）作为深度参照。
- 规划：先定设计系统（玄漆丹绘三色时代编码），再分子页实现；每页写后即校验乱码/占位符（`grep` 校验脚本化执行多次）。

## 2. 事实核对（websearch / webfetch，共 5 次，均为定向核对）
- 王莽代汉年代与"居摄—假皇帝—即真"序列（维基百科：王莽、王莽改制）。
- 89 年稽落山之战、91 年金微山之战与《封燕然山铭》（百度百科：稽落山之战、窦宪破北匈奴之战）。
- 长信宫灯铭文与归属（维基百科：长信宫灯）。
- 东汉世系细节（维基百科：汉朝君主列表）：核对冲帝刘炳、质帝刘缵、孝殇/孝质等名讳。
- 其余年代、人名以《史记》《汉书》《后汉书》通识为主，存疑处在站内标"或云/传为"。

## 3. 图像获取与优化（shell + python + ImageMagick）
- `scripts/download_assets.py`：维基共享资源搜索 + 下载（首版因 API 限流 429 全败）。
- 换路：改走条目页 `og:image` → `Special:FilePath` 缩略图（`scripts/fetch_from_wiki.py`），30/32 成功。
- 修复脚本 `scripts/fetch_fix.py` 与内联补丁：补光武帝（刘秀）、卫青（其墓）、T 形帛画、规矩镜、苏武、漆棺等；修正"刘庄=汉明帝"误置（改名 mingdi.jpg）。
- 许可：批量 `imageinfo extmetadata` 查询（修复 `html.unescape` 拼写与下划线/空格归一），34 件全部登记 license/author 于 `assets/images/manifest.json`。
- `magick`：全部图像 `-auto-orient -resize 1600x1600\> -strip -quality 82`，31MB → 8.4MB；PNG 内容统一转 JPEG 语义。
- 弃用：汉代瓦当图（许可/代际不可靠），未入站。

## 4. 前端实现
- 无第三方库：原生 HTML/CSS/JS（SVG 舆图与关系网络手绘坐标），故未调用 Context7。
- 未涉及文档格式转换，故未调用 MarkItDown（如需点校本文本可后续补）。
- 写入纪律：长数据文件多次出现生成退化（占位符/自纠文本），均以 python 定向替换修复并 `node --check` / `grep` 校验；最终全部文件零残留。

## 5. 测试（Playwright MCP + Lighthouse）
- 每页桌面 1440×900 与移动 390×844：控制台错误、横向溢出、交互冒烟（见 docs/TESTING.md）。
- 修复：丝路城站标签参数序错误、文物图路径归并、表格移动端溢出（.tbl-wrap）、字体渲染阻塞（media=print 非阻塞）、对比度/标题层级/链接下划线（Lighthouse 第一轮发现）。
- Lighthouse 两轮：r1 perf55/a11y91/bp100 → 修复 → r2 perf55/a11y100/bp100；实测 Chrome FCP 636ms。

## 6. 截图与产物
- `shots/`：index/timeline/empire/silkroad/artifacts/figures/sources 桌面与移动截图；lh-index.json、lh-index2.json。

## 7. 第 2 轮补记：图像获取路径（Commons API 限流的替代方案）
- 背景：`scripts/download_assets.py` 走 Commons API 批量搜索/下载时持续遭遇 429 限流（第 1 轮已记录一次），第 2 轮补 4 图（导引图/马王堆帛书/悬泉置汉简/灵帝像）时再次确认 API 路径不稳（多组 CJK 查询返回空，索引不稳）。
- 替代路径（已验证可行）：
  1. 已知文件名的单件获取：条目页 `og:image` 或 `Special:FilePath/<文件名>?width=1600` 服务端缩略，绕开搜索 API；
  2. 本机无 ImageMagick（`magick`/`convert` 均不可用），以 Python **PIL 12.3** 替代：`Image.open(...).convert("RGB").save(dst, "JPEG", quality=82)`，兼做 PNG→JPEG 语义统一；
  3. 许可核验改单件 `imageinfo`（prop=extmetadata）查询，仍偶发限流时以文件描述页人工核读兜底。
- 教训：CJK 关键词搜索 API 不可靠时，宁走「先定位文件名（站点搜索/条目链接）→ Special:FilePath 直取」的两步法。

## 8. 第 3 轮：浏览器级回归（playwright-core + 缓存 Chromium）
- 环境：`NODE_PATH=/tmp/opencode/node_modules`（playwright-core 实际所在；`/tmp/opencode/shot/node_modules` 无 playwright 包，脚本内做多路径回退）；`LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu`；浏览器 `~/.cache/ms-playwright/chromium_headless_shell-1260`。
- 脚本：`scripts/browser-regression.cjs`（参照 song-dynasty / qing-dynasty / finance-stock-history 同名脚本体例）：自带 8161 端口 http.server，桌面 1280×900 + 移动 390×844 双视口遍历 12 页；断言控制台 0 错误、无横向溢出、关键交互（编年筛选/丝路城站/文物弹层/人物切换/移动导航）、图像懒加载、双向锚点在位；截图存 `shots/`（沿用 `<页名>-<视口>.png` 惯例）。
- 纪律：用后即停（http.server 与 headless 浏览器均由脚本 finally 块强制关闭，无残留进程）。

## 9. 第 4 轮补记：事实核验路径、回归端口与测试加固
- 事实核验（websearch/webfetch 约 10 次，均定向）：《后汉书·党锢列传》全文取自古文岛点校本（m.guwendao.net），「钩党／标榜／甘陵／登龙门／刻石立墠」皆以本文核之；割圆术原文与徽率公式（"於徽术，以五十乘周，一百五十七而一"）取自古文岛《九章算术·卷一》点校本；《伤寒杂病论》自序以通讯国学网／维基文库／河南中医药大学／怀念网四源互核；「医方之宗」尊称经检索证其仅见《史记·扁鹊仓公列传》（指扁鹊），构成对站内旧文的径正（详见 REFERENCES.md 七）。
- 《张家山汉墓竹简》出版信息：百度百科／国学网书评／维基／论文引注等多源一致（整理小组编，文物出版社 2001 年 11 月）。
- 回归端口：按派单 8161→8103（8102 为另一 worktree 常驻、8084 为用户服务，避开）；脚本头注已说明。
- 测试加固教训：「滚到锚点即测 lazy 图」对页面高度与滚动模式（smooth/instant、prefers-reduced-motion）敏感——本轮首跑 127/1 即由此捕获；凡测 lazy 图应「逐图滚入视口 + waitForFunction 等加载」，勿依赖动画时序。
- 并行 websearch 批量请求曾两连败（"Unable to search the web"），改单发即稳；GBK 编码页（11665.com）webfetch 返回乱码不可靠，点校本原文以古文岛为准。

## 10. 第 5 轮补记：核验路径、计数纪律与可选项取舍
- 核验路径（websearch 约 6 次，均定向）：党锢两条目引文以 r4 已核之古文岛《后汉书·党锢列传》点校本为准，另以四库全书本《后汉书》卷一一八（维基文库）核《西域传》「遮阂不得自达」原文、taiyi.me 后汉书卷七核大赦系年（永康元年六月庚申）；普林尼《自然史》「一亿塞斯特斯」段以 Loeb 拉克姆译本拉丁原文（archive.org L370 两种印本）核章节——**osakawire 引作 XII.41 者误，实在卷一二第 84 节**，正文只写「卷一二」以避争议；「赛里斯」译名与 sericum 以百度百科/维基「赛里斯」＋theparnassian 互核，构成对站内「赛尔斯」与派单同误的径正；玻璃铅钡/钠钙之别以人民网科普中国＋中国琉璃网（引安家瑶《考古学报》1984）＋贵州成分分析论文三源互核；尼雅「五星」锦以人民日报「博物视界」（2026-08-07）＋人民网艺术＋维基＋百度百科四源互核。
- 计数纪律径正：派单云「脚本 67/39/8/20 计数断言」，实测脚本原仅硬断言总数 67，分段计数为 DOM 自洽断言（39/8/20 无硬断言）；本轮补分段硬断言 39/8/22 并于头注登记，使纪律名实相符。
- 可选项（派单 3）未做之理由：其一，「system 察举节补党锢与察举关系」之前提（r4 报告§七建议 5 称「REFERENCES.md 七来源可复用」）实测不成立——REFERENCES.md 七并无察举论述，仍需全新核验；其二，「economy 盐铁节补会议各方论点」需重核《盐铁论》原文，工作量独立。按「宁少勿滥、质量优先」本轮聚焦派单 1/2 两项并做透，可选项留待下轮（详见报告）。
- 回归：135 断言一次全绿（无首跑失败，r4 加固后的移动三图测试稳定），端口 8103 用后即停。
