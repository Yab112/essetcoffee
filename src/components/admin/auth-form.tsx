"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AuthState } from "@/server/auth-actions";
import { Notice } from "./kit";

type Field = { name: string; label: string; type?: string; autoComplete?: string; hint?: string; defaultValue?: string };

/** One form for every account screen: fields, a submit button, an inline result. */
export function AuthForm({
  action,
  fields,
  submit,
  hidden,
  autoFocus = true,
}: {
  action: (s: AuthState, f: FormData) => Promise<AuthState>;
  fields: Field[];
  submit: string;
  hidden?: Record<string, string>;
  autoFocus?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="space-y-4">
      {Object.entries(hidden ?? {}).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      {fields.map((f, i) => (
        <div key={f.name} className="flex flex-col gap-1.5">
          <Label htmlFor={f.name}>{f.label}</Label>
          {f.type === "password" ? (
            <PasswordInput field={f} autoFocus={autoFocus && i === 0} />
          ) : (
            <Input
              id={f.name}
              name={f.name}
              type={f.type ?? "text"}
              autoComplete={f.autoComplete}
              defaultValue={f.name === "email" ? (state?.email ?? f.defaultValue) : f.defaultValue}
              required
              autoFocus={autoFocus && i === 0}
            />
          )}
          {f.hint && <p className="text-[11px] text-muted-foreground">{f.hint}</p>}
        </div>
      ))}
      {state?.error && <Notice tone="critical">{state.error}</Notice>}
      {state?.message && <Notice tone="good">{state.message}</Notice>}
      {!state?.ok && (
        <Button type="submit" className="h-9 w-full" disabled={pending}>
          {pending ? "Please wait…" : submit}
        </Button>
      )}
    </form>
  );
}

function PasswordInput({ field, autoFocus }: { field: Field; autoFocus: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id={field.name} name={field.name} type={show ? "text" : "password"} autoComplete={field.autoComplete} required autoFocus={autoFocus} className="pe-14" />
      <button type="button" onClick={() => setShow((v) => !v)} className="absolute inset-y-0 end-0 px-3 text-xs font-medium text-primary">
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}
