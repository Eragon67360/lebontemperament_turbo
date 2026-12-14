import { ArrowLink, Eyebrow, SectionTitle } from "@/components/home/parts";
import { LinkButton } from "@/components/LinkButton";
import Image from "next/image";
import { IoIosArrowRoundForward } from "react-icons/io";

const FACTS = [
  "Sans audition",
  "Sans obligation de lire la musique",
  "Environ 40 € par an, partitions comprises",
];

/** « Nous rejoindre »: the whole ensemble in a photo, then the invitation. */
export default function HomeJoin() {
  return (
    <section
      aria-labelledby="join-title"
      className="bg-surface-secondary grid w-full lg:grid-cols-2"
    >
      <div className="relative min-h-72 sm:min-h-96 lg:min-h-150">
        <Image
          src="/img/2023-LeBT.jpeg"
          alt="Les membres du Bon Tempérament réunis sur les marches d’une église, les bras levés"
          fill
          // Cropped to the block's height from `lg`: wider than its column.
          sizes="(max-width: 1024px) 100vw, 75vw"
          className="object-cover object-[50%_40%]"
        />
      </div>
      <div className="flex flex-col justify-center gap-5 px-6 py-14 lg:py-18 lg:pr-24 lg:pl-18">
        <Eyebrow>Nous rejoindre</Eyebrow>
        <SectionTitle id="join-title">
          Venez chanter ou jouer avec nous
        </SectionTitle>
        <p className="text-muted max-w-140 text-[1.0625rem] leading-relaxed">
          Choristes débutants ou confirmés, instrumentistes de tous horizons :
          on commence par une répétition d’essai, et c’est vous qui décidez de
          rester.
        </p>
        <ul className="border-foreground/20 max-w-140 border-b">
          {FACTS.map((fact) => (
            <li
              key={fact}
              className="border-foreground/20 text-foreground border-t py-3.5 text-lg"
            >
              {fact}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
          <LinkButton size="lg" variant="primary" href="/rejoindre">
            Comment nous rejoindre
            <IoIosArrowRoundForward
              className="-mr-1 ml-1 size-5"
              aria-hidden="true"
            />
          </LinkButton>
          <ArrowLink href="/faq">Questions fréquentes</ArrowLink>
        </div>
      </div>
    </section>
  );
}
