"use server";

import { signIn } from "@/lib/sign-in";

export async function coachLogin(formData: FormData) {
  await signIn(formData, "/coach-center/login", "coach");
}
