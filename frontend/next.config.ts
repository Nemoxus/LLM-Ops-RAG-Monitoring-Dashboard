import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Proxy API calls to FastAPI backend in development
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"}/api/:path*`,
      },
    ];
  },
  // Allow Plotly.js to be imported
  transpilePackages: [],
  // Suppress hydration warnings from Framer Motion
  reactStrictMode: true,
  // Optimize images if any
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
