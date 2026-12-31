#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""系统资源监控服务:实时展示 CPU / 内存 / 磁盘 / 网络 / GPU(海光 DCU)使用情况。

GPU 数据通过 rocm-smi(或 hy-smi)采集;其余指标使用 psutil。

用法:
    python3 server.py [--host 0.0.0.0] [--port 8084] [--interval 2] [--token SECRET]

依赖: Python 3.8+ 与 psutil(其余均为标准库)。
"""
from __future__ import annotations

import argparse
import hmac
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlparse

import psutil

ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / "static"

LOCK = threading.Lock()
STATE: dict = {}
TOKEN: str | None = None  # 访问令牌(--token);None 表示不启用鉴权


# --------------------------------------------------------------------------
# GPU(rocm-smi / hy-smi)
# --------------------------------------------------------------------------

def find_smi() -> str | None:
    """定位 rocm-smi / hy-smi 可执行文件。"""
    for cand in ("rocm-smi", "/opt/dtk/bin/rocm-smi", "/opt/hyhal/bin/hy-smi"):
        found = shutil.which(cand)
        if found and os.access(found, os.X_OK):
            return found
        if Path(cand).is_file() and os.access(cand, os.X_OK):
            return cand
    return None


SMI = find_smi()

_GPU_NAME_LOCK = threading.Lock()
_GPU_NAMES: dict[int, str] = {}


def _run_smi(args: list[str], timeout: float = 10) -> str:
    proc = subprocess.run([SMI, *args], capture_output=True, text=True, timeout=timeout)
    return proc.stdout


def _fetch_gpu_names() -> None:
    """GPU 型号基本不变,启动时取一次即可。"""
    if not SMI:
        return
    try:
        out = _run_smi(["--showproductname"])
        # 海光输出 HCU[i],标准 ROCm 输出 GPU[i];"Card Series" 大小写因版本而异
        pat = re.compile(r"(?:GPU|HCU)\[(\d+)\]\s*:\s*Card\s+Series:\s*(\S+)", re.IGNORECASE)
        for m in pat.finditer(out):
            with _GPU_NAME_LOCK:
                _GPU_NAMES[int(m.group(1))] = m.group(2)
    except Exception:
        pass


# rocm-smi 默认汇总表,例如:
# 0       69.0C    248.0W     auto     400.0W     98%        39.2%     Normal
_TABLE_RE = re.compile(
    r"^\s*(\d+)\s+([\d.]+)C\s+([\d.]+)W\s+(\S+)\s+([\d.]+)W\s+(\d+)%\s+([\d.]+)%\s+(\S+)\s*$"
)
# HCU[0]  : vram Total Memory (MiB): 65520 / vram Total Used Memory (MiB): 64516
# (标准 ROCm 环境下前缀为 GPU[i],故两者都匹配)
_MEM_RE = re.compile(r"(?:GPU|HCU)\[(\d+)\]\s*:\s*vram Total (Used )?Memory \(MiB\):\s*(\d+)")


def sample_gpu() -> dict:
    """调用 rocm-smi 采集全部 GPU 状态;失败时优雅降级。"""
    if not SMI:
        return {"available": False, "error": "未找到 rocm-smi / hy-smi", "devices": []}
    try:
        devices: dict[int, dict] = {}
        for line in _run_smi([]).splitlines():
            m = _TABLE_RE.match(line)
            if not m:
                continue
            idx = int(m.group(1))
            devices[idx] = {
                "index": idx,
                "temp": float(m.group(2)),
                "power": float(m.group(3)),
                "perf": m.group(4),
                "power_cap": float(m.group(5)),
                "mem_percent": float(m.group(6)),
                "util": float(m.group(7)),
                "mode": m.group(8),
            }
        if not devices:
            return {"available": False, "error": "无法解析 rocm-smi 输出", "devices": []}

        try:  # 显存绝对值(可选,失败不影响主流程)
            for line in _run_smi(["--showmeminfo", "vram"]).splitlines():
                m = _MEM_RE.search(line)
                if m:
                    idx = int(m.group(1))
                    if idx in devices:
                        if m.group(2):
                            devices[idx]["mem_used_mib"] = int(m.group(3))
                        else:
                            devices[idx]["mem_total_mib"] = int(m.group(3))
        except Exception:
            pass

        with _GPU_NAME_LOCK:
            names = dict(_GPU_NAMES)
        for idx, dev in devices.items():
            dev["name"] = names.get(idx, "DCU")
        return {
            "available": True,
            "error": None,
            "devices": [devices[k] for k in sorted(devices)],
        }
    except subprocess.TimeoutExpired:
        return {"available": False, "error": "rocm-smi 执行超时", "devices": []}
    except Exception as exc:  # noqa: BLE001
        return {"available": False, "error": f"GPU 采集失败: {exc}", "devices": []}


# --------------------------------------------------------------------------
# CPU / 内存
# --------------------------------------------------------------------------

def cpu_model() -> str:
    try:
        with open("/proc/cpuinfo", encoding="utf-8", errors="ignore") as fh:
            for line in fh:
                if line.lower().startswith("model name"):
                    return line.split(":", 1)[1].strip()
    except OSError:
        pass
    return "未知 CPU"


HOST = {
    "hostname": os.uname().nodename,
    "cpu_model": cpu_model(),
    "cpu_count": psutil.cpu_count(logical=True) or 0,
    "boot_time": psutil.boot_time(),
}


def build_snapshot(gpu: dict, io: dict, interval: float) -> dict:
    per_core = psutil.cpu_percent(percpu=True)
    overall = round(sum(per_core) / len(per_core), 1) if per_core else 0.0
    try:
        loadavg = [round(x, 2) for x in os.getloadavg()]
    except OSError:
        loadavg = [0.0, 0.0, 0.0]
    freq = None
    try:
        f = psutil.cpu_freq()
        if f and f.current:
            freq = {"current": round(f.current, 1)}
    except Exception:
        pass
    vm = psutil.virtual_memory()
    sw = psutil.swap_memory()
    with _PROC_LOCK:
        proc = _PROC_STATE  # 引用替换式更新,旧快照持有旧引用即可,无需深拷贝
    return {
        "ts": time.time(),
        "interval": interval,
        "host": {**HOST, "uptime": round(time.time() - HOST["boot_time"])},
        "cpu": {
            "percent": overall,
            "per_core": [round(x, 1) for x in per_core],
            "loadavg": loadavg,
            "freq": freq,
        },
        "mem": {
            "total": vm.total,
            "used": vm.used,
            "available": vm.available,
            "percent": vm.percent,
            "swap_total": sw.total,
            "swap_used": sw.used,
            "swap_percent": sw.percent,
        },
        "disk": io["disk"],
        "net": io["net"],
        "gpu": gpu,
        "processes": proc,
    }


def sampler_loop(interval: float) -> None:
    global STATE
    psutil.cpu_percent(percpu=True)  # 预热,让第一次采样就有差值
    time.sleep(0.5)                  # 让预热稳定,避免首帧 CPU/速率出现假尖峰
    while True:
        started = time.time()
        try:
            snap = build_snapshot(sample_gpu(), sample_io(), interval)
            with LOCK:
                STATE = snap
        except Exception as exc:  # noqa: BLE001
            # 单次采样失败不终止线程:保留上一帧数据,下一轮重试
            print(f"[system-monitor] 采样异常: {exc}", file=sys.stderr)
        time.sleep(max(0.2, interval - (time.time() - started)))


# --------------------------------------------------------------------------
# 进程(Top CPU / 内存列表)
# --------------------------------------------------------------------------

# 本机进程数达数千(2026-12 实测 2690 个,全量迭代约 150ms),放进主采样线程
# 会拖慢 CPU/磁盘/网络等核心指标,故用独立线程、较慢节奏采样。
PROC_INTERVAL = 5.0
PROC_TOP_N = 8  # 每榜条数

_PROC_LOCK = threading.Lock()
_PROC_STATE: dict = {"count": 0, "top_cpu": [], "top_mem": []}


def sample_processes() -> dict:
    """全量扫描进程:总数 + CPU / 内存两榜(各自降序,同值按 pid 升序稳定排序)。

    每进程 CPU 为 psutil cpu_percent(None) 的差分口径:相对单核、可超 100%
    (与 top 的 Irix 模式同义,psutil 文档明示 "A value > 100.0 can be
    returned");rss 含共享页,跨进程求和会高估(与 free/top 同惯例)。
    psutil 的 process_iter 内部缓存 Process 实例(_pmap),差分跨轮次成立。
    """
    rows: list[dict] = []
    for p in psutil.process_iter():
        try:
            rows.append({
                "pid": p.pid,
                "name": p.name(),
                "user": p.username(),
                "cpu": round(p.cpu_percent(None), 1),
                "rss": p.memory_info().rss,
            })
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue  # 进程已退出 / 无权限读取:跳过单个
    top_cpu = sorted(rows, key=lambda r: (-r["cpu"], r["pid"]))[:PROC_TOP_N]
    top_mem = sorted(rows, key=lambda r: (-r["rss"], r["pid"]))[:PROC_TOP_N]
    return {"count": len(rows), "top_cpu": top_cpu, "top_mem": top_mem}


def proc_loop() -> None:
    global _PROC_STATE
    # 预热:首轮 cpu_percent(None) 只建基线(返回 0);短暂窗口后尽快出首帧真差分
    try:
        for p in psutil.process_iter():
            try:
                p.cpu_percent(None)
            except Exception:  # noqa: BLE001
                pass
    except Exception:  # noqa: BLE001
        pass
    time.sleep(0.5)
    while True:
        started = time.time()
        try:
            snap = sample_processes()
            with _PROC_LOCK:
                _PROC_STATE = snap
        except Exception as exc:  # noqa: BLE001
            # 单次扫描失败不终止线程:保留上一帧数据,下一轮重试
            print(f"[system-monitor] 进程采样异常: {exc}", file=sys.stderr)
        time.sleep(max(1.0, PROC_INTERVAL - (time.time() - started)))


# --------------------------------------------------------------------------
# 磁盘 / 网络 I/O
# --------------------------------------------------------------------------

# 只统计物理整盘:排除分区(sda1、nvme0n1p1)、LVM(dm-0)、loop 等,避免重复计数
_PHYS_DISK_RE = re.compile(r"^(?:sd[a-z]+|hd[a-z]+|vd[a-z]+|xvd[a-z]+|nvme\d+n\d+|mmcblk\d+)$")

_PREV_IO: dict = {"ts": 0.0, "rd": None, "wr": None, "rx": None, "tx": None}
_PREV_NET: dict[str, dict] = {}  # 每网卡上次计数器 {rx, tx},供按网卡速率差分


def sample_io() -> dict:
    """采集分区用量、磁盘 I/O 与网络 I/O(聚合 + 按网卡)。

    速率(字节/秒)由相邻两次快照差分得到;首次调用或间隔过短时返回 0。
    """
    now = time.time()
    old = dict(_PREV_IO)
    dt = now - old["ts"] if old["ts"] else 0.0

    def rate(cur, prev_val):
        if cur is None or prev_val is None or dt < 0.5:
            return 0.0
        return round(max(0, cur - prev_val) / dt, 1)

    # 分区:按容量从大到小返回全部(前端默认只渲染前 4 个,>4 时出「展开全部」按钮)
    partitions: list[dict] = []
    try:
        for p in psutil.disk_partitions(all=False):
            try:
                u = psutil.disk_usage(p.mountpoint)
            except OSError:
                continue
            if u.total > 0:
                partitions.append({
                    "mount": p.mountpoint,
                    "device": p.device,
                    "fstype": p.fstype,
                    "total": u.total,
                    "used": u.used,
                    "free": u.free,
                    "percent": u.percent,
                })
    except Exception:
        pass
    partitions.sort(key=lambda x: x["total"], reverse=True)

    # 磁盘 I/O:优先汇总物理整盘;找不到时退回系统聚合值
    rd = wr = None
    try:
        counters = psutil.disk_io_counters(perdisk=True) or {}
        phys = [c for name, c in counters.items() if _PHYS_DISK_RE.match(name)]
        if phys:
            rd = sum(c.read_bytes for c in phys)
            wr = sum(c.write_bytes for c in phys)
        else:
            agg = psutil.disk_io_counters()
            if agg:
                rd, wr = agg.read_bytes, agg.write_bytes
    except Exception:
        pass

    # 网络 I/O
    net_counters = None
    try:
        net_counters = psutil.net_io_counters()
    except Exception:
        pass

    # 按网卡明细:差分方式与聚合同,计数器重置(负差值)按 0 处理。
    # errin/errout/dropin/dropout 为内核驱动累计统计(自网卡注册起,只增;
    # 驱动重载/虚拟网桥重建可能清零),供前端明细表展示丢包/错误信号。
    per_cur = {}
    try:
        per_cur = psutil.net_io_counters(pernic=True) or {}
    except Exception:
        pass
    pernic: list[dict] = []
    for name in sorted(per_cur):
        c = per_cur[name]
        prev = _PREV_NET.get(name)
        if prev and dt >= 0.5:
            rx_r = round(max(0, c.bytes_recv - prev["rx"]) / dt, 1)
            tx_r = round(max(0, c.bytes_sent - prev["tx"]) / dt, 1)
        else:
            rx_r = tx_r = 0.0
        pernic.append({
            "name": name,
            "rx_bps": rx_r,
            "tx_bps": tx_r,
            "rx_total": c.bytes_recv,
            "tx_total": c.bytes_sent,
            "errin": c.errin,
            "errout": c.errout,
            "dropin": c.dropin,
            "dropout": c.dropout,
        })
        _PREV_NET[name] = {"rx": c.bytes_recv, "tx": c.bytes_sent}
    for gone in set(_PREV_NET) - set(per_cur):  # 清理已消失网卡的记录
        del _PREV_NET[gone]

    _PREV_IO.update(
        ts=now,
        rd=rd,
        wr=wr,
        rx=net_counters.bytes_recv if net_counters else None,
        tx=net_counters.bytes_sent if net_counters else None,
    )

    return {
        "disk": {
            "partitions": partitions,
            "read_bps": rate(rd, old["rd"]),
            "write_bps": rate(wr, old["wr"]),
        },
        "net": {
            "rx_bps": rate(net_counters.bytes_recv if net_counters else None, old["rx"]),
            "tx_bps": rate(net_counters.bytes_sent if net_counters else None, old["tx"]),
            "rx_total": net_counters.bytes_recv if net_counters else 0,
            "tx_total": net_counters.bytes_sent if net_counters else 0,
            "pernic": pernic,
        },
    }


# --------------------------------------------------------------------------
# HTTP 服务
# --------------------------------------------------------------------------

class _UnknownNic(Exception):
    """?nic= 指定了不存在的网卡(与"服务未就绪"的 503 区分,回 404)。"""


def apply_nic_filter(snap: dict, nic: str) -> dict:
    """返回把 net 聚合口径字段切换为指定网卡的快照副本;网卡不存在抛 _UnknownNic。

    pernic 明细列表原样保留(脚本可继续看到全部网卡);仅 rx/tx 四个字段换为该网卡值,
    并附 nic 字段标明口径——与前端网卡下拉的取数口径一致。
    """
    for x in snap.get("net", {}).get("pernic", []):
        if x.get("name") == nic:
            out = dict(snap)
            net = dict(out["net"])
            net["nic"] = nic
            net["rx_bps"] = x["rx_bps"]
            net["tx_bps"] = x["tx_bps"]
            net["rx_total"] = x["rx_total"]
            net["tx_total"] = x["tx_total"]
            out["net"] = net
            return out
    raise _UnknownNic(nic)


class Handler(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"  # 启用 keep-alive,降低 2 秒轮询的连接开销
    _cookie_wanted = False  # 本次请求经 ?token= 通过鉴权,响应需下发会话 cookie

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(STATIC_DIR), **kwargs)

    def _cookie_token(self) -> str:
        """读取 sm_token 会话 cookie(?token= 首次访问时升级,见 _auth_ok)。"""
        raw = self.headers.get("Cookie", "")
        if not raw:
            return ""
        try:
            return unquote(SimpleCookie(raw).get("sm_token", "").value or "")
        except Exception:
            return ""

    def _auth_ok(self) -> bool:
        """启用 --token 时要求 ?token=<值> 或有效会话 cookie 匹配;未启用则直接放行。

        页面 URL 上的查询参数不会被 style.css / app.js 等子资源继承,若只认
        查询参数,浏览器将加载不到任何静态资源;故正确的 ?token= 同时升级为
        HttpOnly 会话 cookie(send_response 中下发),兼顾 URL 直达与页面可用。
        """
        if not TOKEN:
            return True
        got = parse_qs(urlparse(self.path).query).get("token", [""])[0]
        if got and hmac.compare_digest(got, TOKEN):
            self._cookie_wanted = True
            return True
        self._cookie_wanted = False
        return hmac.compare_digest(self._cookie_token(), TOKEN)

    def send_response(self, code, message=None):
        super().send_response(code, message)
        if self._cookie_wanted:  # URL token 升级为会话 cookie(HttpOnly + SameSite=Lax)
            self.send_header(
                "Set-Cookie",
                "sm_token=" + quote(TOKEN, safe="") + "; Path=/; HttpOnly; SameSite=Lax",
            )

    def _api_body(self, nic: str | None = None) -> bytes | None:
        """服务未就绪返回 None;nic 不存在抛 _UnknownNic;聚合口径附 nic=null 保持形状一致。"""
        with LOCK:
            snap = STATE
        if not snap:  # 服务尚未完成初始化
            return None
        if nic is not None:
            snap = apply_nic_filter(snap, nic)
        else:
            snap = dict(snap)
            net = dict(snap.get("net", {}))
            net["nic"] = None
            snap["net"] = net
        return json.dumps(snap, ensure_ascii=False).encode("utf-8")

    def _nic_param(self) -> str | None:
        return parse_qs(urlparse(self.path).query).get("nic", [""])[0] or None

    def _send_unknown_nic(self, nic: str) -> None:
        # 状态行须为 latin-1:只保留 ASCII 安全字符,防止回显恶意参数时编码崩溃
        safe = re.sub(r"[^\w.:\-]", "", nic, flags=re.ASCII)[:40] or "unknown"
        self.send_error(404, "Unknown nic: " + safe)

    def do_GET(self):
        if not self._auth_ok():
            # send_error 的 message 会进入状态行,只能用 latin-1 字符
            self.send_error(401, "Unauthorized: missing or invalid token")
            return
        if self.path.split("?", 1)[0] == "/api/stats":
            nic = self._nic_param()
            try:
                body = self._api_body(nic)
            except _UnknownNic:
                self._send_unknown_nic(nic)
                return
            if body is None:
                self.send_error(503, "Server is starting")  # 状态行须为 latin-1
                return
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def do_HEAD(self):
        if not self._auth_ok():
            self.send_error(401, "Unauthorized: missing or invalid token")
            return
        if self.path.split("?", 1)[0] == "/api/stats":
            nic = self._nic_param()
            try:
                body = self._api_body(nic)
            except _UnknownNic:
                self._send_unknown_nic(nic)
                return
            self.send_response(200 if body is not None else 503)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)) if body is not None else "0")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            return
        super().do_HEAD()

    def log_message(self, fmt, *args):  # 静默访问日志
        pass


def main() -> None:
    parser = argparse.ArgumentParser(description="系统资源监控(CPU/内存/磁盘/网络/GPU)")
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--port", type=int, default=8084)
    parser.add_argument("--interval", type=float, default=2.0, help="采样间隔(秒)")
    parser.add_argument("--token", default=None,
                        help="访问令牌:启用后所有请求需携带 ?token=<值>(默认关闭)")
    args = parser.parse_args()
    args.interval = max(0.5, args.interval)

    global STATE, TOKEN
    TOKEN = args.token
    STATE = build_snapshot(
        {"available": False, "error": "采集中…", "devices": []},
        sample_io(),
        args.interval,
    )

    try:
        server = ThreadingHTTPServer((args.host, args.port), Handler)
    except OSError as exc:
        print(f"[system-monitor] 无法监听 {args.host}:{args.port}: {exc}", file=sys.stderr)
        raise SystemExit(1)

    threading.Thread(target=_fetch_gpu_names, daemon=True).start()
    threading.Thread(target=sampler_loop, args=(args.interval,), daemon=True).start()
    threading.Thread(target=proc_loop, daemon=True).start()

    def _stop(_signum, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, _stop)

    print(f"[system-monitor] 监听 http://{args.host}:{args.port}  (采样间隔 {args.interval}s)")
    if args.host == "0.0.0.0":
        print("[system-monitor] 提示: 已监听所有网卡,局域网内可见系统信息;"
              " 如需仅本机访问请加 --host 127.0.0.1")
    if TOKEN:
        print(f"[system-monitor] 提示: 已启用访问令牌,浏览器访问需带 ?token={TOKEN}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[system-monitor] 已停止")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
