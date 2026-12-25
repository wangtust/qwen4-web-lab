/* lab: ipv6addr — IPv6 地址压缩/展开逐步演示（依据 RFC 5952 规范写法）
   事件委托 + 每次运行现取 DOM，避免重建后的过期闭包 */
window.CW = window.CW || {};
CW.labs = CW.labs || {};
CW.labs.ipv6addr = (function () {
  const esc = CW.render.esc;

  /* 解析为 8 组十六进制；支持嵌入 IPv4（转成 2 组），返回 v4Tail 供还原混合写法 */
  function parseAddr(s) {
    if (!s) return { err: "请输入 IPv6 地址。" };
    if (s.includes(":::")) return { err: "「::」不能连写成「:::」。" };
    const dd = s.split("::");
    if (dd.length > 2) return { err: "「::」在地址中只能出现一次（RFC 4291 §2.2）。" };
    let v4Tail = null, v4Hex = null;
    const m = s.match(/^(.*:)((?:\d{1,3}\.){3}\d{1,3})$/);
    if (m) {
      const parts = m[2].split(".").map(Number);
      if (parts.some(p => p > 255)) return { err: `嵌入的 IPv4 段「${m[2]}」含有大于 255 的字节。` };
      v4Tail = m[2];
      v4Hex = [((parts[0] << 8) | parts[1]).toString(16), ((parts[2] << 8) | parts[3]).toString(16)];
      s = m[1] + v4Hex[0] + ":" + v4Hex[1];
    }
    let head, tail, missing;
    if (s.includes("::")) {
      const [h, t] = s.split("::");
      const hg = h ? h.split(":") : [];
      const tg = t ? t.split(":") : [];
      if (hg.length + tg.length > 7) return { err: "「::」至少代表一个全零组：显式写出的组数不能超过 7 组。" };
      missing = 8 - hg.length - tg.length;
      head = hg; tail = tg;
    } else {
      const gs = s.split(":");
      if (gs.length !== 8) return { err: `不含「::」的地址必须恰好 8 组，现在数出 ${gs.length} 组。` };
      head = gs; tail = []; missing = 0;
    }
    for (const g of [...head, ...tail]) {
      if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return { err: `组「${g}」不是 1–4 位十六进制数字。` };
    }
    return { groups: [...head, ...Array(missing).fill("0"), ...tail], v4Tail, v4Hex };
  }

  const toCanon = (groups) => groups.map(g => (parseInt(g, 16) || 0).toString(16));

  /* RFC 5952 §4.2：只压缩最长零段（≥2 组），并列取最左 */
  function compress(canon) {
    let best = null;
    for (let i = 0; i < 8; i++) {
      if (canon[i] !== "0") continue;
      let j = i; while (j < 8 && canon[j] === "0") j++;
      const len = j - i;
      if (len >= 2 && (!best || len > best.len)) best = { start: i, end: j, len };
      i = j - 1;
    }
    if (!best) return { text: canon.join(":"), best: null };
    const hp = canon.slice(0, best.start), tp = canon.slice(best.end);
    const text = (!hp.length && !tp.length) ? "::" : hp.join(":") + "::" + tp.join(":");
    return { text, best };
  }

  function step(n, t, body) {
    return `<div class="step-panel"><b>步骤 ${n}｜${t}</b><div style="margin-top:6px">${body}</div></div>`;
  }

  function mount(root) {
    function template() {
      return `
      <div class="lab-ui">
        <div class="row" role="radiogroup" aria-label="模式">
          <label><input type="radio" name="v6mode" value="compress" checked> 压缩（完整 → 规范写法）</label>
          <label><input type="radio" name="v6mode" value="expand"> 展开（规范写法 → 完整）</label>
        </div>
        <div class="row">
          <label style="flex:1">地址 <input type="text" id="v6-in" style="width:100%" value="2001:0DB8:0000:0000:0000:0000:0000:0001" aria-label="IPv6 地址"></label>
          <button class="btn btn-primary" id="v6-go" type="button">执行</button>
        </div>
        <div class="row" role="group" aria-label="示例">
          <span class="lab-note" style="margin:0">试一例：</span>
          <button class="bm-btn v6-pre" data-v="2001:0DB8:0000:0000:0000:0000:0000:0001">2001:0DB8:0:0:0:0:0:1</button>
          <button class="bm-btn v6-pre" data-v="FE80:0000:0000:0000:0204:61FF:FE12:3456">链路本地 FE80:…</button>
          <button class="bm-btn v6-pre" data-v="2001:db8:0:0:1:0:0:1">并列零段（取最左）</button>
          <button class="bm-btn v6-pre" data-v="2001:db8:1:2:3:0:4:5">单个 0 组不压缩</button>
          <button class="bm-btn v6-pre" data-v="0:0:0:0:0:0:0:1">回环地址</button>
          <button class="bm-btn v6-pre" data-v="::ffff:192.0.2.1">IPv4 映射（混合写法）</button>
          <button class="bm-btn v6-pre" data-v="2001:db8::1">已压缩地址→展开</button>
          <button class="bm-btn v6-pre" data-v="2001:db8:::1" data-bad="1">非法：三个冒号</button>
          <button class="bm-btn v6-pre" data-v="2001:db8:1:2:3:4:5:6:7" data-bad="1">非法：9 组</button>
          <button class="bm-btn v6-pre" data-v="gggg::1" data-bad="1">非法：非十六进制</button>
        </div>
        <div id="v6-out" role="status"></div>
        <div class="lab-note">规范依据 RFC 5952（2010，更新 RFC 4291 的文本表示）：§4.1 前导零<b>必须</b>省略、单个 0 组写作 0；§4.2.1 「::」必须用到最大程度；§4.2.2 <b>不得</b>用「::」只压缩一个 0 组；§4.2.3 压缩最长的连续零段，长度并列时压缩<b>最左</b>段；§4.3 字母小写；§5 嵌入 IPv4 的地址推荐保留点分十进制尾段。示例使用文档前缀 2001:db8::/32（RFC 3849）。</div>
      </div>`;
    }

    function currentMode() {
      const r = root.querySelector('input[name="v6mode"]:checked');
      return r ? r.value : "compress";
    }

    function run() {
      const out = root.querySelector("#v6-out");
      const mode = currentMode();
      const s = root.querySelector("#v6-in").value.trim();
      const r = parseAddr(s);
      if (r.err) { out.innerHTML = `<div class="lab-err" role="alert"><b>输入不合法：</b>${esc(r.err)}</div>`; return; }
      if (mode === "compress") {
        const canon = toCanon(r.groups);
        const { text, best } = compress(canon);
        let finalText = text;
        if (r.v4Tail && r.v4Hex) {
          const tailHex = ":" + r.v4Hex[0] + ":" + r.v4Hex[1];
          if (text.endsWith(tailHex)) finalText = text.slice(0, -tailHex.length) + ":" + r.v4Tail;
        }
        let h = step(1, "拆成 8 组 16 位字段",
          `输入按「:」分组：${r.groups.map(g => `<code>${esc(g)}</code>`).join(" ")}${r.v4Tail ? `（末尾 ${esc(r.v4Tail)} 为嵌入 IPv4，占低 32 位 = ${r.v4Hex.map(x => `<code>${esc(x)}</code>`).join(" ")} 两组）` : ""}`);
        h += step(2, "每组去前导零并转小写（§4.1、§4.3）", canon.map(g => `<code>${esc(g)}</code>`).join(" "));
        if (best) {
          h += step(3, "找最长的连续全零段（§4.2.3；并列取最左）",
            `第 ${best.start + 1}–${best.end} 组共 <b>${best.len}</b> 个连续 0 组，为最长零段。${best.len === 1 ? "" : "（长度 ≥ 2 才可压缩，§4.2.2）"}`);
          h += step(4, "用「::」替换零段（§4.2.1）+ 还原嵌入 IPv4（§5）",
            `<b class="mono" style="font-size:15px">${esc(finalText)}</b>`);
        } else {
          h += step(3, "零段检查", r.groups.some(g => parseInt(g, 16) === 0)
            ? `存在 0 组，但没有长度 ≥ 2 的连续零段；按 §4.2.2 <b>不得</b>用「::」只压缩一个 0 组 → 保持 <code>0</code>。`
            : `没有全零组，无需「::」。`);
          h += step(4, "结果", `<b class="mono" style="font-size:15px">${esc(finalText)}</b>`);
        }
        out.innerHTML = h;
      } else {
        const groups = r.groups.map(g => g.padStart(4, "0"));
        const parts = s.split("::");
        out.innerHTML =
          step(1, "按「::」拆成前后两段", parts.length === 2
            ? `「::」处应补足 ${r.groups.length - (parts[0] ? parts[0].split(":").length : 0) - (parts[1] ? parts[1].split(":").length : 0)} 个全零组（至少 1 个）。`
            : `不含「::」，无需补足。`) +
          step(2, "补足零组并把每组补齐 4 位十六进制", groups.map(g => `<code>${esc(g)}</code>`).join(" ")) +
          step(3, "结果（完整写法）", `<b class="mono" style="font-size:14px">${esc(groups.join(":"))}</b>` +
            (r.v4Tail ? `<div class="lab-note">末尾 32 位对应嵌入 IPv4 ${esc(r.v4Tail)}；§5 推荐此类地址保留混合写法。</div>` : ""));
      }
    }

    /* 事件委托：只挂一次，不受 innerHTML 重建影响 */
    root.innerHTML = template();
    root.addEventListener("click", (e) => {
      const pre = e.target.closest(".v6-pre");
      if (pre) {
        const v = pre.dataset.v;
        // 按输入内容自动选模式：含点分十进制或全完整写法 → 压缩；含 :: 的压缩写法 → 展开
        const radio = root.querySelector(`input[name="v6mode"][value="${v.includes("::") && !v.includes(".") ? "expand" : "compress"}"]`);
        if (radio) radio.checked = true;
        root.querySelector("#v6-in").value = v;
        run();
        return;
      }
      if (e.target.id === "v6-go") run();
    });
    root.addEventListener("change", (e) => {
      if (e.target.name === "v6mode") {
        root.querySelector("#v6-in").value = e.target.value === "compress"
          ? "2001:0DB8:0000:0000:0000:0000:0000:0001" : "2001:db8::1";
        run();
      }
    });
    root.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.id === "v6-in") run();
    });
    run();
  }

  return { id: "ipv6addr", title: "IPv6 地址压缩与展开", chapter: 7, summary: "逐步演算 RFC 5952 规范写法：去前导零、找最长零段、::替换、并列取最左；支持嵌入 IPv4 的混合写法与常见非法输入校验。", mount };
})();
