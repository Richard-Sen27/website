import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Copy } from "copy-ink";
import { getItem, getSlugs } from "copy-ink/server";

import JsonLd from "@/components/JsonLd";
import Reveal from "@/components/motion/Reveal";
import { field, stringList } from "@/lib/content";
import { breadcrumbSchema, creativeWorkSchema } from "@/lib/jsonld";
import { getPieces, projectMeta } from "@/lib/pieces";
import { absoluteUrl } from "@/lib/site";

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  return (await getSlugs("projects")).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getItem("projects", slug);
  if (!project) return {};

  const title = field(project, "title");
  const description = field(project, "summary");
  const url = absoluteUrl(`/projects/${slug}`);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url },
    twitter: { card: "summary_large_image", title, description },
  };
}

const SECTIONS = [
  { field: "problem", heading: "The problem" },
  { field: "approach", heading: "The approach" },
  { field: "outcome", heading: "The outcome" },
] as const;

export default async function ProjectPage({ params }: { params: Params }) {
  const { slug } = await params;
  const project = await getItem("projects", slug);
  if (!project) notFound();

  const others = (await getPieces()).filter((piece) => piece.kind === "project");
  const next = others[(others.findIndex((piece) => piece.id === slug) + 1) % others.length];

  const tags = stringList(project, "tags");
  const liveUrl = field(project, "liveUrl");
  const codeUrl = field(project, "codeUrl");
  const role = field(project, "role");
  const sections = SECTIONS.filter((section) => field(project, section.field));

  return (
    <>
      <JsonLd
        schema={creativeWorkSchema({
          name: field(project, "title"),
          description: field(project, "summary"),
          slug,
          year: field(project, "year"),
          keywords: tags,
        })}
      />
      <JsonLd
        schema={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects" },
          { name: field(project, "title"), path: `/projects/${slug}` },
        ])}
      />

      {/* Scopes the subtree to this item so <Copy.Rich> resolves against it and
          the fields stay editable in place once signed in. */}
      <Copy.Item collection="projects" item={slug}>
        <article className="casefile">
          <Reveal delay={450}>
            <h1 className="text-(length:--text-h2)">
              <Copy field="title" />
            </h1>
            <p className="note mt-2">{projectMeta(project)}</p>

            <p className="mt-7">
              <Copy field="summary" />
            </p>

            {liveUrl || codeUrl ? (
              <p className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
                {liveUrl ? <OutboundLink href={liveUrl} label="Visit it" /> : null}
                {codeUrl ? <OutboundLink href={codeUrl} label="Read the source" /> : null}
              </p>
            ) : null}

            {sections.map((section) => (
              <section key={section.field} className="mt-12">
                <h2 className="text-(length:--text-h3)">{section.heading}</h2>
                <div className="prose-ink mt-3">
                  <Copy.Rich field={section.field} />
                </div>
              </section>
            ))}

            <div className="note mt-12 space-y-1.5">
              {role ? <p>My part: {role}</p> : null}
              {tags.length ? <p>Made with: {tags.join(", ")}</p> : null}
            </div>

            {next && next.id !== slug ? (
              <Link href={next.href} className="onward" data-block>
                <span className="note">The next picture</span>
                <span className="onwardtitle">
                  {next.title} <i aria-hidden>→</i>
                </span>
              </Link>
            ) : null}

            <p className="mt-10">
              <Link href="/projects" className="pen">
                Back to the gallery
              </Link>
            </p>
          </Reveal>
        </article>
      </Copy.Item>
    </>
  );
}

function OutboundLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="pen">
      {label}
    </a>
  );
}
