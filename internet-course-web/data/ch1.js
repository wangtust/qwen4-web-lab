/* ch1.js — 第1章 Internet 概述（依据 第1章 Internet概述.pptx，pp.1–41）
   正文为原创中文解释；页码均指原课件物理页；“补充/历史”块明确标注超出课件原文的内容。 */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch1 = {
  id: "ch1", num: 1,
  title: "Internet 概述",
  sourceFile: "第1章 Internet概述.pptx",
  pageRange: [1, 41],
  tagline: "从 ARPANET 到分组交换：Internet 因何而生、依何而运，以及中国如何走到今天。",
  objectives: [
    "复述 ARPANET→TCP/IP→NSFNET 的发展主线与关键年份（课件 pp.3–5）",
    "解释分组交换与电路交换的取舍，说出分组交换的优点与代价（课件 pp.14–16）",
    "说明“尽力而为”的含义、它不保证什么、可靠性由谁补齐（课件 pp.19–20）",
    "认识 IETF/RFC 标准化体系与中国 Internet 接入的关键节点（课件 pp.22–23、28–41）",
    "（补充）用 store-and-forward 模型估算分组在路径上的时延",
  ],
  caseStage: {
    title: "出发之前：网络为什么这样设计",
    text: "你在浏览器敲下网址的那一刻，数据将被切成**分组**、按**尽力而为**的方式丢进网络——这正是本章讲的分组交换与端到端设计。后面七章里每一次寻址、选路、组播、移动、QoS，都是在这些基础决策之上修桥补路。",
  },
  sections: [
    {
      id: "s1", title: "Internet 之路：从 ARPANET 到 TCP/IP", pages: [2, 5],
      summary: "冷战动机催生 ARPANET；“网络互联”的构想让异种网络互连；TCP/IP 的分立与标准化定义了 Internet 的基因。",
      blocks: [
        { t: "p", text: "20 世纪 50 年代末，冷战背景下的美国军方希望：即使核袭击摧毁部分网络，剩余部分仍能通信。美国国防部高级研究计划局（ARPA）受命建设了 **ARPANET**，1969 年启用，运行 E-mail、FTP、Telnet 等应用——它是 Internet 的前身，但还不是 Internet（课件 pp.3）。" },
        { t: "p", text: "70 年代，ARPANET、卫星网络 SATNET、无线分组网 PRNET 并存，硬件、接口、协议各不相同，彼此无法通信。温顿·瑟夫（Vint Cerf）与罗伯特·卡恩（Robert Kahn）提出 **网络互联（Internetworking）**：不建一个统一大网，而是设计一个**共同协议**去连接不同的底层网络。1974 年两人发表《A Protocol for Packet Network Intercommunication》提出 TCP；1978 年原 TCP 拆分为负责可靠传输的 **TCP** 与负责寻址和路由的 **IP**；1981 年随 [RFC 791](rfc791)、[RFC 793](rfc793) 正式发布而标准化；1983 年 1 月 1 日 ARPANET 全面切换到 TCP/IP，常被称为互联网“真正诞生之日”（课件 pp.4）。" },
        { t: "fig", kit: "timeline", caption: "依据课件 pp.4–5 重绘：TCP/IP 与骨干网的关键年份。", params: { events: [
          { year: "1969", text: "ARPANET 启用" },
          { year: "1974", text: "Cerf/Kahn 论文提出 TCP" },
          { year: "1978", text: "TCP 拆分为 TCP+IP" },
          { year: "1981", text: "RFC 791/793 标准化" },
          { year: "1983", text: "ARPANET 切换 TCP/IP" },
          { year: "1990", text: "ARPANET 退役" },
          { year: "1995", text: "NSFNET 退役" } ] } },
        { t: "p", text: "科研侧的接力是 NSFNET：1981 年 NSF 资助 CSNET 连接未入 ARPANET 的计算机系；1985 年启动 NSFNET，连接普林斯顿、匹兹堡、康奈尔、伊利诺伊、科罗拉多五个超算中心。骨干网三代演进：**第一代（1986）** 56 kbps、强制 TCP/IP、“骨干网+区域网”分层；**第二代（1988）** T1 线路，同年莫里斯蠕虫爆发催生 CERT；**第三代（1991）** T3 线路、运营外包给私营企业、走向商业化（课件 pp.5）。" },
        { t: "note", kind: "history", title: "军方网 → 科研网 → 商业网", text: "Internet 的身份变了三次：军网（ARPANET）→ 科研网（NSFNET）→ 商业网（1991 年后私营骨干）。今天承载你网页访问的，是第三代遗产演化出的商业 ISP 互联体系。" },
        { t: "note", kind: "myth", title: "误区：ARPANET 就是 Internet", text: "ARPANET 是**前身**：它最初运行自己的接口报文协议 NCP，1983 年才切换到 TCP/IP。“Internet”指互连的网际网（internetwork），其技术标志是 TCP/IP 而非某一张网。" },
      ],
      sources: [
        { name: "RFC 791", url: "https://www.rfc-editor.org/info/rfc791", note: "IP 标准文本（1981），课件 pp.4 所称“1981 年标准化”即指此族文档" },
        { name: "RFC 793", url: "https://www.rfc-editor.org/info/rfc793", note: "TCP 原始标准（现已被 RFC 9293 取代，见第 2 章）" },
        { name: "RFC 9293", url: "https://www.rfc-editor.org/info/rfc9293", note: "现行 TCP 规范（2022），核实记录见 notes/verify.md" },
      ],
      glossary: [
        { term: "ARPANET", en: "ARPANET", def: "1969 年启用的分组交换实验网，Internet 的前身；1983 年切换 TCP/IP，1990 年退役。" },
        { term: "网络互联", en: "internetworking", def: "用共同协议连接异种底层网络的设计思想，Internet 的方法论起点。" },
        { term: "NSFNET", en: "NSFNET", def: "美国国家科学基金会骨干网（1985–1995），推动 Internet 科研化与商业化。" },
      ],
    },
    {
      id: "s2", title: "规模、影响与设计原则", pages: [6, 10],
      summary: "用课件数据看 Internet 的物理与经济体量；理解支撑它的设计原则：分组交换、端到端、分层解耦。",
      blocks: [
        { t: "p", text: "课件 pp.6 给出了一组体量数字（幻灯片口径，作规模感参考）：全球互联网用户突破 54 亿（约人口 67%）、联网设备超 180 亿台；活跃海底光缆 500 余条、总长超 140 万公里，承载约 99% 的国际数据流量；月度流量进入艾字节（EB）时代；流媒体占下行流量 65% 以上。pp.7 进一步把影响分为经济、社会文化、政治地缘、科技创新四个领域，并点出数字鸿沟与安全风险等反面挑战。" },
        { t: "note", kind: "tip", title: "数据有时效", text: "pp.6 与 pp.40–41 的数字是课件撰写/引用时点（多处为 2025 年报告）的快照。学习时记住**量级与结构**（如“国际流量绝大部分走海底光缆”），具体数值以 CNNIC《中国互联网络发展状况统计报告》、ITU 等最新报告为准。" },
        { t: "p", text: "课件 pp.8 把 Internet 的技术创新归为四类，值得整章记住：**基础架构**（分组交换、端到端原则、TCP/IP 分层解耦）；**核心协议与系统**（无状态路由与 BGP、DNS、TCP 拥塞控制、NAT）；**应用与体验**（HTTP/HTML/URL、CDN、P2P）；**安全与演进**（TLS/HTTPS、QUIC 与 HTTP/3、SDN/NFV）。本课程八章基本就是沿这四类展开。" },
        { t: "h3", text: "设计原则：端到端、分层、分组交换（补充）" },
        { t: "note", kind: "extra", title: "补充说明", text: "课件 pp.10「Internet 设计原则」为图片页、无提取文字。以下三条是该页主题在文献中的通行表述（补充内容，非课件原文逐条摘录），用于补齐任务主线要求的“分层、封装、端到端”。" },
        { t: "list", items: [
          "**端到端原则**：可靠性、恢复、加密等“智能”放在通信两端的主机里实现（如 TCP 重传、TLS 加密），网络核心只做好本分的转发。pp.19 的“IP 与 ATM 两种思维”正是它的对照。",
          "**分层解耦**：各层只关心自己的服务与接口（应用/运输/网际/链路……），层间通过封装交互。换掉某一层的技术（如以太网→Wi-Fi）不影响上层应用。",
          "**分组交换**：数据切块加头独立发送，链路资源按需逐段占用（pp.14–16 详述）。",
        ] },
        { t: "fig", kit: "stack", caption: "分层与封装示意（补充图）：每层给上层数据加自己的“信封”（首部），链路层再成帧。", params: { layers: [
          { name: "应用层（HTTP、DNS…）", pdu: "报文 Message" },
          { name: "运输层（TCP、UDP）", pdu: "段 / 数据报" },
          { name: "网际层（IP）", pdu: "分组 / 数据报" },
          { name: "网络接口层（以太网、Wi-Fi…）", pdu: "帧 Frame" } ] } },
        { t: "anim", caption: "封装动画：自上而下逐层加首（报文→段→包→帧），接收端反向解封装（课件 pp.10 设计原则主题的动画版；分层细节见第 2 章）。", html: `<svg viewBox="0 0 640 210" width="640" height="210" role="img" xmlns="http://www.w3.org/2000/svg">
<rect data-rv="1" x="250" y="16" width="140" height="30" rx="5" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/><text data-rv="1" x="320" y="36" text-anchor="middle" style="font-size:11.5px;fill:var(--ink-strong)">报文 Message</text>
<rect data-rv="2" x="240" y="52" width="160" height="30" rx="5" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.5"/><text data-rv="2" x="320" y="72" text-anchor="middle" style="font-size:11.5px;fill:var(--accent-deep)">段 = TCP 首部 + 数据</text>
<rect data-rv="3" x="230" y="88" width="180" height="30" rx="5" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.5"/><text data-rv="3" x="320" y="108" text-anchor="middle" style="font-size:11.5px;fill:var(--accent-deep)">包 = IP 首部 + 段</text>
<rect data-rv="4" x="220" y="124" width="200" height="30" rx="5" style="fill:var(--gold-soft);stroke:#c9971f;stroke-width:1.5"/><text data-rv="4" x="320" y="144" text-anchor="middle" style="font-size:11.5px;fill:#8a6116">帧 = 首 + 包 + 尾（链路层）</text>
<text data-rv="2" x="420" y="72" style="font-size:10.5px;fill:var(--muted)">← 加：序号/端口/窗口</text>
<text data-rv="3" x="430" y="108" style="font-size:10.5px;fill:var(--muted)">← 加：源/目的 IP 地址</text>
<text data-rv="4" x="440" y="144" style="font-size:10.5px;fill:var(--muted)">← 加：MAC 地址与校验</text>
<text data-rv="1" x="200" y="36" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">应用层</text>
<text data-rv="2" x="200" y="72" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">运输层</text>
<text data-rv="3" x="200" y="108" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">网际层</text>
<text data-rv="4" x="200" y="144" text-anchor="end" style="font-size:10.5px;fill:var(--muted)">链路层</text>
<text x="320" y="186" text-anchor="middle" style="font-size:10.5px;fill:var(--muted)">物理层：比特流上线；接收端逐层解封装（剥首）还原</text>
<span data-cap="1" hidden>步骤 1：应用层把报文交给下层——此刻上层眼中只有"数据"本身。</span>
<span data-cap="2" hidden>步骤 2：运输层加 TCP 首部→段：序号、端口、窗口在此层出现（第 2 章 s6）。</span>
<span data-cap="3" hidden>步骤 3：网际层加 IP 首部→包：源/目的地址在此层出现（第 2 章 s3）。</span>
<span data-cap="4" hidden>步骤 4：链路层加帧首/帧尾→帧：MAC 地址与校验在此层出现；物理层变为比特上线。逐层加首即"封装"，接收端反向剥首即"解封装"。</span>
</svg>` },
        { t: "h3", text: "时延与吞吐：分组交换的代价（补充演算）" },
        { t: "p", text: "分组交换“高效”的代价是**排队时延**与**到达顺序不定**。课件 pp.15 已列出“时延变大：排队等待引起”。下面用存储转发模型做一次定量演算（补充内容，主线要求）。" },
        { t: "steps", items: [
          { t: "设定", d: "链路速率 R = 1 Mbps（10⁶ bit/s），报文长 L = 2000 byte = 1.6×10⁴ bit，路径含 2 段链路（1 台路由器存储转发），忽略传播与处理时延。" },
          { t: "单段发送时延", d: "L/R = 1.6×10⁴ / 10⁶ = **16 ms**。" },
          { t: "存储转发总时延", d: "第一段发完路由器才能发第二段：2 × 16 ms = **32 ms**（若整报一次性端到端为 16 ms + 传播时延）。" },
          { t: "切成分组的收益", d: "若切成 4 个 400 byte 分组流水线发送：总时延 ≈ (2+4−1)×(L/4)/R = 5×4 ms = **20 ms**，且链路被“逐段占用”而非整报独占——这就是 pp.15“高效：动态分配带宽，逐段占用链路资源”的定量含义。" },
          { t: "吞吐", d: "端到端吞吐 = 路径上最小瓶颈带宽（木桶效应）；网络层“尽力而为”不承诺吞吐，承诺要靠第 6 章的 QoS 机制。" },
        ] },
        { t: "p", text: "延伸：把这条“访问旅程”的时延拆开看，正是第 6 章 QoS 要管理的对象——时延、抖动、丢包（见 [QoS 章](#/ch6)）。" },
      ],
      sources: [
        { name: "CNNIC《中国互联网络发展状况统计报告》", url: "https://www.cnnic.net.cn/NMediaFile/2025/0730/MAIN1753846666507QEK67ZS9DH.pdf", note: "网民规模/普及率数字的权威出处（第 56 次报告，2025-07-21 发布）" },
        { name: "ITU Facts and Figures", url: "https://www.itu.int/en/ITU-D/Statistics/Pages/facts/default.aspx", note: "全球用户/接入量的另一权威口径，用于核对时效" },
      ],
      glossary: [
        { term: "端到端原则", en: "end-to-end argument", def: "智能（可靠性、安全等）置于通信两端主机、网络核心保持简单的架构原则。" },
        { term: "存储转发", en: "store-and-forward", def: "路由器收齐整个分组校验/查表后再转发的机制，是分组时延的来源之一。" },
        { term: "艾字节", en: "exabyte (EB)", def: "1 EB = 2⁶⁰ byte ≈ 10 亿 GB；课件 pp.6 用以描述月度流量量级。" },
      ],
    },
    {
      id: "s3", title: "Internet 结构：边缘与核心，两种交换", pages: [11, 16],
      summary: "边缘是主机（客户/服务器或 P2P），核心是路由器；报文交换与分组交换、电路交换的对比决定了一张网的气质。",
      blocks: [
        { t: "p", text: "Internet 在结构上分**边缘**与**核心**：边缘是参与通信的主机，核心是大量互连的路由器（课件 pp.11–14）。边缘有两种工作方式：**客户/服务器（C/S）**——服务器常在线、有固定地址，客户端主动请求；**P2P**——对等双方直接交换，每个节点既是客户又是服务器（pp.12–13；P2P 专题见 [第 8 章](#/ch8)）。" },
        { t: "fig", kit: "topo", caption: "分组交换示意（依据课件 p.14 重绘）：H1→H6 的报文被切成带编号的分组，经路由器 A–E 逐跳存储转发；不同分组可走不同路径。", params: { w: 640, h: 260, nodes: [
          { id: "h1", x: 60, y: 70, label: "H1", type: "host" },
          { id: "h6", x: 580, y: 70, label: "H6", type: "host" },
          { id: "a", x: 200, y: 70, type: "router" },
          { id: "b", x: 340, y: 40, type: "router" },
          { id: "c", x: 340, y: 120, type: "router" },
          { id: "d", x: 470, y: 70, type: "router" },
        ], edges: [
          { a: "h1", b: "a", label: "①②" }, { a: "a", b: "b", label: "①" }, { a: "a", b: "c", label: "②" },
          { a: "b", b: "d" }, { a: "c", b: "d" }, { a: "d", b: "h6", label: "①②" } ] } },
        { t: "fig", kit: "atopo", caption: "分组交换动画：同一报文的分组独立选路、链路逐段被按需占用（课件 pp.14–15 的动画版）。", params: { w: 640, h: 260, nodes: [
          { id: "h1", x: 60, y: 60, label: "H1", type: "host" },
          { id: "a", x: 220, y: 60, label: "A", type: "router" },
          { id: "b", x: 220, y: 180, label: "B", type: "router" },
          { id: "c", x: 390, y: 120, label: "C", type: "router" },
          { id: "h6", x: 560, y: 120, label: "H6", type: "host" },
        ], edges: [
          { a: "h1", b: "a" }, { a: "a", b: "c" }, { a: "b", b: "c" }, { a: "c", b: "h6" },
        ], msgs: [
          { from: "h1", to: "a", label: "分组①", step: 1, pkt: true, cap: "步骤 1：报文被切成分组，① 先行发出、到达路由器 A（存储转发：收齐才转发）。" },
          { from: "a", to: "c", label: "①", step: 2, pkt: true },
          { from: "h1", to: "b", label: "分组②③", step: 3, pkt: true, cap: "步骤 2：②③ 走另一条路径 B→C——分组独立路由，链路被逐段动态占用（pp.15 的“高效”）。" },
          { from: "b", to: "c", label: "②③", step: 4, pkt: true },
          { from: "c", to: "h6", label: "①②③", step: 5, pkt: true, cap: "步骤 3：分组乱序到达、在端系统重排；重排与可靠性由运输层保证（第 2 章），网络核心只做转发。" },
        ] } },
        { t: "h3", text: "报文交换 vs 分组交换 vs 电路交换" },
        { t: "p", text: "早期电报采用**报文交换**：整份报文收到后再整体转发，对长报文要求路由器整份缓存，时延与存储压力都大。**分组交换**把报文切成加首部的小块（分组），逐段存储转发、独立选路；**电路交换**（电话网）则先建立端到端专用电路再通信。课件 pp.15–16 的对比可整理为：（表为课件要点的整理）" },
        { t: "table", caption: "两种交换方式对比（整理自课件 pp.15–16）", head: ["", "分组交换", "电路交换"], rows: [
          ["优点", "高效：动态分配带宽、逐段占用链路；灵活：分组独立路由；迅速：无需建连即可发送；可靠：路径坏可绕行，生存性好", "通讯质量稳定；实时性强"],
          ["不足", "时延变大（排队等待）；带宽不确定（无连接预留）；开销增长（每分组带控制信息）；安全隐患（逻辑开放、分组暴露）", "资源利用率低（空闲也独占）；扩展与运维成本高；抗故障能力弱（单点断则电路断）"],
        ] },
        { t: "note", kind: "myth", title: "误区：分组交换＝没有时延、不会丢", text: "分组在每台路由器都要排队、缓存、校验；突发流量下队列溢出就丢分组。“迅速”指的是**无需建立连接**即可发送第一个分组，不是指时延为零。时延/丢包的治理是第 6 章 QoS 的主题。" },
        { t: "p", text: "分组“独立路由”意味着同一报文的先后分组可能走不同路径、乱序到达，由运输层重排（TCP 的职责之一，见 [第 2 章运输层](#/ch2)）。" },
      ],
      sources: [
        { name: "Stanford CS144", url: "https://cs144.github.io/", note: "端到端传输与分组交换的实验课程，扩展阅读" },
        { name: "MIT 6.829 讲义（Fall 2002）", url: "https://ocw.mit.edu/courses/6-829-computer-networks-fall-2002/pages/lecture-notes/", note: "早期课程讲义，含分组交换与路由专题" },
      ],
      glossary: [
        { term: "分组交换", en: "packet switching", def: "数据切块加首部独立传输、链路逐段占用的交换方式，Internet 的核心机制。" },
        { term: "电路交换", en: "circuit switching", def: "先建立端到端专用电路再通信的方式，质量稳定但利用率低。" },
        { term: "客户/服务器方式", en: "client/server", def: "边缘应用的一种：服务器常在线提供服务，客户端发起请求。" },
      ],
    },
    {
      id: "s4", title: "IP 与 ATM 之争、尽力而为", pages: [17, 21],
      summary: "ATM 代表电信业“完美连接”思维，IP 代表计算机业“简单核心+智能端”思维；胜负之后，“尽力而为”成为 Internet 的底色。",
      blocks: [
        { t: "p", text: "**ATM（异步传输模式）**开发于 1984 年，是 ANSI 与 ITU-T 面向“综合业务”提出的技术标准（课件 pp.17–18）。四个要点：**面向连接**——传输前先建立端到端 VP/VC（虚路径/虚链路）；**固定数据单元**——数据切成 53 字节固定信元（5 字节头 + 48 字节载荷）；**异步传输**——信元按统计复用方式在线路上传输；**综合承载**——语音、视频、数据统一承载。" },
        { t: "table", caption: "两种行业思维（整理自课件 pp.19）", head: ["", "ATM（电信行业思维）", "IP（计算机行业思维）"], rows: [
          ["连接与质量", "追求完美的连接可靠性和 QoS（建连预留）", "网络“尽力而为”即可"],
          ["可靠性放在哪", "网络设备复杂但终端简单（网络保可靠性）", "终端复杂：可靠性由主机上的 TCP 等协议保证"],
          ["适合的业务", "语音等实时、恒定比特率业务", "突发的数据业务"],
        ] },
        { t: "note", kind: "history", title: "历史技术：ATM 为何退出主流", text: "ATM 的信元开销（5/53 ≈ 9.4%）与建连复杂度在突发数据业务面前不敌“简单IP+智能端”；90 年代末运营商骨干转向过 MPLS/过原生 IP 后，ATM 作为承载技术基本退出骨干（其在部分接入/专线场景仍有遗留）。本条为历史背景补充。" },
        { t: "p", text: "胜出的是 IP 的**尽力而为（best-effort）**：网络不保证数据包的到达顺序、时延或可靠性，只负责“尽力”转发（课件 pp.20）。由此四个“不保证”：实时性、可靠性、关键数据性能、安全性。可靠性与顺序由端系统 TCP 补齐，安全由 TLS/IPsec 等补齐——这正是端到端原则的体现。" },
        { t: "note", kind: "extra", title: "补充：尽力而为 ≠ 撒手不管", text: "后续技术都是在“尽力而为”之上加能力而不推翻它：MPLS 用标签交换做快速转发与流量工程；SDN 把控制平面集中化；IPv6 扩展地址空间并改进首部（[第 7 章](#/ch7)）；NFV 把网元软件化；DiffServ/IntServ 提供 differentiated 服务（[第 6 章](#/ch6)）。课件 pp.21 列出 MPLS、SDN、IPv6、NFV 四条提升途径。" },
        { t: "p", text: "对照记忆：**核心简单、边缘智能**是 Internet 与电信网分道扬镳的分水岭。今天云厂商的 SD-WAN、ANYCAST DNS 等实践，仍是在“简单核心”上做文章。" },
      ],
      sources: [
        { name: "ITU-T I.113（ATM 术语）", url: "https://www.itu.org/", note: "ATM 标准族入口（ITU 官网），课件 pp.17 所称 ANSI/ITU-T 标准出处" },
        { name: "RFC 2475", url: "https://www.rfc-editor.org/info/rfc2475", note: "DiffServ 架构（INFORMATIONAL）：在尽力而为之上提供区分服务的官方思路" },
      ],
      glossary: [
        { term: "ATM", en: "Asynchronous Transfer Mode", def: "面向连接、53 字节定长信元的交换技术，曾被视为综合业务骨干方案。" },
        { term: "尽力而为", en: "best-effort", def: "IP 网络默认服务模型：不保证顺序、时延、可靠性与安全性，只尽力转发。" },
        { term: "VP/VC", en: "virtual path / virtual channel", def: "ATM 的虚路径/虚链路标识，面向连接的具体体现。" },
      ],
    },
    {
      id: "s5", title: "标准化组织与中国 Internet 之路", pages: [22, 41],
      summary: "RFC/IETF 是 Internet 的“立法程序”；中国从第一封电子邮件走到 IPv6 规模领先，话语权与短板并存。",
      blocks: [
        { t: "p", text: "网络标准不只来自 Internet 圈：ISO、ANSI、IEEE、ITU、IEC、EIA、NIST 等组织各自制定通信/计算机标准（课件 pp.22）。Internet 自己的标准体系是：**ISOC**（因特网协会）旗下 **IAB**（体系结构研究委员会）、**IETF**（工程任务组，实际写标准的工坊）、**IRTF**（研究组），加上 **IANA**（编号与名称分配，后由 **ICANN** 承接）与 **RFC 编辑部**。Internet 协议标准都以 **RFC** 文档形式发表，按时间先后编号；但“RFC 不等于标准”——只有进入标准轨的 RFC 才是标准（课件 pp.23）。" },
        { t: "note", kind: "history", title: "标准制定阶段的演进", text: "课件 pp.23 给出四阶段：草案 → 建议标准 → 草案标准 → 正式标准（对应早期 BCP 77/RFC 2026 模型）。现状：2011 年 RFC 6410 修订 BCP 77 后**取消了“草案标准（Draft Standard）”一级**，标准轨现为 建议标准（Proposed Standard）→ 互联网标准（Internet Standard）；“草案（Internet-Draft）”只是工作稿，发布即成 RFC、不一定是标准。核对记录见 notes/verify.md。" },
        { t: "p", text: "中国接入时间线（课件 pp.29–30）：**1987-09-14** 钱天白发出中国第一封电子邮件（“Across the Great Wall we can reach every corner in the world”，发往卡尔斯鲁厄大学，20 日送达）；**1990-11-28** 注册登记顶级域名 .CN；**1994-04** 实现与互联网的全功能连接（64 kbps），被国际正式承认；**1996-01** 全国骨干网建成开通。1996 年 3 月清华提交的中文编码标准被通过为 RFC 1922，是中国第一个被认可的 RFC 提交（课件 pp.33）。" },
        { t: "fig", kit: "timeline", caption: "依据课件 pp.29–30 重绘：中国接入 Internet 的四个节点。", params: { events: [
          { year: "1987", text: "第一封电子邮件" }, { year: "1990", text: "顶级域名 .CN" },
          { year: "1994", text: "全功能连接 64K" }, { year: "1996", text: "骨干网开通" } ] } },
        { t: "p", text: "**中国之困**（课件 pp.32，幻灯片口径）：全球 13 台根域名服务器中美国占 1 主 9 辅；A 类 IPv4 地址美国占过半；RFC 标准美国占三分之二以上——中国当时没有根服务器、没有 A 类地址、没有核心 RFC 话语权。这一结构性短板直接推动了走向 IPv6 的国家选择（pp.33）。" },
        { t: "p", text: "**崛起数据**（课件 pp.36–41，均为课件引用的报告口径；来源核实见 notes/verify.md）：世界互联网大会乌镇峰会 2014 年起每年举办；《世界互联网发展报告》2025 年前五为美国（77.89）、中国（69）、新加坡、荷兰、韩国（课件口径；第 4 轮回溯：77.89/69.00 经核实为《世界互联网发展报告 **2024**》的发展指数得分，该排名与 2023 版前五一致；2025 版发布材料未见公开得分——两说并列，详见来源注记）；第 56 次 CNNIC 报告（2025-07）：网民 11.23 亿、普及率 79.7%；《中国 IPv6 发展报告（2025）》（2025-10 发布，数据截至 2025-09）：IPv6 活跃用户 8.65 亿居世界第一、IPv6 地址 71590 块 /32（占全球 14.61%、世界第二）、27 个骨干直联点全部开通 IPv6、骨干直联点 IPv6 流量占比 28.25%（第 4 轮回溯：三项数字均经网信办官网与央视原文逐字核实；第 5 轮核实：「27 个骨干网直联点全部开通 IPv6」句经报告全文转载页逐字核实——报告原文作「骨干网直联点」，详见来源；另《中国 IPv6 发展报告（2026）》提「28 个骨干直联点」，系二手来源、仅留档 verify.md，不影响本版 2025 口径）；课件另引全球 25 台 IPv6 根服务器中国 1 主 3 辅、中国贡献 347 个 RFC（截至 2024-09，全球第七）。" },
        { t: "note", kind: "tip", title: "读数据的方法", text: "以上数字分属不同报告与时点（2024-09 至 2025-11）。课堂讨论时先问三个问题：谁发布的？何时统计？口径是什么（活跃用户/地址块/流量占比）？这是阅读任何行业报告的基本功。" },
        { t: "p", text: "面向未来（课件 pp.26–27）：AI 深度融合与智能体、6G 与算网融合、全息通信与数字孪生、产业数字化；核心技术分四类——基石（IPv6、5G-A/光宽带）、智能融合（AI、物联网与边缘计算）、信任与价值（区块链/Web3、零信任）、前沿探索（语义网、算力网络）。其中 **IPv6** 将在 [第 7 章](#/ch7) 展开。" },
      ],
      sources: [
        { name: "RFC 编辑器（RFC 索引）", url: "https://www.rfc-editor.org/", note: "全部 RFC 的官方入口；标准轨状态以 rfc-editor 元数据为准" },
        { name: "IETF 关于 RFC 6410/BCP 77 的说明", url: "https://www.rfc-editor.org/info/rfc6410", note: "取消 Draft Standard 一级的依据" },
        { name: "CNNIC 统计报告", url: "https://www.cnnic.net.cn/", note: "CNNIC 官网（统计报告入口）；第 56 次报告 PDF 见 s2 来源" },
        { name: "《中国 IPv6 发展报告（2025）》发布报道", url: "https://news.cctv.com/2025/10/29/ARTIglnoeEGkWBrDjDwnujgd251029.shtml", note: "IPv6 活跃用户 8.65 亿、71590 块/32、骨干直联点流量占比 28.25% 等数字的出处（央视网，2025-10-29；第 4 轮回溯：71590 块 /32、14.61%、28.25%、8.65 亿均经该页原文逐字核实）" },
        { name: "《中国 IPv6 发展报告（2025）》全文转载（新浪财经）", url: "https://finance.sina.com.cn/jjxw/2025-10-29/doc-infvpywq8798242.shtml", note: "报告全文的网络转载（注明引央视新闻；华为 JDC/百度百科等转载文本一致）——第 5 轮核实：「全国27个骨干网直联点全部开通IPv6，IPv6网间带宽达45.80Tbps」等句经该页 curl+grep 逐字核实；专家委员会未发布官方 PDF（维持 r4 口径），本页为目前可核的最接近全文文本" },
        { name: "《中国 IPv6 发展报告（2025）》发布（中央网信办官网）", url: "https://www.cac.gov.cn/2025-10/29/c_1763461511792796.htm", note: "网信办官网 2025-10-29：IPv6 活跃用户 8.65 亿、占网民 77.02%；报告由推进 IPv6 规模部署和应用专家委员会主办的第四届中国 IPv6 创新发展大会发布（第 4 轮回溯：官网与央视口径一致；报告原文作「骨干网直联点」、活跃用户句作「位居世界前列」，「世界第一」见央视标题与报告总述句）" },
        { name: "《世界互联网发展报告 2024》蓝皮书发布报道（中国网）", url: "http://news.china.com.cn/2024-11/21/content_117561880.shtml", note: "中国网 2024-11-21：「美国和中国的互联网发展水平依然位居全球领先地位（得分分别为 77.89 和 69.00）」，前十为美、中、韩、芬、新、荷、瑞士、丹麦、加、瑞典（第 4 轮回溯：课件所引 77.89/69 实为 2024 版得分；中国青年报同日报道互证）" },
        { name: "《世界互联网发展报告 2025》蓝皮书发布（中央网信办官网）", url: "https://www.cac.gov.cn/2025-11/08/c_1764328525787465.htm", note: "网信办官网 2025-11-08：发布稿未含发展指数得分/排名（第 4 轮回溯：截至 2026-12 未检索到 2025 版公开得分；课件「前五为新加坡、荷兰、韩国」与 2023 版前五一致——澎湃 2023-11-08 报道前十为美、中、新、荷、韩、芬、瑞典、日、加、法）" },
        { name: "第 56 次《中国互联网络发展状况统计报告》发布页", url: "https://cnnic.org.cn/n4/2025/0721/c88-11328.html", note: "CNNIC 官网发布页：截至 2025-06 网民 11.23 亿、普及率 79.7%（第 3 轮复核：与新华社/人民网 2025-07-21 报道一致）" },
        { name: "互联网核心技术的中国贡献：RFC 数量及占比分析", url: "https://cernet.edu.cn/info/zt/tj/202411/t20241111_2641046.shtml", note: "中国教育网络 2024-11-11：中国大陆作者 RFC 总量 347 篇（数据截至 2024-09，与课件一致）；但按作者所在国家统计截至 2024-08-11 排名世界第六——与课件「全球第七」不一致，两说并列（详见 notes/verify.md）" },
        { name: "雪人计划与 IPv6 根服务器（吴建平院士专访）", url: "https://www.edu.cn/xxh/focus/li_lun_yj/201711/t20171130_1570444.shtml", note: "央视财经访谈（中国教育和科研计算机网 edu.cn 2017-11-30 转载）：雪人计划全球完成 25 台 IPv6 根服务器架设、中国部署其中 4 台；「1 主 3 辅」细分见百科等多个二手来源，未获一手公告" },
      ],
      glossary: [
        { term: "RFC", en: "Request for Comments", def: "Internet 系列文档的发表形式；按编号顺序发布，只有标准轨文档才是标准。" },
        { term: "IETF", en: "Internet Engineering Task Force", def: "Internet 工程任务组，事实上的标准制定工坊；中国已是其除美国外第二大力量（课件 pp.23）。" },
        { term: "根域名服务器", en: "root name server", def: "DNS 层级顶端服务器；课件 pp.32/40 以 13 台 IPv4 根与 25 台 IPv6 根说明话语权问题。" },
      ],
    },
  ],
  quiz: [
    { id: "ch1-q1", type: "single", question: "课程课件把哪一事件称为互联网“真正诞生之日”？", options: [
      "1969 年 ARPANET 启用",
      "1974 年 Cerf 与 Kahn 发表 TCP 论文",
      "1983 年 1 月 1 日 ARPANET 全面切换到 TCP/IP",
      "1994 年中国实现全功能连接",
    ], answer: [2],
      explain: [
        "1969 年启用的是 ARPANET，当时仍运行 NCP，不是 TCP/IP 互联网。",
        "1974 年论文提出 TCP 思想，是技术起点而非'诞生'事件。",
        "正确：课件 pp.4 明确以 1983-01-01 ARPANET 全面切换 TCP/IP 为'真正诞生之日'。",
        "1994 年是中国全功能连接互联网的时间（pp.30），与世界诞生无关。",
      ],
      analysis: "区分三个年份：1969（ARPANET 启用）、1983（TCP/IP 切换=诞生）、1994（中国接入）。见课件 pp.4、30。",
      pages: [4, 5] },
    { id: "ch1-q2", type: "single", question: "关于分组交换与电路交换，下列哪项是分组交换的**不足**？", options: [
      "动态分配带宽、逐段占用链路资源",
      "分组可独立选择路由、生存性好",
      "每个分组携带首部，开销增长",
      "无需建立连接即可迅速发送",
    ], answer: [2],
      explain: [
        "这是课件 pp.15 列出的优点（高效）。",
        "这是优点（灵活、可靠）。",
        "正确：每个分组都要带地址等控制信息，开销随分组数增长（pp.15）。",
        "这是优点（迅速）。",
      ],
      analysis: "pp.15 的四优点（高效/灵活/迅速/可靠）对四不足（时延变大/带宽不确定/开销增长/安全隐患）。逐项对号即可。",
      pages: [15, 16] },
    { id: "ch1-q3", type: "multi", question: "ATM 的技术特征包括哪些？（多选）", options: [
      "面向连接：传输前建立端到端 VP/VC",
      "固定 53 字节信元作为数据单元",
      "无连接：每个信元独立选路",
      "综合承载语音、视频与数据",
    ], answer: [0, 1, 3],
      explain: [
        "正确：pp.17 明确 ATM 面向连接、先建 VP/VC。",
        "正确：53 字节固定信元（5 头 48 载荷）是 ATM 标志。",
        "错误：无连接独立选路是 IP 的特征；ATM 信元沿已建立的虚电路按序传输。",
        "正确：综合承载是 ATM 的设计目标。",
      ],
      analysis: "ATM=面向连接+定长信元+综合承载；'无连接、独立选路'恰是它与 IP 的分野（pp.17–19）。",
      pages: [17, 18] },
    { id: "ch1-q4", type: "single", question: "【应用题】链路速率 2 Mbps，报文 4000 byte，经 1 台路由器存储转发（共 2 段链路，忽略传播时延）。若改用 4 个等长分组流水线传输，总时延约为整报传输的多少？", options: [
      "相同，都是 32 ms",
      "整报需 32 ms，分组流水线约 20 ms（为整报的 62.5%）",
      "分组更慢，因为要加 4 次首部",
      "无法比较",
    ], answer: [1],
      explain: [
        "错误：整报 = 2 段 × 16 ms = 32 ms；流水线 = (2+4−1)×4 ms = 20 ms，两者不同。",
        "正确：整报 32 ms；4 分组流水线 (跳数+分组数−1)×每分组发送时延 = 5×4 ms = 20 ms = 62.5%。",
        "错误：计入每分组首部后流水线仍显著更快，收益主导。",
        "错误：模型给定后可以精确计算。",
      ],
      analysis: "存储转发流水线公式：总时延 = (跳数 + 分组数 − 1) × 每分组发送时延。整报是分组数=1 的特例：(2+1−1)×16=32 ms。本解法对应 s2 的补充演算方法。",
      pages: [15] },
    { id: "ch1-q5", type: "judge", question: "判断：RFC 文档都是 Internet 标准。", options: ["正确", "错误"], answer: [1],
      explain: [
        "错误选项：若 RFC 都是标准，则实验性、信息性文档也算标准，显然不成立。",
        "正确：课件 pp.23 原文'Internet 协议标准都是以 RFC 文档形式发表，反之不然'——RFC 是发表形式，标准轨只是其中一部分。",
      ],
      analysis: "RFC 按编号发布，包含标准轨（Proposed/Internet Standard）、BCP、信息性、实验性等多种类别；核对某 RFC 是否标准请看 rfc-editor 元数据的 status 字段（本站 notes/verify.md 有核对表）。",
      pages: [23] },
    { id: "ch1-q6", type: "single", question: "【应用题】某路由器接口正把一个大报文切成分组发送，此时另一台主机突发大量小分组。最可能先发生的现象是？", options: [
      "路由器为突发流单独建立电路保证带宽",
      "接口输出队列积压，排队时延上升甚至丢分组",
      "大报文自动改走空闲路径以避开拥塞",
      "ICMP 立即通知源端降速",
    ], answer: [1],
      explain: [
        "错误：IP 核心不建电路，这是电路交换/ATM 的做法（pp.16–19）。",
        "正确：尽力而为网络中拥塞表现为排队→时延上升→队列溢出丢包（pp.15、20）。",
        "错误：路径选择由路由协议决定，不会因单接口拥塞自动逐流改路（流量工程是 MPLS 等增强，pp.21）。",
        "错误：ICMP 可报告差错（如 TTL 超时、目的不可达），但'拥塞降速'不是 ICMP 的默认行为；TCP 靠自身拥塞控制降速（第 2 章）。",
      ],
      analysis: "本题把 pp.15'时延变大：排队等待引起'与 pp.20'尽力而为'放进场景。降速的智能在端系统（TCP），这正是端到端原则。",
      pages: [15, 20] },
  ],
  labs: [],
};
