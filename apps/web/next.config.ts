import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The workspace packages ship TypeScript source, so Next.js compiles them.
  transpilePackages: ['@headstart/engine', '@headstart/terminal', '@headstart/levels'],
  reactStrictMode: true,
};

export default nextConfig;
