// "npm run dev" needs this for its error messages. The live site never gets it.
const DEV = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";

/** @type {import("next").NextConfig} */
export default {
  poweredByHeader: false,
  async redirects() { return [{ source: "/new-year/fortune", destination: "/new-year", permanent: false }]; },
  async headers() {
    const common = [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "DENY" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }];
    return [{ source: "/:path*", headers: common },
      { source: "/clips/:path*", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; media-src 'self'; style-src 'unsafe-inline'; sandbox" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }, { key: "Cache-Control", value: "no-store" }, { key: "Content-Security-Policy", value: `default-src 'self'; script-src 'self' 'unsafe-inline'${DEV}; style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; font-src 'self' https://cdn.jsdelivr.net; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'` }] }];
  },
};
