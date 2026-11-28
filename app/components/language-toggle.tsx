import { setLanguage } from "../language-action";
import type { Lang } from "@/lib/i18n";

const OPTIONS: { lang: Lang; label: string; name: string }[] = [
  { lang: "en", label: "EN", name: "English" },
  { lang: "ms", label: "BM", name: "Bahasa Melayu" },
];

export function LanguageToggle({ current, label }: { current: Lang; label: string }) {
  return (
    <form action={setLanguage} className="lang-toggle" role="group" aria-label={label}>
      {OPTIONS.map((option) => (
        <button
          key={option.lang}
          type="submit"
          name="lang"
          value={option.lang}
          lang={option.lang}
          aria-label={option.name}
          aria-pressed={current === option.lang}
        >
          {option.label}
        </button>
      ))}
    </form>
  );
}
