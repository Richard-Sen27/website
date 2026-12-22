import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import JsonLd from "@/components/JsonLd";
import MdxContent from "@/components/MdxContent";
import Quiet from "@/components/stage/Quiet";
import { blogPostingSchema, breadcrumbSchema } from "@/lib/jsonld";
import { formatDate, getPost, getPostSlugs } from "@/lib/posts";
import { absoluteUrl } from "@/lib/site";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await getPostSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};

  const url = absoluteUrl(`/blog/${slug}`);

  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function PostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <>
      <JsonLd schema={blogPostingSchema(post)} />
      <JsonLd
        schema={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${slug}` },
        ])}
      />

      <article className="container-prose">
        <Quiet />
        <Link href="/blog" className="pen">
          All notes
        </Link>
        <p className="note mt-10">
          <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.readingMinutes} min read
        </p>
        <h1 className="mt-2">{post.title}</h1>
        <p className="mt-5 text-ink-muted">{post.description}</p>
        <div className="prose-ink mt-12">
          <MdxContent source={post.body} />
        </div>
        {post.tags?.length ? (
          <p className="note mt-12">{post.tags.join(", ")}</p>
        ) : null}
      </article>
    </>
  );
}
