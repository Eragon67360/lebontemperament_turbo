import type { HomeRecording } from "@/components/home/HomeRecordings";
import HomeContent from "@/components/HomeContent";
import { listAnnouncements } from "@/lib/announcements";
import { getCurrentAssembly } from "@/lib/generalAssemblies";
import { homeNextDate, type HomeNextDate } from "@/lib/homeNextDate";
import cds from "@/public/json/cds.json";
import type { ConcertProject } from "@/types/projects";
import { createPublicClient } from "@/utils/supabase/public";
import { parisToday } from "@repo/domain/utils/parisDay";
import {
  PROJECT_STORY_COLUMNS,
  transformProjectForFrontend,
  type ProjectStory,
} from "@repo/domain/utils/projects";
import { Metadata } from "next";

// The concert-story teaser, the next concert, the general assembly and the
// announcements are the page's only data (anon key, no cookies): prerendered, served from the cache
// for five minutes or until an admin edit calls /api/revalidate.
export const revalidate = 300;

export const metadata: Metadata = {
  title: {
    absolute: "Ensemble Vocal et Instrumental à Saverne | Le Bon Tempérament",
  },
  description:
    "Découvrez Le Bon Tempérament, ensemble vocal et instrumental renommé à Saverne depuis 1987. Concerts de musique classique, opéras baroques, CDs et événements musicaux en Alsace. Rejoignez-nous pour vivre la passion de la musique classique.",
  keywords:
    "Le Bon Tempérament, ensemble vocal instrumental, musique classique Saverne, concerts baroque, opéra classique, chœur Alsace, Simone Duclos, musique française",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: `${process.env.NEXT_PUBLIC_BASE_URL}/`,
    siteName: "Le Bon Tempérament",
    title: "Le Bon Tempérament - Ensemble vocal et instrumental à Saverne",
    description:
      "Découvrez Le Bon Tempérament, ensemble vocal et instrumental renommé à Saverne depuis 1987. Concerts de musique classique, opéras baroques et événements musicaux.",
  },
  alternates: {
    canonical: "/",
  },
};

// The four latest stories, like ProjectViewer used to fetch from /api/projects.
async function getLatestStories(): Promise<ConcertProject[] | undefined> {
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("projects")
      .select(PROJECT_STORY_COLUMNS)
      .order("display_order", { ascending: false })
      .order("date", { ascending: false })
      .limit(4);
    if (error) throw error;
    return (data || []).map((p: ProjectStory) =>
      transformProjectForFrontend(p),
    );
  } catch (error) {
    // Unreachable database (CI builds with placeholder credentials): the
    // teaser loads in the browser as before; ISR fills it in afterwards.
    console.error("Error loading concert stories for the home page:", error);
    return undefined;
  }
}

// The newest published AG; the button shows until its day (HomeContent).
async function getAssemblyHeldAt(): Promise<string | null> {
  const assembly = await getCurrentAssembly(createPublicClient());
  return assembly?.heldAt ?? null;
}

// What the band under the hero says: the next concert from today (the Paris
// day, like the agenda), or the last one when nothing is announced.
const HOME_CONCERT_COLUMNS = "name, date, time, place, city";

async function getNextDate(): Promise<HomeNextDate> {
  try {
    const supabase = createPublicClient();
    const today = parisToday();
    const [next, last] = await Promise.all([
      supabase
        .from("concerts")
        .select(HOME_CONCERT_COLUMNS)
        .gte("date", today)
        .order("date", { ascending: true })
        .order("time", { ascending: true })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("concerts")
        .select(HOME_CONCERT_COLUMNS)
        .lt("date", today)
        .order("date", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if (next.error) throw next.error;
    return homeNextDate(next.data, last.data);
  } catch (error) {
    // Unreachable database: the band says the season is being prepared.
    console.error("Error loading the next concert for the home page:", error);
    return homeNextDate(null, null);
  }
}

// The albums of /concerts/autres, in the order of their cards: covers and
// titles only, so the track lists stay out of the page's payload.
const recordings: HomeRecording[] = [...cds]
  .sort((a, b) => a.cardOrder - b.cardOrder)
  .map((cd) => ({
    slug: cd.slug,
    title: cd.title,
    image: cd.image,
    year: cd.releaseDate.match(/\d{4}/)?.[0] ?? null,
  }));

const Home = async () => {
  const [stories, assemblyHeldAt, announcements, nextDate] = await Promise.all([
    getLatestStories(),
    getAssemblyHeldAt(),
    listAnnouncements(createPublicClient(), "home"),
    getNextDate(),
  ]);
  return (
    <>
      <HomeContent
        stories={stories}
        assemblyHeldAt={assemblyHeldAt}
        announcements={announcements}
        nextDate={nextDate}
        recordings={recordings}
      />
    </>
  );
};

export default Home;
