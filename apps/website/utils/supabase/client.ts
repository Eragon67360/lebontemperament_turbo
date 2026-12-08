import type { Database } from "@repo/domain/database.types";
import { createBrowserClient } from "@supabase/ssr";
import { browserCookieOptions } from "./cookieOptions";

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: browserCookieOptions(),
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    },
  );
}
