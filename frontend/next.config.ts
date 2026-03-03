import type { NextConfig } from "next";
import createNextIntlPlugin from 'next-intl/plugin';

const privateApiBase = (process.env.NEXT_PRIVATE_API_URL || 'http://127.0.0.1:8000/api/v1')
  .replace(/\/+$/, '');

const nextConfig: NextConfig = {
  // Proxy API requests (BFF Architecture)
  async rewrites() {
    return [
      // Ensure trailing slash for /api/v1 routes (Django expects it)
      {
        source: "/api/v1/:path*/",
        destination: `${privateApiBase}/:path*/`,
      },
      {
        source: "/api/v1/:path*",
        destination: `${privateApiBase}/:path*/`,
      },

      // Ensure trailing slash for /api routes (Django expects it)
      {
        source: "/api/:path*/",
        destination: `${privateApiBase}/:path*/`,
      },
      {
        source: "/api/:path*",
        destination: `${privateApiBase}/:path*/`,
      },

    ];
  },

  // ✅ DOCKER OPTIMIZATION: Enable standalone output
  output: 'standalone',

  // Allow cross-origin requests in development
  allowedDevOrigins: ['192.168.1.22'],

  // Performance optimizations
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },

  // Enable compression
  compress: true,

  // Optimize images
  images: {
    // Allow remote optimized images
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'flagcdn.com',
      },
    ],

    // 🚨 REMOVE these (they break optimizer)
    // contentSecurityPolicy ❌
    // dangerouslyAllowSVG ❌
  },


  // Optimize bundle size
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Enable static optimization
  poweredByHeader: false,

  // Optimize headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
        ],
      },
      {
        source: '/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
