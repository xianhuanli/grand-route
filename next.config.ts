import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // ⚠️ 危险：允许生产构建即使有类型错误也能成功完成
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
