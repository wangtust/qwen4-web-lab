/* labui.js — 实验公共工具：IPv4 解析/校验/位运算/二进制展示 */
window.CW = window.CW || {};
CW.labui = (function () {

  function validateIPv4(s) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) return { ok: false, err: `「${s}」不是点分十进制格式（应为 4 段 0–255 的数字，如 192.0.2.1）` };
    const parts = s.split(".").map(Number);
    for (let i = 0; i < 4; i++) if (parts[i] > 255) return { ok: false, err: `第 ${i + 1} 段 ${parts[i]} 超出 0–255 范围` };
    if (s.split(".").some(p => p.length > 1 && p[0] === "0")) return { ok: false, err: `「${s}」含前导零（如 010），写法有歧义，请去掉前导零` };
    return { ok: true, bytes: parts };
  }

  function validatePrefix(s) {
    if (!/^\d{1,2}$/.test(s)) return { ok: false, err: `前缀长度「${s}」必须是 0–32 的整数` };
    const p = parseInt(s, 10);
    if (p < 0 || p > 32) return { ok: false, err: `前缀长度 ${p} 超出范围：IPv4 前缀只能在 0–32 之间` };
    return { ok: true, prefix: p };
  }

  const toBytes = (ip) => ip.split(".").map(Number);
  const toIp = (bs) => bs.join(".");
  const byteBits = (b) => b.toString(2).padStart(8, "0");
  const fullBits = (bs) => bs.map(byteBits).join(" ");

  function maskBytes(prefix) {
    const out = [];
    for (let i = 0; i < 4; i++) {
      const bits = Math.max(0, Math.min(8, prefix - i * 8));
      out.push(bits === 0 ? 0 : (0xFF << (8 - bits)) & 0xFF);
    }
    return out;
  }
  function andBytes(a, b) { return a.map((v, i) => v & b[i]); }
  function orBytes(a, b) { return a.map((v, i) => v | b[i]); }
  function notBytes(a) { return a.map(v => (~v) & 0xFF); }
  function addOne(bs) { // 字节数组加 1（用于广播地址 = 网络 | ~掩码 的边界情形）
    const out = bs.slice();
    for (let i = 3; i >= 0; i--) { out[i] = (out[i] + 1) & 0xFF; if (out[i] !== 0) break; }
    return out;
  }

  /* 二进制分组展示（每 8 位一组，前 prefix 位高亮分界） */
  function bitsHtml(bitsStr, prefix) {
    // bitsStr: "11000000 00000010 ..." 4 组
    return bitsStr.split(" ").map((g, gi) => {
      const start = gi * 8;
      return g.split("").map((ch, bi) => {
        const pos = start + bi;
        const cls = pos < prefix ? ' style="color:var(--accent-deep);font-weight:700"' : (pos >= prefix ? ' style="color:var(--muted)"' : "");
        return `<span${cls}>${ch}</span>`;
      }).join("") + (gi < 3 ? " " : "");
    }).join("");
  }

  /* 按 4 bit Nibble 分隔的展示 */
  function bitsNibbles(bitsStr, prefix) {
    return bitsStr.split(" ").map(g => g.replace(/(.{4})(?=.)/g, "$1·")).join(" ");
  }

  function el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }

  return { validateIPv4, validatePrefix, toBytes, toIp, byteBits, fullBits, maskBytes, andBytes, orBytes, notBytes, addOne, bitsHtml, bitsNibbles, el };
})();
