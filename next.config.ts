import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    /*
      Set by `next upgrade --agent=security` on the 16.4.0 → 16.4.6 update.
      It records that this app's last agent-run upgrade was a security one, so
      the CLI stops interrupting builds with the advisory notice it was raising
      on every `next build`.
    */
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Blog featured images stay on the WordPress install, which is still the
    // CMS. Without this next/image refuses the host and the blog throws.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "techbuzz.com.pk",
        pathname: "/wp-content/uploads/**",
      },
    ],
  },
  async redirects() {
    return [
      // Keep the old techbuzz.com.pk/pricings URL working.
      { source: "/pricings", destination: "/pricing", permanent: true },
      { source: "/pricings/", destination: "/pricing", permanent: true },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
