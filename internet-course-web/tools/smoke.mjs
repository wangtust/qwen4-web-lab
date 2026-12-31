/* smoke.mjs — 零依赖冒烟测试：手写最小 DOM 桩 + node:vm 加载全站脚本，遍历路由与关键交互并断言。
   用法：node tools/smoke.mjs        （无需 npm 依赖、无需起服务、不联网）
   覆盖：index.html 结构解析、data/ 与 js/ 全量脚本加载、首页与全部路由类型（章/节/自测/实验/
   术语/搜索/案例/收藏/404）、收藏全流程（添加/移除/坏键过滤/全部清空带确认/localStorage 持久化）、
   搜索增强（标题高亮、caseStage 入索引）、术语过滤、实验嵌入与挂载、动画挂载、rfc 链接统一、
   令牌桶整形模式（场景仿真数值/输入校验负例/模式切换）与抖动统计、监管 vs 整形「一键对照」
   （绿黄红计数/时延抖动统计/期望值三法交叉验证）、「按当前参数对照」入口与「端系统反应」
   对照行（第 5 轮）、自测全流程（答题→提交批改→逐项解析→
   最好成绩 localStorage 持久化→重做不刷低→未答完 confirm 路径）+ 扩章（ch6 multi 部分正确
   全或无计分、ch8 judge 题 radio 渲染与批改）+ 全章遍历（第 5 轮：8 章 53 题全对 → 满分，
   answer 一致性数据驱动批改）。
   说明：DOM 桩只实现本项目用到的 API 子集（见下）；动画的 requestAnimationFrame 回调不执行，
   定时器链在进程退出时自然终止（结尾显式 process.exit，不留后台）。 */
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];          // 运行期错误（console.error / 未捕获异常）
let confirmResult = true;   // confirm() 桩的返回值，测试可切换

/* ================= 最小 DOM 桩 ================= */
const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

function decodeEntities(s) {
  return s.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (m, ent) => {
    if (ent[0] === "#") {
      const code = ent[1] === "x" || ent[1] === "X" ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    const key = ent.toLowerCase();
    return key in ENTITIES ? ENTITIES[key] : m;
  });
}
function escapeText(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function escapeAttr(s) { return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }

class TextNode {
  constructor(data) { this.nodeType = 3; this.data = String(data); this.parentNode = null; }
  get textContent() { return this.data; }
}

class ClassList {
  constructor(el) { this.el = el; }
  _get() { return new Set((this.el.getAttribute("class") || "").split(/\s+/).filter(Boolean)); }
  _put(set) { this.el.setAttribute("class", [...set].join(" ")); }
  add(...cs) { const s = this._get(); cs.forEach(c => c && s.add(c)); this._put(s); }
  remove(...cs) { const s = this._get(); cs.forEach(c => s.delete(c)); this._put(s); }
  contains(c) { return this._get().has(c); }
  toggle(c, force) {
    const s = this._get(); const has = s.has(c);
    const want = force === undefined ? !has : !!force;
    if (want) s.add(c); else s.delete(c);
    this._put(s); return want;
  }
}

class StubElement {
  constructor(doc, tag) {
    this.nodeType = 1;
    this.ownerDocument = doc;
    this.localName = String(tag).toLowerCase();
    this.tagName = this.localName.toUpperCase();
    this.attributes = new Map();
    this.childNodes = [];
    this.parentNode = null;
    this.style = {};
    this._listeners = {};
    this._value = null;
    this.checked = false;
    this.disabled = false;
    this.classList = new ClassList(this);
  }
  /* --- 属性 --- */
  getAttribute(n) { return this.attributes.has(n) ? this.attributes.get(n) : null; }
  setAttribute(n, v) { this.attributes.set(n, String(v)); }
  removeAttribute(n) { this.attributes.delete(n); }
  hasAttribute(n) { return this.attributes.has(n); }
  get id() { return this.getAttribute("id") || ""; }
  get name() { return this.getAttribute("name") || ""; }
  get type() { return this.getAttribute("type") || ""; }
  get className() { return this.getAttribute("class") || ""; }
  set className(v) { this.setAttribute("class", v); }
  get value() { return this._value !== null ? this._value : (this.getAttribute("value") || ""); }
  set value(v) { this._value = String(v); }
  get dataset() {
    const self = this;
    return new Proxy({}, {
      get(_t, k) {
        if (typeof k !== "string") return undefined;
        const a = "data-" + k.replace(/[A-Z]/g, c => "-" + c.toLowerCase());
        const v = self.getAttribute(a);
        return v === null ? undefined : v;
      },
      has(_t, k) { return typeof k === "string" && self.hasAttribute("data-" + String(k).replace(/[A-Z]/g, c => "-" + c.toLowerCase())); },
    });
  }
  /* --- 树 --- */
  get children() { return this.childNodes.filter(n => n.nodeType === 1); }
  get firstElementChild() { return this.children[0] || null; }
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) {
    if (!ref) return this.appendChild(c);
    if (c.parentNode) c.parentNode.removeChild(c);
    const i = this.childNodes.indexOf(ref);
    c.parentNode = this;
    this.childNodes.splice(i < 0 ? this.childNodes.length : i, 0, c);
    return c;
  }
  removeChild(c) { const i = this.childNodes.indexOf(c); if (i >= 0) { this.childNodes.splice(i, 1); c.parentNode = null; } return c; }
  /* --- 内容 --- */
  get textContent() { return this.childNodes.map(n => n.nodeType === 3 ? n.data : n.textContent).join(""); }
  set textContent(v) {
    this.childNodes.forEach(c => { c.parentNode = null; }); this.childNodes = [];
    if (v !== "" && v != null) this.appendChild(new TextNode(v));
  }
  get innerHTML() { return this.childNodes.map(serializeNode).join(""); }
  set innerHTML(html) {
    this.childNodes.forEach(c => { c.parentNode = null; }); this.childNodes = [];
    parseHTML(String(html), this.ownerDocument).forEach(n => this.appendChild(n));
  }
  /* --- 查询 --- */
  querySelector(sel) { return queryAll(this, sel)[0] || null; }
  querySelectorAll(sel) { return queryAll(this, sel); }
  matches(sel) { return matchesSelector(this, sel); }
  closest(sel) { let n = this; while (n && n.nodeType === 1) { if (matchesSelector(n, sel)) return n; n = n.parentNode; } return null; }
  /* --- 事件（冒泡） --- */
  addEventListener(t, fn) { (this._listeners[t] = this._listeners[t] || []).push(fn); }
  removeEventListener(t, fn) { const a = this._listeners[t]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } }
  dispatchEvent(evt) {
    evt.target = evt.target || this;
    let node = this;
    while (node) {
      evt.currentTarget = node;
      const ls = node._listeners && node._listeners[evt.type];
      if (ls) ls.slice().forEach(fn => fn.call(node, evt));
      if (evt._stopped || evt.bubbles === false) break;
      node = node.parentNode;
    }
    return !evt.defaultPrevented;
  }
  /* --- 其它用到的 API --- */
  focus() { } blur() { } select() { } scrollIntoView() { }
  getTotalLength() { throw new Error("stub: 无几何信息"); } // animkit 以 try/catch 包裹
  getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
}

