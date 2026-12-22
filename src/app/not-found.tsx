import Link from "next/link";

import Reveal from "@/components/motion/Reveal";
import Quiet from "@/components/stage/Quiet";

export default function NotFound() {
  return (
    <div className="beside after-bust" data-side="right">
      <Quiet light={[0.32, 0.42, 0.85, 1]} spot={[0.25, 0.985, 1.06]} small={[0.5, 1.02, 1.02]} />
      <Reveal delay={250}>
        <h1>I am afraid there is nothing here.</h1>
        <p className="mt-6">The page may have moved, or the address has a typing mistake in it.</p>
        <p className="mt-7">
          <Link href="/" className="pen">
            Back to the beginning
          </Link>
        </p>
      </Reveal>
    </div>
  );
}
