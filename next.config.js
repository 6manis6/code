/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["mongoose"],
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
    // keeps these out of Google
    ...["/admin/:path*", "/cart", "/account", "/unsubscribe"].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex" }],
    })),
  ],
  images: {
    // the site uses plain <img>; this shuts the /_next/image endpoint and its known Next 14 holes
    unoptimized: true,
  },
};

module.exports = nextConfig;
