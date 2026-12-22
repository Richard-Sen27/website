import "server-only";

import type { Metadata } from "next";
import { getMetadata } from "copy-ink/server";

import { absoluteUrl, OG_SIZE, site } from "./site";

/**
 * Builds a page's Metadata from its `meta:` block.
 *
 * copy-ink's getMetadata() returns title and description; canonical URLs, the
 * OG image and Twitter card are layered on here so every route gets them
 * without repeating the boilerplate.
 */
export async function metadataForScope(
  scope: string,
  path: string,
  overrides: Metadata = {},
): Promise<Metadata> {
  const meta = await getMetadata({ scope });
  const title = meta.title ?? site.name;
  const description = meta.description ?? "";
  const url = absoluteUrl(path);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: site.name,
      locale: site.locale,
      url,
      title: meta.openGraph?.title ?? title,
      description: meta.openGraph?.description ?? description,
      // Next only fills this in for the segment the opengraph-image file is in,
      // which is the home page. Every other page has to point at it.
      ...(path === "/" ? {} : { images: [{ url: absoluteUrl("/opengraph-image"), ...OG_SIZE }] }),
    },
    twitter: {
      card: "summary_large_image",
      creator: site.twitter,
      title,
      description,
    },
    ...overrides,
  };
}
