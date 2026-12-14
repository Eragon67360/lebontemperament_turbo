import Link from "next/link";
import type { ReactNode } from "react";
import { IoIosArrowRoundForward } from "react-icons/io";

/**
 * The home page's heading grammar: a small teal line over a light title in
 * the text colour. Teal stays on what can be clicked.
 */

/** The page column: the header's gutters on phones, 96 px from `lg`. */
export const HOME_COLUMN = "mx-auto w-full max-w-360 px-6 lg:px-24";

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-primary-text text-[0.8125rem] leading-5 font-medium tracking-[0.17em] uppercase">
      {children}
    </p>
  );
}

export function SectionTitle({
  id,
  children,
  className = "",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      id={id}
      className={`text-foreground text-[clamp(1.875rem,3.45vw,2.75rem)] leading-[1.12] font-light tracking-[-0.011em] ${className}`}
    >
      {children}
    </h2>
  );
}

/** A text link with the site's arrow: the quiet action of a section. */
export function ArrowLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`text-primary-text inline-flex w-fit items-center gap-1 py-1 text-base font-medium whitespace-nowrap hover:underline ${className}`}
    >
      {children}
      <IoIosArrowRoundForward className="size-6 shrink-0" aria-hidden="true" />
    </Link>
  );
}
