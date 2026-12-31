# 大明 · 日月山河 —— 明朝主题网站

一座建在浏览器里的"明朝博物馆"：以传统美学为骨、以翔实史料为魂，
全景呈现大明王朝（1368—1644）二百七十六年的兴亡治乱与文明气象。

纯静态站点，无需构建、无需依赖，双击 `index.html` 即可离线浏览
（联网时自动加载 Google 书法/宋体字体，离线时回退系统字体）。

## 目录结构

```
ming-dynasty/
├── index.html              首页：巨幕、数字看大明、十二卷巡览、史册遗音
├── pages/                  内页（十二卷）
│   ├── history.html        历史概览 · 王朝兴亡十段
│   ├── emperors.html       帝王谱系 · 十六帝（可筛选）
│   ├── timeline.html       大事年表 · 编年一体
│   ├── fall.html           衰亡与余晖 · 甲申国变与南明
│   ├── politics.html       政治体制 · 内阁司礼监/厂卫/科举
│   ├── military.html       军事防务 · 卫所九边/名将/火器
│   ├── economy.html        经济社会 · 一条鞭法/白银/商帮
│   ├── culture.html        文化艺文 · 心学/小说/昆曲/书画
│   ├── science.html        科学技术 · 大典/三大名著/西学东渐
│   ├── architecture.html   建筑营造 · 紫禁城/长城/陵寝坛庙
│   ├── society.html        社会生活 · 结构/衣冠/节令/信仰
│   ├── diplomacy.html      对外交流 · 朝贡/郑和/倭寇/欧人东来
│   └── world.html          放眼世界 · 全球视野下的明朝
├── assets/
│   ├── css/style.css       全站样式（设计系统 + 组件 + 响应式）
│   └── js/main.js          交互脚本（导航/筛选/入场动画/返回顶部）
└── tools/                  开发期工具（可选，不参与站点运行）
    ├── build.py            页面组装脚本（模板 + 片段 → pages/*.html）
    └── frag/*.html         各内页内容片段
```

## 设计系统

- **色彩**：宣纸 `#f6f1e4` · 浓墨 `#2b2620` · 朱砂 `#9d2f2a` · 鎏金 `#b08a3c` · 黛青 `#2f4a63` · 豆青 `#6f8f7c`；
  各内页以 `body[data-accent]` 切换主题色。
- **字体**：标题书法体 Ma Shan Zheng、栏目标题 ZCOOL XiaoWei、正文 Noto Serif SC，
  均回退到系统宋/楷体。
- **组件**：印章、竖排、时间轴、皇帝卡、数据卡、引言、表格、分页导航、下拉导航、
  移动端抽屉菜单、滚动入场动画（尊重 `prefers-reduced-motion`）。
- **可访问性**：键盘焦点可见、语义化标签、aria 属性、响应式至 360px。

## 本地预览

```bash
cd ming-dynasty
python3 -m http.server 8765
# 浏览器打开 http://127.0.0.1:8765/index.html
```

## 内容来源

史实依据《明史》等正史及国家文物局明长城测绘（2009）、统编教材对比数据等
公开权威资料整理；个别年代与评价存在学术争议处，以通行说法呈现。
字体来自 Google Fonts（SIL OFL）。

## 开发说明

修改内页内容时，编辑 `tools/frag/<页面>.html` 片段后运行：

```bash
python3 tools/build.py            # 重建全部
python3 tools/build.py politics.html   # 或仅重建指定页
```

片段只含正文内容，导航/页头/页脚由 `build.py` 模板统一注入，保证全站一致。

⚠️ **`pages/*.html` 是构建产物**：改页面必须回写 `tools/frag/` 并跑 `build.py`（或至少
同时手改 frag），直接改 `pages/` 会在下次构建时被覆盖、造成 frag 漂移；提交前可用
`python3 tools/build.py` 全量重建比对，确认 frag 与 pages 字节一致。
