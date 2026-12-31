/* phash.mjs — 截图感知哈希基线与对比（第 4 轮新增，零依赖：node:zlib 解 PNG + dHash）。
 *
 * 用途（承接 r3 报告建议 3）：对 qa-shots 截图建感知哈希基线，后续轮次只报「变化」，
 * 不再人肉逐张比对；字体渲染差异由汉明距离容差吸收（默认 ≤10/64 位视为「基本未变」）。
 *
 * 算法：dHash（差值哈希）——PNG 解码为像素 → 亮度（0.299R+0.587G+0.114B）→
 *       箱采样到 9×8 灰度网格 → 每行相邻格比较大小得 1 bit，共 64 bit。
 *       对亮度整体偏移、轻微缩放不敏感；对版面/内容变化敏感。
 *
 * 用法：
 *   node tools/phash.mjs --base notes/qa-shots/r3-*.png
 *       对给定 PNG 建基线，写入 notes/qa-shots/phash-baseline.json（键为去掉 rN- 前缀的文件名）。
 *   node tools/phash.mjs notes/qa-shots/r4-*.png [--tol 10]
 *       与基线逐张对比，按文件名后缀（去 rN- 前缀）配对；输出汉明距离与判定。
 *       判定为信息性报告（内容本就可能随轮次更新），不作 pass/fail 门禁；退出码仅反映工具错误。
 *
 * 已知限制（如实登记）：
 *   · 仅支持 8 位 RGB/RGBA、非隔行 PNG（chromium 截图即此格式）；其他格式报错并列出文件。
 *   · 基线条件（第 5 轮起）：回归脚本 newPage() 统一 reducedMotion:"reduce"——动画直接呈现
 *     终态、CSS 过渡/动画全关，截图确定化；2027-01-01 以此条件对 r5-*.png（15 视图）--base
 *     重建。此前的 r3 基线为动画自动播放帧，含动画页面跨条件对比会有帧时序噪声（判读时注意）。
 *   · 9×8 箱采样的 dHash 对「新增一个按钮/一行文字」级小改动不敏感（r4 实测：tokenbucket 页
 *     确有新增而距离仍 0）——pHash 是变化信号而非像素 diff，硬门禁仍是回归断言。
 *   · 字体渲染差异由容差吸收（默认 ≤10/64 位；reduced 确定化条件下可逐步收窄 --tol）。
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, basename } from "node:path";
import { inflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASELINE = join(ROOT, "notes", "qa-shots", "phash-baseline.json");
const TOL_DEFAULT = 10; // 64 位中允许翻转的位数（字体渲染/抗锯齿容差）

/* ---------- PNG 解码（8 位 RGB/RGBA、非隔行；滤波逆运算） ---------- */
function decodePNG(buf) {
  if (buf.length < 8 || buf.readUInt32BE(0) !== 0x89504E47) throw new Error("非 PNG 文件");
  let off = 8, ihdr = null;
  const idat = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  if (!ihdr) throw new Error("缺 IHDR");
  if (ihdr.depth !== 8 || (ihdr.color !== 2 && ihdr.color !== 6) || ihdr.interlace !== 0) {
    throw new Error(`不支持的 PNG（depth=${ihdr.depth} color=${ihdr.color} interlace=${ihdr.interlace}；仅支持 8 位 RGB/RGBA 非隔行）`);
  }
  const raw = inflateSync(Buffer.concat(idat));
  const bpp = ihdr.color === 6 ? 4 : 3;
  const stride = ihdr.w * bpp;
  if (raw.length < stride * ihdr.h) throw new Error("IDAT 数据不足");
  const px = Buffer.alloc(stride * ihdr.h);
  let prev = Buffer.alloc(stride);
  let p = 0;
  for (let y = 0; y < ihdr.h; y++) {
    const filter = raw[p++];
    if (filter > 4) throw new Error("非法滤波类型 " + filter);
    const line = raw.subarray(p, p + stride); p += stride;
    const cur = Buffer.alloc(stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0;   // 左
      const b = prev[x];                        // 上
      const c = x >= bpp ? prev[x - bpp] : 0;   // 左上
      let v = line[x];
      switch (filter) {
        case 1: v += a; break;
        case 2: v += b; break;
        case 3: v += (a + b) >> 1; break;
        case 4: {
          const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
          v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
          break;
        }
      }
      cur[x] = v & 0xff;
    }
    cur.copy(px, y * stride);
    prev = cur;
  }
  return { w: ihdr.w, h: ihdr.h, bpp, px };
}

