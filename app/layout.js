export const metadata = { title: "Hackers Club" };
export default function Layout({ children }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/mona-sans@5.3.1/wdth.css" /></head>
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
