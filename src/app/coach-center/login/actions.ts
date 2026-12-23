"use server";

import { signIn } from "@/lib/auth/sign-in";
import { applyPath } from "@/lib/route-id";

export async function coachLogin(formData: FormData) {
  await signIn(formData, "/coach-center/login", "coach", applyPath(formData.get("next")));
}
