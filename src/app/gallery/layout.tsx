import { getCopy } from "copy-ink/server";

import Wall from "@/components/wall/Wall";
import { getPieces } from "@/lib/pieces";

/** The wall stays up while the projects on it open and close. */
export default async function GalleryLayout({ children }: { children: React.ReactNode }) {
  const [copy, pieces] = await Promise.all([getCopy({ scope: "gallery" }), getPieces()]);

  return (
    <>
      <Wall pieces={pieces} copy={{ listLabel: copy.get("listLabel"), wallLabel: copy.get("wallLabel") }} />
      {children}
    </>
  );
}