/* ---------- dHash：8 行 × 8 列 = 64 位（二进制字符串） ---------- */
function dhash(img, W = 9, H = 8) {
  const { w, h, bpp, px } = img;
  const gray = new Float64Array(W * H);
  for (let gy = 0; gy < H; gy++) {
    const y0 = Math.floor(gy * h / H), y1 = Math.max(y0 + 1, Math.floor((gy + 1) * h / H));
    for (let gx = 0; gx < W; gx++) {
      const x0 = Math.floor(gx * w / W), x1 = Math.max(x0 + 1, Math.floor((gx + 1) * w / W));
      let s = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * bpp;
          s += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
          n++;
        }
      }
      gray[gy * W + gx] = s / n;
    }
  }
  let bits = "";
  for (let gy = 0; gy < H; gy++) {
    for (let gx = 0; gx < W - 1; gx++) { // 每行 8 个水平相邻对 × 8 行 = 64 bit
      bits += gray[gy * W + gx] < gray[gy * W + gx + 1] ? "1" : "0";
    }
  }
  return bits;
}

function hamming(a, b) {
  if (a.length !== b.length) return -1;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

/* ---------- 文件收集：接受 PNG 文件路径或目录（目录时取 r*-*.png） ---------- */
function collect(args) {
  const files = [];
  for (const a of args) {
    const p = join(ROOT, a);
    if (!existsSync(p)) { console.error(`路径不存在: ${a}`); process.exit(2); }
    if (statSync(p).isDirectory()) {
      for (const ent of readdirSync(p)) {
        if (/^r\d+-.*\.png$/i.test(ent)) files.push(join(p, ent));
      }
    } else if (/\.png$/i.test(p)) {
      files.push(p);
    } else {
      console.error(`既不是 PNG 也不是目录: ${a}`);
      process.exit(2);
    }
  }
  return files;
}
const suffixOf = (p) => basename(p).replace(/^r\d+-/, "");

/* ---------- 主流程 ---------- */
const argv = process.argv.slice(2);
const isBase = argv.includes("--base");
const tolIdx = argv.indexOf("--tol");
const tol = tolIdx >= 0 && argv[tolIdx + 1] ? parseInt(argv[tolIdx + 1], 10) : TOL_DEFAULT;
if (!Number.isFinite(tol) || tol < 0 || tol > 64) { console.error("--tol 须为 0–64 的整数"); process.exit(2); }
const files = collect(argv.filter((a, i) => a !== "--base" && (tolIdx < 0 || (i !== tolIdx && i !== tolIdx + 1))));
if (!files.length) { console.error("未给定 PNG 文件（用法见文件头注释）"); process.exit(2); }

const hashes = [];
for (const f of files) {
  try {
    const img = decodePNG(readFileSync(f));
    hashes.push({ file: f, suffix: suffixOf(f), w: img.w, h: img.h, bits: dhash(img) });
  } catch (e) {
    console.error(`✗ 解码失败 ${f}: ${e.message}`);
    process.exit(2);
  }
}

if (isBase) {
  const base = {
    tool: "tools/phash.mjs（dHash 64bit：9×8 箱采样灰度 + 水平相邻比较）",
    generated: new Date().toISOString().slice(0, 10),
    "tol-default": TOL_DEFAULT,
    note: "键为去掉 rN- 前缀的文件名。基线条件：回归 newPage() 统一 reducedMotion:\"reduce\"（动画终态、CSS 过渡全关）→ 截图确定化；此前 r3 基线为动画自动播放帧，跨条件对比注意帧时序噪声（见工具头注释）。",
    files: Object.fromEntries(hashes.map(h => [h.suffix, { source: basename(h.file), w: h.w, h: h.h, bits: h.bits }])),
  };
  writeFileSync(BASELINE, JSON.stringify(base, null, 2) + "\n");
  console.log(`✔ 基线已写入 ${BASELINE}（${hashes.length} 张）`);
  for (const h of hashes) console.log(`  ${h.suffix}  ${h.w}×${h.h}  ${h.bits}`);
  process.exit(0);
}

/* 对比模式 */
if (!existsSync(BASELINE)) {
  console.error(`基线不存在：${BASELINE}（先运行 --base）`);
  process.exit(2);
}
const base = JSON.parse(readFileSync(BASELINE, "utf8"));
let changed = 0, same = 0, missing = 0;
console.log(`对比基线 ${basename(BASELINE)}（generated ${base.generated}），容差 ${tol}/64：`);
for (const h of hashes) {
  const b = base.files[h.suffix];
  if (!b) { console.log(`  ? ${h.suffix}  基线无此键（新增页面，跳过）`); missing++; continue; }
  const d = hamming(b.bits, h.bits);
  const verdict = d <= tol ? "基本未变（容差内）" : "有变化（报告差异）";
  if (d <= tol) same++; else changed++;
  console.log(`  ${d <= tol ? "✓" : "△"} ${h.suffix}  汉明距离 ${d}/64（${Math.round(d / 64 * 100)}%）  ${verdict}`);
}
console.log(`\n小结：${same} 张容差内未变 · ${changed} 张有变化 · ${missing} 张基线缺失`);
process.exit(0);