/* 半导体产业史 · 元数据：技术轨道、里程碑类型、时代分期 */
window.SEMI = window.SEMI || {};

SEMI.tracks = {
  transistor: { name: "晶体管", color: "#d9a441" },
  ic:         { name: "集成电路", color: "#c9784f" },
  cmos:       { name: "MOS/CMOS", color: "#8fae6e" },
  cpu:        { name: "微处理器", color: "#7d9bd8" },
  mem:        { name: "DRAM/NAND", color: "#b07fc9" },
  litho:      { name: "光刻", color: "#4fb3a9" },
  node:       { name: "FinFET/GAA", color: "#d98f8f" },
  chiplet:    { name: "Chiplet", color: "#c9b45f" },
  pkg:        { name: "先进封装", color: "#8fb8d9" },
  hbm:        { name: "HBM", color: "#d9a4c1" },
  ai:         { name: "AI 加速器", color: "#9bd97f" },
  ind:        { name: "产业/政策", color: "#a8a29a" }
};

SEMI.types = {
  inv: { name: "发明", cls: "inv" },
  com: { name: "商用", cls: "com" },
  mas: { name: "量产", cls: "mas" },
  oth: { name: "事件", cls: "oth" }
};

SEMI.eras = [
  { name: "1940–1950 年代 · 固态电子的奠基", from: 1940, to: 1959, note: "晶体管 → 集成电路 → 平面工艺" },
  { name: "1960 年代 · MOS 与半导体革命", from: 1960, to: 1969, note: "MOSFET、CMOS、DRAM 单元、Intel 创立" },
  { name: "1970 年代 · 微处理器与存储革命", from: 1970, to: 1979, note: "DRAM 商用、4004、x86 开端" },
  { name: "1980 年代 · 日本崛起与代工模式诞生", from: 1980, to: 1989, note: "日美存储战、TSMC 代工、Flash 发明" },
  { name: "1990 年代 · 全球化与 PC 时代", from: 1990, to: 1999, note: "存储称王、x86 生态、Arm 成立" },
  { name: "2000 年代 · 分工深化与浸没式光刻", from: 2000, to: 2009, note: "浸没式/EUV 起步、fabless 转型、CUDA" },
  { name: "2010 年代 · FinFET、EUV 与 AI 火种", from: 2010, to: 2019, note: "三维晶体管、EUV 量产、HBM 诞生、TPU" },
  { name: "2020 年代 · GAA、Chiplet 与 AI 超级周期", from: 2020, to: 2029, note: "GAA 量产、HBM4、产业政策竞赛" }
];

SEMI.meta = {
  title: "半导体产业史",
  subtitle: "从点接触晶体管到 AI 加速器的近八十年",
  updated: "2026-12-31",
  accessed: "2026-12-24/29/30/31",
  license: "代码 MIT;文字内容 CC BY 4.0;全部图形为原创 SVG,未使用第三方图片素材"
};
