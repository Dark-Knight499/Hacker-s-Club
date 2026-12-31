"""Clicks through the whole site at phone and desktop size:  npm run build, then  python tests/check.py"""
import time, json, os, pathlib, re, signal, subprocess, tempfile, zipfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CLIPS = ROOT / "public" / "clips"
SHOTS = os.environ.get("SHOTS")  # a folder, to keep dashboard screenshots

# A pretend Chromecast that answers slowly, like a real one
TV = """(() => { let last = '', at = 0, t0 = 0, st = 'IDLE', state, sess, ls = {}; const now = () => st === 'PLAYING' ? at + (Date.now() - t0) / 1000 : at; window.TVNOW = now; window.LAST = () => last;
const later = f => setTimeout(f, 350), m = { get playerState() { return st === 'PLAYING' && now() > 25.6 ? 'IDLE' : st; }, getEstimatedTime: now, play: (q, ok) => later(() => { t0 = Date.now(); st = 'PLAYING'; ok(); }), pause: (q, ok) => later(() => { at = now(); st = 'PAUSED'; ok(); }), seek: (q, ok) => later(() => { at = q.currentTime; t0 = Date.now(); ok(); }) };
class Any { constructor(a) { this.contentId = this.media = a; } }
window.chrome = Object.assign(window.chrome || {}, { cast: { AutoJoinPolicy: {}, media: { DEFAULT_MEDIA_RECEIVER_APP_ID: 'x', MediaInfo: Any, GenericMediaMetadata: Any, LoadRequest: Any, PlayRequest: Any, PauseRequest: Any, PhotoMediaMetadata: Any, SeekRequest: Any, PlayerState: { IDLE: 'IDLE', PLAYING: 'PLAYING' } } } });
const ctx = { setOptions() {}, addEventListener: (k, f) => ls[k] = f, getCastState: () => 'NOT_CONNECTED', getCurrentSession: () => sess, requestSession: async () => { sess = { getCastDevice: () => ({ friendlyName: 'Test TV' }), getMediaSession: () => m, loadMedia: q => new Promise(ok => later(() => { last = q.media.contentId; at = q.currentTime; t0 = Date.now(); st = q.autoplay ? 'PLAYING' : 'PAUSED'; ok(); })), endSession: () => DROP() }; ls.SS({ sessionState: 'STARTED' }); } };
window.DROP = () => { st = 'IDLE'; ls.SS({ sessionState: 'ENDED' }); };
window.cast = { framework: { CastContext: { getInstance: () => ctx }, CastContextEventType: { CAST_STATE_CHANGED: 'CS', SESSION_STATE_CHANGED: 'SS' }, SessionState: { SESSION_STARTED: 'STARTED', SESSION_ENDED: 'ENDED' }, CastState: { NO_DEVICES_AVAILABLE: 'NONE' } } };
window.__onGCastApiAvailable(true); })();"""

def main():
    # A throwaway database, so tests never touch real signups
    server = subprocess.Popen(["node", "tests/server.mjs", "serve"], cwd=ROOT, stdout=subprocess.PIPE, text=True)
    try:
        base = next(l.split()[1] for l in server.stdout if l.startswith("READY"))
        run(base)
    finally:
        server.send_signal(signal.SIGTERM)

def until(g, js, timeout=30000, polling=50):
    # Asks the page again and again. Playwright's own version needs eval, which the site's security rules refuse.
    end = time.monotonic() + timeout / 1000
    while not g.evaluate(js):
        if time.monotonic() > end: raise AssertionError("Timed out waiting for: " + js)
        g.wait_for_timeout(polling)

