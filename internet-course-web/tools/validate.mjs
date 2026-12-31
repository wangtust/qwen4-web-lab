/* validate.mjs — 数据契约校验：语法、schema、链接、答案一致性、页码范围、实验注册、
   链接文字与目标标题一致性（第 5 轮起错误级——r3 以警告级引入、r4 实测 0 误报后按
   r3/r4 建议升级，防语义漂移回归）
   用法：node tools/validate.mjs */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
let errors = [], warnings = [], stats = {};

function err(m) { errors.push(m); }
function warn(m) { warnings.push(m); }

/* ---------- 1. 语法检查（node --check） ---------- */
function allJs(dir, out = []) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, f.name);
    if (f.isDirectory()) allJs(p, out);
    else if (f.name.endsWith(".js")) out.push(p);
  }
  return out;
}
const jsFiles = [...allJs(join(ROOT, "js")), ...allJs(join(ROOT, "data"))];
for (const f of jsFiles) {
  try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); }
  catch (e) { err(`语法错误 ${f.replace(ROOT + "/", "")}: ${String(e.stderr || e.message).split("\n").slice(0, 4).join(" | ")}`); }
}

/* ---------- 2. 加载数据与实验注册表 ---------- */
const sandbox = {
  document: { addEventListener() { }, querySelector: () => null, querySelectorAll: () => [] },
  location: { hash: "" },
  console,
};
sandbox.window = sandbox; // 浏览器中 window 即全局对象，保持一致
const ctx = vm.createContext(sandbox);
function load(rel) {
  const p = join(ROOT, rel);
  if (!existsSync(p)) { warn(`缺少文件 ${rel}`); return; }
  try { vm.runInContext(readFileSync(p, "utf8"), ctx, { filename: rel }); }
  catch (e) { err(`运行错误 ${rel}: ${e.message}`); }
}
["js/svgkit.js", "js/render.js", "js/labs/labui.js",
  "js/labs/subnet.js", "js/labs/lpm.js", "js/labs/dijkstra.js", "js/labs/pim.js", "js/labs/ipv6addr.js", "js/labs/tokenbucket.js",
  "data/course.js",
].forEach(load);
const CW = sandbox.window.CW || {};
const labs = CW.labs || {};
const D = sandbox.window.COURSE_DATA || {};

if (!D.course) err("data/course.js 未提供 COURSE_DATA.course");
else {
  for (const id of D.course.chapters) load(`data/${id}.js`);
}
const D2 = sandbox.window.COURSE_DATA || {};
stats.labs = Object.keys(labs).length;

/* ---------- 3. schema 校验 ---------- */
const BLOCK_TYPES = new Set(["p", "h3", "list", "steps", "table", "note", "term", "fig", "svg", "anim", "code", "lab", "calc"]);
const NOTE_KINDS = new Set(["myth", "history", "extra", "tip"]);
const FIG_KITS = new Set(["topo", "stack", "ipheader", "ipv6header", "timeline", "ring", "grid", "aseq", "atopo", "acurve", "aring", "abucket"]);
const sectionRoute = new Set();
const chNums = new Set();

function textsOfBlocks(blocks, where) {
  const texts = [];
  (blocks || []).forEach((b, i) => {
    const w = `${where} blocks[${i}]`;
    if (!b || typeof b !== "object") { err(`${w}: 不是对象`); return; }
    if (!BLOCK_TYPES.has(b.t)) { err(`${w}: 未知块类型 "${b.t}"`); return; }
    switch (b.t) {
      case "p": case "h3": if (!b.text) err(`${w}(${b.t}): 缺 text`); else texts.push(b.text); break;
      case "list": if (!Array.isArray(b.items) || !b.items.length) err(`${w}(list): 缺 items`); else b.items.forEach(x => texts.push(String(x))); break;
      case "steps": if (!Array.isArray(b.items) || !b.items.length) err(`${w}(steps): 缺 items`); else b.items.forEach(it => { if (!it.t) err(`${w}(steps): 步骤缺 t`); texts.push(String(it.t) + " " + String(it.d || "")); }); break;
      case "table": {
        if (!Array.isArray(b.rows)) { err(`${w}(table): 缺 rows`); break; }
        if (b.head) b.head.forEach(x => texts.push(String(x)));
        b.rows.forEach((r, ri) => {
          const cells = (r && r.__hl) ? r.cells : r;
          if (!Array.isArray(cells)) { err(`${w}(table): rows[${ri}] 不是数组`); return; }
          if (b.head && cells.length !== b.head.length) err(`${w}(table): rows[${ri}] 列数(${cells.length})≠表头(${b.head.length})`);
          cells.forEach(c => texts.push(String(c)));
        });
        break;
      }
      case "note": if (!NOTE_KINDS.has(b.kind)) err(`${w}(note): kind "${b.kind}" 无效`); if (!b.text) err(`${w}(note): 缺 text`); else texts.push(b.text); break;
      case "term": if (!b.term || !b.def) err(`${w}(term): 缺 term/def`); else texts.push(b.term + " " + b.def); break;
      case "fig": if (!FIG_KITS.has(b.kit)) err(`${w}(fig): kit "${b.kit}" 无效`); if (b.caption) texts.push(b.caption); break;
      case "svg": if (!b.html || !/<svg/i.test(b.html)) err(`${w}(svg): 缺有效 html`); if (b.caption) texts.push(b.caption); break;
      case "anim": if (!b.html || !/<svg/i.test(b.html)) err(`${w}(anim): 缺有效 svg html`); if (b.caption) texts.push(b.caption); break;
      case "code": if (!b.text) err(`${w}(code): 缺 text`); break;
      case "lab": if (!b.id || !labs[b.id]) err(`${w}(lab): 实验 "${b.id}" 未注册`); break;
      case "calc": break;
    }
  });
  return texts;
}

