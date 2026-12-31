# 核对记录（来源核实）

核对时间：2026-12-24。方法：rfc-editor.org 官方 JSON 元数据接口逐条核实 RFC 状态与取代/更新关系；HTTP 请求核实外部链接可达性。所有结论以当日接口返回为准。

## 一、RFC 核实表（rfc-editor.org/rfc/rfcN.json）

| RFC | 标题 | 状态 | 取代关系（核实所得） |
|---|---|---|---|
| 768 | User Datagram Protocol | INTERNET STANDARD | — |
| 791 | Internet Protocol | INTERNET STANDARD | 取代 RFC 760 |
| 792 | ICMP | INTERNET STANDARD | 取代 RFC 777 |
| 793 | Transmission Control Protocol | INTERNET STANDARD | 取代 RFC 761；**已被 RFC 9293 取代** |
| 826 | Ethernet Address Resolution Protocol (ARP) | INTERNET STANDARD | — |
| 9293 | Transmission Control Protocol (TCP) | INTERNET STANDARD | **取代 RFC 793**、879、2873、6093、6429、6528、6691（现行 TCP 规范） |
| 1034 / 1035 | Domain names — concepts / implementation | INTERNET STANDARD | 取代 RFC 882、883、973 |
| 1058 | RIP | HISTORIC | （RIP v1，历史文档） |
| 1112 | Host extensions for IP multicasting (IGMPv1) | INTERNET STANDARD | 取代 RFC 988、1054 |
| 1633 | Integrated Services in the Internet Architecture | INFORMATIONAL | — |
| 2002 | IP Mobility Support | PROPOSED STANDARD | 后被 3344 取代、5944 再取代 3344（演进链 2002→3344→5944） |
| 2205 | RSVP Version 1 | PROPOSED STANDARD | — |
| 2236 | IGMP Version 2 | PROPOSED STANDARD | — |
| 2328 | OSPF Version 2 | INTERNET STANDARD | 取代 RFC 2178 |
| 2453 | RIP Version 2 | INTERNET STANDARD | 取代 RFC 1723 |
| 2460 | IPv6 Specification | DRAFT STANDARD（历史） | 取代 RFC 1883；**已被 RFC 8200 取代** |
| 2474 | DS Field（取代 TOS） | PROPOSED STANDARD | 取代 RFC 1349、1455 |
| 2475 | An Architecture for Differentiated Services | INFORMATIONAL | — |
| 2597 | Assured Forwarding PHB Group | PROPOSED STANDARD | — |
| 2598 | An Expedited Forwarding PHB | PROPOSED STANDARD | **已被 RFC 3246 取代** |
| 3021 | Using 31-Bit Prefixes on IPv4 Point-to-Point Links | PROPOSED STANDARD | — |
| 3246 | An Expedited Forwarding PHB | PROPOSED STANDARD | 取代 RFC 2598 |
| 3315 | DHCPv6 | PROPOSED STANDARD | **已被 RFC 8415 取代** |
| 3376 | IGMP Version 3 | PROPOSED STANDARD | — |
| 3775 | Mobility Support in IPv6 | PROPOSED STANDARD | **已被 RFC 6275 取代** |
| 3810 | MLDv2 for IPv6 | PROPOSED STANDARD | — |
| 3973 | PIM-DM | **EXPERIMENTAL**（注意：非标准轨） | — |
| 4191 | Default Router Preferences and More-Specific Routes | PROPOSED STANDARD | 更新 RFC 4861（标准常识，接口 updatedBy 字段未回显） |
| 4271 | A Border Gateway Protocol 4 (BGP-4) | DRAFT STANDARD（现行标准） | 取代 RFC 1771 |
| 4291 | IP Version 6 Addressing Architecture | DRAFT STANDARD | 取代 RFC 3513 |
| 4443 | ICMPv6 | INTERNET STANDARD | 取代 RFC 2463 |
| 4607 | Source-Specific Multicast for IP | PROPOSED STANDARD | — |
| 4632 | CIDR: The Internet Address Assignment Strategy | BEST CURRENT PRACTICE | 取代 RFC 1519 |
| 4861 | Neighbor Discovery for IPv6 | DRAFT STANDARD | 取代 RFC 2461；RFC 4191 对其有更新 |
| 4862 | IPv6 Stateless Address Autoconfiguration | DRAFT STANDARD | 取代 RFC 2462 |
| 5944 | IP Mobility Support for IPv4, Revised | PROPOSED STANDARD | 取代 RFC 3344 |
| 5952 | IPv6 Address Text Representation | PROPOSED STANDARD | — |
| 6275 | Mobility Support in IPv6 | PROPOSED STANDARD | **取代 RFC 3775** |
| 7761 | PIM-SM | INTERNET STANDARD | 取代 RFC 4601 |
| 8200 | IPv6 Specification | INTERNET STANDARD | **取代 RFC 2460**（2017-07） |
| 8415 | DHCPv6 | PROPOSED STANDARD | 取代 RFC 3315、3633、3736、4242、7083、7283、7550 |

