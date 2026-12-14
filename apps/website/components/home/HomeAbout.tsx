import CloudinaryImage from "@/components/CloudinaryImage";
import {
  ArrowLink,
  Eyebrow,
  HOME_COLUMN,
  SectionTitle,
} from "@/components/home/parts";
import RouteNames from "@/utils/routes";
import { RoundedSize } from "@/utils/types";
import Link from "next/link";

const FACTS = [
  { figure: "1987", label: "année de création" },
  { figure: "4", label: "formations, des enfants aux adultes" },
  { figure: "10 jours", label: "de tournée chaque été" },
];

/** « Nous découvrir »: who the ensemble is, three facts, three faces. */
export default function HomeAbout() {
  return (
    <section
      aria-labelledby="about-title"
      className="border-separator bg-background w-full border-t py-16 lg:py-22"
    >
      <div
        className={`${HOME_COLUMN} grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-18`}
      >
        <div className="flex flex-col gap-5">
          <Eyebrow>Nous découvrir</Eyebrow>
          <SectionTitle id="about-title">
            Trois chœurs et un orchestre, une même famille
          </SectionTitle>
          <p className="text-foreground text-lg leading-relaxed font-light lg:text-[1.1875rem]">
            Fondé en 1987 à Saverne, en Alsace, et dirigé depuis sa création par
            Simone Duclos, Le Bon Tempérament est un ensemble vocal et
            instrumental qui réunit un chœur d’adultes, un chœur de jeunes, un
            chœur d’enfants et, depuis 2023, un orchestre symphonique dirigé par
            Charlotte Lienhard.
          </p>
          <p className="text-muted text-[1.0625rem] leading-relaxed">
            On y vient souvent en famille : les générations et les parcours s’y
            mêlent dans un esprit de convivialité. Le répertoire va de la
            Renaissance à nos jours, de la musique classique sacrée et profane à
            l’opéra baroque et aux pièces populaires, à entendre lors de nos{" "}
            <Link
              href={RouteNames.CONCERTS.ROOT}
              className="text-primary-text font-medium hover:underline"
            >
              concerts
            </Link>
            .
          </p>
          <dl className="grid grid-cols-3 gap-4 pt-2 sm:gap-6">
            {FACTS.map((fact) => (
              <div
                key={fact.label}
                className="border-foreground flex flex-col gap-1 border-t pt-4"
              >
                {/* The figure first on screen, the words it counts after. */}
                <dt className="text-muted order-2 text-sm leading-snug sm:text-[0.9375rem]">
                  {fact.label}
                </dt>
                <dd className="text-foreground order-1 text-[1.75rem] leading-none font-light tracking-[-0.02em] sm:text-[2.5rem]">
                  {fact.figure}
                </dd>
              </div>
            ))}
          </dl>
          <ArrowLink href={RouteNames.DECOUVRIR.ROOT} className="mt-1">
            En apprendre plus
          </ArrowLink>
        </div>

        <div className="grid h-80 grid-cols-[1.45fr_1fr] gap-3 sm:h-110 lg:h-130">
          <CloudinaryImage
            src="Site/découvrir/choeurs/adultes"
            alt="Des choristes du chœur d’adultes en concert, partitions en main"
            width={700}
            height={1040}
            sizes="(max-width: 1024px) 60vw, 380px"
            rounded={RoundedSize.MD}
            className="h-full w-full object-cover object-[42%_50%]"
          />
          <div className="grid min-h-0 grid-rows-2 gap-3">
            <CloudinaryImage
              src="Site/découvrir/choeurs/jeunes"
              alt="Le chœur de jeunes et le chœur d’enfants en concert"
              width={520}
              height={520}
              sizes="(max-width: 1024px) 40vw, 260px"
              rounded={RoundedSize.MD}
              className="h-full w-full object-cover"
            />
            <CloudinaryImage
              src="Site/découvrir/orchestre/orchestre_3"
              alt="Un violoncelliste de l’orchestre pendant un concert"
              width={520}
              height={520}
              sizes="(max-width: 1024px) 40vw, 260px"
              rounded={RoundedSize.MD}
              className="h-full w-full object-cover object-[70%_40%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
