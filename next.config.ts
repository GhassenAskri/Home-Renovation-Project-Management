import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  experimental: {
    // Invoices travel through server actions. Keep above MAX_UPLOAD_TOTAL (lib/files.ts).
    serverActions: { bodySizeLimit: "25mb" },
  },
};

export default nextConfig;