function checkLinks(texts, where) {
  const joined = texts.join("\n");
  const re = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let m;
  while ((m = re.exec(joined))) {
    const target = m[2];
    if (target.startsWith("#/")) {
      const parts = target.slice(2).split("?")[0].split("/").filter(Boolean);
      if (!/^ch\d+$/.test(parts[0] || "")) err(`${where}: 站内链接 "${target}" 无法解析`);
      else {
        sectionRoute.add(target);
        /* 链接文字与目标标题一致性——第 5 轮升为错误级（r3 建议 4 以警告级引入，
           r4 实测 0 误报，按 r3/r4 报告建议升级；通过条件见 linkTextConsistent） */
        const title = titleOf(target);
        if (title && !linkTextConsistent(m[1], title, target)) {
          err(`${where}: 链接文字「${m[1]}」与目标「${target}」标题「${title}」不一致`);
        }
      }
    } else if (!/^rfc\d+$/i.test(target) && !/^https?:\/\//.test(target)) {
      err(`${where}: 链接目标 "${target}" 格式不明（应为 #/…、rfcN 或 http(s)://…）`);
    }
  }
}

/* ---------- 4b. 链接文字与目标标题一致性（第 5 轮起错误级；判定函数沿用 r3 启发式） ---------- */
function titleOf(target) {
  const m = target.match(/^#\/(ch\d+)(?:\/(s\d+))?/);
  if (!m) return null;
  const c = D2[m[1]];
  if (!c) return null;
  if (!m[2]) return c.title || null;
  const s = (c.sections || []).find(x => x.id === m[2]);
  return s ? s.title || null : null;
}
const normTitle = (s) => String(s).replace(/[\s，。、：:；;（）()「」『』·—–\-【】\[\]]/g, "");
/* 通过条件（任一）：① 文字与标题互为包含；② 文字为「第 N 章」泛指且 N 与目标章号一致；
   ③ 文字去掉「第 N 章/章」外壳后的特征片段（≥3 字符）出现在标题中。其余仅警告。 */
function linkTextConsistent(text, title, target) {
  const t = normTitle(text), tt = normTitle(title);
  if (!t || !tt) return true;
  if (t.includes(tt) || tt.includes(t)) return true;
  const mCh = target.match(/^#\/ch(\d+)/);
  if (mCh && new RegExp("第\\s*" + mCh[1] + "\\s*章").test(text)) return true;
  const bare = t.replace(/^第\d+章/, "").replace(/章$/, "");
  if (bare.length >= 3 && tt.includes(bare)) return true;
  return false;
}

for (const id of (D.course ? D.course.chapters : [])) {
  const c = D2[id];
  if (!c) { err(`章节 ${id} 数据缺失`); continue; }
  const n = +id.slice(2);
  chNums.add(n);
  if (c.id !== id) err(`${id}: id 字段 "${c.id}" 与文件名不一致`);
  if (c.num !== n) err(`${id}: num "${c.num}" ≠ ${n}`);
  for (const f of ["title", "sourceFile", "tagline"]) if (!c[f]) err(`${id}: 缺 ${f}`);
  if (!Array.isArray(c.pageRange) || c.pageRange.length !== 2 || c.pageRange[0] > c.pageRange[1]) err(`${id}: pageRange 无效`);
  if (!Array.isArray(c.objectives) || c.objectives.length < 3) err(`${id}: objectives 至少 3 条`);
  if (!c.caseStage || !c.caseStage.title || !c.caseStage.text) err(`${id}: 缺 caseStage`);
  if (!Array.isArray(c.sections) || c.sections.length < 3) err(`${id}: 至少 3 节`);
  if (!Array.isArray(c.quiz) || c.quiz.length < 4) err(`${id}: 至少 4 道自测题（当前 ${c.quiz?.length ?? 0}）`);
  (c.labs || []).forEach(l => { if (!labs[l]) err(`${id}: labs "${l}" 未注册`); });
  const [pa, pb] = c.pageRange || [1, 1];
  const secIds = new Set(); const qIds = new Set();
  let nSec = 0, nQuiz = 0, nBlocks = 0, nSrc = 0, nGloss = 0, nLabBlocks = 0;

  (c.sections || []).forEach((s, si) => {
    nSec++;
    const w = `${id}.s[${si}]`;
    if (!s.id) err(`${w}: 缺 id`); else { secIds.add(s.id); sectionRoute.add(`#/${id}/${s.id}`); }
    if (!s.title) err(`${w}: 缺 title`);
    if (!Array.isArray(s.pages) || s.pages.length !== 2 || s.pages[0] > s.pages[1]) err(`${w}: pages 无效`);
    else if (s.pages[0] < pa || s.pages[1] > pb) err(`${w}: pages ${s.pages} 超出章范围 ${c.pageRange}`);
    if (!s.summary) err(`${w}: 缺 summary`);
    if (!Array.isArray(s.blocks) || !s.blocks.length) { err(`${w}: 缺 blocks`); return; }
    const texts = textsOfBlocks(s.blocks, w);
    nBlocks += s.blocks.length;
    nLabBlocks += s.blocks.filter(b => b.t === "lab").length;
    checkLinks(texts, w);
    if (!Array.isArray(s.sources) || !s.sources.length) err(`${w}: 缺 sources`);
    else s.sources.forEach(src => {
      nSrc++;
      if (!src.name || !src.url || !/^https?:\/\//.test(src.url)) err(`${w}: source "${src?.name}" 缺 url`);
    });
    (s.glossary || []).forEach(g => {
      nGloss++;
      if (!g.term || !g.def) err(`${w}: glossary 项缺 term/def`);
    });
  });

  (c.quiz || []).forEach((q, qi) => {
    nQuiz++;
    const w = `${id}.quiz[${qi}]`;
    if (!q.id) err(`${w}: 缺 id`);
    else { if (qIds.has(q.id)) err(`${w}: quiz id 重复 ${q.id}`); qIds.add(q.id); }
    if (!["single", "multi", "judge"].includes(q.type)) err(`${w}: type "${q.type}" 无效`);
    if (!q.question) err(`${w}: 缺 question`);
    if (!Array.isArray(q.options) || q.options.length < 2) err(`${w}: options 至少 2 项`);
    if (!Array.isArray(q.answer) || !q.answer.length) err(`${w}: answer 缺失`);
    else q.answer.forEach(a => { if (!Number.isInteger(a) || a < 0 || a >= (q.options || []).length) err(`${w}: answer ${a} 越界`); });
    if (q.type === "multi" && q.answer.length < 2) warn(`${w}: multi 题答案只有 ${q.answer.length} 项，确认是否应有多个`);
    if (!Array.isArray(q.explain) || q.explain.length !== (q.options || []).length) err(`${w}: explain 长度(${q.explain?.length}) ≠ options 长度(${q.options?.length})`);
    if (!q.analysis) err(`${w}: 缺 analysis`);
    if (!Array.isArray(q.pages) || q.pages[0] > q.pages[1]) err(`${w}: pages 无效`);
    else if (q.pages[0] < pa || q.pages[1] > pb) err(`${w}: quiz pages 超出章范围`);
    checkLinks([q.question, ...(q.options || []), ...(q.explain || []), q.analysis || ""], w);
  });

  // 每章至少一个示意图/实验嵌入
  const hasFig = (c.sections || []).some(s => (s.blocks || []).some(b => b.t === "fig" || b.t === "svg"));
  if (!hasFig) warn(`${id}: 没有任何 fig/svg 示意图块`);
  stats[id] = { sections: nSec, quiz: nQuiz, blocks: nBlocks, sources: nSrc, glossary: nGloss, labBlocks: nLabBlocks };
}

/* ---------- 4. 站内链接完整性 ---------- */
for (const r of sectionRoute) {
  const m = r.match(/^#\/(ch\d+)(?:\/(s\d+))?$/);
  if (!m) continue;
  const c = D2[m[1]];
  if (!c) { err(`链接目标章缺失: ${r}`); continue; }
  if (m[2] && !(c.sections || []).some(s => s.id === m[2])) err(`站内链接指向不存在的节: ${r}`);
}

/* ---------- 5. 报告 ---------- */
console.log("== 统计 ==");
console.table(stats);
console.log(`实验注册：${stats.labs} 个（${Object.keys(labs).join(", ")}）`);
if (warnings.length) { console.log(`\n== 警告 ${warnings.length} ==`); warnings.forEach(w => console.log("  ⚠ " + w)); }
if (errors.length) {
  console.log(`\n== 错误 ${errors.length} ==`);
  errors.forEach(e => console.log("  ✗ " + e));
  process.exit(1);
}
console.log("\n✔ 校验通过：语法、schema、链接、答案一致性、页码范围、实验注册均无错误。");