要点结论：
1. TCP 现行规范是 RFC 9293（2022），RFC 793 是 1981 原始文本、已被取代——课件若引用 793 需注明历史地位。
2. IPv6 规范演进：RFC 1883 → 2460 → 8200；地址架构 3513 → 4291；ND/SLAAC：2461→4861（4191 更新）、2462→4862；DHCPv6：3315 → 8415。
3. 移动 IP：IPv4 侧 2002 → 3344 → 5944；IPv6 侧 3775 → 6275。
4. 组播：IGMPv1=1112、v2=2236、v3=3376；MLDv2=3810；PIM-DM=3973（EXPERIMENTAL）；PIM-SM=7761（取代 4601）；SSM=4607。
5. QoS：DiffServ 字段 2474（取代 TOS 1349/1455）、架构 2475（INFORMATIONAL）、AF=2597、EF=3246（取代 2598）；IntServ 框架 1633（INFORMATIONAL）、RSVP=2205。
6. CIDR=4632（BCP，取代 1519）；/31 点对点=3021。
7. BGP-4=4271（取代 1771）；OSPFv2=2328（取代 2178）；RIPv2=2453（取代 1723）、RIPv1=1058（HISTORIC）。

## 二、外部链接可达性（2026-12-24 HTTP 实测）

| 链接 | 结果 | 处理 |
|---|---|---|
| https://www.cs.cmu.edu/~prs/15-441-F16/ | 200 可达 | 用作扩展阅读 |
| https://www.cs.cmu.edu/~srini/15-441/S10/lectures/11-BGP.pdf | **404 失效** | 换用一手资料：RFC 4271；记录缺口 |
| https://www.cs.cmu.edu/~srini/15-441/S05/lectures/12-Mcast.pdf | **404 失效** | 换用一手资料：RFC 1112/3973/7761；记录缺口 |
| https://ocw.mit.edu/courses/6-829-computer-networks-fall-2002/pages/lecture-notes/ | 200 可达 | 用作扩展阅读（含 resources/lecture-notes/ 亦 200） |
| https://cs144.github.io/ | 200 可达 | 用作扩展阅读 |
| https://www.bittorrent.org/beps/bep_0003.html | 200 可达 | 第 8 章直接引用 |
| Chord 论文 ACM DOI https://doi.org/10.1145/502034.502050 | 403（反自动化抓取） | 引用规范 DOI；作者 Stoica et al., SOSP 2001；备用：Berkeley 作者论文页 https://people.eecs.berkeley.edu/~istoica/papers/ （200 可达）；记录缺口 |
| https://www.rfc-editor.org/rfc/rfcN（及 .json） | 可达 | 全部 RFC 引用的规范入口 |

## 三、缺口清单

- CMU 15-441 两份指定讲义 PDF（BGP、组播）已 404，网站改引 RFC 原文与 MIT 6.829/CS144 作扩展阅读。
- Chord 论文全文需 ACM 订阅或作者主页，自动访问被拒；以 DOI + 作者主页为引用。
- 课件第 7 章存在约 8 个无文字页（纯图片页），其图示内容无法从文本恢复，网站以原创示意图补位并明确标注"依据上下文重绘"。
- 课件文本由 PPT 提取，个别图形/公式可能缺失，涉及处按"上下文推断+权威文献核对"处理，不虚构页码内容。

## 四、随写随核记录（写作过程中补充）

- 2026-12-24 第 2 批（rfc-editor JSON 接口）：
  - RFC 6298（RTO 计算）PROPOSED STANDARD，取代 2988、更新 1122 → s6 引用 μ=1、φ=4 的出处成立。
  - RFC 3168（ECN）PROPOSED STANDARD，**更新 RFC 2474**（DS 字段）→ ECN 与 DiffServ 的衔接有据。
  - RFC 6633 PROPOSED STANDARD，更新 792/1122/1812 → "源抑制已废弃"结论成立。
  - RFC 2131（DHCP）DRAFT STANDARD，取代 1541；RFC 1542 取代 1532（BOOTP/DHCP 中继）。
  - RFC 9110（HTTP 语义）INTERNET STANDARD，取代 7230–7235 等；RFC 9114（HTTP/3）PROPOSED STANDARD。
  - RFC 5321（SMTP）取代 2821；RFC 3501（IMAP4rev1）取代 2060。
  - RFC 1918（私有地址）BCP，取代 1597/1627；RFC 950（子网化）INTERNET STANDARD。
  - RFC 6410 BCP，**更新 RFC 2026**，标题即"Reducing the Standards Track to Two Maturity Levels" → 第 1 章"草案标准一级被取消"结论成立。
  - RFC 1922 INFORMATIONAL "Chinese Character Encoding for Internet Messages" → 第 1 章 pp.33 清华 RFC 说法与标题吻合。
  - RFC 5737（IPv4 文档地址块）、RFC 3849（IPv6 文档前缀 2001:db8::/32）均 INFORMATIONAL → 实验与 IPv6 示例地址出处成立。
