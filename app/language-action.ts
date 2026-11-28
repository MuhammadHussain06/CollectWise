"use server";

import { cookies } from "next/headers";
import { LANG_COOKIE, parseLang } from "@/lib/i18n";

export async function setLanguage(formData: FormData): Promise<void> {
  (await cookies()).set(LANG_COOKIE, parseLang(String(formData.get("lang"))), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
