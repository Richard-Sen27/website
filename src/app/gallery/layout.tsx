import { Copy } from "copy-ink";

import Wall from "@/components/wall/Wall";
import { getPieces } from "@/lib/pieces";

/** The wall stays up while the projects on it open and close. */
export default async function GalleryLayout({ children }: { children: React.ReactNode }) {
  const pieces = await getPieces();

  return (
    <>
      <Wall pieces={pieces} copy={{ listLabel: <Copy field="listLabel" scope="gallery" />, wallLabel: <Copy field="wallLabel" scope="gallery" /> }} />
      {children}
    </>
  );
}
