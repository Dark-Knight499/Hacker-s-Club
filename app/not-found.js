export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeContent: "center", textAlign: "center", padding: 24, background: "#d4ff3a", color: "#0a1033", fontFamily: '"Mona Sans Variable",system-ui,sans-serif' }}>
      <h1 style={{ margin: 0, fontWeight: 900, fontStretch: "125%", letterSpacing: "-.045em", lineHeight: 1, fontSize: "clamp(38px,8vw,110px)" }}>You went past the edge.</h1>
      <p style={{ fontSize: 20 }}>Nothing here. <a href="/" style={{ color: "inherit", fontWeight: 600 }}>Back to Hackers Club</a></p>
    </main>
  );
}
