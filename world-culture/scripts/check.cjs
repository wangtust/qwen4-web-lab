const fs = require("node:fs")
const vm = require("node:vm")
const assert = require('node:assert/strict')
// r4 白名单：以下 2 条 CASS 域来源 https 证书无效且 https 侧经 WAF 返回 403（2026-12-31 复测），
// Wayback 无快照（archive.org API 确认）；http 侧用浏览器 UA 复测 200 且内容在位。
// 故允许其以 http 引用，详见 reports/world-culture-round4.md。
const HTTP_WHITELIST = new Set([
  "http://hrczh.cass.cn/lszg/lszg_wscl/202502/t20250218_5846864.shtml",
  "http://bjs.cssn.cn/mp/mp_2/202409/t20240923_5992488.shtml"
])
const context = {STORIES:[]}
context.window = context
vm.createContext(context)
for(const file of fs.readdirSync('chapters').filter(s=>s.endsWith('.js'))){
  try {vm.runInContext(fs.readFileSync('chapters/'+file,'utf8'),context,{timeout:500})}
  catch(e){console.log(file,e.message)}
}
let count=0
for(const s of context.STORIES){
  try{
    const content=s.sections.flatMap(section=>section.paragraphs).join('')
    const length=(content.match(/[\u4e00-\u9fff]/g)||[]).length
    count+=length
    const refs=[...content.matchAll(/［(\d+)］/g)].map(x=>+x[1])
    console.log(s.id,length,s.sections.length,s.events.length,s.quiz.length,s.sources.length,[...new Set(refs)])
    assert(s.sources.every(o=>o.url.startsWith('https://') || HTTP_WHITELIST.has(o.url)))
    assert(s.quiz.every(q=>q.options[q.answer] && q.why && q.q))
    assert(refs.every(n=>n<=s.sources.length))
  } catch(e){console.log(s.id,e.message)}
}
console.log('Total',count)
vm.runInContext(fs.readFileSync('js/catalog.js','utf8'),context)
const pics=context.STORIES.flatMap(s=>s.images)
console.log('photos',pics.length,pics.filter(p=>p.url).length)
assert(pics.every(p=>fs.existsSync(p.src)))
