# 工具使用记录（按时序）

## 1. 环境与规范
- 读取 `~/.config/opencode/skills/frontend-design/SKILL.md` 与 `~/.config/opencode/AGENTS.md`（后者由会话注入）。
- 勘察同级站点（song-dynasty 等）结构与深度，作为对照基准；本站在信息结构上对齐、视觉上另立。

## 2. 史实核验（websearch，2026-12-23）
1. 「七擒孟获 出处 《汉晋春秋》 空城计 郭冲三事 裴松之注 史料辨析」→ 确认：正文仅“其秋悉平”；七纵七禽出《汉晋春秋》；七擒之名最早《华阳国志·南中志》；空城计为裴注所驳。
2. 「"宁教我负天下人" 出处 三国志 曹操 杀吕伯奢 世语 典略 原文」→ 确认：正文无载；裴注三版本（《魏书》《世语》《杂记》）；演义语为后世所拟。
3. 「朱然墓 出土漆器 马鞍山 三国 …博物馆」→ 确认：1984年发掘、249年卒、漆木器百余件、宫闱宴乐图漆案与贵族生活图漆盘、禁展名录。
4. 「三国志蜀记 后主降 户二十八万 口九十四万 兵十二万 吏四万 …」→ 确认：蜀户口出王隐《蜀记》（裴注引）；吴户口出《晋阳秋》（裴注引）。
5. 「"五星出东方利中国" 锦护膊 1995 尼雅 民丰 收藏」→ 确认：1995年尼雅遗址出土、新疆维吾尔自治区博物馆藏、首批禁止出国展览文物。
6. 「走马楼吴简 1996 长沙 …数量 收藏」→ 确认：1996年五一广场古井 J22、十余万枚、长沙简牍博物馆。

## 3. 图像采集（scripts/fetch_assets*.py，维基共享资源 API）
- Commons `list=search` 多次返回 `cirrussearch-too-busy-error`／429；脚本内置指数退避重试，并增两条兜底路径：
  ① 中文维基 `pageimages` 取条目主图 → 再经 Commons `imageinfo` 取许可与原图/缩略图；
  ② 直链已知 File 标题。
- 许可白名单：仅接受 Public domain / CC0 / CC-BY 系；其余（含疑似游戏素材“Cao Cao Portrait ROTK”）自动拒绝。
- 成功九幅（见 `image-manifest.json`）；《洛神赋图》整卷与走马楼吴简图未能以开放许可取得——前者以摹本局部替代，后者改以文字述之（页内已声明）。
- 大于一张原图触发 429 时改用 `iiurlwidth=1600` 缩略图。

## 4. 图像优化（ImageMagick 7）
- `magick <f> -auto-orient -resize '1500x1500>' -strip -interlace JPEG -quality 82 <f>`
- 九图总计由约 12MB 降至约 2.0MB；单图最大 390KB。

## 5. 前端实现
- 原生 HTML/CSS/JS，无框架；数据与表现分离（`assets/js/data-*.js`）。
- 舆图：点列多边形经中点二次贝塞尔圆滑；州块绕质心外扩 1.1 倍以相连；海／陆／州三层叠加。
- 关系网：自写力导向（斥力＋弹簧＋向心），SVG 渲染，指针拖拽、邻接高亮、类型筛选。
- 战役：阶段导航＋SVG 行军箭头（stroke-dasharray 绘制动画），地形为写意示意。

## 6. 测试与审计（Playwright MCP ＋ Lighthouse 12）
- Playwright MCP（chromium）：桌面 1440×900、移动 390×844；逐页 `scrollWidth/clientWidth` 溢出检查、控制台错误采集、坏图检查、全页截图（`screenshots/`）。
- 修复记录：reveal 元素在动态渲染后不触发（编年页）→ 生成元素不再挂 reveal 并加 900ms 显现兜底；map 海路径双 L、net.js 误引未加载全局（MAP_FILL 移入 shapes）；人物卡势力字段 fac/f 不一致；`.gate .no` 与页脚 legal 对比度不足；页脚 h4 造成标题跳级；图片缺尺寸属性。
- 浏览器缓存曾致旧脚本报错假象：`browser_close` 开新上下文后复测归零。
- Lighthouse 12（headless Chrome，`--only-categories=performance,accessibility,best-practices`）：
  - 首轮 index：perf 100 / a11y 93 / bp 100；timeline：perf 100 / a11y 90 / bp 100。
  - 迭代一轮后：index perf 100 / a11y 100 / bp 96；timeline perf 100 / a11y 100 / bp 100。
  - 余留 bp 提示（cache TTL、文本压缩、未压缩 CSS、modern-image-formats）源于 python http.server 与无构建策略，属环境性，已记录不修。
- 报告：`docs/lh-index.json`、`docs/lh-timeline.json`。
