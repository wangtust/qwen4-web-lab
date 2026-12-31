# 测试报告（docs/test-report.md）

测试日期：2026-12-24 ／ 环境：macOS · Chrome（Playwright MCP 内置）· python3 http.server（127.0.0.1:8021）

## 一、功能与布局测试（Playwright MCP）

| 项目 | 视口 | 结果 |
| --- | --- | --- |
| 首页渲染、英雄区、十门、速览、图像区 | 1440×900 | 通过；全页截图 desktop-index.png |
| 页头导航（12 项换行） | 1440×900 | 通过；min-height 修正后不溢出行高 |
| 卷一地图年代切换（点击 959 年） | 1440×900 | 通过；图斑重渲 10 块、题注更新；desktop-timeline-947.png / desktop-timeline-full.png |
| 卷一编年筛选（文化/全部） | 1440×900 | 通过；列表条数随筛选变化 |
| 卷一继承图、多轨时间轴渲染 | 1440×900 | 通过；见 desktop-timeline-full.png |
| 移动端首页顶部 | 390×844 | 通过；mobile-index-top.png |
| 移动端菜单开合 | 390×844 | 通过；mobile-index-nav.png |
| 移动端卷一地图区 | 390×844 | 通过；时间轴在 .track-scroll 内横滚、页面无横溢；mobile-timeline-map.png |
| 移动端卷六正文 | 390×844 | 通过；mobile-south.png |
| 桌面卷四 | 1440×900 | 通过；desktop-kingdoms.png |
| 12 页横向溢出扫描（scrollWidth vs innerWidth） | 桌面/移动 | 全部无溢出 |
| 12 页坏图扫描（naturalWidth=0） | 桌面 | 0 坏图 |
| 控制台错误 | 各页 | 0（favicon 404 已以 favicon.ico 消除） |

## 二、Lighthouse（performance / accessibility / best-practices / seo）

| 报告文件 | 页面 | Perf | A11y | BP | SEO |
| --- | --- | --- | --- | --- | --- |
| lighthouse-index-desktop.json | 首页·桌面（首轮） | 93 | 89 | 100 | 100 |
| lighthouse-timeline-desktop.json | 卷一·桌面（首轮） | 95 | 91 | 100 | 100 |
| lighthouse-index-mobile.json | 首页·移动（首轮） | 99 | 89 | 100 | 100 |
| lighthouse-index-desktop-v2.json | 首页·桌面（迭代后） | 94 | **100** | 100 | 100 |
| lighthouse-timeline-desktop-v2.json | 卷一·桌面（迭代后） | 95 | 96 | 100 | 100 |
| lighthouse-timeline-desktop-v3.json | 卷一·桌面（二次迭代） | 95 | **100** | 100 | 100 |

迭代修复项（首轮失败 → 二轮通过）：

1. `color-contrast`：.cmp-col .sub、figcaption .lic 由 #8a9199 加深为 #6b7278；页脚 .fine 由 #7d868b 提亮为 #8f989d。
2. `heading-order`：页脚 <h4> 统一改 <h2>（避免 h2→h4 跳级）。
3. `link-in-text-block`：正文、图注、题注、页脚内链接加下划线，不再仅靠颜色区分。
4. favicon 404：补 favicon.ico（纯色印文方案；SVG 文本渲染因缺字体失败后的替代）。

## 三、截图索引（docs/screenshots/）

- desktop-index.png —— 首页全页（桌面）
- desktop-timeline-947.png —— 卷一视口（947 年地图激活态；第 3 轮回归重拍）
- desktop-timeline-full.png —— 卷一全页：地图、多轨时间轴、继承图、编年、帝系表
- desktop-kingdoms.png —— 卷四视口（桌面；第 6 轮重拍，目标改拍北汉节，含北汉终局扩写）
- desktop-figures.png —— 人物页全网格（17 篇，第 3 轮新增）
- mobile-index-top.png / mobile-index-nav.png —— 移动端首页与菜单展开
- mobile-timeline-map.png —— 移动端卷一地图区
- mobile-south.png —— 移动端卷六正文
- mobile-figures.png / mobile-kingdoms.png —— 移动端人物页、卷四（kingdoms 第 6 轮重拍为北汉节）

## 四、过程中发现并修复的问题（摘）

1. Commons API 429 限流 → 脚本改单次 generator 调用＋指数退避；
2. 三幅错配图（陶渊明像、金桔图、明人画）→ 清理并登记；
3. ImageMagick 拒读 .raw 扩展名 → 改 .tmp.jpg 中转；
4. round2 压缩环节误删 61 窟图 → 单独重下并同步 credits.json；
5. 页头固定 60px 致导航换行溢出 → min-height＋上下 padding；
6. 两次检索空结果（北伐三关州名、950 被诛将名单）→ 正文改用稳妥表述，不写未核之名物。

## 五、已知限制

- 开放许可图像仅 12 幅（Commons 对五代人物肖像覆盖有限），人物卡采用无像印文设计；
- 疆域图为示意手绘；户口数据为结构比较值，出处与局限已在页内注明；
- 性能余量：字体为在线增强（离线回退），首屏性能分受网络环境影响波动 ±3。

## 六、第 3 轮浏览器级回归（2026-12-30）

