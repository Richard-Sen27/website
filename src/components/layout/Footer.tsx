import Link from "next/link";
import { Copy } from "copy-ink";

import type { NavLink, SocialLink } from "@/lib/content";

export default function Footer() {
  return (
    <footer className="sitefoot">
      <p>
        © {new Date().getFullYear()} <Copy field="siteName" scope="_global" />
      </p>
      <ul>
        <Copy.Each field="footer.links" scope="_global">
          {(link: NavLink) => (
            <li>
              <Link href={link.href} className="penhover">
                {link.label}
              </Link>
            </li>
          )}
        </Copy.Each>
        <Copy.Each field="socials" scope="_global">
          {(social: SocialLink) => (
            <li>
              <a href={social.href} target="_blank" rel="noopener noreferrer me" className="penhover">
                {social.label}
              </a>
            </li>
          )}
        </Copy.Each>
      </ul>
    </footer>
  );
}
