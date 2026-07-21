import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: 'uxtnwlolwbcrvybzysrd.supabase.co' },
    ],
  },
}

export default nextConfig
