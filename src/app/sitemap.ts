import type { MetadataRoute } from "next";
import { getSlugs } from "copy-ink/server";

import "~/copy-ink.setup";

import { absoluteUrl } from "@/lib/site";

/** Static routes, with the priorities that reflect how they actually rank. */
const STATIC_ROUTES: [path: string, priority: number, frequency: "monthly" | "yearly"][] =
  [
    ["/", 1, "monthly"],
    ["/about", 0.9, "monthly"],
    ["/projects", 0.8, "monthly"],
    ["/contact", 0.7, "yearly"],
    ["/imprint", 0.2, "yearly"],
    ["/privacy", 0.2, "yearly"],
  ];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projectSlugs = await getSlugs("projects");

  // No lastModified for pages without a real date: a stamp that changes on every
  // build teaches crawlers to ignore it.
  return [
    ...STATIC_ROUTES.map(([path, priority, changeFrequency]) => ({
      url: absoluteUrl(path),
      changeFrequency,
      priority,
    })),
    ...projectSlugs.map((slug) => ({
      url: absoluteUrl(`/projects/${slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