function serializeNode(n) {
  if (n.nodeType === 3) return escapeText(n.data);
  let attrs = "";
  for (const [k, v] of n.attributes) attrs += v === "" ? ` ${k}` : ` ${k}="${escapeAttr(v)}"`;
  const inner = n.childNodes.map(serializeNode).join("");
  return `<${n.localName}${attrs}>${inner}</${n.localName}>`;
}

/* ---------- HTML 解析（子集：标签/属性/文本/注释/doctype；script 内容不执行） ---------- */
function parseHTML(html, doc) {
  const container = new StubElement(doc, "#fragment");
  const stack = [container];
  const top = () => stack[stack.length - 1];
  let i = 0;
  const addText = (t) => { if (t) top().appendChild(new TextNode(decodeEntities(t))); };
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt < 0) { addText(html.slice(i)); break; }
    if (lt > i) addText(html.slice(i, lt));
    if (html.startsWith("<!--", lt)) { const end = html.indexOf("-->", lt); i = end < 0 ? html.length : end + 3; continue; }
    if (html.startsWith("<!", lt)) { const end = html.indexOf(">", lt); i = end < 0 ? html.length : end + 1; continue; }
    if (html[lt + 1] === "/") { // 闭合标签：弹到同名标签
      const end = html.indexOf(">", lt);
      const name = html.slice(lt + 2, end < 0 ? html.length : end).trim().toLowerCase();
      i = end < 0 ? html.length : end + 1;
      for (let s = stack.length - 1; s > 0; s--) { if (stack[s].localName === name) { stack.length = s; break; } }
      continue;
    }
    // 开标签
    const m = /^<([a-zA-Z][^\s/>]*)/.exec(html.slice(lt));
    if (!m) { addText(html[lt]); i = lt + 1; continue; }
    const tag = m[1].toLowerCase();
    let p = lt + m[0].length;
    const attrs = [];
    let selfClose = false;
    for (;;) {
      while (p < html.length && /\s/.test(html[p])) p++;
      if (html.startsWith("/>", p)) { selfClose = true; p += 2; break; }
      if (html[p] === ">") { p += 1; break; }
      if (p >= html.length) break;
      const am = /^([^\s=/>]+)(\s*=\s*("[^"]*"|'[^']*'|[^\s">]+))?/.exec(html.slice(p));
      if (!am) { p += 1; continue; }
      let v = am[3];
      if (v === undefined) v = "";
      else if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      attrs.push([am[1].toLowerCase(), decodeEntities(v)]);
      p += am[0].length;
    }
    i = p;
    const el = new StubElement(doc, tag);
    attrs.forEach(([k, v]) => el.attributes.set(k, v));
    top().appendChild(el);
    if (!selfClose && !VOID_TAGS.has(tag)) stack.push(el);
  }
  return container.childNodes.slice();
}

