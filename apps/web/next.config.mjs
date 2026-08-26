/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  poweredByHeader: false,
  // node:sqlite is built-in to Node 22+; keep server-only packages external.
  serverExternalPackages: [],
  webpack: (config) => {
    // Avoid bundling node built-ins that we deliberately use at runtime.
    config.externals = config.externals || [];
    return config;
  },
};

export default nextConfig;
