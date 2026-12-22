import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import { isCalm, isSmall, stage } from "./engine";

const onWall = (path: string) => path.startsWith("/projects");
/** Not pages of this stage: the editor, the API and files. */
const elsewhere = (path: string) => /^\/(admin|api)|\.\w+$/.test(path);

/** Classes on the root while a page is on its way out. */
const WAYS = ["leaving", "to-wall", "turning", "entering"];

/** The browser's own name for the current history entry, where it has one. */
const entryKey = () =>
  (window as { navigation?: { currentEntry?: { key: string } | null } }).navigation?.currentEntry?.key;

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The way from one page to the next: the old one goes before the new one comes,
 * whether a link was clicked or the browser's back and forward buttons.
 *
 * With those buttons the address has already changed when the page hears of it,
 * and the router would swap the content at once. So the event is held back,
 * the page fades, and the event is sent again for the router to act on. The
 * browser would also scroll the old page to where the new one was left, which is
 * why positions are kept here instead.
 */
export function usePassage() {
  const pathname = usePathname();
  const router = useRouter();
  const shown = useRef(pathname);
  const key = useRef<string>(undefined);
  const places = useRef(new Map<string, number>());
  /** Where to scroll once the page is there. Null when the router sees to it. */
  const returning = useRef<number | null>(null);

  useBeforePaint(() => {
    const root = document.documentElement;
    shown.current = pathname;
    key.current = entryKey();
    if (returning.current !== null) window.scrollTo({ top: returning.current, behavior: "instant" });
    returning.current = null;
    root.classList.remove(...WAYS);
    root.classList.toggle("onwall", onWall(pathname));
    root.classList.toggle("onhome", pathname === "/");
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    let timer = 0;
    let dusk = 0;
    let resent = false;

    const remember = () => {
      if (key.current) places.current.set(key.current, window.scrollY);
    };
    const leave = (to: string, go: () => void, door = false) => {
      const from = shown.current;
      const within = onWall(from) && onWall(to);
      root.classList.remove(...WAYS);
      clearTimeout(dusk);
      root.classList.add(within ? "turning" : "leaving");
      if (!within && (onWall(from) || onWall(to))) {
        root.classList.add("to-wall");
        // Through the portrait it stays light until one is close to it.
        if (door) root.classList.add("entering");
        dusk = window.setTimeout(() => (stage.dim = 0), door ? 420 : 0);
      }
      clearTimeout(timer);
      timer = window.setTimeout(go, within ? 220 : door ? 900 : 420);
    };
    const stay = () => {
      clearTimeout(timer);
      clearTimeout(dusk);
      root.classList.remove(...WAYS);
      stage.dim = 1;
    };

    /* On body, which is below React's own listener and above the wall, whose
     * drag guard must be able to stop a click first. */
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest?.("a");
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin) return;
      const to = link.pathname;
      if (to === shown.current || elsewhere(to)) return;
      remember();
      returning.current = null;
      if (isCalm()) return;
      // From the open wall a picture comes forward by itself.
      if (shown.current === "/projects" && onWall(to)) return;
      event.preventDefault();
      leave(to, () => router.push(to + link.search + link.hash), "door" in link.dataset);
    };

    const onHistory = (event: PopStateEvent) => {
      if (resent || history.scrollRestoration !== "manual") return;
      const to = location.pathname;
      // After a second press on the way out, the page underneath is still the first.
      if (!root.classList.contains("leaving") && !root.classList.contains("turning")) remember();
      if (to === shown.current) {
        stay();
        key.current = entryKey();
        returning.current = null;
        return;
      }
      returning.current = places.current.get(entryKey() ?? "") ?? 0;
      if (isCalm() || elsewhere(to)) return;
      if (shown.current === "/projects" && onWall(to)) {
        // On phones the picture is at the top of its page, and one sees it open.
        if (isSmall()) returning.current = 0;
        return;
      }
      event.stopImmediatePropagation();
      leave(to, () => {
        resent = true;
        window.dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
        resent = false;
      });
    };

    /* Scrolling is only taken over between pages of the site. A reload, or coming
     * back from elsewhere, is left to the browser. */
    const take = () => {
      if (entryKey()) history.scrollRestoration = "manual";
    };
    const giveBack = () => {
      history.scrollRestoration = "auto";
    };
    const onLoad = () => setTimeout(take, 0);
    if (document.readyState === "complete") take();
    else window.addEventListener("load", onLoad);

    document.body.addEventListener("click", onClick);
    window.addEventListener("popstate", onHistory, true);
    window.addEventListener("pagehide", giveBack);
    window.addEventListener("pageshow", onLoad);
    return () => {
      clearTimeout(timer);
      clearTimeout(dusk);
      giveBack();
      window.removeEventListener("load", onLoad);
      document.body.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onHistory, true);
      window.removeEventListener("pagehide", giveBack);
      window.removeEventListener("pageshow", onLoad);
    };
  }, [router]);
}
