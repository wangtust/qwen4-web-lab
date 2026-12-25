#!/usr/bin/env python3
"""Extract text + page-1 metadata from every PDF in the papers directory.

Outputs:
  extracted/<slug>.txt          full text (page-marked: [[p.N]])
  extracted/_manifest.json      per-file: slug, pages, size, first-page text

Usage: python3 website/scripts/extract_pdfs.py
"""
import json
import re
import sys
from pathlib import Path

import pymupdf

ROOT = Path(__file__).resolve().parents[2]          # grokking-papers/
OUT = ROOT / "website" / "extracted"


def slugify(name: str) -> str:
    s = Path(name).stem
    s = s.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    pdfs = sorted(ROOT.glob("*.pdf"))
    manifest = []
    for pdf in pdfs:
        slug = slugify(pdf.name)
        try:
            doc = pymupdf.open(pdf)
        except Exception as e:  # unreadable pdf
            manifest.append({"file": pdf.name, "slug": slug, "error": str(e)})
            print(f"!! {pdf.name}: {e}", file=sys.stderr)
            continue
        npages = doc.page_count
        parts = []
        first_page_text = ""
        for i, page in enumerate(doc):
            txt = page.get_text("text")
            parts.append(f"\n[[p.{i + 1}]]\n{txt}")
            if i == 0:
                first_page_text = txt
        (OUT / f"{slug}.txt").write_text("".join(parts), encoding="utf-8")
        manifest.append({
            "file": pdf.name,
            "slug": slug,
            "pages": npages,
            "bytes": pdf.stat().st_size,
            "first_page": first_page_text[:1200],
        })
        print(f"ok {pdf.name}  ({npages}p)")
        doc.close()
    (OUT / "_manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n{len(manifest)} files -> {OUT}")


if __name__ == "__main__":
    main()
