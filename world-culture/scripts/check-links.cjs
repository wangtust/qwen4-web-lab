#!/usr/bin/env node
/*!
 * check-links.cjs —— 引注链接体检（每轮优化前后各跑一次）
 * ------------------------------------------------------------------
 * 流程：vm 载入 chapters/*.js 收集全部 sources → 并发 curl（带浏览器 UA、跟随重定向）
 *       → 按状态码分类报告。对已知反爬主机设白名单（每条附核实方式与日期）。
 *       首轮 http=0/5xx 的链接会进入串行重试队列（代理限流或瞬时故障多为此类）。
 *
 * 用法：
 *   node scripts/check-links.cjs            全量体检
 *   node scripts/check-links.cjs zhenghe    只体检指定章节（可多个）
 *   node scripts/check-links.cjs --json     输出 JSON（供流水线消费）
 *
 * 退出码：0 = 无需处理；1 = 存在死链或未知状态（需人工复核）。
 */
'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const { spawn } = require('node:child_process');

// ---- 反爬白名单：对脚本返回 403/405/409/412/429/503，但站点存活、浏览器可正常访问 ----
// 每条必须附注核实方式与日期。新增前先手工验证：① 深链返回 WAF 挑战/拦截页而非 404；
// ② 同主机首页（或另一路径）可达。宁可漏白不可错白——错白会放过真死链。
const WHITELIST = [
  // 第 1 轮遗留（2026-12-29 复核）
  { host: /(^|\.)unesco\.org$/, note: 'UNESCO WAF 对脚本 403，浏览器正常（第 1 轮复核；2026-12-30 复测深链 200）' },
  { host: /(^|\.)amsterdam\.nl$/, note: '阿姆斯特丹市政府站反爬，浏览器正常（第 1 轮复核）' },
  { host: /(^|\.)sciencedirect\.com$/, note: 'Elsevier 摘要页对脚本 403，浏览器正常（第 1 轮复核）' },
  { host: /(^|\.)cambridge\.org$/, note: 'Cambridge 博客对脚本 403，浏览器正常（第 1 轮复核）' },
  // 2026-12-30 全量体检新增：均经「WAF 挑战页/整站拦截」双重核实（挑战页含 cf_chl_opt/AwsWaf/challenge 字样，或首页同拒）
  { host: /(^|\.)britannica\.com$/, note: 'Cloudflare 挑战页（2026-12-30 实测）' },
  { host: /(^|\.)pnas\.org$/, note: 'Cloudflare 挑战页（2026-12-30 实测）' },
  { host: /(^|\.)historicengland\.org\.uk$/, note: 'Cloudflare 挑战页（2026-12-30 实测）' },
  { host: /(^|\.)iranicaonline\.org$/, note: 'Cloudflare 挑战页（2026-12-30 实测）' },
  { host: /(^|\.)timeanddate\.com$/, note: 'Cloudflare 挑战页（2026-12-30 实测）' },
  { host: /(^|\.)metmuseum\.org$/, note: '限流 429，浏览器正常（2026-12-30 实测）' },
  { host: /(^|\.)perseus\.tufts\.edu$/, note: '自建反爬「Please update your browser」403 页；深链可达（2026-12-30 实测）' },
  { host: /(^|\.)doi\.org$/, note: 'DOI 解析跳转到出版商 WAF（Brill 为 AWS WAF 验证码、Viator 为 403）；doi.org 本身 200（2026-12-30 实测）' },
  { host: /(^|\.)loebclassics\.com$/, note: 'AWS WAF 验证码页（2026-12-30 实测）' },
  { host: /(^|\.)aj\.xhu\.edu\.cn$/, note: '412 + JS 挑战页（2026-12-30 实测）' },
  { host: /(^|\.)britishmuseum\.org$/, note: '整站拦截（首页与深链同拒，2026-12-30 实测）' },
  { host: /(^|\.)parliament\.uk$/, note: '整站拦截（含 heritagecollections 子域，2026-12-30 实测）' },
  { host: /(^|\.)history\.ac\.uk$/, note: '整站拦截（reviews.history.ac.uk，2026-12-30 实测）' },
  { host: /(^|\.)millsarchive\.org$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)kew\.org$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)rsc\.org$/, note: '整站拦截（books.rsc.org，2026-12-30 实测）' },
  { host: /(^|\.)iop\.org$/, note: '整站拦截（iopscience.iop.org，2026-12-30 实测）' },
  { host: /(^|\.)sagepub\.com$/, note: '整站拦截（journals.sagepub.com，2026-12-30 实测）' },
  { host: /(^|\.)ccpl\.org$/, note: '整站拦截（查尔斯顿县立图书馆，2026-12-30 实测）' },
  { host: /(^|\.)levistrauss\.com$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)meissen\.com$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)aboutmanchester\.co\.uk$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)manchesterhistory\.net$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)raggeduniversity\.co\.uk$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)historyofinformation\.com$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)themorgan\.org$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)irishfamine\.ie$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)president\.ie$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)apsnet\.org$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)etymonline\.com$/, note: '整站拦截（2026-12-30 实测）' },
  { host: /(^|\.)dol\.gov$/, note: '首页 301 存活；深层 PDF 被 WAF 拦（2026-12-30 实测）' },
  { host: /(^|\.)royalasiaticsociety\.org$/, note: '整站 409（首页同拒，2026-12-30 实测）' },
  { host: /(^|\.)theguardian\.com$/, note: '对脚本返回 403（bot 防护）；2011 年稳定报道，神话事实另见白名单外 [18][24] 互证（2026-12-30 实测）' },
];

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const TIMEOUT = 30;          // 单链接秒数
const CONCURRENCY = 6;       // 并发数（过高会触发本地代理限流，产生假 http=0）
const RETRIES = 2;           // http=0/5xx 的串行重试次数
const RETRY_DELAY = 3000;    // 重试间隔毫秒

