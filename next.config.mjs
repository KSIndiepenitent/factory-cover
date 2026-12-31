/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Next.js 15 streams generateMetadata into <body> for browsers and Googlebot.
  // Matching every user agent waits for metadata so title, canonical, description,
  // and Open Graph tags render inside <head> in the raw HTML.
  htmlLimitedBots: /.*/,
  outputFileTracingIncludes: {
    "/*": ["./data/generated/**/*", "./config/**/*"],
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "factory-cover.vercel.app" }],
        destination: "https://getfactorycover.com/:path*",
        statusCode: 308,
      },
    ];
  },
  async rewrites() {
    const key = (process.env.INDEXNOW_KEY || "").trim();
    if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) return [];
    return [
      {
        source: `/${key}.txt`,
        destination: "/indexnow-key.txt",
      },
    ];
  },
};

export default nextConfig;
