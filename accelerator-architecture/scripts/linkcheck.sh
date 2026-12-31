#!/usr/bin/env bash
# ============================================================================
# scripts/linkcheck.sh —— 外链可达性批检（accelerator-architecture）
#
# 用法：
#   scripts/linkcheck.sh              # 批检 index.html + pages/*.html + docs/research-notes.md 的全部外部 URL
#   scripts/linkcheck.sh URL1 URL2 …  # 只检指定 URL（新增来源复验用）
#
# 判定：curl HEAD（-L 跟随跳转）→ 失败回退 GET；8 并发；单条超时 20–25 s。
#   2xx/3xx → OK；403 且命中下方反爬白名单 → ANTI-403（页面存在，不算失败）；
#   mirrors.hygon.com 不可达 → WARN（预期内，见下）；其余 4xx/5xx/000 → FAIL。
#   退出码：有 FAIL 则 1，否则 0。
#
# ⚠️ UA 说明（第 3 轮固化）：默认携带浏览器 UA。实测 amd.com 对无 UA/脚本 UA
#   在连接层直接拒绝（curl 默认 UA 返回 000，浏览器 UA 返回 200，2026-12-30
#   复验）；与下方 403 白名单同属"站点反自动化、页面本身有效"一族。
#
# ⚠️ 403 反爬白名单（2026-12-30 第 2 轮体检结论，第 3 轮固化进本脚本）：
#   下列域名对非浏览器 UA 返回 403，但页面本身存在、浏览器可正常访问；
#   均已通过 websearch 独立证实（Intel ARK E2200 页、NVIDIA 投资者关系 Rubin
#   新闻稿、Supermicro 出货公告、Intel Tech 的 Medium 博客、澎湃深算四号报道等）。
#   批检时这些域名的 403 记为 ANTI-403，不计 FAIL、也不应据此替换链接：
#     - intel.com            （含 www.intel.com / download.intel.com）
#     - investor.nvidia.com  （NVIDIA 投资者关系新闻稿）
#     - ir.supermicro.com    （Supermicro IR 公告）
#     - medium.com           （Intel Tech 等企业自媒体）
#     - thepaper.cn          （澎湃新闻）
#   第 4 轮新增（2026-12-31 体检）：
#     - blogs.oracle.com     （Oracle 官方博客反爬 403；页面存在性由 NVIDIA
#       官方新闻稿与第三方报道（DatacenterDynamics 等）印证，同属"反自动化、
#       页面本身有效"一族）
#   第 5 轮新增（2027-01-01 体检）：
#     - hpe.com              （HPE 新闻稿页对 webfetch 工具与 curl 双路径均超时/
#       000；页面内容经 hpe.com 检索快照全文印证，并有 investing.com/CRN 同日
#       转载——G12 引用源，属"反自动化、页面本身有效"一族）
#
# ⚠️ mirrors.hygon.com 特别标注：2026-12-30 体检无法连通（000，根域亦不通）且
#   Wayback 无存档，可能限区域或已停服 → 记 WARN 并提示：如海光未来公布官方 DTK
#   下载渠道，应替换 references.html H7 与 dcu.html ref-8 中的该条链接。
# ============================================================================
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TIMEOUT_HEAD=20
TIMEOUT_GET=25

# 403 反爬白名单（与文件头注释同步维护）
ANTI403_RE='(intel\.com|investor\.nvidia\.com|ir\.supermicro\.com|medium\.com|thepaper\.cn|blogs\.oracle\.com|hpe\.com)'
# 已知不可达、维持标注的域名
KNOWN_DOWN_RE='mirrors\.hygon\.com'
# 浏览器 UA（amd.com 等站点对脚本 UA 在连接层拒绝；见文件头 UA 说明）
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"

if [ "$#" -gt 0 ]; then
  URLS="$*"
