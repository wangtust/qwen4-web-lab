/* 半导体产业史 · 公共脚本：导航、工具函数、来源短标签 */
window.SEMI = window.SEMI || {};

/* 来源短标签(用于事件/专题行的「来源」链接) */
SEMI.srcShort = {
  "intel-timeline-1103": "Intel 时间线", "intel-4004-facts": "Intel 4004 资料", "intel-chips-timeline": "Intel 芯片年表",
  "intel-proc-history": "Intel 处理器史", "intel-22nm": "Intel 22nm 发布",
  "tsmc-ar2011": "台积电 2011 年报", "tsmc-foundry-about": "台积电·代工说明", "tsmc-tech-7nm": "台积电 7nm 页",
  "tsmc-ar2019": "台积电 2019 年报", "tsmc-tech-2nm": "台积电 2nm 页", "tsmc-cowos": "台积电 CoWoS", "tsmc-ar2016": "台积电 2016 年报",
  "samsung-gaa": "三星新闻室 GAA", "samsung-semi-history": "三星半导体历史",
  "skhynix-history": "SK hynix 历史", "skhynix-news-101": "SK hynix 新闻室",
  "micron-timeline": "美光时间线", "micron-idaho": "美光·州议会材料",
  "asml-history": "ASML 历史", "asml-euv-stories": "ASML EUV 故事", "asml-euv-products": "ASML EUV 产品",
  "amd-furyx": "AMD 新闻稿", "arm-newsroom": "Arm 官方历史", "synopsys-40": "Synopsys 40 年", "lam-history": "Lam 历史", "toshiba-flash": "东芝 flash25",
  "chm-transistor": "CHM·晶体管", "chm-4004": "CHM·4004", "chm-ic": "CHM·IC 专利", "chm-planar": "CHM·平面工艺",
  "chm-dram": "CHM·DRAM", "chm-lam": "CHM·Lam 口述史",
  "kilby-paper": "Kilby 论文", "nature-dram": "Nature·Dennard", "nature-memorylane": "Nature·社论",
  "ethw-transistor": "ETHW 里程碑", "ethw-planar": "ETHW·平面工艺",
  "ieee-spectrum-toshiba": "IEEE Spectrum·东芝", "ieee-spectrum-finfet": "IEEE Spectrum·FinFET", "ieee-spectrum-chang": "IEEE Spectrum·张忠谋",
  "shmj-planar": "日本半导体博物馆", "shmj-dram": "日本半导体博物馆·DRAM", "shmj-finfet": "日本半导体博物馆·FinFET",
  "dpma-kilby": "DPMA·Kilby", "tpu-isca": "TPU 论文(ISCA'17)", "smithsonian-4004": "Smithsonian·4004",
  "sia-2025": "SIA 2025 数据", "sia-2024": "SIA 2024 数据", "ucie-wiki": "UCIe 条目",
  "chips-act-crs": "CRS·CHIPS 法案", "chips-act-hai": "Stanford HAI·CHIPS", "bigfund3": "路透·大基金三期",
  "smic-entity": "美国商务部", "amt-tel-2013": "NYT·AMAT/TEL",
  "wiki-history-transistor": "Wiki·晶体管史", "wiki-mosfet": "Wiki·MOSFET", "wiki-ccd": "Wiki·CCD", "wiki-fairchild": "Wiki·仙童",
  "wiki-intel": "Wiki·Intel", "wiki-ti": "Wiki·TI", "wiki-ibm": "Wiki·IBM", "wiki-amd": "Wiki·AMD", "wiki-zen": "Wiki·Zen",
  "wiki-smic": "Wiki·中芯国际", "wiki-skhynix": "Wiki·SK hynix", "wiki-micron": "Wiki·美光", "wiki-nvidia": "Wiki·NVIDIA",
  "wiki-ampere": "Wiki·Ampere", "wiki-hopper": "Wiki·Hopper", "wiki-cuda": "Wiki·CUDA", "wiki-arm": "Wiki·Arm",
  "wiki-tel": "Wiki·东京电子", "wiki-kla": "Wiki·KLA", "wiki-gf": "Wiki·格芯", "wiki-umc": "Wiki·联电",
  "wiki-samsung": "Wiki·三星电子", "wiki-finfet": "Wiki·FinFET", "wiki-moore": "Wiki·摩尔定律", "wiki-dennard": "Wiki·Dennard 缩放",
  "wiki-bell": "Wiki·Bell Labs", "wiki-hbm": "Wiki·HBM", "wiki-amat": "Wiki·应用材料", "wiki-386": "Wiki·80386",
  "wiki-usjapan": "Wiki·日美半导体协定", "wiki-masuoka": "Wiki·舛冈富士雄", "wiki-nand-paper": "Wiki·NAND 论文题录",
  "eetimes-4004": "EE Times", "edn-4004": "EDN", "ecommercetimes-trigate": "eCommercetimes", "qz-nvidia": "Quartz",
  "chronlines-nvidia": "ChronLines", "eejournal-eda": "EEjournal", "cadence-hbm": "Cadence 博客",
  "appleinsider-info": "AppleInsider", "3dincites-info": "3D Incites",
  "nxp-history": "NXP 历史", "sec-freescale-10k": "Freescale 10-K", "sec-amd-opteron": "AMD 2003 新闻稿",
  "intc-45nm": "Intel 45nm 新闻稿", "intel-1702": "Intel·1702", "intel-8008": "Intel·8008",
  "ibm-copper": "IBM·铜互连", "nvidia-gpu256-pr": "NVIDIA·GeForce256", "nvidia-timeline-99": "NVIDIA 时间线",
  "tsmc-wiki-fab": "TSMC·海外厂", "ieee-spectrum-68000": "IEEE Spectrum·68000", "chm-motorola-bg": "CHM·Motorola 背景",
  "onsemi-history": "onsemi 历史", "xilinx-fabless-book": "Xilinx·fabless 起源", "ethw-fpga": "ETHW·FPGA",
  "spectrum-fpga": "IEEE Spectrum·FPGA", "spectrum-45nm": "IEEE Spectrum·45nm", "chm-silicon-gate": "CHM·硅栅",
  "gi-microprocessor-rev": "史论·微处理器革命", "cw-x86-timeline": "Computerworld·x86 年表",
  "cacm-gpu-origins": "CACM·GPU 计算起源", "computerorg-gpu-term": "IEEE Computer·GPU 词源",
  "fr-huawei-2019": "联邦公报·2019", "commerce-huawei-pr": "商务部·2019", "bis-oct2022-pr": "BIS·2022-10",
  "fr-oct2022": "联邦公报·2022-10", "fed-shortage": "Fed·缺芯", "spglobal-shortage": "S&P·缺芯",
  "sia-shortage-report": "SIA·产业报告", "commerce-rfi": "商务部·RFI", "stcn-bigfund": "证券时报·大基金",
  "nbd-bigfund": "每经·大基金二期", "dfcfw-bigfund": "广发·大基金一期",
  "wiki-qualcomm": "Wiki·高通", "wiki-broadcom": "Wiki·博通", "wiki-brcm": "Wiki·原博通", "wiki-kioxia": "Wiki·铠侠",
  "wiki-ase": "Wiki·日月光", "wiki-jcet": "Wiki·长电", "wiki-shinetsu": "Wiki·信越", "wiki-nikon": "Wiki·尼康",
  "wiki-rapidus": "Wiki·Rapidus", "wiki-ymtc": "Wiki·长江存储", "wiki-cxmt": "Wiki·长鑫", "wiki-naura": "Wiki·北方华创",
  "wiki-motorola": "Wiki·摩托罗拉", "wiki-m1": "Wiki·Apple M1", "wiki-google": "Wiki·Google", "wiki-riscv": "Wiki·RISC-V",
  "wiki-alexnet": "Wiki·AlexNet", "wiki-alphago": "Wiki·AlphaGo", "wiki-transformer": "Wiki·Transformer",
  "wiki-chatgpt": "Wiki·ChatGPT", "wiki-wafer": "Wiki·晶圆",
  "wiki-flipchip": "Wiki·flip-chip", "ipc-jstd012": "IPC·J-STD-012", "totta-ucla": "Totta·C4 回顾",
  "imaps-flipchip": "IMAPS·flip-chip 讲义", "ieee-rti-c4": "IEEE·C4 讲义", "ieee-hir-wlp": "IEEE HIR·WLP",
  "infineon-ewlb-pr": "Infineon·eWLB", "3dincites-ewlb": "3D InCites·eWLB", "semiengineering-fanout": "SemiEngineering·扇出",
  "wiley-fo-book": "Wiley·扇出章节", "wiki-csp": "Wiki·CSP", "intel-emib-pr2014": "Intel·EMIB 2014",
  "intel-emib-brief": "Intel·EMIB brief", "intel-foveros-pr2018": "Intel·Foveros", "intel-lakefield": "Intel·Lakefield",
  "spectrum-packaging": "IEEE Spectrum·封装", "skhynix-mrmuf": "SK hynix·MR-MUF", "skhynix-12hbm3": "SK hynix·12 层 HBM3",
  "chosun-hbm-pkg": "Chosun·HBM 工艺", "semirai-mrmuf": "Semirai·MR-MUF 比较", "sony-stacked": "Sony·堆叠里程碑",
  "sony-cucu": "Sony·Cu-Cu", "techinsights-stacked": "TechInsights·堆叠 CIS", "3dincites-stacked": "3D InCites·堆叠 CIS",
  "wiki-3dvcache": "Wiki·3D V-Cache", "wiki-apple-silicon": "Wiki·Apple silicon", "intel-glass-2023": "Intel·玻璃基板",
  "mittr-glass": "MIT TR·玻璃基板", "tomshardware-glass": "Tom's HW·玻璃基板", "trendforce-glass": "TrendForce·玻璃基板",
  "semi-gcs": "SEMI·玻璃芯基板", "yole-ap2025": "Yole·封装市场 2025", "yole-ap2026": "Yole·封装市场 2026",
  "yole-eenews": "EE News·Yole 封装", "hardware-co": "hardware.co·封装统计",
  "tsmc-a16-pr": "台积电 A16 公布", "tsmc-a16-vlsi26": "台积电 A16·VLSI26", "tsmc-agm2026": "台积电 2026 股东会",
  "bis-dec2024-pr": "BIS·2024-12", "fr-dec2024": "联邦公报·2024-12", "reuters-dec2024": "路透·12·2 管制", "crs-export-ctrl": "CRS·出口管制",
  "jedec-hbm4": "JEDEC·HBM4 标准",
  "intel-18a-pr": "Intel 18A 公布", "intel-18a-brief": "Intel 18A 资料", "reuters-18a": "路透·18A", "tomshardware-18a": "Tom's HW·18A", "trendforce-a16": "TrendForce·A16",
  "yonhap-exynos2600": "韩联社·Exynos 2600", "samsung-s26-pr": "三星·Galaxy S26", "samsung-exynos2600": "三星·Exynos 2600 页",
  "samsung-hbm4-pr": "三星·HBM4", "micron-hbm4-pr": "美光·HBM4", "skhynix-hbm4e-pr": "SK hynix·HBM4E", "skhynix-q326": "SK hynix·2026Q3 财报",
  "reuters-huawei-massprod": "路透·910C 量产计划", "reuters-huawei-910c": "路透·910C 出货", "reuters-huawei-200k": "路透·昇腾产能证词", "reuters-huawei-roadmap": "路透·昇腾路线图",
  "xinhua-ascend910": "新华社·昇腾 910", "cnbc-ascend": "CNBC·昇腾公布",
  "reuters-mate60-launch": "路透·Mate 60 上市", "reuters-mate60-teardown": "路透·Mate 60 拆解", "techinsights-9000s": "TechInsights·9000S", "caixin-mate60": "财新·Mate 60",
  "wiki-huawei": "Wiki·华为", "wiki-hisilicon": "Wiki·海思", "heraldcorp-hisilicon": "韩媒·海思",
  "wsts-fc": "WSTS·预测",
  "semi-materials-2024": "SEMI·材料市场 2024", "semi-wafer-2024": "SEMI·硅片出货 2024",
  "brookings-japan-chips": "Brookings·日本份额", "trendforce-photoresist": "TrendForce·光刻胶", "tok-integrated-2024": "TOK·光刻胶份额",
  "spie-euv-blank": "SPIE·EUV Blank", "hoya-blank-fy23": "HOYA·Blank FAQ", "thelec-blank": "The Elec·Blank 份额", "agc-euv-blank": "AGC·EUV Blank",
  "tsmc-ar2025": "台积电 2025 年报", "tsmc-arizona-page": "台积电·亚利桑那官网", "reuters-arizona-4nm": "路透·亚利桑那 4nm", "tsmc-20f-2025": "台积电 20-F", "eetimes-jp-jasm2": "EE Times Japan·JASM 二厂",
  "smee-history": "SMEE·公司历程", "bis-smee-2022": "BIS·SMEE 实体清单", "trendforce-smee": "TrendForce·SMEE 进博会", "people-smee-2016": "人民网·SMEE 2016",
  "samsung-hbm4e-pr": "三星·HBM4E 样品", "reuters-samsung-hbm4e": "路透·HBM4E 样品", "micron-fq326": "美光·FY26Q3 财报", "chosunbiz-a16-2026": "Chosun Biz·A16 进展", "tsmc-a16-hpc": "TSMC·A16 官网"
};

