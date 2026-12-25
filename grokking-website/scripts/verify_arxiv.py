#!/usr/bin/env python3
"""Verify arXiv metadata for every arXiv-numbered PDF via the arXiv API.

Writes docs/arxiv-verify.json: id -> {title, authors, published, updated,
latest_version, journal_ref, comment, primary_category, abs_url}.
Non-arXiv files are listed for manual verification.
"""
import json
import re
import time
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "website" / "docs" / "arxiv-verify.json"
NS = {"a": "http://www.w3.org/2005/Atom",
      "ar": "http://arxiv.org/schemas/atom",
      "os": "http://a9.com/-/spec/opensearch/1.1/"}

ARXIV_RE = re.compile(r"^(\d{4}\.\d{4,5})")


def fetch(ids):
    url = ("http://export.arxiv.org/api/query?id_list=" + ",".join(ids) +
           "&max_results=" + str(len(ids)))
    req = urllib.request.Request(url, headers={"User-Agent": "grokking-site-research/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def parse(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = {}
    for e in root.findall("a:entry", NS):
        eid = e.findtext("a:id", "", NS)
        m = re.search(r"arxiv\.org/abs/(.+?)(v\d+)?$", eid)
        if not m:
            continue
        aid, ver = m.group(1), (m.group(2) or "")[1:]
        out[aid.split("v")[0] if "v" in aid else aid] = {
            "arxiv_id": aid,
            "latest_version": ver,
            "title": re.sub(r"\s+", " ", e.findtext("a:title", "", NS)).strip(),
            "authors": [a.findtext("a:name", "", NS)
                        for a in e.findall("a:author", NS)],
            "published": e.findtext("a:published", "", NS),
            "updated": e.findtext("a:updated", "", NS),
            "summary": re.sub(r"\s+", " ", e.findtext("a:summary", "", NS)).strip(),
            "journal_ref": (e.findtext("ar:journal_ref", "", NS) or "").strip(),
            "comment": re.sub(r"\s+", " ", e.findtext("ar:comment", "", NS) or "").strip(),
            "primary_category": (e.find("ar:primary_category", NS).attrib.get("term", "")
                                 if e.find("ar:primary_category", NS) is not None else ""),
            "abs_url": f"https://arxiv.org/abs/{aid}",
        }
    return out


def main():
    pdfs = sorted(ROOT.glob("*.pdf"))
    arxiv, other = {}, []
    for p in pdfs:
        m = ARXIV_RE.match(p.stem)
        if m:
            arxiv[m.group(1)] = p.name
        else:
            other.append(p.name)
    result = {"arxiv": {}, "non_arxiv_files": other, "errors": []}
    ids = list(arxiv.keys())
    B = 8
    for i in range(0, len(ids), B):
        batch = ids[i:i + B]
        for attempt in range(3):
            try:
                got = parse(fetch(batch))
                for k in batch:
                    if k in got:
                        got[k]["local_file"] = arxiv[k]
                        result["arxiv"][k] = got[k]
                    else:
                        result["errors"].append(f"{k}: not returned")
                break
            except Exception as ex:
                result["errors"].append(f"batch {batch}: {ex} (attempt {attempt+1})")
                time.sleep(5)
        time.sleep(3)
        print(f"verified {min(i+B, len(ids))}/{len(ids)}")
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {OUT}  ({len(result['arxiv'])} arxiv ok, {len(other)} non-arxiv)")


if __name__ == "__main__":
    main()
