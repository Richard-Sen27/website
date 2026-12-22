import type { Metadata } from "next";
import Link from "next/link";
import { getCopy } from "copy-ink/server";

import Attire from "@/components/home/Attire";
import CardScene, { Greeting } from "@/components/home/HomeScene";
import JsonLd from "@/components/JsonLd";
import Reveal from "@/components/motion/Reveal";
import { Divider } from "@/components/ui/Flourish";
import Paragraphs from "@/components/ui/Paragraphs";
import Framed from "@/components/wall/Framed";
import { cardDetails } from "@/lib/card";
import { getGlobal } from "@/lib/content";
import { websiteSchema } from "@/lib/jsonld";
import { person } from "@/lib/person";
import { getPieces } from "@/lib/pieces";
import { metadataForScope } from "@/lib/seo";

/** The three pictures on the home page, and how wide each hangs, in vw. */
const TRIO: [slug: string, width: number][] = [
  ["navigai-tor", 30],
  ["copy-ink", 15],
  ["volkstanzverband-burgenland", 14],
];

export function generateMetadata(): Promise<Metadata> {
  return metadataForScope("", "/");
}

export default async function HomePage() {
  const [copy, global, pieces, schema] = await Promise.all([
    getCopy({ scope: "" }),
    getGlobal(),
    getPieces(),
    person(),
  ]);
  const [first, ...rest] = global.get("siteName").split(" ");

  return (
    <>
      <JsonLd schema={schema} />
      <JsonLd schema={websiteSchema(global.get("tagline"))} />

      <section id="hello" className="hello">
        <Greeting />
        <h1>
          <span>{first}</span> <span>{rest.join(" ")}</span>
        </h1>
        <p className="lead">{copy.get("hero.lead")}</p>
        <Attire label={copy.get("hero.change")} />
      </section>

      <section id="about" className="beside after-host md:min-h-[150vh]" data-side="right">
        <Reveal>
          <h2 className="mb-7">{copy.get("about.heading")}</h2>
          <div className="space-y-5">
            <Paragraphs text={copy.get("about.body")} />
          </div>
          <Divider className="my-9" />
          <p>{copy.get("about.path")}</p>
          <p className="mt-8">
            <Link href="/about" className="pen">
              {copy.get("about.cta")}
            </Link>
          </p>
        </Reveal>
      </section>

      <section id="glimpse" className="glimpse">
        <Reveal className="max-w-[30rem]">
          <h2 className="mb-7">{copy.get("work.heading")}</h2>
          <p>{copy.get("work.body")}</p>
          <p className="mt-5">
            <Link href="/projects" className="pen">
              {copy.get("work.cta")}
            </Link>
          </p>
        </Reveal>
        <div className="trio">
          {TRIO.map(([slug, width]) => {
            const piece = pieces.find((candidate) => candidate.id === slug);
            return piece ? (
              <Link
                key={slug}
                href={piece.href}
                aria-label={piece.title}
                className="lifts"
                style={{ width: `clamp(${width * 5}px, ${width}vw, ${width * 18}px)` }}
              >
                <Framed piece={piece} alt={`Painting for ${piece.title}`} />
              </Link>
            ) : null;
          })}
        </div>
      </section>

      <CardScene
        details={await cardDetails()}
        copy={{
          heading: copy.get("card.heading"),
          body: copy.get("card.body"),
          turn: copy.get("card.turn"),
          save: copy.get("card.save"),
        }}
      />
    </>
  );
}
