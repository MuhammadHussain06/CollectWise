import { getDemoFloor } from "../actions";
import { TryClient } from "./try-client";
import { getLang } from "@/lib/lang";
import { collectedMessage } from "@/lib/sms-text";

export const dynamic = "force-dynamic";

export default async function TryPage() {
  const [{ lang, t }, floor] = await Promise.all([getLang(), getDemoFloor()]);
  const message = collectedMessage(floor?.floor_number ?? 1, new Date().toISOString());

  return (
    <>
      <h1>{t.tryTitle}</h1>
      <p className="lead">{t.tryIntro}</p>
      <TryClient lang={lang} message={message} />
      <p className="muted try-note">{t.tryNote}</p>
    </>
  );
}
