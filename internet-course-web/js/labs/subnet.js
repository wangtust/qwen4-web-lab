/* lab: subnet — IPv4 子网计算（验证 /0、/31、/32 与非法输入，说明 RFC 3021） */
window.CW = window.CW || {};
CW.labs = CW.labs || {};
CW.labs.subnet = (function () {
  const U = CW.labui, esc = CW.render.esc;

  function fmtNum(n) { return n.toLocaleString("zh-CN"); }
  function pow2(k) { return Math.pow(2, k); }

  function compute(ipStr, prefix) {
    const bytes = U.toBytes(ipStr);
    const mask = U.maskBytes(prefix);
    const net = U.andBytes(bytes, mask);
    const bcast = U.orBytes(net, U.notBytes(mask));
    const hostBits = 32 - prefix;
    const addrs = pow2(hostBits);
    let usableMin, usableMax, usableCount, mode;
    if (prefix === 0) {
      mode = "default"; usableMin = null; usableMax = null; usableCount = addrs;
    } else if (prefix === 31) {
      mode = "p2p"; usableMin = U.toIp(net); usableMax = U.toIp(bcast); usableCount = 2;
    } else if (prefix === 32) {
      mode = "host"; usableMin = U.toIp(net); usableMax = U.toIp(net); usableCount = 1;
    } else {
      mode = "normal";
      usableMin = U.toIp(U.addOne(net));
      const last = U.andBytes(bcast, [255, 255, 255, 254]); // 广播-1
      usableMax = U.toIp(last);
      usableCount = addrs - 2;
    }
    return { bytes, mask, net, bcast, hostBits, addrs, usableMin, usableMax, usableCount, mode };
  }

  function rowStep(no, title, body) {
    return `<div class="step-panel"><b>步骤 ${no}｜${title}</b><div style="margin-top:6px">${body}</div></div>`;
  }

  function renderResult(out, ipStr, prefix) {
    const { bytes, mask, net, bcast, hostBits, addrs, usableMin, usableMax, usableCount, mode } = out;
    const addrBits = U.fullBits(bytes);
    const maskBits = U.fullBits(mask);
    let h = "";

    h += rowStep(1, "写成二进制，标出网络位/主机位分界（青色 = 网络前缀位）",
      `地址　<b class="mono">${esc(ipStr)}</b><br><code>${U.bitsHtml(addrBits, prefix)}</code><br>` +
      `掩码　/<b>${prefix}</b> → <b class="mono">${U.toIp(mask)}</b><br><code>${U.bitsHtml(maskBits, prefix)}</code>`);

    if (mode === "default") {
      h += rowStep(2, "前缀长度 = 0：默认路由",
        `掩码全 0，与任何地址按位与都得到 <code>0.0.0.0</code>，即 <b>0.0.0.0/0</b>。它不表示"一个子网"，而是<b>默认路由</b>：路由表中所有更具体前缀都不匹配时的最后兜底。地址空间共 2³² = ${fmtNum(addrs)} 个地址，"可用主机数/广播地址"的概念在此不适用。`);
      return h;
    }

    const netAnd = U.fullBits(U.andBytes(bytes, mask));
    h += rowStep(2, "网络地址 = 地址 AND 掩码（逐位与）",
      `<code>${U.bitsHtml(addrBits, prefix)}</code><br>AND <code>${U.bitsHtml(maskBits, prefix)}</code><br>= <code>${netAnd}</code><br>→ 网络地址 <b class="mono">${U.toIp(net)}/${prefix}</b>（主机位全 0）`);

    if (mode === "p2p") {
      h += rowStep(3, "/31：没有广播地址，两个地址都分配给接口（RFC 3021）",
        `RFC 3021 规定：在<b>点对点链路</b>（如两台路由器直连）上使用 /31 时，<b>不再保留</b>"网络地址"和"广播地址"，两个地址分别配置给链路两端的接口，共 <b>2 个可用地址</b>。相比 /30（4 个地址、2 个可用），每条点对点链路节省 2 个地址。注意：/31 <b>只</b>适用于点对点链路，普通局域网/广播多路访问网段不得使用。本例两个地址：<b class="mono">${esc(usableMin)}</b> 与 <b class="mono">${esc(usableMax)}</b>。`);
      return h;
    }
    if (mode === "host") {
      h += rowStep(3, "/32：单个主机",
        `前缀占满 32 位，整个"子网"只有 <b>1 个地址</b>，即 ${esc(ipStr)} 本身。/32 常用于：<b>主机路由</b>（精确指向某一台设备）、环回接口地址、以及路由表中"命中即转发"的精确匹配项。不存在可用主机区间与广播地址的概念。`);
      return h;
    }

    const bcastBits = U.fullBits(U.orBytes(net, U.notBytes(mask)));
    h += rowStep(3, "广播地址 = 网络地址 OR（掩码取反）",
      `<code>${U.bitsHtml(U.fullBits(net), prefix)}</code><br>OR&nbsp <code>${U.bitsHtml(U.fullBits(U.notBytes(mask)), prefix)}</code><br>= <code>${bcastBits}</code><br>→ 广播地址 <b class="mono">${U.toIp(bcast)}</b>（主机位全 1）`);
    h += rowStep(4, "可用主机范围与数量",
      `范围：<b class="mono">${esc(usableMin)}</b> ～ <b class="mono">${esc(usableMax)}</b>（首尾各去掉网络号与广播地址）<br>` +
      `地址总数 2^${hostBits} = ${fmtNum(addrs)}，可用主机数 = 2^${hostBits} − 2 = <b>${fmtNum(usableCount)}</b>`);
    return h;
  }

  function mount(root) {
    root.innerHTML = `
    <div class="lab-ui" id="sb-ui">
      <div class="row">
        <label>IPv4 地址 <input type="text" id="sb-ip" value="192.0.2.130" size="16" aria-label="IPv4 地址"></label>
        <label>前缀长度 <input type="text" id="sb-pfx" value="26" size="4" aria-label="前缀长度"></label>
        <button class="btn btn-primary" id="sb-go" type="button">计算</button>
        <button class="btn btn-soft" id="sb-reset" type="button">重置</button>
      </div>
      <div class="row" role="group" aria-label="示例">
        <span class="lab-note" style="margin:0">试一例：</span>
        <button class="bm-btn sb-pre" data-ip="192.0.2.0" data-p="24">192.0.2.0/24 文档示例网段</button>
        <button class="bm-btn sb-pre" data-ip="10.10.0.0" data-p="22">10.10.0.0/22 私网块</button>
        <button class="bm-btn sb-pre" data-ip="192.0.2.4" data-p="31">/31 点对点链路</button>
        <button class="bm-btn sb-pre" data-ip="192.0.2.1" data-p="32">/32 主机路由</button>
        <button class="bm-btn sb-pre" data-ip="0.0.0.0" data-p="0">/0 默认路由</button>
        <button class="bm-btn sb-pre" data-ip="192.0.2.256" data-p="24" data-bad="1">非法：256 越界</button>
        <button class="bm-btn sb-pre" data-ip="192.0.2" data-p="24" data-bad="1">非法：缺一段</button>
        <button class="bm-btn sb-pre" data-ip="192.0.2.1" data-p="33" data-bad="1">非法：前缀 33</button>
        <button class="bm-btn sb-pre" data-ip="010.1.1.1" data-p="8" data-bad="1">非法：前导零</button>
      </div>
      <div id="sb-out"></div>
      <hr style="border:0;border-top:1px solid var(--line);margin:22px 0">
      <b style="font-size:14px;color:var(--ink-strong)">VLSM 速算：给定主机数，求最合适的块</b>
      <div class="row" style="margin-top:8px">
        <label>需要可用主机数 <input type="text" id="sb-h" value="60" size="5" aria-label="需要可用主机数"></label>
        <button class="btn btn-primary" id="sb-h-go" type="button">速算</button>
      </div>
      <div id="sb-h-out"></div>
      <div class="lab-note">依据：RFC 791（编址）、RFC 4632（CIDR）、RFC 3021（/31 点对点链路）。示例地址取自文档保留段 192.0.2.0/24（RFC 5737）与私网段 10.0.0.0/8（RFC 1918），不会指向真实主机。本实验完全在浏览器内模拟。</div>
    </div>`;

    const out = root.querySelector("#sb-out");
    function calc() {
      const ipStr = root.querySelector("#sb-ip").value.trim();
      const pStr = root.querySelector("#sb-pfx").value.trim();
      const v1 = U.validateIPv4(ipStr), v2 = U.validatePrefix(pStr);
      if (!v1.ok || !v2.ok) {
        out.innerHTML = `<div class="lab-err" role="alert"><b>输入不合法：</b>${esc(!v1.ok ? v1.err : v2.err)}</div>` +
          `<div class="lab-note">合法输入：四段 0–255 的点分十进制（无前导零），前缀 0–32 的整数。</div>`;
        return;
      }
      const r = compute(ipStr, v2.prefix);
      out.innerHTML = renderResult(r, ipStr, v2.prefix);
    }
    root.querySelector("#sb-go").addEventListener("click", calc);
    root.querySelector("#sb-ip").addEventListener("keydown", e => { if (e.key === "Enter") calc(); });
    root.querySelector("#sb-pfx").addEventListener("keydown", e => { if (e.key === "Enter") calc(); });
    root.querySelectorAll(".sb-pre").forEach(b => b.addEventListener("click", () => {
      root.querySelector("#sb-ip").value = b.dataset.ip;
      root.querySelector("#sb-pfx").value = b.dataset.p;
      calc();
      out.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
    root.querySelector("#sb-reset").addEventListener("click", () => {
      root.querySelector("#sb-ip").value = "192.0.2.130";
      root.querySelector("#sb-pfx").value = "26";
      out.innerHTML = "";
    });

    const hout = root.querySelector("#sb-h-out");
    root.querySelector("#sb-h-go").addEventListener("click", () => {
      const s = root.querySelector("#sb-h").value.trim();
      if (!/^\d{1,9}$/.test(s)) { hout.innerHTML = `<div class="lab-err" role="alert">请输入 0–999999999 的整数。</div>`; return; }
      const h = parseInt(s, 10);
      if (h > pow2(30) - 2) { hout.innerHTML = `<div class="lab-err" role="alert">${fmtNum(h)} 台主机超出了单个 IPv4 网段可承载的规模（/1 也只剩 ${fmtNum(pow2(31) - 2)} 个可用地址）。</div>`; return; }
      // 需要 2^(32-p) - 2 >= h 的最小 p
      let p = 30;
      while (p > 0 && pow2(32 - p) - 2 < h) p--;
      const block = pow2(32 - p);
      hout.innerHTML = `<div class="lab-out"><span class="ok">需要 /${p}</span>：块大小 2^(32−${p}) = 2^${32 - p} = <b>${fmtNum(block)}</b> 个地址，` +
        `去掉网络号与广播地址后可用 <b>${fmtNum(block - 2)}</b> ≥ ${fmtNum(h)}。` +
        `若前缀再短一位（/${p - 1} 或更小）会浪费地址；再长一位（/${p + 1}）只有 ${fmtNum(pow2(31 - p) - 2)} 个可用地址，不够。<br>` +
        `<span class="lab-note">例：192.0.2.0/24 要切出 60 台主机的小网段 → 取 192.0.2.0/${p}，下一个子网从 192.0.2.${block} 开始（块内步长 ${block}）。</span></div>`;
    });

    calc(); // 初始演示
  }

  return { id: "subnet", title: "IPv4 子网计算", chapter: 2, summary: "输入地址与前缀，逐步演算网络号、广播地址与可用主机范围；验证 /0、/31、/32 与非法输入，并解释 RFC 3021。", mount };
})();
