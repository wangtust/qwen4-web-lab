#!/usr/bin/env python3
"""【历史脚本，仅供参考；日常回归请用 scripts/browser-regression.cjs】

Playwright verification: desktop & mobile spot checks of the built site.
（第 3 轮起 browser-regression.cjs 为唯一回归入口：自带服务、双视口、
断言计数与截图登记；本脚本依赖 playwright Python 库，环境不一定具备，
保留仅作历史参考，不再维护、不再登记截图。）

Run the local server first:  python3 -m http.server 8123 --bind 127.0.0.1
Usage: python3 scripts/verify_playwright.py
"""
import os
import sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8123"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "docs", "screenshots")
os.makedirs(SHOTS, exist_ok=True)

errors = []


def watch(page, label):
    def on_console(msg):
        if msg.type == "error":
            errors.append(f"[{label}] console: {msg.text[:160]}")
    def on_pageerror(err):
        errors.append(f"[{label}] pageerror: {str(err)[:160]}")
    page.on("console", on_console)
    page.on("pageerror", on_pageerror)


def scroll_through(page):
    """Force lazy images eager, scroll through the page, then back to top."""
    page.evaluate("""() => {
        document.querySelectorAll('img[loading="lazy"]').forEach(i => { i.loading = 'eager'; });
    }""")
    page.evaluate("""async () => {
        const h = document.body.scrollHeight;
        for (let y = 0; y <= h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); }
        window.scrollTo(0, 0);
    }""")
    page.wait_for_timeout(1200)


