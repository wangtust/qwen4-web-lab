# 数据契约 DATA-SCHEMA（内容数据与界面分离）

所有内容数据为纯 JS 文件（`data/chN.js`、`data/course.js`），以 `window.COURSE_DATA` 全局对象挂载，无构建、无依赖、可离线。路由全部使用 hash（`#/...`），`file://` 直开亦可运行。

## 1. 章节对象（data/chN.js）

```js
window.COURSE_DATA = window.COURSE_DATA || {};
window.COURSE_DATA.ch1 = {
  id: "ch1", num: 1,
  title: "Internet 概述",
  sourceFile: "第1章 Internet概述.pptx",   // 原课件文件名
  pageRange: [1, 41],                       // 原课件物理页范围（闭区间）
  tagline: "一句话章节导语",
  objectives: ["学习目标1", "学习目标2"],    // 3-6 条
  caseStage: {                              // 贯穿案例在本章的位置
    title: "案例环节名",
    text: "……（用户访问服务案例中本章对应的环节）"
  },
  sections: [ /* 见 2 */ ],
  quiz: [ /* 见 4 */ ],
  labs: ["subnet"]                          // 本章关联的实验 id（可选）
};
```

## 2. 节对象 section

```js
{
  id: "s1",                    // 路由 #/ch1/s1；章内唯一，按序 s1,s2,...
  title: "Internet 之路",
  pages: [2, 8],               // 原课件页码范围（必须真实存在）
  summary: "一句话本节导语",
  blocks: [ /* 见 3 */ ],
  sources: [                   // 1-6 条，必须可点击
    { name: "RFC 791", url: "https://www.rfc-editor.org/info/rfc791",
      note: "IP 协议标准文本（1981），本节字段定义依据" }
  ],
  glossary: [                  // 0-6 条
    { term: "分组交换", en: "packet switching", def: "一句定义" }
  ]
}
```

## 3. 内容块 block（t = 类型）

| t | 字段 | 渲染 |
|---|---|---|
| `p` | text | 段落 |
| `h3` | text | 节内小标题（进入"本节目录"） |
| `list` | items[], ordered? | 列表 |
| `steps` | items:[{t,d}] | 编号步骤（演算/演示） |
| `table` | caption?, head[], rows[][], mono? | 表格（mono=true 等宽字体，用于地址/字段） |
| `note` | kind:"myth"\|"history"\|"extra"\|"tip", title?, text | 提示框：误区/历史技术/补充/提示 |
| `term` | term, en?, def | 术语卡（并入术语索引） |
| `fig` | kit:"topo"\|"stack"\|"ipheader"\|"ipv6header"\|"timeline"\|"ring", 参数随 kit, caption | svgkit 生成的示意图 |
| `svg` | html（SVG 字符串）, caption | 自定义 SVG（须用 CSS 变量配色） |
| `code` | lang?, text, caption? | 代码/报文/配置示例 |
| `lab` | id, note? | 嵌入交互实验（id 须存在于 js/labs/） |
| `calc` | caption?, rows:[{expr, result}]? | 预留：演算展示（可不用） |

内联语法（所有 text 字段通用，渲染器处理）：
- `**加粗**` → `<strong>`
- `` `等宽` `` → `<code>`
- `[文字](#/ch2/s3)` → 站内深链（先修概念 → 后续应用）
- `[RFC 791](rfc791)` → 外链 `https://www.rfc-editor.org/info/rfc791`（快捷写法，数字即 RFC 号；2026-12 第 2 轮起统一为 /info/ 规范入口）
- `[文字](https://...)` → 任意外链
- 内容分类标注：凡属**补充**（超出原课件）或**历史技术**的内容，必须用 `note kind:"extra"/"history"` 块或在文字中明确说明；原课件内容不加标注。禁止虚构出处与页码。

## 4. 自测题 quiz item

```js
{
  id: "ch1-q1",
  type: "single" | "multi" | "judge",   // 单选/多选/判断
  question: "题干（应用题优先）",
  options: ["A...", "B...", ...],        // judge 固定两选项
  answer: [0],                          // 正确项下标数组（multi 可多个）
  explain: ["逐项解析1", "逐项解析2"],   // 长度=options.length，逐项解释为何对/错
  analysis: "综合解析（知识点+页码指引）",
  pages: [12, 15]                       // 关联课件页
}
```
每章 ≥ 4 题（目标 5-6），至少 2 道应用/计算题。答案必须与解析一致。

## 5. course.js（全局元数据 + 贯穿案例）

```js
window.COURSE_DATA.course = {
  title: "Internet 技术与原理",
  subtitle: "中文交互学习网站",
  chapters: ["ch1", ..., "ch8"],   // 顺序即课程顺序
  case: {                          // 贯穿案例：一次网页访问的完整旅程
    title: "一次网页访问的旅程",
    intro: "...",
    stages: [ { ch: "ch1", title: "...", text: "..." }, ... ]  // 8 站
  }
};
```

## 6. 实验（js/labs/*.js）

每个实验注册 `CW.labs[id] = { id, title, chapter, summary, mount(root) }`。已有：
`subnet`（IPv4 子网计算，含 /0 /31 /32 与非法输入、RFC 3021 说明）、`lpm`（最长前缀匹配）、`dijkstra`（链路状态选路逐步演示）、`pim`（PIM-DM 泛洪/剪枝与 RPF 逐步演示）、`ipv6addr`（IPv6 地址压缩/分解逐步演示）。
实验只在浏览器内模拟，不发任何网络请求。

## 7. 校验

`node tools/validate.mjs` 检查：JS 语法、schema 必填字段、路由/链接完整性、quiz 答案与解析长度一致、页码范围在原课件页数内、sources 均有 URL、lab id 存在、glossary 无空定义。
