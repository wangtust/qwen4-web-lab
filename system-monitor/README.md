# system-monitor 系统资源监控

实时网页仪表盘,展示本机 **CPU / 内存 / 磁盘 / 网络 / GPU(海光 DCU)** 资源占用情况。

## 功能

- **CPU**:总占用率曲线、负载(1/5/15 分钟)、主频、每核心占用率热力图(格子尺寸随屏宽
  自适应,窄屏加高画布保证 255 核可读性)
- **内存**:占用率环形图、已用/总量、Swap、历史曲线
- **磁盘**:各分区容量与占用条形图、根分区 KPI、系统级读/写吞吐曲线(仅统计物理整盘,避免分区/LVM 重复计数);API 返回**全部**分区,页面默认只渲染前 4 个,超过 4 个时出现「展开全部/收起」按钮
- **网络**:上行/下行实时速率曲线(自动量程)、累计收发流量;支持按网卡下拉切换(默认为聚合口径);**网卡明细表**(全部网卡一表,按累计流量降序,含每网卡累计收发与丢包/错误计数——`dropin+dropout` / `errin+errout`,>0 警示色高亮,窄屏在卡片内横向滚动)
- **GPU**:通过 `rocm-smi` 采集,每卡显示利用率、显存、温度、功耗,附多卡利用率历史曲线
- **进程**:进程总数 + Top CPU / Top Memory 两榜(各前 8);每进程 CPU 为相对单核口径(可超 100%,与 top 的 Irix 模式同义),内存为 RSS(含共享页);独立线程每 5 秒采样(全量迭代数千进程约 150ms,不占用主采样线程)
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
注意:页面 URL 上的查询参数不会被 `style.css` / `app.js` 等子资源继承,因此带 token
首次访问成功时,服务端会下发一个 `sm_token` 的 HttpOnly 会话 cookie(SameSite=Lax),
后续静态资源请求凭 cookie 通过鉴权,页面在浏览器中即可正常加载;cookie 随浏览器
关闭而失效,再次带 `?token=` 访问会重新下发。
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

### 最小 Dockerfile 示例

> ⚠️ 该示例**未在本机验证**(本开发环境的 docker daemon 无访问权限);设备路径与
> 运行时挂载依据 `server.py` 的 rocm-smi 查找路径与本机 DTK 布局编写。

```dockerfile
FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir psutil
COPY server.py ./
COPY static/ ./static/
EXPOSE 8084
CMD ["python", "server.py", "--host", "0.0.0.0"]
```

```bash
docker build -t system-monitor .
# 海光 DCU:透传 /dev/kfd + /dev/dri,只读挂载 DTK 运行时(rocm-smi 在 /opt/dtk/bin 下自动发现);
# 标准 ROCm 环境改为在镜像内安装 ROCm 运行时并透传对应设备
docker run --rm -p 127.0.0.1:8084:8084 \
  --device /dev/kfd --device /dev/dri \
  -v /opt/dtk:/opt/dtk:ro \
  system-monitor
```

容器视角注意:`pernic`/聚合网络指标仅容器视角(通常只有 `eth0`/`lo`);若在容器内跑
`scripts/browser-regression.cjs`,bond0/lo 与核数等本机事实断言需按容器实际放宽。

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
├── scripts/
│   └── browser-regression.cjs  # 浏览器级回归(130 断言,运行方式见脚本头注释)
├── research/shots/    # 回归截图存档
├── Dockerfile         # 最小镜像示例(未在本机验证,见「在 Docker / 容器中运行」)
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
      {"name": "eth0", "rx_bps": 0.0, "tx_bps": 0.0, "rx_total": 0, "tx_total": 0,
       "errin": 0, "errout": 0, "dropin": 0, "dropout": 0}
    ]},
  "gpu": {"available": true, "error": null, "devices": [
    {"index": 0, "name": "K100_AI", "util": 39.2, "mem_percent": 98, "mem_used_mib": 64516,
     "mem_total_mib": 65520, "temp": 69.0, "power": 248.0, "power_cap": 400.0, "mode": "Normal"}
  ]},
  "processes": {"count": 2698,
    "top_cpu": [{"pid": 123, "name": "python3", "user": "root", "cpu": 100.5, "rss": 30848905216}],
    "top_mem": [{"pid": 123, "name": "python3", "user": "root", "cpu": 34.7, "rss": 30265311232}]}
}
```

说明:`read_bps` / `write_bps` / `rx_bps` / `tx_bps` 为相邻两次采样的差分速率(字节/秒),
首帧及间隔过短时为 0;`interval` 供前端自适应轮询节奏。
`pernic` 为按网卡明细(含 `lo`、`bond0` 等),差分与计数器重置守卫语义同上,前端可下拉切换。
`errin` / `errout` / `dropin` / `dropout` 为内核驱动的累计错误/丢包计数(自网卡注册起,
正常只增;驱动重载或虚拟网桥重建可能清零),前端「网卡明细表」按 `errin+errout`(错误)与
`dropin+dropout`(丢包)两列展示,非零以警示色标出。
`disk.partitions` 为**全部**分区(按容量降序;前端默认渲染前 4 个,多于 4 个时出「展开全部」按钮)。
`processes` 为进程榜:`count` 为进程总数,`top_cpu` / `top_mem` 各前 8 条(各自降序,同值按 pid
升序);`cpu` 为相对单核的百分比(可超 100%,与 top 的 Irix 模式同义),`rss` 为常驻内存字节数
(含共享页,跨进程求和会高估,与 free/top 同惯例);由独立线程每 5 秒采样,服务启动约 1 秒后出首帧。

### 按网卡取数:`?nic=` 查询参数

`GET /api/stats?nic=bond0` 把 `net` 的 `rx_bps` / `tx_bps` / `rx_total` / `tx_total`
四个聚合口径字段切换为指定网卡的数值,并附 `"nic": "bond0"` 标明口径——与前端网卡
下拉的取数口径一致,供脚本按网卡取数;`pernic` 明细列表原样保留。不带参数时
`nic` 为 `null`(聚合口径),字段形状不变。网卡不存在返回 404。
