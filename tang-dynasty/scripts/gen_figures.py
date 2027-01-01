#!/usr/bin/env python3
# 从 data/figures.json 生成 figures.html 的正文卡片
import io, json, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
data = json.load(open(os.path.join(ROOT, "data", "figures.json"), encoding="utf-8"))

def card(seal, name, dates, text, tags):
    tag_html = "".join(f'<span class="p-tag">{t}</span>' for t in tags if t)
    return (f'            <div class="p-card"><h3><span class="p-seal">{seal}</span>{name} '
            f'<span class="p-dates">{dates}</span></h3>\n'
            f'              <p>{text}</p>\n'
            f'              {tag_html}</div>')

sections = []
for sec in data["sections"]:
    cards = "\n".join(card(*p) for p in sec["people"])
    sections.append(
        f'        <section id="{sec["id"]}">\n'
        f'          <h2><span class="zi">{sec["num"]}</span>{sec["title"]} <small>{sec["en"]}</small></h2>\n'
        f'          <div class="p-grid">\n{cards}\n          </div>\n'
        f'        </section>')
content = "\n\n".join(sections)

sikao = '''
        <div class="sikao">
          <b>深 造 之 问</b>
          <ul>
            <li>魏征的谏与太宗的纳，为何能成就「贞观之治」的叙事？这类君臣关系的制度条件是什么？</li>
            <li>郭子仪「功高不夺主权」为何可能？中唐功臣的生存策略说明了什么？</li>
            <li>李白与杜甫的分野，只是性格差异，还是盛唐文化内部两种价值的差异？</li>
            <li>玄奘、一行、鉴真三类僧人的活动，反映了唐与外部世界哪三种通道？</li>
            <li>从李杜到韦庄、韩偓，唐诗之声随国运而变——晚唐为何是诗与词此消彼长之地？</li>
            <li>刘蕡以大和对策预言宦官之祸，贬死而其后其言应验于韩全诲之乱——直言的代价与迟到的是非，说明了什么？</li>
          </ul>
        </div>'''

p = os.path.join(ROOT, "pages", "figures.html")
s = io.open(p, encoding="utf-8").read()
start = s.index('<article class="content">')
end = s.index('</article>')
s = s[:start] + '<article class="content">\n' + content + "\n" + sikao + "\n      " + s[end:]
io.open(p, "w", encoding="utf-8").write(s)
print("figures rebuilt:", sum(len(x["people"]) for x in data["sections"]), "cards")
