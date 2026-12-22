import type { Metadata } from "next";
import Link from "next/link";
import { Copy } from "copy-ink";

import CardScene, { Greeting } from "@/components/home/HomeScene";
import JsonLd from "@/components/JsonLd";
import Reveal from "@/components/motion/Reveal";
import { Divider } from "@/components/ui/Flourish";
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
  const [global, pieces, schema] = await Promise.all([
    getGlobal(),
    getPieces(),
    person(),
  ]);
  const [first, ...rest] = global.get("siteName").split(" ");

  return (
    <Copy.Page scope="">
      <JsonLd schema={schema} />
      <JsonLd schema={websiteSchema(global.get("tagline"))} />

      <section id="hello" className="hello">
        <Greeting />
        <h1>
          <span>
            <Copy field="siteName" scope="_global" format={() => first} />
          </span>{" "}
          <span>
            <Copy field="siteName" scope="_global" format={() => rest.join(" ")} />
          </span>
        </h1>
        <p className="lead"><Copy field="hero.lead" /></p>
      </section>

      <section id="about" className="beside after-host md:min-h-[150vh]" data-side="right">
        <Reveal>
          <h2 className="mb-7"><Copy field="about.heading" /></h2>
          <div className="space-y-5">
            <Copy.Rich field="about.body" />
          </div>
          <Divider className="my-9" />
          <p><Copy field="about.path" /></p>
          <p className="mt-8">
            <Link href="/about" className="pen">
              <Copy field="about.cta" />
            </Link>
          </p>
        </Reveal>
      </section>

      <section id="glimpse" className="glimpse">
        <Reveal className="max-w-[30rem]">
          <h2 className="mb-7"><Copy field="work.heading" /></h2>
          <p><Copy field="work.body" /></p>
          <p className="mt-5">
            <Link href="/gallery" className="pen">
              <Copy field="work.cta" />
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
          heading: <Copy field="card.heading" scope="" />,
          body: <Copy field="card.body" scope="" />,
          turn: <Copy field="card.turn" scope="" />,
          save: <Copy field="card.save" scope="" />,
        }}
      />
    </Copy.Page>
  );
}
