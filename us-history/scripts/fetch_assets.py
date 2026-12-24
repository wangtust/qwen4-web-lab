#!/usr/bin/env python3
"""Fetch public-domain images for the US history site from Wikipedia.

Strategy (minimizes request count to avoid rate limits):
  1. One batched `pageimages` query to resolve each page's lead image.
  2. Batched `imageinfo` queries (chunks of 25 files) to read licenses.
  3. Download only files whose license is Public domain / CC0, with retry
     and exponential backoff on HTTP 429.
Every attempt is recorded in docs/asset-manifest.json.

Usage: python3 scripts/fetch_assets.py
"""
import json
import os
import re
import subprocess
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "assets", "images")
MANIFEST_PATH = os.path.join(ROOT, "docs", "asset-manifest.json")
ACCESSED = "2026-12-24"
UA = "us-history-static-site/1.0 (educational, non-commercial; local build; python-urllib)"
API = "https://en.wikipedia.org/w/api.php"

PRESIDENTS = [
    ("george-washington", "George Washington"),
    ("john-adams", "John Adams"),
    ("thomas-jefferson", "Thomas Jefferson"),
    ("james-madison", "James Madison"),
    ("james-monroe", "James Monroe"),
    ("john-quincy-adams", "John Quincy Adams"),
    ("andrew-jackson", "Andrew Jackson"),
    ("martin-van-buren", "Martin Van Buren"),
    ("william-henry-harrison", "William Henry Harrison"),
    ("john-tyler", "John Tyler"),
    ("james-k-polk", "James K. Polk"),
    ("zachary-taylor", "Zachary Taylor"),
    ("millard-fillmore", "Millard Fillmore"),
    ("franklin-pierce", "Franklin Pierce"),
    ("james-buchanan", "James Buchanan"),
    ("abraham-lincoln", "Abraham Lincoln"),
    ("andrew-johnson", "Andrew Johnson"),
    ("ulysses-s-grant", "Ulysses S. Grant"),
    ("rutherford-b-hayes", "Rutherford B. Hayes"),
    ("james-a-garfield", "James A. Garfield"),
    ("chester-a-arthur", "Chester A. Arthur"),
    ("grover-cleveland", "Grover Cleveland"),
    ("benjamin-harrison", "Benjamin Harrison"),
    ("william-mckinley", "William McKinley"),
    ("theodore-roosevelt", "Theodore Roosevelt"),
    ("william-howard-taft", "William Howard Taft"),
    ("woodrow-wilson", "Woodrow Wilson"),
    ("warren-g-harding", "Warren G. Harding"),
    ("calvin-coolidge", "Calvin Coolidge"),
    ("herbert-hoover", "Herbert Hoover"),
    ("franklin-d-roosevelt", "Franklin D. Roosevelt"),
    ("harry-s-truman", "Harry S. Truman"),
    ("dwight-d-eisenhower", "Dwight D. Eisenhower"),
    ("john-f-kennedy", "John F. Kennedy"),
    ("lyndon-b-johnson", "Lyndon B. Johnson"),
    ("richard-nixon", "Richard Nixon"),
    ("gerald-ford", "Gerald Ford"),
    ("jimmy-carter", "Jimmy Carter"),
    ("ronald-reagan", "Ronald Reagan"),
    ("george-h-w-bush", "George H. W. Bush"),
    ("bill-clinton", "Bill Clinton"),
    ("george-w-bush", "George W. Bush"),
    ("barack-obama", "Barack Obama"),
    ("donald-trump", "Donald Trump"),
    ("joe-biden", "Joe Biden"),
]

TOPICS = [
    ("cahokia", "Cahokia"),
    ("jamestown", "Jamestown, Virginia"),
    ("boston-tea-party", "Boston Tea Party"),
    ("washington-crossing", "Washington Crossing the Delaware"),
    ("declaration", "Declaration of independence"),
    ("constitution", "United States Constitution"),
    ("louisiana-purchase", "Louisiana Purchase"),
    ("indian-removal", "Indian removal"),
    ("civil-war", "American Civil War"),
    ("gettysburg", "Gettysburg Address"),
    ("emancipation", "Emancipation Proclamation"),
    ("transcontinental-railroad", "First transcontinental railroad"),
    ("gilded-age", "Industrial Revolution in the United States"),
    ("wwi", "World War I"),
    ("great-depression", "Great Depression"),
    ("new-deal", "New Deal"),
    ("wwii-iwo-jima", "Raising the Flag on Iwo Jima"),
    ("cold-war", "Cold War"),
    ("berlin-wall", "Berlin Wall"),
    ("space-race", "Space Race"),
    ("moon-landing", "Apollo 11"),
    ("civil-rights", "Civil rights movement in the United States"),
    ("march-on-washington", "March on Washington for Jobs and Freedom"),
    ("vietnam-war", "Vietnam War"),
    ("watergate", "Watergate scandal"),
    ("mount-rushmore", "Mount Rushmore"),
]


def api_get(url, retries=5):
    delay = 2.0
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < retries - 1:
                print(f"  429, backoff {delay:.0f}s ...", flush=True)
                time.sleep(delay)
                delay *= 2.5
                continue
            raise
        except Exception:
            if attempt < retries - 1:
                time.sleep(delay)
                delay *= 2
                continue
            raise
    return {}


