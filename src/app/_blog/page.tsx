import type { Metadata } from "next";
import { getCopy } from "copy-ink/server";

import JsonLd from "@/components/JsonLd";
import PostCard from "@/components/PostCard";
import Quiet from "@/components/stage/Quiet";
import { breadcrumbSchema } from "@/lib/jsonld";
import { getPosts } from "@/lib/posts";
import { metadataForScope } from "@/lib/seo";

const SCOPE = "blog";

export function generateMetadata(): Promise<Metadata> {
  return metadataForScope(SCOPE, "/blog");
}

export default async function BlogPage() {
  const [copy, posts] = await Promise.all([
    getCopy({ scope: SCOPE }),
    getPosts(),
  ]);

  return (
    <>
      <JsonLd
        schema={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />

      <div className="container-prose">
        <Quiet />
        <h1>{copy.get("hero.headline")}</h1>
        <p className="mt-5">{copy.get("hero.intro")}</p>
        <p className="mt-5">
          <a href={copy.get("subscribe.href")} className="pen">
            {copy.get("subscribe.label")}
          </a>
        </p>

        <div className="mt-14 space-y-10">
          {posts.length ? (
            posts.map((post) => <PostCard key={post.slug} post={post} />)
          ) : (
            <p className="py-12 text-ink-muted">{copy.get("emptyState")}</p>
          )}
        </div>
      </div>
    </>
  );
}
