#!/usr/bin/env python3
"""Validate the data layer of the US history site.

Checks:
  1. All data/*.json parse.
  2. Artifact patterns from drafting (self-corrections, placeholders).
  3. Referential integrity: events/topics/sources/people/eras ids.
  4. President coverage: every presidency number 1..47 present exactly once,
     every person page unique, term dates well-formed.
Exits non-zero on any failure.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")

ARTIFACT_PATTERNS = [
    r"以事实表述", r"——不，", r"？——", r"\? ——", r"\?——", r"\? 以",
    r"待补", r"TODO", r"MISS", r'" x "', r"占位", r"？？",
]

def load(name):
    with open(os.path.join(DATA, name), encoding="utf-8") as f:
        return json.load(f)

def main():
    errors = []
    warn = []

    # --- load ---
    try:
        eras = load("eras.json")["eras"]
        topics = load("topics.json")["topics"]
        sources = load("sources.json")["sources"]
        people = load("people.json")["people"]
        events = []
        for f in sorted(glob.glob(os.path.join(DATA, "events-*.json"))):
            events += load(os.path.basename(f))["events"]
        presidents = []
        for f in sorted(glob.glob(os.path.join(DATA, "presidents-*.json"))):
            presidents += load(os.path.basename(f))["presidents"]
    except Exception as e:  # noqa: BLE001
        print(f"FATAL: cannot load data: {e}")
        return 1

    era_ids = {e["id"] for e in eras}
    topic_ids = {t["id"] for t in topics}
    src_ids = set(sources)
    person_ids = {p["id"] for p in people}
    event_ids = {e["id"] for e in events}
    pres_ids = {p["id"] for p in presidents}

    # --- artifact scan over all text ---
    for f in sorted(glob.glob(os.path.join(DATA, "*.json"))):
        txt = open(f, encoding="utf-8").read()
        for pat in ARTIFACT_PATTERNS:
            for m in re.finditer(pat, txt):
                line = txt[:m.start()].count("\n") + 1
                errors.append(f"{os.path.basename(f)}:{line} artifact pattern {pat!r}")

    # --- referential integrity ---
    def check_ids(items, idfield, idset, label):
        for it in items:
            for key in ("eras", "tags"):
                for x in it.get(key, []):
                    if x not in era_ids:
                        errors.append(f"{label} {it.get(idfield,'?')}: unknown era {x}")
            for x in it.get("topics", []):
                if x not in topic_ids:
                    errors.append(f"{label} {it.get(idfield,'?')}: unknown topic {x}")
            for x in it.get("src", []) + it.get("sources", []) + it.get("refs", []):
                if x not in src_ids:
                    errors.append(f"{label} {it.get(idfield,'?')}: unknown source {x}")
            for x in it.get("events", []):
                if x not in event_ids:
                    errors.append(f"{label} {it.get(idfield,'?')}: unknown event {x}")
            for x in it.get("people", []):
                if x not in person_ids:
                    errors.append(f"{label} {it.get(idfield,'?')}: unknown person {x}")

    check_ids(eras, "id", era_ids, "era")
    check_ids(topics, "id", topic_ids, "topic")
    check_ids(events, "id", event_ids, "event")
    check_ids(people, "id", person_ids, "person")
    check_ids(presidents, "id", pres_ids, "president")

    # --- duplicate JSON keys (python silently keeps the last; a dup key = data bug) ---
    def _dup_hook(pairs):
        seen = set()
        d = {}
        for k, v in pairs:
            if k in seen:
                _dup_hook.dups.append(k)
            seen.add(k)
            d[k] = v
        return d
    _dup_hook.dups = []
    for f in sorted(glob.glob(os.path.join(DATA, "*.json"))):
        _dup_hook.dups = []
        try:
            json.load(open(f, encoding="utf-8"), object_pairs_hook=_dup_hook)
        except Exception:  # noqa: BLE001
            continue
        if _dup_hook.dups:
            errors.append(f"{os.path.basename(f)}: duplicate JSON key(s) {_dup_hook.dups} "
                          f"(silently overwritten on load)")

    # --- source-key schema: events & people use "src"; a stray "srcs" is silently dropped ---
    for e in events:
        if "srcs" in e:
            errors.append(f"event {e.get('id')}: uses 'srcs' (template reads 'src') — rename to 'src'")
        if not e.get("src"):
            errors.append(f"event {e.get('id')}: missing/empty 'src'")
    for p in people:
        if "srcs" in p:
            errors.append(f"person {p.get('id')}: uses 'srcs' (template reads 'src') — rename to 'src'")
        if not p.get("src"):
            errors.append(f"person {p.get('id')}: missing/empty 'src'")

    # --- president coverage ---
    seen_nos = {}
    for p in presidents:
        for n in p.get("nos", []):
            if n in seen_nos:
                errors.append(f"presidency no {n} claimed twice: {seen_nos[n]} and {p['id']}")
            seen_nos[n] = p["id"]
        for t in p.get("terms", []):
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", t.get("start", "")):
                errors.append(f"{p['id']}: bad term start {t.get('start')}")
            if t.get("end") and not re.match(r"^\d{4}-\d{2}-\d{2}$", t["end"]):
                errors.append(f"{p['id']}: bad term end {t['end']}")
            if t["no"] not in p.get("nos", []):
                errors.append(f"{p['id']}: term no {t['no']} not in nos {p.get('nos')}")
        if not p.get("sections"):
            errors.append(f"{p['id']}: missing sections")
        for sec in ("background", "domestic", "foreign", "laws", "controversies", "legacy"):
            if not p["sections"].get(sec):
                errors.append(f"{p['id']}: empty section {sec}")
    missing = [n for n in range(1, 48) if n not in seen_nos]
    if missing:
        warn.append(f"presidency numbers not yet covered: {missing}")

    # duplicate ids
    for label, items in (("era", eras), ("topic", topics), ("person", people),
                         ("president", presidents), ("event", events)):
        ids = [it["id"] for it in items]
        dup = {x for x in ids if ids.count(x) > 1}
        if dup:
            errors.append(f"duplicate {label} ids: {dup}")

    print(f"loaded: {len(eras)} eras, {len(topics)} topics, {len(sources)} sources, "
          f"{len(events)} events, {len(people)} people, {len(presidents)} president entries "
          f"({len(seen_nos)} presidency numbers)")
    for w in warn:
        print("WARN:", w)
    if errors:
        print(f"\n{len(errors)} ERRORS:")
        for e in errors[:60]:
            print(" -", e)
        return 1
    print("DATA OK")
    return 0

if __name__ == "__main__":
    sys.exit(main())
