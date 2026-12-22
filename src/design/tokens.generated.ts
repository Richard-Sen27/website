// AUTO-GENERATED. DO NOT EDIT.
// Source: src/app/theme.css · Regenerate: npm run tokens
//
// Semantic colour tokens flattened to opaque sRGB hex, for the surfaces that
// cannot read CSS custom properties: the contact email template, next/og
// image generation, and the theme-color meta tag. Alpha tokens are
// composited onto --surface.

export const tokens = {
  "accent": "#cfae6a",
  "accent-hover": "#e2c88f",
  "accent-line": "#4f482e",
  "accent-none": "#0a110d",
  "accent-soft": "#1e2116",
  "bronze": "#ac7046",
  "bronze-deep": "#62381e",
  "bronze-light": "#e8b88e",
  "canvas-from": "#ddd5be",
  "canvas-to": "#b9b096",
  "danger": "#ff5a60",
  "dark-mid": "#0a110d",
  "dark-none": "#0a110d",
  "dark-soft": "#0a110d",
  "dark-solid": "#0a110d",
  "dark-strong": "#0a110d",
  "focus-ring": "#cfae6a",
  "gleam": "#4a4b3f",
  "gold-deep": "#865f24",
  "gold-light": "#f7e2aa",
  "ink": "#ece6d6",
  "ink-faint": "#989c8a",
  "ink-inverse": "#1c211d",
  "ink-muted": "#c5c5b4",
  "label-a": "#cfae6a",
  "label-b": "#8e2b22",
  "line": "#2e332d",
  "line-faint": "#1c221d",
  "line-strong": "#4e5149",
  "mask-drop": "#0a110d",
  "mask-keep": "#000000",
  "paper-from": "#fbf6e8",
  "paper-gloss": "#858886",
  "paper-ink": "#1c211d",
  "paper-line": "#8d6a2c",
  "paper-to": "#e6dec8",
  "scrollbar-thumb": "#2c4437",
  "selection-bg": "#cfae6a",
  "shadow-deep": "#030504",
  "shadow-edge": "#09100c",
  "shadow-near": "#060907",
  "silver": "#acb3af",
  "silver-deep": "#5c6461",
  "silver-light": "#f0f2ee",
  "success": "#4fd57f",
  "surface": "#0a110d",
  "surface-active": "#1c221d",
  "surface-hover": "#131a15",
  "surface-inset": "#1a2a22",
  "surface-raised": "#131f19",
  "surface-subtle": "#0e1712",
  "vinyl": "#111211",
  "vinyl-groove": "#262826",
  "vinyl-sheen": "#2a302c",
  "warning": "#f7be2b",
} as const;

export type TokenName = keyof typeof tokens;

/** Resolved hex for a semantic token, e.g. token("ink-muted"). */
export function token(name: TokenName): string {
  return tokens[name];
}
