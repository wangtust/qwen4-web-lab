const fs = require("node:fs")
const vm = require("node:vm")
const assert = require('node:assert/strict')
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
    assert(s.sources.every(o=>o.url.startsWith('https://')))
    assert(s.quiz.every(q=>q.options[q.answer] && q.why && q.q))
    assert(refs.every(n=>n<=s.sources.length))
  } catch(e){console.log(s.id,e.message)}
}
console.log('Total',count)
vm.runInContext(fs.readFileSync('js/catalog.js','utf8'),context)
const pics=context.STORIES.flatMap(s=>s.images)
console.log('photos',pics.length,pics.filter(p=>p.url).length)
assert(pics.every(p=>fs.existsSync(p.src)))
