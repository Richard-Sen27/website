import type { Metadata } from "next";
import Link from "next/link";
import { getCopy } from "copy-ink/server";

import JsonLd from "@/components/JsonLd";
import Reveal from "@/components/motion/Reveal";
import { AboutScene } from "@/components/stage/Scenes";
import Medal from "@/components/ui/Medal";
import Paragraphs from "@/components/ui/Paragraphs";
import Framed from "@/components/wall/Framed";
import { getGlobal, objectList, type Award, type StackEntry } from "@/lib/content";
import { breadcrumbSchema, profileSchema } from "@/lib/jsonld";
import { person } from "@/lib/person";
import { metadataForScope } from "@/lib/seo";
import { hung, PLACE_HOOKS } from "@/lib/wall";

const SCOPE = "about";

interface Entry {
  period: string;
  title: string;
  org: string;
  body: string;
  /** Id of a painting from the wall to hang beside the entry. */
  painting?: string;
}

interface Aside {
  title: string;
  body: string;
  linkLabel?: string;
  linkHref?: string;
}

export function generateMetadata(): Promise<Metadata> {
  return metadataForScope(SCOPE, "/about");
}

export default async function AboutPage() {
  const [copy, global, schema] = await Promise.all([getCopy({ scope: SCOPE }), getGlobal(), person()]);

  const pillars = objectList<{ title: string; body: string }>(copy, "pillars.items");
  const experience = objectList<Entry>(copy, "experience.items");
  const education = objectList<Entry>(copy, "education.items");
  const awards = objectList<Award>(copy, "awards.items");
  const asides = objectList<Aside>(copy, "asides.items");

  const tools = new Map<string, string[]>();
  for (const { group, name } of objectList<StackEntry>(global, "stack")) {
    tools.set(group, [...(tools.get(group) ?? []), name]);
  }

  return (
    <>
      <AboutScene />
      <JsonLd schema={profileSchema(schema)} />
      <JsonLd
        schema={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ])}
      />

      <section id="opening" className="beside after-bust" data-side="right">
        <Reveal delay={250}>
          <h1>{copy.get("hero.headline")}</h1>
          <div className="initial mt-7">
            <p>{copy.get("hero.intro")}</p>
          </div>
        </Reveal>
      </section>

      <section id="method" className="beside md:min-h-[130vh]" data-side="left">
        <Reveal>
          <h2 className="mb-7">{copy.get("bio.heading")}</h2>
          <div className="initial space-y-5">
            <Paragraphs text={copy.get("bio.body")} />
          </div>
        </Reveal>
      </section>

      <div id="record">
        <section className="folio" data-set="left">
          <Reveal>
            <h2>{copy.get("pillars.heading")}</h2>
          </Reveal>
          <div className="runin space-y-7">
            {pillars.map((pillar) => (
              <Reveal key={pillar.title}>
                <div data-block>
                <h3>{pillar.title}.</h3>
                <p>{pillar.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="folio" data-set="right">
          <Reveal>
            <h2>{copy.get("education.heading")}</h2>
          </Reveal>
          <div className="space-y-9">
            {education.map((entry) => (
              <Reveal key={entry.period + entry.org}>
                <h3>{entry.title}</h3>
                <p className="note mt-1">
                  {entry.org}, {entry.period}
                </p>
                {entry.body ? <p className="mt-3">{entry.body}</p> : null}
              </Reveal>
            ))}
          </div>
        </section>

        <section className="folio" data-set="middle">
          <Reveal>
            <h2 className="text-center">{copy.get("experience.heading")}</h2>
          </Reveal>
          <div className="journey">
            {experience.map((entry, i) => (
              <Stop key={entry.period + entry.org} entry={entry} flip={i % 2 === 1} />
            ))}
          </div>
        </section>

        <section className="folio" data-set="middle">
          <Reveal>
            <h2 className="text-center">{copy.get("awards.heading")}</h2>
          </Reveal>
          <Reveal className="honours">
            <ul className="programme">
              {awards.map((award) => (
                <li key={award.date + award.title}>
                  <Medal place={award.place} />
                  <div>
                    <p className="place">{PLACES[award.place] ?? award.place}</p>
                    <h3>{award.title}</h3>
                  <p className="note">
                    {award.date}, {award.org}
                  </p>
                  {award.note ? <p className="mt-1">{award.note}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        </section>

        <section className="folio" data-set="right">
          <Reveal>
            <h2>{copy.get("asides.heading")}</h2>
          </Reveal>
          <div className="space-y-9">
            {asides.map((aside) => (
              <Reveal key={aside.title}>
                <h3>{aside.title}</h3>
                <p className="mt-2">
                  {aside.body}{" "}
                  {aside.linkLabel && aside.linkHref ? (
                    <Link href={aside.linkHref} className="pen">
                      {aside.linkLabel}
                    </Link>
                  ) : null}
                </p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="folio" data-set="left">
          <Reveal>
            <h2>{copy.get("stack.heading")}</h2>
          </Reveal>
          <Reveal className="runin space-y-3">
            {[...tools].map(([group, names]) => (
              <div key={group} data-block>
                <h3>{group}.</h3>
                <p>{names.join(", ")}</p>
              </div>
            ))}
          </Reveal>
        </section>
      </div>

      <section id="farewell" className="beside" data-side="right">
        <Reveal>
          <h2>{copy.get("farewell.heading")}</h2>
          <p className="mt-5">{copy.get("farewell.body")}</p>
          <p className="mt-7 flex flex-wrap gap-x-8 gap-y-3">
            <Link href="/contact" className="pen">
              {copy.get("farewell.card")}
            </Link>
            <Link href="/gallery" className="pen">
              {copy.get("farewell.wall")}
            </Link>
          </p>
        </Reveal>
      </section>
    </>
  );
}

const PLACES: Record<string, string> = { "1st": "First place", "2nd": "Second place", "3rd": "Third place" };

function Stop({ entry, flip }: { entry: Entry; flip: boolean }) {
  const hook = entry.painting ? PLACE_HOOKS[entry.painting] : undefined;
  return (
    <div className="stop" data-painted={Boolean(hook)} data-flip={Boolean(hook) && flip}>
      {hook ? (
        <Link href={`/gallery#${entry.painting}`} className="lifts w-44 sm:w-full" aria-label={`${entry.org}, in the gallery`}>
          <Framed piece={hung(hook)} alt={`Painting for ${entry.org}`} />
        </Link>
      ) : null}
      <Reveal>
        <h3>{entry.title}</h3>
        <p className="note mt-1">
          {entry.org}, {entry.period}
        </p>
        <p className="mt-3">{entry.body}</p>
      </Reveal>
    </div>
  );
}
