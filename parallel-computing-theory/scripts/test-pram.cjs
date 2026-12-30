/* ==========================================================================
   scripts/test-pram.cjs —— 离线复验：PRAM 轮语义追踪构造器正确性
   （图 3-1 的算法层断言；node 直跑，无浏览器依赖）

   运行：node scripts/test-pram.cjs
   语义依据：Karp & Ramachandran 1990 [S7]（EREW/CREW/CRCW 与写规则）；
   Blelloch 等 [S2] §8.1（读先于写）。核对记录见 docs/research-notes.md §10。
   覆盖：
     · 扫描场景：终态 = 顺序前缀和（多数组 × n=4/8）；快照语义（所有读 = 轮初值）；
       轮数 = log₂n = 跨度；EREW 每轮标非法、CREW/CRCW 无违规；EREW 假设执行仍得正确前缀和。
     · 认领场景：EREW/CREW 并发写非法且单元未定义；COMMON 值异失败；
       ARBITRARY 胜者 = 中间编号写者（示意约定）；PRIORITY 胜者 = 编号最小；
       读回轮全员读 A[0]，EREW 并发读非法、CREW/CRCW 合法。
   ========================================================================== */
global.window = { PC: {} };
require(require("path").join(__dirname, "..", "assets", "js", "viz", "pram-viz.js"));
const PRAM = global.window.PC.pram;
if (!PRAM) { console.error("FAIL: PC.pram 未挂载"); process.exit(1); }

let pass = 0, fail = 0;
function check(name, fn) {
  try { fn(); pass++; } catch (e) { fail++; console.error("FAIL: " + name + " :: " + e.message); }
}
function assert(c, m) { if (!c) throw new Error(m || "assertion failed"); }

function serialIncl(arr) {
  const out = []; let s = 0;
  for (const v of arr) { s += v; out.push(s); }
  return out;
}

/* ---------- 扫描场景 ---------- */
for (const n of [4, 8]) {
  const arr = []; for (let i = 0; i < n; i++) arr.push(((i * 37 + 11) % 13) - 6); /* 含负数 */
  const tr = PRAM.buildTrace({ scenario: "scan", variant: "crew", n, arr: arr.join(", ") });
  check(`scan/n=${n}/步数 = 2+log₂n（init+轮+summary）`, () => {
    assert(tr.steps.length === 2 + Math.log2(n), `got ${tr.steps.length}`);
  });
  check(`scan/n=${n}/终态 = 顺序前缀和`, () => {
    const last = tr.steps[tr.steps.length - 1];
    assert(last.data.phase === "summary");
    for (let i = 0; i < n; i++) assert(last.data.memAfter[i] === serialIncl(arr)[i], `A[${i}] ${last.data.memAfter[i]} ≠ ${serialIncl(arr)[i]}`);
  });
  check(`scan/n=${n}/快照语义：所有读 = 轮开始前内存`, () => {
    for (const s of tr.steps) {
      if (s.data.phase !== "round") continue;
      for (const r of s.data.reads) {
        assert(r.val === s.data.memBefore[r.cell], `轮${s.data.round} P${r.p} 读 A[${r.cell}]=${r.val}，轮初值=${s.data.memBefore[r.cell]}`);
      }
    }
  });
  check(`scan/n=${n}/跨度 = 轮数 = log₂n`, () => {
    const last = tr.steps[tr.steps.length - 1];
    assert(last.data.span === Math.log2(n) && last.data.rounds === Math.log2(n), `span=${last.data.span}`);
  });
}

