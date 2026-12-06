"use client";

import { useActionState, useState } from "react";
import { submitDemoReplyAction } from "../form-actions";
import { CheckIcon } from "../components/icons";
import { DICTS, type Lang } from "@/lib/i18n";

type State = { sent: string[]; error: string | null };

export function TryClient({ lang, message }: { lang: Lang; message: string }) {
  const t = DICTS[lang];
  const [draft, setDraft] = useState("");
  const [state, formAction, pending] = useActionState(
    async (previous: State, formData: FormData): Promise<State> => {
      const reply = String(formData.get("reply") ?? "");
      const result = await submitDemoReplyAction(reply);
      if (!result.ok) return { ...previous, error: t.errors[result.error] };
      setDraft("");
      return { sent: [...previous.sent, reply.trim()], error: null };
    },
    { sent: [], error: null },
  );

  return (
    <div className="phone" aria-label={t.tryPhoneLabel}>
      <div className="phone-head">CollectWise</div>
      <div className="phone-thread" aria-live="polite">
        <p className="bubble in">{message}</p>
        {state.sent.map((reply, index) => (
          <p key={index} className="bubble out">
            {reply}
          </p>
        ))}
        {state.sent.length ? (
          <p className="message success try-sent">
            <CheckIcon />
            {t.trySent}
          </p>
        ) : null}
      </div>
      <form action={formAction} className="phone-compose">
        <label className="visually-hidden" htmlFor="reply">
          {t.tryReplyLabel}
        </label>
        <input
          id="reply"
          name="reply"
          type="text"
          maxLength={160}
          placeholder={t.tryPlaceholder}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          required
        />
        <button type="submit" className="button" disabled={pending || !draft.trim()}>
          {pending ? t.saving : t.trySend}
        </button>
      </form>
      {state.error ? (
        <p className="message error" role="alert">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
