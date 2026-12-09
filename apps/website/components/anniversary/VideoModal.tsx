"use client";

import VideoFacade from "@/components/VideoFacade";
import { youTubeEmbedUrl } from "@/components/YouTubeVideo";
import { useModalDialog } from "@/hooks/useModalDialog";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { Video } from "@/types/anniversary";
import { extractYouTubeId } from "@repo/domain/utils/youtube";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { FaTimes } from "react-icons/fa";

interface VideoModalProps {
  video: Video;
  onClose: () => void;
}

type Embed = { url: string; provider: string };

/**
 * The numeric id of a Vimeo link (vimeo.com or one of its subdomains, with or
 * without a scheme), read from the parsed host rather than from the text, so a
 * link that only mentions vimeo.com somewhere else is not taken for one.
 */
const vimeoId = (link: string): string | null => {
  const trimmed = link.trim();
  let parsed: URL;
  try {
    parsed = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`,
    );
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  const host = parsed.hostname.toLowerCase();
  if (host !== "vimeo.com" && !host.endsWith(".vimeo.com")) return null;
  return parsed.pathname.split("/").find((part) => /^\d+$/.test(part)) ?? null;
};

/**
 * Player URLs that set no cookie before the visitor plays. YouTube links are
 * read like everywhere else on the site (watch, share, short, Shorts and embed
 * links, with or without a time), so any of them opens the privacy player.
 */
export const getEmbed = (url: string): Embed => {
  const youTubeId = extractYouTubeId(url);
  if (youTubeId) {
    return { url: youTubeEmbedUrl(youTubeId), provider: "YouTube" };
  }
  const videoId = vimeoId(url);
  if (videoId) {
    return {
      url: `https://player.vimeo.com/video/${videoId}?autoplay=1&dnt=1`,
      provider: "Vimeo",
    };
  }
  return { url, provider: "le lecteur externe" };
};

export function VideoModal({ video, onClose }: VideoModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const embed = getEmbed(video.video_url || "");
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // The decorative border turns once every 4 s. Under reduced motion it
  // stands still, with no frame loop behind it.
  const rotate = useMotionValue(0);
  const rotatingBg = useTransform(
    rotate,
    (angle) =>
      `conic-gradient(from ${angle}deg, var(--color-primary), transparent, color-mix(in oklab, var(--color-primary) 55%, white), transparent, var(--color-primary))`,
  );

  useEffect(() => {
    if (shouldReduceMotion) {
      rotate.set(0);
      return;
    }
    const controls = animate(rotate, 360, {
      duration: 4,
      ease: "linear",
      repeat: Infinity,
    });
    return () => controls.stop();
  }, [rotate, shouldReduceMotion]);

  // Escape, focus in, Tab kept inside, focus back on close, no scroll behind.
  useModalDialog(dialogRef, true, onClose);

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabIndex={-1}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        layout
        initial={{
          scale: shouldReduceMotion ? 1 : 0.9,
          opacity: 0,
          y: shouldReduceMotion ? 0 : 20,
        }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{
          scale: shouldReduceMotion ? 1 : 0.9,
          opacity: 0,
          y: shouldReduceMotion ? 0 : 20,
        }}
        transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
        className="relative w-full max-w-4xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative rounded-lg p-1">
          <motion.div
            className="absolute inset-0 rounded-lg"
            style={{ background: rotatingBg, zIndex: 0 }}
          />
          <VideoFacade
            embedUrl={embed.url}
            provider={embed.provider}
            title={video.title}
            poster={video.thumbnail_url || undefined}
            className="z-[1] aspect-video rounded-md"
          />
        </div>

        <div className="mt-4 text-center">
          <p className="text-primary-300 mb-2 text-xs font-semibold tracking-wider uppercase">
            {video.category}
            {video.year && ` • ${video.year}`}
          </p>
          <h3 id={titleId} className="text-xl font-medium text-white">
            {video.title}
          </h3>
          <p className="mx-auto mt-2 max-w-2xl text-sm font-light text-white/75">
            {video.description}
          </p>
        </div>
      </motion.div>

      <button
        onClick={onClose}
        className="absolute top-4 right-4 rounded-full bg-black/20 p-2 text-white/60 transition-colors hover:text-white"
        aria-label="Fermer la vidéo"
      >
        <FaTimes />
      </button>
    </motion.div>
  );
}
