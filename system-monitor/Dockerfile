# system-monitor 最小镜像示例
# ⚠️ 本文件在本开发机上未经验证(docker daemon 无访问权限);构建/运行命令与设备路径
#    依据 server.py 的 rocm-smi 查找路径(PATH、/opt/dtk/bin、/opt/hyhal/bin)编写。
# 仅 Python + psutil 依赖;GPU(rocm-smi)需在运行时透传设备与 DTK/ROCm 运行时,
# 见 README「在 Docker / 容器中运行」一节。
FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir psutil
COPY server.py ./
COPY static/ ./static/
EXPOSE 8084
CMD ["python", "server.py", "--host", "0.0.0.0"]
