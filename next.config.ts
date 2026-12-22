import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // السماح لرابط Cloud Shell بالوصول إلى موارد التطوير
  allowedDevOrigins: [
    "*.app.github.dev",
    "localhost:3000",
    "*.cloudshell.dev",
    "3000-cs-722274554139-default.cs-europe-west1-xedi.cloudshell.dev",
  ],
  experimental: {
    serverActions: {
      allowedOrigins: [
        "localhost:3000",
        "*.app.github.dev",
        "*.github.dev",
        "*.githubpreview.dev",
        "*.cloudshell.dev",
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
      {
        protocol: "https",
        hostname: "ultimatedz.com",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/serumvitac",
        destination: "/serumvitac.html",
      },
      {
        source: "/serum-vita-c",
        destination: "/serumvitac.html",
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/serumvitac.html",
        destination: "/serumvitac",
        permanent: true,
      },
    ];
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
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://heyzine.com https://connect.facebook.net https://analytics.tiktok.com https://www.googletagmanager.com https://www.googleadservices.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https: https://iylussirkqhvdosmougb.supabase.co https://images.unsplash.com https://cdn.heyzine.com https://www.facebook.com https://ultimatedz.com; connect-src 'self' https://iylussirkqhvdosmougb.supabase.co wss://iylussirkqhvdosmougb.supabase.co https://challenges.cloudflare.com https://www.facebook.com https://analytics.tiktok.com https://www.googletagmanager.com https://www.googleadservices.com; frame-src 'self' https://challenges.cloudflare.com https://heyzine.com https://www.facebook.com;",
          },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;