const args = process.argv.slice(2);
const jsonOut = args.includes('--json');
const only = args.filter(a => !a.startsWith('--'));

// ---- 收集引注 ----
const context = { STORIES: [] };
context.window = context;
vm.createContext(context);
const files = fs.readdirSync('chapters').filter(s => s.endsWith('.js')).sort();
for (const file of files) {
  const id = file.replace(/\.js$/, '');
  if (only.length && !only.includes(id)) continue;
  try { vm.runInContext(fs.readFileSync('chapters/' + file, 'utf8'), context, { timeout: 500 }); }
  catch (e) { console.error('[载入失败] ' + file + ': ' + e.message); process.exitCode = 1; }
}
const seen = new Map(); // url -> [{chapter,idx,name}]
for (const s of context.STORIES) {
  (s.sources || []).forEach((src, i) => {
    if (!seen.has(src.url)) seen.set(src.url, []);
    seen.get(src.url).push({ chapter: s.id, idx: i + 1, name: src.name });
  });
}
const urls = [...seen.keys()];

// ---- 探测 ----
function probe(url) {
  return new Promise(resolve => {
    const p = spawn('curl', [
      '-sS', '-L', '-o', '/dev/null',
      '--max-time', String(TIMEOUT),
      '-A', UA,
      '-H', 'Accept-Language: en,zh-CN;q=0.9',
      '-w', '%{http_code}\t%{url_effective}',
      url
    ], { timeout: (TIMEOUT + 5) * 1000 });
    let out = '';
    p.stdout.on('data', d => out += d);
    p.stderr.on('data', () => {});
    p.on('close', code => {
      const [http, effective] = out.split('\t');
      resolve({ url, http: parseInt(http, 10) || 0, effective: effective || '', exit: code });
    });
    p.on('error', () => resolve({ url, http: 0, effective: '', exit: -1 }));
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

function classify(r) {
  if (r.http >= 200 && r.http < 400) return 'OK';
  let host = '';
  try { host = new URL(r.url).hostname; } catch (e) { return 'ERROR'; }
  const whitelisted = WHITELIST.some(w => w.host.test(host));
  if ([403, 405, 409, 412, 429, 503].includes(r.http) && whitelisted) return 'BLOCKED-OK';
  if (r.http === 404 || r.http === 410) return 'DEAD';
  if (r.http === 0) return 'ERROR';
  return 'CHECK';
}

async function pool(items, limit, fn) {
  const results = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

(async () => {
  if (!jsonOut) console.log('体检 ' + urls.length + ' 条唯一链接（' + files.length + ' 个章节文件）…');
  let results = await pool(urls, CONCURRENCY, probe);

  // 串行重试：http=0（多为代理限流/瞬时故障）与 5xx
  let retryIdx = [];
  results.forEach((r, i) => { if (r.http === 0 || r.http >= 500) retryIdx.push(i); });
  for (let attempt = 1; attempt <= RETRIES && retryIdx.length; attempt++) {
    if (!jsonOut) console.log('第 ' + attempt + ' 轮串行重试 ' + retryIdx.length + ' 条（http=0/5xx）…');
    const next = [];
    for (const i of retryIdx) {
      await sleep(RETRY_DELAY);
      const r = await probe(urls[i]);
      if (r.http === 0 || r.http >= 500) next.push(i); else results[i] = r;
    }
    retryIdx = next;
  }

  const byStatus = { OK: [], 'BLOCKED-OK': [], DEAD: [], CHECK: [], ERROR: [] };
  for (const r of results) {
    r.status = classify(r);
    r.refs = seen.get(r.url) || [];
    byStatus[r.status].push(r);
  }
  if (jsonOut) {
    console.log(JSON.stringify({ total: urls.length, ...byStatus }, null, 2));
  } else {
    const label = { OK: '✅ 可达', 'BLOCKED-OK': '🔒 反爬白名单（浏览器可达）', DEAD: '💀 死链（需替换）', CHECK: '⚠️ 未知状态（需复核）', ERROR: '💥 请求失败（需复核）' };
    for (const key of ['DEAD', 'CHECK', 'ERROR', 'BLOCKED-OK', 'OK']) {
      const list = byStatus[key];
      if (!list.length) continue;
      console.log('\n== ' + label[key] + '：' + list.length + ' 条 ==');
      for (const r of list) {
        const where = r.refs.map(x => x.chapter + '[' + x.idx + ']').join(', ');
        console.log('  ' + r.http + ' ' + r.url + (key === 'OK' ? '' : '\n      ← ' + where));
        if (key === 'BLOCKED-OK') {
          const w = WHITELIST.find(w => w.host.test(new URL(r.url).hostname));
          if (w) console.log('      白名单理由：' + w.note);
        }
      }
    }
    const bad = byStatus.DEAD.length + byStatus.CHECK.length + byStatus.ERROR.length;
    console.log('\n汇总：' + urls.length + ' 条 | ✅' + byStatus.OK.length + ' | 🔒' + byStatus['BLOCKED-OK'].length + ' | 💀' + byStatus.DEAD.length + ' | ⚠️' + byStatus.CHECK.length + ' | 💥' + byStatus.ERROR.length);
    if (bad) { console.log('存在需处理链接，退出码 1'); process.exitCode = 1; }
    else console.log('全部通过，退出码 0');
  }
})();
