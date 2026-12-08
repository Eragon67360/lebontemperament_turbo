import {
  brandImage,
  OG_CONTENT_TYPE,
  OG_SIZE,
  storyImage,
} from "@/lib/og/cards";
import { fetchStory } from "@/lib/og/data";
import { isStorySlug } from "@/lib/storySlug";
import { notFound } from "next/navigation";

// Rendered on demand for each story and cached like the story page.
export const revalidate = 300;

export const alt = "Histoire de concert du Bon Tempérament";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/**
 * Only an existing story gets a card. A slug no story can have is a 404
 * before any read, and so is a slug no story has: a small cached 404, never
 * a rendered image. When the story can't be read, the brand card stands in.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isStorySlug(slug)) notFound();

  const lookup = await fetchStory(slug);
  if (lookup.status === "missing") notFound();
  return lookup.status === "found"
    ? storyImage(lookup.story, `/concerts/${slug}`)
    : brandImage();
}

// No story is prerendered: each card is drawn on its first request, then
// served from the cache like the story page (ISR).
export function generateStaticParams() {
  return [];
}
