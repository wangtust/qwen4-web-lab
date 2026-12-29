/* ch7.js — 第7章 IPv6 技术（依据 第7章 IPv6技术.ppt，pp.1–148；pp.125–132 为无文字页，s7 已依 RFC 5214/3056/4213 补「补充」标注的实例演算与示意图） */
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch7 = {
  id: "ch7", num: 7,
  title: "IPv6 技术",
  sourceFile: "第7章 IPv6技术.ppt",
  pageRange: [1, 148],
  tagline: "128 位地址与规范写法、固定 40 字节基本首部+扩展首部、邻居发现与 SLAAC、以及从孤岛到双栈的过渡地图。",
  objectives: [
    "解释 IPv6 动机：地址空间、首部简化、内置安全、QoS、移动性与编址层次（课件 pp.2–9）",
    "熟练书写/压缩 IPv6 地址并说出 RFC 5952 规范要点（课件 pp.11–17；实验联动）",
    "区分单播/组播/任播与特殊前缀（::1、FE80::/10、FF00::/8、2000::/3 等），知道哪些类型已过时（课件 pp.19–37）",
    "复述 SLAAC（RS/RA+EUI-64）、DAD 与 DHCPv6 三种配置路径（课件 pp.39–50）",
    "读懂基本首部字段、扩展首部顺序与路由首部转发流程、ICMPv6 与 PMTU（课件 pp.51–64）",
    "用邻居发现（NS/NA、状态机、RS/RA、重定向）解释 IPv6 转发（课件 pp.65–97）",
    "绘制过渡技术地图：双栈/隧道/翻译及其现状（课件 pp.98–148）",
  ],
  caseStage: {
    title: "新地址空间：双栈的另一半",
    text: "你的访问目的地可能只听得懂 IPv6：128 位地址、40 字节固定首部、邻居发现替代 ARP、SLAAC 自动配置（s2–s6）；而你的网络与它之间，可能正隔着一条 6to4 或 GRE 隧道，或一台双栈网关（s7）。",
  },
  sections: [
    {
      id: "s1", title: "为什么是 IPv6：地址与架构的双重账单", pages: [2, 9],
      summary: "NAT/CIDR/VLSM 只延缓了耗尽且破坏端到端；IPv6 以 128 位地址、层次编址与更简首部回应需求。",
      blocks: [
        { t: "p", text: "IPv4 取得了极大成功，但**地址资源紧张限制了进一步发展**（课件 pp.2）。缓解手段各有代价：NAT、CIDR、VLSM 大大减缓了耗尽速度，但 **NAT 破坏了 IP 的端到端模型**（pp.4）——中间人改写地址，端与端之间不再直接可达。加之新技术新设备（移动、物联、永远在线）都要地址（pp.3），根本解法是换协议。" },
        { t: "table", caption: "IPv6 相对 IPv4 的特点（整理自课件 pp.5–9）", head: ["特点", "要点"], rows: [
          ["巨大地址空间", "128 位 ≈ 3.4×10³⁸ 个（“地球上每一粒沙子都有一个 IP”）；IPv4 32 位 ≈ 42 亿；可给每个设备全球唯一地址（pp.6–7）"],
          ["编址层次等级", "注册机构→提供商→组织→站点→主机（pp.8），**便于路由聚合**"],
          ["地址自动配置", "路由器通告前缀+默认路由器，主机自生成接口 ID（pp.9，细节见 s4）"],
          ["更简洁的报文头部", "固定 40 字节、去掉校验和与分片字段（s5）"],
          ["内置安全性 / 更好 QoS / 更好移动性", "认证/加密扩展首部、流标签、移动性支持（pp.5 概览；扩展首部见 s5）"],
        ] },
        { t: "note", kind: "tip", title: "时间对照", text: "IPv6 规范演进：RFC 1883（1993 草案）→ RFC 2460（1998）→ **RFC 8200（2017，现行）**；地址架构 3513→4291；ND 2461→4861（4191 更新）；SLAAC 2462→4862；ICMPv6 2463→4443。课件多处仍按 RFC 2460 口径叙述（如 Traffic Class 未定义值），阅读时以现行 RFC 为准（核对见 notes/verify.md）。" },
      ],
      sources: [
        { name: "RFC 8200", url: "https://www.rfc-editor.org/info/rfc8200", note: "IPv6 规范现行文本（取代 RFC 2460）" },
        { name: "RFC 4291", url: "https://www.rfc-editor.org/info/rfc4291", note: "IPv6 地址架构（取代 RFC 3513）" },
      ],
      glossary: [
        { term: "端到端模型", en: "end-to-end principle", def: "任意端系统应可直接互达；NAT 等中间改写违背之（pp.4）。" },
        { term: "路由聚合", en: "route aggregation", def: "层次编址使上游只需一条前缀即可覆盖下游整块，抑制路由表增长。" },
      ],
    },
    {
      id: "s2", title: "地址表示与压缩：RFC 5952 规范写法", pages: [11, 17],
      summary: "8 组 16 位十六进制；去前导零、:: 压缩最长零段（只用一次）；前缀+接口标识的 /64 结构。",
      blocks: [
        { t: "p", text: "IPv4 用点分十进制（172.16.1.1）；IPv6 用**十六进制 8 组、冒号分隔**：如 2001:0410:0000:0001:0000:0000:0000:45ff（课件 pp.11–14，含二进制↔十六进制对照）。压缩两条规则（pp.12–13）：**每组去前导零**；**连续全零组用 :: 压缩，且一个地址中 :: 只能出现一次**（2001:0410::0001::45ff 是错误压缩）。两种压缩可叠加：2001:0410:0:1:0:0:0:45ff → **2001:410:0:1::45ff**。同一地址可有多种合法表示（pp.15），但**规范写法**（RFC 5952）要求：前导零必须省略、:: 用于最长零段且仅一次、单个 0 组不压缩、并列取最左、字母小写——本站 IPv6 实验即按此实现。" },
        { t: "p", text: "**前缀 + 接口标识**（pp.16–17）：IPv6 地址 = 前缀（相当于 IPv4 网络 ID，长度以 /xx 表示）+ 接口标识（相当于主机 ID，通常 64 位）。例：2001:da8:207::8207/64。前缀部分或为固定值、或为路由/子网标识（pp.17 以站点本地地址为例画出 10+38+16+64 的位段）。" },
        { t: "lab", id: "ipv6addr", note: "逐步演算压缩/展开：去前导零→找最长零段→::替换→并列取最左；含嵌入 IPv4 的混合写法与非法输入校验（依据 RFC 5952/4291）。" },
      ],
      sources: [
        { name: "RFC 5952", url: "https://www.rfc-editor.org/info/rfc5952", note: "IPv6 文本表示规范（更新 RFC 4291）" },
        { name: "RFC 4291", url: "https://www.rfc-editor.org/info/rfc4291", note: "地址格式与 :: 语义" },
      ],
      glossary: [
        { term: "接口标识", en: "interface identifier", def: "地址低 64 位（EUI-64 或随机/隐私扩展生成），标识接口。" },
        { term: "前缀长度", en: "prefix length", def: "/xx 写法：前缀比特数，如 /64。" },
      ],
    },
    {
      id: "s3", title: "地址类型：单播、组播、任播与特殊前缀", pages: [19, 37],
      summary: "IPv6 无广播；单播分全球/链路本地/（过时：站点本地）；FF00::/8 组播带范围字段；任播=最近一个接口。",
      blocks: [
        { t: "table", caption: "三类地址语义（课件 pp.20）", head: ["类型", "标识", "投递语义"], rows: [
          ["单播 Unicast", "一个接口", "送到被标识的那一个接口"],
          ["组播 Multicast", "多个接口（一组）", "送到被标识的**所有**接口"],
          ["任播 Anycast", "多个接口（一组）", "送到**最近的一个**被标识接口（“最近”由路由协议定义）"],
        ] },
        { t: "p", text: "**IPv6 没有定义广播地址**（pp.20）——广播的功能由组播承担（如 FF02::1 所有节点）。特殊前缀速查（整理自课件 pp.19、23、25、30、34）：" },
        { t: "table", caption: "关键前缀（含现状标注）", mono: true, head: ["前缀/地址", "含义", "现状"], rows: [
          ["::/128", "未指定地址", "有效（DAD 前临时使用等场景）"],
          ["::1/128", "环回", "有效"],
          ["2000::/3", "可聚合全球单播（前 3 位固定 001）", "有效；首批 2001::/64、2002::/64（6to4）保留段见 pp.24"],
          ["FE80::/10（实配 /64）", "链路本地：仅同一链路内使用", "有效；ND/路由通告的源地址基础"],
          ["FEC0::/10（/48）", "站点本地：类 IPv4 私有地址", "**已废弃**：RFC 3879 废弃站点本地，替代为唯一本地地址 fc00::/7（RFC 4193）"],
          ["FF00::/8", "组播", "有效"],
          ["::ffff:w.x.y.z", "IPv4 映射地址", "有效（双栈兼容表示）"],
          ["::w.x.y.z（前 96 位 0）", "IPv4 兼容地址", "**已废弃**（自动隧道曾依赖它；现行架构不再推荐，见 RFC 4291）"],
        ] },
        { t: "p", text: "**可聚合全球单播**结构（pp.23）：提供商 48 位 + 站点 16 位 + 接口 64 位的层次（2001:0410:0110:0002::/… 例），类似 CIDR 分级、利于聚合（pp.22）。**链路本地 FE80::/64**（pp.25）：接口 ID 在后 64 位，仅同链路节点间可用——它是 ND、RA/RS 的源地址载体。" },
        { t: "h3", text: "EUI-64：从 MAC 生成接口 ID（课件 pp.26–29）" },
        { t: "steps", items: [
          { t: "① 取 48 位 MAC", d: "例：00-D0-F8-00-AB-CD。" },
          { t: "② 中间插入 FF FE", d: "00-D0-F8-00-00-AB-CD → 00D0:F8**FFFE**:00ABCD 的前身：00D0:F8 00 00 AB CD → 插 fffe 得 00D0:F8FF:FE00:ABCD 的前半。" },
          { t: "③ 第 7 位置 1（U/L 位取反）", d: "首字节 00 → 02：得 EUI-64 = **02D0:F8FF:FE00:ABCD**。" },
          { t: "④ 拼装", d: "FE80::02D0:F8FF:FE00:ABCD（pp.29 例；pp.28 另给 00-0b-0a-2d-51 → 0200:0bff:fe0a:2d51）。MAC 的唯一性保证接口 ID 唯一；设备自动生成、无需人为干预（pp.26）。" },
        ] },
        { t: "p", text: "**组播地址格式**（pp.33）：最高 8 位全 1；其后 4 位标志（flgs）、4 位**范围（scope）**、112 位组 ID。标志第 4 位=1 表示临时（非 IANA 永久分配）组地址；范围字段取值：1 节点本地、2 链路本地、5 站点本地、8 组织本地、E 全球。**特殊组播**（pp.34）：FF01::1 节点本地所有节点、FF02::1 链路本地所有节点、FF01::2 / FF02::2 / FF05::2 各级所有路由器、**FF02::1:FFXX:XXXX Solicited-Node 组播**（前 104 位固定，后 24 位取接口 ID 低 24 位，即 MAC 低 24 位）——用于 DAD 与地址解析（s4、s6）。" },
        { t: "p", text: "**任播**（pp.35–36）：从**单播地址空间**分配、使用单播的任何格式；**仅用作目的地址、且仅分配给路由器**；适合 One-to-One-of-Many（“谁是网关？离我最近的我来答”）。IPv6 地址分类总结（pp.37）：单播=全球/站点本地(过时)/链路本地；组播=FF 开头；任播=与单播同空间。" },
        { t: "note", kind: "myth", title: "误区：FE80:: 链路本地地址“哪儿都能用”", text: "链路本地地址**只在同一链路**内有意义（pp.25）：路由器的 RA、主机的 RS/NS 都以它为源。跨链路通信必须用全球单播（或隧道/翻译后的地址）。把 FE80 地址写进跨网路由配置是常见事故。" },
      ],
      sources: [
        { name: "RFC 4291", url: "https://www.rfc-editor.org/info/rfc4291", note: "地址类型与前缀的现行定义" },
        { name: "RFC 3879", url: "https://www.rfc-editor.org/info/rfc3879", note: "废弃站点本地地址（PROPOSED STANDARD）" },
        { name: "RFC 4193", url: "https://www.rfc-editor.org/info/rfc4193", note: "唯一本地地址 fc00::/7（站点本地的替代）" },
        { name: "RFC 4291 §2（IPv4 兼容地址）", url: "https://www.rfc-editor.org/info/rfc4291", note: "IPv4 兼容地址已废弃的出处" },
      ],
      glossary: [
        { term: "EUI-64", en: "EUI-64", def: "由 48 位 MAC 插 fffe、翻转 U/L 位生成的 64 位接口标识。" },
        { term: "Solicited-Node 组播", en: "solicited-node multicast", def: "FF02::1:FF00:0/104 + 接口 ID 低 24 位；DAD 与邻居解析用。" },
        { term: "任播", en: "anycast", def: "一组接口共享一个地址，投递到路由意义上最近的一个。" },
        { term: "链路本地地址", en: "link-local address", def: "FE80::/10（配 /64）；仅链路内有效，ND 的基石。" },
      ],
    },
    {
      id: "s4", title: "地址配置：SLAAC、DAD 与 DHCPv6", pages: [39, 50],
      summary: "无状态自动配置=RA 给前缀+主机生成接口 ID；DAD 用 NS/NA 防冲突；有状态走 DHCPv6。",
      blocks: [
        { t: "p", text: "三种配置方式（课件 pp.39）：**手工配置**；**无状态地址自动配置（SLAAC）**；**有状态地址自动配置（DHCPv6）**。SLAAC 的动机（pp.40）：海量物体需要地址，让主机“几乎不需要任何配置”即可获得地址并通信。它还能顺带下发**路由器地址、跳数、MTU** 等参数（pp.42）。" },
        { t: "steps", items: [
          { t: "① RS / ② RA", d: "主机发 **Router Solicitation**（源=链路本地地址 FE80::…，目的=**FF02::2 所有路由器**，携带 Source Link-Layer Address 选项）；路由器回 **Router Advertisement**（目的=**FF02::1 所有节点**，或组播/单播应答），携带**前缀**与其它参数；路由器也会**伪定期**广播 RA 刷新信息（pp.43、86–89）。" },
          { t: "③ 组装地址", d: "前缀（RA 下发，如 2001:410::/64）+ 主机自生成接口 ID（EUI-64 或隐私扩展）→ 全球单播地址（pp.41、44）。" },
          { t: "④ DAD 重复地址检测", d: "新地址在配置给接口前是 **tentative（试验）地址**、暂不可用；主机向该地址对应的 **Solicited-Node 组播地址**发 **NS**（“有人用这个地址吗？”）；收到 **NA** 应答=冲突、放弃该地址；无人应答=正式可用（pp.46–48）。**任何地址都要做 DAD**（pp.46）。" },
          { t: "⑤ 有状态备选", d: "DHCPv6（pp.50：Server 多播 Solicitation、单播 Reply 等报文交互）负责地址与更多参数下发；现行规范 RFC 9915（INTERNET STANDARD，取代 8415；8415 又取代 3315）。SLAAC+DHCPv6 也可组合（RA 给前缀/标志、DHCPv6 给其它参数，M /O 标志控制，见 RFC 5175 对 RA 标志位的扩展）。" },
        ] },
        { t: "anim", caption: "新主机上线时序动画（含失败分支，课件 pp.43–49、65–90 的串接版）：链路本地→DAD→RS/RA→SLAAC 组装→DAD→默认路由→邻居解析→首包。", html: `<svg viewBox="0 0 640 360" width="640" height="360" role="img" xmlns="http://www.w3.org/2000/svg">
<rect x="90" y="10" width="100" height="28" rx="5" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="140" y="29" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">新主机</text>
<rect x="450" y="10" width="100" height="28" rx="5" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="500" y="29" text-anchor="middle" style="font-size:12px;font-weight:700;fill:var(--accent-deep)">路由器</text>
<line x1="140" y1="38" x2="140" y2="340" style="stroke:var(--line);stroke-width:1.4;stroke-dasharray:3 4"/><line x1="500" y1="38" x2="500" y2="340" style="stroke:var(--line);stroke-width:1.4;stroke-dasharray:3 4"/>
<g data-rv="1"><rect x="60" y="48" width="160" height="26" rx="4" style="fill:var(--surface);stroke:var(--ink-strong)"/><text x="140" y="66" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:var(--ink-strong)">生成 FE80::x（EUI-64）</text></g>
<g data-rv="2"><line x1="140" y1="92" x2="140" y2="92" style="stroke-width:0"/><text x="60" y="100" style="font-size:10.5px;fill:var(--ink)">DAD：NS→FF02::1:FFxx…（自问）</text><text x="60" y="116" style="font-size:10px;fill:#b42318">分支：收到 NA=冲突→换接口 ID 重试</text><text x="60" y="130" style="font-size:10px;fill:var(--muted)">无应答→链路本地可用</text></g>
<g data-rv="3"><line x1="140" y1="150" x2="496" y2="150" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#ra)"/><text x="320" y="144" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">RS → FF02::2（源=FE80::x）</text><text x="60" y="168" style="font-size:10px;fill:#b42318">分支：无 RA→指数退避重发 RS</text></g>
<g data-rv="4"><line x1="500" y1="188" x2="144" y2="188" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#ra)"/><text x="320" y="182" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">RA ←（前缀 2001:db8:1::/64，Lifetime&gt;0）</text></g>
<g data-rv="5"><rect x="60" y="204" width="160" height="26" rx="4" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="140" y="222" text-anchor="middle" style="font-family:var(--mono);font-size:10px;fill:var(--accent-deep)">组装 2001:db8:1::x/64</text><text x="240" y="222" style="font-size:10px;fill:#b42318">再做 DAD（分支同前）</text></g>
<g data-rv="6"><rect x="60" y="240" width="160" height="26" rx="4" style="fill:var(--surface);stroke:var(--ink-strong)"/><text x="140" y="258" text-anchor="middle" style="font-size:10px;fill:var(--ink-strong)">装默认路由（Lifetime）</text></g>
<g data-rv="7"><line x1="140" y1="284" x2="496" y2="284" style="stroke:var(--accent);stroke-width:1.8" marker-end="url(#ra)"/><text x="320" y="278" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:var(--accent-deep)">NS（网关的 solicited-node）→ NA</text><line x1="140" y1="312" x2="496" y2="312" style="stroke:#b07d1a;stroke-width:1.8" marker-end="url(#rg)"/><text x="320" y="330" text-anchor="middle" style="font-family:var(--mono);font-size:10.5px;fill:#8a6116">首包：数据 → 网关 MAC 成帧发出</text></g>
<defs><marker id="ra" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:var(--accent)"/></marker><marker id="rg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" style="fill:#b07d1a"/></marker></defs>
<span data-cap="1" hidden>步骤 1：主机刚接入、无全局地址：先生成链路本地 FE80::x（EUI-64 或隐私扩展）。</span>
<span data-cap="2" hidden>步骤 2：链路本地也要 DAD：NS 自问；收到 NA 即冲突→换接口 ID 重试；无应答才启用。</span>
<span data-cap="3" hidden>步骤 3：RS 组播到 FF02::2 主动求 RA（不等周期 RA）；无应答则指数退避重发——失败分支。</span>
<span data-cap="4" hidden>步骤 4：RA 携带前缀（2001:db8:1::/64）、Router Lifetime（>0 才愿做默认路由器）与 M/O 标志。</span>
<span data-cap="5" hidden>步骤 5：前缀+自生成接口 ID 组装全局地址；启用前再做一次 DAD。</span>
<span data-cap="6" hidden>步骤 6：按 RA 的 Lifetime 安装默认路由（下一跳=通告路由器）。</span>
<span data-cap="7" hidden>步骤 7：首包前用 ND 解析网关 MAC（NS→solicited-node 组播→NA 单播），成帧发出——至此主机"完全上线"。</span>
</svg>` },
        { t: "note", kind: "tip", title: "预测并验证", text: "先预测：若 RA 的 Router Lifetime≠0 但**没有 Prefix Option**，主机能得到什么？——只能得到默认路由器与链路本地连通性；**无法 SLAAC 全局地址** → 需无状态 DHCPv6（RA 的 M/O 标志或运维约定）、有状态 DHCPv6 或手工配置（pp.43–50 的组合逻辑）。再预测：DAD 检测到冲突后主机会怎样？——放弃该地址（不配置到接口），通常换接口 ID（隐私/随机扩展）或改用下一候选前缀重试（RFC 4862 §5、§6）。" },
        { t: "note", kind: "extra", title: "补充：隐私与随机接口 ID", text: "EUI-64 把 MAC 烧进地址，带来跟踪隐私问题；现代系统默认用**随机/隐私扩展接口 ID**（RFC 7217 等），临时地址还会定期变化。课件以 EUI-64 为主是教学口径；理解机制即可，部署认知要更新。" },
      ],
      sources: [
        { name: "RFC 4862", url: "https://www.rfc-editor.org/info/rfc4862", note: "SLAAC 现行规范（取代 RFC 2462）" },
        { name: "RFC 4861", url: "https://www.rfc-editor.org/info/rfc4861", note: "邻居发现（ND）现行规范（取代 RFC 2461；RFC 4191 更新）" },
        { name: "RFC 9915", url: "https://www.rfc-editor.org/info/rfc9915", note: "DHCPv6 现行规范（取代 RFC 8415）" },
        { name: "RFC 5175", url: "https://www.rfc-editor.org/info/rfc5175", note: "RA 标志位扩展（M/O 位语义）" },
      ],
      glossary: [
        { term: "SLAAC", en: "stateless address autoconfiguration", def: "RA 下发前缀+主机自生成接口 ID 的无状态配置。" },
        { term: "DAD", en: "duplicate address detection", def: "用 NS/NA 在启用前检测地址冲突。" },
        { term: "tentative 地址", en: "tentative address", def: "尚未通过 DAD 试验的地址，不可用于通信。" },
      ],
    },
    {
      id: "s5", title: "基本首部、扩展首部与 ICMPv6", pages: [51, 64],
      summary: "40 字节固定首部去校验和/分片/选项；六种扩展首部按序链接；路由首部逐跳换目的地址；ICMPv6 承担差错+发现+PMTU。",
      blocks: [
        { t: "fig", kit: "ipv6header", caption: "IPv6 基本首部（依据课件 pp.52、55 字段清单绘制；对照 IPv4 首部见第 2 章 s3）。" },
        { t: "table", caption: "字段与 IPv4 对照（整理自课件 pp.52–55）", head: ["IPv6 字段", "对应/差异", "说明"], rows: [
          ["Version（4 位）", "=6", "版本号"],
          ["Traffic Class（8 位）", "≈ IPv4 ToS/DSCP", "优先级/流量类别"],
          ["Flow Label（20 位）", "IPv4 无", "标识源-目的间的包序列，供中间路由器特殊处理（实时业务）；默认 0"],
          ["Payload Length（16 位）", "≈ 总长度但只计载荷", "含扩展头与上层 PDU；>65535 时置 0 并用 Jumbo Payload 逐跳选项"],
          ["Next Header（8 位）", "= IPv4 Protocol", "指向第一个扩展首部或上层协议；取值与 IPv4 协议号相同"],
          ["Hop Limit（8 位）", "= TTL", "每跳减 1，为 0 丢弃并回 ICMPv6 超时报文"],
          ["Source / Destination（各 128 位）", "地址加长", "有路由扩展首部时目的地址可能是列表中的下一个接口"],
        ] },
        { t: "p", text: "**与 IPv4 首部的不同点**（pp.53）：去掉**首部长度**（基本首部固定 40 字节、扩展首部自带长度）、**标识/标志/片偏移**（分片信息移入分片扩展首部）、**首部校验和**（差错检测交给链路层与上层）、**选项**（移入扩展首部）。目的：降低每跳处理成本——校验和每跳重算是 IPv4 的负担之一。" },
        { t: "p", text: "**扩展首部**（pp.56–58）：可选功能实现在基本首部与上层之间的扩展头中。六种主要扩展头与**推荐顺序**（pp.57）：逐跳选项 → 目的选项（中间目标）→ 路由 → 分片 → 认证 → 封装安全载荷 → 目的选项（最终目标）。协议号举例（pp.58）：0 逐跳选项、43 路由、44 分片、50 ESP、51 认证、59 无下一首部、60 目的选项、41 封装 IPv6、46 资源预留。**每个基本/扩展首部的 Next Header 标识紧跟其后的内容**，形成链表。" },
        { t: "steps", items: [
          { t: "路由首部转发流程（pp.60–61）", d: "源 S 发往 D，路由首部列出 I1、I2、I3（Segments Left=3）。**每一跳做同一动作**：把目的地址替换为地址列表中的下一个、Segments Left 减 1——I1 收到时目的=I2（SL=2）→ I2 收到时目的=I3（SL=1）→ I3 收到时目的=D（SL=0）。即“目的地址在中间节点被逐个改写”，实现源路由。" },
        ] },
        { t: "anim", caption: "路由首部转发动画：每一跳把目的地址改写为列表中的下一项、Segments Left 减 1（课件 pp.60–61 的动画版）。", html: `<svg viewBox="0 0 640 270" width="640" height="270" role="img" xmlns="http://www.w3.org/2000/svg">
<circle cx="70" cy="50" r="16" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/><text x="70" y="54" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--ink-strong)">S</text>
<circle cx="240" cy="50" r="16" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/><text x="240" y="54" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--ink-strong)">I1</text>
<circle cx="410" cy="50" r="16" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/><text x="410" y="54" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--ink-strong)">I2</text>
<circle cx="570" cy="50" r="16" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.6"/><text x="570" y="54" text-anchor="middle" style="font-size:11px;font-weight:700;fill:var(--ink-strong)">D</text>
<line x1="88" y1="50" x2="222" y2="50" style="stroke:var(--line);stroke-width:1.6"/><line x1="258" y1="50" x2="392" y2="50" style="stroke:var(--line);stroke-width:1.6"/><line x1="428" y1="50" x2="552" y2="50" style="stroke:var(--line);stroke-width:1.6"/>
<circle r="7" cx="70" cy="50" data-hop="1|170,0;2|340,0;3|500,0" style="fill:var(--accent)"/>
<rect x="120" y="100" width="400" height="96" rx="8" style="fill:var(--surface);stroke:var(--ink-strong);stroke-width:1.5"/>
<text x="140" y="122" style="font-size:12px;font-weight:700;fill:var(--ink-strong)">Routing Header（类型 43）</text>
<text x="140" y="142" style="font-family:var(--mono);font-size:11px;fill:var(--muted)">Address[1..3] = I2, I3, D</text>
<g data-rv="0"><text x="140" y="164" style="font-family:var(--mono);font-size:12px;font-weight:700;fill:var(--accent-deep)">Segments Left = 3　Destination Address = I1</text><text x="140" y="182" style="font-size:10px;fill:var(--muted)">刚离开 S：目的地址还是列表第一项</text></g>
<g data-rv="1" data-unrv="2"><text x="140" y="164" style="font-family:var(--mono);font-size:12px;font-weight:700;fill:var(--accent-deep)">Segments Left = 2　Destination Address = I2</text><text x="140" y="182" style="font-size:10px;fill:var(--muted)">I1 改写目的地址后继续转发</text></g>
<g data-rv="2" data-unrv="3"><text x="140" y="164" style="font-family:var(--mono);font-size:12px;font-weight:700;fill:var(--accent-deep)">Segments Left = 1　Destination Address = D</text><text x="140" y="182" style="font-size:10px;fill:var(--muted)">I2 再改写一次</text></g>
<g data-rv="3"><text x="140" y="164" style="font-family:var(--mono);font-size:12px;font-weight:700;fill:var(--accent-deep)">Segments Left = 0　Destination Address = D</text><text x="140" y="182" style="font-size:10px;fill:var(--muted)">到达最终目的站，路由首部不再被处理</text></g>
<span data-cap="1" hidden>步骤 1：I1 收到包：把目的地址改写为 Address[1]=I2、Segments Left 3→2，按普通路由转发。</span>
<span data-cap="2" hidden>步骤 2：I2 收到包：目的地址改写为 I3、SL 2→1——“目的地址在中间节点被逐个改写”即源路由。</span>
<span data-cap="3" hidden>步骤 3：I3 收到包：目的地址改写为 D、SL 1→0；D 为最终目的站，不再处理该扩展首部。</span>
</svg>` },
        { t: "p", text: "**ICMPv6**（pp.62）：两类报文——**差错**（目标不可达、数据包超长、超时、参数问题）与**信息**（回送请求/应答等）；ping 与 tracert 依旧可用。**PMTU 发现**（pp.63）：源发 MTU=1500 的报文，遇到 MTU=1400 的链路被路由器以 **ICMPv6 Packet Too Big（数据包超长）** 告知，源缩小报文重发，逐段探明路径最小 MTU——**IPv6 路由器不分片**，分片只由源做（分片扩展首部，pp.54、56），PMTU 发现因此比 IPv4 更关键。" },
        { t: "p", text: "**扩展首头的优势**（pp.64）：对照 IPv4 选项“影响路由器转发性能、很少使用”的缺点——IPv6 扩展首部在基本首部**外部**，中间路由器可以不处理（逐跳选项除外），对转发性能无负面影响，且易于通过新扩展首部做功能扩展。" },
        { t: "note", kind: "myth", title: "误区：IPv6 完全没有分片", text: "分片能力仍在，只是**位置变了**：中间路由器不分片（超出 MTU 回 Packet Too Big），**源节点**可用分片扩展首部自行分片（pp.53–56）。“IPv6 禁止分片”是错误表述；准确说法是“分片从网络核心移到了源端”。" },
      ],
      sources: [
        { name: "RFC 8200", url: "https://www.rfc-editor.org/info/rfc8200", note: "基本/扩展首部与分片语义的现行规范" },
        { name: "RFC 4443", url: "https://www.rfc-editor.org/info/rfc4443", note: "ICMPv6（取代 RFC 2463）" },
        { name: "RFC 8201", url: "https://www.rfc-editor.org/info/rfc8201", note: "IPv6 PMTUD 现行规范（INTERNET STANDARD，取代 RFC 1981）" },
        { name: "RFC 8200 §4.5", url: "https://www.rfc-editor.org/info/rfc8200", note: "分片首部与重组规则原文" },
      ],
      glossary: [
        { term: "流标签", en: "flow label", def: "20 位字段：标识需路由器特殊处理的包序列。" },
        { term: "扩展首部链", en: "extension header chain", def: "以 Next Header 串联的可选功能首部序列。" },
        { term: "PMTU 发现", en: "path MTU discovery", def: "靠 Packet Too Big 反馈探明路径最小 MTU。" },
      ],
    },
    {
      id: "s6", title: "邻居发现与 IPv6 转发", pages: [65, 97],
      summary: "ND 用 ICMPv6 替代 ARP：NS/NA 建邻居缓存（五状态机）；RS/RA 发现路由器与前缀；重定向纠正次优网关；路由协议 RIPng/OSPFv3/IS-IS/MBGP。",
      blocks: [
        { t: "p", text: "IPv6 转发的基本数据结构与 IPv4 相同：**路由表**（目的前缀→下一跳+接口）与**邻居缓存**（同链路二三层映射）；根本区别：邻居缓存**不再依赖链路层（ARP），而是用 ICMPv6 在网络层建立与维护**——即**邻居发现协议 ND**（课件 pp.66–67）。转发两种情形：源与目的**同链路**（地址解析+邻居维护）；**不同链路**（PC-路由器：路由器发现/重定向/路由；路由器-路由器：RIPng、OSPFv3、IS-IS、BGP，pp.69、83–84）。" },
        { t: "steps", items: [
          { t: "同链路解析（pp.71–78）", d: "PC1(1::1) 要发 PC2(1::2)：邻居缓存无表项 → 发**组播 NS** 到 1::2 的 **Solicited-Node 组播地址 FF02::1:FF00:2**，问“1::2 的链路地址？”（ICMP 的 Target 字段提问，并带 **Source Link-Layer Address 选项**通告自己的 MAC）→ PC2 **单播 NA** 回答（Target+Target Link-Layer Address 选项；**Solicited 标志**保证双向可达——IPv4 的 ARP 可能在单向可达时就装表，NA 的 S 位修掉这个洞）→ PC1 写入邻居缓存 <1::2, MAC2, REACHABLE>。" },
          { t: "NS 的两个细节（pp.74）", d: "NS 的 **Hop Limit = 255** 而非 1：ND 报文以跳限 255 发出，若被路由器转发跳限就会减值，接收方据此识别“发送方不在本链路”——RFC 4861 §3.1 原文：这让 ND 对链路外发送者的误发/伪造免疫（IPv4 里链路外节点恰恰可以发 ICMP 重定向与路由器通告，正是这个洞）。目的地址是基于 1::2 映射的 Solicited-Node 组播——**1::2 自然属于这个组**。" },
          { t: "邻居缓存状态机（pp.79–81）", d: "**INCOMPLETE**（已发 NS 未获 NA；10 s 无应答→删除）→ **REACHABLE**（默认 30 s ReachableTime）→ **STALE**（超时或收到地址不同的非请求 NA）→ 有数据要发时 **DELAY**（默认 5 s 内等 NA）→ **PROBE**（每 RetransTimer 默认 1 s 单播 NS，多次无应答→删除/Empty）。NA 标志位：**R**outer、**S**olicited、**O**verride（pp.76）。" },
          { t: "路由器发现（pp.85–90）", d: "RS（源=链路本地、目的=ALL-ROUTERS、携带源链路层地址）/ RA（目的=ALL-NODES；**Router Lifetime 非零**表示该路由器愿做默认网关；携带前缀供 SLAAC）。结果：主机获得全局地址 + 默认网关。" },
          { t: "下一跳与重定向（pp.91–94）", d: "PC 按路由查下一跳三层地址（ND 规定应**缓存查找结果**加速后续）；链路有多台路由器时：按路由管理缺省网关，或由路由器发 **ICMP 重定向** 告知更优网关/同链路目的（重定向报文：源必须是路由器地址、目的=报文源、Target=建议网关或目的地址）。" },
        ] },
        { t: "p", text: "**路由器之间**（pp.96–97）：思想与 IPv4 完全一致——转发以路由表为基础、路由表由路由协议维护。支持 IPv6 的动态协议：**RIPng、OSPFv3、IS-IS、MBGP**；其中 RIPng/ISIS/BGP 因实现不直接依赖 IP 只需小改，**OSPF 直接基于 IP 实现故改动较大**（催生 OSPFv3）。" },
        { t: "note", kind: "extra", title: "补充：ND 取代的不止 ARP", text: "IPv4 里 ARP（地址解析）、ICMP 路由器发现、重定向、（部分）PMTU 是分散机制；IPv6 用 **ND（RFC 4861）一个协议**统一承担：路由器/前缀发现、前缀变更、地址解析（NS/NA）、下一跳确认（NUD 状态机）、重定向、（配合）DAD。学习时把 ARP 的经验“搬家”到 ND 上即可，注意 ND 基于 ICMPv6 组播且不可被路由器转发（Hop-Limit 255 / 组播范围限制）。" },
      ],
      sources: [
        { name: "RFC 4861", url: "https://www.rfc-editor.org/info/rfc4861", note: "ND 现行规范：NS/NA/RS/RA/重定向与状态机" },
        { name: "RFC 6275", url: "https://www.rfc-editor.org/info/rfc6275", note: "移动 IPv6（ND 之上的移动性扩展，对照第 5 章）" },
      ],
      glossary: [
        { term: "ND", en: "neighbor discovery", def: "基于 ICMPv6 的邻居/路由器发现与可达性确认协议族。" },
        { term: "NUD 状态机", en: "neighbor unreachability detection", def: "INCOMPLETE→REACHABLE→STALE→DELAY→PROBE 的可达性跟踪。" },
        { term: "RIPng/OSPFv3", en: "RIP next generation / OSPFv3", def: "IPv6 版动态路由协议；OSPF 因绑定 IP 需重设计。" },
      ],
    },
    {
      id: "s7", title: "过渡机制：孤岛、隧道与翻译", pages: [98, 148],
      summary: "双栈、隧道（手工/自动/6to4/ISATAP/6PE）、翻译（SIIT/NAT-PT 已废弃）与部署剧本；现状：双栈为主、隧道退场。",
      blocks: [
        { t: "p", text: "过渡的现实图景（pp.106）：**IPv6 孤岛**散落在 IPv4 海洋中，“循序渐进、降低成本”，孤岛之间**主要通过隧道技术互联**，最终走向纯 IPv6 互联网。三类主线技术（pp.108）：**双协议栈**（同时启用 v4/v6）、**隧道**（v6 报文封装进 v4）、**网络地址转换/翻译**（NAT-PT）。" },
        { t: "table", caption: "隧道家族（整理自课件 pp.109–135；现状栏为补充核对）", head: ["技术", "机制", "要点/现状"], rows: [
          ["手工隧道 / GRE", "IPv6 载荷进 GRE 进 IPv4（pp.111–113）", "通用、成熟；需逐条配置隧道与静态路由（pp.113 配置例）；GRE 现行 RFC 2784"],
          ["IPv6-in-IPv4", "IPv6 报文直接作 IPv4 载荷（pp.114–115）", "协议号 41；与 GRE 优缺点类似（配置少、无多协议能力）"],
          ["自动隧道（IPv4 兼容地址）", "::a.b.c.d 目的即隧道末端（pp.116–118）", "**已废弃**：依赖的 IPv4 兼容地址不再推荐（RFC 4291）"],
          ["6to4", "2002:a.b.c.d::/48 前缀内嵌 IPv4 地址（pp.119–121）", "无需逐条配置；需 6to4 中继连纯 v6 网；公共中继服务已大幅萎缩，新部署不推荐"],
          ["ISATAP", "把 IPv4 网点当 NBMA 链路；接口 ID 含 5EFE（pp.122–124）", "站点内自动获得前缀、ND 可跨网段；RFC 5214（INFORMATIONAL）；现多被替代"],
          ["6PE / MPLS", "BGP 交换 IPv6 可达、MPLS 隧道承载（pp.134）", "运营商孤岛互联的现实方案之一"],
          ["6over4 / Teredo / Tunnel Broker", "v4 组播模拟链路 / UDP 穿 NAT / 隧道代理构想（pp.135）", "Teredo RFC 4380（穿 NAT 历史方案）；TB 仅构想"],
        ] },
        { t: "note", kind: "extra", title: "补充：ISATAP 寻址实例演算（pp.125–132 为连续 8 个纯图页，原图不可恢复；以下依 RFC 5214 机制重绘，示例地址均为文档地址）", text: "ISATAP 把站点的 IPv4 路由云当作一条 **NBMA 虚拟链路**，其核心是接口标识的构造（RFC 5214 §6.1，Modified EUI-64）：**IANA OUI 00-00-5E + FE + 32 位 IPv4 地址（网络字节序）**，即位段 `000000ug 00000000 | 01011110 11111110 | mm…mm`——前 16 位通常写作 0000（IPv4 非全球唯一）或 0200（u 位置 1，IPv4 全球唯一），中间恒为 **5EFE**，后 32 位就是 IPv4 本身。**演算**：主机 IPv4 = 192.0.2.130 → 十六进制 C0 00 02 82 → 接口标识 **0000:5EFE:C000:0282** → 链路本地地址 **fe80::5efe:c000:282**；ISATAP 路由器经 RA 下发在链前缀（如 2001:db8:7::/64）后，主机组装全局 ISATAP 地址 **2001:db8:7::5efe:c000:282**（= 前缀 + 接口标识，:: 压缩最长零段，RFC 5952）。隧道端点无需解析：接口标识**末 4 字节即 IPv4 地址**（§7.1 静态计算），发往该地址的 IPv6 报文一律经 IPv4 封装（协议号 41）直接送到 192.0.2.130——这条“虚拟链路”上不需要 ARP。路由器怎么找？主机维护**潜在路由器列表 PRL**（§8.3.2）：手工配置、DNS FQDN（如 isatap 路由器主机名的 A 记录 → IPv4）或 DHCPv4 厂商选项；RS 发往 PRL 成员的 ISATAP 地址，RA 的源地址必须是内嵌某 PRL 成员 IPv4 的链路本地 ISATAP 地址（§8.3.3 校验），其余邻居发现与可达性检测照用 RFC 4861。" },
        { t: "fig", kit: "aseq", caption: "ISATAP 主机上线时序（补充示意图，依 RFC 5214 §7–§8 重绘；pp.125–132 纯图页的机制性替代）：DNS 得路由器 IPv4 → PRL → RS/RA（均经 IPv4/协议 41 封装）→ 组装全局 ISATAP 地址 → 正常 ND 通信。", params: { w: 660, rowH: 50, actors: [ { id: "H", label: "主机 192.0.2.130" }, { id: "D", label: "DNS 服务器" }, { id: "R", label: "ISATAP 路由器 192.0.2.1" } ], msgs: [ { a: "H", b: "D", label: "① 查询 isatap.example.com（A 记录）", step: 1, cap: "① PRL 初始化（RFC 5214 §8.3.2）：ISATAP 路由器主机名经 DNS 解析出 IPv4 地址；也可手工配置或经 DHCPv4 厂商选项获得。" }, { a: "D", b: "H", label: "② A 记录 → 192.0.2.1", step: 2, cap: "② 主机把 192.0.2.1 记入潜在路由器列表（PRL），并据此构造路由器的 ISATAP 地址 fe80::5efe:c000:201。" }, { a: "H", b: "R", label: "③ RS → fe80::5efe:c000:201（IPv4 封装，协议 41）", step: 3, cap: "③ RS 发往路由器的 ISATAP 链路本地地址：报文封装进 IPv4（协议 41）直接送到 192.0.2.1——隧道端点由地址静态算出，无需地址解析（§7.1）。" }, { a: "R", b: "H", label: "④ RA：在链前缀 2001:db8:7::/64（封装回送）", step: 4, cap: "④ RA 源地址须为内嵌 PRL 成员 IPv4 的链路本地 ISATAP 地址（§8.3.3 校验）；前缀信息选项供主机 SLAAC。" }, { a: "H", b: "R", label: "⑤ 组装全局地址 → DAD → 正常 ND 通信", step: 5, cap: "⑤ 主机组装 2001:db8:7::5efe:c000:282（前缀 + 0000:5efe:c000:0282），DAD 通过后与路由器按 RFC 4861 正常交互；此后所有 IPv6 报文都走 IPv4/协议 41 封装。" } ] } },
        { t: "p", text: "**6to4 实例演算补充**（pp.125–132 亦含 6to4 部署图；依 RFC 3056/4213）：站点边缘路由器持公网 IPv4 **128.1.2.3**，自动获得 6to4 前缀 **2002:8001:0203::/48**（128=0x80、1=0x01、2=0x02、3=0x03 → 8001:0203，与本章自测 Q6 同例），站内主机使用 2002:8001:0203:1::… 等地址，**无需逐台配置**；边缘路由器的默认路由指向**中继路由器**（relay router，RFC 3056 §1.1 定义：配置为在 6to4 地址与原住 IPv6 地址之间提供转接路由的 6to4 路由器），跨域报文经 IPv4 云以协议 41 封装传输、在中继解封装后进入原住 IPv6。代价有三：**中继是单点与瓶颈**（所有流量经它转接）、**MTU 开销**（IPv4 头额外 20 字节，RFC 4213 §3.2，易触发 Packet Too Big）、**依赖第三方中继**——这正是公共中继服务大幅萎缩、新部署不推荐 6to4 的原因之一（与上表“现状”栏一致）。" },
        { t: "p", text: "**v6 与 v4 互通**（pp.136–144）：**双栈**——应用按 DNS 解析出的地址类型选 v6/v4；互通性好、实现简单，但每个 v4 节点都要升级、且不解决地址紧缺。**翻译类**：SIIT（无状态报头转换，::FFFF:0:a.b.c.d 翻译地址，pp.137）；**NAT-PT**（有状态转换服务器：静态/动态/DNS-ALG 三种，pp.138–142）——**已废弃**：RFC 2766 现为 HISTORIC，产业界不再部署（协议内转换破坏端到端与可扩展性）。其余（pp.143–144）：DSTM（4over6 隧道+临时 v4 地址池）、SOCKS64（应用层代理）、TRT（传输层中继）、BIS/BIA（栈内/API 层适配）——均为历史方案名录。" },
        { t: "p", text: "**部署剧本**（pp.146–148）：小型办公/家用——NAT 网关升级双栈、ISP 不提供 v6 时曾以 6to4 接入、重要应用全 v6 后转纯 v6 并经翻译访问 v4；企业——双栈局部升级、专线建纯 v6 链路、逐步过渡；ISP——双栈汇聚/接入、MPLS/二层 VPN、6to4 中继与 NAT-PT 兜底（历史口径）。" },
        { t: "note", kind: "history", title: "现状一句话（补充核对）", text: "今天的主流路径是**双栈 + 必要时的隧道/翻译兜底**，且趋势是纯 IPv6 + NAT44/DS-Lite 类 carrier 方案；课件中的 6to4、ISATAP、NAT-PT、Teredo 多已退出生产（各自 RFC 状态见上表与 notes/verify.md）。学习价值在于理解“孤岛—隧道—双栈—纯 v6”的演进逻辑与每类机制的代价（配置、MTU、端到端破坏）。" },
        { t: "note", kind: "tip", title: "把本章接回案例", text: "若你的网络与目标站点之间是双栈：DNS 返回 AAAA 记录→你直接走 IPv6（s5 首部、s6 ND 转发）；若中间隔着隧道：你的 v6 包被封装进 v4 公网（s7）；若对方只有 v4：翻译或应用层中继在中间兜底（s7）。第 2 章 s8 的 DNS、第 5 章的移动性（RFC 6275 用 ND 体系）都在这张地图上各有坐标。" },
      ],
      sources: [
        { name: "RFC 4213", url: "https://www.rfc-editor.org/info/rfc4213", note: "基本过渡机制（手工隧道/GRE/双栈等，BCP）" },
        { name: "RFC 3056", url: "https://www.rfc-editor.org/info/rfc3056", note: "6to4（PROPOSED STANDARD，历史部署为主）" },
        { name: "RFC 5214", url: "https://www.rfc-editor.org/info/rfc5214", note: "ISATAP（INFORMATIONAL）" },
        { name: "RFC 2766", url: "https://www.rfc-editor.org/info/rfc2766", note: "NAT-PT 架构（HISTORIC，已废弃）" },
        { name: "RFC 2784", url: "https://www.rfc-editor.org/info/rfc2784", note: "GRE 现行文档" },
      ],
      glossary: [
        { term: "双栈", en: "dual stack", def: "节点同时运行 v4/v6 协议栈，按目的地址类型选栈。" },
        { term: "6to4", en: "6to4", def: "以 2002::/16 前缀内嵌 IPv4 地址的自动隧道机制。" },
        { term: "ISATAP", en: "in-site automatic tunnel addressing", def: "站点内自动隧道：把 IPv4 网点模拟为 NBMA 链路。" },
        { term: "NAT-PT", en: "NAT-PT", def: "协议翻译+地址转换的过渡机制；RFC 2766 已 HISTORIC。" },
      ],
    },
  ],
  quiz: [
    { id: "ch7-q1", type: "single", question: "【计算题】MAC 地址 00-D0-F8-00-AB-CD 按 EUI-64 规则生成的接口标识是？", options: [
      "02D0:F8FF:FE00:ABCD",
      "00D0:F8FF:FE00:ABCD",
      "02D0:F800:ABCD:0000",
      "D0F8:00AB:CDFF:FE00",
    ], answer: [0],
      explain: [
        "正确：中间插 FFFE、首字节第 7 位置 1（00→02）：00D0:F8|00|ABCD → 02D0:F8FF:FE00:ABCD（pp.29 例同款）。",
        "02 没置：U/L 位未取反。",
        "未按 64 位结构插 FFFE。",
        "分组错误。",
      ],
      analysis: "EUI-64 三步：取 MAC→中间插 FFFE→首字节 U/L 位取反。注意“第 7 位”指首字节的 bit1（从高位数第 7 位）。",
      pages: [26, 27, 28, 29] },
    { id: "ch7-q2", type: "single", question: "Solicited-Node 组播地址的构成是？", options: [
      "FF02::1:FF00:0/104 加上接口标识的低 24 位",
      "FF02::1 加接口标识全 64 位",
      "FF01::2 加 MAC 低 24 位",
      "FE80:: 加接口标识低 32 位",
    ], answer: [0],
      explain: [
        "正确：pp.34、49——前缀 FF02:0:0:0:0:1:FF（104 位固定）+ 接口 ID 后 24 位。",
        "FF02::1 是“所有节点”组播，不含后缀。",
        "FF01::2 是节点本地所有路由器。",
        "FE80 是链路本地单播前缀，不是组播。",
      ],
      analysis: "Solicited-Node 组播用于 DAD 与邻居解析（NS 的目的地址），每节点一个、由其接口 ID 低 24 位决定。",
      pages: [34, 49, 74] },
    { id: "ch7-q3", type: "single", question: "Neighbor Solicitation 报文的 Hop Limit 设为 255 而不是 1，主要原因是？", options: [
      "为了让报文能跨多条路由到达目的",
      "防止远程节点伪造发送 ND 报文（ND 报文不应跨路由存活）",
      "255 是 IPv6 的默认跳限，无特殊含义",
      "为了兼容 IPv4 的 TTL=1 惯例",
    ], answer: [1],
      explain: [
        "错误：ND 报文恰恰不应跨路由。",
        "正确：pp.74——255 使 ND 报文在离开本地链路前即“到期”，远程伪造者无法把 ND 包送进本链路（与组播范围字段共同约束）。",
        "错误：有明确安全意图。",
        "错误：IPv4 TTL=1 是路由器发现的老惯例，与 255 相反。",
      ],
      analysis: "Hop-Limit 255 + 组播范围 = ND 的“本地性”保障；这也是 ND 不能被路由器转发的原因。",
      pages: [74] },
    { id: "ch7-q4", type: "multi", question: "相对 IPv4 首部，IPv6 基本首部去掉了哪些字段/机制？（多选）", options: [
      "首部长度字段",
      "标识、标志、片偏移（分片三字段）",
      "首部校验和",
      "生存时间 TTL",
      "选项字段（移入扩展首部）",
    ], answer: [0, 1, 2, 4],
      explain: [
        "正确：基本首部固定 40 字节，无需长度字段（pp.53）。",
        "正确：分片信息移入分片扩展首部。",
        "正确：校验和去掉，差错检测交给链路层/上层。",
        "错误：TTL 被 **Hop Limit** 取代（保留而非去掉）。",
        "正确：选项移入扩展首部。",
      ],
      analysis: "IPv6 首部“减法清单”：长度、分片、校验和、选项；“替换清单”：ToS→Traffic Class、Protocol→Next Header、TTL→Hop Limit。",
      pages: [53, 55] },
    { id: "ch7-q5", type: "single", question: "一个同时携带路由首部与分片首部的 IPv6 报文，扩展首部的推荐顺序是？", options: [
      "分片首部在路由首部之前",
      "路由首部在前、分片首部在后（逐跳选项之后、认证/ESP 之前）",
      "顺序无关紧要，接收方自行排序",
      "分片首部必须紧跟基本首部",
    ], answer: [1],
      explain: [
        "错误：推荐顺序为 逐跳→目的选项(中间)→路由→分片→认证→ESP→目的选项(最终)（pp.57）。",
        "正确：路由在分片之前——先按路由头决定路径，再考虑分片。",
        "错误：扩展首部必须按出现顺序严格处理（RFC 8200 明确不得跳序处理）。",
        "错误：紧跟基本首部的应是逐跳选项（若存在）。",
      ],
      analysis: "顺序记忆口诀：逐跳-目的-路由-分片-认证-ESP-目的。接收方必须按序处理，不能扫描挑选。",
      pages: [57, 58] },
    { id: "ch7-q6", type: "single", question: "某 6to4 站点的边缘路由器 IPv4 地址为 128.1.2.3，其 6to4 前缀与站点内一台主机的 6to4 地址形式分别是？", options: [
      "2002:8001:0203::/48 与 2002:8001:0203:xxxx::…（128.1.2.3 = 8001:0203）",
      "2002:0901:0203::/48 与 2002:0901:0203::1",
      "FE80::/64 与 FE80::1",
      "::128.1.2.3 与 ::128.1.2.4",
    ], answer: [0],
      explain: [
        "正确：128=0x80、1=0x01、2=0x02、3=0x03 → 2002:8001:0203::/48（pp.120–121 例：128.1.2.3 边缘得 2002:8001:0203::/48）。",
        "0901:0203 是 9.1.2.3（对端）的前缀。",
        "FE80 是链路本地，与 6to4 无关。",
        "::a.b.c.d 是已废弃的 IPv4 兼容地址格式。",
      ],
      analysis: "6to4 = 2002::/16 + 内嵌 IPv4 的十六进制（每字节两位）。对端 9.1.2.3 → 2002:0901:0203::/48（pp.120 图）。",
      pages: [119, 120, 121] },
    { id: "ch7-q7", type: "judge", question: "判断：IPv6 定义了广播地址，用于链路内一对多通信。", options: ["正确", "错误"], answer: [1],
      explain: [
        "错误选项：IPv6 地址分类中无广播类型。",
        "正确：pp.20 原文——IPv6 没有定义广播地址；一对多用组播（如 FF02::1 链路本地所有节点）承担。",
      ],
      analysis: "广播的“地域性+全员性”由带范围字段的组播（FF02::1 等）替代；任播则承担 One-to-One-of-Many（pp.35）。",
      pages: [20, 34, 35] },
  ],
  labs: ["ipv6addr"],
};
