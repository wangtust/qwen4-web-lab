/* ch6.js — 第6章 QoS 原理与应用（依据 第6章 QoS原理与应用.ppt，pp.1–68） */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch6 = {
  id: "ch6", num: 6,
  title: "QoS：原理与应用",
  sourceFile: "第6章 QoS原理与应用.ppt",
  pageRange: [1, 68],
  tagline: "尽力而为不够用了：用带宽/时延/抖动/丢包四把尺子量网络，用分类标记、监管整形、队列调度与拥塞避免把“路”让给重要业务。",
  objectives: [
    "用带宽、时延、抖动、丢包四个指标刻画业务需求并做简单计算（课件 pp.4–7）",
    "区分流量监管（入向惩罚）与流量整形（出向平滑）及令牌桶思想（课件 pp.38–43）",
    "说出 IntServ/RSVP 与 DiffServ 两模型的机制差异与可扩展性结论（课件 pp.13–19）",
    "读懂 DS 字段/DSCP/PHB（EF、AF、CS）的编码与含义（课件 pp.29–36）",
    "比较 FIFO/PQ/CQ/WFQ/CBWFQ 队列与 RED/WRED 拥塞避免（课件 pp.45–58）",
    "按“分类标记→监管整形→拥塞管理→拥塞避免”的部署顺序做方案设计（课件 pp.60–68）",
  ],
  caseStage: {
    title: "让路：给实时流量 Quality 保障",
    text: "你的网页访问和家里的视频会议挤在同一条最后一公里里。QoS 决定谁先过桥：语音包被标 EF 进优先队列（s4、s6），大文件下载被监管限速（s5），瓶颈口用 WRED 提前随机丢包防止全局同步（s6）。",
  },
  sections: [
    {
      id: "s1", title: "四把尺子：带宽、时延、抖动、丢包", pages: [3, 9],
      summary: "带宽=路径最小链路；时延=逐跳（传输+调度+串行）之和；抖动=时延之差；丢包=队列满的代价；根因是拥塞。",
      blocks: [
        { t: "p", text: "传统 IP 网络只承载数据业务、尽力传送即可；今天 IP 成为**多业务承载网**，必须为每类业务提供相应服务质量（课件 pp.3）。四个性能指标（pp.4–7）：" },
        { t: "steps", items: [
          { t: "带宽（bps）", d: "衡量吞吐能力。**路径带宽 = 转发路径上最小链路的带宽**：课件例中 100M/2M/10M/1000M 四段路径 BWmax = min(…) = **2M**（pp.4）。多流竞争同一带宽；QoS 提高的是**利用效率**而非物理速率。" },
          { t: "时延（ms）", d: "单个设备的时延 = **传输延迟 T + 调度延迟 P + 串行延迟 S**；网络时延 = 路径上所有设备时延之和：Delay = Σ(Ti+Pi+Si)（pp.5）。实时应用（语音/视频）最关注它。" },
          { t: "抖动（ms）", d: "**同一数据流不同分组的时延之差**：Jitter = abs(T1−T2)（pp.6）。抖动大 → 语音视频失真；接收端靠缓冲抖动吸收，但缓冲加深时延。" },
          { t: "丢包（pps 或 %）", d: "拥塞时队列占满必然丢包（pp.7，FIFO Queue Length=3 例）。拥塞管理实现区分服务保证关键流优先；**早期丢弃**平滑流量、防全局同步（见 s6）。" },
        ] },
        { t: "p", text: "**根因**（pp.8）：这些参数满足不了，本质是**资源相对不足造成的拥塞**——供给不足导致服务速率下降、引入额外时延。于是 QoS 的两副面孔：**事先避免拥塞**（拥塞避免、流量监管）+ **拥塞发生时减少损失**（拥塞管理，即队列调度与丢包策略）。" },
        { t: "note", kind: "tip", title: "指标→机制映射", text: "带宽不足→监管/整形/调度分配；时延与抖动→优先队列/低时延路径/缓冲管理；丢包→拥塞避免（RED/WRED）与丢包优先级；可用性→冗余（本章外）。pp.9 的各业务 QoS 需求表为图片页，按上述映射自行对号即可。" },
      ],
      sources: [
        { name: "RFC 1633", url: "https://www.rfc-editor.org/info/rfc1633", note: "IntServ 框架总览（INFORMATIONAL）：时延/丢包等指标的框架性定义" },
        { name: "RFC 2475", url: "https://www.rfc-editor.org/info/rfc2475", note: "DiffServ 架构（INFORMATIONAL）：行为聚集与 SLA 概念" },
      ],
      glossary: [
        { term: "抖动", en: "jitter", def: "时延的变化量；同一流分组间时延差。" },
        { term: "拥塞", en: "congestion", def: "供给资源相对不足导致服务速率下降、额外时延的现象（pp.8）。" },
        { term: "全局同步", en: "global synchronization", def: "尾丢弃使大量 TCP 流同时退避重发、又同时拥塞的破坏性现象（pp.54–55）。" },
      ],
    },
    {
      id: "s2", title: "QoS 定义与两大模型", pages: [11, 15],
      summary: "QoS=跨多种底层技术满足丢包/时延/抖动/带宽要求的能力；IntServ 基于流预留、DiffServ 基于类区分。",
      blocks: [
        { t: "p", text: "**定义**（pp.11）：QoS 是 IP 网络在跨越多种底层技术（MP、FR、ATM、Ethernet、SDH、MPLS 等）时，**满足丢包率、延迟、抖动和带宽要求**、为特定业务提供所需服务的能力。目标五条：避免并管理拥塞、减少丢失率、调控流量、为特定用户/业务提供专用带宽、支撑实时业务。**内涵五指标**：带宽/吞吐量、时延、抖动、丢包率、可用性。" },
        { t: "p", text: "**端到端 QoS 三要素**（pp.12）：网络元件（交换机/路由器）+ 信令技术（协调端到端元件）+ 传送管理。每个网络元件提供三类功能：**报文分类**（不同类别不同处理）、**队列管理和调度**、**流量监管和整形**。" },
        { t: "table", caption: "两大模型对比（整理自课件 pp.13–15、19、61）", head: ["", "IntServ 集成服务", "DiffServ 区分服务"], rows: [
          ["粒度", "基于**流**：信令（RSVP）向网络申请特定 QoS，网络在参数范围内**预留资源**承诺满足", "基于**类**：边界按需求简单分类，按服务等级约定有差别地控制与转发"],
          ["信令位置", "端到端逐流信令（带外）", "报文头部 DS 字段即“带内信令”，下游只识别类别、无须复杂流分类"],
          ["状态", "路由器为**每个流**维护软状态（soft state），组播还要周期刷新", "核心节点只按 PHB 转发，无逐流状态"],
          ["可扩展性", "差：规模扩大时维护开销大增，核心路由器线速性能受影响；**不适宜骨干网大量应用**（pp.15）", "好：**适宜骨干网应用**（pp.19）；课件推荐常用模型（pp.61）"],
          ["适合场景", "理论上可控的端到端保证（少量关键流）", "多业务承载网的规模化区分服务"],
        ] },
        { t: "p", text: "**尽力而为**（pp.14）是最简单的默认模型：尽最大可能发送、不保证时延可靠性、**FIFO 队列**实现、无优先概念。第 1 章 s4 已见其哲学源头；QoS 的全部技术都是在“尽力而为”之上加约束而不推翻它。" },
      ],
      sources: [
        { name: "RFC 1633", url: "https://www.rfc-editor.org/info/rfc1633", note: "IntServ 架构（INFORMATIONAL）" },
        { name: "RFC 2475", url: "https://www.rfc-editor.org/info/rfc2475", note: "DiffServ 架构（INFORMATIONAL）" },
      ],
      glossary: [
        { term: "软状态", en: "soft state", def: "需周期刷新否则过期的状态；IntServ 预留状态的代价来源。" },
        { term: "带内信令", en: "in-band signaling", def: "DiffServ 用报文头部字段携带服务需求，无需独立信令通道。" },
      ],
    },
    {
      id: "s3", title: "IntServ 与 RSVP", pages: [16, 18],
      summary: "RSVP 用 Path/Resv 沿流双向建立预留；七种消息各司其职；逐流状态与周期交换决定它难上大网。",
      blocks: [
        { t: "p", text: "**RSVP 原理**（pp.16，课件漫画）：发送端喊“我要预留 2Mbps 带宽”，沿路径逐跳协商，各跳回“OK！”，资源预留成立后才开始通信。**Path 消息**由发送主机周期性为每个流发送；**Resv 消息**携带预留请求，**沿数据流的反方向**（接收端→发送端）一跳接一跳传回（pp.17）。" },
        { t: "table", caption: "RSVP 消息功能（整理自课件 pp.17）", head: ["消息", "功能"], rows: [
          ["Path", "发送侧周期发送，建立路径状态"],
          ["Resv", "接收侧反向发送预留请求，逐跳预留"],
          ["PathTear / ResvTear", "路径/预留撤消：删除匹配的路径状态/预留状态"],
          ["PathErr / ResvErr", "处理路径/预留消息时的错误报告"],
          ["ResvConf", "证实消息：向请求方确认预留已建立"],
        ] },
        { t: "p", text: "**RSVP 的不足**（pp.18）：要求**端到端所有设备支持**该协议；网络单元为**每个应用会话**保存状态信息，可扩展性差；周期性同相邻单元交换状态，报文开销大；**不适合大型网络**。与 pp.15 的 IntServ 软状态开销互为表里——这正是 DiffServ 取代它成为骨干主流的原因（s2 表）。" },
        { t: "note", kind: "extra", title: "补充：RSVP 的现存生命", text: "RSVP（RFC 2205，1997）如今主要活在两个角落：运营商 MPLS-TE 的信令扩展（RSVP-TE，RFC 3209 族）与部分端到端预留场景；纯 IntServ 集成服务部署很少。学习价值在于“预留式 QoS”的思想原型与软状态代价的教训。" },
      ],
      sources: [
        { name: "RFC 2205", url: "https://www.rfc-editor.org/info/rfc2205", note: "RSVP v1 规范" },
        { name: "RFC 3209", url: "https://www.rfc-editor.org/info/rfc3209", note: "RSVP-TE（扩展用途，补充对照）" },
      ],
      glossary: [
        { term: "Path/Resv", en: "path/resv messages", def: "RSVP 的建路/预留消息对：正向建路径、反向留资源。" },
        { term: "RSVP-TE", en: "RSVP-TE", def: "RSVP 在流量工程 tunnels 上的扩展应用。" },
      ],
    },
    {
      id: "s4", title: "DiffServ：DS 字段、DSCP 与 PHB", pages: [19, 36],
      summary: "边界分类+标记（DS 字段），核心按 PHB 转发；DSCP 6 位向前兼容 IP Precedence；EF/AF/CS/Default 四类行为。",
      blocks: [
        { t: "p", text: "**架构**（pp.20–23）：客户与运营商签 **SLA**（服务等级协定：待遇），去商业条款称 SLS；签 **TCA**（流量调整协定：分类准则+业务模型+处理），去商业条款称 TCS，关注平均速率、峰值速率、承诺突发尺寸、最大突发尺寸。**边界节点**做业务分类与流量调整（测量、标记、丢弃、整形），**内部节点**按标记执行 **PHB**；不同 DS 区域可不同 PHB，区域间用 SLA/TCA 协调。课件 pp.22 给了一份 SLA 样例（100Mbps、时延<70ms、抖动<20ms、丢包<0.1%、可用性>99.9%）。" },
        { t: "p", text: "**分类与调整**（pp.26–28）：分类（classifying）使报文获得不同服务；调整（conditioning）= 测量 metering + 标记 marking + 丢弃 dropping + 整形 shaping，确保入 DS 域的流符合 TCA。**分类与调整一般只发生在网络边缘**。分类方式：**BA** 基于 DS 域；**MF** 基于多字段（源/目的地址、协议号、端口等）。" },
        { t: "p", text: "**DS 字段与 DSCP**（pp.29–31）：RFC 1349 的 ToS 字节（3 位 IP Precedence + TOS 标志位）被 **RFC 2474** 重新定义：前 6 位为 **DSCP**、后 2 位目前未用（ECN 用），ToS 字节改名 **DS 字节**。IP Precedence 八级：0 Routine、1 Priority、2 Immediate、3 Flash、4 Flash Override、5 Critical、6 Internetwork Control、7 Network Control（pp.30）。DSCP **向前兼容** IP Precedence（DSCP 高 3 位=Precedence），两者现实中都有应用，厂家设备支持互转（pp.31）。" },
        { t: "table", caption: "PHB 家族（整理自课件 pp.32–36；RFC 2597/3246/2474）", head: ["PHB", "DSCP 示例", "行为要点"], rows: [
          ["Default PHB", "000000", "当前 Internet 的尽力而为"],
          ["EF（ Expedited Forwarding）", "101110", "保证最小延迟与一定优先带宽；**超过规定带宽的流量被丢弃**；适合语音"],
          ["AF（Assured Forwarding）", "如 001010–100110", "4 个类 × 3 种丢弃优先级（低/中/高）；保证一定带宽、空闲可占用额外带宽"],
          ["CS（Class Selector）", "XXX000", "与不支持 DSCP 的节点兼容：高 3 位对应 IP Precedence；全 0 即 Default"],
        ] },
        { t: "note", kind: "myth", title: "误区：打了 DSCP 标记就一定获得好服务", text: "DSCP 只是**带内信令/约定**；PHB 只定义外部可见行为、不指定实现（pp.32）。若路径中某跳不识别 DSCP、或边界监管（s5）不配合、或上游未签 SLA，标记就是空头支票。QoS 是**端到端系统**工程：标记、监管、调度、避免缺一不可。" },
        { t: "note", kind: "history", title: "ToS 的前世", text: "RFC 791 的 ToS 字节原本编码“时延/吞吐/可靠性/成本”四个优化位+优先权；RFC 1349 把它实用化为 Precedence+TOS 标志；RFC 2474（1998）把它彻底重定义为 DS 字段（取代 1349/1455）。一个字节三次易主，读旧文档时注意年代。" },
      ],
      sources: [
        { name: "RFC 2474", url: "https://www.rfc-editor.org/info/rfc2474", note: "DS 字段与 DSCP 定义（取代 RFC 1349、1455）" },
        { name: "RFC 2597", url: "https://www.rfc-editor.org/info/rfc2597", note: "AF PHB" },
        { name: "RFC 3246", url: "https://www.rfc-editor.org/info/rfc3246", note: "EF PHB（取代 RFC 2598）" },
        { name: "RFC 2475", url: "https://www.rfc-editor.org/info/rfc2475", note: "DiffServ 架构" },
      ],
      glossary: [
        { term: "SLA/TCA", en: "service level agreement / traffic conditioning agreement", def: "客户-运营商待遇协定与流量调整协定。" },
        { term: "DSCP", en: "DS code point", def: "DS 字段高 6 位；DiffServ 的带内信令。" },
        { term: "PHB", en: "per-hop behavior", def: "每跳可见的转发行为类：Default/EF/AF/CS。" },
        { term: "BA/MF 分类", en: "behavior aggregate / multi-field", def: "按 DS 域或按多字段匹配的分类方式。" },
      ],
    },
    {
      id: "s5", title: "流量监管与流量整形", pages: [38, 43],
      summary: "监管=入向测速+惩罚（CAR）；整形=出向缓冲削峰填谷（GTS）；令牌桶是两者共同的度量语言。",
      blocks: [
        { t: "table", caption: "监管 vs 整形（整理自课件 pp.38、41、64–65）", head: ["", "流量监管 TP（policing）", "流量整形 TS（shaping）"], rows: [
          ["方向", "**进入**网络的流量（入接口限速）", "**流出**某网络某连接的流量（出接口平滑）"],
          ["手段", "CAR 承诺访问速率：超出的部分“惩罚”（丢弃/降级），限制在合理范围", "GTS 通用流量整形：报文**延时输出**、削峰填谷，输出较平整的流"],
          ["对突发", "硬限制：超约即罚", "吸收突发：存进队列慢慢发"],
          ["缺点", "链路空闲时带宽浪费；被丢流量可能需重传（pp.38）", "增加时延与缓冲占用"],
          ["部署位置", "上级设备与下级设备相连的**入接口**（pp.64）", "下级设备朝上级设备的**出接口**（pp.65）"],
          ["理论依据", "上级出口带宽 < 下级入口带宽总和；全占满必在上级出口拥塞（pp.64）", "下级希望尽量利用分配带宽、又防止上级拥塞丢包（pp.65）"],
        ] },
        { t: "note", kind: "extra", title: "补充：令牌桶——监管与整形共用的度量模型", text: "课件 pp.38–43 的原理/范例页为图片页。文字补充业界通行模型：**令牌桶**以速率 r 向桶投放令牌，桶深 B；报文到达须取走与字节数相等的令牌才能通过（监管：取不到就丢/标记；整形：取不到就暂存队列等令牌）。参数对应 TCA 的平均速率（r）、承诺突发（B）等。双桶（单速三色/双速三色）进一步区分承诺/峰值 burst。此模型为补充内容，非课件原文。" },
        { t: "fig", kit: "abucket", caption: "令牌桶动画（补充示意图）：令牌以速率 r 落入桶；报文须取走等量令牌才可通过——监管取不到即罚，整形取不到即排队等令牌（课件 pp.38–43 为图片页，此图补充模型）。" },
        { t: "anim", caption: "同一突发流量下“整形 vs 监管”对照动画（课件 pp.38–43 图片页的重绘）：输入相同（8 Mbps 持续 + 20 Mbps×2s 突发，r=10 Mbps），上=监管输出（超限丢弃），下=整形输出（排队平滑）。", html: `<svg viewBox="0 0 640 320" width="640" height="320" role="img" xmlns="http://www.w3.org/2000/svg">
<line x1="40" y1="270" x2="620" y2="270" style="stroke:var(--muted);stroke-width:1.4"/><line x1="40" y1="270" x2="40" y2="20" style="stroke:var(--muted);stroke-width:1.4"/>
<text x="14" y="30" style="font-size:10.5px;fill:var(--muted)">速率</text><text x="580" y="288" style="font-size:10.5px;fill:var(--muted)">时间</text>
<g data-rv="1"><polyline points="40,230 140,230 180,170 300,170 340,230 440,230" style="fill:none;stroke:var(--ink-strong);stroke-width:2.4"/><text x="452" y="234" style="font-size:10.5px;fill:var(--ink-strong)">输入：8M 持续 + 20M×2s 突发</text></g>
<g data-rv="2"><text x="52" y="60" style="font-size:11px;font-weight:700;fill:#b42318">监管（CAR，入向）</text><line x1="40" y1="110" x2="620" y2="110" style="stroke:#b42318;stroke-width:1.2;stroke-dasharray:4 4"/><text x="560" y="104" style="font-size:10px;fill:#b42318">r=10M</text><polyline points="40,230 140,230 180,110 300,110 340,230 440,230" style="fill:none;stroke:#b42318;stroke-width:2.4"/><text x="212" y="140" style="font-size:10px;fill:#b42318">超出部分被丢弃（×）</text><text x="212" y="156" style="font-size:10px;fill:var(--muted)">TCP 感知丢包→降窗重传</text></g>
<g data-rv="3"><text x="52" y="186" style="font-size:11px;font-weight:700;fill:var(--accent-deep)">整形（GTS，出向）</text><polyline points="40,230 140,230 200,196 320,190 360,224 440,230" style="fill:none;stroke:var(--accent);stroke-width:2.4"/><text x="212" y="212" style="font-size:10px;fill:var(--accent-deep)">突发进队列削峰 → 平滑输出</text><text x="212" y="228" style="font-size:10px;fill:var(--muted)">不丢包，但增加时延/抖动</text></g>
<span data-cap="1" hidden>步骤 1：同一输入：持续 8 Mbps，叠加 20 Mbps×2s 突发；承诺速率 r=10 Mbps。</span>
<span data-cap="2" hidden>步骤 2：监管在**入口**测量：超过 r 的部分直接丢弃/降级——边界硬约束，保护上游不被突发打垮；代价是丢包触发 TCP 反应。</span>
<span data-cap="3" hidden>步骤 3：整形在**出口**缓冲：突发先入队、按令牌节奏放行——输出平滑、无丢包，代价是时延与抖动（队列深度即缓冲代价）。</span>
</svg>` },
        { t: "lab", id: "tokenbucket", note: "把令牌桶“算”出来：前半是单桶**突发容忍 vs 承诺速率**速算（桶深=突发容忍度）；后半三种模式并列切换——srTCM/trTCM 按 RFC 2697/2698 的 color-blind 算法逐包仿真（看绿/黄/红如何产生、红报文为何被丢），令牌桶**整形**仿真则让报文入队、按令牌节奏出队（看队列深度、时延与**抖动**如何产生）。「一键对照」按钮把同一流量分别交给两种模式并列出表：监管=绿黄红计数（即时判定、超限即罚），整形=时延/抖动/丢弃（排队平滑、缓冲代价）——正是 pp.38 CAR 与 pp.41 GTS 的对照实验；对照表末行「端系统反应」即下方「预测并验证」的实验化。改参数后再点「按当前参数对照」（不重置参数），可观察判定随参数的迁移。" },
        { t: "note", kind: "tip", title: "预测并验证", text: "先预测：同一条 TCP 流经过这两处“超限处理”，端系统反应有何不同？——监管丢包：发送端收到丢包信号（重复确认/超时）→ 快速重传/降窗，**端到端**地收敛；整形不丢包：流保持速率但经历**额外时延与抖动**，接收端缓冲需加深。推论：监管适合“入向合同执行/保护瓶颈上游”，整形适合“出向适配较慢下游”；两者常配合使用（pp.64–65 的部署位置正是入接口/出接口）。实验验证入口：上方实验中「一键对照」表的「端系统反应」行——先预测，再运行对照核对。" },
        { t: "p", text: "**何时需要 QoS**（pp.60）：带宽紧张或突发不足；多业务且各自带宽/时延要求不同；**即使带宽足够**，为防异常突发也要给关键业务做保证。部署顺序见 s7。" },
      ],
      sources: [
        { name: "RFC 2697", url: "https://www.rfc-editor.org/info/rfc2697", note: "单速三色令牌桶监管器（srTCM）——令牌桶模型的规范出处（补充对照）" },
        { name: "RFC 2698", url: "https://www.rfc-editor.org/info/rfc2698", note: "双速三色令牌桶（trTCM）" },
      ],
      glossary: [
        { term: "CAR", en: "committed access rate", def: "以承诺访问速率做入向监管的技术（课件 pp.38）。" },
        { term: "GTS", en: "generic traffic shaping", def: "出向整形：缓冲+令牌调度平滑输出（课件 pp.41）。" },
        { term: "令牌桶", en: "token bucket", def: "以令牌投放速率与桶深度量/约束流量的模型（补充）。" },
      ],
    },
    {
      id: "s6", title: "拥塞管理：队列调度与拥塞避免", pages: [45, 58],
      summary: "FIFO/PQ/CQ/WFQ/CBWFQ/RTPQ/LLQ 各管一段公平与优先；尾丢弃引发全局同步，RED/WRED 提前随机丢包治本。",
      blocks: [
        { t: "p", text: "**拥塞管理**（pp.45）：拥塞时保证不同优先级报文得到不同待遇——不同优先级进不同队列，不同队列得不同调度优先级/概率/带宽保证。队列家族（pp.46–53）：" },
        { t: "table", caption: "队列机制对比（整理自课件 pp.46–53）", head: ["队列", "机制要点", "丢包策略/特点"], rows: [
          ["FIFO", "入队=出队顺序；算法简单转发快；Internet 默认 Best-Effort 策略；**无 QoS**", "尾丢弃 / RED / WRED"],
          ["PQ 优先队列", "high/middle/normal/bottom 四队列；按接口、ACL、IP Pre、DSCP、EXP、Label 分类入队；**高队列绝对优先**，低队列可能饿死", "每队列可尾丢弃/RED/WRED；分类带来资源开销"],
          ["CQ 定制队列", "17 个队列、队列 0 最高；**用户配置各队列带宽比例**", "同上；资源开销存在"],
          ["WFQ 加权公平", "按源/目的 IP+端口+Label **HASH** 自动分流（2^N 队列）；权值依赖 IP 优先级：**数值越小带宽越少**", "简单高效无附加开销"],
          ["CBWFQ", "**两次分类**：先按类入不同队列，不匹配者入默认队列按 WFQ 处理", "兼顾分类与公平"],
          ["RTPQ 实时队列", "单独队列**绝对优先**调度；指定 UDP 端口范围内的 RTP 报文经**测量器**约定速率进入；只采用尾丢弃（因速率受测量器约束）", "确保语音质量"],
          ["CBQ/LLQ", "LLQ=RTP 实时队列+带宽队列 BQ（1–63）+64 个 FIFO/WFQ；MPLS DS-TE 可预留资源", "LLQ 缓存 EF 业务、优先调度"],
        ] },
        { t: "anim", caption: "队列调度对比动画：PQ 高优先级绝对优先（低优先级饿死）vs WFQ 按权轮流服务（公平）（课件 pp.46–49 的动画版）。", html: `<svg viewBox="0 0 640 250" width="640" height="250" role="img" xmlns="http://www.w3.org/2000/svg">
<text x="150" y="24" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--ink-strong)">PQ 优先队列</text>
<text x="490" y="24" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--ink-strong)">WFQ 加权公平</text>
<line x1="320" y1="16" x2="320" y2="236" style="stroke:var(--line);stroke-width:1.4"/>
<rect x="60" y="40" width="180" height="30" rx="4" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="150" y="60" text-anchor="middle" style="font-size:10.5px;fill:var(--accent-deep)">high 队列</text>
<rect x="60" y="120" width="180" height="30" rx="4" style="fill:var(--surface);stroke:var(--muted)"/><text x="150" y="140" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">bottom 队列</text>
<text data-rv="1" x="150" y="96" text-anchor="middle" style="font-size:10px;fill:var(--accent-deep)">非空 ⇒ 立即被服务</text>
<g data-rv="2"><rect x="70" y="156" width="24" height="16" style="fill:var(--gold-soft);stroke:#c9971f"/></g>
<g data-rv="3"><rect x="98" y="156" width="24" height="16" style="fill:var(--gold-soft);stroke:#c9971f"/><rect x="70" y="176" width="24" height="16" style="fill:var(--gold-soft);stroke:#c9971f"/></g>
<g data-rv="4"><rect x="126" y="156" width="24" height="16" style="fill:var(--gold-soft);stroke:#c9971f"/><rect x="98" y="176" width="24" height="16" style="fill:var(--gold-soft);stroke:#c9971f"/><rect x="70" y="196" width="24" height="16" style="fill:var(--gold-soft);stroke:#c9971f"/></g>
<text data-rv="4" x="150" y="230" text-anchor="middle" style="font-size:10.5px;fill:#b42318">低优先级持续堆积＝饿死</text>
<rect x="400" y="40" width="90" height="30" rx="4" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="445" y="60" text-anchor="middle" style="font-size:10.5px;fill:var(--accent-deep)">流 1（权大）</text>
<rect x="500" y="40" width="90" height="30" rx="4" style="fill:var(--surface);stroke:var(--muted)"/><text x="545" y="60" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">流 2（权小）</text>
<g data-rv="1"><line x1="445" y1="70" x2="445" y2="100" style="stroke:var(--accent);stroke-width:2.4" marker-end="url(#wf1)"/><text x="452" y="90" style="font-size:10px;fill:var(--accent-deep)">①</text></g>
<g data-rv="2"><line x1="545" y1="70" x2="545" y2="100" style="stroke:var(--muted);stroke-width:2.4" marker-end="url(#wf2)"/><text x="552" y="90" style="font-size:10px;fill:var(--muted)">②</text></g>
<g data-rv="3"><line x1="445" y1="70" x2="445" y2="100" style="stroke:var(--accent);stroke-width:2.4" marker-end="url(#wf1)"/><text x="452" y="90" style="font-size:10px;fill:var(--accent-deep)">③</text></g>
<g data-rv="4"><line x1="545" y1="70" x2="545" y2="100" style="stroke:var(--muted);stroke-width:2.4" marker-end="url(#wf2)"/><text x="552" y="90" style="font-size:10px;fill:var(--muted)">④</text></g>
<text x="490" y="140" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">按流 HASH 分队列、按权值轮流调度</text>
<text x="490" y="160" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">（权值依赖 IP 优先级，数值越小带宽越少）</text>
<defs>
<marker id="pq1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker>
<marker id="wf1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker>
<marker id="wf2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--muted)"/></marker>
</defs>
<span data-cap="1" hidden>步骤 1：PQ 中 high 队列只要非空就绝对优先发送；WFQ 中权大的流 1 先服务。</span>
<span data-cap="2" hidden>步骤 2：PQ 继续服务 high，bottom 队列开始堆积；WFQ 轮到流 2。</span>
<span data-cap="3" hidden>步骤 3：PQ 仍只服务 high（low 继续等）；WFQ 再轮流到流 1。</span>
<span data-cap="4" hidden>步骤 4：PQ 的 low 队列持续饿死；WFQ 交替服务、按权分配——故又有 LLQ/CBWFQ 结合两者：绝对优先 + 带宽保证。</span>
</svg>` },
        { t: "p", text: "**队列配合**（pp.53）：二层协议队列（PPP/HDLC keepalive、ATM OAM、FR LMI 等控制报文）**最优先、无带宽限制**；RTP 实时队列次优先、有带宽限制；其余队列用剩余资源；CBQ/LLQ 中 LLQ 优先调度 EF、BQ 按权值调度。" },
        { t: "p", text: "**拥塞避免**（pp.54–58）：尾丢弃在队列满时不分青红皂白全丢；TCP 慢启动使所有受累发送者**同时**退避重发——**全局同步**会在网络上产生巨大破坏。解决：在拥塞发生前按队列状态**选择性丢包**。" },
        { t: "steps", items: [
          { t: "RED 随机早期检测（pp.56）", d: "平均队列长度 < l-min 不丢；l-min 与 l-max 之间**随机丢包、队列越长概率越大**；≥ l-max 全丢。队列长度瞬间变化大，故用**低通滤波**求平均队列长度。RED 打破全局同步：不同流在不同时刻被丢，退避错峰。" },
          { t: "WRED 加权 RED（pp.57–58）", d: "在 RED 之上**按优先级设不同阈值**：感知 IP Precedence/DSCP/EXP 带内信令，为不同优先级分别设 l-min/l-max 与丢包曲线——高优先级曲线更靠后（更晚丢、丢更少）；同优先级队列越长丢概率越高。" },
        ] },
        { t: "fig", kit: "acurve", caption: "WRED 动画：不同优先级设不同丢包曲线——优先级越高、阈值越靠后（课件 pp.57–58 的动画版）。", params: { w: 640, h: 260, ylabel: "丢包概率", xlabel: "平均队列长度", paths: [ { pts: [[200,208],[420,60]], color: "#7189a0", draw: 1, label: "类 Y（优先级低）：早随机丢" }, { pts: [[320,208],[520,60]], color: "var(--accent)", draw: 2, label: "类 X（优先级高）：晚随机丢" } ], vlines: [ { x: 200, label: "l-min(Y)", step: 1, color: "#7189a0" }, { x: 320, label: "l-min(X)", step: 2, color: "var(--accent)" } ], marks: [ { x: 420, y: 60, label: "l-max：全丢", step: 1 } ], caps: [ { step: 1, cap: "类 Y（优先级低）：队列刚过 l-min(Y) 就开始随机丢包，丢包概率随队列长度线性上升，到 l-max 全丢。" }, { step: 2, cap: "类 X（优先级高）：阈值整体后移——同样队列长度下丢包概率更低；WRED 感知 IP Pre/DSCP/EXP 带内信令。" }, { step: 3, cap: "“提前随机丢”打破 TCP 全局同步：不同流在不同时刻被丢、退避错峰；丢包在这里是拥塞信号而非单纯损失。" } ] } },
        { t: "note", kind: "tip", title: "管理 vs 避免，一句话", text: "拥塞管理=**拥塞发生后**决定谁先走谁被丢（队列+调度+丢包策略）；拥塞避免=**拥塞发生前**提前少量随机丢包发出信号（RED/WRED/ECN）。TCP 收到随机丢包会降窗——丢包在这里是“信号”而不是“损失”。ECN 则把信号直接写进 IP 头（RFC 3168，呼应第 2 章 s6）。" },
      ],
      sources: [
        { name: "RFC 7567", url: "https://www.rfc-editor.org/info/rfc7567", note: "主动队列管理（AQM）现行建议（BCP，取代 RFC 2309）" },
        { name: "RFC 3168", url: "https://www.rfc-editor.org/info/rfc3168", note: "ECN：显式拥塞通知，避免“用丢包当信号”" },
      ],
      glossary: [
        { term: "尾丢弃", en: "tail drop", def: "队列满即丢新到报文；引发 TCP 全局同步（pp.55）。" },
        { term: "RED/WRED", en: "random early detection", def: "按平均队列长度提前随机丢包；WRED 按优先级差异化阈值。" },
        { term: "WFQ", en: "weighted fair queuing", def: "按流 HASH 分队列、按权值调度；权值小带宽少。" },
      ],
    },
    {
      id: "s7", title: "QoS 部署方法论", pages: [60, 68],
      summary: "先懂业务再打标记：接入层入接口标记越早越好；入向 CAR、出向 GTS；瓶颈出接口配拥塞避免；队列按需选择。",
      blocks: [
        { t: "steps", items: [
          { t: "① 了解客户需求（pp.62）", d: "能划分几种业务？各自正常带宽/最大突发/忙闲时？哪种要**同时保带宽和时延**（语音/视频）、哪种只保带宽（重要数据）、哪种不保证？按重要性排序。" },
          { t: "② 打标记（pp.63）", d: "**从接入层抓起、越早越好**：在接入层设备入接口对分类好的报文打标记；若接入交换机支持 802.1p，在交换机入口打二层标记。核心网只认标记（s4 误区框）。" },
          { t: "③ 入向监管 CAR（pp.64）", d: "在上级-下级相连的入接口监督流量规格、超限丢弃；参数参考“正常情况下该下级设备的最大可能流量”。" },
          { t: "④ 出向整形 GTS（pp.65）", d: "在下级朝上级的出接口平滑发送：尽量利用分配带宽、又防止上级拥塞丢包。" },
          { t: "⑤ 拥塞管理（pp.66–67）", d: "到达速度>发送速度即拥塞；路由器按策略决定谁先发送谁被丢；常用 FIFOQ/PQ/CQ/WFQ/CBWFQ。" },
          { t: "⑥ 拥塞避免（pp.68）", d: "配在**网络瓶颈处**（接入层与汇聚层出接口），监控负载、防瓶颈拥塞；**缺省参数即可**；通过丢包（RED/WRED）达到避免目的。" },
        ] },
        { t: "p", text: "**模型选择**（pp.61）：IntServ 是理论可控的端到端服务但要求全路径 RSVP、可扩展性差；DiffServ 简单有效、**推荐使用**。实践组合拳：DiffServ 为骨架（标记+PHB+队列），个别关键流可叠加 IntServ/RSVP 或应用层自适应（如会议 codec 降码率）。" },
        { t: "note", kind: "extra", title: "补充：把本章串回案例", text: "一次网页访问旅程中：你的浏览器流被边界设备按 DSCP 标为 Default 或 AF（s4）；上行大文件上传被 CAR 限在套餐内（s5）；瓶颈口视频流走 EF/PQ 或 LLQ（s6）；WRED 让下载流在拥塞前提前丢包降速、保住通话（s6）；整条链路的 SLA 写在合同里（s4）。QoS 不是某个盒子上的开关，而是一条**链路上的约定链**。" },
      ],
      sources: [
        { name: "RFC 2475", url: "https://www.rfc-editor.org/info/rfc2475", note: "架构层部署原则（边界分类、核心 PHB）" },
        { name: "RFC 2597", url: "https://www.rfc-editor.org/info/rfc2597", note: "AF 的逐跳丢包优先级与部署语义" },
      ],
      glossary: [
        { term: "802.1p", en: "IEEE 802.1p", def: "以太网帧头 PRI 位（3 位）的二层优先级标记，接入层打标的另一种载体。" },
        { term: "瓶颈接口", en: "bottleneck interface", def: "供给小于需求的链路出口；拥塞避免的主战场。" },
      ],
    },
  ],
  quiz: [
    { id: "ch6-q1", type: "single", question: "【计算题】数据流路径含四段链路，速率分别为 100M、2M、10M、1000M。该路径的可用带宽为？", options: ["1000M", "100M", "10M", "2M"], answer: [3],
      explain: [
        "1000M 是最大链路，不是路径带宽。",
        "100M 同理。",
        "10M 是次小链路。",
        "正确：BWmax = min(100M, 2M, 10M, 1000M) = 2M（pp.4）。",
      ],
      analysis: "木桶效应：路径带宽由最小链路决定；QoS 不能凭空创造带宽，只能提高利用效率与分配公平。",
      pages: [4] },
    { id: "ch6-q2", type: "single", question: "【计算题】同一语音流两个分组经历时延 T1=40 ms、T2=55 ms，其抖动为？", options: ["95 ms", "15 ms", "47.5 ms", "0 ms"], answer: [1],
      explain: [
        "95 是两者之和。",
        "正确：Jitter = abs(T1−T2) = 15 ms（pp.6）。",
        "47.5 是均值。",
        "0 表示完全无抖动，与题设矛盾。",
      ],
      analysis: "抖动=时延之差（变化率），不是时延本身；接收端用播放缓冲吸收抖动，代价是端到端时延增加。",
      pages: [6] },
    { id: "ch6-q3", type: "single", question: "关于流量监管（policing）与流量整形（shaping），正确的是？", options: [
      "监管在出接口平滑输出，整形在入接口惩罚超限流量",
      "监管用 CAR 对入向超限流量惩罚（丢弃/降级）；整形用 GTS 在出向缓冲报文、削峰填谷",
      "两者都只作用于入接口",
      "整形会直接丢弃超限报文以减少时延",
    ], answer: [1],
      explain: [
        "方向说反了。",
        "正确：pp.38/41/64/65——监管入向+CAR+惩罚；整形出向+GTS+延时输出。",
        "错误：整形作用于出向。",
        "错误：直接丢弃超限是监管的特征；整形是“存下来慢慢发”。",
      ],
      analysis: "记法：**进**的管（监管/惩罚），**出**的顺（整形/平滑）。整形以及时延换平滑，监管以丢包换边界。",
      pages: [38, 41, 64, 65] },
    { id: "ch6-q4", type: "multi", question: "关于 DiffServ 的 PHB，正确的有？（多选）", options: [
      "EF PHB 的 DSCP 为 101110，保证最小延迟，超约定带宽的流量被丢弃",
      "AF PHB 用 4 个类 × 3 种丢弃优先级表达“保证带宽+差异化丢弃”",
      "CS PHB 形如 XXX000，高 3 位与 IP Precedence 兼容",
      "PHB 规定了每跳必须采用的具体调度算法实现",
    ], answer: [0, 1, 2],
      explain: [
        "正确：pp.34/36。",
        "正确：pp.33 的 AF 表（类 1–4 × 低/中/高丢弃率）。",
        "正确：pp.35–36 CS 表。",
        "错误：pp.32 原文——PHB 只定义外部可见的转发行为，**不指定特定实现方式**。",
      ],
      analysis: "PHB 是“行为合同”不是“实现指令”：同一 EF 语义可用 PQ、LLQ 或硬件队列实现。",
      pages: [32, 33, 34, 35, 36] },
    { id: "ch6-q5", type: "single", question: "尾丢弃导致“TCP 全局同步”的机理是？", options: [
      "尾丢弃使所有 TCP 连接同时慢启动",
      "队列满时大量 TCP 流的报文被同时丢弃，各流同时退避重发、又同时填满队列，形成破坏性振荡",
      "尾丢弃只丢高优先级报文",
      "尾丢弃与 TCP 无关，纯属队列设计问题",
    ], answer: [1],
      explain: [
        "错误：慢启动是连接建立/丢包后的行为，但“同时”才是问题。",
        "正确：pp.54–55 原文机理。",
        "错误：尾丢弃不区分优先级（这正是它的缺点之一）。",
        "错误：TCP 的响应式降窗把丢包放大为同步振荡。",
      ],
      analysis: "RED/WRED 的“提前随机丢”就是把这个同步振荡拆错峰：丢包成为信号而非同步事件。",
      pages: [54, 55, 56] },
    { id: "ch6-q6", type: "judge", question: "判断：IntServ 模型要求端到端所有设备支持 RSVP，因此不适宜在大型骨干网大量应用。", options: ["正确", "错误"], answer: [0],
      explain: [
        "正确：pp.15、18、61 一致——逐流软状态+全路径 RSVP+周期刷新 = 可扩展性差。",
        "错误选项与课件结论相反。",
      ],
      analysis: "这也是 DiffServ 成为骨干主流、RSVP 退守 TE/局部场景的原因（s2、s3）。",
      pages: [15, 18, 61] },
  ],
  labs: ["tokenbucket"],
};