else
  # ⚠️ 径正（第 4 轮，2026-12-31）：原模式 'https?://[^"<>[:space:])\]]+' 有缺陷——
  #   POSIX 字符类内反斜杠不转义，首个 ] 即闭合类，第二个 ] 成为类外必配字面量，
  #   导致全量模式提取 0 条 URL 并误报"未发现外部 URL"（exit 0 假成功）；
  #   r3 白名单自验走"指定 URL"模式未触及。现模式将 ] 置于类首作字面量，
  #   排除 空白/引号/尖括号/)/] ，经 echo 样例与站内实跑双重验证。
  # ⚠️ 第 4 轮提取净化（全量体检发现的三类假阳性）：
  #   ① sed 截断：URL 后紧跟中文/全角标点时（如 "…PDF（巨潮资讯网，2026-12-15）。"），
  #      在首个非可打印 ASCII 字符处截断至行尾（URL 本体必为纯 ASCII；干净 URL
  #      复测 200，污染形态 404）。注：字符类内勿用 \] 转义（POSIX 类内反斜杠
  #      不转义，] 会提前闭合类致 sed 空转——本轮实测踩坑后改用此法）；
  #   ② 跳过 w3.org/2000/svg —— SVG 命名空间标识符（JS createElementNS 字符串），非文档；
  #   ③ 跳过 fonts.googleapis/gstatic.com 裸根 —— <link rel="preconnect"> 源站根无页面
  #      （404 属预期），其 css2 样式表 URL 仍正常受检。
  URLS="$(grep -rhoE 'https?://[^][:space:]"<>)]+' \
    "$ROOT/index.html" "$ROOT/pages" "$ROOT/docs/research-notes.md" 2>/dev/null \
    | sed 's/[^ -~].*$//' \
    | grep -v 'w3\.org/2000/svg' \
    | grep -vE '^https://fonts\.(googleapis|gstatic)\.com/?$' \
    | sort -u)"
fi
if [ -z "$URLS" ]; then echo "未发现外部 URL"; exit 0; fi

TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT

check_one() {
  url="$1"
  code="$(curl -s -o /dev/null -w '%{http_code}' -I -L -A "$UA" -m "$TIMEOUT_HEAD" "$url" 2>/dev/null)"
  if [ "$code" = "000" ] || [ "${code:0:1}" = "4" ]; then
    # HEAD 不可用或 4xx（含 403，部分站点仅拦 HEAD）时回退 GET
    code="$(curl -s -o /dev/null -w '%{http_code}' -L -A "$UA" -m "$TIMEOUT_GET" "$url" 2>/dev/null)"
  fi
  # 第 5 轮：000 单次重试——本轮全量体检 AWS trn3 URL 在 8 并发下瞬时 000，
  # 单独复测 200（有无 UA 均 200），属瞬时连接失败而非站点拒绝；仅对 000 重试，
  # 4xx/5xx 为确定性响应不重试。
  if [ "$code" = "000" ]; then
    sleep 2
    code="$(curl -s -o /dev/null -w '%{http_code}' -L -A "$UA" -m "$TIMEOUT_GET" "$url" 2>/dev/null)"
  fi
  case "$code" in
    2*|3*) echo "OK       $code  $url" ;;
    403)
      if echo "$url" | grep -qE "$ANTI403_RE"; then
        echo "ANTI-403  403  $url  （反爬白名单：页面存在，浏览器可访问）"
      else
        echo "FAIL     403  $url  （非白名单 403，需人工甄别）"
      fi ;;
    000)
      # 第 4 轮：白名单域名的连接层拒绝（intel.com 实测 403/000 间歇，连域名根
      # 亦复现，属反自动化限流一族）记 ANTI-403 而非 FAIL；其余域名维持人工甄别。
      if echo "$url" | grep -qE "$ANTI403_RE"; then
        echo "ANTI-403  000  $url  （白名单域名连接层反自动化：403/000 间歇，页面存在性前轮已证实）"
      elif echo "$url" | grep -qE "$KNOWN_DOWN_RE"; then
        echo "WARN     000  $url  （已知不可达，维持 ⚠️ 标注；官方渠道公布后替换）"
      else
        echo "FAIL     000  $url  （连接失败，需人工甄别）"
      fi ;;
    *)
      if echo "$url" | grep -qE "$KNOWN_DOWN_RE"; then
        echo "WARN     $code  $url  （已知不可达，维持 ⚠️ 标注；官方渠道公布后替换）"
      else
        echo "FAIL     $code  $url"
      fi ;;
  esac
}
export -f check_one
export ANTI403_RE KNOWN_DOWN_RE TIMEOUT_HEAD TIMEOUT_GET UA

echo "== 外链批检开始（$([ $# -gt 0 ] && echo "指定 $# 条" || echo "站内全量")）=="
printf '%s\n' $URLS | xargs -P 8 -I{} bash -c 'check_one "$@"' _ {} | sort > "$TMP"

cat "$TMP"
ok_n=$(grep -c '^OK' "$TMP" || true)
a4_n=$(grep -c '^ANTI-403' "$TMP" || true)
w_n=$(grep -c '^WARN' "$TMP" || true)
f_n=$(grep -c '^FAIL' "$TMP" || true)
echo "== 汇总：OK=$ok_n  ANTI-403=$a4_n  WARN=$w_n  FAIL=$f_n =="
[ "$f_n" -eq 0 ] || exit 1
