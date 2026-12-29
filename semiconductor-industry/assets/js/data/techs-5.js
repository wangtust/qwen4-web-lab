/* 半导体产业史 · 技术专题(五):RISC-V / EDA 与设计自动化 / 材料与晶圆 */
window.SEMI = window.SEMI || {};
SEMI.techs = SEMI.techs || [];
var T5 = SEMI.techs;

T5.push({ id: "riscv", name: "RISC-V 开放指令集", en: "RISC-V",
lede: "把指令集变成「开源公共品」:免版税、可自由扩展的 RISC 架构,试图打破 ISA 授权的双极格局。",
principle: [
"2010 年 Krste Asanović 团队在 UC Berkeley 开发并发布 RISC-V(该校自 1981 年以来的第五代 RISC 处理器);采用开放许可( BSD 式),任何人可自由实现、修改与销售而无需支付版税——与 x86(Intel/AMD 授权封闭)和 Arm(商业 IP 授权)根本不同。",
"模块化设计:基础整数指令集(RV32/64/128)+ 可选扩展(M 乘除、F/D 浮点、V 向量、C 压缩等),允许厂商按场景拼装;2015 年标准维护移交 RISC-V International(瑞士非营利组织,2025 年成员逾 4500),ISO 标准化推进中。",
"生态位:从 MCU、嵌入式到 AI 加速器控制核与部分服务器探索;中国厂商(如阿里玄铁、赛昉等)与 RISC-V International 关系密切,使其被部分视为「去美化 ISA」的候选路径;但软件生态(编译器、OS、中间件)仍是与 x86/Arm 差距所在。" ],
bottleneck: [
"生态碎片化:扩展组合自由导致软件兼容性成本;「RISC-V 兼容」认证与二进制生态弱于 Arm/x86。",
"性能与工具链:高端核(乱序、大缓存、服务器级)仍落后;EDA 与验证 IP 需为开放 ISA 重建。",
"地缘叙事与商业现实的张力:「开放」与「自主可控」被同时诉求,标准治理权成为新竞争点。" ],
milestones: [
{ y: "2010", t: "UC Berkeley 启动并发布 RISC-V", ty: "inv" },
{ y: "2015", t: "标准维护移交 RISC-V International", ty: "oth" },
{ y: "2019", t: "基础规范冻结、扩展体系(含向量 V)逐步标准化", ty: "oth" },
{ y: "2020s", t: "向量扩展与服务器/汽车探索", ty: "com" } ],
companies: ["arm", "intel", "amd"],
src: ["wiki-riscv"] });

T5.push({ id: "eda", name: "EDA 与设计自动化", en: "EDA & Design Automation",
lede: "「用亿元工具撬动百亿美元产品」:没有 EDA,数亿晶体管的时序、功耗与良率收敛不可想象。",
principle: [
"EDA 覆盖设计全流程:逻辑综合(1986 年 Synopsys 商用化为拐点)、布局布线、时序/功耗签核、物理验证(DRC/LVS)、仿真与形式化验证、DFT(可测性设计)与制造协同(DFM);输入是 HDL(Verilog 1984 年 Gateway、VHDL 1987 年美国国防部)与 IP 核,输出是掩模版数据(tape-out)。",
"市场高度寡占:Synopsys、Cadence、Siemens EDA(原 Mentor)三家合计主导(EEjournal 史论口径);代工厂的 PDK(工艺设计套件)与 EDA 深度绑定,先进节点的「工艺-设计协同」实际上由代工厂+EDA 三巨头共同把持。",
"方法学演进:Mead & Conway《Introduction to VLSI Systems》(1980,书籍引证)把 CMOS 设计规则化、可缩放化;此后从全定制到半定制、从综合到物理综合、再到 AI 辅助设计(布局布线与验证的机器学习优化)成为新方向。" ],
bottleneck: [
"先进节点「design enablement」门槛:PDK、器件模型与签核工具仅向头部客户/代工厂开放,设计成本随节点指数上升。",
"验证复杂度:数亿-数百亿晶体管的验证占设计周期大头;形式化与仿真算力需求爆炸。",
"管制杠杆:EDA 与 IP 是美国出口管制工具链的一环(对华先进 GAA/3nm 设计工具限制),使其成为地缘筹码。" ],
milestones: [
{ y: "1980", t: "Mead & Conway《Introduction to VLSI Systems》(书籍引证)", ty: "oth" },
{ y: "1983-88", t: "Dracula 验证程序流行;Cadence 成立(1988)", ty: "oth" },
{ y: "1986", t: "Synopsys 逻辑综合商用化", ty: "com" },
{ y: "2010s", t: "云端 EDA 与 AI 辅助设计探索", ty: "com" } ],
companies: ["synopsys", "tsmc", "intel", "apple"],
src: ["synopsys-40", "eejournal-eda"] });