/* ---------- 选择器引擎（后代组合；#id .class [attr] [attr=val] tag :not(...) :checked） ---------- */
const selCache = new Map();
function parseSelector(sel) {
  if (selCache.has(sel)) return selCache.get(sel);
  const groups = sel.trim().split(/\s+/).map(parseCompound);
  selCache.set(sel, groups);
  return groups;
}
function parseCompound(s) {
  const c = { tag: null, hash: null, classes: [], attrs: [], nots: [], checked: false, disabled: false };
  let i = 0;
  const tagM = /^[a-zA-Z][\w-]*/.exec(s);
  if (tagM) { c.tag = tagM[0].toLowerCase(); i = tagM[0].length; }
  while (i < s.length) {
    if (s[i] === "#") { const m = /^#([\w-]+)/.exec(s.slice(i)); if (!m) throw new Error("选择器解析失败: " + s); c.hash = m[1]; i += m[0].length; }
    else if (s[i] === ".") { const m = /^\.([\w-]+)/.exec(s.slice(i)); if (!m) throw new Error("选择器解析失败: " + s); c.classes.push(m[1]); i += m[0].length; }
    else if (s[i] === "[") {
      const m = /^\[([\w-]+)(?:=([^\]]*))?\]/.exec(s.slice(i));
      if (!m) throw new Error("选择器解析失败: " + s);
      let op = null, val = null;
      if (m[2] !== undefined) {
        op = "=";
        val = m[2];
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
      }
      c.attrs.push({ name: m[1], op, val });
      i += m[0].length;
    }
    else if (s.startsWith(":not(", i)) { const end = s.indexOf(")", i); if (end < 0) throw new Error("选择器解析失败: " + s); c.nots.push(s.slice(i + 5, end)); i = end + 1; }
    else if (s.startsWith(":checked", i)) { c.checked = true; i += 8; }
    else if (s.startsWith(":disabled", i)) { c.disabled = true; i += 9; }
    else throw new Error("选择器不支持的语法: " + s.slice(i));
  }
  return c;
}
function matchCompound(el, c) {
  if (el.nodeType !== 1) return false;
  if (c.tag && el.localName !== c.tag) return false;
  if (c.hash && el.getAttribute("id") !== c.hash) return false;
  for (const cl of c.classes) if (!el.classList.contains(cl)) return false;
  for (const a of c.attrs) {
    const v = el.getAttribute(a.name);
    if (a.op === null) { if (v === null) return false; }
    else { if (v === null || v !== a.val) return false; }
  }
  for (const n of c.nots) if (matchesSelector(el, n)) return false;
  if (c.checked && !el.checked) return false;
  if (c.disabled && !el.disabled) return false;
  return true;
}
function matchesSelector(el, sel) {
  const groups = parseSelector(sel);
  if (!matchCompound(el, groups[groups.length - 1])) return false;
  let gi = groups.length - 2;
  let node = el.parentNode;
  while (gi >= 0 && node && node.nodeType === 1) {
    if (matchCompound(node, groups[gi])) gi--;
    node = node.parentNode;
  }
  return gi < 0;
}
function queryAll(rootEl, sel) {
  const out = [];
  (function walk(n) {
    for (const c of n.childNodes) {
      if (c.nodeType === 1) {
        if (matchesSelector(c, sel)) out.push(c);
        walk(c);
      }
    }
  })(rootEl);
  return out;
}

/* ---------- document / window 环境 ---------- */
function makeDoc() {
  const doc = {
    nodeType: 9,
    _listeners: {},
    createElement(tag) {
      const el = new StubElement(doc, tag);
      if (String(tag).toLowerCase() === "template") {
        Object.defineProperty(el, "content", {
          get() { return { childNodes: el.childNodes, firstElementChild: el.firstElementChild }; },
          configurable: true,
        });
      }
      return el;
    },
    createTextNode(t) { return new TextNode(t); },
    addEventListener(t, fn) { (doc._listeners[t] = doc._listeners[t] || []).push(fn); },
    removeEventListener() { },
    dispatchEvent(evt) {
      evt.target = evt.target || doc;
      const ls = doc._listeners[evt.type];
      if (ls) ls.slice().forEach(fn => fn.call(doc, evt));
      return true;
    },
    getElementById(id) {
      if (!doc.documentElement) return null;
      return queryAll(doc.documentElement, "#" + id)[0] || null;
    },
    querySelector(sel) { return doc.documentElement ? queryAll(doc.documentElement, sel)[0] || null : null; },
    querySelectorAll(sel) { return doc.documentElement ? queryAll(doc.documentElement, sel) : []; },
  };
  return doc;
}

function fire(el, type, props = {}) {
  const evt = Object.assign({
    type, target: el, currentTarget: el, bubbles: true, cancelable: true,
    defaultPrevented: false, _stopped: false,
    preventDefault() { this.defaultPrevented = true; },
    stopPropagation() { this._stopped = true; },
  }, props);
  el.dispatchEvent(evt);
  return evt;
}

/* ================= 组装环境并加载全站脚本 ================= */
const doc = makeDoc();
const htmlSrc = readFileSync(join(ROOT, "index.html"), "utf8");
const fragNodes = parseHTML(htmlSrc, doc);
const htmlEl = fragNodes.find(n => n.nodeType === 1 && n.localName === "html");
if (!htmlEl) { console.error("✗ index.html 解析失败：未找到 <html>"); process.exit(1); }
doc.documentElement = htmlEl;
doc.body = queryAll(htmlEl, "body")[0] || null;
if (!doc.body) { console.error("✗ index.html 解析失败：未找到 <body>"); process.exit(1); }

function makeLocalStorage() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => { store.set(String(k), String(v)); },
    removeItem: (k) => { store.delete(String(k)); },
    clear: () => { store.clear(); },
    get length() { return store.size; },
  };
}

const sandbox = {
  console: {
    log: () => { }, // 站点脚本的 log 静默；错误才记
    warn: () => { },
    error: (...a) => { errors.push("console.error: " + a.map(String).join(" ")); },
    info: () => { }, debug: () => { },
  },
  location: { hash: "" },
  localStorage: makeLocalStorage(),
  matchMedia: () => ({ matches: false, addEventListener() { }, removeEventListener() { }, addListener() { }, removeListener() { } }),
  requestAnimationFrame: () => 0, // 不执行第二帧回调，保持同步确定性
  cancelAnimationFrame: () => { },
  setTimeout, clearTimeout,
  setInterval: () => 0, clearInterval: () => { },
  URLSearchParams,
  CSS: { escape: (s) => String(s).replace(/[^a-zA-Z0-9_-]/g, "\\$&") },
  confirm: () => confirmResult,
  alert: () => { },
  navigator: { userAgent: "smoke-stub" },
  document: doc,
  innerWidth: 1280,
  scrollTo: () => { },
};
sandbox.window = sandbox;
// window 级事件（hashchange 等）
sandbox._listeners = {};
sandbox.addEventListener = (t, fn) => { (sandbox._listeners[t] = sandbox._listeners[t] || []).push(fn); };
sandbox.removeEventListener = (t, fn) => { const a = sandbox._listeners[t]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } };
sandbox.dispatchEvent = (evt) => {
  const ls = sandbox._listeners[evt.type];
  if (ls) ls.slice().forEach(fn => fn.call(sandbox, evt));
  return true;
};
const ctx = vm.createContext(sandbox);

