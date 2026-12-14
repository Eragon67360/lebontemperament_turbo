"use client";

import HomeAbout from "@/components/home/HomeAbout";
import HomeContact from "@/components/home/HomeContact";
import HomeHero from "@/components/home/HomeHero";
import HomeJoin from "@/components/home/HomeJoin";
import HomeNextDate from "@/components/home/HomeNextDate";
import HomeRecordings, {
  type HomeRecording,
} from "@/components/home/HomeRecordings";
import ProjectViewer from "@/components/ProjectViewer";
import type { Announcement } from "@/lib/announcements";
import type { HomeNextDate as NextDate } from "@/lib/homeNextDate";
import type { ConcertProject } from "@/types/projects";

type HomeContentProps = {
  /** Latest concert stories, loaded by the page on the server. */
  stories?: ConcertProject[];
  /** Start of the newest published general assembly (admin), if any. */
  assemblyHeldAt?: string | null;
  /** Home announcements (admin › Site public › Annonces). */
  announcements?: Announcement[];
  /** The next concert, or that the season is being prepared (lib/homeNextDate). */
  nextDate?: NextDate;
  /** The albums of /concerts/autres, covers and titles only. */
  recordings?: HomeRecording[];
};

/**
 * The home page, top to bottom: the concert photo with the name and the two
 * main actions, what comes next, the latest concert stories, who the
 * ensemble is, how to join, the recordings, and how to write or follow.
 */
const HomeContent = ({
  stories,
  assemblyHeldAt,
  announcements = [],
  nextDate = { kind: "preparing", lastConcert: null },
  recordings = [],
}: HomeContentProps) => {
  return (
    <div className="flex w-full flex-col">
      <HomeHero assemblyHeldAt={assemblyHeldAt} announcements={announcements} />
      <HomeNextDate nextDate={nextDate} />

      <ProjectViewer initialStories={stories} />

      <HomeAbout />
      <HomeJoin />
      <HomeRecordings recordings={recordings} />
      <HomeContact />
    </div>
  );
};

export default HomeContent;
