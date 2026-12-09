import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  allowedDevOrigins: ["*.app.github.dev", "localhost:3000"],
  
  // 1. إبقاء الحزم خارج حزمة Webpack (ضروري لـ Vercel)
  serverExternalPackages: ['@sparticuz/chromium', 'playwright-core'],

  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "*.app.github.dev",
        "*.github.dev",
        "*.githubpreview.dev",
      ],
      bodySizeLimit: "10mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "iylussirkqhvdosmougb.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  
  // 2. إجبار Vercel على تضمين كل الملفات المطلوبة
  outputFileTracingIncludes: {
    '/api/admin/sync/fetch': [
      './node_modules/@sparticuz/chromium/**/*',
      './node_modules/playwright-core/**/*',
    ],
  },
  
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://heyzine.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://iylussirkqhvdosmougb.supabase.co https://images.unsplash.com https://cdn.heyzine.com; connect-src 'self' https://iylussirkqhvdosmougb.supabase.co wss://iylussirkqhvdosmougb.supabase.co https://challenges.cloudflare.com; frame-src 'self' https://challenges.cloudflare.com https://heyzine.com;",
          },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