function loadScript(rel) {
  const p = join(ROOT, rel);
  try {
    vm.runInContext(readFileSync(p, "utf8"), ctx, { filename: rel, timeout: 10000 });
  } catch (e) {
    errors.push(`脚本运行错误 ${rel}: ${e.message}`);
    throw e;
  }
}
const scriptSrcs = [...htmlSrc.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1].replace(/\?.*$/, ""));
if (scriptSrcs.length < 15) { console.error(`✗ index.html 中只解析出 ${scriptSrcs.length} 个脚本`); process.exit(1); }
for (const src of scriptSrcs) loadScript(src);

/* 触发 DOMContentLoaded → CW.app.init() → 首屏渲染 */
doc.dispatchEvent({ type: "DOMContentLoaded", bubbles: false, target: doc });

const CW = sandbox.window.CW;
const D = sandbox.window.COURSE_DATA;
const $ = (s) => doc.querySelector(s);
const go = (hash) => { sandbox.location.hash = hash; CW.app.render(); };

/* ================= 断言 ================= */
const results = [];
function check(name, cond, extra = "") {
  results.push({ name, ok: !!cond, extra });
}

/* 1. 首页 */
const D0 = D;
const nCh = D0.course.chapters.length;
const nSec = D0.course.chapters.reduce((s, id) => s + (D0[id].sections || []).length, 0);
const nQuiz = D0.course.chapters.reduce((s, id) => s + (D0[id].quiz || []).length, 0);
const nLabs = Object.keys(CW.labs || {}).length;
const homeHtml = $("#app").innerHTML;
check("首页渲染出课程标题", $("#app .hero h1") && $("#app .hero h1").textContent.includes("Internet"));
check(`首页统计 ${nCh} 章/${nSec} 节/${nQuiz} 题/${nLabs} 实验`,
  homeHtml.includes(`>${nCh}</b>章`) && homeHtml.includes(`>${nSec}</b>节`) &&
  homeHtml.includes(`${nQuiz}</b>道自测题`) && homeHtml.includes(`>${nLabs}</b>个交互实验`),
  `实际：章=${nCh} 节=${nSec} 题=${nQuiz} 实验=${nLabs}`);
check("侧栏含收藏入口与计数链接", $("#sidebar").innerHTML.includes('href="#/bookmarks"'));

/* 2. rfc 链接统一（第 2 轮任务④） */
check("render.js 内联 rfcN 快捷写法指向 /info/",
  CW.render.inline("[RFC 8200](rfc8200)").includes("https://www.rfc-editor.org/info/rfc8200"));
check("全部数据中不再存在旧路径 /rfc/rfcN",
  !JSON.stringify(D0).includes("rfc-editor.org/rfc/rfc"));

/* 3. 路由遍历 */
const routes = [
  ["#/ch1", "第 1 章"], ["#/ch2/s2", "子网划分"], ["#/ch2/quiz", "自测"],
  ["#/labs", "课堂实验"], ["#/labs/subnet", "子网"], ["#/labs/tokenbucket", "令牌桶"],
  ["#/glossary", "术语索引"], ["#/search?q=OSPF", "全文搜索"], ["#/case", "贯穿案例"],
  ["#/bookmarks", "我的收藏"],
];
for (const [hash, expect] of routes) {
  go(hash);
  const html = $("#app").innerHTML;
  const crumb = $("#tb-crumb").textContent;
  check(`路由 ${hash}`, html.includes(expect) || crumb.includes(expect), `crumb=${crumb}`);
}
for (const hash of ["#/ch9", "#/nope", "#/ch2/s99"]) {
  go(hash);
  check(`路由 ${hash} → 404 页`, $("#app").innerHTML.includes("未找到"));
}
go("#/ch3");
check("章页展开侧栏小节树", $("#sidebar").innerHTML.includes("sec-links"));
check("搜索页说明提及贯穿案例", (() => { go("#/search"); const h = $("#app").innerHTML; go("#/ch1"); return h.includes("贯穿案例"); })());

/* 4. 新实验：令牌桶（独立页 + 章内嵌入 + 场景仿真结果） */
go("#/labs/tokenbucket");
const tbHtml = $("#app").innerHTML;
check("令牌桶实验页含 srTCM/trTCM 说明", tbHtml.includes("srTCM") && tbHtml.includes("trTCM"));
check("令牌桶实验页含整形模式说明（第 3 轮新增）", tbHtml.includes("令牌桶整形") && tbHtml.includes("排队等令牌"));
check("令牌桶初始演算已产出（承诺速率步骤）", $("#tbk-out") && $("#tbk-out").innerHTML.includes("承诺速率"));
const tbkText = () => $("#tbk-sim-out").textContent;
const root_set = (sel, v) => { const el = $(sel); if (el) el.value = v; };
check("默认场景（稳态+突发）应出现黄报文、不出现红", /出现黄报文/.test(tbkText()) && !/出现红报文/.test(tbkText()));
const tbScenes = doc.querySelectorAll(".tbk-scene");
check("场景预设按钮 8 个（4 监管 + 2 整形 + 2 对照）", tbScenes.length === 8, `实际 ${tbScenes.length}`);
fire(tbScenes[0], "click"); // 稳态≈承诺 → 全绿
check("场景「稳态≈承诺」全绿", /全绿/.test(tbkText()) && !/出现黄报文/.test(tbkText()));
fire(tbScenes[2], "click"); // 稳态超承诺 → 迟早见红
check("场景「稳态超承诺」出现红报文", /出现红报文/.test(tbkText()));
fire(tbScenes[3], "click"); // trTCM 超 CIR 未超 PIR → 黄
check("场景 trTCM 超 CIR 未超 PIR 出现黄报文", /出现黄报文/.test(tbkText()) && !/出现红报文/.test(tbkText()));
check("trTCM 场景参数区已切换显示", $("#tbk-tr-params") && $("#tbk-tr-params").style.display !== "none" && $("#tbk-sr-params").style.display === "none");
/* 第 3 轮新增：整形模式（与监管并列切换；期望值经事件驱动+毫秒步进双实现交叉验证，
   见第 3 轮报告——场景 A：48 包全发送、最大时延 56ms；场景 B：1.6M>1M 持续超速率、队列满 8000B 后尾丢弃 21 包） */