方法：`scripts/browser-regression.cjs`（playwright-core 1.66.1 + 缓存 chromium headless shell 1260，
自带 http.server 端口 8152、硬超时保险、用后即停）。桌面 1280×900 与移动 390×844 双视口
遍历全部 12 页；断言控制台/页面错误 0（外部字体加载失败单独计数，本次为 0）、无横向溢出
（容差 1px）、各页 `<img>` 全部加载（含 `loading="lazy"` 逐段下滚触发）、credits.json 12 幅
图像 HTTP 200、时间轴年代切换（947）与大事筛选（兵戈/全部）、移动菜单开合，以及第 2—3 轮
新增内容在位（正统之辨锚点、楚马氏/闽海贸扩写、钱俶小传 17 篇、司马光语卷次、卷六三新图注、
版权表 12 行）。

结果：**84 项断言全部通过，0 失败，0 控制台错误**（用时约 54 秒）。
截图：desktop-timeline-947.png、desktop-kingdoms.png、desktop-figures.png（重拍/新增），
mobile-figures.png、mobile-kingdoms.png（新增）。

## 七、第 4 轮浏览器级回归（2026-12-31）

方法：同第 3 轮（`scripts/browser-regression.cjs`，playwright-core + 缓存 chromium headless shell 1260）；
自带 http.server 端口改为 **8104**（`REG_PORT` 环境变量可覆盖；本轮避开 8102/8084 两处常驻服务，未触碰）。

结果：**88 项断言全部通过，0 失败，0 控制台错误**（外部字体加载失败 0 条；用时约 1 分钟）。
较第 3 轮 84 项新增 4 项在位断言：
1. 楚·末季收束（刘言／周行逢／张文表／湖湘悉平）——kingdoms.html；
2. 钱俶墓志旁证（洛阳博物馆／邓俶墓志／举千乘之重）——figures.html；
3. reforms 修法文教扩写（大周刑统／宋刑统／田敏）——reforms.html；
4. fanzhen 径正（"赋税留州"在位、"赋赋留州"误字清零）——fanzhen.html。

截图（重拍）：desktop-timeline-947.png、desktop-kingdoms.png、desktop-figures.png、
mobile-figures.png、mobile-kingdoms.png。测毕 8104 端口释放，无残留浏览器/服务进程。

## 八、第 5 轮浏览器级回归（2027-01-01）

方法：同第 3—4 轮（`scripts/browser-regression.cjs`，playwright-core + 缓存 chromium headless shell 1260）；
自带 http.server 端口改为 **8103**（`REG_PORT` 环境变量可覆盖；本轮避开 8102/8084 两处常驻服务，未触碰）。

结果：**94 项断言全部通过，0 失败，0 控制台错误**（外部字体加载失败 0 条；用时约 1 分钟）。
较第 4 轮 88 项新增 6 项在位断言（均 kingdoms.html，含对已径正讹字的"清零"反向断言）：
1. 南平·马景凤翔核验（"杀其九千余人／景死之"在位，误字"斩首九千余级"清零）；
2. 南平·密诏径正（"密诏襄州刘训图之"在位，"赖密诏夜斩关"清零）；
3. 南平·高赖子俚语释文与夏口之应（"犹言无赖／魏璘／中间两绝"）；
4. 南平·孙光宪叱语与李景威死难（"且中国自周世宗时／扼吭而死／三州十七县／凡五十七年"）；
5. 北汉·小传扩写（"刘知远／乾祐／称侄／依契丹为援"）；
6. 北汉·高平与自在将军（"高平／折德扆／自在将军／误趋平阳"）。

截图（重拍）：desktop-timeline-947.png、desktop-kingdoms.png、desktop-figures.png（移动两幅与第 4 轮字节一致，未产生差异）。
测毕 8103 端口释放，无残留浏览器/服务进程。Lighthouse：本机缺 CLI，登记从缺（与第 4 轮同）。

## 九、第 6 轮浏览器级回归（2027-01-01）

方法：同第 3—5 轮（`scripts/browser-regression.cjs`，playwright-core + 缓存 chromium headless shell 1260）；
自带 http.server 端口为 **8110**（`REG_PORT` 环境变量可覆盖；本轮避开 8102/8084 两处常驻服务，未触碰）。

结果：**103 项断言全部通过，0 失败，0 控制台错误**（外部字体加载失败 0 条；用时约 1 分钟）。
较第 5 轮 94 项新增 9 项在位断言（含 1 条对拼合引文的"清零"反向断言）：
1. 北汉·继颙银冶（"继颙／柏谷／宝兴军／岁千斤"）——kingdoms.html；
2. 北汉·太宗决策（"太原我必取之／薛居正／事同而势异"）——kingdoms.html；
3. 北汉·石岭关蜡书（"郭进／蜡书／徇于城下"）——kingdoms.html；
4. 北汉·箭与马槵（"此箭为我蓄也／马槵／李勋"）——kingdoms.html；
5. 北汉·继元降与杨业（"纱帽／待罪台下／复姓杨氏"）——kingdoms.html；
6. 北汉·得州县户口数（"三万五千二百二十／平晋县／榆次"）——kingdoms.html；
7. 北汉·拼合引文清零（"其国又拜"不存）——kingdoms.html；
8. 钱俶·谥册径正（"以忠孝保社稷"在位，"以孝理事中原"清零）——figures.html；
9. 963 荆湖注（"凡得州十四／宋太祖纪作州十四"）——timeline.html。

截图：kingdoms 目标按 r5 建议改拍北汉节（desktop/mobile-kingdoms.png 重拍）；
desktop-timeline-947.png、desktop-figures.png、mobile-figures.png 同步重拍。
测毕 8110 端口释放，无残留浏览器/服务进程（ps 复核）。
Lighthouse：本机缺 CLI，登记从缺（与第 4—5 轮同）。
