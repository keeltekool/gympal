import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AVIF where the browser takes it, else WebP (Lighthouse at the Spec update 5 Finish: the gym photos' delivery)
  images: { formats: ['image/avif', 'image/webp'] },
};

export default nextConfig;
