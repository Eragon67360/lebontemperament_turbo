import { defineConfig } from "@playwright/test";
import dotenv from "dotenv";
// Local env, then repo-root env as fallback (Supabase URL/service key for the
// teardown sweeper already live in the root .env.local used by the apps).
// Merge manually: first file wins per key, but empty placeholder values are
// skipped so a fallback file can still supply the real value.
import { existsSync, readFileSync } from "node:fs";
import { basicAuthFor, protectionHeaders } from "./protection.js";

for (const path of [".env.local", ".env", "../../.env.local"]) {
  if (!existsSync(path)) continue;
  for (const [key, value] of Object.entries(dotenv.parse(readFileSync(path)))) {
    if (value !== "" && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

const websiteURL =
  process.env.WEBSITE_URL ?? "https://dev.lebontemperament.com";
const adminURL =
  process.env.ADMIN_URL || "https://admin-dev.lebontemperament.com";

// Logged-in pages show real members, and CI artifacts of this public repo
// can be downloaded by anyone signed in to GitHub (#488): in CI the logged-in
// projects record no screenshot, video or trace. Locally they still do.
const loggedInCapture = process.env.CI
  ? ({ trace: "off", video: "off", screenshot: "off" } as const)
  : {};
// A trace keeps every request with its headers, staging's basic-auth
// credentials and the preview bypass header included: in CI the public
// project records screenshots and videos, but no trace.
const publicCapture = process.env.CI ? ({ trace: "off" } as const) : {};

export default defineConfig({
  testDir: "./tests",
  globalSetup: "./global-setup.ts",
  globalTeardown: "./global-teardown.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // "github" turns failures into check annotations, readable without
  // downloading the report artifacts. The first one keeps page snapshots out
  // of the error-context.md files that the uploaded reports carry.
  reporter: process.env.CI
    ? [["./reporters/redact-error-context.ts"], ["blob"], ["github"]]
    : "html",
  use: {
    trace: "retain-on-failure",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "website",
      testDir: "./tests/website",
      use: {
        baseURL: websiteURL,
        extraHTTPHeaders: protectionHeaders,
        httpCredentials: basicAuthFor(websiteURL),
        ...publicCapture,
      },
    },
    {
      name: "admin",
      testDir: "./tests/admin",
      use: {
        baseURL: adminURL,
        storageState: ".auth/admin.json",
        // Admins work in Paris time; the date pickers and the « today » the
        // write tests pick must match the admin's Paris day.
        timezoneId: "Europe/Paris",
        extraHTTPHeaders: protectionHeaders,
        httpCredentials: basicAuthFor(adminURL),
        ...loggedInCapture,
      },
    },
    {
      name: "website-members",
      testDir: "./tests/website-members",
      use: {
        baseURL: websiteURL,
        storageState: ".auth/website.json",
        extraHTTPHeaders: protectionHeaders,
        httpCredentials: basicAuthFor(websiteURL),
        ...loggedInCapture,
      },
    },
  ],
});
