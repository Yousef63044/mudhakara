/** @type {import('next').NextConfig} */
const nextConfig = {
  // PGlite ships WebAssembly + a filesystem layer, and pg opens raw sockets.
  // Both must stay outside the bundler and load from node_modules at runtime.
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  poweredByHeader: false,
  reactStrictMode: true,
};
export default nextConfig;
