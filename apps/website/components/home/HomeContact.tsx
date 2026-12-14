"use client";

import { HOME_COLUMN } from "@/components/home/parts";
import { LinkButton } from "@/components/LinkButton";
import { useSiteSettings } from "@/components/providers/SiteSettingsProvider";
import RouteNames from "@/utils/routes";
import { useInView } from "motion/react";
import dynamic from "next/dynamic";
import { useRef } from "react";
import { IoIosArrowRoundForward } from "react-icons/io";

// The sign-up form (HeroUI fields, the toast) is fetched when the block
// comes near the viewport: nothing of it is needed to paint the hero.
const Subscribe = dynamic(() => import("@/components/newsletter/Subscribe"));

const TITLE_CLASS =
  "text-foreground text-2xl leading-tight tracking-[-0.01em] lg:text-[1.75rem]";

/**
 * The foot of the home page: where to write (the form lives on /contact)
 * and the concert dates by e-mail. `#dates-par-e-mail` is the target of the
 * band under the hero.
 */
export default function HomeContact() {
  const { contact } = useSiteSettings();
  const ref = useRef<HTMLElement>(null);
  const near = useInView(ref, { once: true, margin: "0px 0px 1000px 0px" });

  return (
    <section
      ref={ref}
      className="border-separator bg-background w-full border-t py-14 lg:py-18"
    >
      <div className={`${HOME_COLUMN} grid gap-14 lg:grid-cols-2 lg:gap-18`}>
        <div className="flex flex-col items-start gap-4">
          <h2 className={TITLE_CLASS}>Une question ?</h2>
          <p className="text-muted max-w-105 text-[1.0625rem] leading-relaxed">
            Pour un concert, une répétition d’essai ou toute autre demande,
            écrivez-nous : nous répondons à chaque message.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-1">
            <LinkButton
              size="lg"
              variant="outline"
              href={RouteNames.CONTACT.ROOT}
            >
              Nous écrire
              <IoIosArrowRoundForward
                className="-mr-1 ml-1 size-5"
                aria-hidden="true"
              />
            </LinkButton>
            <a
              href={`mailto:${contact.email}`}
              className="text-primary-text py-1 text-base font-medium break-all hover:underline"
            >
              {contact.email}
            </a>
          </div>
        </div>
        <div id="dates-par-e-mail" className="flex scroll-mt-24 flex-col gap-4">
          <h2 className={TITLE_CLASS}>Les dates de concert, par e-mail</h2>
          <p className="text-muted max-w-110 text-[1.0625rem] leading-relaxed">
            Quelques messages par an, pour annoncer les concerts.
          </p>
          <div className="max-w-120 [&>form]:mt-0">
            {near ? <Subscribe /> : <div aria-hidden className="h-28" />}
          </div>
        </div>
      </div>
    </section>
  );
}
