import type { NextConfig } from "next";

const config: NextConfig = {
  images: { qualities: [75, 85] },
  turbopack: { root: import.meta.dirname },
};
export default config;
