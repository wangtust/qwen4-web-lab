#!/usr/bin/env python3
"""Compact digest dump for paper pages: abstract + contributions + conclusion,
with [[p.N]] page markers preserved. Usage: python3 digest.py <slug> [<slug> ...]
"""
import re
import sys
from pathlib import Path

EX = Path(__file__).resolve().parents[1] / "extracted"


def page_of(lines, idx):
    page = 1
    for i in range(idx + 1):
        m = re.match(r"\[\[p\.(\d+)\]\]", lines[i].strip())
        if m:
            page = int(m.group(1))
    return page


def dump(slug, cap_abs=42, cap_con=26):
    p = EX / f"{slug}.txt"
    if not p.exists():
        print(f"== {slug}: MISSING")
        return
    lines = p.read_text(encoding="utf-8", errors="ignore").split("\n")
    print(f"\n================ {slug} ================")
    # abstract
    ai = next((i for i, l in enumerate(lines) if re.match(r"^\s*ABSTRACT\s*$", l, re.I)), None)
    if ai is None:
        ai = next((i for i, l in enumerate(lines) if re.match(r"^\s*Abstract\s*$", l)), 0)
    end = ai
    for i in range(ai + 1, min(ai + 90, len(lines))):
        if re.match(r"^\d*\s*(INTRODUCTION|Introduction|1\s*$)", lines[i]) or (lines[i].strip() == "1" ):
            end = i
            break
        end = i
    print(f"--- abstract (p.{page_of(lines, ai)}) ---")
    print("\n".join(l for l in lines[ai:end + 1] if l.strip())[:2600])
    # contributions
    ci = next((i for i, l in enumerate(lines) if re.search(r"contributions( are| of| we| include)?", l, re.I) and i > ai), None)
    if ci:
        print(f"--- contributions (p.{page_of(lines, ci)}) ---")
        print("\n".join(l for l in lines[ci:ci + 22] if l.strip())[:1400])
    # conclusion
    ki = next((i for i, l in enumerate(lines) if re.match(r"^\s*(CONCLUSION|Conclusion|CONCLUSIONS|Conclusions|DISCUSSION|Discussion)\s*$", l)), None)
    if ki:
        print(f"--- conclusion (p.{page_of(lines, ki)}) ---")
        print("\n".join(l for l in lines[ki:ki + cap_con] if l.strip())[:1600])
    # setup hints: hyperparameters / dataset keywords
    hi = next((i for i, l in enumerate(lines) if re.search(r"(weight decay|learning rate|AdamW|batch size|we train|dataset)", l, re.I) and i > end), None)
    if hi:
        print(f"--- setup hint (p.{page_of(lines, hi)}) ---")
        print("\n".join(l for l in lines[hi:hi + 12] if l.strip())[:900])


if __name__ == "__main__":
    for slug in sys.argv[1:]:
        dump(slug)
