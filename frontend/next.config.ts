import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */


  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        // port: '', // Optional
        // pathname: '/your-cloud-name/**', // Optional, more specific path
      },
      // Add other allowed domains here if needed
      {
        protocol: 'https',
        hostname: 'www.earth.com', // Domain from the logo src
        port: '', // Usually empty
        pathname: '/assets/_next/image/**', // Path prefix from the logo src
      },
    ],
  },


};

export default nextConfig;