def run(base):
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        for name, w, h in (("phone", 390, 844), ("desktop", 1280, 800)):
            errors, sent = [], []
            def page():
                g = browser.new_page(viewport={"width": w, "height": h}); g.add_init_script("try { sessionStorage.setItem('opened', 1) } catch {}") # the opening has its own check
                g.on("pageerror", lambda e: errors.append(str(e)))
                g.on("console", lambda m: errors.append(m.text) if "Content Security Policy" in m.text else None)
                g.on("request", lambda q: sent.append(json.loads(q.post_data)) if q.post_data and "/api/" in q.url and "/api/event" not in q.url else None)
                return g
            def fits(g): assert g.evaluate("document.documentElement.scrollWidth") <= w, "page is wider than the screen"
            calm = "window.requestAnimationFrame = () => 0"  # skip drawing the black hole

            for who in ("Studying", "Working", "Figuring it out"):
                g = page(); g.add_init_script(calm); g.goto(base + "/?from=test"); fits(g)
                g.evaluate("document.getElementById('fall').style.display = 'none'")
                g.fill("#email", f"{name}-{who.split()[0].lower()}@test.co"); g.check(f'input[value="{who}"]', force=True); g.check("#vol"); g.click("#go")
                g.wait_for_selector("#f2:not([hidden])"); g.fill("#phone", "98765 43210")
                if who != "Figuring it out": g.fill("#place", "Somewhere"); g.fill("#field", "IT")
                if who == "Studying": g.select_option("#year", "4th year")
                g.check("#h2", force=True); g.click("#more"); g.wait_for_selector("#done:not([hidden])"); g.close()
            assert len(sent) == 6 and sent[0]["from"] == "test" and sent[1]["help"] == "Design" and sent[0]["id"] == sent[1]["id"]
            print(name, "signup: ok")

            g = page(); g.add_init_script(calm); g.goto(base + "/"); g.evaluate("document.getElementById('fall').style.display = 'none'")
            box = g.locator("#pawn circle").first.bounding_box()
            for _ in range(5): g.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2); g.wait_for_timeout(420)
            assert "queen" in g.inner_text("#secret"); g.close(); print(name, "secret: ok")

            g = page(); g.goto(base + "/"); g.wait_for_timeout(1500); g.click("#portal", no_wait_after=True)
            goal = "#join" if w < 720 else ".hero"
            until(g, f"Math.abs(document.querySelector('{goal}').getBoundingClientRect().top) < 3", timeout=120000)
            g.close(); print(name, "ride: ok")

            g = page(); g.goto(base + "/new-year"); fits(g)
            after = {k.strip('"'): float(v) for k, v in re.findall(r'("[\w-]+"): ([\d.]+)', re.search(r"const AFTER = \{(.*?)\};", g.content())[1])}  # seconds between the big moment and the castle
            for c in json.loads(re.search(r"const CLIPS = (\[.*?\]);", g.content(), re.S)[1]):
                if "file" not in c: continue
                g.click(f'[data-id="{c["id"]}"]'); until(g, "document.querySelector('#frame video') && document.querySelector('#frame video').src.startsWith('blob:') && document.querySelector('#frame video').readyState > 1")
                g.click("#try"); until(g, "document.getElementById('theatre').classList.contains('playing')"); g.wait_for_timeout(900)
                only = g.evaluate("(() => { const f = document.getElementById('frame').getBoundingClientRect(); return f.width === innerWidth && f.height === innerHeight && getComputedStyle(document.getElementById('bar')).visibility; })()"); assert only == "hidden", f"only the video should show while it plays: {only}"
                until(g, "document.getElementById('bar').classList.contains('done')", timeout=(c["moment"] - c.get("from", 0) + 20) * 1000, polling=50)
                off = g.evaluate("document.querySelector('#frame video').currentTime") - c["moment"]
                assert abs(off) < .8, f'{c["id"]} is {off:.2f}s off'
                assert g.is_hidden("#finale"), "the moment has to play before the castle"; until(g, "!document.getElementById('finale').hidden", polling=30)
                late = g.evaluate("document.querySelector('#frame video').currentTime") - c["moment"] - after.get(c["id"], 2); assert abs(late) < .5, f'{c["id"]}: the castle is {late:.2f}s off'
                assert "in" in g.get_attribute("#wish", "class").split(), "the greeting comes with the castle"
                g.wait_for_selector("#gifts.in", timeout=120000)
                assert "Happy New Year" in g.inner_text("#wish") and len(g.inner_text("#note1")) > 20 and "One dare" in g.inner_text("#note2") and "from=newyear-finale#join" in g.get_attribute("#join", "href") and "wa.me" in g.get_attribute("#ways3 a", "href"); fits(g)
                g.click("#other"); until(g, "!document.fullscreenElement"); g.wait_for_timeout(400); print(name, f'{c["id"]}: ok, {off:+.2f}s from midnight')
            g.fill("#film", "A film"); g.fill("#scene", "A scene"); g.click("#req"); until(g, "document.getElementById('got').textContent.startsWith('Got it')")
            assert sent[-1]["film"] == "A film"; g.close()

            g = page(); g.goto(base + "/new-year/add"); fits(g)
            g.set_input_files("#file", str(next(CLIPS.glob("*.mp4")))); until(g, "document.getElementById('v').readyState > 1")
            g.evaluate("document.getElementById('v').currentTime = 2"); g.wait_for_timeout(800); g.click("#hit")
            g.fill("#film", "Test film"); g.fill("#scene", "The moment")
            g.fill("#by", "Asha")
            with g.expect_download() as d: g.click("#save")
            assert re.fullmatch(r"Test film - The moment - [\d.]+ - Asha\.mp4", d.value.suggested_filename), d.value.suggested_filename
            fits(g); g.close(); print(name, "add your scene: ok")

            g = page(); g.add_init_script("window.TEST_CAST = 1"); g.route("https://www.gstatic.com/**", lambda r: r.fulfill(body=TV, content_type="text/javascript"))
            g.goto(base + "/new-year"); g.click('[data-id="yeh-jawaani-hai-deewani"]'); g.wait_for_selector("#cast[data-ready='1']"); g.click("#cast"); assert "same Wi-Fi" in g.inner_text("#tvask") and "Found a TV" in g.inner_text("#tvst"); g.click("#tvgo"); until(g, "document.getElementById('tvask').hidden"); until(g, "document.getElementById('tv').textContent.includes('Playing on Test TV')")
            g.click("#try"); until(g, "document.getElementById('bar').classList.contains('done')", timeout=30000, polling=50)
            off = g.evaluate("TVNOW()") - 6.6
            assert abs(off) < 1.5 and g.evaluate("document.querySelector('#frame video').paused"), f"TV is {off:.2f}s off"
            until(g, "!document.getElementById('finale').hidden", timeout=60000); until(g, "LAST().endsWith('tv.jpg')", timeout=5000)  # the TV ends on the picture
            g.wait_for_selector("#gifts.in", timeout=120000); g.click("#again"); g.wait_for_timeout(11500); g.evaluate("DROP()"); until(g, "!document.querySelector('#frame video').paused")  # TV drops out: carry on here
            g.wait_for_selector("#gifts.in", timeout=120000)
            print(name, f"TV: ok, {off:+.2f}s from midnight, and it recovers if the TV drops out")

            before = g.inner_text("#note2"); assert g.evaluate("document.getElementById('gifts').getBoundingClientRect().top >= innerHeight - 1"), "nothing should cover the wish"; g.click("#down"); g.wait_for_timeout(900); g.click("#dare"); assert g.inner_text("#note2") != before; g.locator("#ways3").scroll_into_view_if_needed(); assert g.locator("#ways3 i").count() >= 4
            g.evaluate("navigator.canShare = undefined")
            with g.expect_download(timeout=60000) as d: g.click("text=Share a picture")
            assert d.value.suggested_filename == "happy-new-year.jpg"; g.click("#join"); g.wait_for_url("**from=newyear-finale**"); g.wait_for_timeout(900); assert g.evaluate("(() => { const r = document.getElementById('email').getBoundingClientRect(); return r.top > 0 && r.top < innerHeight; })()"), "the ending should land on the signup form"
            g.close(); print(name, "words, picture and the form: ok")

            g = page(); r = g.request.get(base + "/contribute", max_redirects=0); assert r.status in (307, 308) and "github.com" in r.headers["location"]
            g.goto(base + "/?volunteer=1"); assert g.is_checked("#vol"); g.close(); print(name, "old contribute link and volunteer link: ok")

            g = page(); g.goto(base + "/admin"); g.fill("#password", "wrong"); g.click("text=Open"); g.wait_for_selector("text=That isn't it")
            g.fill("#password", "a-test-password"); g.click("text=Open"); g.wait_for_selector("text=Volunteers to message"); fits(g)
            assert f"{name}-studying@test.co" in g.content() and "A film" in g.content()
            assert "studying@test.co" in g.evaluate("fetch('/admin/export').then(r => r.text())")
            if SHOTS: g.screenshot(path=f"{SHOTS}/admin-{name}.png", full_page=True)
            assert "How people use the site" in g.content() and "Signup, first screen" in g.content()
            g.click("text=Log out"); g.wait_for_selector("#password"); g.close(); print(name, "dashboard: ok")
            assert not errors, errors
        browser.close()
    print("Everything works")

if __name__ == "__main__":
    main()
