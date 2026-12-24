import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

// Nothing is blocked: Google must open cart, account and admin to see their noindex (next.config.js).
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: new URL("/sitemap.xml", SITE_URL).href };
}
