import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["better-sqlite3"],
  // This and agentUpgrade: do not write an AGENTS.md into the repository in development.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
    // Invoices travel through server actions. Keep above MAX_UPLOAD_TOTAL (lib/files.ts).
    serverActions: { bodySizeLimit: "25mb" },
  },
};

export default nextConfig;
