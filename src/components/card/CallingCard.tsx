import { Flourish } from "@/components/ui/Flourish";
import { cx } from "@/components/ui";

export interface CardDetails {
  name: string;
  role: string;
  city: string;
  email: string;
  links: { label: string; href: string }[];
}

function Rule() {
  return (
    <svg className="rule" viewBox="0 0 420 240" aria-hidden>
      <path d="M29 14H391A15 15 0 0 0 406 29V211A15 15 0 0 0 391 226H29A15 15 0 0 0 14 211V29A15 15 0 0 0 29 14Z" />
      <path d="M33 19H387A19 19 0 0 0 401 33V207A19 19 0 0 0 387 221H33A19 19 0 0 0 19 207V33A19 19 0 0 0 33 19Z" opacity=".5" />
    </svg>
  );
}

export default function CallingCard({
  details,
  turned,
  onTurn,
}: {
  details: CardDetails;
  turned: boolean;
  onTurn: () => void;
}) {
  return (
    <div
      className={cx("card", turned && "turned")}
      onClick={(event) => {
        if (!(event.target as Element).closest("a")) onTurn();
      }}
    >
      <div className="leaf">
        <div className="face front">
          <Rule />
          <strong>{details.name}</strong>
          <span>{details.role}</span>
          <span>{details.city}</span>
        </div>
        <div className="face back">
          <Rule />
          <a href={`mailto:${details.email}`}>{details.email}</a>
          {details.links.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer me">
              {link.label}
            </a>
          ))}
          <Flourish />
        </div>
      </div>
    </div>
  );
}

/** Hands the visitor a vCard, which phones and mail programs open directly. */
export function saveContact(details: CardDetails) {
  const [first, ...rest] = details.name.split(" ");
  const card = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${rest.join(" ")};${first};;;`,
    `FN:${details.name}`,
    `TITLE:${details.role}`,
    `EMAIL:${details.email}`,
    `URL:${window.location.origin}`,
    "END:VCARD",
    "",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([card], { type: "text/vcard" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${details.name}.vcf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
