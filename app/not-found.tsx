import Link from "next/link";
import { getLang } from "@/lib/lang";

export default async function NotFound() {
  const { t } = await getLang();
  return (
    <>
      <h1>{t.notFound}</h1>
      <p>
        <Link href="/">{t.goHome}</Link>
      </p>
    </>
  );
}
