#!/usr/bin/env python3
"""Targeted digest for deep-read upgrades: prints setup/equation/result lines
with page markers ([p.N]) so claims can be anchored without reading whole papers.

Usage: python3 upgrade-digest.py <slug> [<slug> ...]
"""
import re
import sys
from pathlib import Path

EX = Path(__file__).resolve().parents[1] / "extracted"

SETUP = re.compile(r"(weight decay|learning rate|lr\s*=|AdamW|Adam\b|batch size|epochs?|dataset|we train|layers?|width|hidden|one-hot|positional|full[- ]batch|minibatch|warmup|seed)", re.I)
EQ = re.compile(r"(Theorem|Definition|Proposition|Lemma|Corollary|we (show|prove|derive|find|observe)|effective (theory|loss)|effective (loss|dynamics)|circuit|representation)", re.I)
RES = re.compile(r"(\d+(\.\d+)?\s*%|×\s*\d|fold|order of|scaling|critical|threshold|phase transition|diverge)", re.I)


def main(slugs):
    for slug in slugs:
        p = EX / f"{slug}.txt"
        if not p.exists():
            print(f"== {slug}: MISSING")
            continue
        lines = p.read_text(encoding="utf-8", errors="ignore").split("\n")
        page = 0
        buckets = {"setup": [], "eq": [], "res": []}
        seen = {"setup": 0, "eq": 0, "res": 0}
        for i, l in enumerate(lines):
            m = re.match(r"\[\[p\.(\d+)\]\]", l.strip())
            if m:
                page = int(m.group(1))
                continue
            s = l.strip()
            if len(s) < 25:
                continue
            for key, pat, cap in (("setup", SETUP, 7), ("eq", EQ, 6), ("res", RES, 7)):
                if seen[key] < cap and pat.search(s):
                    # skip reference-list noise
                    if re.match(r"^\[\d+\]", s):
                        continue
                    buckets[key].append(f"[p.{page}] {s[:150]}")
                    seen[key] += 1
                    break
        print(f"\n===== {slug} =====")
        for key in ("setup", "eq", "res"):
            if buckets[key]:
                print(f"-- {key}:")
                for x in buckets[key]:
                    print("   " + x)


if __name__ == "__main__":
    main(sys.argv[1:])
