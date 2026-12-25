/* lab: lpm — 最长前缀匹配（可编辑路由表 + 逐步匹配演示） */
window.CW = window.CW || {};
CW.labs = CW.labs || {};
CW.labs.lpm = (function () {
  const U = CW.labui, esc = CW.render.esc;

  const DEFAULT_ROWS = [
    { prefix: "0.0.0.0/0", next: "203.0.113.254（ISP 默认出口）" },
    { prefix: "192.0.2.0/24", next: "eth0 直连（本网段）" },
    { prefix: "192.0.2.128/26", next: "192.0.2.129（R2）" },
    { prefix: "192.0.2.160/28", next: "192.0.2.161（R3）" },
    { prefix: "198.51.100.0/24", next: "203.0.113.2（对端 AS）" },
  ];
  let rows = DEFAULT_ROWS.slice();

  function matches(destBytes, prefixStr) {
    const [net, lenS] = prefixStr.split("/");
    const p = parseInt(lenS, 10);
    const netB = U.toBytes(net);
    const mask = U.maskBytes(p);
    const got = U.andBytes(destBytes, mask);
    return U.toIp(got) === U.toIp(netB) ? p : -1;
  }

  function mount(root) {
    rows = DEFAULT_ROWS.slice();
    function draw() {
      root.innerHTML = `
      <div class="lab-ui">
        <div class="row">
          <label>目的地址 <input type="text" id="lp-ip" value="192.0.2.162" size="16" aria-label="目的地址"></label>
          <button class="btn btn-primary" id="lp-go" type="button">查表转发</button>
          <span class="lab-note" style="margin:0">试试：</span>
          <button class="bm-btn lp-pre" data-ip="192.0.2.162">192.0.2.162（三层匹配）</button>
          <button class="bm-btn lp-pre" data-ip="192.0.2.100">192.0.2.100</button>
          <button class="bm-btn lp-pre" data-ip="198.51.100.7">198.51.100.7</button>
          <button class="bm-btn lp-pre" data-ip="8.8.8.8">8.8.8.8（走默认）</button>
        </div>
        <div id="lp-out"></div>
        <hr style="border:0;border-top:1px solid var(--line);margin:22px 0">
        <b style="font-size:14px;color:var(--ink-strong)">路由表（可编辑，模拟转发表）</b>
        <div class="tbl-wrap" style="margin-top:8px"><table class="tbl mono" id="lp-table">
          <thead><tr><th>前缀</th><th>下一跳 / 接口</th><th></th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr><td>${esc(r.prefix)}</td><td>${esc(r.next)}</td><td><button class="bm-btn lp-del" data-i="${i}" aria-label="删除第${i + 1}行">删除</button></td></tr>`).join("")}</tbody>
        </table></div>
        <div class="row">
          <label>前缀 <input type="text" id="lp-np" value="192.0.2.192/28" size="18" aria-label="新前缀"></label>
          <label>下一跳 <input type="text" id="lp-nn" value="192.0.2.193" size="16" aria-label="新下一跳"></label>
          <button class="btn btn-soft" id="lp-add" type="button">添加路由</button>
        </div>
        <div id="lp-addmsg"></div>
        <div class="lab-note">最长前缀匹配（LPM）：对目的地址逐一与表内前缀做 AND 比较，命中所有匹配项中<b>前缀最长</b>（最具体）的一项；0.0.0.0/0 匹配一切，是兜底。转发面逐包独立查表。依据：RFC 791、RFC 4632（CIDR 消除分类编址后的查表方式）。</div>
      </div>`;

      const out = root.querySelector("#lp-out");
      function lookup() {
        const s = root.querySelector("#lp-ip").value.trim();
        const v = U.validateIPv4(s);
        if (!v.ok) { out.innerHTML = `<div class="lab-err" role="alert"><b>输入不合法：</b>${esc(v.err)}</div>`; return; }
        const dest = v.bytes;
        const destBits = U.fullBits(dest);
        const results = rows.map((r, i) => ({ r, i, p: matches(dest, r.prefix) })).filter(x => x.p >= 0)
          .sort((a, b) => b.p - a.p);
        if (!results.length) {
          out.innerHTML = `<div class="lab-err" role="alert">目的地址 ${esc(s)} 不匹配表中任何前缀（连默认路由都没有），丢弃。</div>`;
          return;
        }
        const win = results[0];
        const winNet = win.r.prefix.split("/")[0];
        const winBits = U.fullBits(U.toBytes(winNet));
        let h = `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>表内前缀</th><th>前缀长度</th><th>AND 结果 = 前缀网络号？</th><th>下一跳 / 接口</th></tr></thead><tbody>`;
        results.forEach((x, k) => {
          h += `<tr${k === 0 ? ' class="hl"' : ""}><td class="mono">${esc(x.r.prefix)}</td><td>/${x.p}</td><td><span class="ok">✓ 匹配</span>（AND 得 ${esc(winNetFor(x.r.prefix, dest))}）</td><td>${esc(x.r.next)}</td></tr>`;
        });
        h += `</tbody></table></div>`;
        if (results.length > 1) {
          h += `<div class="step-panel"><b>逐步判定｜为什么选 /${win.p}？</b><div style="margin-top:6px">
            目的地址二进制：<code>${destBits}</code><br>`;
          results.slice(0, 3).forEach(x => {
            const netB = x.r.prefix.split("/")[0];
            h += `/${x.p}　${esc(x.r.prefix)}　比较前 ${x.p} 位：<code>${U.bitsHtml(U.fullBits(U.toBytes(netB)), x.p)}</code> ${U.bitsHtml(destBits, x.p).replace(/ style="[^"]*"/g, "")}<br>`;
          });
          h += `前 ${win.p} 位完全一致 → 命中；其余匹配项前缀更短、更不具体。<b>最长前缀胜出</b>：转发给 ${esc(win.r.next)}。</div></div>`;
        } else {
          h += `<div class="step-panel"><b>逐步判定</b><div style="margin-top:6px">目的地址 <code>${destBits}</code> 只命中一项（/${win.p}），转发给 <b>${esc(win.r.next)}</b>。${win.p === 0 ? "（0.0.0.0/0 与任何地址 AND 都得 0.0.0.0，永远匹配——这就是默认路由兜底的原因。）" : ""}</div></div>`;
        }
        out.innerHTML = h;
      }
      function winNetFor(prefix, dest) {
        const [net, len] = prefix.split("/");
        return U.toIp(U.andBytes(dest, U.maskBytes(parseInt(len, 10))));
      }
      root.querySelector("#lp-go").addEventListener("click", lookup);
      root.querySelector("#lp-ip").addEventListener("keydown", e => { if (e.key === "Enter") lookup(); });
      root.querySelectorAll(".lp-pre").forEach(b => b.addEventListener("click", () => {
        root.querySelector("#lp-ip").value = b.dataset.ip; lookup();
      }));
      root.querySelectorAll(".lp-del").forEach(b => b.addEventListener("click", () => {
        rows.splice(+b.dataset.i, 1); draw();
      }));
      root.querySelector("#lp-add").addEventListener("click", () => {
        const p = root.querySelector("#lp-np").value.trim(), n = root.querySelector("#lp-nn").value.trim();
        const msg = root.querySelector("#lp-addmsg");
        const [net, len] = p.split("/");
        const v1 = net ? U.validateIPv4(net) : { ok: false, err: "缺少 /前缀" };
        const v2 = len ? U.validatePrefix(len) : { ok: false, err: "缺少 /前缀" };
        const v3 = U.validateIPv4(n);
        if (!v1.ok || !v2.ok || !v3.ok) { msg.innerHTML = `<div class="lab-err" role="alert">添加失败：${esc(!v1.ok ? v1.err : !v2.ok ? v2.err : v3.err)}</div>`; return; }
        const canon = net + "/" + v2.prefix;
        if (rows.some(r => r.prefix === canon)) { msg.innerHTML = `<div class="lab-err" role="alert">已存在相同前缀 ${esc(canon)}。</div>`; return; }
        if (canon !== "0.0.0.0/0" && U.toIp(U.andBytes(U.toBytes(net), U.maskBytes(v2.prefix))) !== net) {
          msg.innerHTML = `<div class="lab-err" role="alert">前缀写法不规范：${esc(net)}/${v2.prefix} 不是网络地址（AND 掩码后不相等）。请写网络号，如 192.0.2.192/28。</div>`; return;
        }
        rows.push({ prefix: canon, next: n });
        msg.innerHTML = `<div class="lab-out"><span class="ok">已添加 ${esc(canon)}</span>，表共 ${rows.length} 行。</div>`;
        draw();
      });
      lookup();
    }
    draw();
  }

  return { id: "lpm", title: "最长前缀匹配查表", chapter: 3, summary: "可编辑路由表，输入目的地址演示逐条 AND 匹配、比较前缀长度并选出最优表项，直观理解 LPM 与默认路由兜底。", mount };
})();