fire(tbScenes[4], "click"); // 整形：突发排队平滑
check("整形场景①参数区已切换显示", $("#tbk-sh-params") && $("#tbk-sh-params").style.display !== "none" && $("#tbk-sr-params").style.display === "none" && $("#tbk-tr-params").style.display === "none");
check("整形场景①（突发平滑）全发送无丢弃、最大时延 56ms",
  /发送 48/.test(tbkText()) && /尾丢弃 0/.test(tbkText()) && /最大时延 56 ms/.test(tbkText()) && /整形模型与参数/.test(tbkText()));
/* 第 4 轮新增：整形抖动统计（期望值经事件驱动/毫秒步进/手推时延序列三法交叉验证，见第 4 轮报告） */
check("整形场景①抖动统计在位（相邻差均值 1.8 ms · 标准差 20.5 ms · 范围 0–56 ms）",
  /相邻报文时延差均值）1\.8 ms/.test(tbkText()) && /时延标准差 20\.5 ms/.test(tbkText()) && /0–56 ms/.test(tbkText()));
check("整形场景①逐包表 48 行 + 队列曲线 SVG", doc.querySelectorAll("#tbk-sim-out tbody tr").length === 48 && doc.querySelectorAll("#tbk-sim-out svg").length === 1);
fire(tbScenes[5], "click"); // 整形：持续超速率 → 队列满尾丢弃
check("整形场景②（持续超速率）出现尾丢弃（59 发送/21 丢弃）",
  /发送 59/.test(tbkText()) && /尾丢弃 21/.test(tbkText()) && /最大队列深度 8,000 B/.test(tbkText()));
// 整形输入校验负例：桶深 < 报文 / 队列上限 < 报文
root_set("#tbk-sh-b", "500");
fire($("#tbk-sim"), "click");
check("整形校验：桶深 B < 报文 S 报错", $("#tbk-sim-out .lab-err") && $("#tbk-sim-out").textContent.includes("必须 ≥ 报文大小"));
root_set("#tbk-sh-b", "2000"); root_set("#tbk-sh-q", "500");
fire($("#tbk-sim"), "click");
check("整形校验：队列上限 Q < 报文 S 报错", $("#tbk-sim-out").textContent.includes("队列上限") && $("#tbk-sim-out").textContent.includes("无法入队"));
root_set("#tbk-sh-q", "8000");
fire(tbScenes[1], "click"); // 回到监管「稳态+小突发」，验证模式可切回
check("整形→监管可切回（srTCM 参数区恢复）", $("#tbk-sr-params").style.display !== "none" && $("#tbk-sh-params").style.display === "none" && /出现黄报文/.test(tbkText()));
/* 第 4 轮新增：一键对照（同流量两模式并列表）。期望值三法交叉验证：
   监管侧 srTCM 手推=绿 41/黄 7/红 0（稳态 25 包全绿 + t=250 九包齐至 2 绿 7 黄 + 余 14 包全绿）；
   整形侧=发送 48/丢弃 0/最大时延 56ms/平均 16.625ms/标准差 20.482ms/相邻差均值 84/47≈1.787ms/峰值队列 9,000B。 */
fire(tbScenes[6], "click"); // 一键对照：监管 vs 整形
const cmpText = tbkText();
check("一键对照：监管侧 绿 41 / 黄 7 / 红 0（与手推一致）",
  /绿 41/.test(cmpText) && /黄 7/.test(cmpText) && /红 0/.test(cmpText) && /监管 srTCM（入向 · CAR/.test(cmpText));
check("一键对照：整形侧 发送 48 / 尾丢弃 0、最大时延 56 ms、平均时延 16.6 ms",
  /发送 48/.test(cmpText) && /尾丢弃 0/.test(cmpText) && /最大时延 56 ms/.test(cmpText) && /平均时延 16\.6 ms/.test(cmpText));
check("一键对照：抖动统计（相邻差均值 1.8 ms · 标准差 20.5 ms）+ 峰值队列 9,000 B",
  /相邻报文时延差均值 1\.8 ms/.test(cmpText) && /标准差 20\.5 ms/.test(cmpText) && /峰值队列 9,000 B/.test(cmpText));
check("一键对照：对照解读在位（pp.64–65 部署位置 + 「进的管/出的顺」记法 + RFC/教学模型依据）",
  /pp\.64–65/.test(cmpText) && /进的管/.test(cmpText) && /教学模型/.test(cmpText));
check("一键对照不改动当前模式单选（仍为 srTCM，参数区不跳变）",
  $("#tbk-m-sr").checked === true && $("#tbk-sr-params").style.display !== "none");
/* 第 5 轮：「端系统反应」对照行（s5「预测并验证」note 的实验化）——推荐参数下 红 0/丢弃 0 → 条件式表述 */
check("一键对照：端系统反应行在位（s5 预测并验证 · 红 0/丢 0 → 条件式表述）",
  /端系统反应（s5「预测并验证」）/.test(cmpText) && /若出现红丢包/.test(cmpText) && /本次不丢包/.test(cmpText));
/* 第 5 轮：「按当前参数对照」入口（不重置参数，直接按参数区当前值对照）。
   期望值经独立毫秒步进实现复算（scratch /tmp/opencode/tb5/crosscheck.mjs：先复现 r4
   三法验证值 41/7/0 与 48/56/16.625/20.482/1.787/9000 全一致后才采信新参数结果）：
   监管 CIR=0.5 → 绿 26/黄 10/红 12（手推核对一致，注意黄报文不扣 Tc）；
   整形 Q=8000 → 发送 47/尾丢弃 1/峰值 8,000 B/最大时延 48 ms（t=250 九包 9,000 B > Q，末位 1 包尾丢弃）。 */
