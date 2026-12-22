import type { Metadata } from "next";
import { Copy } from "copy-ink";

import JsonLd from "@/components/JsonLd";
import Reveal from "@/components/motion/Reveal";
import CardOnTable from "@/components/card/CardOnTable";
import Quiet from "@/components/stage/Quiet";
import { cardDetails } from "@/lib/card";
import { breadcrumbSchema } from "@/lib/jsonld";
import { metadataForScope } from "@/lib/seo";

const SCOPE = "contact";

export function generateMetadata(): Promise<Metadata> {
  return metadataForScope(SCOPE, "/contact");
}

export default async function ContactPage() {
  const details = await cardDetails();

  return (
    <Copy.Page scope="contact">
      <JsonLd
        schema={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />

      <Quiet light={[0.32, 0.42, 0.85, 1]} spot={[0.25, 0.985, 1.06]} />
      <div className="beside" data-side="right">
        <Reveal className="pt-[12vh] pb-[max(12vh,9rem)]" delay={250}>
          <h1><Copy field="hero.headline" /></h1>
          <p className="mt-5 mb-10"><Copy field="hero.intro" /></p>
          <CardOnTable details={details} copy={{ turn: <Copy field="card.turn" scope="" />, save: <Copy field="card.save" scope="" /> }} />

          <p className="mt-10">
            <Copy field="hero.write" />{" "}
            <a href={`mailto:${details.email}`} className="pen whitespace-nowrap">
              {details.email}
            </a>
          </p>
        </Reveal>
      </div>
    </Copy.Page>
  );
}
