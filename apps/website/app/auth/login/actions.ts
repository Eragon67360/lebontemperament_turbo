"use server";

import { isSignInRateLimited } from "@/lib/formRateLimit";
import { signInMember, type SignInResult } from "@/lib/memberSession";
import { createClient } from "@/utils/supabase/server";
import { ERROR_CODES } from "@repo/domain/consts/errorMessages";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

export async function login(formData: FormData): Promise<SignInResult> {
  const email = formData.get("email");
  const password = formData.get("password");
  const dataForm = {
    email: typeof email === "string" ? email : "",
    password: typeof password === "string" ? password : "",
  };

  // Per IP address and per e-mail address, before Supabase is asked (it sees
  // this server's address for every visitor). Past either limit the answer
  // is the usual INVALID_CREDENTIALS, whatever the password.
  if (await isSignInRateLimited(await headers(), dataForm.email)) {
    return { error: ERROR_CODES.INVALID_CREDENTIALS };
  }

  const supabase = await createClient();

  // Only a member keeps the session: an account without a profile row is
  // signed out again (PROFILE_NOT_FOUND).
  const result = await signInMember(supabase, dataForm);

  if (result.success) revalidatePath("/", "layout");
  return result;
}
