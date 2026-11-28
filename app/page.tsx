import Link from "next/link";
import { BinIcon, ChartIcon, PhoneIcon } from "./components/icons";
import { getLang } from "@/lib/lang";

export default async function Home() {
  const { t } = await getLang();
  return (
    <>
      <h1>{t.homeTitle}</h1>
      <p className="lead">{t.homeIntro}</p>
      <div className="choice-cards">
        <Link href="/checkin" className="choice-card">
          <BinIcon />
          <div>
            <h2>{t.collectorCardTitle}</h2>
            <p>{t.collectorCardText}</p>
          </div>
        </Link>
        <Link href="/dashboard" className="choice-card">
          <ChartIcon />
          <div>
            <h2>{t.jmbCardTitle}</h2>
            <p>{t.jmbCardText}</p>
          </div>
        </Link>
      </div>
      <div className="notice">
        <PhoneIcon />
        <p>
          <strong>{t.residentsTitle}:</strong> {t.residentsText}
        </p>
      </div>
    </>
  );
}
