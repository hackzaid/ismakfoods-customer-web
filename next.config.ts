import type { NextConfig } from "next";

const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_ORIGIN ?? "https://api.ismakfoods.com");

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  output: "standalone",
  reactStrictMode: true,
  turbopack: {
    root: process.cwd()
  },
  images: {
    // Menu photos come from the API's storage proxy as 1200px originals; resize and re-encode them per screen.
    remotePatterns: [
      { protocol: apiOrigin.protocol.replace(":", "") as "http" | "https", hostname: apiOrigin.hostname, pathname: "/storage-proxy.php" }
    ],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [384, 640, 828, 1080, 1280, 1920],
    imageSizes: [64, 96, 128, 192, 256, 320],
    minimumCacheTTL: 60 * 60 * 24 * 7
  }
};

export default nextConfig;
