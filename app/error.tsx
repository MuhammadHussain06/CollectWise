"use client";

import { useEffect } from "react";
import { AlertIcon } from "./components/icons";
import { DICTS, LANG_COOKIE, parseLang } from "@/lib/i18n";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const cookie = typeof document === "undefined" ? "" : document.cookie;
  const lang = parseLang(cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=([^;]+)`))?.[1]);
  const t = DICTS[lang];

  return (
    <div className="panel" role="alert">
      <p className="message error">
        <AlertIcon />
        {t.loadError}
      </p>
      <button type="button" className="button" onClick={reset}>
        {t.tryAgain}
      </button>
    </div>
  );
}
