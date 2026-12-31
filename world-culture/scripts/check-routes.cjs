/* check-routes.cjs —— jsdom 路由级冒烟测试
 * ------------------------------------------------------------------
 * 用 jsdom 载入 index.html 与全部脚本，对 home/read/atlas/glossary/
 * timeline/gallery/saved/search 八个路由做渲染断言（不启动服务器、无网络请求）。
 * 依赖：jsdom（项目不带 node_modules；可在任意 scratch 目录 npm i jsdom，
 * 然后以 NODE_PATH=<scratch>/node_modules node scripts/check-routes.cjs 运行）。
 * 退出码：0 = 全绿；1 = 有失败断言。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const ROOT = require('path').join(__dirname, '..') + '/';
const html = fs.readFileSync(ROOT + 'index.html', 'utf8');
const dom = new JSDOM(html, {
  runScripts: 'outside-only',
  url: 'file://' + ROOT + 'index.html',
  pretendToBeVisual: true,
});
const w = dom.window;
// 环境桩：jsdom 缺失的浏览器 API
w.matchMedia = w.matchMedia || (q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
w.IntersectionObserver = w.IntersectionObserver || class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} };
w.ResizeObserver = w.ResizeObserver || class { observe() {} unobserve() {} disconnect() {} };
w.scrollTo = w.scrollTo || (() => {});

w.eval('window.STORIES = [];'); // index.html 的 inline 脚本在 outside-only 模式下不执行，手动初始化
const order = fs.readdirSync(ROOT + 'chapters').filter(f => f.endsWith('.js')).sort()
  .map(f => 'chapters/' + f)
  .concat(['js/catalog.js', 'js/reader.js', 'js/timeline.js', 'js/gallery.js', 'js/search.js', 'js/atlas.js', 'js/glossary.js', 'js/about.js', 'js/app.js']);
for (const f of order) {
  try { w.eval(fs.readFileSync(ROOT + f, 'utf8')); }
  catch (e) { console.log('[载入失败] ' + f + ': ' + e.message); process.exitCode = 1; }
}

let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name + (extra ? ' —— ' + extra : '')); }
}
function includes(hay, needle, name) { ok(name + ' 含「' + needle + '」', String(hay).includes(needle)); }

// 1. 数据层
ok('STORIES 共 37 篇', w.STORIES.length === 37, '实际 ' + w.STORIES.length);
const horse = w.STORIES.find(s => s.id === 'horse');
ok('horse 章存在', !!horse);
ok('horse 6 节 / 15 事件 / 6 人物 / 4 测验 / 26 来源',
  horse && horse.sections.length === 6 && horse.events.length === 15 && horse.people.length === 6 && horse.quiz.length === 4 && horse.sources.length === 26,
  horse && [horse.sections.length, horse.events.length, horse.people.length, horse.quiz.length, horse.sources.length].join('/'));
// r4 白名单：2 条 CASS 域来源 https 证书无效且 https 侧 403、无 Wayback 快照，http 复测 200（详见 check.cjs 与 r4 报告）
const HTTP_OK_WHITELIST = new Set([
  'http://hrczh.cass.cn/lszg/lszg_wscl/202502/t20250218_5846864.shtml',
  'http://bjs.cssn.cn/mp/mp_2/202409/t20240923_5992488.shtml'
]);
ok('horse 来源全 https 或 r4 白名单', horse && horse.sources.every(s => s.url.startsWith('https://') || HTTP_OK_WHITELIST.has(s.url)));
ok('horse 配图 4 张且文件存在', horse.images.length === 4 && horse.images.every(p => fs.existsSync(path.join(ROOT, p.src))), horse.images.map(p => p.src).join(','));
ok('catalog 挂接：horse 分组/主题', horse.group === '跨洲贸易' && horse.theme === '战争与政治', horse.group + '/' + horse.theme);
ok('related 互参：horse↔silk/gunpowder', (horse.related || []).includes('silk') && (horse.related || []).includes('gunpowder'));
const wine = w.STORIES.find(s => s.id === 'wine');
ok('wine 章存在', !!wine);
ok('wine 5 节 / 6 事件 / 4 人物 / 4 测验 / 11 来源',
  wine && wine.sections.length === 5 && wine.events.length === 6 && wine.people.length === 4 && wine.quiz.length === 4 && wine.sources.length === 11,
  wine && [wine.sections.length, wine.events.length, wine.people.length, wine.quiz.length, wine.sources.length].join('/'));
ok('wine 来源全 https', wine && wine.sources.every(s => s.url.startsWith('https://')));
ok('wine 配图 6 张且文件存在（r5 增 2 场景示意）', wine.images.length === 6 && wine.images.every(p => fs.existsSync(path.join(ROOT, p.src))), wine.images.map(p => p.src).join(','));
ok('related 互参：wine↔beer/sugar', (wine.related || []).includes('beer') && (wine.related || []).includes('sugar'));
// r5：beer 章场景示意插画在位
const beer = w.STORIES.find(s => s.id === 'beer');
ok('beer 配图 4 张且文件存在（r5 增 1 场景示意）', beer && beer.images.length === 4 && beer.images.every(p => fs.existsSync(path.join(ROOT, p.src))), beer && beer.images.map(p => p.src).join(','));
ok('beer r5 新图 e25-3 在位', beer && beer.images.some(p => (p.src || '').includes('e25-3.webp')));

// 2. 路由：home
w.location.hash = '#home'; w.eval('render()');
const home = w.document.querySelector('#app').innerHTML;
includes(home, '37', 'home 统计篇数');
includes(home, '马：从草原到火药时代', 'home 卡片');

// 3. 路由：read/horse
w.location.hash = '#read/horse'; w.eval('render()');
const read = w.document.querySelector('#app').innerHTML;
includes(read, '波泰：驯化的第一桩「公案」', 'read/horse 节标题');
includes(read, '站赤与最后的驰骤', 'read/horse 末节');
includes(read, 'e35-0.webp', 'read/horse 配图');
includes(read, '克罗扬蒂', 'read/horse 正文');
includes(read, '测验', 'read/horse 测验');
w.location.hash = '#read/wine'; w.eval('render()');
const readW = w.document.querySelector('#app').innerHTML;
includes(readW, '陶片山：一座用碎瓶堆出来的账本', 'read/wine 节标题');
includes(readW, '根瘤蚜、瓶中与「星星」：辨伪三则', 'read/wine 末节');
includes(readW, 'e36-0.webp', 'read/wine 配图');
includes(readW, 'e36-4.webp', 'read/wine r5 场景示意一');
includes(readW, 'e36-5.webp', 'read/wine r5 场景示意二');
includes(readW, '测验', 'read/wine 测验');
w.location.hash = '#read/beer'; w.eval('render()');
const readB = w.document.querySelector('#app').innerHTML;
includes(readB, 'e25-3.webp', 'read/beer r5 场景示意');
includes(readB, '英戈尔施塔特的纯净法', 'read/beer 节标题');
// 3b. 路由：read/festivals（r4 新增两节在位）
w.location.hash = '#read/festivals'; w.eval('render()');
const readF = w.document.querySelector('#app').innerHTML;
includes(readF, '火堆之夜：诺鲁孜前奏查哈尔尚贝·苏里', 'read/festivals 新增节一');
includes(readF, '日的移转与月满：宋干与胡里', 'read/festivals 新增节二');
includes(readF, '宋干', 'read/festivals 正文含宋干');

// 4. 路由：atlas
const atlas = w.renderAtlas();
includes(atlas, '长安·大都', 'atlas 新节点');
includes(atlas, '天马入关：草原路丝路', 'atlas 新线路 1');
includes(atlas, '骑兵与火药西行', 'atlas 新线路 2');
ok('atlas 节点数 37', atlas.includes('37 个节点'), '');

// 5. 路由：glossary
const gl = w.renderGlossary();
includes(gl, '站赤', 'glossary 新词条 站赤');
includes(gl, '海禁', 'glossary 新词条 海禁');
includes(gl, '保马法', 'glossary 新词条 保马法');
includes(gl, '#read/horse', 'glossary 站赤→horse 链接');
includes(gl, '#read/zhenghe', 'glossary 海禁→zhenghe 链接');
ok('glossary 词条数 91（88+3）', w.GLOSSARY.length === 91, '实际 ' + w.GLOSSARY.length);
includes(gl, '市舶司', 'glossary 新词条 市舶司');
includes(gl, '勘合', 'glossary 新词条 勘合');
includes(gl, '急递铺', 'glossary 新词条 急递铺');

// 6. 路由：timeline / gallery / about / saved
const tl = w.renderTimeline();
includes(tl, '克罗扬蒂', 'timeline 含 horse 事件');
const ga = w.renderGallery();
includes(ga, '铜奔马', 'gallery 含 e35-1 图注');
includes(ga, '殷墟', 'gallery 含 e35-0 图注');
const ab = w.renderAbout();
ok('about 渲染无异常', ab.includes('关于本站'));
w.location.hash = '#saved'; w.eval('render()');
ok('saved 路由渲染无异常', w.document.querySelector('#app').innerHTML.length > 0);

// 7. 搜索：搜「站赤」应命中 horse（路由 #search/<query>）
w.location.hash = '#search/' + encodeURIComponent('站赤'); w.eval('render()');
const res = w.document.querySelector('#app').innerHTML;
includes(res, '马：从草原到火药时代', 'search「站赤」命中 horse');
includes(res, '站赤', 'search 结果含关键词');

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exitCode = 1;
