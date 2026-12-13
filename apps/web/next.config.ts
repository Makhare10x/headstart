import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  // The workspace packages ship TypeScript source, so Next.js compiles them.
  transpilePackages: ['@headstart/engine', '@headstart/terminal', '@headstart/levels'],
  reactStrictMode: true,
};

export default createNextIntlPlugin('./i18n/request.ts')(nextConfig);
