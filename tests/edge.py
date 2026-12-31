"""The odd situations: real midnight, late arrivals, other time zones, broken clips, weak devices. Run: npm run build, then python3 tests/edge.py"""
import datetime as dt, json, pathlib, re, signal, subprocess, sys, zoneinfo
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).parent.parent
sys.path.insert(0, str(ROOT / "tests"))
from check import until

def main():
    server = subprocess.Popen(["node", "tests/server.mjs", "serve"], cwd=ROOT, stdout=subprocess.PIPE, text=True); bad = []
    try:
        base = next(l.split()[1] for l in server.stdout if l.startswith("READY"))
        with sync_playwright() as p:
            b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=no-user-gesture-required"])
            plain = p.chromium.launch(args=["--disable-gpu", "--disable-3d-apis", "--autoplay-policy=no-user-gesture-required"])
            def page(when=None, zone="Asia/Kolkata", browser=b, **o):
                c = browser.new_context(timezone_id=zone, viewport={"width": 900, "height": 620}, **o); g = c.new_page(); g.errors = []; g.add_init_script("try { sessionStorage.setItem('opened', 1) } catch {}")
                g.on("pageerror", lambda e: g.errors.append(str(e)))
                if when: g.add_init_script("(() => { const R = Date, d = %d - R.now(); Date = class extends R { constructor(...a) { a.length ? super(...a) : super(R.now() + d); } static now() { return R.now() + d; } }; })()" % (dt.datetime.fromisoformat(when).replace(tzinfo=zoneinfo.ZoneInfo(zone)).timestamp() * 1000))
                g.goto(base + "/new-year"); return g
            def case(name, f):
                try: f(); print("ok  ", name)
                except Exception as e: bad.append(name); print("FAIL", name, "|", str(e).split("\n")[0][:200])
            clip, slow = '[data-id="yeh-jawaani-hai-deewani"]', '[data-id="avengers-endgame"]'
            vt, done = "document.querySelector('#frame video').currentTime", "document.getElementById('bar').classList.contains('done')"

            def midnight(zone):
                g = page("2026-12-31T23:59:48", zone); g.click(clip); assert "11:59:53 pm" in g.inner_text("#starts"), g.inner_text("#starts")
                until(g, done, 25000); off = g.evaluate(f"{vt} - 6.6 - (Date.now() - new Date(2027, 0, 1)) / 1000"); assert abs(off) < .8, f"{off:.2f}s off"; assert g.is_hidden("#finale"), "they have to say Happy New Year first"; until(g, "!document.getElementById('finale').hidden", 6000, 30); t = g.evaluate("(Date.now() - new Date(2027, 0, 1)) / 1000"); assert 2.4 < t < 3.2, f"castle at {t:.2f}"; assert "in" in g.get_attribute("#wish", "class").split(), "no greeting"; assert not g.errors, g.errors; g.context.close()
            for z in ("Asia/Kolkata", "America/New_York", "Pacific/Auckland", "Asia/Kathmandu"): case(f"real midnight in {z}", lambda: midnight(z))
            def late():
                g = page("2026-12-31T23:59:30"); g.click(slow); until(g, "!document.querySelector('#frame video')?.paused", 15000); g.wait_for_timeout(2500)
                off = g.evaluate(f"{vt} - (37.9 - (new Date(2027, 0, 1) - Date.now()) / 1000)"); assert abs(off) < 1.2, f"{off:.2f}s off"; g.context.close()
            case("opened 30 seconds before midnight: joins in the right place", late)
            def after(when):
                g = page(when); assert "Happy New Year" in g.inner_text("#head"), g.inner_text("#head"); g.click(clip); until(g, done, 25000); assert not g.errors, g.errors; g.context.close()
            case("1 January, 5 past midnight: plays right away", lambda: after("2027-01-01T00:05:00")); case("20 January: still plays", lambda: after("2027-01-20T18:00:00"))
            def feb(): g = page("2027-02-02T12:00:00"); assert "2028" in g.inner_text("#head"); g.goto(base + "/"); assert not g.is_visible("#ny27"); g.context.close()
            case("February: counts to 2028, and the orange circle is gone", feb)
            def lost():
                g = page("2026-12-31T23:59:50"); g.route("**/clips/*.mp4", lambda r: r.abort()); g.click(clip); g.wait_for_selector("#finale:not([hidden])", timeout=30000); assert not g.errors, g.errors; g.context.close()
            case("the clip can't load: fireworks still come at midnight", lost)
            def nogl():
                g = page(browser=plain); assert g.evaluate("!document.createElement('canvas').getContext('webgl')"), "WebGL is still on"; g.click(clip); g.click("#try"); until(g, done, 25000); g.wait_for_selector("#gifts.in", timeout=60000); assert not g.errors, g.errors; g.context.close()
            case("no WebGL: the ending still works", nogl)
            def calm():
                g = page(reduced_motion="reduce"); g.click(clip); g.click("#try"); until(g, done, 25000); g.wait_for_selector("#gifts.in", timeout=9000); assert not g.errors, g.errors; g.context.close()
            case("less motion: still picture, words straight away", calm)
            def nopic():
                g = page(); g.route("**/castle/*.webp", lambda r: r.abort()); g.click(clip); g.click("#try"); until(g, done, 25000); g.wait_for_selector("#gifts.in", timeout=60000); assert not g.errors, g.errors; g.context.close()
            case("the castle can't load: greeting still comes", nopic)
            def eager():
                g = page(); g.route("**/clips/*.mp4", lambda r: (__import__("time").sleep(3), r.continue_())); assert "Still loading" in g.evaluate("(() => { document.querySelector('.clip').click(); document.getElementById('try').click(); return document.getElementById('tip').textContent; })()"); until(g, done, 40000); assert not g.errors, g.errors; g.context.close()
            case("slow internet: a rehearsal tapped too early still starts", eager)
            def flip():
                g = page(); g.click(clip); g.click("#back"); g.click(slow); g.click("#back"); g.click(clip); g.wait_for_timeout(1500); assert g.evaluate("document.querySelectorAll('#frame video').length") == 1; g.keyboard.press("Escape"); assert g.is_hidden("#theatre"); assert not g.errors, g.errors; g.context.close()
            case("changing scenes quickly leaves one video, Escape closes", flip)
            def odd():
                g = page(); g.goto(base + "/new-year?scene=<script>alert(1)</script>&from=%22%3E%3Cimg%20src=x%3E"); assert g.evaluate("document.querySelectorAll('img[src=x]').length") == 0; g.goto(base + "/new-year?scene=ROCKY"); assert g.evaluate("[document.activeElement.id, document.getElementById('sname').textContent].join()") == "sgo,Rocky"; assert not g.errors, g.errors; g.context.close()
            case("nasty links do nothing, shared links work in any capitals", odd)
            def small(w):
                g = page(); g.set_viewport_size({"width": w, "height": 568})
                for u in ("/", "/new-year", "/new-year/add", "/admin"): g.goto(base + u); assert g.evaluate("document.documentElement.scrollWidth") <= w, u + " is too wide"
                g.context.close()
            case("tiny phone, 320 wide", lambda: small(320)); case("very wide screen", lambda: small(2560))
            def down():
                g = page(); g.goto(base + "/"); g.route("**/api/join", lambda r: r.abort()); g.evaluate("document.getElementById('fall').style.display = 'none'"); g.fill("#email", "a@b.co"); g.check('input[value="Working"]', force=True); g.click("#go"); until(g, "document.getElementById('f1').innerText.includes(\"didn't save\")", 8000); assert g.input_value("#email") == "a@b.co"; g.context.close()
            case("internet drops while signing up: says so, keeps what you typed", down)
            def nostore():
                g = page(); g.add_init_script("Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } })"); g.goto(base + "/new-year"); g.click(clip); assert g.is_visible("#theatre"); assert not g.errors, g.errors; g.context.close()
            case("private window with storage blocked", nostore)
            def memory():
                g = page("2026-12-31T23:59:50"); g.click(clip); g.wait_for_timeout(1200); g.evaluate("document.getElementById('boom').getContext('webgl').getExtension('WEBGL_lose_context').loseContext()"); until(g, done, 25000); g.wait_for_timeout(3500); assert "tv.jpg" in g.evaluate("getComputedStyle(document.getElementById('finale')).backgroundImage"), "no castle"; assert not g.errors, g.errors; g.context.close()
            case("the phone cleared its graphics memory: a castle still comes", memory)
            def awake():
                g = page(); g.add_init_script("""window.locks = []; Object.defineProperty(navigator, 'wakeLock', { value: { request: async () => { const l = { released: false, release: async () => { l.released = true; } }; locks.push(l); return l; } } }); window.away = h => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); if (h) locks.at(-1).released = true; document.dispatchEvent(new Event('visibilitychange')); };"""); g.goto(base + "/new-year"); g.click(clip); g.wait_for_timeout(500); g.evaluate("away(true)"); g.wait_for_timeout(200); g.evaluate("away(false)"); g.wait_for_timeout(500); assert g.evaluate("locks.length === 2 && !locks[1].released"), "the screen can fall asleep"; assert not g.errors, g.errors; g.context.close()
            case("coming back from another app: the screen stays awake again", awake)
    finally: server.send_signal(signal.SIGTERM)
    print("Everything works" if not bad else f"{len(bad)} to fix"); sys.exit(bool(bad))
if __name__ == "__main__":
    main()
