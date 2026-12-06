import { getActiveFloors, getSmsSettings } from "../../actions";
import { ManualAlertForm, SmsSettingsForm } from "../dashboard-controls";
import { getLang } from "@/lib/lang";

export const dynamic = "force-dynamic";

export default async function SmsPage() {
  const { lang, t } = await getLang();
  const [activeFloors, smsSettings] = await Promise.all([getActiveFloors(), getSmsSettings()]);
  return (
    <>
      <ManualAlertForm lang={lang} floors={activeFloors} />
      <section className="panel" aria-labelledby="reminder-heading">
        <h2 id="reminder-heading">{t.reminderTitle}</h2>
        <SmsSettingsForm lang={lang} settings={smsSettings} />
      </section>
    </>
  );
}
