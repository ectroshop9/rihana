import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  allowedDevOrigins: ["*.app.github.dev", "localhost:3000"],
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
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // 1. منع تضمين الموقع في iframe (ضد Clickjacking)
          { key: "X-Frame-Options", value: "DENY" },
          // 2. منع المتصفح من تخمين نوع المحتوى (ضد MIME Sniffing)
          { key: "X-Content-Type-Options", value: "nosniff" },
          // 3. التحكم في معلومات المُحيل (Referrer Policy)
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // 4. سياسة الأمان للمحتوى (CSP) - تمنع تحميل سكربتات من مواقع غير موثوقة
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://iylussirkqhvdosmougb.supabase.co https://images.unsplash.com; connect-src 'self' https://iylussirkqhvdosmougb.supabase.co;",
          },
          // 5. سياسة الأذونات (Permissions Policy) - تعطيل الميزات غير المستخدمة
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
