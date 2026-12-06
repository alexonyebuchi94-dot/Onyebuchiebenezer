import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["playwright-core", "@modelcontextprotocol/sdk"]
};

export default nextConfig;