- 2026-12-24 第 3 批（IPv6/移动/P2P 相关）：
  - RFC 3879（废弃站点本地）PROPOSED STANDARD、RFC 4193（ULA fc00::/7）PROPOSED STANDARD → 第 7 章"站点本地已废弃"结论成立。
  - RFC 2766（NAT-PT）状态 **HISTORIC** → "NAT-PT 已废弃"结论成立。
  - RFC 3056（6to4）PROPOSED STANDARD、RFC 5214（ISATAP）INFORMATIONAL（取代 4214）、RFC 4380（Teredo）PROPOSED STANDARD → 过渡技术现状标注依据。
  - RFC 4443（ICMPv6）INTERNET STANDARD 取代 2463；RFC 5175（RA 标志位）PROPOSED STANDARD 取代 5075；RFC 8415（DHCPv6）取代 3315 等。
  - IPv4 兼容地址 ::/96 的废弃：依 RFC 4291 现行架构口径（第 7 章 s3 表已标注）。
  - 第 8 章：Chord 论文以 ACM DOI 为规范入口（自动抓取 403，作者 Berkeley 主页论文列表 200 可达）；BEP 3 直接可达并引用。
- 2026-12-24 第四批（技术审校：rfc-editor JSON `obsoleted_by`/`updated_by` 字段全量扫描站点引用的 78 个 RFC）：
  - **已取代且站点原引作现行 → 已修正**：
    - IGMPv3：RFC 3376 → **RFC 9776**（INTERNET STANDARD，2025-03，取代 3376、更新 2236）；ch4 正文/来源/注记已改引 9776，3376 标为历史原文。
    - MLDv2：RFC 3810 → **RFC 9777**（INTERNET STANDARD）；ch4 注记/来源已改。
    - OSPF NSSA：RFC 1587 → **RFC 3101**；ch3 来源已改。
    - IPv6 PMTUD：RFC 1981 → **RFC 8201**（INTERNET STANDARD）；ch7 来源已改。
    - AQM/RED 建议：RFC 2309 → **RFC 7567**（BCP）；ch6 来源已改。
    - IMAP：RFC 3501 → **RFC 9051**（IMAP4rev2）；ch2 来源已改。
    - DHCPv6：RFC 8415 → **RFC 9915**（INTERNET STANDARD）；ch7 正文/来源已改。
    - STUN：RFC 5389 → **RFC 8489**；ch8 来源已改（3489/5389 标为历史）。
  - **历史链补充标注**：Mobile IPv4 取代链 2002→3220→3344→5944（ch5 正文与来源已显式标注）；NAT-PT RFC 2766 另被 RFC 4966（INFORMATIONAL）取代，维持 HISTORIC 标注。
  - **仍现行但有更新关系（无需改站，仅记录）**：RFC 768 被 RFC 9868 更新；RFC 3973（PIM-DM, EXPERIMENTAL）被 8736/9436 更新；RFC 2236 被 3376/9776 更新；RFC 1112 仍为 INTERNET STANDARD（仅被 2236 更新）；RFC 791/792/793/8200/4291/4861/4862/2328/4271/7761/4607/5944/6275/2474/2475/2597/3246/4443/5952/6298 等状态与 verify 前三批记录一致。
  - 扫描方法：对每个被引 RFC 调 `https://www.rfc-editor.org/rfc/rfcN.json`，检查 `obsoleted_by`、`updated_by`、`status`；`obsoleted_by` 非空即视为"已被取代"。
- 2026-12-24 第五批（内容补全轮：新增 7 幅串接/对照动画图的依据）：
  - IPv4 分片数值（1480 B 数据、偏移 185/370、MF）：RFC 791 §3（片偏移以 8 字节为单位）+ 课件 pp.13–14 字段定义；重组行为按 RFC 791（目的端重组、无片级重传通知）。
  - OSPF 邻接→LSDB→SPF→转发表串接：RFC 2328 §10（状态机 Down/Init/2-Way/ExStart/Exchange/Loading/Full 与 DBD/LSR/LSU/LSAck）+ 课件 pp.39–66；DR/BDR 与 P2P 邻接差异按课件 pp.50–53。
  - BGP 三 AS 串接：通告/AS_PATH 防环/Withdrawn-Routes 按 RFC 4271 §4.2、§6.3；选路链按 §9.1.2；LOCAL_PREF 数值明确标注为示例策略。
  - 组播 IP→MAC 多对一：课件 pp.17–18（低 23 位、01-00-5e、第 25 位 0）+ IANA 组播 MAC 登记惯例；32:1 重叠推论按课件 pp.33–34（Snooping）。
  - 代理发现/注册（含失败分支）：RFC 5944（通告/请求/注册/注销/lifetime）+ 课件 pp.38–56；指数退避按课件 pp.47、50。
  - 整形 vs 监管同突发对照：课件 pp.38–43、64–65；令牌桶参数对应 RFC 2697/2698（补充）。
  - IPv6 主机上线时序（含失败分支）：RFC 4861（RS/RA/NS/NA、solicited-node）、RFC 4862（DAD、tentative）、RFC 5175（M/O 标志）+ 课件 pp.43–49、65–90。
  - 索引审计：补齐 ch2–ch8 内容索引；ch7 pp.125–132 判定为**实际内容缺口**（ISATAP/6to4 实例纯图页），与目录过渡页（ch7 pp.10/18/38/99/105/107/145 等）明确区分；各章仅标题图页清单见对应索引文件。
