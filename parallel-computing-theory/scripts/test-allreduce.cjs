/* ==========================================================================
   scripts/test-allreduce.cjs —— 离线复验：allreduce 追踪构造器正确性
   （图 8-2 的算法层断言；node 直跑，无浏览器依赖）

   运行：node scripts/test-allreduce.cjs
   覆盖（28 项，p = 2/4/8）：
     环形：步数 = 2+2(p−1)；RS 后 P_i 持块 (i+1) mod p 完整和；AG 后人人持全部完整块；
           成本 = 2(p−1)α + 2(p−1)/p·n·β；每轮消息数 = p 且块调度合法。
     递归加倍：步数 = 2+2log₂p；RS 后每处理器恰持 1 块完整结果且块号 = i 的位反转置换；
           AG 后人人持全部 p 块；每轮字数 RS n/2^{k+1}、AG 2^k·n/p；总计 2(p−1)n/p；
           成本 = 2log₂p·α + 2(p−1)/p·n·β。
     公式口径：与练习 8-5 数字一致（p=64：环形 322.875 μs / 递归加倍 208.875 μs）。
   算法结构依据（原文核对见 docs/research-notes.md §9.3）：
     Thakur/Rabenseifner/Gropp 2005 [S38] §4.1/§4.5；Patarasuk–Yuan 2009 [S39] §2/§4。
   ========================================================================== */
global.window = { PC: {} };
require(require("path").join(__dirname, "..", "assets", "js", "viz", "allreduce-viz.js"));
const AR = global.window.PC.allreduce;
if (!AR) { console.error("FAIL: PC.allreduce 未挂载"); process.exit(1); }

let pass = 0, fail = 0;
function check(name, fn) {
  try { fn(); pass++; } catch (e) { fail++; console.error("FAIL: " + name + " :: " + e.message); }
}
function assert(c, m) { if (!c) throw new Error(m || "assertion failed"); }
function near(a, b, m) { if (Math.abs(a - b) > 1e-9) throw new Error((m || "") + " got " + a + " want " + b); }

const N = 1000, A = 1, B = 0.1;

/* ---------- 环形 ---------- */
for (const p of [2, 4, 8]) {
  const tr = AR.ringTrace(p, N, A, B);
  const steps = tr.steps;
  check(`ring/p=${p}/步数 = 2+2(p−1)`, () => {
    assert(steps.length === 2 + 2 * (p - 1), `got ${steps.length}`);
    assert(steps[0].data.phase === "init");
    assert(steps[steps.length - 1].data.summary);
  });
  check(`ring/p=${p}/RS 后 P_i 持块 (i+1) mod p 完整和`, () => {
    const afterRS = steps[p - 1]; // init + (p−1) RS 轮 → steps[p−1] 是最后一个 RS 轮
    assert(afterRS.data.phase === "rs" && afterRS.data.round === p - 2, "阶段不对");
    for (let i = 0; i < p; i++) {
      const full = afterRS.data.hold[i][(i + 1) % p];
      assert(full && full.length === p, `P${i} 的块${(i + 1) % p} 不完整: ${JSON.stringify(full)}`);
      const set = {}; full.forEach(x => set[x] = true);
      assert(Object.keys(set).length === p, "贡献者有重复");
    }
  });
  check(`ring/p=${p}/AG 后人人持全部完整块`, () => {
    const afterAG = steps[steps.length - 2];
    assert(afterAG.data.phase === "ag", "阶段不对");
    for (let i = 0; i < p; i++) for (let b = 0; b < p; b++) {
      const s = afterAG.data.hold[i][b];
      assert(s && s.length === p, `P${i} 块${b} 不完整`);
    }
  });
  check(`ring/p=${p}/成本 = 2(p−1)α + 2(p−1)/p·n·β`, () => {
    const last = steps[steps.length - 2];
    near(last.data.roundsDone, 2 * (p - 1));
    near(last.data.words, 2 * (p - 1) * N / p);
    near(last.data.cost, 2 * (p - 1) * A + 2 * (p - 1) / p * N * B);
    const sum = steps[steps.length - 1].data.ring;
    near(sum.total, 2 * (p - 1) * A + 2 * (p - 1) / p * N * B);
  });
  check(`ring/p=${p}/每轮消息数 = p，块调度合法`, () => {
    for (let s = 1; s <= 2 * (p - 1); s++) {
      assert(steps[s].data.msgs.length === p, `轮 ${s} 消息数 ${steps[s].data.msgs.length}`);
      steps[s].data.msgs.forEach(m => {
        assert(m.from !== m.to || p === 1);
        assert(m.block >= 0 && m.block < p);
      });
    }
  });
}