SEMI.srcLabel = function (id) { return SEMI.srcShort[id] || id; };

SEMI.esc = function (s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
};

/* 来源链接组 */
SEMI.srcLinks = function (ids) {
  if (!ids || !ids.length) return "";
  var known = {};
  SEMI.sources.forEach(function (s) { known[s.id] = true; });
  var parts = [];
  ids.forEach(function (id) {
    if (!known[id]) return; /* 未收录ID不渲染,避免死链 */
    parts.push('<a href="sources.html#' + id + '">' + SEMI.esc(SEMI.srcLabel(id)) + "</a>");
  });
  return parts.length ? parts.join(' · ') : "";
};

SEMI.badge = function (ty) {
  var t = SEMI.types[ty]; if (!t) return "";
  return '<span class="badge ' + t.cls + '">' + t.name + "</span>";
};

SEMI.trackTag = function (tr) {
  var t = SEMI.tracks[tr]; if (!t) return "";
  return '<span class="tag"><span class="dot" style="background:' + t.color + '"></span>' + t.name + "</span>";
};

SEMI.companyName = function (id) {
  var c = SEMI.companies.filter(function (x) { return x.id === id; })[0];
  return c ? c.cn : id;
};

/* 导航交互 */
(function () {
  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  ready(function () {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("nav-links");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      nav.addEventListener("click", function (e) {
        if (e.target.closest("a")) { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
      });
    }
    /* 页脚年份 */
    var y = document.getElementById("footer-updated");
    if (y && SEMI.meta) y.textContent = SEMI.meta.updated;
  });
})();
