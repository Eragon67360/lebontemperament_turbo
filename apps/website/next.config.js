/** @type {import('next').NextConfig} */

import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The monorepo root: Turbopack resolves from it and a standalone build traces
// the files it needs from it.
const monorepoRoot = path.join(__dirname, "..", "..");

const nextConfig = {
  // A self-hosted build (the Dockerfile sets BUILD_STANDALONE=1, see
  // DEPLOYMENT.md) writes a standalone server: .next/standalone holds
  // server.js and only the node_modules it needs. Vercel builds leave it unset.
  // eslint-disable-next-line no-undef
  ...(process.env.BUILD_STANDALONE === "1" && {
    output: "standalone",
    outputFileTracingRoot: monorepoRoot,
  }),
  turbopack: {
    root: monorepoRoot,
    resolveAlias: {
      // `motion/react` binds the full-featured `motion` proxy (drag, layout)
      // eagerly, so every page importing `m` or a hook from it bundled those
      // features. framer-motion (the package `motion` wraps, same version) has
      // a tree-shakeable barrel: only what a page imports is bundled.
      "motion/react": "framer-motion",
    },
  },
  transpilePackages: ["@repo/domain"],
  async redirects() {
    return [
      // The bare domain's redirect to www is in the proxy (lib/bareDomain.ts),
      // so that it carries Strict-Transport-Security: Next sends the
      // redirects below without the headers of headers().
      {
        source: "/nos-concerts",
        destination: "/concerts",
        permanent: true,
      },
      {
        source: "/copie-de-contact",
        destination: "/contact",
        permanent: true,
      },
      {
        source: "/copie-de-nous-decouvrir",
        destination: "/decouvrir",
        permanent: true,
      },
      {
        source: "/copie-de-espace-membres",
        destination: "/membres",
        permanent: true,
      },
      {
        source: "/travail",
        destination: "/membres/travail",
        permanent: true,
      },
      {
        source: "/calendrier",
        destination: "/membres/calendrier",
        permanent: true,
      },
      {
        source: "/liste-des-membres",
        destination: "/membres/membres",
        permanent: true,
      },
      {
        source: "/administration",
        destination: "/membres/administration",
        permanent: true,
      },
      {
        source: "/videos",
        destination: "/galerie#videos",
        permanent: true,
      },
      {
        source: "/questions-pratiques",
        destination: "/decouvrir",
        permanent: true,
      },
      {
        // French legal notice (LCEN art. 6); the German "Impressum" URL stays
        // reachable for old links and search results.
        source: "/impressum",
        destination: "/mentions-legales",
        permanent: true,
      },
      {
        // The general assembly page is now edited in the admin each year.
        source: "/ag-2026",
        destination: "/ag",
        permanent: true,
      },
    ];
  },
  images: {
    remotePatterns: [
      new URL("https://res.cloudinary.com/dlt2j3dld/image/**"),
      // The configured Supabase host, when there is one: the config also
      // loads without NEXT_PUBLIC_SUPABASE_URL (the two hosts below cover the
      // stored image URLs).
      // eslint-disable-next-line no-undef
      ...(process.env.NEXT_PUBLIC_SUPABASE_URL
        ? [
            new URL(
              // eslint-disable-next-line no-undef
              `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/**`,
            ),
          ]
        : []),
      // Both Supabase hosts, whatever NEXT_PUBLIC_SUPABASE_URL says: stored
      // image URLs move from the custom domain (dropped with the Pro plan) to
      // the project's own host, and both must render during the switch.
      new URL(
        "https://fsklunxplbbtzgurwqmc.supabase.co/storage/v1/object/public/**",
      ),
      new URL("https://api.lebontemperament.com/storage/v1/object/public/**"),
    ],
    formats: ["image/webp", "image/avif"],
    minimumCacheTTL: 60,
    // At most 500 MB of optimized images on disk, the least recently used
    // deleted first. Without it Next takes half the free disk measured at
    // start, and the self-hosted server shares one disk between the apps.
    maximumDiskCacheSize: 500_000_000,
    qualities: [25, 50, 75, 90, 100],
  },
  async headers() {
    // The admin's story preview frames the website. A production build allows
    // only the admin's own origin; other builds also allow an admin dev
    // server on this machine (port 3002). Production is APP_ENV on the
    // self-hosted servers, else VERCEL_ENV (@repo/domain/utils/deployEnv,
    // which this file can't import).
    const isProduction =
      // eslint-disable-next-line no-undef
      (process.env.APP_ENV || process.env.VERCEL_ENV) === "production";
    const adminUrl =
      // eslint-disable-next-line no-undef
      process.env.NEXT_PUBLIC_ADMIN_URL ||
      (isProduction
        ? "https://admin.lebontemperament.com"
        : "http://localhost:3002");
    const adminOrigin = new URL(adminUrl).origin;
    const localAdminOrigins = isProduction
      ? []
      : [
          "http://localhost:3002",
          "https://localhost:3002",
          "http://127.0.0.1:3002",
          "https://127.0.0.1:3002",
        ];

    // Build frame-ancestors directive
    const frameAncestors = ["'self'", adminOrigin, ...localAdminOrigins]
      .filter((origin, index, self) => self.indexOf(origin) === index) // Remove duplicates
      .join(" ");

    // No script policy yet: the directives below restrict what needs no
    // inventory of the pages' scripts. No page uses <base>, <object> or
    // <embed>, and every form posts to the site itself (donations are a
    // link to HelloAsso).
    const contentSecurityPolicy = [
      `frame-ancestors ${frameAncestors}`,
      "base-uri 'self'",
      "object-src 'none'",
      "form-action 'self'",
    ].join("; ");

    return [
      {
        // Every path but the Drive file proxy, which sends its own policy
        // per file type (app/api/drive/file/route.ts): a header set here
        // would replace the route's.
        source: "/((?!api/drive/file$).*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `${contentSecurityPolicy};`,
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            // Other sites get the origin only, and nothing from https to
            // http (the browsers' default, stated).
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          // HTTPS only, for two years: the value Vercel added on its own.
          // The self-hosted proxy (Traefik) adds none. Production only, so a
          // local server on https://localhost never pins it.
          ...(isProduction
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000",
                },
              ]
            : []),
        ],
      },
      {
        source: "/api/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
        ],
      },
      // No cache rule for static files: Next already serves the hashed
      // `/_next/static/*` files as immutable, and the files in `public/`
      // (`/img/*`, `/logo.png`, …) keep their names when they are replaced,
      // so they must stay revalidated (Next's default for `public/`).
    ];
  },
  experimental: {
    optimizePackageImports: ["@heroui/react", "react-icons"],
  },
  compiler: {
    // Production builds drop every console call except error and warn, the
    // server's diagnostics in Vercel's runtime logs: log ids and codes there,
    // never personal data (lib/errorCodes.ts).
    removeConsole:
      // eslint-disable-next-line no-undef
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },
  poweredByHeader: false,
  compress: true,
};

export default nextConfig;
