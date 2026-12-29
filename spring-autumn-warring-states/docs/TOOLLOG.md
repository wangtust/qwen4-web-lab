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

## 第二轮优化（2026-12-29，优化专员第 1 轮）

- 通读 12 个 HTML、main.js 与 docs，websearch／webfetch 复核关键引文与年代（核查清单见 REFERENCES 六）。
- 结构修复：states／reforms／schools／sources 四页目录锚点缺「#」（导致 scrollspy 与跳转失效）；
  sources 页重复 `</table>`；reforms／unification 两处文本损坏（「装人into? 不：」「装制度装置」）；changping 页双逗号。
- 史实修正（均经原文核对）：李悝「亩益三升」（原误作三斗）；李悝引文补「用」字；
  楚庄王卒年 590→591（《史记》纪位二十三年）；勾践卒年 465→464 并补「菼执」出处（《竹书纪年》，
  《史记索隐》引）与剑铭「鸠浅」；秦穆公条引文改从《秦本纪》原文（原「辟远不与中国会盟」并误系《齐世家》）；
  帛书《战国纵横家书》表述改依《文物》1975（27 章中 11 章可对勘、16 章久佚）；
  长平「饥四十余日」改《史记》四十六日；坑杀决策删无据之「王齮与谋」「秦粮亦乏」；
  换帅军中令改依《史记》原文；反间歌谣改依《史记》原文；驰道「坦途三十里」改《汉书·贾山传》原文；
  「天子失官，学在四夷」出处改依《左传·昭公十七年》（原「传统归于萇弘或孔子语」误）；
  五行「生胜」改「相生相胜」；长平影响条「战后仍历两年而后下邯郸」改依史实（邯郸卒不能下，前257 解围）。
- 内容增补：编年页新增前551／前479（孔子生、卒，填补「思想」筛选空类）与前338（秦孝公卒、商鞅车裂）三条；
  礼与财页新增曾侯乙编钟图（素材原已下载未用，CREDITS 已有记录）；统一页补里耶秦简「洞庭」「苍梧」郡名证据；
  勾践小传补姒姓与名号出处。
- main.js 时代盘事件表同步：楚庄王 591、勾践 464、子产铸刑书去「于鼎」、商鞅之死单列前338（原误系前307）。
- 导航一致性：index 卡片与 dongzhou／states 页脚「五种名单」统一为「六种名单」（与五霸页目录一致）；
  README／REFERENCES 图像数 10→11 幅（与 CREDITS 及 assets/images 实际一致）。
- 验证：`python3 -m http.server 8103` 逐页 200；脚本核对全部页内锚点与资源引用；`node --check main.js` 通过；
  `scripts/lint.sh` 复跑无噪声残留。测试用服务器已关闭。

## 第二轮优化（2026-12-30，优化专员第 2 轮）

- 新增卷十一《名臣列传》（`pages/ministers.html`）：管仲、晏婴、子产、乐毅、廉颇蔺相如、春申君六传
  （各百余字＋出处），附「一表观之」与「存疑小注」；原卷十一《史料》顺延为卷十二。
- 导航与结构：13 个页面导航统一插入「名臣」入口；index「十门」改「十一门」并新增卡片（史料卡片改「拾壹」）；
  unification 页脚翻页、sources 页卷号与翻页相应调整；README 内容地图更新为十二卷。
- 战役专题化：hegemons 页新增「己 霸权战争比较」一节——城濮／邲／桂陵／马陵四役对照表，
  兵力分「经典所载」与「疑点与推算」两口径（城濮七百乘之杜预注五万二千五百 vs 春秋乘卒比近万人；
  桂陵简文带甲八万 vs 史记不载；马陵《战国策》覆十万之军 vs 减灶之诈；洪迈、钱穆之疑并录）；
  纪年表一节顺延为「庚」。timeline 页新增前684 长勺之战（补干时之役前因与柯之盟后果），
  并为前353 桂陵、前341 马陵加年代存疑标记（353/352、341/342 两系）。hegemons 齐桓公小传补长勺之战。
- 百家争鸣深化：schools 页稷下学宫一节重写——补《史记·田敬仲完世家》《盐铁论·论儒》秩禄制度细节
  （赐列第、为上大夫、不治而议论／不任职而论国事）、田午创始说、荀卿三为祭酒、2022 临淄稷下学宫遗址考古；
  十家概览后新增「名家脚注（逻辑史）」——《白马论》原文引录、「非」作「不等同」解、内涵外延之辨。
- 考古文物：新增楚金币郢爰图（`ying-yuan.jpg`，Commons，CC BY-SA 4.0，SSYoung，南京博物院藏品摄影），
  嵌入 ritual-economy「刀布圜金」节（与正文「楚金版（郢爰）」条目对应），CREDITS 已登记；
  同轮检索曾侯乙尊盘、秦公镈、中山王厝器，Commons 未见合适开放许可图，依「宁缺毋滥」从缺。
- 文本修复：hegemons 页宋襄公条「不鼓不成列》引号错排修正。
- 核查方法：websearch 核对《国语》《左传》《史记》《战国策》《晏子春秋》《公孙龙子》原文与权威转述
  （清单见 REFERENCES 七）；Commons API 检索与下载（中途遇 429 限流，重试成功）。
- 验证：`scripts/lint.sh` 复跑无噪声；13 页 HTML 解析全部闭合、页内锚点与资源引用零坏链；
  `node --check main.js` 通过；`python3 -m http.server 8101` 逐页 200、图片与 CSS 200；测试服务器已关闭。
