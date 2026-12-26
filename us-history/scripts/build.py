#!/usr/bin/env python3
"""Build the static US-history site from the data layer.

Usage: python3 scripts/build.py   (run from anywhere; paths resolve from repo root)
No third-party dependencies.
"""
import glob
import json
import os
import sys
from datetime import date

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import tpl_pages_a as A
import tpl_pages_b as B
import tpl_pages_c as C
from tpl_common import CUTOFF, ERA_COLORS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
PAGES = os.path.join(ROOT, "pages")


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load_collection(sub, key):
    items = []
    for f in sorted(glob.glob(os.path.join(DATA, sub))):
        items += load_json(f)[key]
    return items


def term_days(t):
    y1, m1, d1 = map(int, t["start"].split("-"))
    end = t.get("end") or CUTOFF
    if t.get("ongoing"):
        end = min(end, CUTOFF)
    y2, m2, d2 = map(int, end.split("-"))
    return (date(y2, m2, d2) - date(y1, m1, d1)).days


def build_ctx():
    eras = load_json(os.path.join(DATA, "eras.json"))["eras"]
    topics = load_json(os.path.join(DATA, "topics.json"))["topics"]
    sources = load_json(os.path.join(DATA, "sources.json"))["sources"]
    people = load_json(os.path.join(DATA, "people.json"))["people"]
    events = load_collection("events-*.json", "events")
    presidents = load_collection("presidents-*.json", "presidents")
    documents = load_json(os.path.join(DATA, "documents.json"))["documents"]
    cases = load_json(os.path.join(DATA, "cases.json"))["cases"]
    elections = load_json(os.path.join(DATA, "elections.json"))["elections"]
    glossary = load_json(os.path.join(DATA, "glossary.json"))["terms"]

    events.sort(key=lambda e: (e["sort"], e["title"]))
    presidents.sort(key=lambda p: p["nos"][0])

    era_by_id = {e["id"]: e for e in eras}
    topic_by_id = {t["id"]: t for t in topics}
    event_by_id = {e["id"]: e for e in events}
    person_by_id = {p["id"]: p for p in people}
    pres_by_id = {p["id"]: p for p in presidents}
    pres_by_no = {}
    for p in presidents:
        for n in p["nos"]:
            pres_by_no[n] = p

    years = sum(term_days(t) for p in presidents for t in p["terms"])
    died_in_office = 0
    for p in presidents:
        d = p.get("died")
        if not d:
            continue
        for t in p["terms"]:
            if t["start"] <= d <= (t.get("end") or "9999"):
                died_in_office += 1
                break
    stats = {"years_in_office": round(years / 365.25), "died_in_office": died_in_office}

    # images: map slug -> repo-relative path (extension-agnostic)
    saved_map = {}
    manifest_path = os.path.join(ROOT, "docs", "asset-manifest.json")
    asset_summary = {"saved": 0, "portraits": 0, "topics": 0, "skipped": 0}
    if os.path.exists(manifest_path):
        m = load_json(manifest_path)
        for it in m["items"]:
            if it["status"] == "saved":
                asset_summary["saved"] += 1
                rel = it["file"]  # assets/images/<slug>.<ext>
                base = os.path.splitext(os.path.basename(rel))[0]
                if os.path.exists(os.path.join(ROOT, rel)):
                    saved_map[base] = rel
                if it.get("kind") == "president":
                    asset_summary["portraits"] += 1
                else:
                    asset_summary["topics"] += 1
            elif it["status"] == "skipped-license":
                asset_summary["skipped"] += 1
    A.set_available_images(saved_map)
    assets_by_slug = {it["slug"]: {"file": it["file"], "source_url": it.get("source_url", ""),
                                   "license": it.get("license", "")}
                      for it in m["items"] if it["status"] == "saved"} if os.path.exists(manifest_path) else {}

    return dict(
        eras=eras, topics=topics, sources=sources, people=people, events=events,
        presidents=presidents, presidents_sorted=presidents,
        documents=documents, cases=cases, elections=elections, glossary=glossary,
        era_by_id=era_by_id, topic_by_id=topic_by_id, event_by_id=event_by_id,
        person_by_id=person_by_id, pres_by_id=pres_by_id, pres_by_no=pres_by_no,
        stats=stats, asset_summary=asset_summary, assets_by_slug=assets_by_slug,
        fmt_dates=__import__("tpl_common").fmt_dates,
    )


def write(path, content):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


