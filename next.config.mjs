/** @type {import('next').NextConfig} */
// Next.js 14 configuration for CloudWise.
// Kept stateless with no local filesystem dependencies so it deploys cleanly on Vercel.
const nextConfig = {
  reactStrictMode: true,
  /**
   * Rewrites `/health` -> `/api/health` so health checks work on both paths.
   */
  async rewrites() {
    return [
      {
        source: "/health",
        destination: "/api/health",
      },
    ];
  },
};

export default nextConfig;