/* ---------- 递归加倍 ---------- */
for (const p of [2, 4, 8]) {
  const L = Math.log2(p);
  const tr = AR.rdTrace(p, N, A, B);
  const steps = tr.steps;
  check(`rd/p=${p}/步数 = 2+2log₂p`, () => {
    assert(steps.length === 2 + 2 * L, `got ${steps.length}, want ${2 + 2 * L}`);
  });
  check(`rd/p=${p}/RS 后每处理器恰持 1 块完整结果（位反转置换）`, () => {
    const afterRS = steps[L];
    assert(afterRS.data.phase === "rs" && afterRS.data.round === L - 1, "阶段不对");
    const seen = {};
    for (let i = 0; i < p; i++) {
      const rg = afterRS.data.ranges[i];
      assert(rg.length === 1 && rg[0][1] - rg[0][0] === 1, `P${i} 持有 ${JSON.stringify(rg)}`);
      const blk = rg[0][0];
      assert(!(blk in seen), `块 ${blk} 重复分配（P${i} 与 P${seen[blk]}）`);
      seen[blk] = i;
      const contrib = afterRS.data.contrib[i];
      assert(contrib.length === p, `P${i} 贡献者不全`);
      /* 位反转校验：块号 = i 的位反转 */
      let rev = 0;
      for (let b = 0; b < L; b++) if ((i >> b) & 1) rev |= 1 << (L - 1 - b);
      assert(blk === rev, `P${i} 持块 ${blk}，位反转应为 ${rev}`);
    }
    assert(Object.keys(seen).length === p, "块未构成置换");
  });
  check(`rd/p=${p}/AG 后人人持全部 p 块`, () => {
    const afterAG = steps[steps.length - 2];
    assert(afterAG.data.phase === "ag", "阶段不对");
    for (let i = 0; i < p; i++) {
      const rs = afterAG.data.ranges[i];
      assert(rs.length === p, `P${i} 持有 ${rs.length} 块`);
      const set = {};
      rs.forEach(rg => { assert(rg[1] - rg[0] === 1); set[rg[0]] = true; });
      assert(Object.keys(set).length === p, "块有重复/缺失");
      for (let b = 0; b < p; b++) assert(b in set, `P${i} 缺块 ${b}`);
      assert(afterAG.data.contrib[i].length === p);
    }
  });
  check(`rd/p=${p}/每轮字数：RS n/2^{k+1}，AG 2^k·n/p；总计 2(p−1)n/p`, () => {
    for (let k = 0; k < L; k++) {
      near(steps[1 + k].data.pairs[0].words, N / Math.pow(2, k + 1), `RS 轮${k}`);
      near(steps[1 + L + k].data.pairs[0].words, Math.pow(2, k) * N / p, `AG 轮${k}`);
    }
    const last = steps[steps.length - 2];
    near(last.data.words, 2 * (p - 1) * N / p);
    near(last.data.cost, 2 * L * A + 2 * (p - 1) / p * N * B);
    const sum = steps[steps.length - 1].data.rd;
    near(sum.total, 2 * L * A + 2 * (p - 1) / p * N * B);
  });
}

/* ---------- 与页面公式的一致性（练习 8-5 口径） ---------- */
check("公式口径：p=64,n=1000 → 环形 322.875μs / 递归加倍 208.875μs", () => {
  const p = 64, n = 1000;
  const ring = 2 * (p - 1) * 1 + 2 * (p - 1) / p * n * 0.1;
  const rd = 2 * Math.log2(p) * 1 + 2 * (p - 1) / p * n * 0.1;
  near(ring, 322.875); near(rd, 208.875);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
