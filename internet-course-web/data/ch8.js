/* ch8.js — 第8章 P2P 技术（依据 第8章 P2P技术.pptx，pp.1–80） */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch8 = {
  id: "ch8", num: 8,
  title: "P2P 技术",
  sourceFile: "第8章 P2P技术.pptx",
  pageRange: [1, 80],
  tagline: "从 Napster 的中心索引到 Chord 的指纹环：覆盖网上“定位”与传输分离，DHT 用 O(log N) 把“谁有什么”变成可计算的问题。",
  objectives: [
    "解释覆盖网（overlay）与 P2P 定义，牢记“定位在覆盖网、传输在端系统直连”的分工（课件 pp.4–8）",
    "比较集中式（Napster）、无结构（Gnutella）、结构化（Chord）三类网络的定位机制与代价（课件 pp.15–43）",
    "手工演算 Chord 环上的对象查找与 finger 表（课件 pp.33–40）",
    "说出 BitTorrent 的种子文件结构、分片散列与多点下载义务（课件 pp.20–23）",
    "区分复制/缓存、分片、负载均衡等增强机制的目标差异（课件 pp.52–58）",
    "识别四种 NAT 类型并描述 UDP 打洞与维持包的工作方式（课件 pp.59–80）",
  ],
  caseStage: {
    title: "人人都是节点：内容分发的最后一公里",
    text: "你下载的大文件往往不只靠源服务器：BitTorrent 把文件切块、让下载者互相上传（s2）；资源位置由 DHT 在覆盖网上定位（s3）；而你和陌生 peer 之间的直连，常常要靠 NAT 打洞才能建立（s5）——这正是课件 pp.8 那句“传送不再经过 P2P 网络”的工程含义。",
  },
  sections: [
    {
      id: "s1", title: "P2P 与覆盖网：定位与传输的分工", pages: [2, 14],
      summary: "资源从中心化走向边缘化；overlay 在既有网络上叠一层虚拟网；P2P 结点自由、平等、互联，定位走覆盖网、传输走直连。",
      blocks: [
        { t: "p", text: "主线是**网络资源和内容的中心化到边缘化**：从 C/S 到 P2P；P2P 是“分布式的极端”（课件 pp.2）。**覆盖网（overlay network，重叠/覆盖/应用层网络）**=在现有网络体系结构上**新加一层**、用已有 Internet 传输建立的**虚拟网络**（pp.4）——课件提醒：Internet 本身就曾是一个部署在电话网上的重叠网络；overlay 的挑战是“如何创新和部署 at scale”。" },
        { t: "p", text: "**定义**（pp.6，Intel 工作组口径）：通过系统之间**直接交换**来共享计算机资源和服务的一种应用模式；通俗说：以非集中方式使用分布式资源完成关键任务的系统与应用——资源含计算能力、存储、数据内容、带宽；任务含分布式计算、内容共享、通信协同、平台服务。通用拓扑模型（pp.7）：每个 peer 持有**路由表 + 路由与定位算法 + 数据存储 + 数据缓存**，overlay 承载其下 Internet 作为支撑网。" },
        { t: "p", text: "**特点**（pp.8，本章最重要的一段）：peer 结点**行为自由**（任意加入退出、不受他结限制）、**功能平等**（不论实际能力差异）、**连接互联**（任两结点可建逻辑连接，物理上只是一条 IP 路径）。关键分工：peer 依靠 P2P 网络**查找数据对象和定位其他对等机**；一旦定位到响应者，**就与它直接建立传输层连接**、用应用层协议下载数据——**数据对象的传送不再经过 P2P 网络进行**。定位是覆盖网的事，传输是端系统直连的事；这条分界线贯穿全章（s2 的 BT、s5 的打洞都是它的推论）。" },
        { t: "table", caption: "应用与两面性（整理自课件 pp.9–11）", head: ["类别", "例子/要点"], rows: [
          ["应用", "文件共享（Napster、BitTorrent、Gnutella、eMule）；多媒体传输（Skype、PPLive）；实时通信（QQ/MSN/ICQ）；协同（Groove）；分布式存取/计算（CFS、OceanStore、SETI@Home）；P2P 搜索（Pandango）"],
          ["优势", "提高效率、充分利用带宽、开发结点潜力、高可扩展性、良好容错性（pp.10）"],
          ["衍生问题", "知识产权、黑客与病毒、敏感信息泄漏、带宽消耗（pp.11）"],
        ] },
        { t: "p", text: "**三代历程**（pp.12–14）：第一代**集中目录式**——1999 年 Shawn Fanning 的 Napster（服务器维护共享索引），2001 因版权关闭；2000 年纯分布式无结构的 Gnutella 公开约一个半小时即被关闭、思想流传。第二代**结构化**——2001 年起 Chord、CAN、Tapestry、Pastry、CFS、OceanStore；IEEE 设 P2P 专业会议、MIT/Berkeley/Microsoft/Stanford 设研究组；2003 进入稳定期。第三代（2004~）**共识实用**——核心机制与架构成形，追求更细节、更高效、更实用并整合应用。" },
      ],
      sources: [
        { name: "BitTorrent BEP 3（The BitTorrent Protocol Specification）", url: "https://www.bittorrent.org/beps/bep_0003.html", note: "任务指定一手来源：种子文件、tracker、分片与协议行为" },
        { name: "Chord 原论文（Stoica et al., SOSP 2001）", url: "https://doi.org/10.1145/502034.502050", note: "DOI 规范入口（自动抓取被拒，见 notes/verify.md）；作者主页论文列表亦可达" },
      ],
      glossary: [
        { term: "覆盖网", en: "overlay network", def: "在既有网络上用应用层逻辑连接叠出的虚拟网络。" },
        { term: "对等机", en: "peer", def: "P2P 结点：行为自由、功能平等、逻辑互联。" },
        { term: "自举结点", en: "bootstrap node", def: "新结点入网所连接的“众所周知”结点（入口结点）。" },
      ],
    },
    {
      id: "s2", title: "集中式与无结构：Napster、BitTorrent、Gnutella", pages: [15, 29],
      summary: "Napster 中心索引 O(1) 定位但单点+搭便车；BT 用种子文件+分片散列实现多点下载；Gnutella 洪泛查询、TTL 限深、超结点折衷。",
      blocks: [
        { t: "p", text: "**三类拓扑**（pp.15）：集中目录式（中心服务器提供对象索引）、全分布式**无结构**（松散结构）、全分布式**结构化**（严格结构、高效定位）。" },
        { t: "h3", text: "Napster：集中目录式的巅峰与教训（pp.16–19）" },
        { t: "steps", items: [
          { t: "结构", d: "对等主机 + 中心服务器；服务器维护**所有用户共享文件的索引**，并监控每个用户状态（连接带宽、连接时间、在线状态）。" },
          { t: "查询流程", d: "用户查询 → 服务器检索索引、返回持有者列表 → 用户之间**直接建立连接**传输文件（索引走服务器、数据走直连——s1 分工的雏形）。" },
          { t: "特点与代价", d: "定位效率高、**路由跳数 O(1)**；但不考虑结点异构性（带宽/时延/在线/共享数），用户常**虚报带宽**；**搭便车严重**：20–40% 用户几乎只下载不共享，**约 1% 的结点支撑着整个共享体系**（pp.18）。" },
          { t: "优缺点", d: "维护简单、发现效率高；但**单点故障、扩展性差**、组织松散无义务、版权问题（pp.19）。2001 年被关闭。" },
        ] },
        { t: "h3", text: "BitTorrent：种子、分片与义务（pp.20–23）" },
        { t: "steps", items: [
          { t: "种子文件", d: "共享者先生成 **.torrent（种子）文件**并上传到 BT 服务器（tracker）；下载者先到服务器找种子、再按种子信息下载（pp.20）。" },
          { t: "种子内容", d: "本质是文本文件，含 **Tracker 信息**（tracker 地址与设置）+ **文件信息**：把目标文件**虚拟分成等大小的块**（如 256KB），每块的**索引信息与 Hash 验证码**写入种子（pp.20）。" },
          { t: "下载行为", d: "多点下载、**用户有上传义务**（“人人为我我为人人”）、源码公开；块级 Hash 校验保证完整性（pp.20；协议细节见 BEP 3）。" },
          { t: "插曲：伤硬盘吗", d: "课件 pp.23 的结论：**不伤**——磁盘缓存（6–50MB）把零散读写合并成整块读写，网络吞吐低于磁盘吞吐，持续低速读写不构成损伤。" },
        ] },
        { t: "anim", caption: "BitTorrent 分片交换动画：下载者先从种子取块、再互传——rarest-first 与上传义务让块分布摊平（课件 pp.20–22；取块策略见 Bram Cohen《Incentives Build Robustness in BitTorrent》§2.4）。", html: `<svg viewBox="0 0 640 280" width="640" height="280" role="img" xmlns="http://www.w3.org/2000/svg">
<rect x="240" y="10" width="160" height="28" rx="5" style="fill:var(--slate-soft);stroke:var(--line);stroke-width:1.3"/><text x="320" y="29" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--ink-strong)">Tracker（只调度，不传数据）</text>
<rect x="40" y="56" width="180" height="86" rx="8" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>
<text x="130" y="76" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:var(--ink-strong)">种子 S（持有 1–6）</text>
<g style="fill:var(--accent)"><rect x="52" y="90" width="18" height="18" rx="3"/><rect x="74" y="90" width="18" height="18" rx="3"/><rect x="96" y="90" width="18" height="18" rx="3"/><rect x="118" y="90" width="18" height="18" rx="3"/><rect x="140" y="90" width="18" height="18" rx="3"/><rect x="162" y="90" width="18" height="18" rx="3"/></g>
<text x="130" y="128" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">块 1 2 3 4 5 6 全有</text>
<rect x="40" y="176" width="180" height="86" rx="8" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>
<text x="130" y="196" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:var(--ink-strong)">Peer A</text>
<rect x="52" y="210" width="18" height="18" rx="3" data-rv="1" style="fill:var(--accent)"/><rect x="74" y="210" width="18" height="18" rx="3" data-rv="4" style="fill:var(--accent)"/>
<g style="fill:none;stroke:var(--line);stroke-width:1.4"><rect x="52" y="210" width="18" height="18" rx="3" transform="translate(22,0)"/><rect x="52" y="210" width="18" height="18" rx="3" transform="translate(44,0)"/><rect x="52" y="210" width="18" height="18" rx="3" transform="translate(66,0)"/><rect x="52" y="210" width="18" height="18" rx="3" transform="translate(88,0)"/><rect x="52" y="210" width="18" height="18" rx="3" transform="translate(110,0)"/></g>
<text data-rv="1" data-unrv="4" x="130" y="248" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">先有块 1</text><text data-rv="4" x="130" y="248" text-anchor="middle" style="font-size:9.5px;fill:var(--accent-deep)">块 1、2 都有</text>
<rect x="420" y="176" width="180" height="86" rx="8" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>
<text x="510" y="196" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:var(--ink-strong)">Peer B</text>
<rect x="432" y="210" width="18" height="18" rx="3" data-rv="3" style="fill:var(--accent)"/><rect x="454" y="210" width="18" height="18" rx="3" data-rv="2" style="fill:var(--accent)"/>
<g style="fill:none;stroke:var(--line);stroke-width:1.4"><rect x="432" y="210" width="18" height="18" rx="3" transform="translate(22,0)"/><rect x="432" y="210" width="18" height="18" rx="3" transform="translate(44,0)"/><rect x="432" y="210" width="18" height="18" rx="3" transform="translate(66,0)"/><rect x="432" y="210" width="18" height="18" rx="3" transform="translate(88,0)"/><rect x="432" y="210" width="18" height="18" rx="3" transform="translate(110,0)"/></g>
<text data-rv="2" data-unrv="3" x="510" y="248" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">先有块 2</text><text data-rv="3" x="510" y="248" text-anchor="middle" style="font-size:9.5px;fill:var(--accent-deep)">块 2、1 都有</text>
<g data-rv="1"><line x1="130" y1="142" x2="130" y2="172" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#bta)"/><text x="140" y="162" style="font-size:10px;fill:var(--accent-deep)">块 1</text></g>
<g data-rv="2"><line x1="222" y1="112" x2="492" y2="174" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#bta)"/><text x="368" y="132" style="font-size:10px;fill:var(--accent-deep)">块 2（种子→B）</text></g>
<g data-rv="3"><line x1="220" y1="212" x2="416" y2="212" style="stroke:#b07d1a;stroke-width:1.8" marker-end="url(#btb)"/><text x="318" y="206" text-anchor="middle" style="font-size:10px;fill:#8a6116">块 1（A→B 互传）</text></g>
<g data-rv="4"><line x1="416" y1="232" x2="224" y2="232" style="stroke:#b07d1a;stroke-width:1.8" marker-end="url(#btb)"/><text x="318" y="246" text-anchor="middle" style="font-size:10px;fill:#8a6116">块 2（B→A 回传）</text></g>
<defs><marker id="bta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker><marker id="btb" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:#b07d1a"/></marker></defs>
<span data-cap="1" hidden>步骤 1：A 加入，从种子取得块 1——起始块随机挑（手里没有可上传的资产时，先拿到整块最重要）。</span>
<span data-cap="2" hidden>步骤 2：B 加入，从种子取得块 2。种子只承担“新块的第一次分发”。</span>
<span data-cap="3" hidden>步骤 3：A 把已有的块 1 上传给 B——“用户有上传义务”：拿到别人缺的块，才换得到自己缺的块。</span>
<span data-cap="4" hidden>步骤 4：B 回传块 2。rarest-first（先下载最稀有的块）让每块的副本数迅速摊平：下载者变上传者的种子， swarm 越散越健壮（Cohen §2.4）。</span>
</svg>` },
        { t: "h3", text: "Gnutella：无结构洪泛（pp.24–29）" },
        { t: "list", items: [
          "纯分布式、无结构：连接由每个 peer 保存的**邻居结点**信息确定（一个邻居=一条边）；新结点先连“自举/入口结点”（pp.28）。0.6 版加入**超级结点 Ultrapeer** 形成层次（pp.24、29）。",
          "**消息族**（pp.27）：组成员 PING/PONG（新结点广播 PING 探测存活，收到者可决定是否回 PONG 并转发）；查询 QUERY / QUERY RESPONSE（RESPONSE 含 IP、端口、带宽、nodeID，**沿 QUERY 来路回播**）；传输 GET / PUSH（PUSH 用于防火墙后结点：请拥有者主动建连）。",
          "**洪泛与折衷**（pp.26、28）：peer 向所有邻居洪泛 QUERY，匹配者沿来路回 RESPONSE；**无论是否匹配，TTL 未减到 0 就继续广播**——无需中心服务器，但系统开销过大；折衷=**有限深度洪泛（TTL 上限）**，代价是**不保证查到**已有文件。",
        ] },
        { t: "note", kind: "myth", title: "误区：P2P 文件传输也走 P2P 网络", text: "课件 pp.8 原文：定位之后**与响应对等机直接建立传输层连接**下载，“数据对象的传送不再经过 P2P 网络”。覆盖网承载的是**查询/定位消息**（Gnutella 的洪泛、Chord 的 finger 跳转），不是文件字节。把 overlay 当传输通道，就解释了为什么 BT 需要打洞（s5）而不是“路由到文件”。" },
      ],
      sources: [
        { name: "BEP 3", url: "https://www.bittorrent.org/beps/bep_0003.html", note: "BT 协议规范（种子/tracker/分片/消息）" },
        { name: "Napster 版权案档案（A&M Records, Inc. v. Napster, Inc.，第九巡回 2001）", url: "https://www.eff.org/cases/napster-cases-archive-ip-file-sharing", note: "集中式索引法律责任的判例背景（EFF 案例档案，扩展阅读）" },
      ],
      glossary: [
        { term: "种子文件", en: ".torrent", def: "含 tracker 信息与分片索引+Hash 的元数据文件。" },
        { term: "搭便车", en: "free riding", def: "只下载不贡献的行为；Napster 中 20–40% 用户（pp.18）。" },
        { term: "超级结点", en: "ultrapeer / super peer", def: "Gnutella 0.6 起的层次化折衷：能力强的结点承担转发。" },
      ],
    },
    {
      id: "s3", title: "DHT 与 Chord：指纹环上的 O(log N) 定位", pages: [30, 43],
      summary: "DHT 把资源键散列到 ID 环；Chord 用 successor 链与 finger 表把查找压到 O(log N)；加入/离开靠转储与 stabilization 修复。",
      blocks: [
        { t: "p", text: "**分布式散列表 DHT**（pp.31）：每个结点按规则赋唯一 **Node ID**；资源名/关键词经散列函数映射为 128/160 位散列值；**资源索引存放在 Node ID 与其散列值相等或相近的结点上**；查找时用同样方法定位到存索引的结点。优点：自组织、规模强可缩放、部署廉价；缺点：结点仅有局部视图、无权威第三方、**不支持模糊查询**。DHT 向上层提供三个接口（pp.46）：Put(Key,Value)、Get(Key)、Remove(Key)（课件此处印作“Remote(Key)”，应为 Remove，属排印之误）。" },
        { t: "p", text: "**Chord**（pp.33）：MIT 与 Berkeley 2001 年发表、结构化 P2P 最著名的理论模型。用安全散列（如 SHA-1，m≥160 位保证唯一）给结点与对象分配 ID；**所有结点 ID 构成环形空间 0…2^160−1**，结点按 ID 顺时针排列；结点 n 的**后继 successor(n)**=环上紧随 n 的第一个结点。" },
        { t: "steps", items: [
          { t: "对象存放", d: "对象 k（ObjectID）的索引存放在**顺时针方向紧随 k（含相等）的第一个结点** = successor(k)（pp.34）。" },
          { t: "朴素查找", d: "只靠 successor 链：请求沿环顺时针逐跳传递，**查找次数与结点个数成线性关系**（pp.36）——太慢，需要 finger 表。" },
          { t: "finger 表", d: "每结点保存 m 个条目（pp.37–38）：**n.finger[i].start = n + 2^(i−1) (mod 2^m)**；**n.finger[i].node = successor(n.finger[i].start)**。即每条指向“跨过 2^(i−1) 距离后的第一个活结点”。" },
          { t: "查找算法", d: "在 n 上查 k：① k=n → 就是 n；② n < k ≤ successor(n) → successor(n)；③ 否则从 finger 表中选**离 k 最近的、不超过 k 的 start** 对应结点跳过去，递归（pp.39）。每跳至少把“到 k 的距离”减半 → **O(log N) 跳**。" },
          { t: "实例（pp.40）", d: "环上结点 1,4,12,15,20（m 较小示意）。在 1 查 3：3 介于 1 与 4 之间 → 返回 4。在 1 查 14：不介于 1–4 → 跳“最直接前趋”12 → 14 介于 12 与 15 之间 → 返回 15。在 1 查 16：经 12 → 16 的后继是 20 → 返回 20。" },
          { t: "加入与离开", d: "加入 n（pp.41）：联系一现存结点问 successor → 问其前驱 p → 向 s、p 申请加入 → **s 把 p+1…n 之间的索引转储给 n** → 初始化 n 的 finger 表并通知全网更新。离开 n（pp.42）：信息转储给后继 s、s 的前驱改指 p、通知 p 后继变为 s、全网更新。**finger 表刷新**：后台周期性 **stabilization** 询问后继的前驱是不是自己（pp.42）。" },
          { t: "性能与韧性", d: "定位跳数 **O(log N)**；加入/离开维持结构的自适应开销 **O(log²N)**（pp.43）。**后继列表**（保存 r=O(log N) 个后继）在结点失效概率 1/2 时仍能在 O(log N) 跳内找到正确后继；把对象**复制到所有后继**提高可用性/持久性；中间结点缓存对象可加速获取（pp.43）。" },
        ] },
        { t: "fig", kit: "aring", caption: "Chord 查找动画：finger 表两跳定位 successor(14)（课件 pp.36–40）。", params: { w: 560, m: 8, ids: ["1","3","5","9","12","15","20","26"], jumps: [ { from: "1", to: "12", step: 1, label: "key 14 ∉ (1,4]：经 finger 跳", cap: "步骤 1：在结点 1 查 14：14 不落于 (1, successor=4]；从 finger 表选“不超过 14 的最远 start”→ 跳到 12。" }, { from: "12", to: "15", step: 2, label: "14 ∈ (12,15]：successor(14)", cap: "步骤 2：在 12 上，14 落于 (12, successor=15] → successor(14)=15，查找结束。每跳距离减半 → O(log N) 跳。" } ] } },
      ],
      sources: [
        { name: "Chord 原论文（SOSP 2001）", url: "https://doi.org/10.1145/502034.502050", note: "finger 表公式与 O(log N) 证明的原始出处" },
        { name: "Chord 作者论文页（Berkeley）", url: "https://people.eecs.berkeley.edu/~istoica/papers/", note: "ACM 入口被反爬时的作者主页镜像" },
      ],
      glossary: [
        { term: "DHT", en: "distributed hash table", def: "把键散列映射到结点 ID 环、索引存于最近结点的分布式查找设施。" },
        { term: "successor", en: "successor", def: "环上顺时针紧随的结点；对象索引的默认归属者。" },
        { term: "finger 表", en: "finger table", def: "m 条目跳转表：start=n+2^(i−1)，指向该 start 的后继。" },
        { term: "stabilization", en: "stabilization protocol", def: "周期性维护 successor/finger 一致性的后台协议。" },
      ],
    },
    {
      id: "s4", title: "核心技术面：路由、查询、动态性与增强机制", pages: [44, 58],
      summary: "贪心路由 O(log N)；精确查询结构化强、模糊查询无结构强；容错度 Ω(log N)；复制/缓存/分片/负载均衡各治一病。",
      blocks: [
        { t: "p", text: "**覆盖网拓扑**（pp.45）决定性能与设计机制：星形、随机图、双层、带弦环、树、超立方体、多维空间、蝴蝶、CCC、异或、跳表等。**路由与定位**（pp.47）：方式取决于拓扑+路由表结构——集中式=星形路由、常跳数 O(1)、性能只取决于服务器；无结构=以洪泛为基础的随机路由、TTL 限半径、低效；结构化=**分布式局部贪心路由**、逐步缩小当前结点与目的结点的 ID 差异、**路由效率 O(log N)**。" },
        { t: "p", text: "**查询与搜索**（pp.48）：精确查询（=定位）与模糊查询（=搜索）。无结构网络两者皆可为但效率不高、不保证命中（手段：随机走、导向搜索——选“可能包含相关内容”的结点作下一跳、基于相似内容组的分组搜索）；**精确查询是结构化网络的优势，模糊查询是其开放课题**。" },
        { t: "p", text: "**动态结点算法**（pp.49–50）三件事：新结点加入时通知他人、旧结点离开时通知他人、高效检测失效并修复。集中式全由服务器完成；Gnutella 靠自举结点+PING/PONG 周期维护；结构化网络加入时经自举结点 G 找到 ID 最接近的 Z、从 Z 或消息路径获取路由表与应负责数据（**这一步开销最大**）、再通知邻居更新；主动离开=通知邻居接管数据，失效=周期检测路由表邻居并修复。" },
        { t: "p", text: "**容错性**（pp.51）：错误来源=结点失效、负担过重、恶意攻击。手段=**基于冗余**（软件冗余：路由表项冗余、数据对象复制——以空间换容错）+**周期性检查**（以时间换容错）。**容错定理**：每结点失效概率 1/2 时，要使网络以常数概率保持连通，**某些结点的度必须为 Ω(log N)**——这解释了 finger 表 m=O(log N) 与后继列表 r=O(log N) 的必然性（呼应 s3）。" },
        { t: "table", caption: "增强机制对照（整理自课件 pp.52–58）", head: ["机制", "做法", "治什么病"], rows: [
          ["复制 replication", "索引复制到多个结点（相对持久；结构化网络用 **ID 邻近复制**：邻近结点易找到、均匀分布、同时失效概率小）", "效率+可用性/容错"],
          ["缓存 caching", "技术上同复制，但**临时**、只为效率；索引缓存在**查询路由路径**上（路径缓存）", "时延/跳数"],
          ["复制份数策略", "无结构网络：均匀 / 比例（正比查询概率）/ 方根（正比概率平方根）（pp.54）", "存储开销 vs 命中率"],
          ["分片", "等大小分片分散存储/传输获并发；**冗余编码**以适度存储换可用性/容错大幅提升（pp.56）", "并发与可用性"],
          ["负载均衡/异构", "无结构：超结点+普通结点双层；结构化：每实际结点负责多个**虚拟服务器**、过载时转移负载；GIA 模型（pp.57）", "结点能力差异、热点"],
          ["热点问题", "索引热点→路径缓存；对象热点→复制到 ID 邻近结点+请求**重定向**；无结构→邻居复制/缓存（Gia 的**一跳复制**）（pp.58）", "热门对象压垮单点"],
        ] },
      ],
      sources: [
        { name: "Chord 论文（O(log N) 与容错度）", url: "https://doi.org/10.1145/502034.502050", note: "定位复杂度与 Ω(log N) 度定理的出处" },
      ],
      glossary: [
        { term: "ID 邻近复制", en: "ID-neighborhood replication", def: "结构化网络中把索引复制到 ID 邻近结点的策略。" },
        { term: "路径缓存", en: "path caching", def: "把查询路径上的中间结点作为临时缓存点。" },
        { term: "一跳复制", en: "one-hop replication", def: "Gia 中把热门对象复制到邻居、请求先到邻居即命中。" },
      ],
    },
    {
      id: "s5", title: "NAT 与穿透：让直连真正发生", pages: [59, 80],
      summary: "NAPT 四类映射决定可达性；STUN 式四步探测定类型；中继/反向连接/UDP 打洞/TCP 打洞各有代价与适用面。",
      blocks: [
        { t: "p", text: "**NAT**（pp.59）：改变 IP 报文源/目的地址的处理方式；让局域网多台主机用**少数合法地址**访问外部。优点：缓解地址不足、为私网提供安全保障；缺点：**延迟增大、配置维护复杂**。分类（pp.60）：基本 NAT（多公网 IP 时静态绑定；或内部连接映射到单独公网 IP+选定端口）；**NAPT** 分**克隆型（Cone）**与**对称型**。" },
        { t: "table", caption: "NAPT 四种类型（整理自课件 pp.61–64）", head: ["类型", "入站规则", "备注"], rows: [
          ["完全克隆 Full Cone", "{X:y}↔{A:b} 绑定后，**任何**外部包都可经 {A:b} 送到 {X:y}", "最宽松"],
          ["受限克隆 Restricted Cone", "只有来自主机 {P}（任意端口）的包才能通信", "按对端 IP 限制"],
          ["端口受限克隆 Port Restricted Cone", "只有来自主机 {P,q}（IP+端口都匹配）的包才能通信", "按对端 IP+端口限制"],
          ["对称 Symmetric", "绑定含目的：{X:y}|{A:b}↔{P:q}；**每请求一个不同目的就新分配端口 {C,d}**，只接受来自 {P:q} 的入包", "最严格；映射不可预测"],
        ] },
        { t: "steps", items: [
          { t: "探测前提（pp.65）", d: "公网 Server 绑定两个公网 IP（IP-1,IP-2），UDP 监听 S1(IP-1,Port-1) 与 S2(IP-2,Port-2) 并按要求应答；客户端可正常 UDP 通信。" },
          { t: "① 是否在 NAT 后", d: "客户端向 S1 发包要求回显其 (IP,Port)，socket 超时 300 ms、重复若干次：全超时=不能 UDP 通信；回显与本地 (Local IP,Port) 完全相同=**不在 NAT 后**；否则继续。" },
          { t: "② 是否 Full Cone", d: "用向 S1 发的同一 socket，要求服务器改从 **S2(IP-2,Port-2)** 应答：收到=Full Cone（可 UDP-P2P）；全超时=非 Full Cone，继续。" },
          { t: "③ 是否 Symmetric", d: "同一 socket 分别向 S1、S2 发包、要求回显客户端 (IP,Port)：**两次回显不同 → Symmetric NAT**（无法 UDP-P2P）；相同 → Restricted Cone 系，继续。" },
          { t: "④ Restricted 还是 Port Restricted", d: "向 S1 发包、要求服务器用 **IP-1 但不同端口** 应答：收到=Restricted Cone；全超时=Port Restricted Cone（pp.67–70）。" },
        ] },
        { t: "p", text: "**穿透方式**（pp.71–79）：**中继**——双方都连服务器时经服务器转发；适应性强（穿所有 NAT）但服务器耗时耗带宽、时延大。**反向连接**——由能被动接收的一方诱导对方建连（pp.73 图示）。**UDP 打洞**——双方同时向对方公网映射发 UDP 包，各自 NAT 上“打出”允许入站的洞；三种情形：同一 NAT 后 / 不同 NAT 后 / 两层 NAT 后（pp.74）。**洞不可靠**：多数 NAT 有 UDP 空闲计时器，一段时间无包就关洞 → 应用须设**穿越有效期**并在期内发**维持包**（pp.78）。**TCP 打洞**——支持的 NAT 设备不多；问题不在 TCP 而在套接字 API：多数 OS 支持 **SO_REUSEADDR** 允许多套接字绑定同一 (IP,PORT)，打洞流程受制于 OS 的 TCP 实现（pp.79–80）。" },
        { t: "fig", kit: "aseq", caption: "UDP 打洞动画：双方各自向外发 UDP 打开 NAT“洞”，经服务器交换公址后直连（课件 pp.71–78 的动画版）。", params: { w: 680, rowH: 46, actors: [ { id: "A", label: "客户端 A·NAT A" }, { id: "S", label: "服务器（公网）" }, { id: "B", label: "客户端 B·NAT B" } ], msgs: [ { a: "A", b: "S", label: "UDP 出访（NAT A 记录映射、洞已打开）", step: 1, cap: "步骤 1：A 主动向公网发送 UDP：NAT A 记录 (A:port↔公网映射) 并放行该映射的回程包——“洞”打开。" }, { a: "B", b: "S", label: "UDP 出访（NAT B 记录映射、洞已打开）", step: 2, cap: "步骤 2：B 同样主动出访；NAT B 也打开自己的“洞”。" }, { a: "S", b: "A", label: "告知 B 的公址 (IP_B, port_B)", step: 3, cap: "步骤 3–4：服务器把双方的公网地址互相告知（信令通道，可走 TCP/HTTP）。" }, { a: "S", b: "B", label: "告知 A 的公址 (IP_A, port_A)", step: 4 }, { a: "A", b: "B", label: "直连 UDP（穿两个“洞”）", step: 5, color: "var(--accent)", cap: "步骤 5：双方同时向对方公址发 UDP——各自 NAT 看到“出访过”即放行回程，直连建立。注意：对称 NAT 映射不可预测，通常退化为中继；洞有空闲超时，需维持包（pp.78）。" } ] } },
        { t: "note", kind: "tip", title: "把 NAT 接回本章主线", text: "s1 说“定位后直接建传输层连接”——在双方都在 NAT 后的现实里，这条直连往往**打不出来**：对称 NAT 基本放弃 UDP 打洞（走中继/TURN 类方案），Cone 系则可打洞直连。第 2 章 s4 的“尽力而为+私网地址”、第 7 章 s7 的 NAT 破坏端到端，在此汇合：**NAT 是 P2P 直连假设的主要破坏者**，穿透技术是工程补丁。" },
      ],
      sources: [
        { name: "RFC 3489（STUN 原始文档）", url: "https://www.rfc-editor.org/info/rfc3489", note: "NAT 类型探测与打洞的原始文献（课件 pp.65–70 流程的同源思想）" },
        { name: "RFC 4787", url: "https://www.rfc-editor.org/info/rfc4787", note: "NAT 行为要求（STUN 后继标准）" },
        { name: "RFC 8489", url: "https://www.rfc-editor.org/info/rfc8489", note: "STUN 现行规范（取代 RFC 5389；5389 又取代 3489）" },
      ],
      glossary: [
        { term: "NAPT", en: "network address port translation", def: "按端口复用的 NAT；Cone 系与对称系的入站规则差异决定可达性。" },
        { term: "UDP 打洞", en: "UDP hole punching", def: "双方同时向对方映射发 UDP 包以建立双向入站许可的技术。" },
        { term: "SO_REUSEADDR", en: "SO_REUSEADDR", def: "允许多个套接字绑定同一端点的选项；TCP 打洞的前提。" },
      ],
    },
  ],
  quiz: [
    { id: "ch8-q1", type: "single", question: "Napster 作为集中目录式 P2P 的代表，其定位效率与主要风险分别是？", options: [
      "路由跳数 O(1)；单点故障与扩展性差",
      "路由跳数 O(log N)；洪泛开销大",
      "路由跳数 O(N)；搭便车不严重",
      "无需定位服务器；完全没有版权问题",
    ], answer: [0],
      explain: [
        "正确：pp.18–19——索引在服务器、O(1) 定位；缺点单点故障、扩展性差。",
        "O(log N) 是结构化网络；洪泛是无结构网络特征。",
        "O(N) 与“搭便车不严重”均与 pp.18 相反（20–40% 搭便车）。",
        "Napster 恰恰依赖中心服务器且因版权关闭。",
      ],
      analysis: "集中式=查询走服务器（O(1)）、数据走直连；代价是服务器单点与治理问题。",
      pages: [18, 19] },
    { id: "ch8-q2", type: "multi", question: "Gnutella 协议的消息包括？（多选）", options: [
      "PING / PONG（组成员维护）",
      "QUERY / QUERY RESPONSE（查询与回播）",
      "GET / PUSH（文件传输，PUSH 穿防火墙）",
      "JOIN / LEAVE（环维护）",
    ], answer: [0, 1, 2],
      explain: [
        "正确：pp.27。",
        "正确：pp.27，RESPONSE 沿 QUERY 来路回播。",
        "正确：pp.27，PUSH 请求防火墙后的拥有者主动建连。",
        "错误：JOIN/LEAVE 不是 Gnutella 消息族；环维护属 Chord 等结构化网络（stabilization 等）。",
      ],
      analysis: "无结构网络的消息围绕“探测-洪泛-回播-传输”四步；结构化网络的消息围绕环与 finger 表维护。",
      pages: [27, 28] },
    { id: "ch8-q3", type: "single", question: "【计算题】Chord 环（示意 m 较小）上有结点 1、4、12、15、20。在结点 1 上查找键值 14，返回的存放结点是？", options: ["12", "15", "20", "4"], answer: [1],
      explain: [
        "12 是中转跳：1→12（14 不介于 1–4，跳“最直接前趋”12）。",
        "正确：pp.40 例 2——在 12 上发现 14 介于 12 与 15 之间 → successor(14)=15。",
        "20 是查 16 时的答案（例 3）。",
        "4 是查 3 时的答案（例 1）。",
      ],
      analysis: "查找规则：k 介于 n 与 successor(n) 之间→successor(n)；否则经 finger 跳到“不超过 k 的最远 start”对应结点。每跳距离减半 → O(log N)。",
      pages: [39, 40] },
    { id: "ch8-q4", type: "single", question: "DHT 中资源索引存放在哪里？", options: [
      "所有结点各存一份全量索引",
      "Node ID 与其散列值相等或相近的结点上",
      "中心服务器统一存放",
      "随机挑选 3 个结点存放",
    ], answer: [1],
      explain: [
        "全量复制摧毁可扩展性。",
        "正确：pp.31 原文——散列映射 + 索引存于 ID 相等/相近结点；查找用同样方法定位。",
        "中心服务器是 Napster 的做法。",
        "无依据。",
      ],
      analysis: "DHT 接口 Put/Get/Remove（pp.46）把“键→值”抽象成网络原语；结构化 P2P 的精确查询即建立在其上。",
      pages: [31, 46] },
    { id: "ch8-q5", type: "single", question: "【应用题】BitTorrent 的 .torrent 种子文件本质上包含哪两类信息？", options: [
      "Tracker 信息 与 文件信息（分块索引+每块 Hash）",
      "文件内容本体 与 用户列表",
      "Peer 完整路由表 与 会话密钥",
      "仅 Tracker 地址",
    ], answer: [0],
      explain: [
        "正确：pp.20——Tracker 信息（服务器地址与设置）+ 文件信息（等大小分块、块索引与 Hash 验证码）。",
        "种子不含文件本体。",
        "无路由表/密钥。",
        "仅 Tracker 信息不完整。",
      ],
      analysis: "种子=元数据；块级 Hash 让下载者校验每块完整性并从任意 peer 取块（多点下载、上传义务见 pp.20 与 BEP 3）。",
      pages: [20] },
    { id: "ch8-q6", type: "single", question: "STUN 式探测中，“同一 socket 向 S1、S2 分别发包、回显的 (IP,Port) 不同”说明客户端是？", options: [
      "Full Cone NAT",
      "Restricted Cone NAT",
      "Port Restricted Cone NAT",
      "Symmetric NAT（无法 UDP-P2P）",
    ], answer: [3],
      explain: [
        "Full Cone 的判据是“改从 S2 应答能否收到”（第二步）。",
        "Restricted 系在两地址回显相同。",
        "Port Restricted 的判据是第四步“同 IP 不同端口应答”。",
        "正确：pp.69——回显不同=映射随目的变化=Symmetric NAT，无法 UDP-P2P 通信。",
      ],
      analysis: "四步探测顺序：是否 NAT 后→Full Cone→Symmetric→Restricted vs Port Restricted；每步只用 UDP 回显差异做判据。",
      pages: [67, 68, 69, 70] },
    { id: "ch8-q7", type: "judge", question: "判断：P2P 网络中数据对象的传送也经过 P2P 覆盖网逐跳转发。", options: ["正确", "错误"], answer: [1],
      explain: [
        "错误选项：若字节流也走覆盖网，overlay 就成了内容分发网，与“分布式的极端”定义矛盾。",
        "正确：pp.8 原文——定位后与响应对等机直接建传输层连接下载，“数据对象的传送不再经过 P2P 网络进行”。",
      ],
      analysis: "覆盖网承载定位消息；传输走端系统直连（NAT 后则靠打洞/中继，s5）。这条分工是本章所有机制的出发点。",
      pages: [8] },
  ],
  labs: [],
};
