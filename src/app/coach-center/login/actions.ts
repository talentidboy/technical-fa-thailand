"use server";

import { signIn } from "@/lib/auth/sign-in";

export async function coachLogin(formData: FormData) {
  await signIn(formData, "/coach-center/login", "coach");
}
