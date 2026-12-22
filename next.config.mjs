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
};

export default nextConfig;
