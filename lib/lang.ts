import "server-only";
import { cookies } from "next/headers";
import { DICTS, LANG_COOKIE, parseLang, type Dict, type Lang } from "./i18n";

export async function getLang(): Promise<{ lang: Lang; t: Dict }> {
  const lang = parseLang((await cookies()).get(LANG_COOKIE)?.value);
  return { lang, t: DICTS[lang] };
}
