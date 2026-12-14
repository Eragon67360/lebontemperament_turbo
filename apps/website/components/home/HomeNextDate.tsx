import { ArrowLink, Eyebrow } from "@/components/home/parts";
import type { HomeNextDate as NextDate } from "@/lib/homeNextDate";
import RouteNames from "@/utils/routes";
import Link from "next/link";

/**
 * The band under the hero: what comes next. A dated concert when one is
 * announced; otherwise the season is being prepared, with the last concert
 * and the way to receive the dates by e-mail.
 */
export default function HomeNextDate({ nextDate }: { nextDate: NextDate }) {
  const announced = nextDate.kind === "concert";

  return (
    <section
      aria-label={announced ? "Prochain concert" : "Agenda"}
      // Right padding from `lg`: the two floating bubbles sit in that corner
      // of the first screen and must not cover the link.
      className="border-separator bg-background flex w-full flex-col gap-3 border-b px-6 py-5 lg:min-h-26 lg:flex-row lg:items-center lg:gap-10 lg:py-4 lg:pr-48 lg:pl-12"
    >
      <div className="flex shrink-0 flex-col gap-1.5">
        <Eyebrow>{announced ? "Prochain concert" : "Agenda"}</Eyebrow>
        <p className="text-foreground text-xl leading-tight font-medium">
          {announced ? nextDate.day : "La prochaine saison se prépare"}
        </p>
      </div>
      <div
        aria-hidden
        className="bg-separator hidden h-12 w-px shrink-0 lg:block"
      />
      <p className="text-muted min-w-0 flex-1 text-base leading-normal">
        {announced ? (
          <>
            <span className="text-foreground font-medium">{nextDate.name}</span>
            {nextDate.details && <>, {nextDate.details}</>}
          </>
        ) : (
          nextDate.lastConcert && (
            <>
              Dernier concert :{" "}
              <Link
                href={RouteNames.CONCERTS.ROOT}
                className="text-foreground font-medium hover:underline"
              >
                {nextDate.lastConcert}
              </Link>
              .
            </>
          )
        )}
      </p>
      {announced ? (
        <ArrowLink href={RouteNames.CONCERTS.ROOT}>Infos pratiques</ArrowLink>
      ) : (
        <ArrowLink href="#dates-par-e-mail">
          Recevoir les dates par e-mail
        </ArrowLink>
      )}
    </section>
  );
}
