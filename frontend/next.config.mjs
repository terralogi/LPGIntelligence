/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Backend GraphQL lives at :8000/graphql — rewrite avoids CORS in dev.
  async rewrites() {
    const api = process.env.NEXT_PUBLIC_GRAPHQL_URL ?? 'http://localhost:8000/graphql/';
    // Only proxy relative calls; absolute NEXT_PUBLIC_GRAPHQL_URL is used client-side.
    return [];
  },
  experimental: {
    // Keep bundle lean for low-bandwidth East African networks
    optimizePackageImports: ['lucide-react', '@apollo/client'],
  },
};

export default nextConfig;
