# 世界人的一天

一部关于世界风俗、欧洲历史与跨洲贸易的图文杂志。纯静态站点：无构建、无依赖、无网络请求，直接用浏览器打开 `index.html` 即可（`file://` 下可正常运行）。

## 运行

```bash
# 方式一：直接打开
open index.html

# 方式二：本地服务（推荐，行为更接近部署环境）
python3 -m http.server 8000
# 然后访问 http://localhost:8000
```

## 目录结构

```
├── index.html          入口页：导航、搜索框、大图查看器，按顺序加载所有脚本
├── css/
│   └── style.css       全站样式（纸本杂志风：宋体、米色底、赭红点缀）
├── js/
│   ├── app.js          主进程：哈希路由、首页（轮播/分类/分卷目录）、收藏、大图查看
│   ├── catalog.js      元数据层：为每篇文章补充分组、主题、配图、馆藏图注
│   ├── reader.js       阅读页：章节目录、引注跳转、阅读进度、测验、参考资料
│   ├── timeline.js     时间轴页：按分卷/年代筛选，事件详情侧栏，读者笔记
│   ├── gallery.js      图像馆：按分卷/图片类型筛选
│   ├── search.js       全站全文检索
│   ├── atlas.js        线路图：跨洲贸易/文化线路示意，节点可点击跳转；中部最密 3 条线路标签悬停显示（图例列全部）
│   └── glossary.js     术语表：外来术语与专名，即时过滤
├── chapters/           文章数据，每个文件向 window.STORIES 推送一篇文章
│   ├── hospitality.js  土耳其/阿拉伯咖啡待客
│   ├── rome.js         罗马浴场
│   ├── florence.js     佛罗伦萨画坊
│   ├── amsterdam.js    阿姆斯特丹运河与港口
│   ├── manchester.js   曼彻斯特棉纺厂
│   ├── berlin.js       柏林墙两侧
│   ├── coffee.js       咖啡的世界史
│   ├── festivals.js    春季节庆：诺鲁孜、赏樱、火祭、宋干与胡里
│   ├── tea.js          京都茶室与泡菜坛
│   ├── mexico.js       墨西哥亡灵节
│   ├── ethiopia.js     埃塞俄比亚咖啡仪式
│   ├── venice.js       威尼斯/里斯本/巴黎公共空间
│   ├── jingdezhen.js   景德镇与瓷器贸易
│   ├── cotton.js       印度棉布与工业革命
│   ├── inca.js         印加帝国：道路、结绳与冻干粮
│   ├── spice.js        香料群岛：丁香、肉豆蔻与垄断的血腥史
│   ├── silk.js         丝国与丝路：一根丝的两千年
│   ├── paper.js        纸：从茧到古腾堡
│   ├── sugar.js        糖：最甜也最暴烈的贸易
│   ├── salt.js         盐：最古老的战略物资
│   ├── chocolate.js    可可：从苦祭饮到大众甜块
│   ├── time.js         时间：从敲钟到标准时
│   ├── calendar.js     历法：如何决定一年的开始
│   ├── bread.js        面包：生命之粮与价格的政治
│   ├── rubber.js       橡胶：黑金与红橡胶
│   ├── beer.js         啤酒：从液体面包到纯净法
│   ├── gunpowder.js    火药：从炼丹炉到欧洲炮台
│   ├── compass.js      指南针：从司南传说到罗盘出海
│   ├── potato.js       马铃薯：从的的喀喀湖到爱尔兰大饥荒
│   ├── banknote.js     纸币：从交子到金匠银行的纸上信用
│   ├── hanse.js        鲱鱼、汉萨与北欧的海上商网
│   ├── chess.js        国际象棋：从恰图兰卡到云端对弈
│   ├── mali.js         黄金、盐与骆驼：曼萨·穆萨与跨撒哈拉商路
│   ├── indigo.js       靛蓝：从恒河染缸到苯胺工厂
│   ├── zhenghe.js      宝船：郑和七下西洋与海上丝路的鼎盛
│   ├── horse.js        马：从草原到火药时代
│   └── wine.js         葡萄酒：从高加索到新世界的瓶子
├── assets/             全部图片（webp/jpg）；cover.webp 为八联木刻封面，og.jpg 为社交分享图
├── sources/            各篇早期 markdown 源稿（仅供存档对照，站点不加载）
├── docs/screenshots/   浏览器回归截图（desktop-/mobile-/night- 前缀，由 browser-regression.cjs 生成）
└── scripts/
    ├── check.cjs        数据校验：node scripts/check.cjs
    ├── check-links.cjs  引注链接体检：node scripts/check-links.cjs（带反爬 403 白名单）
    ├── check-routes.cjs jsdom 路由冒烟测试（需 jsdom 依赖，见文件头注释）
    └── browser-regression.cjs 浏览器级回归（playwright-core + 缓存 chromium；需 LD_LIBRARY_PATH 与 NODE_PATH，见文件头注释）
```

## 文章数据格式

`chapters/<id>.js` 形如：

```js
window.STORIES.push({
  id: "jingdezhen",          // 唯一 id，用于 #read/<id> 路由
  title: "…",                // 会被 catalog.js 中同名条目的 title 覆盖
  place: "中国",
  period: "宋—清",
  summary: "一句话摘要",
  sections: [ { title, paragraphs: ["正文…［1］"] } ],  // ［n］为引注，n 指向 sources
  events: [ { date, label } ],   // 时间轴事件
  people: [ { name, original, years, role, bio } ],  // 人物志，阅读页渲染卡片
  quiz: [ { q, options: [], answer, why } ],            // 阅读页测验
  sources: [ { name, url } ],    // 参考资料，须为 https:// 链接
  // related 互参在 js/catalog.js 中声明（如 cotton ↔ manchester），阅读页渲染「延伸阅读」
});
```

约定与校验（`scripts/check.cjs` 会检查）：

- 正文引注 ［n］ 的 n 不得超过 `sources.length`；
- 测验题必须有 `options`、`answer` 下标与 `why` 解析；
- `sources[].url` 必须为 https；
- 每篇文章的配图在 `js/catalog.js` 中按顺序分配，图片文件必须真实存在。

## 新增一篇文章

1. 在 `chapters/` 下新建 `<id>.js`，按上述格式 `push` 进 `window.STORIES`；
2. 在 `index.html` 中、`js/catalog.js` 之前加入 `<script src="chapters/<id>.js"></script>`；
3. 在 `js/catalog.js` 的 `catalog` 数组与 `ids` 数组**同一位置**追加条目，并为其分配配图（`assets/` 下放好图片文件）；
4. 运行 `node scripts/check.cjs` 校验。

## 设计约定

- 视觉：`css/style.css` 以「纸、墨、赭红」为基调，标题用宋体/衬线，正文最大宽度 `70ch`；
- 交互属性约定见 `js/reader.js` 顶部注释（`data-go`、`data-cite`、`data-open-image` 等）；
- 所有站内导航使用哈希路由（`#read/<id>` 等），不依赖服务端。