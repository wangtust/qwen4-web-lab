# system-monitor 系统资源监控

实时网页仪表盘,展示本机 **CPU / 内存 / 磁盘 / 网络 / GPU(海光 DCU)** 资源占用情况。

## 功能

- **CPU**:总占用率曲线、负载(1/5/15 分钟)、主频、每核心占用率热力图
- **内存**:占用率环形图、已用/总量、Swap、历史曲线
- **磁盘**:各分区容量与占用条形图、根分区 KPI、系统级读/写吞吐曲线(仅统计物理整盘,避免分区/LVM 重复计数)
- **网络**:上行/下行实时速率曲线(自动量程)、累计收发流量;支持按网卡明细切换(下拉框,默认为聚合口径)
- **GPU**:通过 `rocm-smi` 采集,每卡显示利用率、显存、温度、功耗,附多卡利用率历史曲线
- 自动刷新(间隔跟随 `--interval`,默认 2 秒);历史曲线保留最近 **5 分钟**(按时间窗口裁剪,与采样间隔无关)
- 深色主题,纯原生 Canvas 绘图(无第三方前端依赖,离线可用)

## 启动

```bash
python3 server.py                     # 默认监听 0.0.0.0:8084
python3 server.py --port 9000         # 换端口
python3 server.py --interval 3        # 换采样间隔(秒)
python3 server.py --host 127.0.0.1    # 仅本机访问
python3 server.py --token mysecret    # 启用访问令牌(默认关闭,见下)
```

浏览器访问:`http://<本机IP>:8084/`

> 安全提示:默认监听所有网卡,局域网内任何人都能读到主机名、CPU 型号与资源占用。
> 如仅供本机使用,请加 `--host 127.0.0.1`;不建议直接暴露到公网。

### 访问控制:`--token`(可选,默认关闭)

服务必须暴露在局域网时,可启用简单的令牌门槛:

```bash
python3 server.py --token mysecret
```

启用后**所有请求**(页面与 `/api/stats`)都必须携带查询参数:

```
http://<本机IP>:8084/?token=mysecret
```

前端会自动把 URL 中的 token 附加到 API 请求上,无需其他配置。
注意:token 出现在 URL 里,可能被浏览器历史、代理或访问日志记录,仅适合可信局域网;
更高安全性需求请用反向代理(TLS + Basic Auth),或 `--host 127.0.0.1` 仅本机绑定。

## 在 Docker / 容器中运行

- `psutil` 依赖 `/proc`(CPU/内存/网络计数器),Docker 默认会挂载;但容器内
  `/proc/meminfo` 通常显示**宿主机**数值而非容器 cgroup 配额,内存数字可能大于容器实际用量。
- 网络:`pernic` 与聚合口径都是**容器视角**(如只有 `eth0`),不是宿主机网卡。
- GPU:`rocm-smi` 需要访问加速卡,须透传设备与运行时库,例如
  `docker run --device /dev/kfd --device /dev/dri -v /opt/dtk:/opt/dtk …`
  (海光 DCU;标准 ROCm 一般是 `/dev/kfd` + `/dev/dri` + 镜像内 ROCm 运行时)。
  `rocm-smi` 不可用时 GPU 区域优雅降级,其余指标不受影响。
- 只想暴露给宿主机本机时,容器内用默认 `--host 0.0.0.0`,由 `-p 127.0.0.1:8084:8084` 控制发布范围。

## 依赖

- Python 3.8+ 与 `psutil`(本机 psutil 安装于 `/tmp/opencode/pylibs`,运行时需
  `PYTHONPATH=/tmp/opencode/pylibs python3 server.py …`)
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
  "net": {"rx_bps": 0.0, "tx_bps": 0.0, "rx_total": 0, "tx_total": 0,
    "pernic": [
      {"name": "eth0", "rx_bps": 0.0, "tx_bps": 0.0, "rx_total": 0, "tx_total": 0}
    ]},
  "gpu": {"available": true, "error": null, "devices": [
    {"index": 0, "name": "K100_AI", "util": 39.2, "mem_percent": 98, "mem_used_mib": 64516,
     "mem_total_mib": 65520, "temp": 69.0, "power": 248.0, "power_cap": 400.0, "mode": "Normal"}
  ]}
}
```

说明:`read_bps` / `write_bps` / `rx_bps` / `tx_bps` 为相邻两次采样的差分速率(字节/秒),
首帧及间隔过短时为 0;`interval` 供前端自适应轮询节奏。
`pernic` 为按网卡明细(含 `lo`、`bond0` 等),差分与计数器重置守卫语义同上,前端可下拉切换。
