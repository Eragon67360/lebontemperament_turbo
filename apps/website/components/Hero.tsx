"use client";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { RoundedSize } from "@/utils/types";
import { m, useScroll, useTransform } from "motion/react";
import { useEffect, useState } from "react";
import CloudinaryImage from "./CloudinaryImage";
import { useOverPhotoHero } from "./navigation/OverPhotoHeader";

interface HeroProps {
  title: string;
  subtitle?: string;
  description?: string;
  bannerSrc?: string;
  dataTestId?: string;
}

const Hero: React.FC<HeroProps> = ({
  title,
  subtitle,
  description,
  bannerSrc,
  dataTestId = "hero",
}) => {
  const prefersReducedMotion = useReducedMotion();
  const hasPhoto = Boolean(bannerSrc);
  // The site header turns transparent and white over the banner; without
  // one it stays solid (OverPhotoHeader).
  useOverPhotoHero(hasPhoto);
  // Over the banner, white text lifted by a shadow; without one, the page's
  // own text colours on its background.
  const titleClass = hasPhoto ? "text-white drop-shadow-lg" : "text-foreground";
  const descriptionClass = hasPhoto
    ? "text-white/90 drop-shadow-md"
    : "text-muted";
  // Must render identically on server and client: measure in the effect below.
  const [maxScrollPx, setMaxScrollPx] = useState<number>(600);

  useEffect(() => {
    const onResize = () =>
      setMaxScrollPx(Math.max(window.innerHeight * 0.6, 200));
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const { scrollY } = useScroll();
  const animatedScale = useTransform(scrollY, [0, maxScrollPx], [1, 0.82]);
  const animatedOpacity = useTransform(scrollY, [0, maxScrollPx], [1, 0.2]);
  const scale = prefersReducedMotion ? 1 : animatedScale;
  const opacity = prefersReducedMotion ? 1 : animatedOpacity;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: prefersReducedMotion ? 0.1 : 0.8,
        ease: "easeOut" as const,
        staggerChildren: prefersReducedMotion ? 0 : 0.2,
      },
    },
  };

  const textVariants = {
    hidden: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : 30,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: prefersReducedMotion ? 0.1 : 0.6,
        ease: "easeOut" as const,
      },
    },
  };

  const imageVariants = {
    hidden: {
      opacity: 0,
      scale: prefersReducedMotion ? 1 : 1.05,
    },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: prefersReducedMotion ? 0.1 : 1.2,
        ease: "easeOut" as const,
      },
    },
  };

  // Function to handle smooth scrolling
  const handleScroll = () => {
    window.scrollBy({
      top: window.innerHeight,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <m.section
      className="fixed top-0 left-0 z-0 flex h-screen w-full items-center justify-center overflow-hidden"
      data-testid={dataTestId}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      aria-labelledby="hero-title"
    >
      {bannerSrc && (
        <m.div className="absolute inset-0 z-0" variants={imageVariants}>
          <CloudinaryImage
            src={bannerSrc}
            alt=""
            width={2000}
            height={800}
            rounded={RoundedSize.NONE}
            className="h-full w-full object-cover"
            priority={true}
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/75" aria-hidden="true" />
        </m.div>
      )}

      {/* Content */}
      <div className="relative z-0 container mx-auto px-4 text-center">
        <m.div
          className="mx-auto max-w-4xl"
          style={{
            scale,
            opacity,
            transformOrigin: "center",
            willChange: "transform, opacity",
          }}
          variants={textVariants}
        >
          {/* One H1 holding title and subtitle; the spans keep the former h1/h2 styling. */}
          <h1 id="hero-title">
            <span
              className={`text-title mb-4 block leading-none font-light ${titleClass}`}
            >
              {title}
            </span>
            {subtitle && (
              <m.span
                className={`text-title mb-6 block leading-none font-bold ${titleClass}`}
                variants={textVariants}
              >
                {subtitle}
              </m.span>
            )}
          </h1>
          {description && (
            <m.p
              className={`mx-auto max-w-2xl text-lg leading-relaxed md:text-xl ${descriptionClass}`}
              variants={textVariants}
            >
              {/* Plain text, as everywhere else this field is shown. */}
              {description}
            </m.p>
          )}
        </m.div>
      </div>

      {/* Decorative elements for visual interest */}
      <m.div
        className="absolute right-0 bottom-0 left-0 h-16 bg-gradient-to-t from-black/20 to-transparent"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: prefersReducedMotion ? 0.1 : 1, delay: 0.5 }}
        aria-hidden="true"
      />

      {/* Pulsing Arrow */}
      <button
        type="button"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 transform cursor-pointer"
        onClick={handleScroll}
        aria-label="Défiler vers le contenu"
      >
        <m.div
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg"
          animate={prefersReducedMotion ? { y: 0 } : { y: [0, 10, 0] }}
          transition={{
            duration: 1.5,
            repeat: prefersReducedMotion ? 0 : Infinity,
            ease: "easeInOut",
          }}
        >
          <svg
            className="h-6 w-6 text-black"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </m.div>
      </button>
    </m.section>
  );
};

export default Hero;
