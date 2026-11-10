"use client";

import { useActionState } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@eset/shared/i18n/config";
import { subscribeNewsletter, type SignupState } from "@/server/newsletter-actions";

// Footer newsletter sign-up. Double opt-in: the server sends a confirmation
// email and nobody is added until they click it. Styled for the dark footer
// with the site's own tokens; layout is left to the footer.

export function NewsletterSignup({ locale, t }: { locale: Locale; t: Dictionary["newsletter"] }) {
  const [state, action, pending] = useActionState<SignupState, FormData>(subscribeNewsletter, undefined);

  if (state?.ok)
    return (
      <div role="status" className="text-sm text-paper">
        <p>{t.success}</p>
        {state.devLink && (
          <p className="mt-2 text-xs text-forest-300">
            Dev only (email isn’t set up):{" "}
            <a href={state.devLink} className="link break-all underline">
              confirm link
            </a>
          </p>
        )}
      </div>
    );

  return (
    <form action={action} className="max-w-sm" aria-labelledby="newsletter-title">
      <p id="newsletter-title" className="eyebrow text-forest-300!">
        {t.title}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-forest-300">{t.body}</p>
      <input type="hidden" name="locale" value={locale} />
      <div aria-hidden className="absolute -start-[9999px] h-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="newsletter-email">
          {t.emailLabel}
        </label>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          placeholder={t.placeholder}
          defaultValue={state?.email}
          aria-invalid={state?.error === "invalid" || undefined}
          className="h-12 min-w-0 flex-1 rounded-[2px] border border-white/15 bg-white/5 px-3 text-sm text-paper placeholder:text-forest-300/70 focus:border-paper focus:outline-none"
          dir="ltr"
        />
        <button type="submit" disabled={pending} className="btn btn-light shrink-0 disabled:opacity-60">
          {pending ? t.sending : t.submit}
        </button>
      </div>
      {state?.error ? (
        <p role="alert" className="mt-2 text-xs text-paper">
          {state.error === "invalid" ? t.invalid : t.error}
        </p>
      ) : (
        <p className="mt-2 text-xs text-forest-300">{t.consent}</p>
      )}
    </form>
  );
}
