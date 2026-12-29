/* ch5.js — 第5章 移动IP（依据 第5章-移动IP.ppt，pp.1–73） */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch5 = {
  id: "ch5", num: 5,
  title: "移动 IP",
  sourceFile: "第5章-移动IP.ppt",
  pageRange: [1, 73],
  tagline: "地址既标识“是谁”又标识“在哪”——移动性撕开这道缝：家乡地址管身份、转交地址管位置，隧道与三角路由由此而来。",
  objectives: [
    "论证为什么移动性要在网络层解决，以及主机路由/DHCP/DDNS 为何都不行（课件 pp.14–23）",
    "掌握家乡地址、家乡代理、转交地址（共享/专用）、外地代理的定义与关系（课件 pp.33–36）",
    "复述代理发现（ICMP 通告/请求）与注册（经 FA 或直连 HA）流程（课件 pp.38–56）",
    "描述隧道转发五步与 IP-in-IP/最小封装/GRE 三种封装（课件 pp.58–67）",
    "解释三角路由的成因、代价与路由优化、平滑切换两种补救（课件 pp.68–73）",
  ],
  caseStage: {
    title: "边走边连：网络换了，会话不断",
    text: "你从 Wi-Fi 走进电梯，手机切到蜂窝网——接入前缀变了、转交地址变了，但正在下载的文件不该断。移动 IP 用“身份地址不变、位置地址更新、家乡代理代转”做到这一点（s2–s5）。",
  },
  sections: [
    {
      id: "s1", title: "为什么移动性是网络层的问题", pages: [2, 23],
      summary: "特定主机路由、DHCP、DDNS 都补不上这个洞；TCP 四元组不变意味着“改地址=断连接”，解法必须在全网层。",
      blocks: [
        { t: "p", text: "场景（课件 pp.7–9）：计算机无线联网、笔记本在楼内移动、火车上访问 Internet——节点**改变接入链路**但希望**正在进行的通信不中断**。从网络的观点看（pp.10–11）：若网络不支持移动性，节点一换链路旧地址即失效，所有会话断开。" },
        { t: "p", text: "先复述路由基础（pp.12–13，与 [第 3 章](#/ch3) s1 一致）：路由器按**目的地址/前缀长度 → 下一跳 → 端口**查表；匹配原则是特定主机路由优先、其次最长前缀的网络前缀路由、再次缺省路由、全不匹配则回 ICMP Unreachable。" },
        { t: "list", items: [
          "**用特定主机路由行不行？**（pp.15–16）技术上可行、实际上不行：Internet 上要为每个可移动节点向海量节点广播 /32 路由；切换链路要增删大量表项；路由器内存与搜索开销与移动用户数成正比；可扩展性差。**把“位置”编码进单播路由表去追一个人，是全系统的负担。**",
          "**借 DHCP 行不行？**（pp.17–18）DHCP（RFC 2131）解决“快速动态拿地址”，但**地址每次改变不为人知**：MN 在两个子网间漫游时 IP 不断变化，对端仍按旧地址发——通信中断。DHCP 管“分配”，不管“追踪”。",
          "**动态 DNS（DDNS，RFC 2136）行不行？**（pp.21）延迟大、不适应频繁移动；移动节点增多时 DNS 数据库可能不一致。域名解析的缓存 TTL 与移动切换的时间尺度不匹配。",
          "**改 IP 地址能不能保住现有连接？**（pp.22）不能：IPv4 的一条 TCP 连接由**源 IP、源端口、目的 IP、目的端口**四元组唯一确定，连接存续期间四值不变。改地址 = 四元组变 = 连接死。",
        ] },
        { t: "p", text: "**地址的三个级别**（pp.19）给了思路：域名（主机位置无关标识，如 www.nwpu.edu.cn）、IP 地址（主机**逻辑位置**，如 162.105.203.25）、MAC（接口卡硬件地址）。移动性的本质矛盾：**IP 地址同时承担“身份”与“位置”两个职责**。把两者拆开——身份固定、位置可变——就是移动 IP 的核心思想（s2）。" },
        { t: "p", text: "**为什么在网络层支持**（pp.23）：Internet 每个节点都有网络层；网络层负责把分组路由到合适位置；移动性面向整个 Internet，改变物理网络对应用应当透明——对全部应用是**全局解决方案**而非逐应用打补丁。设计要求（pp.14、26）：移动对上层协议透明；MN 换链路后仍用原 IP 通信；能与不支持移动的主机通信；不引入新的安全威胁；操作像 GSM 换手机一样简单；与路由协议兼容。" },
      ],
      sources: [
        { name: "RFC 2131", url: "https://www.rfc-editor.org/info/rfc2131", note: "DHCP（pp.17 所引“移动管理不足”的对象）" },
        { name: "RFC 2136", url: "https://www.rfc-editor.org/info/rfc2136", note: "动态更新（DDNS）" },
        { name: "RFC 791", url: "https://www.rfc-editor.org/info/rfc791", note: "四元组与路由基础" },
      ],
      glossary: [
        { term: "移动节点 MN", en: "mobile node", def: "可在链路间接入并保持通信的节点；拥有家乡地址与转交地址。" },
        { term: "四元组", en: "connection tuple", def: "源 IP、源端口、目的 IP、目的端口；TCP 连接的唯一标识。" },
      ],
    },
    {
      id: "s2", title: "移动 IP 框架：身份与位置分离", pages: [24, 36],
      summary: "MN 一个固定家乡地址+一个可变转交地址；HA 在家乡链路上截获代转，FA 在外地提供接入与隧道出口。",
      blocks: [
        { t: "p", text: "**定义**（pp.25）：移动 IP 使节点**在切换链路时仍可保持正在进行的通信**，提供一种 IP 路由机制，让 MN 以**一个永久 IP 地址**连接到任何链路。标准族：RFC 2002 定义 Mobile IP 协议；RFC 2003/2004/1701 定义三种隧道技术；RFC 2005 应用；RFC 2006 MIB（课件口径；这些文档构成取代链 2002→3220→3344→5944，现行修订版为 **RFC 5944**；隧道封装 2003/2004 仍有效，GRE 现行为 RFC 2784）。" },
        { t: "p", text: "**每个 MN 有两个（1+i 个）IP 地址**（pp.36）：**家乡地址 HoA**——固定，用来**标识节点**；**转交地址 CoA**——可变，用来**路由数据报**（在外地时获得）。**代理概念**：**家乡代理 HA** 截获家乡链路上发给 MN 的分组，封装后经隧道发给 MN 注册的 CoA；**外地代理 FA** 是与 MN 建立联系的路由器（随 MN 移动而变化），MN 通过 FA 向 HA 更新位置。" },
        { t: "fig", kit: "topo", caption: "移动 IP 概念模式（依据课件 pp.36–37 主题重绘）：CN→HA 正常路由；HA 隧道（虚线）→ CoA 出口；MN 发出的包走标准路由。", params: { w: 660, h: 280, nodes: [
          { id: "cn", x: 80, y: 70, label: "CN 对端", type: "host" },
          { id: "ha", x: 300, y: 70, label: "HA 家乡代理", type: "router" },
          { id: "fa", x: 520, y: 200, label: "FA 外地代理", type: "router" },
          { id: "mn", x: 610, y: 110, label: "MN", type: "host", sub: "HoA 固定 / CoA 可变" },
        ], edges: [
          { a: "cn", b: "ha", label: "正常路由" },
          { a: "ha", b: "fa", label: "隧道封装", dash: true },
          { a: "fa", b: "mn", label: "拆封交付" },
        ] } },
        { t: "p", text: "**转交地址两类**（pp.33）：**共享式 CoA**=外地代理转交地址（FA 的 IP），FA 是隧道终点，再拆封交付 MN；**专用 CoA**=配置转交地址（Co-located CoA），MN 自己获得的外地前缀新地址，MN 自身是隧道终点。隧道（pp.31–32）：一个数据报封装在另一个数据报的**有效载荷**中传送，途经节点只看到外层报头（IPsrc=隧道入口、IPdst=隧道出口），内层报头保持原始发送者与最终目的地。" },
        { t: "note", kind: "myth", title: "辨析：代理“是主机还是路由器”？", text: "课件 pp.34 的思辨值得保留：按功能定义（转发/截获/代答），HA 与 FA 扮演**路由器**角色；但它们也可以实现在计算机上、“看上去更像主机”。移动 IP 的实体是按**角色**而非按盒子划分的——这是理解 FA 可由 MN 自己担任（pp.42、53）的关键。" },
      ],
      sources: [
        { name: "RFC 5944", url: "https://www.rfc-editor.org/info/rfc5944", note: "Mobile IPv4 现行修订（取代 RFC 3344）" },
        { name: "RFC 2002", url: "https://www.rfc-editor.org/info/rfc2002", note: "Mobile IP 原始协议文档（经 3220→3344→5944 链取代，现行为 RFC 5944）" },
        { name: "RFC 2003", url: "https://www.rfc-editor.org/info/rfc2003", note: "IP-in-IP 封装（隧道基础）" },
      ],
      glossary: [
        { term: "家乡地址 HoA", en: "home address", def: "MN 的永久标识地址；家乡链路上的“名义位置”。" },
        { term: "转交地址 CoA", en: "care-of address", def: "MN 在外地时的临时路由地址；隧道出口。" },
        { term: "家乡代理 HA", en: "home agent", def: "家乡链路上截获发往 MN 的包并隧道代转的角色。" },
        { term: "外地代理 FA", en: "foreign agent", def: "外地链路上为 MN 提供接入、注册中转与隧道终点的角色。" },
      ],
    },
    {
      id: "s3", title: "代理发现与注册", pages: [37, 56],
      summary: "ICMP 代理通告/请求发现位置与代理；注册把 CoA 报给 HA；回家乡要注销；注册还可多 CoA 并行。",
      blocks: [
        { t: "p", text: "**代理发现**（pp.38、43）：HA/FA **周期性广播代理通告（agent advertisement）**，由 **ICMP 报文承载**；MN 据此确定接入点/链路、检测是否换了接入点、在外地时获得 CoA；MN 也可主动发**代理请求（agent solicitation）**，代理以通告回应。ICMP 路由器通告的 **Code 0**=发送者兼备 FA+路由器能力、**Code 16**=仅作 FA（pp.45；RFC 1256/3220 口径）。" },
        { t: "list", items: [
          "**封装细节**（pp.48）：通告经 IP 数据报发送，源地址=发出接口 IP，目的=**224.0.0.1**（组播，路由器支持组播时）或 **255.255.255.255**，**TTL=1**（不许跨路由），Protocol=ICMP。",
          "**请求退避**（pp.47、50）：MN 连续三次请求无通告，按**二进制指数后退**延迟再发；MN 必须限制 solicitation 发送速率。",
          "**判断在不在家**（pp.44）：比较通告消息的源地址前缀与 MN 永久地址前缀——相同=家乡链路，不同=外地。",
          "**检测移动**（pp.44、51）：是否按时收到同一代理的通告（lifetime 内没收到=失去连接）；通告的网络前缀改变=换了接入点；收到**另一个代理**的通告立即尝试新代理；收到**自己 HA** 的通告=回到家乡，应注销；注册 FA 的通告序号回绕（第二值<第一值且在 0–255 内）应重新注册。",
          "**R 位规则**（pp.50）：收到要求注册的通告（R 位置位）时，即使 MN 已有可配置 CoA，也必须向 FA 注册。",
        ] },
        { t: "p", text: "**注册**（pp.52–56）：目的=使 MN 获得 FA 转交服务、使 **HA 知道 MN 当前 CoA**、使将过期的注册重新生效、注销回家乡的 MN。注册消息由 **UDP 承载**（pp.39）。三条路径：① 用共享式 CoA 时**经 FA** 转发注册请求到 HA（pp.54）；② 用专用 CoA 时**直接**向 HA 注册（pp.55）；③ 回到家乡网络必须**在家乡链路注销**移动绑定（pp.56）。扩展能力（pp.52）：可同时注册**多个 CoA**（HA 隧道送往每个）、注销一个 CoA 保留其余、在不知道 HA 时通过注册获得可能的 HA 地址。" },
        { t: "steps", items: [
          { t: "串一遍", d: "MN 接入外地链路 → 收/请求代理通告获得 CoA → 向 FA 请求服务并向 HA 报告新 CoA（注册，UDP）→ HA 建立绑定并开始隧道代转 → 注册带 lifetime，到期前需刷新 → 回家乡注销。" },
        ] },
        { t: "fig", kit: "aseq", caption: "代理发现与注册时序动画（含失败分支，课件 pp.38–56 的动画版）：通告/请求→获得 CoA→注册三路径→隧道代转；红色虚线为失败分支。", params: { w: 680, rowH: 40, actors: [ { id: "MN", label: "MN 移动节点" }, { id: "FA", label: "FA 外地代理" }, { id: "HA", label: "HA 家乡代理" } ], msgs: [
          { a: "FA", b: "MN", label: "代理通告（ICMP，TTL=1）", step: 1, cap: "步骤 1：FA/HA 周期广播代理通告（ICMP 承载、TTL=1、组播 224.0.0.1 或广播）；MN 据此判断“在不在家”并获知代理。" },
          { a: "MN", b: "FA", label: "代理请求（漏收通告时）", step: 2, dash: true, cap: "失败/恢复分支：MN 未按时收到通告 → 发代理请求；连续三次无回应按指数退避重试（pp.47、50）。" },
          { a: "FA", b: "MN", label: "通告（应答请求）", step: 3, cap: "MN 获得 CoA（共享式=FA 地址，或专用式=同前缀新地址）。" },
          { a: "MN", b: "FA", label: "注册请求（CoA + lifetime）", step: 4, cap: "注册①：MN 向 FA 发注册请求，请求服务并告知将向 HA 报告的 CoA。" },
          { a: "FA", b: "HA", label: "转发注册", step: 5, cap: "注册②：FA 代转注册到 HA（共享式 CoA 路径）；专用式 CoA 时 MN 直连 HA（pp.54–55）。" },
          { a: "HA", b: "FA", label: "注册应答（接受 + lifetime）", step: 6, cap: "HA 建立绑定 <MN↔CoA>，有效期 lifetime；回注册应答。" },
          { a: "HA", b: "MN", label: "注册应答经 FA 回送", step: 7, cap: "应答回送 MN；绑定生效——此后发往 HoA 的包被 HA 截获并隧道送 CoA。" },
          { a: "HA", b: "MN", label: "分支：拒绝（如认证失败）→ 重试/退避", step: 8, dash: true, color: "#b42318", cap: "失败分支：注册可被拒绝；MN 按退避重试；超时则保持旧绑定直至 lifetime 过期（回家乡需显式注销，pp.56）。" },
          { a: "HA", b: "MN", label: "绑定生效：隧道代转发往 HoA 的包", step: 9, color: "#b07d1a", cap: "隧道代转开始：CN→HA 正常路由，HA 封装送 CoA；MN 上行仍走标准路由（三角路由，见 s5）。" },
        ] } },
        { t: "note", kind: "tip", title: "预测并验证", text: "先预测：MN 回到家乡网络后**忘记注销**，会发生什么？——HA 的绑定在 lifetime 内仍指向旧 CoA，发往 HoA 的包继续被隧道“送回家乡旧地址”或丢失，直到 lifetime 过期或 MN 重新注册/注销（pp.52、56）。推论：注册必须带 lifetime 且回家乡要显式注销——这是“位置信息会过期”的必然设计。" },
      ],
      sources: [
        { name: "RFC 5944", url: "https://www.rfc-editor.org/info/rfc5944", note: "代理发现与注册的现行规范（含 ICMP 承载与退避规则）" },
        { name: "RFC 1256", url: "https://www.rfc-editor.org/info/rfc1256", note: "ICMP 路由器发现（通告/请求的基础）" },
      ],
      glossary: [
        { term: "代理通告", en: "agent advertisement", def: "HA/FA 周期广播的 ICMP 消息：宣告存在、链路前缀与能力位。" },
        { term: "注册", en: "registration", def: "MN（经 FA 或直接）向 HA 绑定 CoA 的 UDP 过程，带 lifetime。" },
        { term: "注销", en: "registration revocation", def: "回家乡时撤销移动绑定的注册动作。" },
      ],
    },
    {
      id: "s4", title: "隧道转发与三种封装", pages: [57, 67],
      summary: "HA 截获→封装→隧道→CoA 拆封交付；MN 发包走标准路由；IP-in-IP 强制、最小封装省字节、GRE 通用。",
      blocks: [
        { t: "steps", items: [
          { t: "① 正常路由到家乡", d: "CN 发往 MN 家乡地址的报文按正常 IP 路由送达家乡网络（pp.59–60）。" },
          { t: "② HA 截获", d: "HA 截获家乡网络上目的为 MN 的数据报（代理 ARP 等手段使它“代收”）。" },
          { t: "③ 封装+隧道", d: "HA 把整个原始数据报放进新的外层 IP 报（外层目的=CoA），隧道转发（pp.58–59）。" },
          { t: "④ 出口拆封", d: "在 CoA 终点（FA 或 MN 自身）拆封，取出原始数据报递交 MN（pp.59–60）。" },
          { t: "⑤ 反向", d: "**MN 发出的数据报采用标准 IP 路由**，不经隧道（pp.60）；可选**逆向隧道**：FA 把 MN 的包封装送 HA、由 HA 拆封路由到 CN（pp.62）——用于隐藏外地拓扑/策略出网。" },
        ] },
        { t: "p", text: "**封装要求**（pp.58）：HA 与 FA 必须支持 **IP-in-IP** 隧道；使用 Co-located CoA 的 MN 必须能收 IP-in-IP 封装；**最小封装**与**通用路由封装 GRE** 是可选择支持的替代。" },
        { t: "table", caption: "三种封装（整理自课件 pp.63–67）", head: ["封装", "RFC", "要点"], rows: [
          ["IP-in-IP", "RFC 2003", "协议强制：整个 IPv4 分组放入另一 IPv4 分组的有效负载；外层协议号 4"],
          ["最小封装", "RFC 2004", "省字节：去掉内外报头冗余；新 IP 头 Protocol=**55**；最小报头带 S 位（隧道入口非原始源时 S=1、DA 拷贝原 DA，否则 S=0、DA 空）；Lifetime 规则：入口即源则不变、否则减 1"],
          ["GRE", "RFC 1701 族", "通用路由封装：任意网络层协议可封装任意其它网络层协议；移动场景为可选"],
        ] },
        { t: "anim", caption: "隧道封装/解封装动画：HA 处给原始报文套上外层报头；中间节点只看见外层报头；在 CoA 出口拆封交付（课件 pp.31–32、58–60 的动画版）。", html: `<svg viewBox="0 0 640 250" width="640" height="250" role="img" xmlns="http://www.w3.org/2000/svg">
<rect x="16" y="34" width="180" height="130" rx="8" data-rv="1" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>
<text data-rv="1" x="106" y="22" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--ink-strong)">在 HA：封装</text>
<g data-rv="1"><rect x="36" y="70" width="140" height="60" rx="5" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.6"/><text x="106" y="90" text-anchor="middle" style="font-size:10.5px;fill:var(--accent-deep)">外层 IP 报头</text><text x="106" y="104" text-anchor="middle" style="font-family:var(--mono);font-size:9.5px;fill:var(--accent-deep)">src=HA dst=CoA</text><rect x="52" y="110" width="108" height="24" rx="4" style="fill:var(--surface);stroke:var(--ink-strong)"/><text x="106" y="126" text-anchor="middle" style="font-size:9.5px;fill:var(--ink-strong)">原始报文 S→MN</text></g>
<rect x="230" y="34" width="180" height="130" rx="8" data-rv="2" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>
<text data-rv="2" x="320" y="22" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--ink-strong)">传输中：只见外层</text>
<g data-rv="2"><rect x="250" y="70" width="140" height="60" rx="5" style="fill:var(--accent-soft);stroke:var(--accent);stroke-width:1.6"/><text x="320" y="96" text-anchor="middle" style="font-size:10.5px;fill:var(--accent-deep)">外层 IP 报头</text><text x="320" y="112" text-anchor="middle" style="font-family:var(--mono);font-size:9.5px;fill:var(--accent-deep)">src=HA dst=CoA</text><text x="320" y="152" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">中间路由器只按外层报头做普通路由</text></g>
<rect x="444" y="34" width="180" height="130" rx="8" data-rv="3" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>
<text data-rv="3" x="534" y="22" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--ink-strong)">在 CoA：拆封交付</text>
<g data-rv="3"><rect x="464" y="70" width="140" height="60" rx="5" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/><text x="534" y="94" text-anchor="middle" style="font-size:10.5px;fill:var(--ink-strong)">原始报文 S→MN</text><text x="534" y="110" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">外层报头已剥除</text><text x="534" y="152" text-anchor="middle" style="font-size:9.5px;fill:var(--muted)">递交 MN；MN 发包走标准路由</text></g>
<circle data-rv="1" cx="106" cy="188" r="6" style="fill:var(--accent)"/><circle data-rv="2" cx="320" cy="188" r="6" style="fill:var(--accent)"/><circle data-rv="3" cx="534" cy="188" r="6" style="fill:var(--accent)"/>
<text data-rv="1" x="106" y="210" text-anchor="middle" style="font-size:10px;fill:var(--muted)">隧道入口</text><text data-rv="2" x="320" y="210" text-anchor="middle" style="font-size:10px;fill:var(--muted)">隧道内部</text><text data-rv="3" x="534" y="210" text-anchor="middle" style="font-size:10px;fill:var(--muted)">隧道出口</text>
<span data-cap="1" hidden>步骤 1：HA 给原始报文加上外层 IP 报头（src=HA、dst=CoA）——IP-in-IP 封装（强制支持；最小封装/GRE 为可选替代）。</span>
<span data-cap="2" hidden>步骤 2：途经路由器只看见外层报头、按普通路由转发，对内部报文一无所知——隧道对中间网络“不可见”。</span>
<span data-cap="3" hidden>步骤 3：在隧道出口（FA 或 MN 自身）剥除外层报头，原始报文递交 MN；MN 的回程报文走标准 IP 路由，不再经隧道。</span>
</svg>` },
        { t: "note", kind: "extra", title: "补充：RFC 族的现状", text: "课件引用的 2002/3220/3344 链已被 **RFC 5944（2010）** 整合修订（5944 取代 3344，3344 取代 3220，3220 取代 2002）；GRE 的 RFC 1701 为信息性历史文档，现行规范是 RFC 2784（核对见 notes/verify.md）。隧道思想本身不变：**用外层报头骗过中间网络，让内层报头保持端到端语义**。IPv6 移动性（RFC 6275）则用路由头+绑定更新替代了大部分代理发现，见 [第 7 章](#/ch7) 延伸与 verify 记录。" },
      ],
      sources: [
        { name: "RFC 2003", url: "https://www.rfc-editor.org/info/rfc2003", note: "IP-in-IP 封装" },
        { name: "RFC 2004", url: "https://www.rfc-editor.org/info/rfc2004", note: "最小封装（Protocol 55、S 位）" },
        { name: "RFC 2784", url: "https://www.rfc-editor.org/info/rfc2784", note: "GRE 现行文档" },
        { name: "RFC 5944", url: "https://www.rfc-editor.org/info/rfc5944", note: "Mobile IPv4 现行修订" },
      ],
      glossary: [
        { term: "IP-in-IP", en: "IP-in-IP encapsulation", def: "把一个 IP 分组整体放进另一个 IP 分组载荷的隧道封装。" },
        { term: "最小封装", en: "minimal encapsulation", def: "裁剪内外报头冗余以省字节的封装；协议号 55。" },
        { term: "逆向隧道", en: "reverse tunnel", def: "MN 上行包经 FA 封装送 HA 再出网的可选机制。" },
      ],
    },
    {
      id: "s5", title: "三角路由及其优化", pages: [68, 73],
      summary: "下行绕道 HA 形成三角；优点是绑定集中控制简单，代价是路径加长与 HA 瓶颈；binding cache 与平滑切换分别治路径与丢包。",
      blocks: [
        { t: "p", text: "**三角路由问题**（pp.68–69）：数据报 CN→HA（正常路由）→HA 隧道→CoA→拆封交付 MN；而 **MN 发出的数据报走标准 IP 路由直达 CN**。于是流量画出一个三角形：下行多绕一段家乡链路。" },
        { t: "fig", kit: "atopo", caption: "三角路由动画：下行经 HA 隧道绕道家乡、上行标准路由直达——两条方向画出三角形（课件 pp.68–69 的动画版）。", params: { w: 640, h: 260, nodes: [
          { id: "cn", x: 80, y: 60, label: "CN 对端", type: "host" },
          { id: "ha", x: 320, y: 60, label: "HA", type: "router" },
          { id: "mn", x: 560, y: 180, label: "MN（CoA）", type: "host" },
        ], edges: [
          { a: "cn", b: "ha" }, { a: "ha", b: "mn", dash: true },
        ], msgs: [
          { from: "cn", to: "ha", label: "下行①：按 HoA 正常路由", step: 1, cap: "下行①：CN 按 MN 的家乡地址发包，经正常路由送达家乡链路。" },
          { from: "ha", to: "mn", label: "下行②：隧道封装送 CoA", step: 2, color: "#b07d1a", cap: "下行②：HA 截获并隧道封装送到 CoA——多绕一段家乡链路。" },
          { from: "mn", to: "cn", label: "上行：标准 IP 路由直达", step: 3, cap: "上行：MN 发出的包走标准路由直达 CN，不经隧道——下行绕道、上行直达，流量画出三角形。HA 因此成为瓶颈与单点。" },
        ] } },
        { t: "table", caption: "三角路由的优缺点（课件 pp.70）", head: ["优点", "缺点"], rows: [
          ["控制简单；交换的控制报文有限；地址绑定信息高度一致；特定主机的绑定信息存放在一个地方",
           "HA 是每个报文的固定重定向点，即使源与目的间存在更短路径；路径加长增加端到端延迟；连接 HA 的链路易超载；HA 成为瓶颈"],
        ] },
        { t: "steps", items: [
          { t: "路由优化（pp.71）", d: "CN 从 HA 获知 MN 位置，在本地缓存 **binding cache**（绑定缓存），缓存绑定在授权 lifetime 后失效；此后 **CN 可直接隧道数据报给 MN 的 CoA**，下行不再绕家乡——三角形被“压扁”。代价：绑定信息分散到多个 CN、失效管理变复杂。" },
          { t: "平滑切换（pp.72–73）", d: "基本协议缺陷：MN 移到新网络向**新 FA** 注册时**不通知老 FA**，隧道到老 CoA 的在途数据报可能丢失，只能靠高层重发；老 FA 的 visitor list 条目靠生存期过期删除。**改进**：MN 注册时请求新 FA 通知老 FA——新 FA 发 **binding update** 消息给老 FA 并请求确认；老 FA 删除访问表对应条目、创建新 binding cache，**老 FA 临时充当转发点**，把发往老 CoA 的包转交新位置——在途数据报不再丢。" },
        ] },
        { t: "note", kind: "myth", title: "误区：移动 IP = VPN 隧道", text: "两者都用封装，但目的不同：移动 IP 的隧道是为了**把包送到“人”当前所在的链路**（身份/位置分离的代偿）；VPN 隧道是为了**穿越不信任网络建立私密通道**。移动 IP 的三角形与瓶颈（pp.70）恰恰说明它不是为性能设计的——现代实践里主机移动更多靠链路层切换+应用层会话恢复（如 QUIC 连接迁移，[第 2 章](#/ch2) s10）或 Mobile IPv6 的绑定更新。" },
        { t: "note", kind: "extra", title: "补充：Mobile IPv4 与 IPv6 的差异（任务主线要求）", text: "Mobile IPv4（RFC 5944）依赖代理发现+注册+IP-in-IP 隧道；**Mobile IPv6（RFC 6275，取代 3775）** 利用 IPv6 内建能力：MN 用**路由优化**直接收发包（绑定更新报文通知对端与家乡代理，不再强制经 HA 隧道代转）、**双向隧道**仅用于未优化路径、钩子函数在家乡代理处截获。差异根源：IPv6 有扩展首部/目的选项等内建机制，且地址配置（SLAAC）更动态。详见第 7 章过渡机制的对照。" },
      ],
      sources: [
        { name: "RFC 5944", url: "https://www.rfc-editor.org/info/rfc5944", note: "Mobile IPv4 现行规范（含路由优化与封装要求）" },
        { name: "RFC 6275", url: "https://www.rfc-editor.org/info/rfc6275", note: "Mobile IPv6（取代 RFC 3775）" },
      ],
      glossary: [
        { term: "三角路由", en: "triangular routing", def: "下行经 HA 隧道、下行直达造成的路径三角形；移动 IPv4 的固有代价。" },
        { term: "binding cache", en: "binding cache", def: "CN 侧缓存的 MN 绑定（CoA+lifetime），用于路由优化。" },
        { term: "binding update", en: "binding update", def: "平滑切换中新 FA 通知老 FA 的消息；也是 Mobile IPv6 的核心报文。" },
      ],
    },
  ],
  quiz: [
    { id: "ch5-q1", type: "single", question: "关于两类转交地址，正确的是？", options: [
      "共享式 CoA 是外地代理的 IP，FA 是隧道终点；专用 CoA 由 MN 获得、与所访网络同前缀，MN 自身是隧道终点",
      "两类 CoA 都必须由家乡代理分配",
      "专用 CoA 的隧道终点是外地代理",
      "共享式 CoA 要求 MN 支持 IP-in-IP 拆封，专用式不要求",
    ], answer: [0],
      explain: [
        "正确：pp.33 原文定义——共享式=FA 地址、FA 为隧道终点；专用（配置）CoA=外地前缀新地址、MN 为隧道终点。",
        "错误：CoA 来自外地链路（FA 或地址配置机制），不是 HA 分配。",
        "错误：专用 CoA 时 MN 自己是终点。",
        "错误：用 Co-located CoA 的 MN **必须**能收 IP-in-IP 封装（pp.58），要求恰好相反。",
      ],
      analysis: "记法：隧道“终点是谁”决定类型——FA 终点=共享式；MN 终点=专用式。",
      pages: [33, 58] },
    { id: "ch5-q2", type: "single", question: "代理通告（agent advertisement）消息如何承载与发送？", options: [
      "UDP 单播发给 MN 的家乡地址",
      "ICMP 承载，目的地址 224.0.0.1（组播）或 255.255.255.255（广播），TTL=1",
      "TCP 单播发给 FA 的 179 端口",
      "直接封装在 IP 数据报载荷中，协议号 55",
    ], answer: [1],
      explain: [
        "错误：通告是链路本地广播/组播，不跨路由（TTL=1 也证明了这点）。",
        "正确：pp.38、48——ICMP 承载；目的 224.0.0.1 或全系统广播；TTL=1；源=发出接口 IP。",
        "错误：179 是 BGP 端口（第 3 章）。",
        "错误：协议号 55 是最小封装（s4）。",
      ],
      analysis: "TTL=1 + 组播目的 = “只在本链路喊话”，与代理发现的作用域（本地链路）一致。",
      pages: [38, 45, 48] },
    { id: "ch5-q3", type: "multi", question: "三角路由的缺点包括？（多选）", options: [
      "HA 是每个报文的固定重定向点，成为瓶颈",
      "路径加长、端到端延迟增加",
      "连接 HA 的网络链路容易超载",
      "MN 发出的数据报也被强制走隧道",
    ], answer: [0, 1, 2],
      explain: [
        "正确：pp.70 缺点第一条。",
        "正确：pp.70 缺点第二条。",
        "正确：pp.70 缺点第三条。",
        "错误：pp.60/69——MN 发出的数据报采用**标准 IP 路由**，不经隧道（逆向隧道是可选机制，pp.62）。",
      ],
      analysis: "三角的“不对称”正是考点：下行绕 HA、下行直达。上行不走隧道是默认行为。",
      pages: [60, 62, 69, 70] },
    { id: "ch5-q4", type: "single", question: "【应用题】MN 从外地网络 A（FA1）移动到外地网络 B（FA2），向新 FA 注册后，仍有发往老 CoA 的在途数据报。基本 Mobile IP 与平滑切换机制的处置分别是什么？", options: [
      "基本协议：这些包丢失，靠高层重发；平滑切换：新 FA 发 binding update 通知老 FA，老 FA 建 binding cache 临时转发",
      "基本协议：HA 自动改隧道到老 CoA；平滑切换：MN  periodic 广播新位置",
      "两者都会丢失，无改进机制",
      "基本协议：老 FA 立即删除条目并回退 ICMP；平滑切换：CN 重新 DNS 解析",
    ], answer: [0],
      explain: [
        "正确：pp.72–73 原文——基本协议不通知老 FA、在途包可能丢失只能高层重发；平滑切换用 binding update+老 FA 转发点补救。",
        "错误：HA 绑定的是注册 CoA，不会“自动改”；MN 也不广播位置。",
        "错误：有改进机制（binding update）。",
        "错误：老 FA 条目靠生存期过期或 binding update 清理；DNS 与此无关（s1 已论证 DDNS 不行）。",
      ],
      analysis: "切换丢包是“移动性×可靠性”的接缝问题；QUIC 连接迁移（第 2 章 s10）是应用层的另一条路。",
      pages: [72, 73] },
    { id: "ch5-q5", type: "judge", question: "判断：移动节点 MN 发出的数据报默认也经过家乡代理的隧道。", options: ["正确", "错误"], answer: [1],
      explain: [
        "错误选项：若上行也经 HA，三角路由的“下行绕道”说法就不成立。",
        "正确：pp.60——MN 发出的数据报采用标准 IP 路由；逆向隧道（FA→HA）是可选机制（pp.62）。",
      ],
      analysis: "上行直走、下行绕 HA = 三角形。路由优化（binding cache）消除的是下行绕道。",
      pages: [60, 62, 69] },
    { id: "ch5-q6", type: "single", question: "最小封装（minimal encapsulation）的新 IP 头中 Protocol 字段取值与 S 位含义是？", options: [
      "Protocol=4；S=1 表示隧道入口就是原始源",
      "Protocol=55；隧道入口不是原始源时 S=1 且最小报头 DA 拷贝原 DA，否则 S=0、DA 空",
      "Protocol=47；S 表示是否加密",
      "Protocol=55；S 表示分组是否分片",
    ], answer: [1],
      explain: [
        "4 是 IP-in-IP 的协议号；S 位含义也错。",
        "正确：pp.66——新 IP 头 Protocol=55；S=1 当隧道入口不是原始 IP 源（此时最小报头 DA 拷贝原 DA），否则 S=0、DA 空。",
        "47 是 GRE 的协议号；S 与加密无关。",
        "S 与分片无关（分片是片偏移/标志位的事，第 2 章 s3）。",
      ],
      analysis: "最小封装靠“省冗余+协议号 55”减少隧道开销；GRE（47）走通用路线。",
      pages: [64, 65, 66, 67] },
  ],
  labs: [],
};
