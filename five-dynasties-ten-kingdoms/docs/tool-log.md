# 工具使用记录（docs/tool-log.md）

按时间顺序记录本站制作期间使用的工具与用途；重复检索已合并，失败路径已注明替代方案。

## 1. 规划与资料核读

- `read ~/.config/opencode/skills/frontend-design/SKILL.md`、`cat ~/.config/opencode/AGENTS.md`：设计准则与工作约定。
- `ls` 同级站点（song-dynasty 等）与 README：参照深度与文件组织（不复制其模板）。
- `websearch` 共 12 轮（合并同类查询）：十国名目源流、五德正统、显德改革数字、
  陈桥/高平/兴教门/白马驿、荆湖与统一战争、户口数据、雕印与蜀石经、敦煌曹氏归义军、
  钱镠捍海塘与射潮、《韩熙载夜宴图》《重屏会棋图》著录、南汉刘䶮名字写法等。
  失败处理：两次查询空结果（"周世宗北伐 三关三州"、"隐帝诛杀名单"）→ 改用更稳妥表述，
  不在正文写入未核实之名物（如"三关三州十七县"具体州名、950 年被诛诸将名单）。
- `webfetch`/`read`：未单独使用；识典古籍、故宫官网、敦煌研究院等页面经由检索摘要核读，
  关键引文（《五代会要》刻经诏、《旧唐书·宦官传》崔胤奏疏、《长编》荆湖诸条）以检索返回的原文片段为准。

## 2. 图像采集与优化

- `scripts/download_assets.py`（自写，Wikimedia Commons API）：generator=search 单次调用＋
  imageinfo 过滤（仅 PD/CC0/CC-BY）＋429 指数退避；首轮命中 10 幅中 3 幅错配（陶渊明像、金桔图、兰英画）。
- `scripts/download_round2.py`：清理错配、补搜、统一 ImageMagick 压缩（最长边 1500、q82、strip）；
  修复 `.raw` 扩展名导致 magick 拒读的问题（改为 `.tmp.jpg` 中转）。
- `scripts/download_round3.py`：补搜宋太祖/朱温等像；7 项仍未命中（Commons 无对应开放许可图），
  人物卡改用无像设计（.no-face 印文块），不再追补。
- 单幅修复：莫高窟 61 窟图在 round2 压缩环节被误删，单独重下并改名 .jpg，credits.json 同步。
- 最终 9 幅入库，逐幅登记 `assets/images/credits.json` 与 `credits_table.html`；
  `pages/sources.html` 内嵌版权表。
- `magick` 另制 `favicon.ico`（SVG 文本渲染因缺字体失败 → 改纯色印文方案）。

## 3. 站点实现

- 纯静态：1 首页＋11 内页；`assets/css/style.css`（设计系统）、`assets/js/{main,data,timeline}.js`。
- 交互：年代疆域图（10 年代切换、图斑悬停/键盘焦点小传）、多轨时间轴（19 轨悬停）、
  继承图（节点悬停高亮关系链）、大事编年筛选（兵戈/制度/文化）、移动端菜单、滚动浮现、返回顶部。
- 未引入任何第三方 JS 库（无构建、无 CDN 依赖，除可选 Google Fonts）。

## 4. 测试与审计

- `python3 -m http.server 8021`（本地回环；8017 被占用时换端口）。
- Playwright MCP（browser_navigate / resize / take_screenshot / console_messages / evaluate / click）：
  - 桌面 1440×900：index、timeline 全页与视口截图；无控制台错误；`scrollWidth == innerWidth`（无横向溢出）。
  - 移动 390×844：index 顶部、菜单展开、timeline 地图区截图；无溢出、无错误。
  - 交互抽验：地图年代按钮点击（959 年图斑重渲、图斑数 10）、编年筛选切换、移动端菜单开合。
- Lighthouse 12（headless Chrome，--only-categories=performance,accessibility,best-practices,seo）：
  - 首轮：index 桌 93/89/100/100、timeline 桌 95/91/100/100、index 移动 99/89/100/100；
    失败项集中于 color-contrast、heading-order、link-in-text-block。
  - 迭代修复：页脚 h4→h2（标题层级）、.sub/.lic/.fine 颜色加深提亮（对比度）、
    正文内链接加下划线（不依赖颜色）、favicon.ico 消除 404。
  - 二轮报告：`docs/lighthouse-*-v2.json`（结果见 test-report.md）。
- 截图目录：`docs/screenshots/`（desktop-index、desktop-timeline-947、desktop-timeline-full、
  mobile-index-top、mobile-index-nav、mobile-timeline-map）。

## 5. 已知取舍

- 图像仅 9 幅开放许可来源：Commons 对五代人物肖像覆盖有限，宁缺毋滥（人物卡无像设计）。
- 户口数据取权威汇编之结构比较值，正文与图注均标明出处与局限。
- 地图为示意手绘；年代图斑边界从略，页内已声明。
