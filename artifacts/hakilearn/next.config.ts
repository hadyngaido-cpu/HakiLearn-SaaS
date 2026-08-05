import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Prevent source map exposure in production
  productionBrowserSourceMaps: false,

  compiler: {
    // Strip console.log in production; preserve error/warn
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false,
  },

  eslint: {
    dirs: ['app', 'components', 'lib', 'domains', 'features'],
  },

  typescript: {
    tsconfigPath: './tsconfig.json',
  },
}

export default nextConfig
