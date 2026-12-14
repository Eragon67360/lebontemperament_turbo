"use client";

import CloudinaryImage from "@/components/CloudinaryImage";
import {
  ArrowLink,
  Eyebrow,
  HOME_COLUMN,
  SectionTitle,
} from "@/components/home/parts";
import { ConcertProject } from "@/types/projects";
import { RoundedSize } from "@/utils/types";
import { Skeleton } from "@heroui/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { IoIosArrowRoundForward } from "react-icons/io";
import { IoImageOutline } from "react-icons/io5";

type ProjectViewerProps = {
  /** Loaded on the server by the page; when missing, fetched from /api/projects. */
  initialStories?: ConcertProject[];
};

const storyTitle = (story: ConcertProject) =>
  `${story.name} ${story.subName || ""}`.trim();

const storyYear = (story: ConcertProject) => new Date(story.date).getFullYear();

const YEAR_CLASS =
  "text-primary-text text-[0.8125rem] leading-5 font-medium tracking-[0.17em]";

// One link per story, on its title, stretched over the whole block: a screen
// reader hears the title once, and the photo is clickable too.
const STRETCHED_LINK =
  "after:absolute after:inset-0 after:content-[''] group-hover:underline";

/**
 * The story's concert photo (its banner, like the agenda's cards), else its
 * poster image; decorative, since the title next to it names the story.
 */
function StoryPhoto({
  story,
  sizes,
  width,
  className,
}: {
  story: ConcertProject;
  sizes: string;
  /** The largest width the photo is drawn at, for the banner's rendition. */
  width: number;
  className: string;
}) {
  return (
    <div
      className={`bg-surface-secondary relative overflow-hidden rounded-md ${className}`}
    >
      {story.banniere?.url ? (
        <CloudinaryImage
          src={story.banniere.url}
          alt=""
          width={width}
          height={Math.round((width * 2) / 3)}
          sizes={sizes}
          rounded={RoundedSize.NONE}
          className="h-full w-full object-cover"
        />
      ) : story.image ? (
        <Image
          src={story.image}
          alt=""
          fill
          className="object-cover"
          sizes={sizes}
        />
      ) : (
        <span className="text-muted flex h-full items-center justify-center">
          <IoImageOutline className="size-10" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

/**
 * The home page's concert stories section: the latest one large, with its
 * photo, and the three before it as a list beside it. Nothing is drawn, not
 * even the heading, when there is no story to show.
 */
const ProjectViewer = ({ initialStories }: ProjectViewerProps) => {
  const [stories, setStories] = useState<ConcertProject[]>(
    initialStories ?? [],
  );
  const [loading, setLoading] = useState(!initialStories);

  useEffect(() => {
    if (initialStories) return;
    const fetchStories = async () => {
      try {
        const response = await fetch("/api/projects");
        if (!response.ok) throw new Error("Failed to fetch concert stories");
        const data = await response.json();
        setStories(Array.isArray(data) ? data.slice(0, 4) : []);
      } catch (error) {
        console.error("Error fetching concert stories:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStories();
  }, [initialStories]);

  const [latest, ...others] = stories;
  if (!loading && !latest) return null;

  return (
    <section
      aria-labelledby="concert-stories-title"
      className="bg-background w-full py-16 lg:py-22"
    >
      <div className={HOME_COLUMN}>
        <div className="mb-9 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8 lg:mb-11">
          <div className="flex flex-col gap-3">
            <Eyebrow>Nos derniers programmes</Eyebrow>
            <SectionTitle id="concert-stories-title">
              Histoires de concerts
            </SectionTitle>
          </div>
          <ArrowLink href="/concerts#histoires">Toutes les histoires</ArrowLink>
        </div>
        {latest ? (
          <StoryList latest={latest} others={others} />
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1.18fr_1fr] lg:gap-14">
            <Skeleton className="aspect-3/2 w-full rounded-md" />
            <div className="flex flex-col gap-5">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-30 rounded-md" />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

function StoryList({
  latest,
  others,
}: {
  latest: ConcertProject;
  others: ConcertProject[];
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[1.18fr_1fr] lg:items-start lg:gap-14">
      <article className="group relative flex flex-col gap-4">
        <StoryPhoto
          story={latest}
          sizes="(max-width: 1024px) 100vw, 600px"
          width={1200}
          className="aspect-3/2 w-full"
        />
        <div className="flex flex-col gap-2">
          <span className={YEAR_CLASS}>{storyYear(latest)}</span>
          <h3 className="text-foreground text-2xl leading-tight tracking-[-0.01em] lg:text-3xl">
            <Link href={`/concerts/${latest.slug}`} className={STRETCHED_LINK}>
              {storyTitle(latest)}
            </Link>
          </h3>
        </div>
        {latest.explanation && (
          <p className="text-muted line-clamp-3 max-w-155 text-[1.0625rem] leading-relaxed">
            {latest.explanation}
          </p>
        )}
        <span
          aria-hidden="true"
          className="text-primary-text inline-flex items-center gap-1 text-base font-medium"
        >
          Lire l’histoire
          <IoIosArrowRoundForward className="size-6" />
        </span>
      </article>

      {others.length > 0 && (
        <ul className="border-separator flex flex-col border-b">
          {others.map((story) => (
            <li key={story.slug} className="border-separator border-t">
              <article className="group relative grid grid-cols-[7rem_1fr] items-center gap-4 py-5 sm:grid-cols-[11rem_1fr] sm:gap-6">
                <StoryPhoto
                  story={story}
                  sizes="(max-width: 640px) 112px, 176px"
                  width={352}
                  className="aspect-3/2 w-full"
                />
                <div className="flex min-w-0 flex-col gap-1.5">
                  <span className={YEAR_CLASS}>{storyYear(story)}</span>
                  <h3 className="text-foreground text-lg leading-snug font-medium sm:text-xl">
                    <Link
                      href={`/concerts/${story.slug}`}
                      className={STRETCHED_LINK}
                    >
                      {storyTitle(story)}
                    </Link>
                  </h3>
                  {story.explanation && (
                    <p className="text-muted line-clamp-2 text-base leading-normal max-sm:hidden">
                      {story.explanation}
                    </p>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ProjectViewer;
