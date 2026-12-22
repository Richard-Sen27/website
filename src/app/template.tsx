/** Remounts on every page change, which is what makes each page fade in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page">{children}</div>;
}
