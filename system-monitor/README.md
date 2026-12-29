# system-monitor 系统资源监控

实时网页仪表盘,展示本机 **CPU / 内存 / 磁盘 / 网络 / GPU(海光 DCU)** 资源占用情况。

## 功能

- **CPU**:总占用率曲线、负载(1/5/15 分钟)、主频、每核心占用率热力图
- **内存**:占用率环形图、已用/总量、Swap、历史曲线
- **磁盘**:各分区容量与占用条形图、根分区 KPI、系统级读/写吞吐曲线(仅统计物理整盘,避免分区/LVM 重复计数)
- **网络**:上行/下行实时速率曲线(自动量程)、累计收发流量
- **GPU**:通过 `rocm-smi` 采集,每卡显示利用率、显存、温度、功耗,附多卡利用率历史曲线
- 自动刷新(间隔跟随 `--interval`,默认 2 秒),深色主题,纯原生 Canvas 绘图(无第三方前端依赖,离线可用)

## 启动

```bash
python3 server.py                     # 默认监听 0.0.0.0:8084
python3 server.py --port 9000         # 换端口
python3 server.py --interval 3        # 换采样间隔(秒)
python3 server.py --host 127.0.0.1    # 仅本机访问
```

浏览器访问:`http://<本机IP>:8084/`

> 安全提示:默认监听所有网卡,局域网内任何人都能读到主机名、CPU 型号与资源占用。
> 如仅供本机使用,请加 `--host 127.0.0.1`;不建议直接暴露到公网。

## 依赖

- Python 3.8+ 与 `psutil`
- GPU 数据需要 `rocm-smi`(自动在 PATH、`/opt/dtk/bin`、`/opt/hyhal/bin` 中查找);
  找不到时页面优雅降级,仅 GPU 区域提示不可用

## 目录结构

```
system-monitor/
├── server.py          # 后端:采样线程 + HTTP 服务 + /api/stats 接口
├── static/
│   ├── index.html     # 页面结构
│   ├── style.css      # 深色主题样式
│   └── app.js         # 轮询 + Canvas 图表
└── README.md
```

## API

`GET /api/stats` 返回 JSON:

```json
{
  "ts": 1766750000.0,
  "interval": 2.0,
  "host": {"hostname": "...", "cpu_model": "...", "cpu_count": 255, "uptime": 123},
  "cpu": {"percent": 12.3, "per_core": [1.0, ...], "loadavg": [7.0, 8.2, 8.6], "freq": {"current": 2200.0}},
  "mem": {"total": 0, "used": 0, "available": 0, "percent": 0.0, "swap_total": 0, "swap_used": 0, "swap_percent": 0.0},
  "disk": {"partitions": [
      {"mount": "/", "device": "/dev/...", "fstype": "ext4",
       "total": 0, "used": 0, "free": 0, "percent": 12.3}
    ], "read_bps": 0.0, "write_bps": 0.0},
  "net": {"rx_bps": 0.0, "tx_bps": 0.0, "rx_total": 0, "tx_total": 0},
  "gpu": {"available": true, "error": null, "devices": [
    {"index": 0, "name": "K100_AI", "util": 39.2, "mem_percent": 98, "mem_used_mib": 64516,
     "mem_total_mib": 65520, "temp": 69.0, "power": 248.0, "power_cap": 400.0, "mode": "Normal"}
  ]}
}
```

说明:`read_bps` / `write_bps` / `rx_bps` / `tx_bps` 为相邻两次采样的差分速率(字节/秒),
首帧及间隔过短时为 0;`interval` 供前端自适应轮询节奏。
