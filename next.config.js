/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["mongoose"],
  },
  images: {
    // the site uses plain <img>; this shuts the /_next/image endpoint and its known Next 14 holes
    unoptimized: true,
  },
};

module.exports = nextConfig;
