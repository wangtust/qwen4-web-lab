/* ch3.js — 第3章 Internet 单播路由（依据 第3章 Internet单播路由.pptx，pp.1–118） */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch3 = {
  id: "ch3", num: 3,
  title: "Internet 单播路由",
  sourceFile: "第3章 Internet单播路由.pptx",
  pageRange: [1, 118],
  tagline: "转发与选路分工、AS 分层、RIP 的距离向量、OSPF 的链路状态、BGP 的策略路由——以及它们共同的敌人：环路。",
  objectives: [
    "区分“转发”与“路由选择”：控制平面建表、数据平面查表（课件 pp.5–7）",
    "完成 RIP 路由表更新与环路（计数到无穷）的逐步推演（课件 pp.14–26）",
    "说出 OSPF 邻居状态、五种报文、DR/BDR 作用与 cost 计算（课件 pp.36–57）",
    "用 SPF 两阶段与区域/特殊区域规则解释 OSPF 的可扩展性（课件 pp.58–94）",
    "复述 BGP 邻居建立、通告原则与选路属性链（课件 pp.95–118）",
    "（补充）区分“度量”与“策略”：IGP 求最优、BGP 求可控",
  ],
  caseStage: {
    title: "问路：每一跳如何决定下一步",
    text: "你的分组离开本机后，每一跳路由器只做一件事：查转发表、选下一跳（s1 的 LPM 实验）。域内靠 OSPF/RIP 学拓扑，域间靠 BGP 谈政策（s2–s6）。整条路径是几十个“问路”决策的串联。",
  },
  sections: [
    {
      id: "s1", title: "转发 vs 路由选择：路由器的两张表", pages: [2, 9],
      summary: "路由选择处理机跑协议建路由表，转发表下沉到线卡指导逐跳转发；最长前缀匹配是查表的灵魂。",
      blocks: [
        { t: "p", text: "课件把路由器拆成两个世界（pp.5）：**路由选择**（控制平面）——路由选择处理机运行路由选择协议，维护**路由表**；**分组转发**（数据平面）——输入/输出端口与交换结构依据**转发表**逐跳处理分组。路由表是“知识”，转发表是“为查表优化过的索引”（如前缀→出接口/下一跳的紧凑结构）。" },
        { t: "p", text: "路由器内部交换结构有三种（pp.6）：经**存储器**（交换速度受存储器带宽限制）、经**互连网络**（crossbar，扩展性好、控制复杂）、经**总线**（共享广播、最简单也最易成瓶颈）。" },
        { t: "table", caption: "路由表表项的五要素（课件 pp.7 示例整理）", mono: true, head: ["目的 IP（网络）", "子网掩码", "下一跳 IP", "Metric", "接口"], rows: [
          ["202.117.1.0", "255.255.255.0", "202.117.1.1", "0", "Port1（直连）"],
          ["202.117.1.0", "255.255.0.0", "202.117.2.1", "1", "Port2"],
          ["202.112.0.0", "255.255.0.0", "202.112.3.1", "1", "Port3"],
        ] },
        { t: "p", text: "表项按粒度分三类（pp.7）：**主机路由**（到特定主机，/32）、**网络路由**（到某网段）、**默认路由**（未匹配任何表项时的兜底，0.0.0.0/0）。查表规则是**最长前缀匹配**：目的地址与每个表项掩码按位与，等于该表项网络号即命中；命中多条时取**前缀最长**者——更具体的表项优先。" },
        { t: "lab", id: "lpm", note: "动手做最长前缀匹配：192.0.2.162 同时命中 /24、/26、/28 与默认路由，观察为何 /28 胜出；也可增删表项验证。" },
        { t: "p", text: "**分层路由**的动因（pp.8）：若所有路由器都知道所有网络，路由表爆炸、交换路由信息的带宽饱和；且单位不愿泄露内部拓扑。解法是把 Internet 切成层级（pp.9 图例；今天体现为 AS 与 OSPF 区域，见 s2、s5）。" },
      ],
      sources: [
        { name: "RFC 1812", url: "https://www.rfc-editor.org/info/rfc1812", note: "IPv4 路由器要求（转发/控制平面行为的规范）" },
        { name: "CMU 15-441（F16）", url: "https://www.cs.cmu.edu/~prs/15-441-F16/", note: "任务指定参考课程" },
      ],
      glossary: [
        { term: "控制平面/数据平面", en: "control plane / data plane", def: "建表与查表的分工：协议运算在控制平面，逐跳转发在数据平面。" },
        { term: "最长前缀匹配", en: "longest prefix match", def: "查表规则：命中表项中前缀最长（最具体）者胜出。" },
        { term: "默认路由", en: "default route", def: "0.0.0.0/0，所有更具体表项都不匹配时的兜底表项。" },
      ],
    },
    {
      id: "s2", title: "自治系统与 IGP/EGP 分工", pages: [10, 13],
      summary: "AS 是同一策略下的设备集合；域内 IGP（RIP/OSPF）求拓扑最优，域间 EGP（BGP）传递可达与策略。",
      blocks: [
        { t: "p", text: "**自治系统 AS**：同一组织管理下、对其他 AS 表现单一一致路由策略的设备集合（课件 pp.11）。AS 号 1–65535，64512–65535 为私有。课件举例：中国电信 163 AS4134、CN2 AS4809、网通 AS9929（幻灯片口径，AS 号以 RIR/路由库为准）。" },
        { t: "table", caption: "两类路由算法与两类协议（整理自课件 pp.10、12）", head: ["", "距离向量（DV）", "链路状态（LS）"], rows: [
          ["交换内容", "相邻路由器间周期交换**各自路由表**", "**洪泛链路状态**，全网收敛到同一 LSDB"],
          ["视角", "只知邻居告诉我的距离（“道听途说”）", "拥有全图，自行 SPF 计算"],
          ["代表协议", "RIP（s3）", "OSPF（s4）"],
          ["域间协议", "BGP-4（s6）：路径矢量、携带策略属性，跨 AS 传递可达性", "—"],
        ] },
        { t: "fig", kit: "topo", caption: "分层路由结构（依据课件 pp.9、13 主题重绘）：AS 内部跑 IGP，AS 之间跑 BGP；骨干/主干分级。", params: { w: 640, h: 280, nodes: [
          { id: "as1", x: 120, y: 80, label: "AS100（企业网）", type: "cloud" },
          { id: "as2", x: 320, y: 80, label: "AS200（ISP-A）", type: "cloud" },
          { id: "as3", x: 520, y: 80, label: "AS300（ISP-B）", type: "cloud" },
          { id: "r1", x: 120, y: 200, label: "边界路由器", type: "router" },
          { id: "r2", x: 320, y: 200, label: "边界路由器", type: "router" },
          { id: "r3", x: 520, y: 200, label: "边界路由器", type: "router" },
        ], edges: [
          { a: "r1", b: "as1", label: "IGP" }, { a: "r2", b: "as2", label: "IGP" }, { a: "r3", b: "as3", label: "IGP" },
          { a: "r1", b: "r2", label: "EBGP" }, { a: "r2", b: "r3", label: "EBGP" } ] } },
        { t: "p", text: "**IGP**（内部网关协议）在一个 AS 内部使用，用得最多的是 RIP 与 OSPF；**EGP**（外部网关协议）在 AS 边界之间传递路由信息，当今几乎唯一的事实标准是 **BGP-4**（课件 pp.12）。一句话分工：**IGP 负责“怎么走得快”，BGP 负责“愿不愿意走、走不走得到”**——前者是度量问题，后者是策略问题（本章 s6 详展）。" },
        { t: "note", kind: "history", title: "EGP 协议 ≠ 今天的 BGP", text: "历史上真有一个叫 EGP 的协议（RFC 904，1984，边界网关协议初代），1990 年代被 BGP 取代（RFC 1771 → 现行 RFC 4271）。课件用 EGP 泛指“外部网关协议”这一角色；提到具体协议时注意区分时代。" },
      ],
      sources: [
        { name: "RFC 4271", url: "https://www.rfc-editor.org/info/rfc4271", note: "BGP-4 现行规范（取代 RFC 1771）" },
        { name: "RFC 904", url: "https://www.rfc-editor.org/info/rfc904", note: "历史 EGP 协议（对照用）" },
      ],
      glossary: [
        { term: "自治系统", en: "autonomous system (AS)", def: "同一行政/策略域下的路由设备集合；以 AS 号区分。" },
        { term: "IGP", en: "interior gateway protocol", def: "AS 内部路由协议：RIP、OSPF、IS-IS 等。" },
        { term: "EGP/BGP", en: "external gateway protocol", def: "AS 之间路由协议；现指 BGP-4。" },
      ],
    },
    {
      id: "s3", title: "RIP：距离向量的得与失", pages: [14, 35],
      summary: "hop 计数、15 跳上限、30 秒全表交换；慢收敛、坏消息传播慢、环路靠抑制与最大跳数兜底；v2 补上掩码与组播。",
      blocks: [
        { t: "p", text: "**RIP** 是 IGP 中最先广泛使用的协议，分布式**距离向量**算法：每台路由器维护“到自己到每个目的网络的距离”（课件 pp.14）。距离=**跳数**：直连网络 0；非直连 = 经过路由器数 + 1；**最多 15 个路由器，16 跳即不可达**；只选最少跳、不用多条路由（pp.15）。三个要点（pp.16）：仅与**相邻**路由器交换；交换**自己的全部路由表**；**固定 30 秒**周期。" },
        { t: "steps", items: [
          { t: "初始（pp.18）", d: "R1/R2/R3 各自发现直连网段：R1 知 10.0.0.0、20.0.0.0；R2 知 20.0.0.0、30.0.0.0；R3 知 30.0.0.0、40.0.0.0，metric 全 0。" },
          { t: "第一个 30s（pp.19）", d: "各路由器向邻居发整表。R1 收到 R2 的表（含 30.0.0.0:1、10.0.0.0:1 等）：对**表中没有**的目的网段，加 1 跳写入——R1 得 30.0.0.0 → 下一跳 20.0.0.2、metric 1；对**已有**的 20.0.0.0 直连项不动。" },
          { t: "第二个 30s（pp.20）", d: "R2 的表里已有 40.0.0.0:1（来自 R3）。R1 据此更新：40.0.0.0 → 经 20.0.0.2、metric 2；同时 R1 的 10.0.0.0 若从 R3 收到 metric 1 的更新，则保留自己的 0 跳直连项（**同一目的、来自原下一跳或更优者才改**，否则忽略，见 pp.17 流程图）。" },
          { t: "结论", d: "距离向量是“迭代的好消息”：好消息（更短路径）传播快，坏消息（链路断开）要靠计数到无穷慢慢爬——见下。" },
        ] },
        { t: "h3", text: "四个定时器与环路治理（课件 pp.21–26）" },
        { t: "table", caption: "RIP 定时器（pp.21–22）", mono: true, head: ["定时器", "时长", "作用"], rows: [
          ["更新计时器", "30 s", "周期发送整表更新"],
          ["无效计时器", "180 s", "180 s 没收到某路由的更新 → 跳数记 16（标记无效）"],
          ["刷新（删除）计时器", "再 60 s", "记 16 后 60 s 仍无更新 → 从路由表删除"],
          ["抑制计时器", "180 s", "某目的距离**增加或变不可达**时启动；超时前忽略关于它的更新，防抖"],
        ] },
        { t: "steps", items: [
          { t: "坏消息场景（pp.23–26）", d: "R2 直连的 40.0.0.0 断开。R2 先把它标 16；但 R1 在 R2 标记前发的“40.0.0.0 跳数 1”更新影响下，把经 R2 的路由改成 2 跳、再 3 跳……**计数到无穷**，直到 16 才停——期间分组在 R1/R2 之间**绕圈**（路由环路）。" },
          { t: "缓解手段", d: "最大跳数 16 是兜底；抑制计时器防止抖动放大；课件 pp.17 流程图还隐含“来自同一源地址才信任更新”的规则（防旧信息误导）。根本解法是换算法：链路状态（s4）让每台路由器拥有全图，坏消息一次洪泛即全网知晓。" },
        ] },
        { t: "fig", kit: "atopo", caption: "计数到无穷动画：坏消息（链路断开）在距离向量协议里如何被逐步放大（课件 pp.23–26 的动画版）。", params: { w: 640, h: 240, nodes: [
          { id: "r1", x: 120, y: 140, label: "R1", type: "router" },
          { id: "r2", x: 400, y: 140, label: "R2", type: "router" },
          { id: "n", x: 560, y: 60, label: "40.0.0.0", type: "host" },
        ], edges: [
          { a: "r1", b: "r2" }, { a: "r2", b: "n", dash: true },
        ], msgs: [
          { from: "r1", to: "r2", label: "旧更新：40.0.0.0 跳=1", step: 1, cap: "坏消息场景：R2 到 40.0.0.0 的直连链路已断（虚线）；但 R1 的旧更新（跳=1）先到。" },
          { from: "r2", to: "r1", label: "R2 改：跳=2 经 R1", step: 2, cap: "R2 相信了 R1，把距离改成 2 跳——“距离”开始往上爬。" },
          { from: "r1", to: "r2", label: "R1 改：跳=3 经 R2", step: 3, cap: "R1 转而相信 R2 改成 3 跳：两边互相强化坏消息（来自不同源的更新被无条件信任）。" },
          { from: "r2", to: "r1", label: "跳=4 … 直到 16", step: 4, color: "#b07d1a", cap: "计数到无穷：直到 16（不可达）才停，期间分组在 R1/R2 之间绕圈（路由环路）。缓解：抑制计时器、水平分割；根治换链路状态算法。" },
        ] } },
        { t: "h3", text: "RIPv1 与 RIPv2（课件 pp.27–32）" },
        { t: "table", caption: "版本对比（整理自课件 pp.27、31）", head: ["", "RIPv1", "RIPv2"], rows: [
          ["类别性", "有类：更新**不带**子网掩码", "无类：更新**携带**子网掩码"],
          ["更新目的地址", "广播 255.255.255.255", "组播 224.0.0.9"],
          ["不连续子网", "不支持（自动汇总到有类主网，pp.29–30）", "支持（携带掩码，pp.31–32）"],
          ["报文扩展", "—", "路由标记、子网掩码、下一跳字段（pp.31）"],
        ] },
        { t: "p", text: "**不连续子网**（pp.29）：同一主网划分的子网被其他网络隔开。RIPv1 在边界自动汇总成主网（如 10.0.0.0/8），对端收到两条同前缀路由造成歧义；RIPv2 带掩码后各 /24 明细可区分（pp.32）。" },
        { t: "note", kind: "myth", title: "误区：RIP 的“距离”可以是带宽或时延", text: "RIP 的距离**只有跳数**一个维度（pp.15）。带宽/时延/负载作为度量是 EIGRP（Cisco 私有）或 OSPF cost（pp.44）等协议的事。把 RIP 说成“支持多种度量”是常见错误。" },
        { t: "note", kind: "extra", title: "补充：为什么 RIP 不适合大型网络", text: "课件 pp.33–35 为图片页（主题：规模扩大、可靠性要求、异构化）。文字结论：15 跳上限、30 秒整表交换的开销、慢收敛与环路倾向，使 RIP 只适合小型网络；这也是 OSPF 取代它的历史原因（核实记录见 notes/verify.md：RFC 2453 为 RIPv2 现行规范，RIPv1 的 RFC 1058 已是 HISTORIC）。" },
      ],
      sources: [
        { name: "RFC 2453", url: "https://www.rfc-editor.org/info/rfc2453", note: "RIPv2 现行规范（取代 RFC 1723）" },
        { name: "RFC 1058", url: "https://www.rfc-editor.org/info/rfc1058", note: "RIPv1 原始文档（HISTORIC）" },
      ],
      glossary: [
        { term: "距离向量", en: "distance vector", def: "以“到目的的距离+下一跳”为代表的分布式路由算法；周期交换整表。" },
        { term: "计数到无穷", en: "count to infinity", def: "距离向量环路坏消息逐步放大直至无穷（RIP 以 16 封顶）的现象。" },
        { term: "不连续子网", en: "discontiguous subnet", def: "同一主网的子网被异网隔开的拓扑；有类协议自动汇总会破坏其可达性。" },
      ],
    },
    {
      id: "s4", title: "OSPF（上）：邻居、LSDB 与 DR", pages: [36, 57],
      summary: "洪泛链路状态换全图；Hello 建邻居、DD/LSR/LSU/LSAck 同步 LSDB；MA 网络靠 DR/BDR 把邻接数从 N(N−1)/2 降到 N。",
      blocks: [
        { t: "p", text: "**OSPF 思想**（课件 pp.36）：路由信息传递与路由计算**分离**——先全网同步链路状态数据库（LSDB），再各自用 **SPF（最短路径优先）** 计算；以**累计链路开销**为选路参考值。与 RIP 的根本差别：它交换的不是“路由表”，而是“地图碎片”。" },
        { t: "p", text: "**Router ID**（pp.38）：32 位无符号整数、格式同 IP 地址，AS 内唯一标识一台 OSPF 路由器；选举规则：手动配置优先（建议）→ 无则取 Loopback 最大 IP → 再无则物理接口最大 IP；改 Router ID 需重置 OSPF 进程。" },
        { t: "steps", items: [
          { t: "Hello 三作用（pp.39）", d: "邻居发现（自动发现邻接路由器）、邻居建立（参数协商）、邻居保持（keepalive 检测存活）。Hello 以**组播 224.0.0.5** 发送（pp.40）。" },
          { t: "邻居状态（pp.40）", d: "Down（没收到任何信息）→ Init（收到 Hello 但自己的 Router ID 不在对方邻居列表里，尚未双向）→ 2-Way（自己的 Router ID 出现在对方 Hello 邻居列表中，双向通信成立）。后续 ExStart/Exchange/Loading/Full 属 LSDB 同步阶段（pp.47–48 状态机为图片页）。" },
          { t: "五种报文（pp.46）", d: "Hello（发现/维持邻居、选 DR/BDR）；DD（数据库描述，交换 LSDB **摘要**）；LSR（请求特定链路状态）；LSU（链路状态更新，承载详细 LSA）；LSAck（确认 LSU）。" },
          { t: "链路状态内容（pp.41）", d: "链路类型、接口 IP 与掩码、所连邻居、带宽（开销）。不同链路类型的代价计算、可用邻居关系、传播范围完全不同（pp.41–43 网络类型：BROADCAST、NBMA、P2P、PTMP 等）。" },
        ] },
        { t: "anim", caption: "OSPF 邻接→LSDB→SPF→转发表串接动画（两路由器，课件 pp.39–66 主题的动画版）：Hello 建邻→DBD 摘要→LSR/LSU/LSAck 同步→Full→各自 SPF→装入转发表。", html: `<svg viewBox="0 0 640 350" width="640" height="350" role="img" xmlns="http://www.w3.org/2000/svg">
<rect x="120" y="10" width="100" height="28" rx="5" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="170" y="29" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">R1</text>
<rect x="420" y="10" width="100" height="28" rx="5" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="470" y="29" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">R2</text>
<line x1="170" y1="38" x2="170" y2="240" style="stroke:var(--line);stroke-width:1.4;stroke-dasharray:3 4"/><line x1="470" y1="38" x2="470" y2="240" style="stroke:var(--line);stroke-width:1.4;stroke-dasharray:3 4"/>
<g data-rv="1"><line x1="170" y1="56" x2="466" y2="56" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#oa)"/><text x="320" y="50" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">Hello → 224.0.0.5（发现/保持邻居）</text><line x1="470" y1="72" x2="174" y2="72" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#oa)"/><text x="320" y="88" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">状态：Down → Init → 2-Way（双向成立）</text></g>
<g data-rv="2"><line x1="170" y1="106" x2="466" y2="106" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#oa)"/><line x1="470" y1="122" x2="174" y2="122" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#oa)"/><text x="320" y="100" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">DBD 摘要互换（ExStart/Exchange：协商主从、比 LSDB 目录）</text></g>
<g data-rv="3"><line x1="170" y1="142" x2="466" y2="142" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#oa)"/><text x="320" y="136" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">LSR：请求我缺的那几条 LSA</text><line x1="470" y1="158" x2="174" y2="158" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#oa)"/><text x="320" y="174" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">LSU：携带详细 LSA</text><line x1="170" y1="190" x2="466" y2="190" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#oa)"/><text x="320" y="206" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">LSAck：确认收到 LSU</text></g>
<text data-rv="4" x="320" y="228" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--ink-strong)">→ Loading → Full：双方 LSDB 完全同步</text>
<g data-rv="5"><line x1="170" y1="240" x2="250" y2="258" style="stroke:var(--muted);stroke-width:1.4" marker-end="url(#om)"/><line x1="470" y1="240" x2="390" y2="258" style="stroke:var(--muted);stroke-width:1.4" marker-end="url(#om)"/><rect x="170" y="262" width="300" height="30" rx="5" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/><text x="320" y="282" text-anchor="middle" style="font-size:11px;fill:var(--ink-strong)">各自对 LSDB 跑 SPF（Dijkstra）→ 最短路径树</text></g>
<g data-rv="6"><line x1="320" y1="292" x2="320" y2="306" style="stroke:var(--muted);stroke-width:1.4" marker-end="url(#om)"/><rect x="140" y="310" width="360" height="32" rx="5" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="320" y="331" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">最优路由→路由表→转发表：如 10.0.0.0/24 via R2 cost 3</text></g>
<defs><marker id="oa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker><marker id="om" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--muted)"/></marker></defs>
<span data-cap="1" hidden>步骤 1：Hello 组播（224.0.0.5）发现邻居并维持；状态走到 2-Way 表示双向通信成立。</span>
<span data-cap="2" hidden>步骤 2：Exchange 阶段互换 DBD（数据库描述=LSDB 摘要），比较谁"更新"。</span>
<span data-cap="3" hidden>步骤 3：Loading 阶段：LSR 点名请求缺失 LSA → LSU 给详情 → LSAck 确认，直到全量同步。</span>
<span data-cap="4" hidden>步骤 4：Full 状态：LSDB 一致——这是 SPF 的输入。</span>
<span data-cap="5" hidden>步骤 5：每台路由器**独立**用同一 LSDB 跑 SPF，得到以它为根的最短路径树（不是互相分发路由表）。</span>
<span data-cap="6" hidden>步骤 6：最优路由进路由表，再下沉为转发表（FIB）指导逐跳转发；与 RIP"交换路由表"形成对照。</span>
</svg>` },
        { t: "note", kind: "tip", title: "预测并验证：广播网 vs 点到点", text: "先预测：R1、R2、R3 同在一条**广播**网段上，R1 会与谁建立**邻接**？——只与 **DR 和 BDR**（DROTHER 之间只到邻居、不邻接，pp.50–53）；若这条链路是**点到点**（如 PPP），则邻居之间**直接邻接**、不选 DR/BDR。推论：广播网靠 DR 把 N(N−1)/2 个邻接降为约 N 个；P2P 无需选举。" },
        { t: "p", text: "**度量**（pp.44）：接口 cost = 参考带宽 ÷ 实际带宽，**只取整数位、小于 1 取 1**；路径开销 = 所有**出接口** cost 之和。修改方式：直接改接口 cost，或改参考带宽（全网必须一致）。默认参考带宽下吉比特接口 cost 会被压成 1——这正是“改参考带宽”存在的理由。" },
        { t: "p", text: "**MA 网络的问题与 DR/BDR**（pp.50–52）：N 台路由器全互连需 N(N−1)/2 个邻接关系，LSA 重复洪泛浪费资源。解法：选举 **DR**（指定路由器）与 **BDR**（备份）：其他路由器只与 DR/BDR 建邻接，LSA 经 DR 汇总转发；DR 故障由 BDR 顶上。选举规则（pp.52）：接口 **DR 优先级大者优**；优先级相同比 **Router ID 大者优**；**选举结果稳定不变**（即便后来出现更优者也不 preempt）。" },
        { t: "p", text: "**邻居 ≠ 邻接**（pp.53）：邻居=Hello 互通；邻接=LSDB 同步完成。P2P/P2MP 网络上邻居进一步邻接；广播/NBMA 网络上**非 DR/BDR 之间只到邻居**，它们与 DR/BDR、以及 DR 与 BDR 之间才邻接。邻接完成才进入 SPF 计算。" },
        { t: "table", caption: "LSA 类型速查（整理自课件 pp.49、89；errata 见下）", mono: true, head: ["类型", "名称", "产生者 / 描述对象", "泛洪范围（依课件+RFC 2328）"], rows: [
          ["1", "Router-LSA", "每台路由器；描述自身链路", "区域内"],
          ["2", "Network-LSA", "DR；描述 MA 网络与 Attached 路由器", "区域内"],
          ["3", "Summary-LSA（网络）", "ABR；描述到目的网络的开销", "区域间（入区域）"],
          ["4", "Summary-LSA（ASBR）", "ABR；描述如何到达 ASBR", "区域间"],
          ["5", "AS-External-LSA", "ASBR；描述外部引入路由", "除 Stub 类区域外全域"],
          ["7", "NSSA-LSA", "NSSA 内 ASBR；外部路由，ABR 可转 5 类", "NSSA 区域内"],
        ] },
        { t: "note", kind: "extra", title: "勘误：课件 pp.93–94 的 LSA 类型说法与 RFC 不符", text: "课件称存在“Group Membership LSA（Type-6）”并把 Opaque 作用域写成 9=AS、10=区域、11=链路。核实（RFC 2328/5250 体系）：OSPFv2 标准中**类型 6 未定义**（组播成员信息属 MOSPF 实验范畴）；**Opaque-LSA 的作用域恰相反：Type 9=链路、Type 10=区域、Type 11=AS**。本表按标准口径给出；课件原文作为历史材料保留在此对照。" },
      ],
      sources: [
        { name: "RFC 2328", url: "https://www.rfc-editor.org/info/rfc2328", note: "OSPFv2 现行规范（取代 RFC 2178/1583 等）；LSA 类型与状态机权威出处" },
        { name: "RFC 5250", url: "https://www.rfc-editor.org/info/rfc5250", note: "OSPFv2 LSA 头部扩展（Opaque 类型与泛洪作用域）" },
      ],
      glossary: [
        { term: "LSDB", en: "link-state database", def: "全网一致的链路状态数据库；SPF 计算的输入。" },
        { term: "DR/BDR", en: "designated router / backup", def: "MA 网络中代表全网同步 LSA 的角色；选举稳定不抢占。" },
        { term: "Router ID", en: "router identifier", def: "32 位唯一标识；Loopback 最大 IP 优先的选举规则。" },
        { term: "cost", en: "cost", def: "OSPF 度量：参考带宽/接口带宽取整、最小 1；路径为出接口 cost 累加。" },
      ],
    },
    {
      id: "s5", title: "OSPF（下）：SPF、区域与特殊区域", pages: [58, 94],
      summary: "SPF 两阶段建树求最短路；区域分割故障域并缩小 LSDB；骨干区域规则与虚连接防环；Stub/NSSA 家族为低端设备减负。",
      blocks: [
        { t: "p", text: "**SPF 两阶段**（课件 pp.58）：Phase 1 依据 Router-LSA 的 P2P/TransNet 链路与 Network-LSA 构建 **SPF 树干**（以本路由器为根的最短路径树）；Phase 2 在树干上叠加 Stub 链路与 Network-LSA 的路由信息，从根按入树顺序依次计算**最优路由**。等价开销可形成等价负载分担路由。" },
        { t: "lab", id: "dijkstra", note: "逐步执行 SPF 的数学内核 Dijkstra：6 节点拓扑上观察“选最小→松弛→更新”如何长出一棵最短路径树（对应 OSPF 的 Phase 1）。" },
        { t: "p", text: "**区域划分**（pp.68–69）：单区域过大 → 内存/CPU 消耗大、任一故障全区域重算。划分后设备只需同步**本区域** LSDB；角色分**区域内路由器 IR**（所有接口同区域）与**区域边界路由器 ABR**（接口跨区域）。OSPF 路由优选进系统路由表还要与其他方式（静态、其他协议）比优先级（pp.66）。" },
        { t: "steps", items: [
          { t: "区域间路由（pp.70–71）", d: "ABR 把区域内路由封装成**三类 LSA**发布到其他区域；接收方根据 Adv rtr 判断 ABR、按 Ls id/Net mask/Metric 计算累计开销；多 ABR 公告同一网段时取累计开销最小者，相同则等价负载分担。" },
          { t: "区域间环路与防环（pp.72–73）", d: "三类 LSA 若允许非骨干区域互传，会形成“区域间路由环路”。防环规则：**骨干区域（Area 0）唯一**；所有非骨干区域**直连骨干**；ABR 至少一个接口在骨干；非骨干之间通信**必须经骨干中转**；**从骨干传来的三类 LSA 不再传回骨干**。" },
          { t: "虚连接（pp.74–75）", d: "历史规划违背防环规则时的补救：让物理上未直连骨干的区域**逻辑上**接入骨干。条件：建立在**共享一个共同区域**的两台 ABR 之间，且二者之一连着骨干区域；也用于备份冗余。骨干区域须**逻辑连续**即可。" },
          { t: "外部路由（pp.76–81）", d: "ASBR 引入外部路由产生**五类 LSA**；ABR 产生**四类 LSA**描述如何到 ASBR。次优路径问题用五类 LSA 的 **Forwarding Address** 解决：FA 非 0 时直接以 FA 为下一跳（pp.80–81 例）。" },
          { t: "特殊区域（pp.82–89）", d: "**Stub**：不接受外部路由（无 ASBR、骨干不可为 Stub、虚连接不可穿越）；**Totally Stub**：连三类 LSA 也不收，靠 ABR 下发缺省路由；**NSSA**：允许本区域引入外部路由（**七类 LSA**，仅区域内泛洪；ABR 选择性转五类；多 ABR 时由 **Router ID 最大者**转换），同时不学其他区域的外部路由；**Totally NSSA**：再禁三类 LSA 泛洪。代价：可能出现经骨干绕行的次优路径（pp.86）。" },
          { t: "更新机制（pp.90）", d: "LSA **1800 s** 定时刷新、**3600 s** 失效；链路变化**触发更新**立即发送——与 RIP 的周期整表形成对照：OSPF 只在变化时洪泛摘要/详情。" },
        ] },
        { t: "note", kind: "tip", title: "把 OSPF 记成四句话", text: "① 洪泛地图、各自计算（LSDB+SPF）；② 代价是出接口 cost 累加；③ 区域分割故障域，骨干 Area 0 是枢纽；④ 特殊区域为边缘设备做减法。RIP 的“听说路由”对比 OSPF 的“看图路由”，是两种世界观。" },
      ],
      sources: [
        { name: "RFC 2328", url: "https://www.rfc-editor.org/info/rfc2328", note: "区域、SPF、Stub/NSSA 与定时器（1800/3600）的规范出处" },
        { name: "RFC 3101", url: "https://www.rfc-editor.org/info/rfc3101", note: "NSSA 现行规范（取代 RFC 1587）" },
      ],
      glossary: [
        { term: "ABR", en: "area border router", def: "连接多区域的 OSPF 路由器；产生三类/四类 LSA。" },
        { term: "ASBR", en: "autonomous system boundary router", def: "引入外部路由的 OSPF 路由器；产生五类 LSA。" },
        { term: "SPF", en: "shortest path first", def: "即 Dijkstra 算法；OSPF 用它从 LSDB 计算最短路径树。" },
        { term: "Stub 区域", en: "stub area", def: "不接受外部（及 Totally Stub 下区域间）LSA 的区域，靠缺省路由出去。" },
      ],
    },
    {
      id: "s6", title: "BGP：策略之网", pages: [95, 118],
      summary: "跨跳 TCP 179 手工建邻；EBGP/IBGP 分工；只发最优、IBGP 水平分割；用 AS-Path/Local-Pref/MED 等属性把“政策”写进路由。",
      blocks: [
        { t: "p", text: "**BGP 特征**（课件 pp.96–97）：AS 内用 IGP 发现路由，AS 间用 BGP 传递和控制路由；BGP **可跨多跳建邻居**（不要求直连），并设计了大量**属性**随路由携带，以实现按需控制与优选。邻居发现（pp.98）：先启动的一端用**随机端口向对端 179 端口发起 TCP 连接**；BGP **不能用组播发现邻居**（与 RIP/OSPF 不同），只能**手工指定邻居**。" },
        { t: "table", caption: "EBGP 与 IBGP（整理自课件 pp.99–101、113）", head: ["", "EBGP", "IBGP"], rows: [
          ["对象", "不同 AS 之间的 BGP 路由器", "相同 AS 内部"],
          ["建邻地址", "一般用直连接口 IP", "一般用 Loopback 地址（可达即 UP，稳定）"],
          ["Next Hop 改写", "发布给 EBGP 邻居时改为建立会话的接口 IP", "通告 EBGP 学来的路由时**不改**下一跳（pp.113）"],
          ["作用", "AS 之间交换可达与政策", "把外部路由传遍 AS 内部"],
        ] },
        { t: "p", text: "**路由生成**（pp.103–104）：`network` 命令逐条把 IP 路由表中**已存在**的路由引入 BGP；`import-route` 按运行中的协议（RIP/OSPF/ISIS）或直连/静态引入。**通告原则**（pp.105–108）：① 多条有效路由只把**最优**一条发布给邻居；② EBGP 学来的最优路由发布给**所有** BGP 邻居（含 IBGP 与 EBGP）；③ AS 内传递时 **AS-Path 不变**；④ **从 IBGP 学来的最优路由不再发布给其他 IBGP 邻居**（水平分割，防 AS 内环路）——因此 IBGP 需要全互连或路由反射器（课件未展开，属补充实践）；⑤ 向 EBGP 发布前须与 IGP **同步**，否则产生“路由黑洞”（pp.108）。" },
        { t: "h3", text: "属性与选路（课件 pp.110–118）" },
        { t: "table", caption: "核心属性（整理自课件 pp.110–117）", head: ["属性", "类别", "要点"], rows: [
          ["Origin", "公认必遵", "路由起源：i（network 注入）> e（EGP 学来）> ?（其他，如 import）"],
          ["AS-Path", "公认必遵", "途经 AS 序列：**越短越优**；含本 AS 号则丢弃（**防环**）；IBGP 传递不变"],
          ["Next Hop", "公认必遵", "下一跳；IBGP 通告外部路由时不改（需 IGP 可达该下一跳）"],
          ["Local-Preference", "公认任意", "**仅 IBGP 间有效**、不出 AS；**越大越优**，默认 100；决定“出去”选哪个出口"],
          ["MED", "可选非过渡", "**仅相邻两 AS 间**传递；相当于 IGP 度量，**越小越优**，默认 0；影响“进来”选哪个入口"],
        ] },
        { t: "p", text: "属性类别（pp.110）：公认必遵（Update 必含）、公认任意、可选过渡（不识别但转发）、可选非过渡（不识别即忽略不转发）。**选路原则链**（pp.118，课件顺序）：唯一路由直接优选 → 优先级最高者 → 再比：课件列“Preference_Value 最高”（厂商实现项，RFC 4271 无此属性，见补充）→ **Local_Preference 最高** → 手动聚合 > 自动聚合 > network > import > 对等体学来 → **AS_Path 短** → Origin i>e>? → 同 AS 来源比 **MED 小** → **EBGP 优于 IBGP** → AS_PATH 完全一致且数值全同则**等价负载分担**。" },
        { t: "anim", caption: "三 AS 的 BGP 串接动画：通告→AS_PATH 防环丢弃→LOCAL_PREF 改路→撤回（课件 pp.105–118 主题的动画版；LOCAL_PREF 数值为示例策略，非标准规定）。", html: `<svg viewBox="0 0 640 330" width="640" height="330" role="img" xmlns="http://www.w3.org/2000/svg">
<ellipse cx="110" cy="60" rx="52" ry="24" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.4"/><text x="110" y="64" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">AS1</text>
<ellipse cx="320" cy="60" rx="52" ry="24" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.4"/><text x="320" y="64" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">AS2</text>
<ellipse cx="530" cy="60" rx="52" ry="24" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.4"/><text x="530" y="64" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">AS3</text>
<line x1="162" y1="60" x2="268" y2="60" style="stroke:var(--line);stroke-width:1.5"/><line x1="372" y1="60" x2="478" y2="60" style="stroke:var(--line);stroke-width:1.5"/><line x1="530" y1="84" x2="140" y2="80" style="stroke:var(--line);stroke-width:1.2;stroke-dasharray:4 4"/>
<g data-rv="1"><line x1="150" y1="48" x2="272" y2="48" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#ba)"/><text x="212" y="40" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:var(--accent-deep)">①100.0.0.0/24</text><text x="212" y="66" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:var(--accent-deep)">AS_PATH=(100)</text></g>
<g data-rv="2"><line x1="360" y1="48" x2="482" y2="48" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#ba)"/><text x="424" y="40" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:var(--accent-deep)">②(200,100)</text><line x1="140" y1="76" x2="480" y2="76" style="stroke:var(--muted);stroke-width:1.4" marker-end="url(#bm)"/><text x="310" y="90" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:var(--muted)">②AS1→AS3：(100)</text></g>
<g data-rv="3"><line x1="500" y1="80" x2="150" y2="84" style="stroke:#b42318;stroke-width:1.8" marker-end="url(#br)"/><text x="320" y="106" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:#b42318">③AS3→AS1：(300,100) → AS1 见自身 AS 号 → 丢弃（防环）</text></g>
<g data-rv="4" data-unrv="6"><rect x="60" y="150" width="520" height="66" rx="6" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/><text x="72" y="170" style="font-family:var(--mono);font-size:10.5px;fill:var(--ink-strong)">AS2 表：100/24 via AS1 (100) LP=100 ← 选（AS_PATH 短）</text><text x="72" y="190" style="font-family:var(--mono);font-size:10.5px;fill:var(--ink)">AS2 表：100/24 via AS3 (300,100) LP=200（运维策略设）</text><text x="72" y="208" style="font-size:10px;fill:var(--muted)">LP 仅在 IBGP 间传递、越大越优；默认 100</text></g>
<g data-rv="5"><path d="M 300 120 Q 320 138 340 120" style="fill:none;stroke:var(--accent);stroke-width:1.8" marker-end="url(#ba)"/><text x="320" y="140" text-anchor="middle" style="font-size:10.5px;fill:var(--accent-deep)">⑤ 选路改判：LP 200 &gt; 100 → 去 100/24 的流量改经 AS3 入口</text></g>
<g data-rv="6"><line x1="150" y1="34" x2="272" y2="34" style="stroke:#b07d1a;stroke-width:1.8;stroke-dasharray:5 4" marker-end="url(#bg)"/><text x="212" y="26" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:#8a6116">⑥ withdraw 100.0.0.0/24</text></g>
<defs><marker id="ba" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker><marker id="bm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--muted)"/></marker><marker id="br" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:#b42318"/></marker><marker id="bg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:#b07d1a"/></marker></defs>
<span data-cap="1" hidden>步骤 1：AS1 把本地前缀 100.0.0.0/24 经 EBGP 通告给 AS2，AS_PATH=(100)。</span>
<span data-cap="2" hidden>步骤 2：AS2 通告给 AS3 时追加自身 AS 号 → (200,100)；AS1 也直接通告给 AS3 → (100)。</span>
<span data-cap="3" hidden>步骤 3：AS3 把从 AS1 学来的路由回告 AS1 时带 (300,100)——AS1 在 AS_PATH 里看到自己的 AS 号 → **丢弃**，这是 BGP 的防环规则（标准行为）。</span>
<span data-cap="4" hidden>步骤 4：AS2 有两条路：经 AS1 (100) 与经 AS3 (300,100)。按标准选路规则，AS_PATH 短者优先 → 选经 AS1。</span>
<span data-cap="5" hidden>步骤 5：运维在 AS2 给"经 AS3"的路由设 LOCAL_PREF=200（>默认 100）→ 选路改判走 AS3。**LP 是策略工具：数值与取向日的是运营者决定，标准只规定"越大越优、仅 IBGP 传递"。**</span>
<span data-cap="6" hidden>步骤 6：AS1 撤回（withdraw）该前缀 → AS2/AS3 删除路由；若 AS2 曾把更具体路由聚合发出，还需按规则处理汇总。</span>
</svg>` },
        { t: "note", kind: "tip", title: "预测并验证：标准 vs 示例策略", text: "先预测：若 AS2 **不设** LOCAL_PREF，去 100.0.0.0/24 的流量从哪个 AS 进入？——经 **AS1**（AS_PATH (100) 比 (300,100) 短，标准选路链：PrefVal→LP→聚合来源→AS_PATH→Origin→MED→EBGP>IBGP）。再问：想让流量改走 AS3（比如 AS3 链路更便宜），**标准**允许的最小干预是什么？——在 AS2 内对 AS3 学来的路由设更高 LOCAL_PREF（或反向在 AS1 侧做 AS_PATH prepend / MED 调入口）；**数值本身是示例策略**，不是标准规定。区分点：选路**规则链**是标准（RFC 4271 §9.1.2），**属性取值**是策略。" },
        { t: "note", kind: "extra", title: "补充：度量 vs 策略，BGP 的本质", text: "IGP（RIP/OSPF）在“我知道的全图”里求**度量最优**；BGP 不在全图里——它按**政策**（客户/peer/transit 关系、Local-Pref、MED、AS-Path 过滤）选择**可接受且愿意走**的路径。所以 BGP 路由可能“不是最短路”（例如为了绕开付费 transit）。pp.109 的两个问题（优先选大带宽链路、防拓扑环路）正是政策与防环的动机；AS-Path 防环、Local-Pref 控出口、MED 控入口是三个抓手。“Preference_Value（华为等厂商的本地优先级首选项）”不在 RFC 4271 标准属性内，属实现扩展。" },
        { t: "note", kind: "myth", title: "误区：BGP 是“内部网关协议”或 BGP 会算最短路径", text: "BGP 是**外部**网关协议（尽管 IBGP 会话跑在 AS 内部）；它是**路径矢量**协议——按属性链与政策选路，不跑 Dijkstra、不保证最短路。“BGP 选最短路”是把 IGP 的直觉错置到 BGP 上。" },
      ],
      sources: [
        { name: "RFC 4271", url: "https://www.rfc-editor.org/info/rfc4271", note: "BGP-4 现行规范：消息、状态机、属性与选路算法" },
        { name: "RFC 4271 选路算法", url: "https://www.rfc-editor.org/info/rfc4271#section-9.1.2", note: "Decision process 原文，对照课件 pp.118 顺序" },
        { name: "CMU BGP 讲义（指定链接已 404）", url: "https://www.rfc-editor.org/info/rfc4271", note: "任务给的 CMU 11-BGP.pdf 已失效（见 notes/verify.md），改以 RFC 4271 为一手来源" },
      ],
      glossary: [
        { term: "EBGP/IBGP", en: "external/internal BGP", def: "跨 AS / AS 内的 BGP 会话；后者需全互连或反射器破除水平分割限制。" },
        { term: "AS-Path", en: "AS_PATH", def: "途经 AS 序列属性：防环 + 越短越优。" },
        { term: "Local-Preference", en: "LOCAL_PREF", def: "AS 内出流量政策：越大越优，仅 IBGP 传递。" },
        { term: "路由黑洞", en: "black hole", def: "BGP 与 IGP 不同步时， transit 路由器丢弃“BGP 可达但 IGP 不可达”流量的现象。" },
      ],
    },
  ],
  quiz: [
    { id: "ch3-q1", type: "single", question: "RIP 中“距离 16”的含义是？", options: [
      "距离 16 跳的网络仍可达但很慢",
      "不可达（RIP 最大有效距离为 15 跳）",
      "目的网络需要 16 台路由器",
      "路由被抑制计时器锁定",
    ], answer: [1],
      explain: [
        "错误：16 即 infinity，不转发。",
        "正确：pp.15 明确“最多 15 个路由器，距离 16 相当于不可达”。",
        "错误：跳数与路由器台数无此对应。",
        "错误：抑制是另一机制（pp.22）。",
      ],
      analysis: "15/16 是 RIP 的规模天花板，也是“计数到无穷”的终止值。",
      pages: [15, 26] },
    { id: "ch3-q2", type: "single", question: "【计算题】R1 当前表中 40.0.0.0 的下一跳是 R3（metric 1）。R1 从邻居 R2（**非**该表项的下一跳）收到更新：40.0.0.0 metric 1。按距离向量规则 R1 应如何更新？", options: [
      "不变：自己的 metric 更小",
      "改为经 R2、metric 2（不同来源的更新优先于旧条目）",
      "改为经 R2、metric 1 但启动抑制计时器",
      "丢弃该更新：只信任原下一跳的信息",
    ], answer: [1],
      explain: [
        "错误：距离向量对**不同源**的更新直接覆盖（不比较优劣），这正是环路根源之一。",
        "正确：pp.17/20 流程——条目存在但来自**不同源地址**时，以收到的更新为准：metric = 1+1 = 2，下一跳 R2。",
        "错误：抑制计时器在距离**增加/不可达**时启动；此处覆盖后 metric 由 1 变 2 确属增加——但抑制针对的是“本路由变差”的后续更新过滤，首次覆盖仍发生；选项表述的“改为 1”错误。",
        "错误：只信任原下一跳会漏掉更优新路径（好消息传播被阻断）。",
      ],
      analysis: "关键规则：同一目的、**不同下一跳来源**→ 接受并加 1；**同一来源**→ 无条件信任；**更优 metric 的同源更新**→ 接受。pp.23–26 的环路正是“不同源覆盖”在坏消息上的恶性体现。",
      pages: [17, 19, 20, 23] },
    { id: "ch3-q3", type: "single", question: "【计算题】OSPF 参考带宽配置为 100 Mbit/s，某接口实际带宽 1 Gbit/s，则该接口 cost 为？", options: ["0", "1", "10", "100"], answer: [1],
      explain: [
        "错误：cost 最小为 1，不会为 0。",
        "正确：100/1000 = 0.1，“结果小于 1 时 cost 取 1”（pp.44）。",
        "10 是 1000/100 的误算（分子分母颠倒）。",
        "100 无对应算法。",
      ],
      analysis: "默认参考带宽下高速接口 cost 全被压成 1、丢失区分度——这正是 pp.44“修改参考带宽（全网一致）”的动机。",
      pages: [44] },
    { id: "ch3-q4", type: "multi", question: "关于 OSPF 的 DR/BDR，下列正确的有？（多选）", options: [
      "选举基于接口：DR 优先级大者优先，相同则 Router ID 大者优先",
      "选举结果稳定：后续加入的更高优先级路由器不抢占",
      "非 DR/BDR 路由器之间建立邻接关系以加速同步",
      "DR 故障时由 BDR 立即接管",
    ], answer: [0, 1, 3],
      explain: [
        "正确：pp.52 选举规则。",
        "正确：pp.52“选举结果稳定不变”。",
        "错误：pp.53——广播/NBMA 上非 DR/BDR 之间**只到邻居**、不邻接；它们只与 DR/BDR 邻接。",
        "正确：pp.51 BDR 就是 DR 单点故障的解决办法。",
      ],
      analysis: "DR/BDR 的全部意义：把 MA 网络邻接数从 N(N−1)/2 降到约 N（pp.50–51）。",
      pages: [50, 51, 52, 53] },
    { id: "ch3-q5", type: "single", question: "BGP 路由器从 IBGP 邻居学来的最优路由，默认不会发布给其他 IBGP 邻居。这样做的主要目的是？", options: [
      "节省 TCP 连接资源",
      "防止 AS 内部形成路由环路",
      "避免 AS-Path 属性被篡改",
      "减少 Local-Preference 冲突",
    ], answer: [1],
      explain: [
        "错误：与连接数无关。",
        "正确：pp.107 原文——为防止在 AS 内部形成路由环路；代价是 IBGP 全互连或路由反射器/联邦等扩展。",
        "错误：AS-Path 在 IBGP 传递本就不变（pp.107），与是否转发无关。",
        "错误：Local-Pref 与水平分割无关。",
      ],
      analysis: "IBGP 水平分割是 BGP 防环的第二道防线（第一道是 AS-Path 含本 AS 即丢弃）。",
      pages: [107] },
    { id: "ch3-q6", type: "single", question: "【应用题】AS3 从 AS4 收到 100.0.0.0/24 的 AS-Path 为 (2,4)，从 AS6 收到 (3,5,4)，两路径 Local-Pref 相同、Origin 相同。BGP 优选哪条？", options: [
      "AS4 路径：AS-Path 更短",
      "AS6 路径：途经 AS 更多说明更可信",
      "等价负载分担",
      "无法决定，看 MED",
    ], answer: [0],
      explain: [
        "正确：pp.112/118——AS_Path 越短越优（(2,4) 长度 2 < 3）。",
        "错误：AS 多不代表可信。",
        "错误：等价要求 AS_PATH 完全一致且数值全同。",
        "错误：MED 只在来自**同一相邻 AS** 的路由间比较，此处下一跳 AS 不同且更前序规则已分出胜负。",
      ],
      analysis: "选路链顺序：PrefVal(厂商)→Local-Pref→聚合来源→AS-Path→Origin→MED→EBGP>IBGP→等价分担。前序分胜负则后序不比。",
      pages: [109, 112, 118] },
    { id: "ch3-q7", type: "judge", question: "判断：BGP 与 OSPF 一样，通过组播 Hello 自动发现邻居。", options: ["正确", "错误"], answer: [1],
      explain: [
        "错误选项：若可组播发现就无需手工配置对端。",
        "正确：pp.98——BGP 用 TCP（179 端口）单播手工建邻，不能组播发现；OSPF/RIP 才用组播（224.0.0.5 / 224.0.0.9 或广播）。",
      ],
      analysis: "BGP 跑在 TCP 上（可靠会话），邻居必须显式配置；这是它与 IGP 的操作差异之一。",
      pages: [40, 98] },
  ],
  labs: ["lpm", "dijkstra"],
};
