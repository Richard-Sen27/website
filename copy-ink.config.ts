import { defineConfig, type FieldSchema } from "copy-ink/config";

import { site } from "./src/lib/site.ts";

const text = (label: string, more: { required?: boolean; multiline?: boolean; description?: string } = {}) =>
  ({ type: "text", label, ...more }) as const;
const list = (label: string, itemLabel: string, fields: Record<string, FieldSchema>) =>
  ({ type: "list", label, itemLabel, of: { fields } }) as const;

const link = { label: text("Label", { required: true }), href: text("Address", { required: true }) };

/** The paintings in src/lib/wall.ts that are not projects. */
const painting = {
  type: "select",
  label: "Painting",
  options: ["theatre", "london", "prague", "vienna", "brussels"],
} as const;

export default defineConfig({
  contentDir: "content",
  publicDir: "public",
  defaultLocale: "en",
  locales: ["en"],

  // Behind Dokploy's proxy the server only knows its bind address, and GitHub
  // would refuse a sign-in that leads back to it. In development the request is right.
  siteUrl: process.env.NODE_ENV === "production" ? site.url : undefined,

  autoMetadata: true,

  // Loud in development, silent in production: an unfilled key renders its own
  // path while the content is still being written, and nothing once shipped.
  missingField: process.env.NODE_ENV === "production" ? "empty" : "key",
  localeFallback: "default",

  auth: {
    provider: "github",
    allowlist: ["Richard-Sen27"],
  },

  // In development edits go straight to the working tree, with no GitHub App needed.
  backend: {
    type: process.env.NODE_ENV === "production" ? "github" : "local",
    repo: "Richard-Sen27/website",
    branch: "main",
  },

  images: {
    maxUploadBytes: 8 * 1024 * 1024,
  },

  collections: {
    projects: {
      label: "Projects",
      path: "_collections/projects",
      slugFrom: "title",
      route: "/gallery/[slug]",
      orderBy: { field: "year", direction: "desc" },
      fields: {
        title: { type: "text", label: "Title", required: true },
        summary: {
          type: "text",
          label: "Card summary",
          multiline: true,
          maxLength: 240,
          required: true,
        },
        year: { type: "text", label: "Year", required: true },
        role: { type: "text", label: "Role" },
        context: {
          type: "text",
          label: "Context",
          description: "Client, course or event this was built for",
        },
        featured: { type: "boolean", label: "Show on homepage" },
        // Drives the filter on /gallery. Deliberately a short fixed list:
        // filtering by raw tags produced 26 buttons for 7 projects, most of
        // which isolated a single card.
        category: {
          type: "select",
          label: "Category",
          required: true,
          options: [
            { label: "AI & machine learning", value: "AI & ML" },
            { label: "Web platforms", value: "Web platforms" },
            { label: "Open source", value: "Open source" },
          ],
        },
        tags: { type: "list", label: "Made with", itemLabel: "Tag", of: { type: "text" } },
        cover: { type: "image", label: "Cover image" },
        liveUrl: { type: "text", label: "Live URL" },
        codeUrl: { type: "text", label: "Source URL" },
        problem: { type: "richtext", label: "The problem" },
        approach: { type: "richtext", label: "The approach" },
        outcome: { type: "richtext", label: "The outcome" },
      },
    },
  },

  // Only what the editor could not guess from the content: names, and the lists.
  pages: {
    "": { label: "Home", fields: { "about.body": { type: "richtext", label: "Text" } } },
    about: {
      label: "About",
      fields: {
        "bio.body": { type: "richtext", label: "Text" },
        "pillars.items": list("What I do", "Skill", {
          title: text("Title", { required: true }),
          body: text("Text", { multiline: true }),
        }),
        "experience.items": list("Jobs", "Job", {
          title: text("Title", { required: true }),
          period: text("Period", { required: true }),
          org: text("Company", { required: true }),
          painting,
          body: text("Text", { multiline: true }),
        }),
        "education.items": list("Education", "School", {
          title: text("Degree", { required: true }),
          period: text("Period", { required: true }),
          org: text("School", { required: true }),
          body: text("Text", { multiline: true }),
        }),
        "awards.items": list("Awards", "Award", {
          title: text("Title", { required: true }),
          date: text("Date", { required: true }),
          place: { type: "select", label: "Place", required: true, options: ["1st", "2nd", "3rd", "Award"] },
          org: text("Held by"),
          note: text("Note", { multiline: true }),
        }),
        "asides.items": list("A few more things", "Entry", {
          title: text("Title", { required: true }),
          body: text("Text", { multiline: true }),
          linkLabel: text("Link text"),
          linkHref: text("Link address"),
        }),
      },
    },
    gallery: {
      label: "Gallery",
      fields: {
        places: list("Pictures that are not projects", "Picture", {
          id: { ...painting, required: true },
          title: text("Title", { required: true }),
          caption: text("Caption"),
          text: text("Text", { multiline: true }),
        }),
      },
    },
    _global: {
      label: "Whole site",
      fields: {
        socials: list("Profiles", "Profile", { ...link, handle: text("Handle") }),
        nav: list("Main menu", "Link", link),
        "footer.links": list("Footer", "Link", link),
        music: list("Record", "Side", {
          side: { type: "select", label: "Side", required: true, options: ["A", "B"] },
          title: text("Title", { required: true }),
          note: text("Note"),
          src: text("File", { required: true, description: "In public, for example /music/waltz.m4a" }),
        }),
        stack: list("Tools", "Tool", {
          name: text("Name", { required: true }),
          group: text("Group", { required: true }),
        }),
      },
    },
  },
});
