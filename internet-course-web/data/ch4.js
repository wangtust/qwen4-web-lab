/* ch4.js — 第4章 IP 组播（依据 第4章 IP组播.ppt，pp.1–59） */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch4 = {
  id: "ch4", num: 4,
  title: "IP 组播",
  sourceFile: "第4章 IP组播.ppt",
  pageRange: [1, 59],
  tagline: "一份数据送达多方：D 类地址与 MAC 映射、IGMP 成员管理、PIM 的 RPF 检查与 DM/SM 两棵分发树。",
  objectives: [
    "说清组播相对单播/广播的优势与代价（UDP、无拥塞控制等）（课件 pp.8–10）",
    "掌握 D 类地址、保留地址与 IP→MAC 的 32:1 映射（课件 pp.15–18）",
    "比较 IGMP v1/v2/v3 的查询、离开与源过滤机制（课件 pp.20–31）",
    "解释 RPF 检查、(S,G)/(*,G) 表项与 SPT/RPT 两棵树（课件 pp.40、45–46、55、58）",
    "用 PIM-DM 泛洪/剪枝/嫁接/断言与 PIM-SM 的 RP/注册/切换解释两种模式（课件 pp.42–59）",
  ],
  caseStage: {
    title: "一对多：当同样的内容要发给很多人",
    text: "你看的直播若用单播，服务器要为每个观众发一份——pp.8 说的“重复流量过多”。组播让网络在分叉点只复制一份：观众用 IGMP 喊“我要”（s3），路由器用 PIM 建分发树（s4–s6），同一份流沿树送达所有人。",
  },
  sections: [
    {
      id: "s1", title: "为什么需要组播：单播与广播的困境", pages: [3, 10],
      summary: "点到多点应用（会议/分发/实时数据/游戏仿真）用单播会重复发送、用广播会越界且不安全；组播在两者之间取得平衡。",
      blocks: [
        { t: "p", text: "课件用四幅图给出**点到多点传输**的典型应用（pp.4–7）：多媒体会议（总部—分支—SOHO 互见）、数据分发（文件服务器→大量远程主机）、实时数据组播（足球赛/演唱会/股票终端）、游戏与仿真（玩家—ISP 服务器）。共同点：**一份内容，多方接收**。" },
        { t: "table", caption: "三种发送方式对比（整理自课件 pp.8–10）", head: ["方式", "机制", "缺点/优势"], rows: [
          ["单播", "服务器对每个接收方各发一份", "重复流量过多、消耗设备与链路带宽、难以保证传输质量（pp.8）"],
          ["广播", "发给网段内所有主机", "地域范围限制（跨不了网段）、安全性无法保障、有偿性无法保障（pp.9）"],
          ["组播", "发给“组”，网络在分叉点复制", "优势：无重复流量、节省设备与带宽、安全性高、有偿性有保障（pp.10）"],
        ] },
        { t: "note", kind: "myth", title: "误区：组播是“免费又可靠”的传输", text: "课件 pp.10 明确列出组播的缺点：**基于 UDP、尽最大努力交付、无拥塞控制**，还可能出现数据包重复与无序交付。可靠传输要应用层自己补（如 FEC/ARQ）；拥塞控制缺失也是组播部署保守的原因之一。" },
        { t: "p", text: "组播的**基本架构**分三段（pp.12）：组播源→路由器（源生成数据、封装、发给网关路由器）；路由器→路由器（按接收者分布**有选择地复制和转发**——复制只发生在分叉点）；路由器→接收端。" },
        { t: "fig", kit: "topo", caption: "组播分发示意（依据课件 pp.10、12 主题重绘）：源只发一份；分叉点 R1 按需复制；每个接收者只收到自己分支上的一份。", params: { w: 640, h: 260, nodes: [
          { id: "s", x: 70, y: 130, label: "源", type: "host" },
          { id: "r1", x: 230, y: 130, type: "router" },
          { id: "r2", x: 390, y: 60, type: "router" },
          { id: "r3", x: 390, y: 200, type: "router" },
          { id: "g1", x: 560, y: 60, label: "接收者 A", type: "host" },
          { id: "g2", x: 560, y: 200, label: "接收者 B", type: "host" },
        ], edges: [
          { a: "s", b: "r1", label: "① 一份" },
          { a: "r1", b: "r2", label: "② 复制" },
          { a: "r1", b: "r3", label: "② 复制" },
          { a: "r2", b: "g1" }, { a: "r3", b: "g2" } ] } },
      ],
      sources: [
        { name: "RFC 1112", url: "https://www.rfc-editor.org/info/rfc1112", note: "主机扩展（IGMPv1）与组播交付的基础文档" },
      ],
      glossary: [
        { term: "组播", en: "multicast", def: "一份数据沿分发树送达一组接收者的传输方式；复制发生在网络分叉点。" },
        { term: "分叉点", en: "branch point", def: "分发树中下游接口多于一个的路由器；组播复制发生处。" },
      ],
    },
    {
      id: "s2", title: "组播地址：D 类、保留段与 MAC 映射", pages: [14, 18],
      summary: "D 类 224.0.0.0/4 标识“组”而非主机；224.0.0.x 是路由协议保留段；IP 低 23 位映射 MAC，32 个组地址共用一个 MAC。",
      blocks: [
        { t: "p", text: "**服务模型**（pp.14）：**ASM 任意源组播**——接收者不关心谁发的，组地址须全网唯一；**SSM 指定源组播**——接收者关心源，(S,G) 二元组唯一即可，组地址不必全网唯一；**SFM 过滤源组播**——继承 ASM 但允许按源过滤。SSM 简化了源发现与防环，是新一代部署主流（RFC 4607，见 s6 补充）。" },
        { t: "p", text: "**组播 IP 地址**（pp.15）：一个组播地址表示**一组主机的集合**而非某台主机；主机声明加入即表示要接收目的地址为该组地址的数据。IPv4 组播用 **D 类地址 224.0.0.0–239.255.255.255** 作目的地址；**源地址必须是单播地址**（不能是 D/E 类）——这保证了回包与 RPF 检查有真实起点。" },
        { t: "table", caption: "常用保留组播地址（节选整理自课件 pp.16；完整表见课件）", mono: true, head: ["地址", "含义"], rows: [
          ["224.0.0.0", "基准地址（保留）"],
          ["224.0.0.1", "所有主机"],
          ["224.0.0.2", "所有组播路由器"],
          ["224.0.0.5", "OSPF 路由器"],
          ["224.0.0.6", "OSPF DR"],
          ["224.0.0.9", "RIP-2 路由器"],
          ["224.0.0.13", "所有 PIM 路由器"],
          ["224.0.0.18", "VRRP"],
        ] },
        { t: "p", text: "**组播 MAC**（pp.17–18）：与单播 MAC 的区别是**第一字节最低位为 1**（单播为 0）；IANA 规定 IPv4 组播 MAC 高 24 位为 **0x01005e**、第 25 位固定 0。映射规则：IP 组播地址的**低 23 位**填入 MAC 低 23 位——IP 有 23 位可映射空间而 MAC 只留了 23 位，但第 25 位被占，实际只有 **23 位中的 23 位可用而 IP 侧有 28 位候选？** 准确说法（按课件）：32 位 IP 中仅低 23 位参与映射，**32 个组播 IP 地址映射到同一个组播 MAC**（2⁵=32 的重叠）。后果：二层按 MAC 过滤时会把 32 个组都放行，需三层/IGMP Snooping 进一步甄别（pp.32–34）。" },
        { t: "steps", items: [
          { t: "演算一例", d: "组地址 239.1.1.1：末三字节 00000001.00000001.00000001，取低 23 位 = 0000000 100000001 00000001（首字节最高位 0 被丢弃）→ MAC = **01-00-5e-01-01-01**。" },
          { t: "验证重叠", d: "239.129.1.1 的低 23 位：129=10000001，首字节最高位 1 被丢弃后与 1 相同 → 同样映射到 01-00-5e-01-01-01。两个组共用一个 MAC，正是 32:1 重叠的体现。" },
        ] },
        { t: "anim", caption: "组播 IP→MAC 多对一映射动画：高 24 位 01-00-5e + 第 25 位 0 + IP 低 23 位；两个不同组地址映射到同一 MAC（课件 pp.17–18 的位级动画版）。", html: `<svg viewBox="0 0 640 280" width="640" height="280" role="img" xmlns="http://www.w3.org/2000/svg">
<text x="40" y="26" style="font-size:11px;fill:var(--muted)">规则：MAC 高 24 位 = 01-00-5e，第 25 位 = 0；低 23 位 = IP 组播地址的低 23 位</text>
<g data-rv="1"><text x="40" y="56" style="font-family:var(--mono);font-size:12px;fill:var(--ink-strong)">IP A = 239.1.1.1 =</text><text x="210" y="56" style="font-family:var(--mono);font-size:12px;fill:var(--ink-strong)">11101111.<tspan style="fill:var(--accent);font-weight:700">00000001 00000001 00000001</tspan></text></g>
<g data-rv="2"><line x1="430" y1="62" x2="430" y2="86" style="stroke:var(--accent);stroke-width:1.6" marker-end="url(#ma)"/><rect x="330" y="90" width="200" height="30" rx="5" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="430" y="110" text-anchor="middle" style="font-family:var(--mono);font-size:11.5px;fill:var(--accent-deep)">MAC = 01-00-5e-01-01-01</text></g>
<g data-rv="3"><text x="40" y="146" style="font-family:var(--mono);font-size:12px;fill:var(--ink-strong)">IP B = 239.129.1.1 =</text><text x="210" y="146" style="font-family:var(--mono);font-size:12px;fill:var(--ink-strong)">11101111.<tspan style="fill:var(--accent);font-weight:700">10000001 00000001 00000001</tspan></text><text x="40" y="166" style="font-size:10.5px;fill:var(--muted)">129 的最高位被丢弃 → 低 23 位与 IP A 完全相同</text></g>
<g data-rv="3"><line x1="430" y1="124" x2="430" y2="146" style="stroke:var(--muted);stroke-width:1.4" marker-end="url(#mm)"/><line x1="330" y1="152" x2="330" y2="112" style="stroke:var(--muted);stroke-width:0" /></g>
<g data-rv="4"><rect x="60" y="196" width="520" height="64" rx="6" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/><text x="72" y="216" style="font-size:11px;fill:var(--ink-strong)">低 23 位被占用 → 剩 5 位自由：2⁵ = 32 个组地址共用一个 MAC</text><text x="72" y="236" style="font-size:10.5px;fill:var(--muted)">二层按 MAC 转发无法区分这 32 个组 → 需 IGMP Snooping / 三层甄别</text><text x="72" y="252" style="font-size:10.5px;fill:#b42318">推论：交换机若不跑 Snooping，会把 32 个组的流量泛洪/误转发到所有端口</text></g>
<defs><marker id="ma" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker><marker id="mm" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--muted)"/></marker></defs>
<span data-cap="1" hidden>步骤 1：取 IP A 的低 23 位（青色）——注意不是低 24 位：第 25 位固定为 0。</span>
<span data-cap="2" hidden>步骤 2：拼上固定前缀 01-00-5e 与第 25 位 0 → 得到组播 MAC。</span>
<span data-cap="3" hidden>步骤 3：IP B 的 129 最高位（1）落在被丢弃的那一位 → 低 23 位与 A 相同 → 映射到**同一个** MAC。</span>
<span data-cap="4" hidden>步骤 4：32:1 重叠是设计取舍（省 MAC 空间）；代价是二层无法仅凭 MAC 区分组，靠 IGMP Snooping/三层补充。</span>
</svg>` },
        { t: "note", kind: "tip", title: "预测并验证", text: "先预测：一台**不运行 IGMP Snooping** 的二层交换机，收到目的 MAC 为 01-00-5e-01-01-01 的帧会怎样？——无法区分 32 个组，只能按未知组播**泛洪**（或按已有表项误转发），既浪费带宽又泄密（pp.33–34 正是因此引入 Snooping）。再算：若组地址为 239.193.1.1，其低 23 位与 239.1.1.1 相同吗？——193=11000001，最高位 1 被丢弃后与 1 相同 → 仍共用同一 MAC；而 239.1.2.1 与 239.1.1.1 则不同（低 23 位不同）。" },
      ],
      sources: [
        { name: "RFC 4607", url: "https://www.rfc-editor.org/info/rfc4607", note: "SSM 的 IGMPv3/MLDv2 用法（服务模型演进）" },
        { name: "IANA 组播地址登记", url: "https://www.iana.org/assignments/multicast-addresses/multicast-addresses.xhtml", note: "保留段权威登记（224.0.0.x 等）" },
      ],
      glossary: [
        { term: "ASM/SSM", en: "any-source / source-specific multicast", def: "任意源/指定源两种服务模型；SSM 以 (S,G) 为标识。" },
        { term: "D 类地址", en: "class D", def: "224.0.0.0–239.255.255.255，组播组标识，只作目的地址。" },
        { term: "IGMP Snooping", en: "IGMP snooping", def: "二层设备侦听 IGMP 报文建转发表，抑制组播泛洪（pp.33–34）。" },
      ],
    },
    {
      id: "s3", title: "IGMP：主机告诉路由器“我要谁”", pages: [20, 34],
      summary: "主机-路由器间的成员管理信令：v1 查询/报告/抑制、v2 加离开与查询器选举、v3 加源过滤；Snooping 治二层泛洪。",
      blocks: [
        { t: "p", text: "**IGMP（网际组管理协议）**是**主机与路由器之间**的唯一信令协议（pp.20–21）：主机侧通告组成员关系，路由器侧维护组成员关系。版本演进：**v1 = RFC 1112**（基本查询与报告）、**v2 = RFC 2236**（快速离开）、**v3 = RFC 3376**（指定源接收/拒绝；**已被 RFC 9776 取代**——2025-03、INTERNET STANDARD，同时更新 RFC 2236，今引 IGMPv3 条款以 9776 为准）。人工配置成员关系的问题：实时性差、灵活性差、工作量大易错（pp.20）。" },
        { t: "h3", text: "v1：查询、报告与抑制（pp.22–25）" },
        { t: "list", items: [
          "**普遍组查询**：路由器周期性（默认 60 s）向 **224.0.0.1**（本网段所有主机和路由器）发查询。",
          "**成员关系报告**：主机加入组 G3 时**立即**发报告（不等查询），路由器据此知道本网段存在 G3 成员（pp.23）。",
          "**响应抑制**：主机用 0–10 s 随机定时器应答；若先听到别人替自己应答（同组报告），则取消自己的——减少报告风暴。",
          "**离开**：v1 **没有离开消息**——路由器连续查不到报告，约 **130 s（60×2+10）** 后删转发表项（pp.24），成员走人后流量仍会白流一段时间。",
          "**查询器**：v1 无选举机制，依赖组播路由协议；同一末端网络可能多台查询器（pp.25）。",
        ] },
        { t: "h3", text: "v2 的两项改进（pp.26–27）" },
        { t: "list", items: [
          "**离开组报文**：主机向 **224.0.0.2**（所有组播路由器）发针对组 G 的离开报文；查询器随即发**特定组查询**确认网段内是否还有成员；Timer-Membership 超时无人应答才删下游接口——离开从 130 s 缩到秒级。",
          "**查询器选举**：独立机制——各路由器发普遍组查询、**比较 IP 地址，小者当查询器**；非查询器用定时器监测查询器存活，失效则重新选举。",
        ] },
        { t: "fig", kit: "aseq", caption: "IGMP 交互动画：查询、报告、离开与特定组查询、v3 源过滤报告（课件 pp.22–28 的动画版）。", params: { w: 640, rowH: 52, actors: [
          { id: "H", label: "主机（成员）" }, { id: "Q", label: "查询器（路由器）" },
        ], msgs: [
          { a: "Q", b: "H", label: "普遍组查询 → 224.0.0.1（每 60s）", step: 1, cap: "普遍组查询：周期性地问“本链路有哪些组的成员”，目的地址为所有主机组地址 224.0.0.1。" },
          { a: "H", b: "Q", label: "成员报告 G3", step: 2, cap: "成员报告：主机声明加入 G3；v1 用 0–10s 随机延迟 + 响应抑制来压制报告风暴。" },
          { a: "H", b: "Q", label: "离开 G2 → 224.0.0.2", step: 3, cap: "离开（v2 新增）：发给“所有组播路由器”224.0.0.2；对比 v1 默默离开（130s 超时），离开变为秒级。" },
          { a: "Q", b: "H", label: "特定组查询 G2（重发）", step: 4, cap: "特定组查询：收到离开后确认链路上是否还有其他成员；超时无人应答才删除转发表项。" },
          { a: "H", b: "Q", label: "v3 报告：(G, INCLUDE, (S1,S2))", step: 5, cap: "v3：报告可携带源过滤列表（INCLUDE/EXCLUDE）与多个组——SSM“指定源”订阅的基础。" },
        ] } },
        { t: "h3", text: "v3：源过滤与多组报告（pp.28）" },
        { t: "list", items: [
          "无专门离开报文（靠源列表清空/超时表达）。",
          "查询报文新增**特定源组查询**：查组成员是否愿意接收**特定源**的数据。",
          "源过滤模式：**(G, INCLUDE, (S1,S2…))** 与 **(G, EXCLUDE, (S1,S2…))**——SSM 的基础。",
          "一个成员报告可携带**多个组播组**（旧版一报一组）。",
        ] },
        { t: "table", caption: "版本比较（整理自课件 pp.29）", head: ["能力", "v1", "v2", "v3"], rows: [
          ["查询器选举", "依靠上层路由协议", "自己选举（IP 小者）", "自己选举"],
          ["离开方式", "默默离开（130 s 超时）", "主动离开报文 + 特定组查询", "主动（源列表表达）"],
          ["指定源过滤", "无", "无", "有（INCLUDE/EXCLUDE）"],
        ] },
        { t: "p", text: "**兼容处理**（pp.30–31）：v2 主机在 v1 路由器旁会被 v1 主机报告抑制、v2 路由器被强制按 v1 工作；v3 帧格式兼容 v1/v2，v3 路由器在有 v1/v2 主机的网段被强制按 v1/v2 方式工作。实践中混跑网段按最低版本能力降级。" },
        { t: "p", text: "**端系统与二层**（pp.32–34）：主机按目的 MAC 决定是否收帧（组播 MAC 第一字节最低位 1）；二层交换机默认**泛洪**组播帧（浪费资源+安全隐患），**IGMP Snooping** 让二层设备侦听主机与路由器间的 IGMP 报文、建二层组播转发表，按需转发。" },
        { t: "note", kind: "myth", title: "误区：IGMP 是路由器之间的协议", text: "IGMP 只跑在**主机↔本地路由器**之间（成员管理）；路由器↔路由器建分发树靠组播路由协议（PIM 等，s4–s6）。把 IGMP 当路由协议、或把 PIM 当成员管理协议，都是本章最典型的张冠李戴。" },
      ],
      sources: [
        { name: "RFC 1112", url: "https://www.rfc-editor.org/info/rfc1112", note: "IGMPv1" },
        { name: "RFC 2236", url: "https://www.rfc-editor.org/info/rfc2236", note: "IGMPv2（离开机制）" },
        { name: "RFC 9776", url: "https://www.rfc-editor.org/info/rfc9776", note: "IGMPv3 现行规范（2025，取代 RFC 3376、更新 RFC 2236）" },
      ],
      glossary: [
        { term: "普遍组查询", en: "general query", def: "发往 224.0.0.1 的查询，问“本网段有哪些组的成员”。" },
        { term: "特定组/源查询", en: "group/source-specific query", def: "v2 离开确认与 v3 源过滤使用的定向查询。" },
        { term: "响应抑制", en: "report suppression", def: "v1 主机随机延迟应答、听到同伴应答即取消的机制。" },
      ],
    },
    {
      id: "s4", title: "组播路由与 PIM：RPF 是灵魂", pages: [37, 40],
      summary: "PIM 协议无关组播：借用单播路由表做 RPF 检查；(S,G) 建 SPT、(*,G) 建 RPT；DM 推、SM 拉。",
      blocks: [
        { t: "p", text: "为什么需要专门的组播路由协议（pp.37）：组播转发要维护**组播路由表项**；若像单播那样再造一套独立算法（MOSPF、DVMRPv3 等），协议间互相引入操作繁琐。**PIM（协议无关组播）**的思路：**直接利用单播路由表**的路由信息做 **RPF（Reverse Path Forwarding，逆向路径转发）检查**、创建组播表项、转发包——“协议无关”指它不绑定某个单播协议。" },
        { t: "steps", items: [
          { t: "RPF 检查（pp.45–46 例）", d: "路由器收到来自 192.18.0.32 的组播数据：查**单播路由表**中到 192.18.0.32（源）的路由，看其出接口是否就是**收到该包的接口**。是 → RPF 通过，继续转发；否 → **丢弃**（说明包走了非最短路径树外的环路或重复路径）。" },
          { t: "意义", d: "RPF 同时完成三件事：防环、防重复包、保证包沿以源为根的最短路径树到达——组播分发树的“树”性正是由每跳的 RPF 检查保证的。" },
        ] },
        { t: "table", caption: "PIM 路由表项（课件 pp.40）", mono: true, head: ["表项", "建立的树", "含义"], rows: [
          ["(S,G)", "SPT 最短路径树", "指定源 S 发往组 G 的流；(S,G) 与 (*,G) 可同时存在"],
          ["(*,G)", "RPT 汇合点树", "任意源发往组 G；以 RP 为根"],
        ] },
        { t: "p", text: "**转发规则**（pp.40）：存在 (S,G) 表项时由它指导转发；只有 (*,G) 时先据此创建 (S,G)，再由 (S,G) 指导。" },
        { t: "p", text: "**两种模式**（pp.38）：密集模式 **DM 用“推”（Push）**——先全网泛滥，下游不要就剪枝，泛滥-剪枝周而复始（“我先给你，你可以不要”）；稀疏模式 **SM 用“拉”（Pull）**——数据只发到显式 Join 的地方（“你要了，我才给”）。**PIMv2 直接封装在 IP 报文中，协议号 103；PIM 路由器组地址 224.0.0.13**（pp.39）。变体：PIM-DM、PIM-SM、PIM-SSM、Bidir-PIM。" },
        { t: "note", kind: "history", title: "版本与标准的核实", text: "任务主线要求核实版本：PIM-DM 的 **RFC 3973 状态为 EXPERIMENTAL**（非标准轨）；PIM-SM 现行规范 **RFC 7761（INTERNET STANDARD，取代 RFC 4601）**；SSM 用法见 RFC 4607。IPv6 侧对应 MLDv1/v2 与 PIM-SM/SSM 的 v6 版本；同批核实：IGMPv3 原文 RFC 3376 已被 **RFC 9776**（2025-03）取代、MLDv2 原文 RFC 3810 已被 **RFC 9777** 取代（均为 INTERNET STANDARD）。详见 notes/verify.md。" },
      ],
      sources: [
        { name: "RFC 3973", url: "https://www.rfc-editor.org/info/rfc3973", note: "PIM-DM（EXPERIMENTAL）" },
        { name: "RFC 7761", url: "https://www.rfc-editor.org/info/rfc7761", note: "PIM-SM 现行规范" },
        { name: "RFC 4601", url: "https://www.rfc-editor.org/info/rfc4601", note: "被 7761 取代的旧 PIM-SM" },
      ],
      glossary: [
        { term: "RPF 检查", en: "reverse path forwarding check", def: "入接口须等于单播路由到源的出接口，否则丢弃；组播防环与去重的核心。" },
        { term: "(S,G)/(*,G)", en: "source/group entries", def: "指定源树与任意源树的组播表项标识。" },
        { term: "SPT/RPT", en: "shortest path tree / rendezvous point tree", def: "以源为根/以 RP 为根的两棵分发树。" },
      ],
    },
    {
      id: "s5", title: "PIM-DM：泛洪、剪枝、嫁接与断言", pages: [42, 50],
      summary: "推模型五机制：Hello 发现邻居、扩散、RPF+剪枝、状态刷新、Graft 快速接回、Assert 治重复转发。",
      blocks: [
        { t: "p", text: "**PIM-DM 基本思想**（pp.42）：推模式转发、关键任务是建立 **SPT**；先扩散到各网段、再裁掉无组成员的网段；周期性“扩散—剪枝”构建并维护一棵 SPT。工作机制五件套：**邻居发现、扩散与剪枝、状态刷新、嫁接、断言**。" },
        { t: "steps", items: [
          { t: "邻居发现（pp.43）", d: "Hello 机制发现/建立/维护邻居；多路访问网络选举 **DR**：先比 Hello 携带的优先级、再比 IP 地址，大者当 DR；DR 故障重选。DR 负责该网段的剪枝/断言等代表行为。" },
          { t: "扩散（pp.44）", d: "源侧第一跳路由器把组播报文向除入接口外的所有 PIM 邻居接口转发（RPF 通过者才收）。" },
          { t: "剪枝（pp.47）", d: "无组成员的下游路由器向**上游**发 Prune，上游停止向该接口转发；剪枝有定时器，超时恢复泛洪（周期性扩散—剪枝循环）。" },
          { t: "状态刷新（pp.48）", d: "周期扩散—剪枝会反复打断流。离源最近的第一跳路由器周期性触发 **State Refresh** 消息全网扩散，刷新各设备的剪枝定时器——让“剪枝”保持而不必真的停流再重泛。" },
          { t: "Graft 嫁接（pp.49）", d: "剪枝期间新成员加入：下游立即发 **Graft** 报文上游“接回”，不必等剪枝超时——新成员快速得到数据。" },
          { t: "Assert 断言（pp.50）", d: "同一网段多台路由器重复转发同一组播流时，收到邻居相同组播包的路由器向 **224.0.0.13** 发 Assert 竞选：① 到源的单播路由协议优先级高者胜；② 路由开销小者胜；③ 连接接收者网段的接口 IP 大者胜。**Assert Winner** 继续转发，Loser 删除下游接口；Loser 周期性恢复转发会再次引发 Assert（课件原文）。" },
        ] },
        { t: "lab", id: "pim", note: "四步演示 DM 的一生：RPF 检查→全网泛洪→无接收者分支发 Prune→剪枝收敛；注意 Prune 逆着数据方向走、Graft 与 State Refresh 在实验文本中也有提及。" },
        { t: "note", kind: "myth", title: "误区：剪枝是接收者发的", text: "Prune 由**下游路由器**（发现自己下游无成员者）发给**上游**路由器；接收者主机只发 IGMP 报告/离开。IGMP 管成员、PIM 管树，两个平面不要混（s3 误区框的镜像）。" },
      ],
      sources: [
        { name: "RFC 3973", url: "https://www.rfc-editor.org/info/rfc3973", note: "PIM-DM 全机制规范（Hello/Prune/Graft/Assert/State Refresh）" },
      ],
      glossary: [
        { term: "State Refresh", en: "state refresh", def: "DM 中第一跳周期刷新全网剪枝状态的消息，避免周期性断流。" },
        { term: "Graft", en: "graft", def: "剪枝期间新成员加入时的快速接枝报文。" },
        { term: "Assert", en: "assert", def: "共享网段上竞选唯一转发者的机制，消除重复包。" },
      ],
    },
    {
      id: "s6", title: "PIM-SM：RP、注册与 SPT 切换", pages: [52, 59],
      summary: "拉模型：全网知道 RP；接收侧 Join 建 RPT、源侧 Register 注册；流量大后 Switchover 切到 SPT。",
      blocks: [
        { t: "p", text: "**PIM-DM 的局限**（pp.52）：适合成员密集的园区网；成员稀疏时周期性扩散/剪枝负担大。**PIM-SM** 适合稀疏分布：拉模型、维护**汇合点 RP**（全网 PIM 路由器都知道 RP 位置）；出现成员时**最后一跳路由器向 RP 发 Join**，逐跳建 (*,G) 表项、生成以 RP 为根的 **RPT**；源侧第一跳路由器把组播数据**封装在 Register 报文里单播发给 RP**，在 RP 上创建 (S,G)、注册源信息（pp.52）。关键机制清单：邻居建立、DR 竞选、RP 发现、RPT 构建、组播源注册、SPT 切换、Assert。" },
        { t: "p", text: "**RP 指定**（pp.53–54）：**静态**——管理员逐台配置（中小网络、单源网络推荐，简单稳定）；**动态**——配置 C-BSR/C-RP，C-BSR 竞选 BSR，C-RP 向 BSR 发 C-RP Advertisement（地址、服务组范围、优先级），BSR 汇总成 **RP-Set** 封装进 Bootstrap 消息全网发布，各设备按相同规则算出该组的 RP（大型网络推荐，可靠性与可维护性强）。" },
        { t: "steps", items: [
          { t: "RPT 构建（pp.55）", d: "主机发 IGMP 成员通告 → 最后一跳路由器向 RP 发 (*,G) Join → Join 沿途各路由器生成 (*,G) 表项 → RPT 建成，数据按需转发、不再泛洪。" },
          { t: "两种 DR（pp.56）", d: "**接收侧 DR**：与组成员相连，负责发 (*,G) Join；**源侧 DR**：与组播源相连，负责发单播 Register。选举原则与 DM 相同。" },
          { t: "RPT 的不足与切换（pp.57–59）", d: "所有流量先绕道 RP 再下来，路径未必最优、RP 负担大 → **Switchover**：接收侧路由器在收到源数据后向源发 (S,G) Join，沿 SPT 重建最短路径树，之后报文沿 **SPT** 直达（pp.58）；(S,G) 与 (*,G) 表项可共存，转发以 (S,G) 优先（呼应 s4）。" },
        ] },
        { t: "fig", kit: "atopo", caption: "PIM-SM 建树动画：IGMP 报告→Join 逐跳向 RP→Register 注册→数据沿 RPT 按需下行（课件 pp.52–59 的动画版）。", params: { w: 640, h: 280, nodes: [
          { id: "src", x: 70, y: 60, label: "源侧 DR", type: "host" },
          { id: "rp", x: 320, y: 60, label: "RP", type: "router" },
          { id: "r1", x: 320, y: 190, label: "最后一跳 DR", type: "router" },
          { id: "h", x: 540, y: 190, label: "接收者", type: "host" },
        ], edges: [
          { a: "src", b: "rp" }, { a: "rp", b: "r1" }, { a: "r1", b: "h" },
        ], msgs: [
          { from: "h", to: "r1", label: "IGMP 报告 G", step: 1, cap: "接收者加入：最后一跳路由器通过 IGMP 得知本链路的 (*,G) 需求。" },
          { from: "r1", to: "rp", label: "(*,G) Join（逐跳向 RP）", step: 2, cap: "拉模型：Join 向 RP 逐跳发送，沿途创建 (*,G) 表项 = RPT；数据在此之前不被泛洪。" },
          { from: "src", to: "rp", label: "Register → 建 (S,G)", step: 3, cap: "源侧 DR 先把数据用 Register 单播送 RP；RP 据此创建 (S,G)、注册源信息。" },
          { from: "rp", to: "r1", label: "数据沿 RPT 下行", step: 4 },
          { from: "r1", to: "h", label: "按需交付", step: 5, cap: "数据沿 RPT 按需送达；流量大后 Switchover 切到以源为根的 SPT，避免绕 RP（pp.57–58）。" },
        ] } },
        { t: "note", kind: "extra", title: "补充：SSM 为什么是“终局形态”之一", text: "SSM（RFC 4607）取消 RP：接收者直接订阅 (S,G)，IGMPv3 的 INCLUDE 模式把源地址带给本地路由器，路由器向源逐跳 Join 建 SPT。省去了 RP 单点与注册开销，代价是应用必须提前知道源地址（IPTV/直播常用固定源，故 SSM 在运营商网络普及）。IPv6 侧对应 MLDv2（现行 RFC 9777，取代 3810）。" },
        { t: "note", kind: "tip", title: "DM 与 SM 一句话对比", text: "DM：假设人人都在听，先泛滥再剪枝，适合小密集网络；SM：谁听谁 Join，经 RP 汇合，适合大稀疏网络。两者都靠 RPF 防环、都有 Assert 治重复；SM 多一个 RP 与注册/切换机制。" },
      ],
      sources: [
        { name: "RFC 7761", url: "https://www.rfc-editor.org/info/rfc7761", note: "PIM-SM 现行规范（RP、Register、Switchover）" },
        { name: "RFC 4607", url: "https://www.rfc-editor.org/info/rfc4607", note: "SSM 模型" },
        { name: "RFC 9777", url: "https://www.rfc-editor.org/info/rfc9777", note: "MLDv2 现行规范（取代 RFC 3810）" },
      ],
      glossary: [
        { term: "RP", en: "rendezvous point", def: "PIM-SM 的汇合点：接收侧 Join 与源侧 Register 在此相遇。" },
        { term: "Register", en: "register", def: "源侧 DR 把首个组播报文单播封装发给 RP 的注册消息。" },
        { term: "Switchover", en: "SPT switchover", def: "接收侧从 RPT 切换到以源为根的 SPT 的机制。" },
        { term: "BSR/C-RP", en: "bootstrap router / candidate-RP", def: "动态 RP 机制：BSR 收集 C-RP 广告并发布 RP-Set。" },
      ],
    },
  ],
  quiz: [
    { id: "ch4-q1", type: "single", question: "【计算题】组播组 239.1.1.1 映射到的以太网组播 MAC 地址是？", options: [
      "01-00-5e-01-01-01",
      "01-00-5e-7f-01-01",
      "01-00-5e-ef-01-01",
      "FF-FF-FF-01-01-01",
    ], answer: [0],
      explain: [
        "正确：高 24 位 01-00-5e、第 25 位 0，低 23 位取 IP 低 23 位；239.1.1.1 末三字节低 23 位为 0000000 100000001 00000001 → 01-01-01。",
        "7f 是 127 的回环段联想，错误：239 的首字节不参与 MAC 低 23 位之外的部分，且 7f≠01。",
        "ef 是误把 239（EF）填入；组播 MAC 不携带组地址首字节。",
        "全 F 是广播 MAC。",
      ],
      analysis: "映射只用 IP 低 23 位（pp.18），故 239.1.1.1 与 239.129.1.1 等 32 个地址共用同一 MAC——二层无法区分，需 IGMP Snooping/三层甄别。",
      pages: [17, 18] },
    { id: "ch4-q2", type: "single", question: "IGMPv2 相对 v1 在“成员离开”上的改进是？", options: [
      "主机直接不发报告，路由器 130 s 后自动删除",
      "主机向 224.0.0.2 发离开报文，查询器发特定组查询确认后再删",
      "主机向 224.0.0.1 发离开报文",
      "由组播路由协议代发离开消息",
    ], answer: [1],
      explain: [
        "错误：那是 v1 的默默离开（130 s 超时，pp.24）。",
        "正确：pp.26——离开报文发往 224.0.0.2（所有组播路由器），查询器发特定组查询，Timer-Membership 超时才删下游接口。",
        "错误：224.0.0.1 是普遍组查询的目的地址（所有主机）。",
        "错误：离开是 IGMP（主机-路由器）的事，不是路由协议的事。",
      ],
      analysis: "v2 把“走人通知”从被动超时变为主动报文+定向确认；v3 则用源列表清空表达离开（pp.28–29）。",
      pages: [24, 26, 29] },
    { id: "ch4-q3", type: "multi", question: "关于 IGMPv3，正确的有？（多选）", options: [
      "定义了 (G,INCLUDE,(S…)) 与 (G,EXCLUDE,(S…)) 源过滤模式",
      "一个成员报告报文可携带多个组播组",
      "新增特定源组查询报文",
      "定义了专门的离开组报文",
    ], answer: [0, 1, 2],
      explain: [
        "正确：pp.28 源过滤模式。",
        "正确：pp.28 多组报告（旧版一报一组）。",
        "正确：pp.28 特定源组查询。",
        "错误：pp.28 首句——v3 **没有**定义专门的成员离开报文。",
      ],
      analysis: "v3 的关键词：源过滤、多组报告、特定源查询；离开语义由源列表表达。",
      pages: [28, 29] },
    { id: "ch4-q4", type: "single", question: "RPF 检查失败时路由器会怎么做？为什么必须这样做？", options: [
      "照常转发，只是不建表项；因为组播允许环路",
      "丢弃该包；因为包没沿以源为根的最短路径树到达，转发它会造成重复与环路",
      "向源发 ICMP 不可达",
      "把包复制更多份加速送达",
    ], answer: [1],
      explain: [
        "错误：RPF 失败即丢弃，不存在“允许环路”。",
        "正确：pp.45——RPF 检查失败（入接口≠到源的出接口）即丢弃；这保证分发树无环、每份包只沿一条树路径到达。",
        "错误：组播源不回这种 ICMP（源地址语义与 RPF 无关）。",
        "错误：复制是转发行为，不是对坏路径包的处置。",
      ],
      analysis: "RPF = 防环 + 去重 + 保证树性；它是“PIM 协议无关”的根基：借用单播路由表即可工作（pp.37、45–46）。",
      pages: [37, 45, 46] },
    { id: "ch4-q5", type: "single", question: "PIM-SM 中，组播源的第一跳路由器把首个组播报文怎样交给 RP？", options: [
      "沿 RPT 泛洪下去",
      "封装在 Register 报文中**单播**发给 RP",
      "用 (*,G) Join 邀请 RP 过来",
      "丢弃，等接收者 Join 后才发",
    ], answer: [1],
      explain: [
        "错误：注册阶段数据还没树，不能泛洪。",
        "正确：pp.52——源侧 DR 把数据封装进 Register 报文单播送 RP；RP 解封装后沿 RPT 下行，并向源发 Register-Stop。",
        "错误：Join 是接收侧方向的动作。",
        "错误：不注册接收者就收不到数据。",
      ],
      analysis: "注册（单播 Register）+ Join（(*,G) 逐跳）在 RP 相遇，是 SM 的起点；流量大后 Switchover 切 SPT（pp.57–58）。",
      pages: [52, 55, 58] },
    { id: "ch4-q6", type: "judge", question: "判断：组播报文的源地址可以是 D 类组播地址，以便接收者识别组。", options: ["正确", "错误"], answer: [1],
      explain: [
        "错误选项：若源也是组播地址，RPF 检查与回包都失去真实起点。",
        "正确：pp.15——组播报文源地址字段为单播地址，不能是 D 类/E 类；D 类只作目的地址标识组。",
      ],
      analysis: "记住地址角色：目的=D 类（组），源=单播（谁发的）；SSM 进一步把 (源,组) 一起订阅（pp.14）。",
      pages: [15] },
  ],
  labs: ["pim"],
};