- 第 7 章课件 pp.125–132 为连续 8 个无文字页（ISATAP 实例等图示），已按任务要求记录缺口并以文字+原创图补位。

## 五、2026-12-29 第 1 轮优化复核（链接可达性 + 来源修正）

- **全量外链复核**：新增 `tools/check-links.mjs` 提取 data/ 全部 90 个外部 URL 逐一检查：**88 OK、0 坏链**；doi.org（ACM）403 为反爬（与本文档第二节记录一致，浏览器可达）；rfc-editor.org 偶发 Cloudflare 限速/连接重置（重试即恢复，如 rfc4861 经 /info/ 复核 200）。另注意到 rfc-editor 现将 `/rfc/rfcN` **301 重定向**至 `/info/rfcN/`——站内链接（含内联 `rfcN` 快捷写法）经重定向仍有效，未改动。
- **修复坏链 2 处**：
  - ch1 s2：CNNIC 第 56 次报告 PDF 旧链接（…/2025/0721/MAIN17530638482472y0x5o2b5.pdf）实测 **404** → 换官方现行 PDF（…/2025/0730/MAIN1753846666507QEK67ZS9DH.pdf，实测 200）。
  - ch8 s2：EFF Napster 页旧链接 `/cases/mpaa-v-napster` 实测 **404** → 换 `/cases/napster-cases-archive-ip-file-sharing`（实测 200）。**同时修正案件名**：原写“MetaV v. Napster”查无此案，正确为 **A&M Records, Inc. v. Napster, Inc.**, 239 F.3d 1004 (9th Cir. 2001)（据第九巡回法庭判决书原文与美版权局 fair-use 摘要核实）。
- **ch1 s5“崛起数据”来源修正**：IPv6 活跃用户 8.65 亿、71590 块/32（占全球 14.61%、世界第二）、27 个骨干直联点、骨干直联点 IPv6 流量占比 28.25% 等数字，核实出自 **《中国 IPv6 发展报告（2025）》**（2025-10-29 第四届中国 IPv6 创新发展大会发布，数据截至 2025-09；央视网发布报道页实测 200），**并非** CNNIC 第 56 次报告；CNNIC 第 56 次报告（2025-07-21 发布）对应的是网民 11.23 亿、普及率 79.7%。正文已按报告分列出处并新增该报告来源条目。课件另引的“25 台 IPv6 根服务器中国 1 主 3 辅”“中国贡献 347 个 RFC（截至 2024-09）”未能回溯到一手报告，维持“课件引用口径”表述。
- **随写随改**：ch3 九处全角引号误用（” 作左引号，已改 “）；ch3 s3 summary 与 ch2 s8 两处动画 label 的前导空格；ch2 s8“每项设计时器”笔误（按上下文改“每项设置生存期”，与 TTL 语义一致）；README 启动目录名（course-web → internet-course-web）与过期的“服务已在后台运行”表述。
- **功能变更**（非内容来源事项，见 README）：新增“我的收藏”页（#/bookmarks，收藏汇总/直达/移除）；搜索索引纳入 5 个课堂实验。

## 六、2026-12-30 第 2 轮优化复核（链接入口统一 + 内容补缺 + 回归测试沉淀）

