import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost",
        port: "3001",
        pathname: "/api/proxy/**",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
    unoptimized: true,
  },
  // Allow cross-origin requests from local network
  allowedDevOrigins: ["192.168.9.111", "192.168.9.111:3000"],
};

export default nextConfig;
