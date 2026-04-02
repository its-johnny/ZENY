/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@zeny/ui', '@zeny/api-client', '@zeny/types'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.amazonaws.com' },
      { protocol: 'https', hostname: '**.cloudfront.net' },
    ],
  },
};

module.exports = nextConfig;
