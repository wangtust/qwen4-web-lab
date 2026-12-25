const app = document.querySelector('#app')
const query = document.querySelector('#query')
const viewer = document.querySelector('#viewer')
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const go = route => { location.hash = route }
Object.assign(window,{esc,go})
const store = (key, value) => {
  try {
    if (value !== undefined) localStorage.setItem(key,JSON.stringify(value))
    return JSON.parse(localStorage.getItem(key))
  } catch { return null }
}
const favorites = new Set(store('world-favorites') || [])
window.saved = id => favorites.has(id)
window.save = id => {
  if (saved(id)) favorites.delete(id)
  else favorites.add(id)
  store('world-favorites',[...favorites])
  if (location.hash === '#saved') render()
}
const byId = id => STORIES.find(s => s.id === id)
const photos = STORIES.flatMap(s => s.images.map(photo => ({...photo,story:s})))
let currentPhoto = 0
function showPhoto(index) {
  currentPhoto = (index + photos.length) % photos.length
  const photo = photos[currentPhoto]
  const img = viewer.querySelector('img')
  img.src = photo.src
  img.alt = photo.caption
  const credit = photo.url ? '<a href="'+esc(photo.url)+'" target="_blank" rel="noopener">'+esc(photo.credit)+' ↗</a>' : esc(photo.credit)
  viewer.querySelector('.image-info').innerHTML = '<b>'+esc(photo.caption)+'</b><p>'+esc(photo.detail)+'</p><p>'+credit+' · <a href="#read/'+photo.story.id+'">'+esc(photo.story.title)+'</a></p>'
}
window.openImage = src => {
  const index = photos.findIndex(p => p.src === src)
  if (index < 0) return
  showPhoto(index)
  if (!viewer.open) viewer.showModal()
}
viewer.querySelector('.close').onclick = () => viewer.close()
viewer.querySelector('.prev').onclick = () => showPhoto(currentPhoto-1)
viewer.querySelector('.next').onclick = () => showPhoto(currentPhoto+1)
viewer.addEventListener('click', e => { if (e.target === viewer || e.target.closest('a')) viewer.close() })
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showPhoto(currentPhoto-1)
  if (e.key === 'ArrowRight') showPhoto(currentPhoto+1)
})
const featured = ['amsterdam','hospitality','berlin','silk','sugar','spice','time'].filter(byId)
let slide = 0
let category = '全部'
function spotlight() {
  const s = byId(featured[slide])
  const src = s.id === 'amsterdam' ? 'assets/hero.webp' : s.images[0].src
  const intro = s.id === 'amsterdam' ? '十七世纪的阿姆斯特丹向沼泽地扩张。沿着运河，从商人的住宅走到码头，看水道如何改变一座城市的生活。' : s.summary
  return '<div class="hero" style="background-image:url('+src+')"><div class="hero-copy"><div>'+esc(s.place)+' · '+esc(s.period)+'</div><h1>'+esc(s.title)+'</h1><p>'+esc(intro)+'</p><a class="cta" href="#read/'+s.id+'">阅读专题 →</a></div><div class="slides"><button data-slide="-1" aria-label="上一专题">‹</button>'+featured.map((id,i)=>'<button class="dot" aria-pressed="'+(slide===i)+'" data-index="'+i+'" aria-label="'+esc(byId(id).title)+'"></button>').join('')+'<button data-slide="1" aria-label="下一专题">›</button></div></div>'
}
function cards(list) {
  return '<div class="cards">'+list.map(s=>'<a class="card" href="#read/'+s.id+'"><img src="'+s.images[0].src+'" alt="'+esc(s.images[0].caption)+'"><h3>'+esc(s.title)+'</h3><p>'+esc(s.place)+' · '+esc(s.period)+'</p></a>').join('')+'</div>'
}
// 今日推荐：按当天日期确定性选一篇，「换一篇」在会话内随机重选
let todayShift = 0
function todayPick() {
  const seed = Math.floor(Date.now() / 86400000)
  const s = STORIES[(seed + todayShift) % STORIES.length]
  const d = new Date()
  return '<section class="todaysec"><div class="todaypick">' +
    '<span class="todaypick-date">' + (d.getMonth() + 1) + '月' + d.getDate() + '日</span>' +
    '<span class="todaypick-label">今日推荐</span>' +
    '<a class="todaypick-link" href="#read/' + s.id + '">' + esc(s.title) + ' →</a>' +
    '<button type="button" class="todaypick-swap" data-today title="换一篇">换一篇 ↻</button>' +
    '<p>' + esc(s.summary) + '</p>' +
    '</div></section>'
}
function explore() {
  const options = ['全部',...new Set(STORIES.map(s=>s.theme))]
  const filtered = STORIES.filter(s=>category==='全部'||s.theme===category)
  return '<div class="heading"><h2>专题探索</h2><div class="filters">'+options.map(key=>'<button data-category="'+key+'" aria-pressed="'+(key===category)+'">'+key+'</button>').join('')+'</div></div>'+cards(filtered)
}
function home() {
  const groups = ['世界风俗','欧洲历史','跨洲贸易']
  const volumes = groups.map(group => {
    const stories = STORIES.filter(s=>s.group===group)
    const entries = stories.map(s=>'<a href="#read/'+s.id+'">'+esc(s.title)+'<span>'+esc(s.place)+' · '+esc(s.period)+' · '+s.sections.length+'节</span></a>')
    return '<details><summary>'+group+' <span>'+stories.length+'篇</span></summary>'+entries.join('')+'</details>'
  })
  const tot = STORIES.reduce((a,s)=>({p:a.p+(s.people||[]).length,e:a.e+(s.events||[]).length,i:a.i+s.images.length,r:a.r+(s.sources||[]).length}),{p:0,e:0,i:0,r:0})
  const band = '<section class="statsband" aria-label="站点数据">'+
    '<div><b>'+STORIES.length+'</b>篇专题</div><div><b>'+tot.p+'</b>位人物</div><div><b>'+tot.e+'</b>条事件</div><div><b>'+tot.i+'</b>幅图</div><div><b>'+tot.r+'</b>条参考</div></section>'
  return '<div id="spotlight">'+spotlight()+'</div>'+band+todayPick()+'<section class="randombar"><button class="randombtn" data-random>随便看看 →</button></section><section id="explore">'+explore()+'</section><section class="directory"><h2>分卷目录</h2>'+volumes.join('')+'</section>'
}
function render() {
  const [route, id] = location.hash.slice(1).split('/')
  const story = byId(id)
  const nav = route === 'read' || !route ? 'home' : route
  document.querySelectorAll('.mast nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+nav?'page':'false'))
  if (route !== 'search') query.value = ''
  let content
  if (route === 'read' && story) content = renderReader(story)
  else if (route === 'timeline') content = renderTimeline()
  else if (route === 'gallery') content = renderGallery()
  else if (route === 'atlas') content = renderAtlas()
  else if (route === 'glossary') content = renderGlossary()
  else if (route === 'about') content = renderAbout()
  else if (route === 'search') {
    try { query.value = decodeURIComponent(id||'') } catch {query.value=''}
    content = searchResults(query.value)
  } else if (route === 'saved') {
    const list = STORIES.filter(s=>saved(s.id))
    content = '<section><h1>我的收藏</h1>'+(list.length?cards(list):'<p>打开一篇专题，点击收藏即可在这里找到它。</p><a href="#home">探索专题 →</a>')+'</section>'
  } else content = home()
  document.title = story ? story.title+' · 世界人的一天' : '世界人的一天'
  app.innerHTML = content
  window.scrollTo(0,0)
}
document.getElementById('search-form').onsubmit = e => {
  e.preventDefault()
  go(query.value.trim()?'search/'+encodeURIComponent(query.value.trim()):'home')
}
app.addEventListener('click',e=>{
  const btn = e.target.closest('button')
  if (!btn) return
  const data = btn.dataset
  if (data.category) {
    category = data.category
    document.querySelector('#explore').innerHTML = explore()
    document.querySelector('[data-category="'+category+'"]').focus({preventScroll:true})
  } else if (data.slide || data.index) {
    slide = data.index ? +data.index : (slide+Number(data.slide)+featured.length)%featured.length
    document.querySelector('#spotlight').innerHTML = spotlight()
  } else if (data.today !== undefined) {
    todayShift = (todayShift + 1 + Math.floor(Math.random()*(STORIES.length-1))) % STORIES.length
    const sec = document.querySelector('.todaysec')
    if (sec) sec.outerHTML = todayPick()
  } else if (data.random !== undefined) {
    const s = STORIES[Math.floor(Math.random()*STORIES.length)]
    go('read/'+s.id)
  }
})
// 夜间模式
const themeBtn = document.getElementById('theme-toggle')
const applyTheme = t => {
  document.documentElement.dataset.theme = t
  themeBtn.textContent = t === 'night' ? '日' : '夜'
  themeBtn.setAttribute('aria-pressed', String(t === 'night'))
  const tc = document.querySelector('meta[name=theme-color]')
  if (tc) tc.setAttribute('content', t === 'night' ? '#181512' : '#faf7f0')
  store('world-theme', t)
}
applyTheme(store('world-theme') || 'day')
themeBtn.onclick = () => applyTheme(document.documentElement.dataset.theme === 'night' ? 'day' : 'night')

window.addEventListener('hashchange',()=>{render();app.focus({preventScroll:true})})
render()

// 离线支持（仅 http(s) 环境注册；file:// 自动跳过）
const canSW = location.protocol === 'https:' ||
  (location.protocol === 'http:' && (location.hostname === 'localhost' || location.hostname === '127.0.0.1'))
if ('serviceWorker' in navigator && canSW) {
  navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