root_set("#tbk-cir", "0.5"); root_set("#tbk-sh-q", "8000");
fire(tbScenes[7], "click"); // 按当前参数对照
const cmpNowText = tbkText();
check("按当前参数对照：参数区不被重置（CIR=0.5 / Q=8000 保持）",
  $("#tbk-cir").value === "0.5" && $("#tbk-sh-q").value === "8000");
check("按当前参数对照：监管侧 绿 26 / 黄 10 / 红 12（独立毫秒步进复算）",
  /绿 26/.test(cmpNowText) && /黄 10/.test(cmpNowText) && /红 12/.test(cmpNowText));
check("按当前参数对照：整形侧 发送 47 / 尾丢弃 1、峰值队列 8,000 B、最大时延 48 ms",
  /发送 47/.test(cmpNowText) && /尾丢弃 1/.test(cmpNowText) && /峰值队列 8,000 B/.test(cmpNowText) && /最大时延 48 ms/.test(cmpNowText));
check("按当前参数对照：端系统反应行切换为「红 12 个被丢 / 本次 1 个尾丢弃」表述",
  /红 12 个被丢/.test(cmpNowText) && /本次 1 个尾丢弃/.test(cmpNowText));
go("#/ch6/s5");
const embed = doc.querySelector('[data-lab="tokenbucket"]');
check("第 6 章 s5 嵌入令牌桶实验", !!embed);
check("嵌入实验已挂载（含输出）", embed && embed.innerHTML.includes("承诺速率"));

/* 5. 收藏全流程 */
const st = CW.app.state;
st.bookmarks.push("ch2/s2", "ch3/s4", "ch9/s1"); // 最后一个是坏键
go("#/bookmarks");
let bmHtml = $("#app").innerHTML;
check("收藏页列出 ch2/s2", bmHtml.includes("子网划分、VLSM 与 CIDR"));
check("收藏页列出 ch3/s4", bmHtml.includes("OSPF（上）"));
check("收藏页过滤坏键 ch9/s1", !bmHtml.includes("ch9/s1") && bmHtml.includes("2 条收藏"));
check("收藏页有逐条移除按钮", bmHtml.includes('data-bm="ch2/s2"'));
check("收藏页有「全部清空」按钮（带计数）", bmHtml.includes('id="bm-clear-all"') && bmHtml.includes("全部清空（3）"));
// 全部清空：先拒绝确认
confirmResult = false;
fire($("#bm-clear-all"), "click");
check("清空被拒绝时收藏保留", st.bookmarks.length === 3);
// 再确认清空
confirmResult = true;
fire($("#bm-clear-all"), "click");
check("确认后全部清空", st.bookmarks.length === 0);
check("空态提示", $("#app").innerHTML.includes("还没有收藏"));
// 重新收藏两条并逐条移除
st.bookmarks.push("ch2/s2", "ch5/s1");
go("#/bookmarks");
fire(doc.querySelector('[data-bm="ch2/s2"]'), "click");
check("逐条移除生效", !st.bookmarks.includes("ch2/s2") && st.bookmarks.includes("ch5/s1"));
check("移除后侧栏计数同步", $("#sidebar").innerHTML.includes("收藏 <a href"));

/* 6. 节页收藏按钮 + localStorage 持久化 */
st.bookmarks.length = 0; // 清空上一用例残留，从"未收藏"态开始
go("#/ch5/s1");
const bmBtn = $("#bm-btn");
check("节页有收藏按钮", !!bmBtn);
fire(bmBtn, "click");
let saved = JSON.parse(sandbox.localStorage.getItem("cw.v1.state"));
check("收藏写入 localStorage", saved.bookmarks.includes("ch5/s1"));
check("按钮进入已收藏态", bmBtn.getAttribute("aria-pressed") === "true" && bmBtn.textContent.includes("已收藏"));
fire(bmBtn, "click");
saved = JSON.parse(sandbox.localStorage.getItem("cw.v1.state"));
check("再点取消收藏", !saved.bookmarks.includes("ch5/s1"));

/* 7. 搜索增强 */
go("#/search?q=" + encodeURIComponent("三次握手"));
let sHtml = $("#app").innerHTML;
check("搜索「三次握手」有结果且摘要高亮", sHtml.includes("result-item") && sHtml.includes("<mark>三次握手</mark>"));
go("#/search?q=" + encodeURIComponent("子网划分"));
sHtml = $("#app").innerHTML;
check("搜索结果标题高亮", sHtml.includes("<mark>子网划分</mark>"));
go("#/search?q=" + encodeURIComponent("让路"));
sHtml = $("#app").innerHTML;
check("caseStage 文本入索引（搜「让路」命中第 6 章）", sHtml.includes("result-item") && sHtml.includes("让路") && sHtml.includes("QoS"));
go("#/search?q=" + encodeURIComponent("Dijkstra"));
sHtml = $("#app").innerHTML;
check("搜索命中实验条目", sHtml.includes('href="#/labs/dijkstra"'));

/* 8. 术语过滤 */
go("#/glossary");
const gInp = $("#gloss-filter");
gInp.value = "DSCP";
fire(gInp, "input");
const gList = $("#gloss-list").innerHTML;
check("术语过滤命中 DSCP", gList.includes("DSCP"));
check("术语过滤排除无关术语", !gList.includes("抖动"));

/* 9. 自测全流程：答题→提交批改→逐项解析→最好成绩 localStorage 持久化（第 3 轮：遗留 2/建议 3） */
go("#/ch1/quiz");
const quizQs = D0.ch1.quiz || [];
check("测验题卡数量与数据一致", doc.querySelectorAll(".q-card").length === quizQs.length,
  `实际 ${doc.querySelectorAll(".q-card").length} / 数据 ${quizQs.length}`);
