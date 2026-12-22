"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import type { NavLink } from "@/lib/content";

export default function Header({
  links,
  siteName,
}: {
  links: NavLink[];
  siteName: string;
}) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [veiled, setVeiled] = useState(false);

  useEffect(() => {
    // On the home page the name is on screen until most of the first view is gone.
    // The veil has to be there earlier, before that name reaches the links.
    const onScroll = () => {
      const home = pathname === "/";
      setScrolled(window.scrollY > (home ? window.innerHeight * 0.6 : 40));
      setVeiled(window.scrollY > (home ? window.innerHeight * 0.16 : 24));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return (
    <>
      <header className="masthead" data-scrolled={scrolled}>
        <Link href="/" className="mark">
          {siteName}
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-[clamp(1.1rem,2.4vw,2.25rem)]">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="penhover"
                  aria-current={
                    pathname.startsWith(link.href) ? "page" : undefined
                  }
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <div className="veil" data-on={veiled} aria-hidden>
        <i />
        <i />
      </div>
    </>
  );
}
