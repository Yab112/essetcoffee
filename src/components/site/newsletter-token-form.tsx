"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { confirmSubscription, unsubscribeNewsletter, type TokenState } from "@/server/newsletter-actions";
import { Arrow } from "./icons";

// The confirm and unsubscribe pages. The token comes from the link in the
// email (?t=…); the change only happens when the person presses the button,
// so link scanners that open every URL in an email can't trigger it.

type Labels = { title: string; body: string; button: string; done: string; doneBody: string; invalid: string };

export function NewsletterTokenForm({ kind, labels, homeHref, backLabel }: { kind: "confirm" | "unsubscribe"; labels: Labels; homeHref: string; backLabel: string }) {
  const token = useSearchParams().get("t") ?? "";
  const [state, action, pending] = useActionState<TokenState, FormData>(kind === "confirm" ? confirmSubscription : unsubscribeNewsletter, undefined);
  const invalid = !token || state?.invalid;

  return (
    <section className="wrap flex min-h-[60vh] flex-col justify-center pt-[calc(var(--header-h)+4rem)] pb-20">
      <p className="eyebrow">{labels.title}</p>
      {state?.ok ? (
        <div role="status">
          <h1 className="mt-5 max-w-2xl font-display text-display-md text-balance">{labels.done}</h1>
          <p className="mt-6 max-w-xl text-lead text-ink-soft">{labels.doneBody}</p>
        </div>
      ) : invalid ? (
        <div>
          <h1 className="mt-5 max-w-2xl font-display text-display-md text-balance">{labels.title}</h1>
          <p role="alert" className="mt-6 max-w-xl text-lead text-ink-soft">
            {labels.invalid}
          </p>
        </div>
      ) : (
        <form action={action}>
          <h1 className="mt-5 max-w-2xl font-display text-display-md text-balance">{labels.title}</h1>
          <p className="mt-6 max-w-xl text-lead text-ink-soft">{labels.body}</p>
          <input type="hidden" name="t" value={token} />
          <button type="submit" disabled={pending} className="btn btn-primary mt-10 disabled:opacity-60">
            {labels.button} <Arrow />
          </button>
        </form>
      )}
      <Link href={homeHref} className={`mt-10 self-start ${invalid && !state?.ok ? "btn btn-outline" : "link text-sm text-ink-soft"}`}>
        {backLabel}
      </Link>
    </section>
  );
}
