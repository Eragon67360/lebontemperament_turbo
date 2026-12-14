import CloudinaryImage from "@/components/CloudinaryImage";
import {
  ArrowLink,
  Eyebrow,
  HOME_COLUMN,
  SectionTitle,
} from "@/components/home/parts";
import { LinkButton } from "@/components/LinkButton";
import RouteNames from "@/utils/routes";
import { RoundedSize } from "@/utils/types";

/** An album as the home page shows it (app/page.tsx reads public/json/cds.json). */
export type HomeRecording = {
  slug: string;
  title: string;
  /** Cloudinary public id of the cover. */
  image: string;
  /** The release year, when the release date names one. */
  year: string | null;
};

const RECORDINGS_PAGE = "/concerts/autres";

/** « Nos enregistrements »: the album covers, whole, and where to order. */
export default function HomeRecordings({
  recordings,
}: {
  recordings: HomeRecording[];
}) {
  return (
    <section
      aria-labelledby="recordings-title"
      className="border-separator bg-background w-full border-t py-16 lg:py-22"
    >
      <div
        className={`${HOME_COLUMN} grid gap-10 lg:grid-cols-[25rem_1fr] lg:items-start lg:gap-16`}
      >
        <div className="flex flex-col gap-5">
          <Eyebrow>À écouter</Eyebrow>
          <SectionTitle id="recordings-title">Nos enregistrements</SectionTitle>
          <p className="text-muted text-[1.0625rem] leading-relaxed">
            Les albums de nos programmes se commandent en ligne, en version
            dématérialisée.
          </p>
          <div className="flex flex-col items-start gap-3 pt-1">
            <LinkButton size="lg" variant="outline" href={RECORDINGS_PAGE}>
              Commander un album
            </LinkButton>
            <ArrowLink href={RouteNames.GALERIE.ROOT}>
              Voir les vidéos de concert
            </ArrowLink>
          </div>
        </div>
        {recordings.length > 0 && (
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:gap-6">
            {recordings.map((recording) => (
              <li key={recording.slug} className="flex flex-col gap-3">
                <CloudinaryImage
                  src={recording.image}
                  alt={`Pochette de l’album ${recording.title}`}
                  width={425}
                  height={425}
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 215px"
                  rounded={RoundedSize.MD}
                  className="aspect-square w-full object-cover"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-foreground text-lg leading-snug font-medium">
                    {recording.title}
                  </span>
                  {recording.year && (
                    <span className="text-muted text-[0.9375rem]">
                      {recording.year}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