def is_pd(license_short):
    if not license_short:
        return False
    s = license_short.lower().strip()
    return s in ("pd", "cc0") or ("public domain" in s) or s.startswith("pd-")


def optimize(path):
    try:
        out = subprocess.run(["sips", "-g", "pixelWidth", path],
                             capture_output=True, text=True, timeout=30)
        m = re.search(r"pixelWidth:\s*(\d+)", out.stdout)
        if m and int(m.group(1)) > 1400:
            subprocess.run(["sips", "--resampleWidth", "1400", path],
                           capture_output=True, timeout=90)
    except Exception:
        pass


def main():
    os.makedirs(IMG_DIR, exist_ok=True)
    targets = [("president", s, t) for s, t in PRESIDENTS] + \
              [("topic", s, t) for s, t in TOPICS]
    manifest = []

    # --- Step 1: resolve lead images in batched pageimages queries ---
    lead = {}  # slug -> (title, image_url)
    chunk = 20
    for i in range(0, len(targets), chunk):
        batch = targets[i:i + chunk]
        titles = "|".join(t for _, _, t in batch)
        url = (API + "?action=query&format=json&redirects=1&prop=pageimages"
               "&piprop=original&titles=" + urllib.parse.quote(titles))
        data = api_get(url)
        found = {}
        pages = list(data.get("query", {}).get("pages", {}).values())
        for _kind, slug, title in batch:
            tn = title.replace(" ", "_")
            for page in pages:
                t = (page.get("title") or "").replace(" ", "_")
                orig = (page.get("original") or {}).get("source")
                if not orig:
                    continue
                if t == tn or tn.lower() in t.lower() or t.lower() in tn.lower():
                    found[slug] = (t, orig)
                    break
        lead.update(found)
        print(f"resolved {len(lead)}/{len(targets)} lead images", flush=True)
        time.sleep(1.0)

    # --- Step 2: license check in batched imageinfo queries ---
    file_of = {slug: urllib.parse.unquote(
        os.path.basename(urllib.parse.urlparse(orig).path))
        for slug, (_, orig) in lead.items()}
    infos = {}  # filename -> {lic, artist, pageurl}
    files = list(file_of.values())
    for i in range(0, len(files), 25):
        batch = files[i:i + 25]
        titles = "|".join("File:" + f for f in batch)
        url = (API + "?action=query&format=json&prop=imageinfo"
               "&iiprop=url|extmetadata&titles=" + urllib.parse.quote(titles))
        data = api_get(url)
        for page in data.get("query", {}).get("pages", {}).values():
            ii = (page.get("imageinfo") or [{}])[0]
            meta = ii.get("extmetadata", {})
            lic = (meta.get("LicenseShortName", {}) or {}).get("value", "") \
                  or (meta.get("License", {}) or {}).get("value", "")
            artist = re.sub(r"<[^>]+>", "",
                            (meta.get("Artist", {}) or {}).get("value", "")).strip()
            infos[page.get("title", "").replace("File:", "", 1).replace(" ", "_")] = {
                "lic": lic, "artist": artist[:160], "pageurl": ii.get("descriptionurl", "")}
        time.sleep(1.0)

    # --- Step 3: download PD files ---
    saved = skipped = 0
    for kind, slug, title in targets:
        entry = {"slug": slug, "kind": kind, "wikipedia_page": title,
                 "accessed": ACCESSED}
        if slug not in lead:
            entry["status"] = "no-lead-image"
            manifest.append(entry)
            continue
        fname = file_of[slug]
        info = infos.get(fname, {})
        lic = info.get("lic", "")
        entry.update({"image_url": lead[slug][1], "license": lic,
                      "artist": info.get("artist", ""),
                      "source_url": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}",
                      "file_page": info.get("pageurl", "")})
        if not is_pd(lic):
            entry["status"] = "skipped-license"
            skipped += 1
            manifest.append(entry)
            print(f"[skip] {slug}: {lic or 'unknown'}", flush=True)
            continue
        ext = os.path.splitext(urllib.parse.urlparse(lead[slug][1]).path)[1].lower()
        if ext not in (".jpg", ".jpeg", ".png"):
            ext = ".jpg"
        out_path = os.path.join(IMG_DIR, slug + ext)
        try:
            req = urllib.request.Request(lead[slug][1], headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r, open(out_path, "wb") as f:
                f.write(r.read())
            optimize(out_path)
            entry["file"] = "assets/images/" + os.path.basename(out_path)
            entry["status"] = "saved"
            saved += 1
            manifest.append(entry)
            print(f"[ok]   {slug} <- {fname}", flush=True)
        except Exception as e:  # noqa: BLE001
            entry["status"] = f"error: {e}"
            manifest.append(entry)
            print(f"[err]  {slug}: {e}", flush=True)
        time.sleep(0.6)

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump({"accessed": ACCESSED,
                   "policy": "Only Public domain / CC0 files are downloaded; "
                             "others are skipped and referenced by link.",
                   "saved": saved, "skipped_license": skipped,
                   "items": manifest}, f, ensure_ascii=False, indent=1)
    print(f"\nDone: {saved} saved, {skipped} skipped (license), "
          f"{len(manifest)} attempted.")


if __name__ == "__main__":
    main()
