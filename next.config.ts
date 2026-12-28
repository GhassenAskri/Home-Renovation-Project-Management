import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  // Do not write an AGENTS.md into the repository when the development server starts.
  agentRules: false,
  experimental: {
    // Invoices travel through server actions. Keep above MAX_UPLOAD_TOTAL (lib/files.ts).
    serverActions: { bodySizeLimit: "25mb" },
  },
};

export default nextConfig;
