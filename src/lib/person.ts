import "server-only";

import { getCopy } from "copy-ink/server";

import { getGlobal, objectList, type Award, type SocialLink } from "./content";
import { personSchema } from "./jsonld";

/** The one description of Richard that search engines get, on / and /about. */
export async function person() {
  const [global, about] = await Promise.all([getGlobal(), getCopy({ scope: "about" })]);
  const [city, country] = global.get("location").split(", ");
  const studies = objectList<{ org: string }>(about, "education.items");
  return personSchema({
    role: global.get("role"),
    description: about.get("hero.intro"),
    email: global.get("email"),
    city,
    country,
    socials: objectList<SocialLink>(global, "socials").map((social) => social.href),
    // The current one is listed first and the one he graduated from last.
    university: studies[0]?.org.split(",")[0],
    school: studies.at(-1)?.org.split(",")[0],
    awards: objectList<Award>(about, "awards.items").map((award) => `${award.title}, ${award.place}`),
    skills: objectList<{ title: string }>(about, "pillars.items").map((pillar) => pillar.title),
  });
}
