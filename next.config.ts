import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',
  basePath: '/pokemon-box-tracker',
  assetPrefix: '/pokemon-box-tracker/',
  images: {
    unoptimized: true,
  },
  trailingSlash: true,
};

export default nextConfig;
