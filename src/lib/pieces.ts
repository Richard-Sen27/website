import "server-only";

import { getCopy, getList } from "copy-ink/server";

import { field, getGlobal, objectList, type CollectionItem } from "./content";
import {
  hung,
  PLACE_HOOKS,
  PORTRAIT_HOOK,
  PROJECT_HOOKS,
  SPARE_HOOKS,
  type Piece,
} from "./wall";

interface Place {
  id: string;
  title: string;
  caption: string;
  text: string;
}

/** "2024, BWKI 2024" says the year twice, so it is left out when it is there already. */
export function projectMeta(project: CollectionItem): string {
  const year = field(project, "year");
  const context = field(project, "context").replaceAll(" · ", ", ");
  return context.includes(year) ? context : [year, context].filter(Boolean).join(", ");
}

/** Everything that hangs on the wall, the portrait in the middle first. */
export async function getPieces(): Promise<Piece[]> {
  const [copy, global, projects] = await Promise.all([
    getCopy({ scope: "gallery" }),
    getGlobal(),
    getList("projects"),
  ]);

  let spare = 0;
  const pieces: Piece[] = [
    {
      ...hung(PORTRAIT_HOOK),
      id: "portrait",
      kind: "door",
      title: global.get("siteName"),
      meta: copy.get("portrait.meta"),
      href: "/about",
    },
  ];
  for (const project of projects) {
    const hook = PROJECT_HOOKS[project.slug] ?? SPARE_HOOKS[spare++];
    if (!hook) continue;
    pieces.push({
      ...hung(hook),
      id: project.slug,
      kind: "project",
      title: field(project, "title"),
      meta: projectMeta(project),
      href: `/gallery/${project.slug}`,
    });
  }
  for (const { caption, ...place } of objectList<Place>(copy, "places")) {
    const hook = PLACE_HOOKS[place.id];
    if (hook) pieces.push({ ...hung(hook), ...place, meta: caption, kind: "place", href: `/gallery#${place.id}` });
  }
  return pieces;
}
