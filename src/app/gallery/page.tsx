import type { Metadata } from "next";
import { getCopy } from "copy-ink/server";

import JsonLd from "@/components/JsonLd";
import { breadcrumbSchema } from "@/lib/jsonld";
import { metadataForScope } from "@/lib/seo";

const SCOPE = "gallery";

export function generateMetadata(): Promise<Metadata> {
  return metadataForScope(SCOPE, "/gallery");
}

/** The wall itself is in the layout. This is what it is, said in words. */
export default async function GalleryPage() {
  const copy = await getCopy({ scope: SCOPE });

  return (
    <>
      <JsonLd
        schema={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/gallery" },
        ])}
      />
      <div className="sr-only">
        <h1>{copy.get("hero.headline")}</h1>
        <p>{copy.get("hero.intro")}</p>
      </div>
    </>
  );
}
