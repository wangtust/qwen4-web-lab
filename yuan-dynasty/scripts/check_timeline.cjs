#!/usr/bin/env node
/* ==========================================================================
   scripts/check_timeline.cjs —— 编年数据 CI 式静态校验（第 4 轮固化，r3 建议 5）

   用途：每次改动 assets/js/timeline-data-*.js 或 index.html 轨道后，
   以 `node scripts/check_timeline.cjs` 复跑；全过退出码 0，任一失败退出码 1。
   与 scripts/browser-regression.cjs 的运行时断言互为双保险：本脚本纯静态、
   无需浏览器，可进 CI 或 pre-commit 钩子。

   校验项（基线取自第 3 轮收官状态；数据有意变更时须同步改本文件头部常量——
   第 5 轮已因 e1292 增征爪哇争议按语同步 EXPECTED_DEBATE 12→13）：
     1. 三个数据文件可解析（window 垫片下执行），DY_PHASES / DY_EVENTS 就位；
     2. 事件总数 == EXPECTED_EVENTS（66）；
     3. id 唯一、且符合 e+年份（可带字母后缀）格式；
     4. 必备字段齐全：id / y / p / cat / t / d / s（b 为可选争议按语）；
     5. cat ∈ 五类，且各类计数与回归基线一致（战争 19 / 政治 29 / 经济 7 / 文化 7 / 外交 4）；
     6. p 均引用有效阶段 id；每个阶段都有事件；事件年份落在所属阶段 range 内；
     7. 争议按语（b 字段）条数 == EXPECTED_DEBATE（12）；
     8. index.html 轨道锚点（.rail .big 的 href="#e…"）全部在数据中存在；
     9. timeline.html 按 a→b→c→timeline.js 顺序引入三个数据文件与渲染脚本。
   ========================================================================== */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const JS = path.join(ROOT, "assets", "js");

/* ---------- 基线常量（有意变更数据时同步更新，并留档报告） ---------- */
const EXPECTED_EVENTS = 66;
const EXPECTED_DEBATE = 13; /* 第 5 轮：e1292 增征爪哇兵力争议按语，12→13 */
const EXPECTED_CAT_COUNTS = { war: 19, politics: 29, econ: 7, culture: 7, foreign: 4 };
const DATA_FILES = ["timeline-data-a.js", "timeline-data-b.js", "timeline-data-c.js"];

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log("  ✓ " + name); }
  else { fail++; console.error("  ✗ " + name + (extra ? " :: " + extra : "")); }
}

/* ---------- 1. 加载数据（window 垫片） ---------- */
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of DATA_FILES) {
  const p = path.join(JS, f);
  if (!fs.existsSync(p)) { console.error("缺少数据文件: " + f); process.exit(1); }
  vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
}
const PHASES = ctx.window.DY_PHASES;
const EVENTS = ctx.window.DY_EVENTS;

console.log("编年数据静态校验（check_timeline.cjs）：");

ok("DY_PHASES / DY_EVENTS 已就位", Array.isArray(PHASES) && Array.isArray(EVENTS));
if (!Array.isArray(PHASES) || !Array.isArray(EVENTS)) {
  console.error("\n0 passed, FATAL");
  process.exit(1);
}

/* ---------- 2. 总数 ---------- */
ok(`事件总数 ${EVENTS.length} == ${EXPECTED_EVENTS}`, EVENTS.length === EXPECTED_EVENTS,
  "got " + EVENTS.length);

/* ---------- 3. id 唯一 + 格式 ---------- */
const ids = EVENTS.map(e => e.id);
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
ok("id 无重复", dup.length === 0, dup.join(","));
const badFmt = ids.filter(id => !/^e\d{4}[a-z]?$/.test(id));
ok("id 格式（e+四位年份+可选小写字母后缀）", badFmt.length === 0, badFmt.join(","));

