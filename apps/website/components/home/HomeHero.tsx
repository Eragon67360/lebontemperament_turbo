"use client";

import { AnniversaryHeroCard } from "@/components/anniversary/AnniversaryEntry";
import HomeAnnouncements from "@/components/home/HomeAnnouncements";
import { LinkButton } from "@/components/LinkButton";
import { useOverPhotoHero } from "@/components/navigation/OverPhotoHeader";
import { useClientValue } from "@/hooks/useClientValue";
import { useAdminStatus, useAnniversaryFeature } from "@/hooks/useFeatureFlag";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Announcement } from "@/lib/announcements";
import RouteNames from "@/utils/routes";
import {
  assemblyShortDateLabel,
  isAssemblyUpcoming,
} from "@repo/domain/utils/generalAssemblies";
import { m } from "motion/react";
import Image from "next/image";
import { IoIosArrowRoundForward } from "react-icons/io";

type HomeHeroProps = {
  /** Start of the newest published general assembly (admin), if any. */
  assemblyHeldAt?: string | null;
  /** Home announcements (admin › Site public › Annonces). */
  announcements: Announcement[];
};

// White outlined button over the photo (announcements use the same look).
const OVER_PHOTO_OUTLINE = "border-white/75 text-white hover:bg-white/10";

/**
 * The first screen: the concert photo, uncovered, with the name, one
 * sentence and the two main actions at its foot. The only darkening is a
 * scrim behind the header and behind the text, so the faces stay visible.
 * `data-photo-hero` tells the site header where the photo ends (Navigation).
 */
export default function HomeHero({
  assemblyHeldAt,
  announcements,
}: HomeHeroProps) {
  const { isEnabled: isAnniversaryEnabled } = useAnniversaryFeature();
  const { isAdmin } = useAdminStatus();
  const showAnniversary = isAnniversaryEnabled || isAdmin;
  const prefersReducedMotion = useReducedMotion();
  // The photo is always drawn under the site header, which turns transparent
  // and white over it (OverPhotoHeader).
  useOverPhotoHero(true);

  // The AG button until the AG's day, decided in the browser only: the cached
  // server HTML never shows it, so server and client render identically.
  const showAGButton = useClientValue(
    () => (assemblyHeldAt ? isAssemblyUpcoming(assemblyHeldAt) : false),
    false,
  );

  return (
    <section
      data-photo-hero
      aria-labelledby="hero-title"
      // Pulled under the sticky header (4rem). From `lg` the hero and the
      // band below it fill the first screen together; on phones the photo
      // fills it alone, because the floating bubbles sit in both bottom
      // corners. It grows when announcements need room.
      className="relative -mt-16 flex min-h-svh w-full flex-col justify-end overflow-hidden bg-[#0d1616] lg:min-h-[calc(100svh-6.5rem)]"
    >
      <Image
        src="/img/entre_terre_et_ciel.jpg"
        alt=""
        fill
        priority
        // On a tall screen the photo is cropped to the screen's height, so it
        // is drawn wider than the screen: ask for that width, not 100vw.
        sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        quality={75}
        className="object-cover object-[50%_38%]"
        aria-hidden
      />
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(8,14,14,0.6) 0%, rgba(8,14,14,0) 22%, rgba(8,14,14,0) 40%, rgba(8,14,14,0.92) 100%)",
        }}
      />

      <div className="relative z-10 w-full">
        {/* Phones and tablets: the text block is tall and sits over the
            singers, so it gets its own scrim, starting just above the name. */}
        <div
          aria-hidden
          className="absolute inset-0 lg:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(8,14,14,0) 0, rgba(8,14,14,0.5) 6.5rem, rgba(8,14,14,0.5) 100%)",
          }}
        />
        <m.div
          className="relative flex w-full flex-col gap-8 px-6 pt-28 pb-28 text-white lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:px-12 lg:pb-11"
          initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0.1 : 0.5 }}
        >
          <div className="flex min-w-0 flex-col gap-3.5">
            <h1
              id="hero-title"
              className="text-[clamp(2.875rem,6.56vw,6rem)] leading-none font-light tracking-[-0.024em] lg:whitespace-nowrap"
            >
              Le Bon Tempérament
            </h1>
            <p className="max-w-160 text-[1.0625rem] leading-normal lg:text-xl">
              Chœurs et orchestre à Saverne, en Alsace. De 7 à 77 ans, on chante
              et on joue ensemble depuis 1987.
            </p>

            {/* Announcements from the admin */}
            <HomeAnnouncements announcements={announcements} />

            {/* General assembly, until the day of the AG */}
            {showAGButton && assemblyHeldAt && (
              <div className="mt-2 flex w-fit">
                <LinkButton
                  size="lg"
                  variant="outline"
                  className={OVER_PHOTO_OUTLINE}
                  href={RouteNames.AG}
                >
                  Assemblée Générale – {assemblyShortDateLabel(assemblyHeldAt)}
                  <IoIosArrowRoundForward
                    className="-mr-1 ml-1 size-5"
                    aria-hidden="true"
                  />
                </LinkButton>
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-6 lg:items-end">
            {/* 40 ans: the programme card (desktop), above the actions */}
            {showAnniversary && (
              <AnniversaryHeroCard
                variant="corner"
                className="hidden lg:block"
              />
            )}
            <div className="flex gap-3.5">
              <LinkButton
                size="lg"
                variant="primary"
                className="flex-1 lg:flex-none"
                href={RouteNames.CONCERTS.ROOT}
              >
                Voir l’agenda
                <IoIosArrowRoundForward
                  className="-mr-1 ml-1 size-5"
                  aria-hidden="true"
                />
              </LinkButton>
              <LinkButton
                size="lg"
                variant="outline"
                className={`flex-1 lg:flex-none ${OVER_PHOTO_OUTLINE}`}
                href="/rejoindre"
              >
                Nous rejoindre
              </LinkButton>
            </div>
            {/* 40 ans: the programme ticket (phones, tablets) */}
            {showAnniversary && (
              <AnniversaryHeroCard variant="inline" className="lg:hidden" />
            )}
          </div>
        </m.div>
      </div>
    </section>
  );
}
