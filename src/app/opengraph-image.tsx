import "~/copy-ink.setup";
import { getGlobal } from "@/lib/content";
import { ogContentType, ogImage, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Richard Senger, software engineer in Vienna";

export default async function Image() {
  const global = await getGlobal();
  return ogImage({
    eyebrow: "Good day. I’m",
    title: global.get("siteName"),
    meta: `${global.get("role")}, ${global.get("location").split(",")[0]}`,
  });
}