/* ---------- 4. 字段齐全 ---------- */
const missField = [];
for (const e of EVENTS) {
  for (const k of ["id", "y", "p", "cat", "t", "d", "s"]) {
    if (e[k] === undefined || e[k] === null || e[k] === "") missField.push(e.id + "." + k);
  }
  if (typeof e.y !== "number" || !Number.isInteger(e.y)) missField.push(e.id + ".y非整数");
  if (e.b !== undefined && typeof e.b !== "string") missField.push(e.id + ".b非字符串");
}
ok("必备字段齐全（id/y/p/cat/t/d/s，b 可选）", missField.length === 0, missField.join(","));

/* ---------- 5. 类别合法 + 计数基线 ---------- */
const VALID_CATS = ["war", "politics", "econ", "culture", "foreign"];
const badCat = EVENTS.filter(e => !VALID_CATS.includes(e.cat)).map(e => e.id + ":" + e.cat);
ok("cat 均属五类", badCat.length === 0, badCat.join(","));
for (const c of VALID_CATS) {
  const n = EVENTS.filter(e => e.cat === c).length;
  ok(`筛选「${c}」计数 ${n} == ${EXPECTED_CAT_COUNTS[c]}`, n === EXPECTED_CAT_COUNTS[c], "got " + n);
}

/* ---------- 6. 阶段引用与年份区间 ---------- */
const phaseIds = PHASES.map(p => p.id);
const badPhase = EVENTS.filter(e => !phaseIds.includes(e.p)).map(e => e.id + "->" + e.p);
ok("p 均引用有效阶段 id", badPhase.length === 0, badPhase.join(","));
const unusedPhases = phaseIds.filter(pid => !EVENTS.some(e => e.p === pid));
ok("每个阶段都有事件", unusedPhases.length === 0, unusedPhases.join(","));
const outOfRange = [];
for (const e of EVENTS) {
  const ph = PHASES.find(p => p.id === e.p);
  if (!ph) continue;
  const m = /(\d{3,4})\D+(\d{3,4})/.exec(ph.range || "");
  if (!m) { outOfRange.push(e.id + " 阶段range不可解析:" + ph.range); continue; }
  const a = +m[1], b = +m[2];
  if (e.y < a || e.y > b) outOfRange.push(`${e.id}(y=${e.y}) 超出 ${ph.id}[${a}-${b}]`);
}
ok("事件年份均落在所属阶段 range 内", outOfRange.length === 0, outOfRange.join("; "));

/* ---------- 7. 争议按语计数 ---------- */
const debateN = EVENTS.filter(e => typeof e.b === "string" && e.b.trim().length > 0).length;
ok(`争议按语（b 字段）条数 ${debateN} == ${EXPECTED_DEBATE}`, debateN === EXPECTED_DEBATE, "got " + debateN);

/* ---------- 8. index.html 轨道锚点 ---------- */
const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const railAnchors = [...indexHtml.matchAll(/href="[^"]*#(e\d{4}[a-z]?)"|href="#(e\d{4}[a-z]?)"/g)]
  .map(m => m[1] || m[2]);
ok("index 轨道锚点 ≥ 8 个", railAnchors.length >= 8, "got " + railAnchors.length);
const dangling = railAnchors.filter(a => !ids.includes(a));
ok("index 轨道锚点全部在数据中存在（无悬空）", dangling.length === 0, dangling.join(","));

/* ---------- 9. timeline.html 引入顺序 ---------- */
const tlHtml = fs.readFileSync(path.join(ROOT, "pages", "timeline.html"), "utf8");
const order = [...tlHtml.matchAll(/<script src="[^"]*\/([^"]+\.js)"><\/script>/g)].map(m => m[1]);
const want = [...DATA_FILES, "timeline.js"];
const pos = want.map(f => order.indexOf(f));
ok("timeline.html 依次引入三个数据文件与 timeline.js",
  pos.every(p => p !== -1) && pos.every((p, i) => i === 0 || p > pos[i - 1]), order.join(" → "));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
