import io
import re
import glob

files = ['index.html'] + sorted(glob.glob('pages/*.html'))
pat1 = re.compile(r'[\u4e00-\u9fff」』）】【][^<>\n]{0,12}[A-Za-z]{2,}')
pat2 = re.compile(r'[A-Za-z]{2,}[^<>\n]{0,12}[\u4e00-\u9fff]')
for f in files:
    s = io.open(f, encoding='utf-8').read()
    # 去掉 script/style 里的纯代码？保留字符串；先粗扫
    for m in list(pat1.finditer(s)) + list(pat2.finditer(s)):
        seg = m.group(0)
        # 过滤已知合法模式
        if re.search(r'(class|id|href|src|var|function|style|role|aria|type|data-|svg|path|circle|rect|stroke|fill|viewBox|xmlns|utf|charset|viewport|googleapis|gstatic|Noto|Serif|ZCOOL|XiaoWei|display|swap|preconnect|crossorigin|css2|family|wght|main|nav|timeline|glyph|vessel|relic|drawer|marker|panel|grid|card|chip|hero|era|seal|quote|callout|tabs|step|bu-text|map|list|count|detail|frame|layout|controls|legend|divider|crack|skip|link|header|footer|brand|toggle|wrap|section|small|muted|faint|ev-|tl-|mp-|gz-|gd-|vd-|rc-|tt-|xs-|data|lang|meta|title|html|body|head|button|aside|figure|figcaption|img|span|div|ul|li|p|h[1-4]|a>|svg>|g>|text>|defs|stop|lineargradient|radialgradient|ellipse|polygon|polyline|use|g\b|text\b|font|opacity|transform|translate|scale|rotate|px|em|rem|vh|vw|none|block|inline|flex|grid|center|start|end|true|false|null|undefined|const|let|var|return|else|while|for|each|Array|prototype|forEach|call|bind|apply|Math|Date|JSON|string|number|object|typeof|instanceof|new|this|window|document|querySelector|querySelectorAll|addEventListener|createElement|setAttribute|getAttribute|classList|toggle|add|remove|contains|innerHTML|textContent|scrollIntoView|getElementById|getElementsByClassName|nextElementSibling|hidden|target|currentTarget|key|Enter|Space|Escape|click|keydown|scroll|DOMContentLoaded|requestAnimationFrame|offsetWidth|IntersectionObserver|rootMargin|threshold|observe|unobserve|matchMedia|prefers-reduced-motion|scroll-behavior|smooth|nearest|polite|off|on|px\b)', seg, re.I):
            continue
        if re.fullmatch(r'[A-Za-z0-9\-\._/:%?=&;+#,\s]*', seg):
            continue
        print(f, '|', repr(seg))
print('SCAN_DONE')