/* 按数据作答：wrongIdx 指定的题故意答错（选一个错误选项），其余全对 */
function quizAnswerAll(wrongIdx) {
  quizQs.forEach((q, qi) => {
    const inputs = doc.querySelectorAll(`input[name="${q.id}"]`);
    const want = qi === wrongIdx ? [(q.answer[0] + 1) % q.options.length] : q.answer;
    inputs.forEach(inp => { inp.checked = want.includes(+inp.value); });
    if (inputs.length) fire(inputs[0], "change"); // 冒泡触发 form 的 change 监听
  });
}
quizAnswerAll(-1);
fire($("#quiz-form"), "submit");
check("全对提交 → 满分批改", $("#quiz-score").textContent.includes(`本次得分 ${quizQs.length} / ${quizQs.length}`), $("#quiz-score").textContent);
check("批改后逐卡显示判定与逐项解析", doc.querySelectorAll(".fb-verdict.good").length === quizQs.length && doc.querySelectorAll(".fb-analysis").length === quizQs.length);
check("正确选项标记 .correct（每题至少 1 处）", doc.querySelectorAll(".q-opts li.correct").length >= quizQs.length);
check("提交按钮与题卡进入禁用态（防重复提交/防批改后改答案）", $("#quiz-submit").disabled === true && doc.querySelector(".q-card").disabled === true);
check("成绩写入 state：best=满分、attempts=1", st.quizzes && st.quizzes.ch1 && st.quizzes.ch1.best === quizQs.length && st.quizzes.ch1.attempts === 1,
  JSON.stringify(st.quizzes && st.quizzes.ch1));
saved = JSON.parse(sandbox.localStorage.getItem("cw.v1.state"));
check("最好成绩持久化到 localStorage（cw.v1.state.quizzes.ch1）",
  saved.quizzes && saved.quizzes.ch1 && saved.quizzes.ch1.best === quizQs.length && saved.quizzes.ch1.total === quizQs.length);
// 重做：故意答错一题 → 本次得分减一，但 best 不被刷低、attempts 累加
fire($("#quiz-retry"), "click");
check("重做后回到未批改态（按钮恢复、无判定残留）", !$("#quiz-submit").disabled && doc.querySelectorAll(".fb-verdict").length === 0);
quizAnswerAll(0);
fire($("#quiz-form"), "submit");
check("二周目答错一题 → 本次得分减一", $("#quiz-score").textContent.includes(`本次得分 ${quizQs.length - 1} / ${quizQs.length}`), $("#quiz-score").textContent);
saved = JSON.parse(sandbox.localStorage.getItem("cw.v1.state"));
check("最好成绩保持满分（不被低分刷低）且 attempts=2、last 记录本次",
  saved.quizzes.ch1.best === quizQs.length && saved.quizzes.ch1.attempts === 2 && saved.quizzes.ch1.last === quizQs.length - 1,
  JSON.stringify(saved.quizzes.ch1));
// 未答完提交：拒绝 confirm 则不批改；确认后批改（缺答计错）
fire($("#quiz-retry"), "click");
const q0 = quizQs[0];
const inputs0 = doc.querySelectorAll(`input[name="${q0.id}"]`);
inputs0.forEach(inp => { inp.checked = q0.answer.includes(+inp.value); });
fire(inputs0[0], "change");
confirmResult = false;
fire($("#quiz-form"), "submit");
check("未答完且拒绝确认 → 不批改（仍可编辑）", !$("#quiz-submit").disabled && $("#quiz-score").textContent === "");
confirmResult = true;
fire($("#quiz-form"), "submit");
check("未答完但确认 → 批改（缺答计错，得分=1）", $("#quiz-submit").disabled === true && $("#quiz-score").textContent.includes("本次得分 1 / " + quizQs.length), $("#quiz-score").textContent);

/* 9b. 第 4 轮新增：测验批改断言扩章——ch6 multi 题部分正确计分（全或无）+ ch8 judge 题（radio） */
go("#/ch6/quiz");
const quizQs6 = D0.ch6.quiz || [];
check("ch6 测验题卡数量与数据一致（6 题）", doc.querySelectorAll(".q-card").length === quizQs6.length,
  `实际 ${doc.querySelectorAll(".q-card").length} / 数据 ${quizQs6.length}`);
check("multi 题渲染 checkbox、single/judge 题渲染 radio（ch6-q4 为 checkbox）",
  doc.querySelector('input[name="ch6-q4"]').type === "checkbox" && doc.querySelector('input[name="ch6-q1"]').type === "radio");
/* 全部答对，仅 multi 题 q4（答案 [0,1,2]）故意只选前两项 → 验证「部分正确」按全或无判错 */
quizQs6.forEach((q) => {
  const inputs = doc.querySelectorAll(`input[name="${q.id}"]`);
  const want = q.id === "ch6-q4" ? q.answer.slice(0, 2) : q.answer;
  inputs.forEach(inp => { inp.checked = want.includes(+inp.value); });
  if (inputs.length) fire(inputs[0], "change");
});
fire($("#quiz-form"), "submit");
check("ch6 multi 题部分正确（3 选 2）→ 判错、总分 5/6（全或无、无部分分）",
  $("#quiz-score").textContent.includes(`本次得分 ${quizQs6.length - 1} / ${quizQs6.length}`), $("#quiz-score").textContent);
const q4card = doc.querySelector('.q-card[data-q="ch6-q4"]');
check("ch6-q4 判定 bad + 选中正确项 .correct×2 + 漏选项 .missed×1",
  q4card && q4card.querySelector(".fb-verdict.bad") &&
  q4card.querySelectorAll(".q-opts li.correct").length === 2 &&
  q4card.querySelectorAll(".q-opts li.missed").length === 1);
