import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin/",
        "/api/",
        "/account/",
        "/login",
      ],
    },
    sitemap: "https://rihana-iota.vercel.app/sitemap.xml",
  };
}
