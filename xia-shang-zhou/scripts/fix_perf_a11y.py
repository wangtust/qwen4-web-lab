import glob
import io
import re
import subprocess

# 1) oracle 图转 webp
for base in ["oracle-bone-1", "oracle-bone-2"]:
    src = "assets/images/artifacts/%s.jpg" % base
    dst = "assets/images/artifacts/%s.webp" % base
    subprocess.run(["magick", src, "-quality", "80", dst], check=True)
    import os
    os.remove(src)
    print("webp:", base)

# 2) 引用更新 + exhibits 首屏图去 lazy、加尺寸
for f in ["pages/exhibits.html", "pages/shang.html"]:
    s = io.open(f, encoding="utf-8").read()
    s = s.replace("artifacts/oracle-bone-1.jpg", "artifacts/oracle-bone-1.webp")
    s = s.replace("artifacts/oracle-bone-2.jpg", "artifacts/oracle-bone-2.webp")
    io.open(f, "w", encoding="utf-8").write(s)
    print("refs:", f)

s = io.open("pages/exhibits.html", encoding="utf-8").read()
s = s.replace('<img src="../assets/images/artifacts/oracle-bone-1.webp" alt="殷墟甲骨卜辞特写" loading="lazy">',
              '<img src="../assets/images/artifacts/oracle-bone-1.webp" alt="殷墟甲骨卜辞特写" width="1500" height="1000">')
s = s.replace('<img src="../assets/images/artifacts/oracle-bone-2.webp" alt="商代牛肩胛骨卜骨" loading="lazy">',
              '<img src="../assets/images/artifacts/oracle-bone-2.webp" alt="商代牛肩胛骨卜骨" width="1500" height="1000">')
# 标题层级：五个小节 h3 -> h2
s = re.sub(r'<h3 class="reveal" style="font-family:var\(--font-display\);font-size:1\.3rem([^>]*)>([^<]*)</h3>',
           r'<h2 class="reveal" style="font-family:var(--font-display);font-size:1.3rem\1>\2</h2>', s)
io.open("pages/exhibits.html", "w", encoding="utf-8").write(s)
print("exhibits headings+imgs patched")

# 3) map：面板标题 h3 -> h2
s = io.open("pages/map.html", encoding="utf-8").read()
s = s.replace('<aside class="map-panel reveal" id="map-panel" aria-live="polite">\n        <h3>请选择一处遗址</h3>',
              '<aside class="map-panel reveal" id="map-panel" aria-live="polite">\n        <h2 style="font-size:1.3rem">请选择一处遗址</h2>')
s = s.replace('"<h3>" + site.name + "</h3>"', '"<h2 style=\\"font-size:1.3rem\\">" + site.name + "</h2>"')
io.open("pages/map.html", "w", encoding="utf-8").write(s)
print("map patched")

# 4) CSS：.map-panel h2 与 h3 同style
s = io.open("assets/css/style.css", encoding="utf-8").read()
s = s.replace(".map-panel h3 { font-size: 1.3rem; letter-spacing: .05em; }",
              ".map-panel h2, .map-panel h3 { font-size: 1.3rem; letter-spacing: .05em; }")
io.open("assets/css/style.css", "w", encoding="utf-8").write(s)
print("css patched")