check("ch6-q4 explain 逐项渲染（4 项）+ 综合解析在位",
  q4card && q4card.querySelectorAll("[data-fb] ul li").length === 4 &&
  q4card.querySelector(".fb-analysis").textContent.includes("行为合同"));
go("#/ch8/quiz");
const quizQs8 = D0.ch8.quiz || [];
check("ch8 测验题卡数量与数据一致（7 题）", doc.querySelectorAll(".q-card").length === quizQs8.length,
  `实际 ${doc.querySelectorAll(".q-card").length} / 数据 ${quizQs8.length}`);
/* judge 题 q7（答案 [1]=错误）故意答「正确」（[0]），其余全对 → 6/7 */
quizQs8.forEach((q) => {
  const inputs = doc.querySelectorAll(`input[name="${q.id}"]`);
  const want = q.id === "ch8-q7" ? [0] : q.answer;
  inputs.forEach(inp => { inp.checked = want.includes(+inp.value); });
  if (inputs.length) fire(inputs[0], "change");
});
fire($("#quiz-form"), "submit");
check("ch8 judge 题答错 → 本次得分 6 / 7", $("#quiz-score").textContent.includes("本次得分 6 / 7"), $("#quiz-score").textContent);
const q7card = doc.querySelector('.q-card[data-q="ch8-q7"]');
check("ch8-q7（judge）判定 bad + explain 2 项（含 pp.8 原文引句）+ 解析在位",
  q7card && q7card.querySelector(".fb-verdict.bad") &&
  q7card.querySelectorAll("[data-fb] ul li").length === 2 &&
  q7card.querySelector("[data-fb]").textContent.includes("不再经过 P2P 网络") &&
  q7card.querySelector(".fb-analysis").textContent.includes("出发点"));
/* 第 5 轮任务 3：测验批改全章遍历（数据驱动）——8 章 × 全对提交 → 满分，
   覆盖全部 53 题 answer 一致性批改（ch1/ch6/ch8 判分语义已在上文深覆盖；
   此处补全 ch2/ch3/ch4/ch5/ch7 与全部题型的桩级批改路径，浏览器侧另有真实事件链遍历）。 */
const sweepBad = [];
let sweepTotal = 0;
for (const chId of D0.course.chapters) {
  go(`#/${chId}/quiz`);
  const qs = D0[chId].quiz || [];
  sweepTotal += qs.length;
  const nCards = doc.querySelectorAll(".q-card").length;
  if (nCards !== qs.length) { sweepBad.push(`${chId} 题卡 ${nCards}≠${qs.length}`); continue; }
  qs.forEach((q) => {
    const inputs = doc.querySelectorAll(`input[name="${q.id}"]`);
    inputs.forEach(inp => { inp.checked = q.answer.includes(+inp.value); });
    if (inputs.length) fire(inputs[0], "change");
  });
  fire($("#quiz-form"), "submit");
  const scoreTxt = $("#quiz-score").textContent;
  const goodN = doc.querySelectorAll(".fb-verdict.good").length;
  if (!scoreTxt.includes(`本次得分 ${qs.length} / ${qs.length}`) || goodN !== qs.length) {
    sweepBad.push(`${chId} :: ${scoreTxt} good=${goodN}`);
  }
}
check(`测验全章遍历：8 章各全对 → 满分 + 逐卡 good（共 ${sweepTotal} 题）`, sweepBad.length === 0, sweepBad.join("; "));
check("测验遍历覆盖 8 章共 53 题（与首页统计一致）",
  D0.course.chapters.length === 8 && sweepTotal === 53, `章=${D0.course.chapters.length} 题=${sweepTotal}`);

/* 10. 动画挂载（prefers-reduced-motion=false → 生成控制条） */
go("#/ch7/s4");
const figs = doc.querySelectorAll(".animfig");
check("第 7 章 s4 有动画图", figs.length > 0);
check("动画全部完成挂载", figs.length > 0 && figs.every(f => f.getAttribute("data-anim-mounted") === "1"));
check("动画控制条已生成（含暂停按钮）", figs.length > 0 && !!figs[0].querySelector("[data-anim-pause]"));

/* 10b. 第 2 轮新增：ch7/s7 ISATAP 补充内容 */
go("#/ch7/s7");
const s7Html = $("#app").innerHTML;
check("s7 含 ISATAP 实例演算补充块", s7Html.includes("ISATAP 寻址实例演算") && s7Html.includes("0000:5EFE:C000:0282"));
check("s7 含 6to4 实例演算段", s7Html.includes("6to4 实例演算补充") && s7Html.includes("2002:8001:0203::/48"));
const s7figs = doc.querySelectorAll(".animfig");
check("s7 ISATAP 时序动画已渲染并挂载（1 幅）", s7figs.length === 1 && s7figs[0].getAttribute("data-anim-mounted") === "1");
check("s7 动画字幕机制可用（cap 元素存在）", s7figs.some(f => f.querySelector("[data-cap]")));

/* 11. 其它实验可挂载 */
for (const labId of ["subnet", "lpm", "dijkstra", "pim", "ipv6addr"]) {
  go("#/labs/" + labId);
  const root = $("#lab-root");
  check(`实验 ${labId} 挂载产出内容`, root && root.innerHTML.length > 200);
}

/* ================= 报告 ================= */
console.log("== 冒烟测试结果（零依赖 DOM 桩） ==");
let fail = 0;
for (const r of results) {
  if (!r.ok) { fail++; console.log(`  ✗ ${r.name} ${r.extra}`); }
}
console.log(`${results.length - fail}/${results.length} 通过`);
if (errors.length) {
  console.log("\n== 运行期错误 ==");
  errors.forEach(e => console.log("  " + e));
} else {
  console.log("运行期 0 错误（无 console.error、无未捕获异常）。");
}
process.exit(fail || errors.length ? 1 : 0);
