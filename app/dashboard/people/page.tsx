import { getActiveFloors, getPeople } from "../../actions";
import { PeopleManager } from "../dashboard-controls";
import { getLang } from "@/lib/lang";

export const dynamic = "force-dynamic";

export default async function PeoplePage() {
  const { lang } = await getLang();
  const [people, activeFloors] = await Promise.all([getPeople(), getActiveFloors()]);
  return <PeopleManager lang={lang} people={people} floors={activeFloors} />;
}
