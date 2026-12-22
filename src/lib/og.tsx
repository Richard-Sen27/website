import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

import { tokens } from "@/design/tokens.generated";
import { OG_SIZE } from "./site";

const asset = (name: string) => readFile(join(process.cwd(), "src/assets", name));

/**
 * Shared Open Graph card: the host in his light, with the title beside him.
 *
 * Satori resolves no cascade and understands no custom properties, so colours
 * come from the generated token mirror rather than from theme.css directly, and
 * it reads neither woff2 nor webp, hence the copies in src/assets.
 */
export async function ogImage({
  eyebrow,
  title,
  meta,
}: {
  eyebrow: string;
  title: string;
  meta?: string;
}): Promise<ImageResponse> {
  const [display, host] = await Promise.all([
    asset("sorts-mill-goudy.ttf"),
    asset("host.png"),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          background: tokens.surface,
          backgroundImage: `radial-gradient(circle at 74% 42%, ${tokens["scrollbar-thumb"]} 0%, ${tokens["surface-inset"]} 34%, ${tokens.surface} 72%)`,
          fontFamily: "Goudy",
          color: tokens.ink,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 720, paddingLeft: 80 }}>
          <span style={{ fontSize: 38, color: tokens.accent }}>{eyebrow}</span>
          <span
            style={{
              marginTop: 14,
              fontSize: title.length > 40 ? 64 : title.length > 20 ? 78 : 104,
              lineHeight: 1.02,
              letterSpacing: -0.5,
            }}
          >
            {title}
          </span>
          {meta ? (
            <span style={{ marginTop: 26, fontSize: 32, color: tokens["ink-muted"] }}>{meta}</span>
          ) : null}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img
          src={`data:image/png;base64,${host.toString("base64")}`}
          width={560}
          height={860}
          style={{ position: "absolute", right: 30, top: 14 }}
        />
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Goudy", data: display, weight: 400 },
      ],
    },
  );
}

export const ogSize = OG_SIZE;
export const ogContentType = "image/png";