T5.push({ id: "materials", name: "材料与晶圆", en: "Materials & Wafers",
lede: "用量最小、杠杆最大的环节:高纯硅片、光刻胶与特气决定良率上限,供给高度集中。",
principle: [
"硅片:IC 级单晶硅以 Czochralski 法(CZ,命名自发明者 Jan Czochralski)拉晶、金刚石线切割、研磨抛光;当前主流 300mm(12 英寸),450mm 仍属实验;硅片 1940 年代出现,尺寸演进(100→150→200→300mm)是行业降本的主线之一(Wikipedia『Wafer』口径)。市场数据:2024 年全球硅片出货 12,266 百万平方英寸(-2.7%)、营收 115 亿美元(-6.5%),下半年开始复苏(SEMI 口径)。",
"材料谱系:硅片与外延、光刻胶及配套、电子特气、靶材、CMP 浆料、掩模Blank、键合与封装材料、 High-K/金属栅介质等;每代工艺都引入新材料(如 2007 年 High-K 金属栅、铜互连的阻挡层/电镀液)。2024 年全球半导体材料市场营收 675 亿美元(+3.8%),其中 CMP、光刻胶及配套受先进 DRAM/3D NAND/先进逻辑带动呈强劲两位数增长(SEMI 口径)。",
"格局:高纯硅片由信越化学、SUMCO 等日企主导(日本硅片份额约 53%,Brookings 2024 口径);光刻胶由 JSR、东京应化(TOK)、信越等日企主导——份额口径约 50%–80% 不等(Brookings 2024:约 50%;TrendForce 2023:约 80%);TOK 自报 2024 年世界份额 EUV 用 28.0%、KrF 用 32.4%、g/i 线 22.7%(Fuji Chimera 出货口径)。中国大陆在硅片、光刻胶、特气环节加速验证国产替代(北方华创等设备联动)。",
"EUV 掩模 Blank:「无缺陷」要求使供应极窄——SPIE 2024 论文记仅 AGC 与 HOYA 两家达到量产供应标准;行业估计 Hoya 占约 70–75%、AGC 约 20–25%(The Elec);AGC 的 EUV Blank 2017 年才开始量产,自称是全球唯一从低膨胀玻璃材料到研磨/成膜/缺陷检查全流程自制的厂商(公司口径)。" ],
bottleneck: [
"认证壁垒:材料变更需重新验证良率,替换周期以年计——「小材料、长锁定」。",
"供给集中:日本在硅片/光刻胶/特气的集群优势使其成为管制与贸易叙事中的关键节点。",
"EUV 时代新材料:金属氧化物光刻胶、无缺陷掩模Blank、高纯特气的供应极窄,任一缺口都会传导为产能约束;EUV Blank 仅两家量产供应,High-NA 时代的相移掩模/新 Blank 规格仍在推进中。" ],
milestones: [
{ y: "1940s", t: "硅片进入实用(早期锗→硅)", ty: "oth" },
{ y: "1960s", t: "平面工艺确立硅片表面质量标准", ty: "oth" },
{ y: "2000s–10s", t: "300mm 成为主流尺寸(450mm 仍实验)", ty: "mas" },
{ y: "2007", t: "High-K/金属栅引入材料体系", ty: "com" },
{ y: "2017", t: "AGC EUV 掩模 Blank 开始量产(EUV 量产爬坡起点)", ty: "mas" },
{ y: "2024", t: "全球半导体材料市场 675 亿美元,CMP/光刻胶两位数增长(SEMI)", ty: "mas" } ],
companies: ["shin-etsu", "toshiba", "intel", "smic"],
src: ["wiki-shinetsu", "wiki-wafer", "intc-45nm", "semi-materials-2024", "semi-wafer-2024", "brookings-japan-chips", "tok-integrated-2024", "spie-euv-blank", "thelec-blank", "agc-euv-blank"] });