- **rfc-editor 链接入口统一**：data/*.js 的 111 处 `https://www.rfc-editor.org/rfc/rfcN` 与 js/render.js 内联 `rfcN` 快捷写法、tools/check-links.mjs 的提取规则，全部切换到 `https://www.rfc-editor.org/info/rfcN`（官方规范入口；第 1 轮已实测 `/info/rfcN` 直接 200，旧 `/rfc/rfcN` 仅靠 301 兜底）。DATA-SCHEMA.md 示例同步。切换后全量 `check-links` 复核见本轮报告（/info/ 入口 0 坏链）。
- **新增事实核实（ch7 pp.125–132 补缺的依据，均取 rfc-editor 原文核对）**：
  - RFC 5214（ISATAP，INFORMATIONAL）§6.1：ISATAP 接口标识 = Modified EUI-64（IANA OUI 00-00-5E + FE + 32 位 IPv4，网络字节序），位段 `000000ug 00000000 | 01011110 11111110 | mm…`，u 位在 IPv4 全球唯一时置 1；§7.1：接口标识末 4 字节即隧道端点 IPv4 地址（静态计算，无需解析）；§7.3：协议 41 解封装与源地址校验；§8.3.2：PRL 经手工配置/DNS FQDN/DHCPv4 厂商选项初始化；§8.3.3：RA 源地址须为内嵌 PRL 成员 IPv4 的链路本地 ISATAP 地址。ch7 s7 补充块与 ISATAP 时序动画即依此重绘（示例地址用文档段 192.0.2.x / 2001:db8::）。
  - RFC 3056（6to4）§1.1：relay router 定义（在 6to4 地址与原住 IPv6 之间提供转接路由的 6to4 路由器）；§5.2：站点默认路由指向中继；2002::/16 与 2002:V4ADDR::/48 前缀格式（与本章自测 Q6 的 128.1.2.3 → 2002:8001:0203::/48 同例）。**注**：RFC 3056 未规定“知名中继任播地址”，故补充内容未引用任何具体任播地址值。
  - RFC 4213（基本过渡机制，BCP）：仅覆盖双栈与配置式隧道（GRE/6in4 等），6to4/ISATAP 为独立文档；§3.2：IPv4 封装额外开销 20 字节（无选项时）——6to4 补充段的 MTU 代价表述依据。
  - RFC 2697（srTCM）§2–§3：CIR（字节/秒，含 IP 头不含链路层头）、CBS、EBS；C/E 两桶共享 CIR 补充（先 C 后 E）、初始满桶；color-blind 判定 Tc≥B→绿 / Te≥B→黄 / 否则红；§5：红丢弃、黄尽力而为、绿低丢弃概率转发的示例策略。
  - RFC 2698（trTCM）§2–§3：PIR≥CIR、PBS/CBS>0；P、C 两桶独立补充；color-blind 判定 Tp<B→红 / Tc<B→黄（扣 Tp）/ 否则绿（双扣）。第 6 个实验（js/labs/tokenbucket.js）的仿真严格照此实现，并经 tools/smoke.mjs 四个场景断言（全绿/黄/红/trTCM 黄）验证输出与算法一致。
  - RFC 4861 §3.1：Hop Limit 255 使 ND 对链路外发送者的误发/伪造免疫（原文“immune to off-link senders”）——ch7 s6 原有一句自相矛盾的表述（“……最后一跳语义……准确说……”），已按原文改写。
- **随写随改**：ch6 s3 补充块中英混杂笔误“RSVP（RFC 2205，1997） today 主要活在”→“如今主要活在”；ch7 s3“FF02::1:FFXX:XXXX  Solicited-Node”与 s5“ICMPv6  Packet Too Big”双空格。
- **功能变更**（见 README）：① 第 6 个实验“令牌桶参数演算”（js/labs/tokenbucket.js，挂 ch6 s5 与 #/labs/tokenbucket）；② rfc 链接入口统一（见上）；③ 搜索：结果标题高亮、caseStage 入索引；④ 收藏页“全部清空”（带确认）；⑤ 新增 tools/smoke.mjs 零依赖冒烟测试（手写最小 DOM 桩 + node:vm，63 项断言，替代第 1 轮位于 /tmp/opencode/domtest/ 的 jsdom 脚本——该脚本不再需要，依赖策略定为“零依赖入库”）。



## 七、2026-12-30 第 3 轮优化复核（浏览器回归 + 整形模式 + 测验批改断言 + 统计回溯）

- **浏览器级回归入库**（scripts/browser-regression.cjs，playwright-core 1.66.1 + chromium_headless_shell-1260）：
  桌面 1280×900 与移动 390×844 双视口遍历 25 条关键路由 + 全量 59 条节/自测路由溢出扫描；
  **279 断言全过、控制台 0 错误**；截图 10 张存 notes/qa-shots/r3-*.png。
  回归发现并修复的真实缺陷：① `#/glossary` 移动端溢出 12px——NUD 术语定义 `INCOMPLETE→REACHABLE→STALE→DELAY→PROBE`
  为不可断长 token，撑开 grid 轨道（grid item 默认 min-width:auto）；修复：`.gloss-item { min-width:0; overflow-wrap:anywhere }`。
  ② `#/ch7/s6` 移动端溢出 10px——同一 token 出现在节页术语卡 `.term-card`；修复：`.term-card { overflow-wrap:anywhere }`。
  ③ 实验 SVG 内联 `max-width:100%` 与项目移动端约定（≤700px 示意图保持原生宽度图内横滚，`.figbox svg { min-width:540px }`）冲突，
  移动端 640px 曲线被压缩到 ~358px（10.5px 字号缩至 ~6px 不可读）；修复：移除内联样式，媒体查询补 `.lab-ui .fig-inner svg { max-width:none; min-width:540px }`。
  ④ 场景预设单选未显式互斥（测试桩环境/快速点击次序下模式判定可能错）；修复：setRadio 显式互斥。
  ⑤ 测验批改后题卡 fieldset 未立即禁用（仅重渲染时禁用）；修复：app.js 提交处理器内同步禁用（smoke 与浏览器回归双重断言）。
  ⑥ fmt() 对 0<x<0.05 显示「0」（如 0.01s 显示「≈ 0 秒」）；修复：保留 2–3 位小数。
- **整形仿真引擎交叉验证**：js/labs/tokenbucket.js simulateShape（事件驱动）与独立毫秒步进 brute-force 实现在 7 组参数
  （含突发/持续超速率/极限参数/小数速率）下 sent/dropped/最大队列深度**精确一致**、时延差 ≤1.5ms（毫秒量化误差内）；
  并通过不变量检查：令牌因果性（任意时刻累计发送 ≤ B + r·t）、FIFO、dep≥arr、队列 ≤ Q、计数守恒、终态队列空。
  场景期望值（已入 smoke/浏览器回归）：突发平滑场景 48 包全发送、最大时延 56ms；持续超速率场景 59 发送/21 尾丢弃、队列峰值 8,000B。
- **统计数字回溯**（README 未核实项目第 4 条，第 3 轮做 3 个高可见度）：
  - CNNIC 第 56 次报告：网民 11.23 亿、普及率 79.7%（截至 2025-06）——**一手**：CNNIC 官网发布页
    cnnic.org.cn/n4/2025/0721/c88-11328.html；旁证：新华社/人民网（society.people.com.cn/n1/2025/0721/c1008-40526355.html）、央视、央广同日报道。
  - 中国贡献 347 个 RFC（截至 2024-09）——回溯到 CERNET《互联网核心技术的中国贡献：RFC 数量及占比分析》
    （cernet.edu.cn/info/zt/tj/202411/t20241111_2641046.shtml，2024-11-11，ZDNS 转载）：总量 347 篇与课件一致；
    **但该源按作者所在国家统计截至 2024-08-11 排名世界第六，与课件「全球第七」不一致**——两说并列，正文维持「课件另引」框架不改写。
  - 25 台 IPv6 根服务器、中国 1 主 3 辅——央视财经吴建平专访（www.edu.cn/xxh/focus/li_lun_yj/201711/t20171130_1570444.shtml，2017-11-30）
    佐证「雪人计划全球 25 台、中国部署 4 台」；「1 主 3 辅」细分仅见百科/IDC 类二手来源，**未获一手公告**，维持二手标注。
- **工具增强**：validate.mjs 新增链接文字与目标标题一致性**宽松警告级**检查（规则：互为包含 / 「第 N 章」章号一致 / 去壳特征片段 ≥3 字符命中；
  现有 8 种站内链接模式全过、0 警告；负例单测通过）；smoke.mjs 63→82 断言（新增整形 6 场景/校验负例/模式切回、测验批改全流程 12 断言）。

## 八、2026-12-31 第 4 轮优化复核（监管/整形对照视图 + 抖动统计 + 测验扩章 + 数字回溯 + 感知哈希基线）

- **监管 vs 整形「一键对照」**（js/labs/tokenbucket.js `renderCompare` + 第 7 个场景按钮）：
  同一到达序列分别喂给 srTCM（RFC 2697 §3 color-blind）与整形仿真，并列表呈现两类代价
  （监管：绿/黄/红计数；整形：时延/抖动/尾丢弃/峰值队列）。对照参数与「稳态+小突发」「整形场景①」同组。
- **期望值三法交叉验证**（本轮方法投入）：站点事件驱动实现 / 独立毫秒步进 brute-force / 手推逐包时延序列
  三者逐点一致——监管侧 **绿 41/黄 7/红 0**（手推：稳态 25 包全绿 + t=250ms 九包齐至 2 绿 7 黄
  + 余 14 包全绿）；整形侧 **发送 48/丢弃 0/最大时延 56ms/平均 16.625ms/标准差 20.482ms/
  相邻差均值 84/47≈1.787ms/峰值队列 9,000B**。期望值已硬编码进 smoke（96 断言）与浏览器回归（296 断言）。
- **抖动统计（新增）**：两种口径——相邻报文时延差均值（对应课件 pp.6「同一数据流不同分组的时延之差」）
  与时延标准差（总体标准差、仅计发送报文）；场景①期望 1.8ms/20.5ms（fmt 一位小数舍入后）。
- **测验批改断言扩章**：ch6 q4（multi，答案 [0,1,2]）故意只选 [0,1] → 「部分正确」按**全或无**判错（5/6）
  + `.correct`×2/`.missed`×1 标记 + explain 4 项渲染；ch8 q7（judge，radio）故意答「正确」→ 6/7 + pp.8 引文渲染。
  批改语义（DATA-SCHEMA：answer 为下标数组、集合精确匹配才得分、无部分分）由本轮断言固化为回归保障。
- **数字回溯**（任务 3 两项均完成；全部经优化师 curl/fetch 独立复核原文，非仅子代理转述）：
  - 《世界互联网发展报告》77.89/69：**年份错置**——china.com.cn 2024-11-21 原文「得分分别为77.89和69.00」
    证实为《世界互联网发展报告 **2024**》发展指数得分（前十：美、中、韩、芬、新、荷、瑞士、丹麦、加、瑞典）；
    课件「前五 美/中/新/荷/韩」与 **2023 版**前五一致（thepaper 2023-11-08 原文）；
    网信办官网 2025 版发布稿（2025-11-08，c_1764328525787465.htm）经核无得分/排名字样，
    截至 2026-12 未检索到 2025 版公开得分。正文保留课件口径并加回溯注记、来源两说并列（data/ch1.js）。
  - 《中国 IPv6 发展报告（2025）》：71590 块 /32、占全球 14.61%、世界第二；骨干网直联点 IPv6 流量占比 28.25%；
    活跃用户 8.65 亿——**均经央视页（news.cctv.com 2025-10-29，ch1 已引）原文逐字核实**；
    网信办官网（2025-10-29，c_1763461511792796.htm）证实报告由**推进 IPv6 规模部署和应用专家委员会**
    主办的第四届中国 IPv6 创新发展大会发布、活跃用户 8.65 亿/占网民 77.02%。
    措辞注记：报告原文作「骨干**网**直联点」；活跃用户句原文「位居世界前列」，「世界第一」见央视标题与
    报告总述句「网络规模、用户规模、流量规模位居世界第一位」。未找到官方 PDF（以文字发布；第三方镜像 PDF 不采）。
  - 新增/更新 4 个 URL（cac.gov.cn ×2、china.com.cn、cctv）check-links 复跑全 200。
- **感知哈希基线**（tools/phash.mjs，零依赖：node:zlib 解 PNG + dHash 64bit，9×8 箱采样灰度+水平相邻比较）：
  基线 notes/qa-shots/phash-baseline.json（10 张 r3 截图，键=去 rN- 前缀文件名）；自测同文件重哈希距离 0。
  r4 对比：**10 张共有截图汉明距离全部 0/64**（本环境渲染确定）；3 个新视图（对照×2、ch6ch8 测验）
  无基线键，如实报「新增页面，跳过」。限制登记：① 9×8 粗粒度对「新增一个按钮+一行文字」级小改动不敏感
  （tokenbucket 页本轮确有新增，距离仍 0）——pHash 是变化信号而非像素 diff，硬门禁仍是回归断言；
  ② r3 基线为动画自动播放帧，后续若统一改 prefers-reduced-motion 终态截图，含动画页面会有帧时序噪声，
  建议届时统一条件后 `--base` 重建；③ 容差默认 10/64 留给字体渲染/抗锯齿差异（`--tol` 可调）。
- **回归复跑**：浏览器回归 279→**296 断言**（对照视图 5、移动端对照 3、抖动 1、测验扩章 8、场景计数更新）；
  端口 8127→**8101**（任务书指定；8102/8084 为他服务占用）；截图改 r4-* 命名（r3-* 保留为 pHash 基线）。
- **径正/按语**：
  1. 任务书称「《世界互联网发展报告》2025 评分（美国 77.89/中国 69）」——经核该两分属 **2024 版**报告，
     年份归属有误（r3 报告遗留 1 亦未指出）；正文保留课件口径、加回溯注记，两说并列。
  2. 任务书称 playwright-core 在 /tmp/opencode/node_modules——本轮成立；r3 按语称 /tmp/opencode/shot/node_modules
     亦有，两者不矛盾（多路径回退均保留）。
  3. 自查留档：本轮交叉验证脚本（/tmp/opencode/tb4/crosscheck.mjs，非项目文件）手推注释中「6×8」为算术笔误
     （应为 7×8=56，相邻差总和 84 非 76）；脚本代码输出正确（1.787），项目文件不受影响。

## 九、2027-01-01 第 5 轮优化复核（reducedMotion 截图基线化 + 对照视图深化 + 测验全章遍历 + 骨干直联点核实）

- **reducedMotion 截图基线化（任务 1 主线）**：`scripts/browser-regression.cjs` 的 `newPage()`
  统一加 `reducedMotion:"reduce"`（animkit 直接呈现终态不播放、CSS 过渡/动画全关、
  scroll-behavior:auto → 截图确定化）。**关键发现**：animkit 在 reduced 模式下**不创建控制条**
  （`mount()` 的 `if(!reduced())` 分支，js/animkit.js），故 r4 起的「暂停/单步/上一步/恢复」
  控制条交互断言改在单独 `{reducedMotion:"no-preference"}` 页面执行（旧断言语义原样保留，
  不删不减）；reduced 主页面新增「终态呈现（字幕=末步文本）+ 无控制条」断言。
  截图 r4-*→**r5-*** 命名；pHash 基线以 reduced 条件重建（`--base`，含 15 视图），
  此后每轮 pHash 报告为确定性对比。
- **对照视图深化（任务 2）**：
  1. **「按当前参数对照」入口**（不重置参数）：场景行第 8 按钮（data-cmpnow），直接按参数区
     当前值跑对照；「一键对照」仍填推荐参数组。期望值三法交叉验证（站点事件驱动 /
     独立毫秒步进 /tmp/opencode/tb5/crosscheck.mjs / 手推）：先复现 r4 三法验证值
     （绿41黄7红0；发送48/峰值9000/最大56/平均16.625/标准差20.482/相邻差1.787）全一致后采信——
     测试参数 CIR=0.5 → **绿 26/黄 10/红 12**；整形 Q=8000 → **发送 47/尾丢弃 1/峰值 8,000 B/
     最大时延 48 ms**（t=250 九包齐至 9,000 B > Q → 末位 1 包尾丢弃）。
  2. **「端系统反应」对照行**（s5「预测并验证」note 的实验化）：监管丢包→发送端收到丢包信号
     （重复确认/超时）→快速重传/降窗**端到端**收敛 vs 整形不丢包→流保持速率但经历额外时延与
     抖动→**接收端**播放缓冲加深；表述随本次判定条件化（红 0/丢 0 时为「若出现红丢包/本次不丢包」，
     红 12/丢 1 时为「红 12 个被丢/本次 1 个尾丢弃」）。s5 note 与实验嵌入块 note 加交叉引用。
  3. 可选「对照流量预设 2–3 组」——**径拒**：「场景按钮改参 + 按当前参数对照」组合已完整覆盖
     判定迁移演示（全绿/见红/尾丢弃三组判定均可一步达成），新增预设按钮属 UI 冗余，宁少勿滥。
- **测验批改全章遍历（任务 3，r3 遗留 2 收尾）**：smoke 与浏览器回归各做 8 章数据驱动遍历——
  逐章按 COURSE_DATA 全对勾选→提交→满分 + 逐卡 good（共 **53 题** answer 一致性批改；
  ch1/ch6/ch8 判分语义维持 r4 深覆盖断言）。遍历同时校验题卡数=数据题数、8 章共 53 题与首页统计一致。
- **「27 个骨干直联点」一手出处核实（任务 4）**：
  - 核实结果：《中国 IPv6 发展报告（2025）》报告文本作「**全国27个骨干网直联点全部开通IPv6，
    IPv6网间带宽达45.80Tbps**，截至2025年9月，全部骨干网直联点IPv6流量占比达28.25%」——
    经新浪财经全文转载页（2025-10-29，注明引央视新闻）**curl+grep 逐字核实**；华为 JDC 白皮书
    镜像、百度百科词条文本一致（三处转载同源，均溯至专家委员会发布文本）。
  - 维持口径：专家委员会未发布官方 PDF（r4 已登记「以文字发布，第三方镜像 PDF 不采」），
    故全文转载页为目前可核的**最接近全文**文本；ch1 来源新增该条（note 如实标注转载性质）。
  - 措辞注记（维持 r4 发现）：报告原文作「骨干**网**直联点」，课件/正文简称「骨干直联点」。
  - **后续发展（仅留档，不入正文）**：《中国 IPv6 发展报告（2026）》（2026 年底发布）提及
    「**28 个骨干直联点**默认开启 IPv6 服务」（segmentfault 国科云文章，经 curl 核实该句存在；
    二手自媒体来源，未获官方原文互证）——不影响 ch1 的 2025 版口径（数据截至 2025-09）；
    若下轮找到官方原文可再评估是否加注。
- **validate 链接文字一致性升错误级（任务 5）**：r3 以警告级引入、r4 实测 0 误报，本轮按
  r3/r4 报告建议升为错误级（err）；判定启发式（包含/泛指/特征片段三条件）不变，升级后实测仍 0 误报。
- **回归**：smoke 96→**103**（场景计数更新、端系统反应行 1、按当前参数对照 4、全章遍历 2、
  头注更新）；浏览器回归 296→**306**（端系统反应行 1、按当前参数对照 6、reducedMotion 终态 1、
  控制条断言移至 no-preference 页面〔计数不变〕、测验全章遍历 2、场景计数更新）；
  端口 8101→**8110**（任务书指定）。
- **径正/按语**：
  1. r4 报告称已径正「r3 脚本头注释 20 条路由笔误」——实测 r4 脚本头注释仍作「20 条 hash 路由」
     （console.log 已为 25，头注释漏改）；本轮径改头注释为 25。
  2. 自查留档：本轮手推 CIR=0.5 监管侧初稿得 绿25/黄10/红13——**误以为黄报文扣 Tc**；
     独立毫秒步进实现与复核手推均为 绿26/黄10/红12（黄报文只扣 Te，Tc 保留）。
     以脚本为准，初稿笔误留档（项目文件不受影响，期望值以三法一致值写入断言）。
  3. 本轮曾引入注释笔误「r3-*/r4-*」（`*/` 会终止块注释致语法错误），node --check 即时抓出并修复
     ——回归脚本语法检查前置为硬纪律。
