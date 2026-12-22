import { Pinyon_Script, Sorts_Mill_Goudy } from "next/font/google";

/** Names, headings and running text. A revival of Goudy Old Style, 1915. */
export const goudy = Sorts_Mill_Goudy({
  variable: "--font-goudy",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

/** Engraver's script. Used in one place only, the name on the calling card. */
export const pinyon = Pinyon_Script({
  variable: "--font-pinyon",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});
