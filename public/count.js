// Counts how pages are used, never who used them: no name, no id, no cookie, nothing typed.
// Sends: roughly how long the page was looked at, how far it was scrolled, phone or computer, and whether a form was started.
{
  const page = document.currentScript.dataset.page, t0 = performance.now(); let seen = 0, since = document.hidden ? 0 : t0, deep = 0, sent = false;
  if (!navigator.globalPrivacyControl) {
    const send = (kind, detail) => navigator.sendBeacon && navigator.sendBeacon("/api/event", new Blob([JSON.stringify({ kind, scene: page, detail })], { type: "application/json" }));
    const look = () => deep = Math.max(deep, (scrollY + innerHeight) / document.documentElement.scrollHeight);
    addEventListener("scroll", look, { passive: true }); addEventListener("load", look);
    const bye = () => {
      if (sent) return; const s = (seen + (since ? performance.now() - since : 0)) / 1000; if (s < 1) return; sent = true;
      send("stay", s < 10 ? "Under 10 seconds" : s < 30 ? "10 to 30 seconds" : s < 60 ? "30 to 60 seconds" : s < 180 ? "1 to 3 minutes" : s < 600 ? "3 to 10 minutes" : "Over 10 minutes");
      send("depth", deep > .95 ? "All the way down" : deep > .7 ? "Most of it" : deep > .4 ? "About half" : "Only the top");
      send("device", matchMedia("(pointer:coarse)").matches ? "Phone or tablet" : "Computer");
    };
    document.addEventListener("visibilitychange", () => { if (document.hidden) { if (since) seen += performance.now() - since; since = 0; } else since = performance.now(); });
    addEventListener("pagehide", bye);
    const begun = new Set(); addEventListener("input", e => { const f = e.target.closest("form"), name = f && (f.dataset.from || f.id); if (name && !begun.has(name)) { begun.add(name); send("form", name); } });
  }
}
