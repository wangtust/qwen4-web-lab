import glob
import io

# 1) 提高 --faint 对比度
p = 'assets/css/style.css'
s = io.open(p, encoding='utf-8').read()
s = s.replace('--faint: #7d8779;', '--faint: #9aa494;')
io.open(p, 'w', encoding='utf-8').write(s)
print('css faint updated')

FAV = ("<link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' "
       "viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='6' fill='%23a03a2c'/%3E"
       "%3Ctext x='16' y='23' font-size='17' text-anchor='middle' fill='%23f5ead2' "
       "font-family='serif'%3E%E9%BC%8E%3C/text%3E%3C/svg%3E\">\n")

files = ['index.html'] + sorted(glob.glob('pages/*.html'))
for f in files:
    s = io.open(f, encoding='utf-8').read()
    n0 = s
    s = s.replace(' aria-label="夏商周专题 首页"', '')
    if 'rel="icon"' not in s:
        s = s.replace('<link rel="preconnect"', FAV + '<link rel="preconnect"', 1)
    if s != n0:
        io.open(f, 'w', encoding='utf-8').write(s)
        print('patched', f)
