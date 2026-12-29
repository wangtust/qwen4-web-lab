/* ch2.js — 第2章 Internet 基础（依据 第2章_Internet基础.pptx，pp.1–83）
   内嵌引号一律使用全角引号；补充/历史块明确标注。 */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch2 = {
  id: "ch2", num: 2,
  title: "Internet 基础",
  sourceFile: "第2章_Internet基础.pptx",
  pageRange: [1, 83],
  tagline: "IP 编址与子网、ARP、ICMP、TCP/UDP、DNS、DHCP、Web 与邮件：一次网页访问用到的全部基础协议。",
  objectives: [
    "掌握 IP 地址结构、分类与特殊地址，能做完备的子网/VLSM/CIDR 计算（课件 pp.2–11）",
    "说出 IP 数据报关键字段与“无连接、不可靠”的确切含义（课件 pp.12–17）",
    "复述 ARP 六步过程与 ICMP 差错/查询报文的使用边界（课件 pp.18–36）",
    "区分 TCP 流量控制与拥塞控制，读懂三次握手、重传定时器与快速重传（课件 pp.37–51）",
    "描述 DNS 迭代/递归解析与缓存机制、DHCP 即插即用配置（课件 pp.54–67）",
    "（补充）用 RFC 6298 公式计算 RTO；理解 HTTP/1.1→3 各自消除队头阻塞的层次",
  ],
  caseStage: {
    title: "打包：解析、编址与封装",
    text: "浏览器先问 DNS 要 IP（本章 s8），再判断目的地址是否同网段、用 ARP 拿到下一跳 MAC（s4），把 HTTP 请求塞进 TCP 段、IP 包、以太网帧（s3、s6、s10）。本章就是把你这次访问的“包装过程”逐层拆开。",
  },
  sections: [
    {
      id: "s1", title: "IP 编址：分类、特殊地址与私有段", pages: [2, 4],
      summary: "32 位地址=网络号+主机号；分类编址按 w 值划 A/B/C/D/E；网络号、广播、回送、私有两类特殊地址各有用途。",
      blocks: [
        { t: "p", text: "TCP/IP 为每台主机分配一个**全网唯一的标识地址**，既标识“是谁”也标识“在哪”（课件 pp.2）。IPv4 地址 32 位，点分十进制 w.x.y.z，结构上是**网络标识号 + 主机标识号**两级。" },
        { t: "table", caption: "分类编址（整理自课件 pp.3）", mono: true, head: ["类别", "w 的范围", "网络 ID", "主机 ID", "网络数", "每网主机数"], rows: [
          ["A", "1–126", "w", "x.y.z", "126", "16777214"],
          ["B", "128–191", "w.x", "y.z", "16384", "65534"],
          ["C", "192–223", "w.x.y", "z", "2097152", "254"],
          ["D", "224–239", "多播保留", "—", "—", "—"],
          ["E", "240–254", "实验保留", "—", "—", "—"],
        ] },
        { t: "note", kind: "history", title: "分类编址已退场，但仍是读旧文档的钥匙", text: "有类编址（classful）在 1993 年被 CIDR 取代（见 s2 与 [RFC 4632](rfc4632)）：w=127 被留作回环而非 A 类可用段、B 类 128–191 跳过 127，都是课件表中的细节。今天读历史文档、看 /8 /16 的“口径”仍要用它；新网络规划一律用前缀长度。" },
        { t: "p", text: "**特殊地址**（课件 pp.4）：**网络地址**=主机号全 0（代表这个网段本身）；**广播地址**=主机号全 1（网内广播）；**受限广播**=32 位全 1（255.255.255.255，只在本地链路有效，路由器不转发）；**回送地址** 127.0.0.0/8（测试与本机进程间通信，不发到接口上）；**私有地址**三段：10.0.0.0/8、172.16.0.0/12、192.168.0.0/16——Internet 不分配也不路由，供内网复用（配合 NAT，见 [第 1 章](#/ch1) s2 的创新清单）。" },
        { t: "note", kind: "myth", title: "误区：127.0.0.1 是“本机专用所以能上网”", text: "发往回送地址的数据报**不会交付给主机接口**、更不出网（pp.4）。它用于本机协议栈自检与本机进程通信；ping 127.0.0.1 通只说明本机 TCP/IP 栈正常，与外部连通性无关。" },
      ],
      sources: [
        { name: "RFC 791", url: "https://www.rfc-editor.org/info/rfc791", note: "IPv4 编址与数据报的原始标准" },
        { name: "RFC 1918", url: "https://www.rfc-editor.org/info/rfc1918", note: "私有地址三段的规范出处" },
        { name: "RFC 1122", url: "https://www.rfc-editor.org/info/rfc1122", note: "回送地址与主机要求" },
      ],
      glossary: [
        { term: "网络号/主机号", en: "network/host part", def: "IP 地址的两级结构：网络号标识网段，主机号标识网内接口。" },
        { term: "受限广播", en: "limited broadcast", def: "255.255.255.255，仅本链路有效；路由器不转发。" },
        { term: "私有地址", en: "private address", def: "RFC 1918 保留的三段内网地址，Internet 上不可路由。" },
      ],
    },
    {
      id: "s2", title: "子网划分、VLSM 与 CIDR", pages: [5, 11],
      summary: "借主机位做子网号得三级结构；VLSM 对子网再划分以省地址；CIDR/超网反向聚合路由表项，终结分类编址。",
      blocks: [
        { t: "p", text: "**子网划分**：从主机号中借若干位作**子网号**，地址结构由（网络 ID，主机 ID）二级变成（网络 ID，子网 ID，主机 ID）三级；子网长度由**子网掩码**确定；对外部网络**不可见**——互联网只见网络号，子网是组织内部事务（课件 pp.7）。" },
        { t: "p", text: "**VLSM（可变长子网掩码）**：对已划分的子网**再划分**，让不同大小的子网用不同长度掩码，目的是优化可用地址空间、避免浪费（课件 pp.8）。课件 pp.9 的例题值得逐步走一遍：" },
        { t: "steps", items: [
          { t: "需求", d: "B 类网络 172.16.0.0；要 13 个容纳 4000 台的子网 + 6 个容纳 250 台的子网；题设全 0/全 1 子网不可用。" },
          { t: "大子网", d: "4000 台 → 需主机位 h 满足 2^h−2 ≥ 4000 → h=12（4094）→ 前缀 /20。把 B 类切成 /20 得 16 块，取 14 块（题设限制），前 13 块给 4000 台网。" },
          { t: "再划分", d: "第 14 块 172.16.224.0/20 再划 /24（254 台 ≥ 250），得 14 个二级子网，取前 6 个给 250 台网（pp.9）。" },
          { t: "核对", d: "/20 块大小 = 2^12 = 4096 个地址，172.16.224.0/20 覆盖 172.16.224.0–172.16.239.255；其内 /24 从 172.16.224.0 起每 256 一个，共 16 个，取 6 个即可。" },
        ] },
        { t: "p", text: "**超网与 CIDR**：IETF 提出超网（supernet）与无类域间路由 CIDR——同一概念的两面：超网是“把多个小网络合并成一个大网络”的实现，CIDR 是其技术核心。CIDR 灵活选择主机号长度、不再机械分类；与子网划分**方向相反**：子网是一个网络在内部切细，CIDR 是多个网络在外部**聚合**成一条路由表项，记作 [起始网络号, C 类数量]（课件 pp.10）。pp.11 给出当年按地区分配的 C 类地址范围（亚太 202.0.0.0–203.255.255.255 等）。" },
        { t: "note", kind: "extra", title: "补充：为什么聚合能救路由表", text: "CIDR 之前路由表按分类网络逐条公布，90 年代初 Internet 路由表爆炸。聚合（以及逐跳最长前缀匹配，见 [第 3 章](#/ch3)）把 202.0.0.0/8 这类前缀合并成一条，是 Internet 可扩展的第一次续命；RFC 4632 是 CIDR 的现行描述（BCP，取代 RFC 1519）。" },
        { t: "lab", id: "subnet", note: "动手验证：/24、/26 子网的网络号/广播/可用范围，以及 /0、/31、/32 与非法输入的行为。" },
      ],
      sources: [
        { name: "RFC 4632", url: "https://www.rfc-editor.org/info/rfc4632", note: "CIDR 现行规范（BCP，取代 RFC 1519）" },
        { name: "RFC 950", url: "https://www.rfc-editor.org/info/rfc950", note: "IP 子网化的原始文档（1985）" },
        { name: "RFC 3021", url: "https://www.rfc-editor.org/info/rfc3021", note: "/31 点对点链路用法（实验中的边界用例依据）" },
      ],
      glossary: [
        { term: "子网掩码", en: "subnet mask", def: "32 位掩码，标明地址中网络+子网部分的长度。" },
        { term: "VLSM", en: "variable length subnet masking", def: "对子网再按需求使用不同前缀长度，节省地址空间。" },
        { term: "CIDR/超网", en: "classless inter-domain routing", def: "无类前缀与路由聚合：多个网络合并为一条表项。" },
      ],
    },
    {
      id: "s3", title: "IP 数据报：字段、特征与选项", pages: [12, 17],
      summary: "无连接、不可靠、尽力而为；首部 20 字节固定+可选；TTL/协议/片偏移等字段各司其职。",
      blocks: [
        { t: "fig", kit: "ipheader", caption: "IPv4 首部字段（依据课件 pp.13–14 字段清单绘制）。TTL 与协议字段青色高亮。" },
        { t: "table", caption: "关键字段速记（整理自课件 pp.13–14）", head: ["字段", "作用", "易错点"], rows: [
          ["版本 / 头标长 IHL", "版本号；首部长度（32 位编组）", "IHL 单位是 4 字节，不是字节"],
          ["服务类型 ToS", "主机要求子网提供的服务类型/优先权", "后被 DiffServ 重写（第 6 章）"],
          ["数据报长度", "首部+数据区总长（字节）", "最大 65535"],
          ["标识 / 标志 / 片偏移", "分片重组三件套：DF、MF、偏移（8 字节单位）", "片偏移单位是 8 字节"],
          ["TTL", "生存期计数器，每过一跳减 1，为 0 丢弃并回 ICMP 超时报文", "防环的关键；tracert 利用它"],
          ["传输协议", "交付给哪个运输层协议（6=TCP、17=UDP、1=ICMP）", "不是端口号"],
          ["表头校验和", "只校验首部", "每跳 TTL 变都要重算"],
          ["源/目的地址、选项、填充", "端点与可选控制信息", "选项少用（处理代价高）"],
        ] },
        { t: "anim", caption: "IPv4 分片与重组动画：总长 4000 B 的数据报按 MTU 1500 B 切三片，片偏移以 8 字节为单位；目的端按 ID/偏移/MF 重组（课件 pp.13–14 字段 + RFC 791 §3 的动画版）。", html: `<svg viewBox="0 0 640 300" width="640" height="300" role="img" xmlns="http://www.w3.org/2000/svg">
<rect x="40" y="22" width="560" height="34" rx="5" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/><text x="320" y="44" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px;fill:var(--ink-strong)">原始数据报：总长 4000 B = 首部 20 B + 数据 3980 B（ID=42，DF=0）</text>
<text data-rv="1" x="40" y="76" style="font-size:11px;fill:var(--muted)">链路 MTU = 1500 B → 每片最多带 1480 B 数据 → 切成 3 片</text>
<g data-rv="2"><rect x="40" y="90" width="230" height="28" rx="4" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="155" y="109" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">片1 总1500：ID=42 MF=1 偏移=0</text></g>
<g data-rv="3"><rect x="40" y="124" width="230" height="28" rx="4" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="155" y="143" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">片2 总1500：ID=42 MF=1 偏移=185</text></g>
<g data-rv="4"><rect x="40" y="158" width="160" height="28" rx="4" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="120" y="177" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">片3 总1040：MF=0 偏移=370</text></g>
<text data-rv="2" x="290" y="109" style="font-family:var(--mono);font-size:10.5px;fill:var(--muted)">偏移单位=8 B：0、1480/8=185、2960/8=370</text>
<g data-rv="5"><line x1="278" y1="132" x2="330" y2="132" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#fg1)"/><rect x="336" y="90" width="264" height="110" rx="6" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/><text x="468" y="112" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:var(--ink-strong)">目的端重组</text><text x="348" y="134" style="font-size:10.5px;fill:var(--ink)">· 同一 ID=42 的片才归同一报</text><text x="348" y="152" style="font-size:10.5px;fill:var(--ink)">· 偏移须连续覆盖 0–3979 字节</text><text x="348" y="170" style="font-size:10.5px;fill:var(--ink)">· 最后一片 MF=0 标记结束</text><text x="348" y="188" style="font-size:10.5px;fill:#b42318">· 缺片→超时丢弃整报，靠上层重传</text></g>
<defs><marker id="fg1" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker></defs>
<span data-cap="1" hidden>步骤 1：分片发生在"数据报长度 > 路径 MTU"时；DF=0 才允许分片。</span>
<span data-cap="2" hidden>步骤 2：片 1 带字节 0–1479，MF=1（后面还有），偏移 0。</span>
<span data-cap="3" hidden>步骤 3：片 2 带字节 1480–2959，偏移 1480/8=185（单位是 8 字节，不是 1 字节）。</span>
<span data-cap="4" hidden>步骤 4：片 3 带字节 2960–3979，MF=0 表示最后一片；总长 1020+20=1040 B。</span>
<span data-cap="5" hidden>步骤 5：目的端收齐同 ID、偏移连续的片才重组；缺任一片则超时丢弃整个数据报。</span>
</svg>` },
        { t: "note", kind: "tip", title: "预测并验证", text: "先预测再看图：若**片 2 丢失**，目的端会怎么做？——重组等待全部片到达；超时后**丢弃整个数据报**（IPv4 不向源端通知重组失败），由源端上层协议超时重传整个数据报。推论：任一分片丢失都会放大为整报重传，这就是“分片放大丢包”，也是 PMTU 发现（RFC 8201/1981 链）与 TCP MSS 协商存在的理由。" },
        { t: "p", text: "课件 pp.15 的定性结论要背下来：IP 是**无连接、不可靠**的数据报协议——无连接=交换数据前不建会话；不可靠=传递没有担保；IP 总是**尽力**传递，数据报可能丢失、乱序、重复或延迟，IP **不尝试恢复**。恢复是端系统（TCP）的事。" },
        { t: "p", text: "**选项**（pp.16–17）：任选、长度不定，用于网络控制和测试；分四类，其中 0 类（数据报或网络控制）与 2 类（调试与测量）被使用，1、3 类未用；**主机与路由器处理存在差异**（路由器必须实现的部分更多）。" },
        { t: "note", kind: "myth", title: "误区：“不可靠”=容易丢包没法用", text: "“不可靠”是**协议不承诺**（best-effort，无确认无重传），不是“质量差”。实际丢包率通常很低；需要担保的应用把担保交给 TCP（确认、重传、排序）。把两者混为一谈，就会误以为 TCP 跑在“可靠网络”上。" },
      ],
      sources: [
        { name: "RFC 791", url: "https://www.rfc-editor.org/info/rfc791", note: "数据报格式与字段定义" },
        { name: "RFC 792", url: "https://www.rfc-editor.org/info/rfc792", note: "TTL 超限时回送的 ICMP 超时报文" },
      ],
      glossary: [
        { term: "TTL", en: "time to live", def: "跳数限制字段；归零即丢弃并报告源端，防止分组兜圈。" },
        { term: "尽力而为", en: "best-effort", def: "IP 的服务承诺上限：尽力转发，不保证到达、顺序与时延。" },
      ],
    },
    {
      id: "s4", title: "ARP：把 IP 翻译成 MAC", pages: [18, 28],
      summary: "同一链路内由 IP 查物理地址：缓存→广播请求→单播回应→写缓存；ARP 代理用于把前缀映射到两个物理地址。",
      blocks: [
        { t: "p", text: "链路层交付帧需要**MAC 地址**，而 IP 层手里只有 IP 地址。**ARP（地址解析协议）**完成“由 IP 地址查对应的物理地址”（课件 pp.18、26；[RFC 826](rfc826)）。课件 pp.20 给出六步过程，pp.21–24 用 172.16.3.1 找 172.16.3.2 的例子逐步演示：" },
        { t: "steps", items: [
          { t: "① 检查 ARP 缓存", d: "发送方先查本地 ARP Cache 有无目标 IP 的映射；有则直接封装发送。" },
          { t: "② 广播 ARP 请求", d: "没有则广播「I need the Ethernet address of 172.16.3.2」——链路上所有主机都收到，但只有目标认领。" },
          { t: "③④ 目标单播回应", d: "目标回「The message is for me. Here is my Ethernet address.」，**单播**发送自己的 MAC（例中 0800.0020.1111）。" },
          { t: "⑤⑥ 双方写缓存并通信", d: "请求方把映射写入缓存（有生存期），随后发送 IP 数据包；目标方也可借此学到请求方映射。" },
        ] },
        { t: "fig", kit: "aseq", caption: "ARP 六步过程动画：广播请求、 bystander 丢弃、单播回应、写缓存（课件 pp.20–24 的动画版）。", params: { w: 640, rowH: 52, actors: [ { id: "A", label: "主机 A 172.16.3.1" }, { id: "B", label: "主机 B 172.16.3.2" }, { id: "C", label: "主机 C（旁观）" } ], msgs: [ { a: "A", b: "B", label: "ARP 请求（广播）target=172.16.3.2", step: 1, cap: "步骤 1–2：A 广播请求“谁的 IP 是 172.16.3.2”——链路上所有主机都收到（广播域）。" }, { a: "A", b: "C", label: "同一广播，C 检查：不是我", step: 2, cap: "C 比对目标 IP 不是自己：丢弃、不回应、也不写缓存。" }, { a: "B", b: "A", label: "ARP 回应（单播）MAC=0800.0020.1111", step: 3, cap: "步骤 3–4：只有 B 回应，且用单播；A 收到后把映射写入 ARP 缓存（带生存期），随后发送 IP 数据包。" } ] } },
        { t: "table", caption: "ARP 报文关键字段（整理自课件 pp.26）", mono: true, head: ["字段", "说明"], rows: [
          ["硬件类型 / 协议类型", "如以太网=1；IPv4=0x0800"],
          ["硬件地址长度 / 协议地址长度", "以太网 6 字节；IPv4 4 字节"],
          ["操作", "1=请求（谁有这个 IP），2=回应"],
          ["发送方/目标 MAC 与 IP", "请求中目标 MAC 全 0（还不知道），回应中填齐"],
        ] },
        { t: "p", text: "**ARP 代理**（pp.27）：把**一个 IP 网络前缀映射到两个物理地址**上的技术，仅适用于把互联网地址绑定到物理地址的网络——典型场景是没有广播能力的帧中继/X.25 网上代答 ARP。" },
        { t: "note", kind: "extra", title: "补充：ARP 只在“本链路”有效", text: "ARP 解析的是**下一跳**的 MAC，不是目的主机的 MAC：跨网段时 IP 地址一路不变，MAC 每跳都换（路由器逐个链路重新解析）。这也是为什么子网划分决定“发给网关还是直发”。RARP（无盘站由 MAC 查 IP）是 ARP 的反向，现已无实用价值。" },
      ],
      sources: [
        { name: "RFC 826", url: "https://www.rfc-editor.org/info/rfc826", note: "ARP 原始标准（1982）" },
      ],
      glossary: [
        { term: "ARP", en: "Address Resolution Protocol", def: "同一链路内由 IP 地址解析 MAC 地址的协议；请求广播、回应单播。" },
        { term: "ARP 缓存", en: "ARP cache", def: "IP↔MAC 映射表项，带生存期；命中则跳过解析过程。" },
        { term: "ARP 代理", en: "proxy ARP", def: "由代答者用自身 MAC 应答他人 ARP，把前缀映射到物理地址。" },
      ],
    },
    {
      id: "s5", title: "ICMP：差错报告与查询", pages: [29, 36],
      summary: "封装在 IP 数据报里的控制消息：不可达/超时/参数/源抑制/重定向/回显/掩码；并规定哪些包不产生差错报文。",
      blocks: [
        { t: "p", text: "**ICMP（网间控制报文协议）**是主机和路由器之间的消息控制与差错报告协议：设备发现传输问题就分析错误类型、向**源主机**回送 ICMP 消息；ICMP 报文放在**IP 数据报的数据部分**传输（课件 pp.30；[RFC 792](rfc792)）。日常工具 ping 与 tracert（tracert/traceroute）就建立在 ICMP 之上。" },
        { t: "fig", kit: "grid", caption: "ICMP 报文格式（课件 pp.32）：类型+代码+校验和+可变长部分。", params: { w: 620, rows: [
          [{ name: "类型 8bit", bits: 8, hl: true }, { name: "代码 8bit", bits: 8 }, { name: "检验和 16bit", bits: 16 }, { name: "内容随类型而定", bits: 32 }]] } },
        { t: "table", caption: "四类报文与典型用途（整理自课件 pp.31–35）", head: ["类别", "例子", "场景"], rows: [
          ["差错报文", "信宿不可达；超时（TTL 归零 / 分片重组超时）；参数出错", "路由器/主机报告坏消息，交给源端处理"],
          ["控制报文", "源抑制（拥塞时请求降速）；重定向（主机用了非优化路由时纠正）", "网络对主机的“调流”信号"],
          ["请求/应答", "回显请求/应答（ping）；时戳请求/应答（时钟同步）；地址掩码请求/应答（启动时广播问掩码）", "探测与配置"],
        ] },
        { t: "note", kind: "history", title: "源抑制报文已被废弃", text: "pp.34 的“源抑制”是早期拥塞通知手段；RFC 6633（2012）正式**废弃**源抑制报文与 ICMP 拥塞控制用法，现代降速信号走 TCP 自身拥塞控制（ECN 标记另见 RFC 3168）。课件保留它是历史脉络。" },
        { t: "p", text: "**ICMP 失效场合**（pp.36，重要边界）：以下情况**不产生** ICMP 差错报文——① ICMP 差错报文本身不再产生差错（避免风暴）；② 目的地址是广播/多播的数据报；③ 不是 IP 分片的第一片；④ 源地址不是单个主机（零地址、环回、广播、多播都不行）。设计理由：防止差错报文风暴与对“非主机”源报错。" },
        { t: "fig", kit: "atopo", caption: "tracert 原理动画：TTL 逐跳递增，每跳路由器回送 ICMP 超时报文，从而逐跳暴露路径（课件 pp.30、34–35 主题的动画版）。", params: { w: 640, h: 260, nodes: [
          { id: "src", x: 70, y: 150, label: "源主机", type: "host" },
          { id: "r1", x: 240, y: 80, label: "R1", type: "router" },
          { id: "r2", x: 400, y: 150, label: "R2", type: "router" },
          { id: "dst", x: 560, y: 200, label: "目的主机", type: "host" },
        ], edges: [
          { a: "src", b: "r1" }, { a: "r1", b: "r2" }, { a: "r2", b: "dst" },
        ], msgs: [
          { from: "src", to: "r1", label: "TTL=1", step: 1, pkt: true, cap: "TTL=1：R1 把 TTL 减到 0、丢弃该包，并回送 ICMP 超时报文（类型 11）——第一跳暴露。" },
          { from: "r1", to: "src", label: "ICMP 超时（暴露 R1）", step: 1, dash: true },
          { from: "src", to: "r2", label: "TTL=2", step: 2, pkt: true, cap: "TTL=2：R1 正常转发，R2 减到 0 回超时报文——第二跳暴露。源主机逐次加大 TTL 即得整条路径。" },
          { from: "r2", to: "src", label: "ICMP 超时（暴露 R2）", step: 2, dash: true },
          { from: "src", to: "dst", label: "TTL=3", step: 3, pkt: true, cap: "TTL=3：到达目的主机；目的回送回显应答（或端口不可达），路径探测结束——ping/tracert 共用这套机制。" },
        ] } },
        { t: "note", kind: "tip", title: "ping 与 tracert 的 ICMP 原理", text: "ping 发回显请求（类型 8）、收类型 0 应答；tracert 故意把 TTL 设小逐跳递增，每跳路由器回“超时”（类型 11），从而逐跳暴露路径——把 [第 3 章](#/ch3) 的路由表和 s3 的 TTL 字段串起来看。" },
      ],
      sources: [
        { name: "RFC 792", url: "https://www.rfc-editor.org/info/rfc792", note: "ICMP 原始标准" },
        { name: "RFC 1122", url: "https://www.rfc-editor.org/info/rfc1122", note: "主机对 ICMP 的实现要求" },
        { name: "RFC 6633", url: "https://www.rfc-editor.org/info/rfc6633", note: "废弃 ICMP 源抑制/拥塞控制用法" },
      ],
      glossary: [
        { term: "ICMP", en: "Internet Control Message Protocol", def: "封装在 IP 里的差错报告与查询协议；ping/tracert 的基础。" },
        { term: "重定向报文", en: "redirect", def: "路由器告知主机更优下一跳；因安全原因现代系统默认谨慎采纳。" },
      ],
    },
    {
      id: "s6", title: "TCP：连接、可靠性与拥塞控制", pages: [37, 51],
      summary: "面向连接、全双工、字节流；三次握手/四次挥手、滑动窗口流控、慢启动与拥塞避免、快速重传、RTO 估算。",
      blocks: [
        { t: "p", text: "TCP 的服务特征（课件 pp.37）：**面向连接、点对点、完全可靠性、全双工、字节流接口**，并有可靠的连接建立与完美的连接终止。功能（pp.38）：对大块数据分段/重组、保证排序与按序交付、校验和完整性检查、正向确认（ACK）、选择性确认（对未收到的发负向反馈）。" },
        { t: "fig", kit: "aseq", caption: "三次握手与四次挥手动画（课件 pp.39–40；课件该两页为图片页无文字，此图为原创重绘）。", params: { w: 640, rowH: 50, actors: [ { id: "C", label: "客户端 A" }, { id: "S", label: "服务器 B" } ], msgs: [ { a: "C", b: "S", label: "① SYN, seq=x", step: 1, cap: "①：客户端发 SYN 同步初始序号 x；此时不携带数据。" }, { a: "S", b: "C", label: "② SYN+ACK, seq=y, ack=x+1", step: 2, cap: "②：服务器以 SYN+ACK 应答，确认收到 x 并同步自己的 y。两次消息只能确认服务端的收发，确认不了客户端的接收能力。" }, { a: "C", b: "S", label: "③ ACK, ack=y+1（可带数据）", step: 3, cap: "③：客户端再确认；双方都确认了对方的发送与接收能力后连接建立——故称“三次握手”。" }, { a: "C", b: "S", label: "④ FIN（关闭 C→S 方向）", step: 4, color: "#b07d1a", cap: "终止④：FIN 只关闭一个方向；对端可能还有数据要发，故 ACK 与 FIN 通常分开。" }, { a: "S", b: "C", label: "⑤ FIN/ACK", step: 5, color: "#b07d1a", cap: "⑤：反方向单独释放——故称“四次挥手”；主动关闭方随后在 TIME_WAIT 等待 2MSL。" } ] } },
        { t: "p", text: "**为什么握手是三次而不是两次**：两次只能让服务端确认“自己能发”，客户端无法确认“自己能收、服务端能收”；三次让双方都确认对方的发送与接收能力，并同步初始序号。**为什么挥手是四次**：FIN 只关闭一个方向，双方可能还有数据要发，故 ACK 与 FIN 通常分开（pp.39–40；状态迁移图 pp.41 为图片页，本节未重绘，需要时对照课件原图）。" },
        { t: "h3", text: "流量控制：rwnd 滑动窗口（课件 pp.44）" },
        { t: "steps", items: [
          { t: "初始", d: "B 申明接收窗口 rwnd=400B；A 允许发送 seq 1–400。" },
          { t: "消耗", d: "A 发 1–100、101–200、201–300…每发一段未确认额度就减少；B 回 ACK 携带新 rwnd（如 ack=201, rwnd=300 → 还允许 201–500）。" },
          { t: "窗口关死", d: "ack=601, rwnd=0 → A 停发新数据（但坚持定时器会周期试探，防死锁，pp.48）。" },
          { t: "窗口打开", d: "B 应用读走数据后回 rwnd>0 的 ACK，A 恢复发送——这就是“滑动”。" },
        ] },
        { t: "anim", caption: "TCP 滑动窗口动画：rwnd 随 ACK 滑动与收缩，直到 0 触发坚持探测（课件 pp.44 例子的动画版）。", html: `<svg viewBox="0 0 640 230" width="640" height="230" role="img" xmlns="http://www.w3.org/2000/svg">
<g style="font-family:var(--mono);font-size:10px;fill:var(--muted)">
<rect x="40" y="96" width="90" height="34" style="fill:var(--surface);stroke:var(--line)"/><text x="85" y="117" text-anchor="middle">1–100</text>
<rect x="135" y="96" width="90" height="34" style="fill:var(--surface);stroke:var(--line)"/><text x="180" y="117" text-anchor="middle">101–200</text>
<rect x="230" y="96" width="90" height="34" style="fill:var(--surface);stroke:var(--line)"/><text x="275" y="117" text-anchor="middle">201–300</text>
<rect x="325" y="96" width="90" height="34" style="fill:var(--surface);stroke:var(--line)"/><text x="370" y="117" text-anchor="middle">301–400</text>
<rect x="420" y="96" width="90" height="34" style="fill:var(--surface);stroke:var(--line)"/><text x="465" y="117" text-anchor="middle">401–500</text>
<rect x="515" y="96" width="90" height="34" style="fill:var(--surface);stroke:var(--line)"/><text x="560" y="117" text-anchor="middle">501–600</text>
</g>
<rect data-rv="1" data-unrv="2" x="40" y="92" width="380" height="42" rx="4" style="fill:var(--accent-soft);fill-opacity:.55;stroke:var(--accent);stroke-width:2"/>
<rect data-rv="2" data-unrv="3" x="230" y="92" width="285" height="42" rx="4" style="fill:var(--accent-soft);fill-opacity:.55;stroke:var(--accent);stroke-width:2"/>
<rect data-rv="3" data-unrv="4" x="515" y="92" width="95" height="42" rx="4" style="fill:var(--accent-soft);fill-opacity:.55;stroke:var(--accent);stroke-width:2"/>
<text data-rv="1" data-unrv="2" x="230" y="80" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--accent-deep)">rwnd=400：可发 1–400</text>
<text data-rv="2" data-unrv="3" x="372" y="80" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--accent-deep)">ACK ack=201, rwnd=300 → 窗口滑到 201–500</text>
<text data-rv="3" x="562" y="80" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--accent-deep)">rwnd=100：501–600</text>
<g data-rv="4"><text x="562" y="60" text-anchor="middle" style="font-size:11px;font-weight:700;fill:#b42318">rwnd=0：停发</text><line x1="600" y1="140" x2="600" y2="170" style="stroke:#b42318;stroke-width:1.6;stroke-dasharray:4 3" marker-end="url(#swr)"/><text x="592" y="184" text-anchor="end" style="font-size:10.5px;fill:#b42318">坚持定时器周期试探，防死锁</text></g>
<text x="40" y="160" style="font-size:10.5px;fill:var(--muted)">字节流（seq）→</text>
<text x="40" y="200" style="font-size:10.5px;fill:var(--muted)">窗口 = 接收方剩余缓存（rwnd），由 ACK 携带申明；发送窗口 = min(rwnd, cwin)</text>
<defs><marker id="swr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:#b42318"/></marker></defs>
<span data-cap="1" hidden>步骤 1：连接建立时 B 申明 rwnd=400：A 允许发送字节 1–400（青色窗口）。</span>
<span data-cap="2" hidden>步骤 2：B 回 ACK ack=201、rwnd=300：已收 200、剩余缓存 300 → 窗口右滑为 201–500。</span>
<span data-cap="3" hidden>步骤 3：B 缓存收紧，rwnd=100：窗口收缩并右移到 501–600。</span>
<span data-cap="4" hidden>步骤 4：rwnd=0：A 停发新数据；坚持定时器周期性发探测报文，防止"零窗口死锁"（pp.44、48）。</span>
</svg>` },
        { t: "note", kind: "extra", title: "补充：流控 vs 拥塞控制（任务主线要求）", text: "**流量控制**保护的是**接收方**：rwnd 由接收方在 ACK 里申明，反映“我缓存还装得下多少”。**拥塞控制**保护的是**网络**：发送方维护 cwin，按网络反馈（丢包/时延/ECN）自行缩放，与接收方无关。实际发送窗口 = min(rwnd, cwin)。两者机制独立、目标不同，课件 pp.44（流控例）与 pp.45（拥塞控制图）正好各讲一半。" },
        { t: "fig", kit: "acurve", caption: "拥塞窗口动画：慢启动→拥塞避免→丢包减半再启动（依据课件 pp.45 主题重绘）。", params: { w: 640, h: 260, ylabel: "cwin", vlines: [ { x: 230, label: "ssthresh（阈值）", step: 2 } ], paths: [ { pts: [[40,210],[100,160],[160,110],[200,80],[230,64]], color: "var(--accent)", draw: 1, label: "慢启动：每 RTT 翻倍" }, { pts: [[230,64],[340,44]], color: "#0e7490", draw: 2, label: "拥塞避免：每 RTT +1" }, { pts: [[340,44],[360,130],[420,90],[470,66],[560,50]], color: "#b07d1a", draw: 3, label: "丢包后减半再慢启动" } ], marks: [ { x: 340, y: 44, label: "拥塞事件：cwin 减半", step: 3 } ], caps: [ { step: 1, cap: "慢启动：cwin 指数增长（每 RTT 翻倍），快速探测网络容量。" }, { step: 2, cap: "到达 ssthresh 后转拥塞避免：线性加性增，谨慎探测。" }, { step: 3, cap: "丢包（或 ECN/超时）：乘性减——cwin 减半后重入慢启动；锯齿形即 TCP 的自时钟拥塞控制。" } ] } },
        { t: "h3", text: "重传与快速重传（课件 pp.46–48）" },
        { t: "list", items: [
          "**重传定时器**：每个发送段一个定时器，超时未确认即重传。",
          "**快速重传**：接收方每收一个**失序**段立即发重复确认；发送方连收**三个重复确认**即不等超时立即重传（pp.46）。",
          "**快速恢复**并非取消定时器，而是在某些情况下更早重传（pp.46）。",
          "**坚持定时器**：零窗口时周期试探防死锁；**保活定时器**：探测空闲连接对端是否崩溃；**2MSL 定时器**：控制 TIME_WAIT 时长（pp.48；课件 pp.51 给 MSL=120s，故 2MSL=240s；不同实现 MSL 常取 30s 或 120s）。",
        ] },
        { t: "h3", text: "RTO 怎么算：三代算法（课件 pp.49–50）" },
        { t: "steps", items: [
          { t: "原始算法", d: "EstimatedRTT = α×EstimatedRTT + (1−α)×SampleRTT；TimeOut = 2×EstimatedRTT。问题：只跟均值走，对方差盲目。" },
          { t: "Karn/Partridge", d: "重传即停止采样（ACK 二义性：分不清确认的是原发还是重传段）；指数后退：每次重传超时翻倍。" },
          { t: "Jacobson/Karels", d: "引入偏差：Difference=SampleRTT−EstimatedRTT；EstimatedRTT+=δ×Difference；Deviation+=δ(|Difference|−Deviation)；**TimeOut = μ×EstimatedRTT + φ×Deviation**（pp.50）。现代取值见 RFC 6298：μ=1、φ=4、δ=1/4。" },
        ] },
        { t: "note", kind: "history", title: "课件 pp.43 控制位注释已过时", text: "课件称 CWR/ECN“废弃没有使用”。核实：ECN-Echo 与 CWR（Congestion Window Reduced）由 **RFC 3168（ECN，2001）**定义并沿用至今，是显式拥塞通知的核心位（第 6 章 DiffServ/ECN 会再遇）。课件表述应理解为“本课程主线未使用”，而非协议废弃。" },
        { t: "p", text: "报头其余控制位（pp.43）：URG 配合紧急指针；ACK 表示确认号有效；PSH 要求不缓存立即交付；RST 不可恢复错误重置连接；SYN 建连；FIN 释放。时间戳选项（pp.51）解决 RTT 测量与 32 位序号在高速率下耗尽的问题（并支撑 TSO/PAWS 等扩展）。" },
      ],
      sources: [
        { name: "RFC 9293", url: "https://www.rfc-editor.org/info/rfc9293", note: "现行 TCP 规范（2022，取代 RFC 793）；握手/挥手/定时器以它为准" },
        { name: "RFC 6298", url: "https://www.rfc-editor.org/info/rfc6298", note: "RTO 计算指南（μ=1、φ=4 出处）" },
        { name: "RFC 3168", url: "https://www.rfc-editor.org/info/rfc3168", note: "ECN 与 CWR/ECN-Echo 位定义" },
        { name: "RFC 793", url: "https://www.rfc-editor.org/info/rfc793", note: "TCP 原始文本（历史）" },
      ],
      glossary: [
        { term: "rwnd", en: "receiver window", def: "接收方申明的接收窗口，流量控制的依据。" },
        { term: "cwin", en: "congestion window", def: "发送方按网络拥塞程度维护的窗口；发送窗口=min(rwnd,cwin)。" },
        { term: "快速重传", en: "fast retransmit", def: "三个重复确认触发立即重传，不等超时。" },
        { term: "TIME_WAIT", en: "TIME_WAIT", def: "主动关闭方等待 2MSL 的状态，确保最后 ACK 可达并让旧报文消散。" },
      ],
    },
    {
      id: "s7", title: "UDP 与 TCP/UDP 之比", pages: [52, 53],
      summary: "无连接、不保证交付、开销小、支持一点对多点；可靠性由应用负责——DNS、QUIC、实时媒体都站在 UDP 上。",
      blocks: [
        { t: "table", caption: "TCP 与 UDP 比较（整理自课件 pp.53）", head: ["", "UDP", "TCP"], rows: [
          ["连接", "无连接，主机间不建会话", "面向连接，建会话"],
          ["交付", "不确保正确性或排序", "确认+按序确保交付"],
          ["可靠性责任", "使用 UDP 的程序自己负责", "TCP 保证可靠传输"],
          ["速度与开销", "快、开销低；支持点对点与一点对多点", "较慢、开销高；仅点对点"],
        ] },
        { t: "p", text: "课件 pp.52 的定义：UDP 用 IP 获得数据报，但**不提供分组与组装服务**。“应用负责可靠性”听起来像缺点，却是 DNS 查询、直播/游戏/语音、以及 HTTP/3 的 QUIC 选择它的原因：要的是**低开销与一对多**，可靠性自己在应用层或 QUIC 里补（见 s10 的 HTTP/3 队头阻塞分析与 [第 8 章](#/ch8)）。" },
        { t: "note", kind: "tip", title: "选型口诀", text: "要“字节流、不能丢、有序”→TCP；要“报文边界、低时延、可组播/广播、容忍丢失”→UDP。注意 UDP 保留报文边界而 TCP 是字节流——这是很多应用层协议存在的理由。" },
      ],
      sources: [
        { name: "RFC 768", url: "https://www.rfc-editor.org/info/rfc768", note: "UDP 原始标准（1980）" },
        { name: "RFC 9293", url: "https://www.rfc-editor.org/info/rfc9293", note: "对照：TCP 现行规范" },
      ],
      glossary: [
        { term: "UDP", en: "User Datagram Protocol", def: "无连接运输层协议：8 字节首部、保留报文边界、不保证交付。" },
      ],
    },
    {
      id: "s8", title: "DNS：域名空间、区与解析过程", pages: [54, 63],
      summary: "层次域名+分布式数据库；区≠域；主机到本地服务器递归、本地服务器向外迭代；缓存与 TTL 撑起性能。",
      blocks: [
        { t: "p", text: "域名是**面向用户的字符型主机命名**：层次结构、变长、助记，是比 IP 更高级的地址形式；它是**逻辑概念**，不代表计算机的物理地点（课件 pp.54）。域名空间如树：根 → 顶级（com/edu/cn/uk…）→ 二级（pku/tsinghua…）→ 三级（www/mail…）（pp.55）。" },
        { t: "p", text: "**区（zone）**是一个服务器所负责管辖的范围；区的划分由各单位自定，但区内节点必须连通；每区设**权限域名服务器**保存该区全部域名→IP 映射。**管辖范围以“区”为单位而非“域”**：域 abc.com 可以整域授权（区=域），也可以把 y.abc.com 切出去另设服务器（区<域）（pp.56–57）。服务器层级：根 → 顶级域名服务器 → 权限域名服务器；主机直接使用的是**本地域名服务器**（默认域名服务器），它“直接结束主机的域名查询请求”（pp.58）。" },
        { t: "steps", items: [
          { t: "① 主机→本地", d: "主机向本地域名服务器发**递归**查询：「我要 y.abc.com 的 IP」。" },
          { t: "② 本地→根", d: "本地服务器缓存未命中，向根域名服务器**迭代**查询；根答：「去问 com 顶级服务器」。" },
          { t: "③ 本地→com→abc.com", d: "再问 com 顶级服务器，得 abc.com 权限服务器地址；再问它，得 y.abc.com 的地址（pp.59 迭代方式）。" },
          { t: "④ 返回并缓存", d: "本地服务器把答案回给主机，同时写入缓存；递归方式（pp.60，课件注“少用”）则是本地替主机一问到底，把负担压在自己身上。" },
        ] },
        { t: "fig", kit: "aseq", caption: "DNS 迭代解析动画：本地服务器替主机逐层“问路”，答案逐跳回传并写缓存（课件 pp.59 的动画版）。", params: { w: 680, rowH: 40, actors: [ { id: "H", label: "主机" }, { id: "L", label: "本地域名服务器" }, { id: "R", label: "根" }, { id: "C", label: ".com 顶级" }, { id: "A", label: "abc.com 权限" } ], msgs: [ { a: "H", b: "L", label: "递归查询：y.abc.com?", step: 1, cap: "主机→本地服务器：递归——把“问到答案为止”的责任整体委托出去。" }, { a: "L", b: "R", label: "迭代：y.abc.com?", step: 2, cap: "本地→根：迭代——根不代办，只指路：“去问 .com 顶级服务器”。" }, { a: "R", b: "L", label: "referral：.com 服务器地址", step: 3 }, { a: "L", b: "C", label: "迭代：y.abc.com?", step: 4, cap: "com 顶级服务器再指路：去问 abc.com 的权限服务器。" }, { a: "C", b: "L", label: "referral：abc.com 权限服务器", step: 5 }, { a: "L", b: "A", label: "迭代：y.abc.com?", step: 6, cap: "权限服务器给出最终答案；本地服务器把答案与“从何处获得”写入缓存（受 TTL 约束）。" }, { a: "A", b: "L", label: "y.abc.com = 192.0.2.10", step: 7 }, { a: "L", b: "H", label: "应答（含缓存副本）", step: 8, cap: "答案回传主机；后续相同查询直接命中缓存——根服务器因此得以减压（pp.61）。" } ] } },
        { t: "p", text: "**缓存**（pp.61）：每个域名服务器维护高速缓存，存最近用过的名字与“从何处获得”的记录，可大幅减轻根服务器负荷；每项设置生存期（例：只存两天）；权限服务器在响应中指明**绑定有效存在时间（TTL）**——调大省开销、调小提准确性。" },
        { t: "p", text: "**DNS 负载均衡**（pp.63）：同一主机名配置多个 IP，应答时按序轮换返回不同解析结果，把客户端引导到不同机器，实现负载分担。" },
        { t: "note", kind: "myth", title: "误区：递归查询只发生在主机→本地服务器", text: "准确说法：**主机到本地服务器**这一段通常是递归；**本地服务器向外**（根/顶级/权限）是迭代。课件 pp.59–60 的两张图对比的正是这两种问法；说“DNS 全是递归”或“全是迭代”都不对。" },
      ],
      sources: [
        { name: "RFC 1034", url: "https://www.rfc-editor.org/info/rfc1034", note: "DNS 概念与设施（1987）" },
        { name: "RFC 1035", url: "https://www.rfc-editor.org/info/rfc1035", note: "DNS 实现与报文规格" },
        { name: "CMU 15-441（F16）", url: "https://www.cs.cmu.edu/~prs/15-441-F16/", note: "任务指定参考课程，含 DNS 专题讲义入口" },
      ],
      glossary: [
        { term: "区", en: "zone", def: "DNS 服务器管辖的授权范围；区可以等于域或小于域。" },
        { term: "迭代查询", en: "iterative query", def: "被问者只给“下一步去问谁”，由查询者自己继续。" },
        { term: "TTL（DNS）", en: "time to live (DNS)", def: "响应中声明的记录有效期，控制缓存时长。" },
      ],
    },
    {
      id: "s9", title: "DHCP 与 Internet 接入", pages: [64, 83],
      summary: "即插即用拿地址：发现/提供…（课件 pp.65–66）+ 中继代理；接入侧覆盖 xDSL/Cable/光接入/无线/卫星与三种认证方式。",
      blocks: [
        { t: "p", text: "**DHCP** 提供即插即用连网：计算机加入新网络、获取 IP 地址**不用手工参与**（课件 pp.64）。工作过程（pp.65）：主机启动时**广播** DHCPDISCOVER 发现报文（成为 DHCP 客户）；网内只有 DHCP 服务器应答——先在数据库找该计算机的配置，找不到就从**地址池**取一个，回 DHCPOFFER 提供报文。" },
        { t: "note", kind: "extra", title: "补充：完整四步 DORA", text: "课件 pp.65–66 讲了发现与提供两步；完整过程为 **D**iscover → **O**ffer → **R**equest（主机请求选中的提供）→ **ACK**（服务器确认租约），租约到期可续。报文封装在 **UDP** 里（pp.67 注明），服务器端口 67、客户端 68。IPv6 的对应物是 DHCPv6 与 SLAAC（[第 7 章](#/ch7)）。" },
        { t: "p", text: "**DHCP 中继代理**（pp.66–67）：并非每个网络都有服务器；每网至少一个中继代理（配置了服务器地址），收到主机的广播发现报文后以**单播**转发给服务器，再把提供报文发回主机——解决“广播不能跨路由器”与服务器数量的矛盾。" },
        { t: "fig", kit: "topo", caption: "DHCP 中继（依据课件 pp.67 重绘）：发现报文在本网广播，跨网段由中继单播代转。", params: { w: 640, h: 220, nodes: [
          { id: "h", x: 80, y: 110, label: "主机", type: "host" },
          { id: "r", x: 300, y: 110, type: "router", label: "中继代理" },
          { id: "s", x: 540, y: 110, label: "DHCP 服务器", type: "server" },
        ], edges: [
          { a: "h", b: "r", label: "DISCOVER 广播" },
          { a: "r", b: "s", label: "DISCOVER 单播" } ] } },
        { t: "fig", kit: "aseq", caption: "DHCP DORA 动画：发现→提供→请求→确认，租约制配置（课件 pp.64–66 的动画版；中继在步骤 1–2 体现）。", params: { w: 680, rowH: 46, actors: [ { id: "H", label: "主机（DHCP 客户）" }, { id: "R", label: "中继代理" }, { id: "S", label: "DHCP 服务器" } ], msgs: [ { a: "H", b: "R", label: "① DHCPDISCOVER（广播）", step: 1, cap: "D1 发现：主机启动后广播发现报文（源 0.0.0.0、目的 255.255.255.255）；本网若无服务器，由中继代理接收。" }, { a: "R", b: "S", label: "① DISCOVER（单播代转）", step: 2, cap: "中继把广播单播代转给服务器——解决“广播不能跨路由器”与服务器数量的矛盾（pp.66–67）。" }, { a: "S", b: "H", label: "② DHCPOFFER（经中继回送）", step: 3, cap: "O2 提供：服务器从地址池取一个地址（或匹配该主机既有配置），经中继回送提供报文。" }, { a: "H", b: "S", label: "③ DHCPREQUEST（请求选中的提供）", step: 4, cap: "R3 请求：主机可能收到多个 OFFER，用 REQUEST 选定其一并告知 others。" }, { a: "S", b: "H", label: "④ DHCPACK（确认 + 租约）", step: 5, cap: "A4 确认：地址+掩码+网关+DNS 等参数下发，租约生效；租期过半可续租——即插即用完成（pp.64）。" } ] } },
        { t: "p", text: "**接入技术清单**（pp.81–82）：拨号、ADSL、HFC Cable Modem、以太网接入、光纤接入（AON 有源 / PON 无源）、电力线 PLC、宽带无线 MMDS/LMDS、无线（4G: LTE/WiMax；5G: NSA/SA；Wi-Fi）、卫星。**卫星按轨道**：LEO 500–2000 km 时延 20–50 ms；MEO 约 1 万 km 兼顾覆盖与时延；GEO 3.6 万 km 时延达 250 ms——时延差一个数量级，这正是 [第 6 章](#/ch6) 要管理的指标之一。" },
        { t: "table", caption: "三种宽带认证方式（整理自课件 pp.83）", head: ["方式", "要点"], rows: [
          ["PPPoE", "用户向宽带接入服务器 BAS 发起 PPPoE 请求并提交认证信息 → AAA 服务器验证 → 通过后建连、用所获 IP 上网"],
          ["Portal", "DHCP 获取地址但 BAS 只放行 Portal 服务器；用户提交认证 → Portal 协议转 BAS → BAS 经 RADIUS 向 AAA 验证 → 放行用户 IP"],
          ["IPoE", "基于用户 IP 地址直接认证和授权（无每会话 PPP 封装）"],
        ] },
      ],
      sources: [
        { name: "RFC 2131", url: "https://www.rfc-editor.org/info/rfc2131", note: "DHCP 规范（DORA 全流程）" },
        { name: "RFC 1542", url: "https://www.rfc-editor.org/info/rfc1542", note: "BOOTP/DHCP 与中继（BOOTFORWARD）" },
      ],
      glossary: [
        { term: "DHCP", en: "Dynamic Host Configuration Protocol", def: "即插即用地址配置协议；DORA 四步、租约制、UDP 承载。" },
        { term: "DHCP 中继", en: "DHCP relay agent", def: "把本网广播的发现报文单播代转给远端服务器的代理。" },
        { term: "PON", en: "passive optical network", def: "无源光网络：局端到用户间只用无源分光器，光纤接入主流形态。" },
      ],
    },
    {
      id: "s10", title: "Web 与电子邮件", pages: [68, 80],
      summary: "URL/HTTP/HTML/搜索四大核心问题；HTTP/0.9→3 的演进与三层队头阻塞；邮件=SMTP 发+POP3/IMAP 读+MIME 附件。",
      blocks: [
        { t: "p", text: "万维网以**客户/服务器**方式工作：浏览器是用户侧客户程序，页面驻留的计算机运行服务器程序（Web 服务器）（课件 pp.68）。四个核心问题（pp.69）：怎样标识页面→**URL**；怎样传输→**HTTP**；怎样定义与关联页面→**HTML**；怎样找到信息→**搜索引擎**。" },
        { t: "table", caption: "HTTP 版本演进（整理自课件 pp.70）", head: ["版本", "关键特征", "连接方式"], rows: [
          ["0.9", "仅 GET、无头无状态码、只传 HTML 文本", "每请求即断，无持久化"],
          ["1.0", "POST/HEAD、状态码、缓存、多字符集", "默认每请求新建连接"],
          ["1.1", "默认持久连接 keep-alive、管道化、Host 头、断点续传；新增 PUT/DELETE", "持久连接+并发连接缓解队头阻塞"],
          ["2", "二进制分帧、流多路复用、HPACK 头压缩、服务器推送", "单连接多流；应用层消队头阻塞，仍受 TCP 丢包影响"],
          ["3", "基于 QUIC（UDP）、连接迁移、NAT 重绑定、内置 TLS", "传输层也消队头阻塞"],
        ] },
        { t: "h3", text: "队头阻塞的三层战场（课件 pp.72–75）" },
        { t: "list", ordered: true, items: [
          "**HTTP/1.1 层**：请求-应答模型不变，只能缓解——并发连接（浏览器限 6~8 条防滥用）、域名分片（多域名绕开单域连接上限）；缺陷是“用户数×并发数”压垮服务器（pp.73）。",
          "**HTTP/2 层**：把 Header+Body 打散成二进制帧，按**流 ID** 多路复用；连接层面帧可乱序收发、流层面重组有序，请求之间不再排队（pp.74）。注意“此流非彼流”：HTTP 流 ≠ TCP 字节流。",
          "**TCP 层**：HTTP/2 的多流仍跑在一条 TCP 上，丢一个段则后续段即使已到也压在缓冲区等重传——传输层队头阻塞。**QUIC 把 TCP 换成 UDP**，包间无依赖，从根本上消除；同时复制 TCP 的连接管理、拥塞窗口、流量控制，“去其糟粕取其精华”，被称为“新型 TCP”（pp.75）。",
        ] },
        { t: "p", text: "**Web 页面类型**（pp.76）：静态（写完即存、内容不变）、动态（访问时由应用创建）、活动（服务器返回程序副本、在浏览器端执行）。" },
        { t: "p", text: "**电子邮件**（pp.77–80）：邮件发到收件人的邮件服务器、放入收件人邮箱，收件人随时读取；优点是方便、迅速、低廉，且可附声音图像。标准三件套：**SMTP 发信、POP3/IMAP 读信、MIME 描述数据类型**（使一封邮件混排文本/声音/图像）。构件（pp.79）：用户代理 + 邮件缓存/服务器；发方向服务器用 SMTP 客户→SMTP 服务器，服务器之间用 SMTP，收方向用户代理用 POP3 客户→POP3 服务器。**基于 Web 的邮件**（pp.80）：用户到本地邮件服务器走 HTTP，服务器之间仍走 SMTP（如 163 与 sina 服务器互发）。" },
        { t: "fig", kit: "topo", caption: "邮件系统构件（依据课件 pp.79 重绘）：SMTP 负责“推”，POP3 负责“取”。", params: { w: 660, h: 230, nodes: [
          { id: "ua1", x: 70, y: 115, label: "发件人 UA", type: "host" },
          { id: "sv1", x: 250, y: 115, label: "发送方服务器", type: "server" },
          { id: "sv2", x: 430, y: 115, label: "接收方服务器", type: "server" },
          { id: "ua2", x: 600, y: 115, label: "收件人 UA", type: "host" },
        ], edges: [
          { a: "ua1", b: "sv1", label: "SMTP" },
          { a: "sv1", b: "sv2", label: "SMTP" },
          { a: "sv2", b: "ua2", label: "POP3" } ] } },
        { t: "note", kind: "tip", title: "把案例串起来", text: "你在浏览器打开 www.example.com：DNS 解析（s8）→ TCP 握手（s6）→ HTTP 请求经以太网帧/IP 包发出（s3、s4）→ 服务器响应；若站点用 HTTP/3 则走 QUIC/UDP（s7、s10）。返回首页再点开图片——缓存（s8 DNS TTL、s10 HTTP 缓存）决定了多少流量真的出网。" },
      ],
      sources: [
        { name: "RFC 9110", url: "https://www.rfc-editor.org/info/rfc9110", note: "HTTP 语义（现行）；HTTP/3 见 RFC 9114" },
        { name: "RFC 9114", url: "https://www.rfc-editor.org/info/rfc9114", note: "HTTP/3（QUIC 映射）" },
        { name: "RFC 5321", url: "https://www.rfc-editor.org/info/rfc5321", note: "SMTP 现行规范" },
        { name: "RFC 9051", url: "https://www.rfc-editor.org/info/rfc9051", note: "IMAP4rev2 现行规范（取代 RFC 3501）" },
      ],
      glossary: [
        { term: "队头阻塞", en: "head-of-line blocking", def: "前序报文段/请求受阻导致后续已到达数据无法交付的现象；HTTP/2 消应用层、QUIC 消传输层。" },
        { term: "QUIC", en: "QUIC", def: "基于 UDP 的可靠传输协议，HTTP/3 的底层；连接迁移与内置 TLS。" },
        { term: "MIME", en: "MIME", def: "邮件多类型数据的编码与声明标准。" },
      ],
    },
  ],
  quiz: [
    { id: "ch2-q1", type: "single", question: "【计算题】B 类地址 172.16.0.0 按课件 pp.9 的 VLSM 方案划分：容纳 4000 台计算机的子网应使用哪个前缀？", options: ["/20", "/22", "/24", "/16"], answer: [0],
      explain: [
        "正确：4000 台需 2^h−2≥4000 → h=12 → /32−12=/20（每子网 4094 台可用）。",
        "/22 只有 2^10−2=1022 台，不够。",
        "/24 只有 254 台，是 250 台子网用的前缀。",
        "/16 是整块 B 类，未做子网划分。",
      ],
      analysis: "先算主机位 h：2^h−2 ≥ 需求；前缀=32−h。4000→h=12→/20；250→h=8→/24。见 s2 步骤演算。",
      pages: [8, 9] },
    { id: "ch2-q2", type: "single", question: "主机 A（172.16.3.1）要向同网段 B（172.16.3.2）发 IP 包，ARP 缓存为空。下列顺序正确的是？", options: [
      "A 单播请求 → B 广播回应 → A 写缓存",
      "A 广播请求 → B 单播回应 → A 写缓存 → A 发 IP 包",
      "A 广播请求 → B 广播回应 → A 写缓存",
      "A 查路由表 → B 回应 MAC → A 直接发送，不写缓存",
    ], answer: [1],
      explain: [
        "错误：请求必须广播（还不知 MAC，无法单播）。",
        "正确：广播请求→目标单播回应→写缓存→发数据（pp.20 六步）。",
        "错误：回应是单播，不是广播。",
        "错误：同网段直发也要先 ARP 解析 MAC，且结果会缓存。",
      ],
      analysis: "记口诀：请求广播、回应单播、双向缓存。跨网段时解析的是网关 MAC，不是目的主机 MAC（s4 补充）。",
      pages: [20, 21, 22, 23, 24] },
    { id: "ch2-q3", type: "multi", question: "按课件 pp.36，下列哪些数据报**不会**触发 ICMP 差错报文？（多选）", options: [
      "目的地址为广播地址的 IP 数据报",
      "TTL 在某路由器减为 0 的数据报",
      "源地址为 127.0.0.1 环回地址的数据报",
      "不是 IP 分片第一片的数据报",
    ], answer: [0, 2, 3],
      explain: [
        "正确：广播/多播目的不产生差错报文（避免对全网报错）。",
        "错误：TTL 归零正是要回“超时报文”的典型场景（tracert 就靠它）。",
        "正确：源地址不是单个主机（零/环回/广播/多播）不产生差错报文。",
        "正确：非第一片没有完整首部可报告，不产生。",
      ],
      analysis: "pp.36 的四条边界：差错报文本身、广播/多播目的、非第一片、源非单主机。目的都是防风暴与防误报。",
      pages: [36] },
    { id: "ch2-q4", type: "single", question: "【计算题】某连接 EstimatedRTT=40 ms，Deviation=10 ms，按 RFC 6298 取值（μ=1, φ=4），RTO 应为？", options: ["40 ms", "50 ms", "80 ms", "160 ms"], answer: [2],
      explain: [
        "40 只是均值项。",
        "50 无对应公式。",
        "正确：RTO = μ×EstRTT + φ×Dev = 1×40 + 4×10 = 80 ms。",
        "160 是把 φ 乘了两遍或误用 2×(40+40)。",
      ],
      analysis: "Jacobson/Karels 公式（pp.50）+ RFC 6298 推荐系数。偏差项让波动大的连接获得更保守的超时。",
      pages: [49, 50] },
    { id: "ch2-q5", type: "single", question: "关于 TCP 流量控制与拥塞控制，下列哪项正确？", options: [
      "两者都是接收方通过 rwnd 告诉发送方的",
      "流控保护接收方缓存（rwnd），拥塞控制保护网络（cwin），发送窗口取两者最小",
      "拥塞控制由接收方在 ACK 中申明 cwin",
      "有流量控制就不再需要拥塞控制",
    ], answer: [1],
      explain: [
        "错误：rwnd 只管流控；cwin 是发送方自己算的。",
        "正确：目标与信号来源都不同；实际窗口=min(rwnd, cwin)（s6 补充块）。",
        "错误：cwin 不由接收方申明，由发送方按丢包/时延/ECN 反馈维护。",
        "错误：接收方窗口再大，网络拥塞时照样要降速。",
      ],
      analysis: "一句话：流控=别撑死接收方；拥塞控制=别堵死网络。课件 pp.44 与 pp.45 各讲一半。",
      pages: [44, 45] },
    { id: "ch2-q6", type: "single", question: "域名解析中，“递归查询”发生在哪一段？", options: [
      "本地域名服务器 → 根域名服务器",
      "主机 → 本地域名服务器",
      "根 → 顶级域名服务器",
      "顶级 → 权限域名服务器",
    ], answer: [1],
      explain: [
        "错误：这一段是迭代——根只指路不代办。",
        "正确：主机把“问到答案为止”的责任整体交给本地服务器，这一段是递归（pp.59–60）。",
        "错误：迭代。",
        "错误：迭代。",
      ],
      analysis: "递归/迭代描述的是“委托关系”而非链路位置。本地服务器对外一律迭代，靠缓存与 TTL 控制成本（pp.61）。",
      pages: [59, 60, 61] },
    { id: "ch2-q7", type: "single", question: "HTTP/2 已在应用层用流多路复用消除了请求排队，但某些丢包网络下页面仍会“卡住”，最合理的解释是？", options: [
      "HTTP/2 的头压缩失效",
      "队头阻塞下沉到了 TCP 层：丢一个段，其后已到达的段也要等重传确认",
      "浏览器并发连接数限制",
      "QUIC 未启用导致 TLS 握手慢",
    ], answer: [1],
      explain: [
        "错误：头压缩与阻塞无关。",
        "正确：pp.75 原文——HTTP/2 多流共用一条 TCP，丢段后后续段压在缓冲区；QUIC 换 UDP 才根治。",
        "错误：并发连接是 HTTP/1.1 的缓解手段。",
        "错误：与队头阻塞机制无关。",
      ],
      analysis: "三层队头阻塞：HTTP/1.1 请求排队 → HTTP/2 流内帧排队被消除 → TCP 段排队仍在，QUIC/HTTP3 消除。",
      pages: [72, 73, 74, 75] },
    { id: "ch2-q8", type: "judge", question: "判断：DHCP 的发现报文是单播发送的，因为服务器地址已知。", options: ["正确", "错误"], answer: [1],
      explain: [
        "错误选项：若服务器地址已知就不需要发现了。",
        "正确：主机启动时没有任何地址信息，只能广播 DHCPDISCOVER；只有服务器应答（pp.65）。中继代理才把广播单播代转（pp.66）。",
      ],
      analysis: "广播→单播的转换点是中继代理；DHCP 报文封装在 UDP 中（pp.67）。",
      pages: [65, 66, 67] },
  ],
  labs: ["subnet"],
};