def main():
    with sync_playwright() as pw:
        try:
            browser = pw.chromium.launch(channel="chrome")
        except Exception:
            browser = pw.chromium.launch()

        # ---------- desktop ----------
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        pg = ctx.new_page()
        pg.set_default_navigation_timeout(60000)
        watch(pg, "desktop")

        pg.goto(BASE + "/index.html", wait_until="domcontentloaded")
        pg.screenshot(path=os.path.join(SHOTS, "01-home-hero.png"))
        scroll_through(pg)
        pg.screenshot(path=os.path.join(SHOTS, "02-home-full.png"), full_page=True)

        # search overlay
        pg.keyboard.press("/")
        pg.wait_for_selector(".search-overlay:not([hidden])", timeout=5000)
        pg.fill(".search-input", "林肯")
        pg.wait_for_timeout(600)
        n = pg.locator(".search-results a").count()
        print(f"search '林肯' -> {n} results")
        if n == 0:
            errors.append("[search] no results for 林肯")
        pg.screenshot(path=os.path.join(SHOTS, "03-search.png"))
        first = pg.locator(".search-results a").first
        if n:
            first.click()
            pg.wait_for_load_state("networkidle")
            url = pg.url
            print("search click ->", url)
            if "abraham-lincoln" not in url:
                errors.append(f"[search] unexpected landing {url}")

        # president page checks
        pg.goto(BASE + "/pages/presidents/abraham-lincoln.html", wait_until="domcontentloaded")
        scroll_through(pg)
        pg.screenshot(path=os.path.join(SHOTS, "04-president-lincoln.png"), full_page=True)
        terms = pg.locator(".term-table tbody tr").count()
        print("lincoln term rows:", terms)
        if terms < 2:
            errors.append("[president] lincoln terms missing")
        # prev/next nav
        nav_links = pg.locator(".p-nav a").count()
        print("lincoln prev/next links:", nav_links)

        # trump page (two terms, ongoing)
        pg.goto(BASE + "/pages/presidents/donald-trump.html", wait_until="domcontentloaded")
        pg.screenshot(path=os.path.join(SHOTS, "05-president-trump.png"))
        rows = pg.locator(".term-table tbody tr").count()
        print("trump term rows:", rows)
        if rows != 2:
            errors.append("[president] trump should have 2 term rows")

        # era page
        pg.goto(BASE + "/pages/eras/civil-war.html", wait_until="domcontentloaded")
        scroll_through(pg)
        pg.screenshot(path=os.path.join(SHOTS, "06-era-civilwar.png"), full_page=True)

        # topic page
        pg.goto(BASE + "/pages/topics/federalism.html", wait_until="domcontentloaded")
        pg.screenshot(path=os.path.join(SHOTS, "07-topic-federalism.png"))

        # events page + filter interaction
        pg.goto(BASE + "/pages/events.html", wait_until="domcontentloaded")
        pg.click('.filter-bar[data-filter="ev"] .chip[data-era="cold-war"]')
        pg.wait_for_timeout(300)
        vis = pg.locator(".timeline .evt:visible").count()
        total = pg.locator(".timeline .evt").count()
        cnt = pg.locator('.filter-bar[data-filter="ev"] .filter-count').inner_text()
        print(f"events filter cold-war: visible={vis}/{total} count='{cnt}'")
        if vis == 0 or vis >= total:
            errors.append("[events] era filter did not change visibility")
        pg.screenshot(path=os.path.join(SHOTS, "08-events-filtered.png"))
        pg.click('.filter-bar[data-filter="ev"] .chip[data-era="all"]')
        pg.fill('.filter-bar[data-filter="ev"] .filter-q', "葛底斯堡")
        pg.wait_for_timeout(300)
        vis2 = pg.locator(".timeline .evt:visible").count()
        print("events keyword 葛底斯登 ->", vis2)
        if vis2 == 0:
            errors.append("[events] keyword filter no match")
        pg.fill('.filter-bar[data-filter="ev"] .filter-q', "")

        # presidents index + plaque filter
        pg.goto(BASE + "/pages/presidents/index.html", wait_until="domcontentloaded")
        scroll_through(pg)
        pg.screenshot(path=os.path.join(SHOTS, "09-presidents-index.png"), full_page=True)
        pg.click('.filter-bar[data-filter="px"] .chip[data-era="contemporary"]')
        pg.wait_for_timeout(300)
        visp = pg.locator(".plaque-grid .plaque:visible").count()
        print("plaques visible (contemporary):", visp)
        if visp < 6:
            errors.append("[plaques] contemporary filter too few")

        # people / sources / about
        for name, path in (("10-people", "/pages/people.html"),
                           ("11-sources", "/pages/sources.html"),
                           ("12-about", "/pages/about.html")):
            pg.goto(BASE + path, wait_until="domcontentloaded")
            pg.screenshot(path=os.path.join(SHOTS, name + ".png"))

        # ---------- mobile ----------
        mctx = browser.new_context(viewport={"width": 390, "height": 844},
                                   is_mobile=True, has_touch=True,
                                   user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15")
        mp = mctx.new_page()
        mp.set_default_navigation_timeout(60000)
        watch(mp, "mobile")
        mp.goto(BASE + "/index.html", wait_until="domcontentloaded")
        mp.screenshot(path=os.path.join(SHOTS, "13-mobile-home.png"))
        mp.click(".nav-toggle")
        mp.wait_for_timeout(300)
        mp.screenshot(path=os.path.join(SHOTS, "14-mobile-nav.png"))
        nav_open = mp.locator("#main-nav.open").count()
        if not nav_open:
            errors.append("[mobile] nav drawer did not open")
        mp.click(".nav-toggle")
        mp.goto(BASE + "/pages/presidents/abraham-lincoln.html", wait_until="domcontentloaded")
        mp.screenshot(path=os.path.join(SHOTS, "15-mobile-president.png"))
        # horizontal overflow check
        overflow = mp.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
        if overflow:
            errors.append("[mobile] horizontal overflow on president page")
        mp.goto(BASE + "/index.html", wait_until="domcontentloaded")
        overflow2 = mp.evaluate("document.documentElement.scrollWidth > window.innerWidth + 2")
        if overflow2:
            errors.append("[mobile] horizontal overflow on homepage")

        ctx.close()
        mctx.close()
        browser.close()

    print()
    if errors:
        print(f"{len(errors)} PROBLEMS:")
        for e in errors:
            print(" -", e)
        return 1
    print("PLAYWRIGHT VERIFY OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
