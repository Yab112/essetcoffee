import type { MetadataRoute } from "next";
import { SITE_URL } from "@eset/shared/i18n/paths";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/feedback", "/menu"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