check("scan/CREW 全程无违规（并发读合法、每单元单写者）", () => {
  const tr = PRAM.buildTrace({ scenario: "scan", variant: "crew", n: 8, arr: "1,1,1,1,1,1,1,1" });
  for (const s of tr.steps) if (s.data.phase === "round") assert(s.data.violations.length === 0, `轮${s.data.round} 违规 ${JSON.stringify(s.data.violations)}`);
});
check("scan/EREW：步长 < n/2 的轮标非法；最后一轮（步长 n/2）恰无并发访问", () => {
  const tr = PRAM.buildTrace({ scenario: "scan", variant: "erew", n: 8, arr: "1,1,1,1,1,1,1,1" });
  const rounds = tr.steps.filter(s => s.data.phase === "round");
  assert(rounds.length === 3, `轮数 ${rounds.length}`);
  /* 轮 k（步长 2ᵏ）：单元 c 被 P_c 与 P_{c+2ᵏ} 并发读 ⟺ 2ᵏ ≤ n−1−2ᵏ；n=8 时 k=0,1 有并发、k=2 没有 */
  assert(rounds[0].data.violations.length > 0, "轮 0 应非法");
  assert(rounds[1].data.violations.length > 0, "轮 1 应非法");
  assert(rounds[2].data.violations.length === 0, "轮 2（步长 4 = n/2）应无并发访问");
  const last = tr.steps[tr.steps.length - 1];
  for (let i = 0; i < 8; i++) assert(last.data.memAfter[i] === i + 1, `A[${i}] = ${last.data.memAfter[i]}`);
});
check("scan/CRCW 两变体无违规（单写者，无需裁决）", () => {
  for (const v of ["crcw-arb", "crcw-pri"]) {
    const tr = PRAM.buildTrace({ scenario: "scan", variant: v, n: 8, arr: "2,2,2,2,2,2,2,2" });
    for (const s of tr.steps) if (s.data.phase === "round") assert(s.data.violations.length === 0, `${v} 轮${s.data.round} 违规`);
  }
});
check("scan/输入长度与 n 不符时截取/补 1（不崩溃）", () => {
  const tr = PRAM.buildTrace({ scenario: "scan", variant: "crew", n: 8, arr: "1, 2, 3" });
  const last = tr.steps[tr.steps.length - 1];
  const expect = serialIncl([1, 2, 3, 1, 1, 1, 1, 1]);
  for (let i = 0; i < 8; i++) assert(last.data.memAfter[i] === expect[i], `A[${i}]`);
});

/* ---------- 认领场景（写同一单元） ---------- */
function writeTrace(variant, n) {
  return PRAM.buildTrace({ scenario: "write", variant, n: n || 6 });
}
check("write/EREW：并发写非法、单元未定义；读回轮并发读亦非法", () => {
  const tr = writeTrace("erew", 6);
  const w = tr.steps[1], r = tr.steps[2];
  assert(w.data.phase === "round" && w.data.writePhase, "第 2 步应为写轮");
  assert(w.data.violations.length === 1 && w.data.violations[0].cell === 0, "应标 A[0] 违规");
  assert(w.data.memAfter[0] === undefined, `写后应未定义，got ${w.data.memAfter[0]}`);
  assert(r.data.readPhase && r.data.violations.length === 1, "读回轮应标并发读非法");
  assert(r.data.readVal === undefined, "读回应为未定义");
  assert(tr.steps.length === 4, `步数 ${tr.steps.length}`);
});
check("write/CREW：并发写非法；读回轮合法（并发读允许）", () => {
  const tr = writeTrace("crew", 6);
  const w = tr.steps[1], r = tr.steps[2];
  assert(w.data.violations.length === 1 && w.data.memAfter[0] === undefined, "写轮应非法且未定义");
  assert(r.data.violations.length === 0, "读回轮 CREW 应合法");
  assert(r.data.reads.length === 6 && r.data.reads.every(x => x.cell === 0), "全员读 A[0]");
});
check("write/CRCW-COMMON：值互异 → 规则失败、未定义", () => {
  const tr = writeTrace("crcw-common", 6);
  const w = tr.steps[1];
  assert(w.data.violations.length === 1, "应标 COMMON 失败");
  assert(/COMMON/.test(w.data.violations[0].kind), w.data.violations[0].kind);
  assert(w.data.memAfter[0] === undefined, "COMMON 失败后应未定义");
});
check("write/CRCW-ARBITRARY：胜者 = 中间编号写者（示意约定），提交其值", () => {
  const n = 6;
  const tr = writeTrace("crcw-arb", n);
  const w = tr.steps[1];
  const info = w.data.cells[0];
  const expectWinner = Math.floor(n / 2);
  assert(info.winner === expectWinner, `winner=${info.winner} want ${expectWinner}`);
  assert(w.data.memAfter[0] === expectWinner, `A[0]=${w.data.memAfter[0]} want ${expectWinner}`);
  assert(w.data.violations.length === 0, "ARBITRARY 不算违规");
  const r = tr.steps[2];
  assert(r.data.violations.length === 0 && r.data.readVal === expectWinner, "读回应见胜者值");
});
check("write/CRCW-PRIORITY：胜者 = 编号最小（P0），确定性", () => {
  const tr = writeTrace("crcw-pri", 6);
  const w = tr.steps[1];
  assert(w.data.cells[0].winner === 0, `winner=${w.data.cells[0].winner}`);
  assert(w.data.memAfter[0] === 0, `A[0]=${w.data.memAfter[0]}`);
});
check("write/写轮记录全部 n 个写者（供表格/裁决）", () => {
  const tr = writeTrace("crcw-pri", 8);
  assert(tr.steps[1].data.writes.length === 8, "应记录 8 个写者");
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
