"""Sends a scene like a visitor, approves it like an admin, in a real browser. Builds the site first, because the page's security rules name the bucket."""
import os, pathlib, signal, subprocess, time
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
CLIP = str(next((ROOT / "public" / "clips").glob("Yeh*.mp4")))
SHOTS = os.environ.get("SHOTS")

def until(g, js, timeout=60):
    end = time.monotonic() + timeout
    while not g.evaluate(js):
        assert time.monotonic() < end, "Timed out: " + js
        g.wait_for_timeout(80)

def shot(g, name, full=True):
    if SHOTS: g.screenshot(path=f"{SHOTS}/{name}.png", full_page=full)

def run(base):
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]); errors = []
        def person(w, h):
            g = b.new_context(viewport={"width": w, "height": h}).new_page(); g.add_init_script("try { sessionStorage.setItem('opened', 1) } catch {}")
            g.on("pageerror", lambda e: errors.append(str(e))); g.on("console", lambda m: errors.append(m.text) if "Security Policy" in m.text or "CORS" in m.text else None); return g
        def fits(g): assert g.evaluate("document.documentElement.scrollWidth - innerWidth") <= 0, "wider than the screen"

        # Off: the page still offers the GitHub way
        g = person(390, 844); g.goto(base + "/new-year/add"); g.wait_for_timeout(500); assert g.inner_text("#save") != "Send my scene" or not g.is_visible("#save")

        # The admin turns it on
        a = person(1280, 800); a.goto(base + "/admin/scenes"); assert a.url.endswith("/admin"), "needs the login"
        a.fill("#password", "a-test-password"); a.click("button"); a.wait_for_selector("text=Who's in"); a.click("text=Scenes to approve"); a.wait_for_selector("text=Uploads are off"); a.click("text=Turn on"); a.wait_for_selector("text=Uploads are on"); print("switch: ok")

        # A visitor sends one, on a phone. The first try loses the connection.
        g.reload(); g.set_input_files("#file", CLIP); until(g, "document.getElementById('v').readyState > 1"); assert g.inner_text("#save") == "Send my scene"
        g.evaluate("document.getElementById('v').currentTime = 3"); g.wait_for_timeout(700); g.click("#hit"); g.fill("#film", "Wake Up Sid"); g.fill("#scene", "Rain on the balcony"); g.fill("#by", "Asha")
        g.route("**/uploads/**", lambda r: r.abort()); g.click("#save"); until(g, "document.getElementById('note').textContent.includes(\"didn't get through\")"); assert g.input_value("#film") == "Wake Up Sid"; g.unroute("**/uploads/**")
        shot(g, "add"); g.click("#save"); g.wait_for_selector("#sent:not([hidden])"); fits(g); shot(g, "sent", False)
        g.click("#more"); assert g.is_visible("#drop"); g.set_input_files("#file", CLIP); until(g, "document.getElementById('v').readyState > 1"); g.evaluate("document.getElementById('v').currentTime = 2"); g.wait_for_timeout(500); g.click("#hit"); g.fill("#scene", "Again"); g.click("#save"); until(g, "document.getElementById('note').textContent.includes('already have')"); print("sending, a lost connection, a repeat: ok")

        # The admin watches, rehearses, fixes the name, approves
        a.reload(); a.wait_for_selector(".one"); until(a, "document.querySelector('.one video').readyState > 1"); shot(a, "waiting")
        a.click("text=Rehearse"); a.wait_for_timeout(1500); assert a.evaluate("document.querySelector('.one video').currentTime") > .5; assert a.is_visible(".frame span"); a.wait_for_selector(".frame span", state="detached", timeout=9000)
        a.fill('.one [name=scene]', "Rain, at last"); a.click(".one >> text=Approve"); a.wait_for_selector(".shelf article", timeout=60000); assert "Rain, at last" in a.inner_text(".shelf"); assert a.evaluate("document.querySelector('.shelf video').poster !== ''"); a.wait_for_timeout(500); shot(a, "ready")
        m = a.context.new_page(); m.set_viewport_size({"width": 390, "height": 844}); m.goto(base + "/admin/scenes"); m.wait_for_selector(".shelf"); fits(m); shot(m, "admin-phone"); m.close()
        a.click("text=Publish 1 scene"); a.wait_for_selector("text=Sent. Vercel"); a.reload(); a.wait_for_selector("td:has-text('Live')"); print("watch, fix, approve, publish: ok")

        # Declining asks once more
        g.fill("#scene", "x"); a.goto(base + "/admin/scenes"); a.click("text=Take down"); a.click("text=Really take it down?"); a.wait_for_selector("td:has-text('Taken down')"); print("take down: ok")

        # A page that's already open finds new scenes, but never during someone's countdown
        n = person(1280, 800); n.goto(base + "/new-year"); have = n.evaluate("CLIPS.length"); new = n.evaluate("JSON.stringify([...CLIPS, { ...CLIPS[0], id: 'new-one', film: 'New One' }])")
        n.route("**/api/clips", lambda r: r.fulfill(body=new, content_type="application/json")); look = "(() => { const t = Date.now; Date.now = () => t() + 6e4; document.dispatchEvent(new Event('visibilitychange')); setTimeout(() => Date.now = t, 0); })()"
        n.click(".clip"); n.evaluate(look); n.wait_for_timeout(800); assert n.locator(".clip[data-id]").count() == have, "nothing moves while a scene is open"
        n.click("#back"); until(n, "document.querySelectorAll('.clip[data-id]').length === %d" % (have + 1)); n.route("**/api/clips", lambda r: r.abort()); n.evaluate(look.replace("6e4", "2e5")); n.wait_for_timeout(400); assert n.locator(".clip[data-id]").count() == have + 1; print("live list: ok")
        assert not errors, errors
        b.close()

env = {**os.environ, "UPLOADS_ENDPOINT": "http://127.0.0.1:4568", "UPLOADS_KEY": "testkey", "UPLOADS_SECRET": "testsecret123"}
subprocess.run(["npm", "run", "build"], cwd=ROOT, env=env, check=True, stdout=subprocess.DEVNULL, shell=os.name == "nt")
server = subprocess.Popen(["node", "tests/server.mjs", "serve", "uploads"], cwd=ROOT, env=env, stdout=subprocess.PIPE, text=True)
try: run(next(l.split()[1] for l in server.stdout if l.startswith("READY"))); print("Uploads in the browser: all good")
finally: server.send_signal(signal.SIGTERM)