def build_search_index(ctx):
    items = []
    for p in ctx["presidents"]:
        nos = "、".join(str(n) for n in p["nos"])
        years = " ".join(t["start"][:4] for t in p["terms"])
        era_names = " ".join(ctx["era_by_id"].get(e, {}).get("name", "") for e in p.get("tags", []))
        items.append({"t": "president", "title": p["zh"],
                      "sub": f"{p['en']} · {p['party']} · 第{nos}任",
                      "url": f"pages/presidents/{p['id']}.html",
                      "kws": " ".join([p["zh"], p["en"], p["party"], f"第{nos}任", years,
                                       era_names, p.get("birthplace", "")]).lower()})
    for e in ctx["eras"]:
        items.append({"t": "era", "title": e["name"], "sub": e["years"],
                      "url": f"pages/eras/{e['id']}.html",
                      "kws": " ".join([e["name"], e["en"], e["summary"], e["years"]]).lower()})
    for t in ctx["topics"]:
        items.append({"t": "topic", "title": t["name"], "sub": t["en"],
                      "url": f"pages/topics/{t['id']}.html",
                      "kws": " ".join([t["name"], t["en"], t["summary"]]).lower()})
    for ev in ctx["events"]:
        era_names = " ".join(ctx["era_by_id"].get(x, {}).get("name", "") for x in ev["eras"])
        items.append({"t": "event", "title": f"{ev['year']} {ev['title']}",
                      "sub": era_names, "url": f"pages/events.html#{ev['id']}",
                      "kws": " ".join([ev["title"], ev["desc"], str(ev["sort"]), era_names]).lower()})
    for pp in ctx["people"]:
        items.append({"t": "person", "title": pp["zh"],
                      "sub": f"{pp['en']} · {pp['dates']} · {pp['role']}",
                      "url": f"pages/people.html#{pp['id']}",
                      "kws": " ".join([pp["zh"], pp["en"], pp["role"], pp["blurb"]]).lower()})
    for dc in ctx["documents"]:
        items.append({"t": "document", "title": dc["zh"],
                      "sub": f"{dc['en']} · {dc['year']}",
                      "url": f"pages/documents/{dc['id']}.html",
                      "kws": " ".join([dc["zh"], dc["en"], dc["year"], dc["summary"]]).lower()})
    for cs in ctx["cases"]:
        items.append({"t": "case", "title": cs["name"],
                      "sub": f"{cs['en']} · {cs['year']}",
                      "url": f"pages/cases.html#{cs['id']}",
                      "kws": " ".join([cs["name"], cs["en"], str(cs["year"]),
                                       cs["holding"], cs["controversy"]]).lower()})
    for gl in ctx["glossary"]:
        items.append({"t": "term", "title": gl["term"], "sub": gl["en"],
                      "url": f"pages/glossary.html#g-{gl['term']}",
                      "kws": " ".join([gl["term"], gl["en"], gl["def"]]).lower()})
    write(os.path.join(DATA, "search-index.json"),
          json.dumps({"cutoff": CUTOFF, "items": items}, ensure_ascii=False))
    return len(items)


def main():
    ctx = build_ctx()

    # homepage
    write(os.path.join(ROOT, "index.html"), A.render_index(ctx))
    # presidents index + pages
    write(os.path.join(PAGES, "presidents", "index.html"), A.render_presidents_index(ctx))
    for p in ctx["presidents"]:
        write(os.path.join(PAGES, "presidents", p["id"] + ".html"), A.render_president(p, ctx))
    # era pages
    for e in ctx["eras"]:
        write(os.path.join(PAGES, "eras", e["id"] + ".html"), B.render_era(e, ctx))
    # topic index + pages
    write(os.path.join(PAGES, "topics", "index.html"), B.render_topics_index(ctx))
    for t in ctx["topics"]:
        write(os.path.join(PAGES, "topics", t["id"] + ".html"), B.render_topic(t, ctx))
    # single pages
    write(os.path.join(PAGES, "events.html"), B.render_events_page(ctx))
    write(os.path.join(PAGES, "people.html"), B.render_people(ctx))
    write(os.path.join(PAGES, "sources.html"), B.render_sources(ctx))
    write(os.path.join(PAGES, "about.html"), B.render_about(ctx))
    # C templates: documents / cases / elections / glossary
    write(os.path.join(PAGES, "documents", "index.html"), C.render_documents_index(ctx))
    for doc in ctx["documents"]:
        write(os.path.join(PAGES, "documents", doc["id"] + ".html"), C.render_document(doc, ctx))
    write(os.path.join(PAGES, "cases.html"), C.render_cases(ctx))
    write(os.path.join(PAGES, "elections.html"), C.render_elections(ctx))
    write(os.path.join(PAGES, "glossary.html"), C.render_glossary(ctx))
    write(os.path.join(PAGES, "maps.html"), C.render_maps(ctx))

    n_search = build_search_index(ctx)

    # coverage report
    nums = sorted(ctx["pres_by_no"])
    missing = [n for n in range(1, 48) if n not in nums]
    print(f"built: index + {len(ctx['presidents'])} president pages + {len(ctx['eras'])} era pages "
          f"+ {len(ctx['topics']) + 1} topic pages + events/people/sources/about")
    print(f"presidency numbers covered: {len(nums)}/47" + (f" MISSING {missing}" if missing else ""))
    print(f"search index entries: {n_search}; stats: {ctx['stats']}; assets saved: {ctx['asset_summary']['saved']}")
    return 0 if not missing else 1


if __name__ == "__main__":
    sys.exit(main())
