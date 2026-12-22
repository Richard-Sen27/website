import Link from "next/link";

import { getGlobal, objectList, type NavLink, type SocialLink } from "@/lib/content";

export default async function Footer() {
  const global = await getGlobal();
  const links = objectList<NavLink>(global, "footer.links");
  const socials = objectList<SocialLink>(global, "socials");

  return (
    <footer className="sitefoot">
      <p>
        © {new Date().getFullYear()} {global.get("siteName")}
      </p>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="penhover">
              {link.label}
            </Link>
          </li>
        ))}
        {socials.map((social) => (
          <li key={social.href}>
            <a href={social.href} target="_blank" rel="noopener noreferrer me" className="penhover">
              {social.label}
            </a>
          </li>
        ))}
      </ul>
    </footer>
  );
}
