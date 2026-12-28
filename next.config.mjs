/** @type {import("next").NextConfig} */
export default {
  poweredByHeader: false,
  async redirects() { return [{ source: "/new-year/fortune", destination: "/new-year", permanent: false }]; },
  async headers() {
    return [{ source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }, { key: "Cache-Control", value: "no-store" }, { key: "X-Frame-Options", value: "DENY" }] }];
  },
};
