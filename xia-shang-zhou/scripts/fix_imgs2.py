import io
import subprocess

# 1) CSS：figure.art img 高度自适应（防止 height 属性拉伸）
p = "assets/css/style.css"
s = io.open(p, encoding="utf-8").read()
s = s.replace("figure.art img {\n  width: 100%; border-radius: var(--radius);",
              "figure.art img {\n  width: 100%; height: auto; border-radius: var(--radius);")
s = s.replace(".step h4 { font-size: 1.02rem; margin-bottom: .3em; }",
              ".step h3 { font-size: 1.02rem; margin-bottom: .3em; }")
io.open(p, "w", encoding="utf-8").write(s)
print("css ok")

# 2) 生成 800w 变体；主文件缩到 1200w
for base in ["oracle-bone-1", "oracle-bone-2"]:
    f = "assets/images/artifacts/%s.webp" % base
    subprocess.run(["magick", f, "-resize", "800x", "-quality", "80",
                    "assets/images/artifacts/%s-800.webp" % base], check=True)
    subprocess.run(["magick", f, "-resize", "1200x", "-quality", "80", f + ".tmp"], check=True)
    import os
    os.replace(f + ".tmp", f)
    print("resized", base)

# 3) exhibits：srcset + 尺寸 + step h4->h3
p = "pages/exhibits.html"
s = io.open(p, encoding="utf-8").read()
for base in ["oracle-bone-1", "oracle-bone-2"]:
    old = '<img src="../assets/images/artifacts/%s.webp" alt="' % base
    i = s.find(old)
    j = s.find(">", i)
    tag = s[i:j + 1]
    new = tag.replace('width="1500" height="1000"',
                      'width="1200" height="800" srcset="../assets/images/artifacts/%s-800.webp 800w, ../assets/images/artifacts/%s.webp 1200w" sizes="(max-width: 720px) 92vw, 42vw"' % (base, base))
    s = s[:i] + new + s[j + 1:]
import re
s = re.sub(r'<h4>(整治|灼兆|占辞与刻辞|验辞与归档)</h4>', r'<h3>\1</h3>', s)
io.open(p, "w", encoding="utf-8").write(s)
print("exhibits ok")
