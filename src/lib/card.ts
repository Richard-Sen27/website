import "server-only";

import type { CardDetails } from "@/components/card/CallingCard";
import { getGlobal, objectList, type SocialLink } from "./content";

/** What is printed on the calling card, from content/_global.yml. */
export async function cardDetails(): Promise<CardDetails> {
  const global = await getGlobal();
  return {
    name: global.get("siteName"),
    role: global.get("role"),
    city: global.get("location").split(",")[0],
    email: global.get("email"),
    links: objectList<SocialLink>(global, "socials")
      .slice(0, 2)
      .map(({ label, href }) => ({ href, label: label === "GitHub" ? href.replace("https://", "") : label })),
  };
}
