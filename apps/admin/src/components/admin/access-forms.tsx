"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  inviteStaff,
  resendInvite,
  sendResetLink,
  setStaffRoles,
  setStaffStatus,
  signOutEverywhere,
  type AccessResult,
} from "@/server/access-actions";
import { Notice } from "./kit";

export type PickRole = { id: string; name: string; description: string; grantable: boolean; why?: string };

/** Checkboxes for roles. Roles the viewer can't grant are shown, disabled, with the reason. */
export function RolePicker({ roles, value, onChange }: { roles: PickRole[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="grid gap-1.5 sm:grid-cols-2">
      <legend className="sr-only">Roles</legend>
      {roles.map((r) => (
        <label key={r.id} className={`flex gap-2.5 border p-2.5 ${r.grantable ? "cursor-pointer hover:bg-muted/40" : "opacity-55"}`} title={r.why}>
          <input
            type="checkbox"
            className="mt-0.5 accent-[var(--primary)]"
            checked={value.includes(r.id)}
            disabled={!r.grantable}
            onChange={(e) => onChange(e.target.checked ? [...value, r.id] : value.filter((x) => x !== r.id))}
          />
          <span>
            <span className="block text-[13px] font-medium">{r.name}</span>
            <span className="block text-[11px] leading-snug text-muted-foreground">{r.grantable ? r.description : r.why}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function ResultLine({ r }: { r: AccessResult | null }) {
  if (!r) return null;
  if (!r.ok) return <Notice tone="critical">{r.error}</Notice>;
  return (
    <Notice tone="good">
      {r.message}
      {r.link && (
        <span className="mt-1.5 flex gap-2">
          <code className="min-w-0 flex-1 truncate bg-card px-1.5 py-1 text-[11px]">{r.link}</code>
          <button type="button" className="font-semibold underline" onClick={() => navigator.clipboard.writeText(r.link!)}>
            Copy
          </button>
        </span>
      )}
    </Notice>
  );
}

export function InvitePanel({ roles }: { roles: PickRole[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [result, setResult] = useState<AccessResult | null>(null);
  const [pending, start] = useTransition();

  if (!open)
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        Invite someone
      </Button>
    );

  return (
    <form
      className="w-full space-y-4 border bg-card p-4"
      action={(f) =>
        start(async () => {
          const r = await inviteStaff({ email: String(f.get("email")), name: String(f.get("name")), roleIds });
          setResult(r);
          if (r.ok) router.refresh();
        })
      }
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Invite someone</h2>
          <p className="text-[11px] text-muted-foreground">They get a link to choose a password. A second person with “Manage staff” approves the invite first.</p>
        </div>
        <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inv-name">Full name</Label>
          <Input id="inv-name" name="name" required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="inv-email">Email</Label>
          <Input id="inv-email" name="email" type="email" required />
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-xs font-medium">Roles</p>
        <RolePicker roles={roles} value={roleIds} onChange={setRoleIds} />
      </div>
      <ResultLine r={result} />
      <Button size="sm" type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send invite"}
      </Button>
    </form>
  );
}

export function StaffRolesForm({ userId, roles, current, disabled }: { userId: string; roles: PickRole[]; current: string[]; disabled?: string }) {
  const [roleIds, setRoleIds] = useState(current);
  const [result, setResult] = useState<AccessResult | null>(null);
  const [pending, start] = useTransition();
  const changed = roleIds.slice().sort().join() !== current.slice().sort().join();
  if (disabled) return <p className="text-xs text-muted-foreground">{disabled}</p>;
  return (
    <div className="space-y-3">
      <RolePicker roles={roles} value={roleIds} onChange={setRoleIds} />
      <ResultLine r={result} />
      <Button size="sm" disabled={!changed || pending} onClick={() => start(async () => setResult(await setStaffRoles(userId, roleIds)))}>
        Ask to change roles
      </Button>
    </div>
  );
}

export function StaffActions({ userId, status, self }: { userId: string; status: string; self: boolean }) {
  const [result, setResult] = useState<AccessResult | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<AccessResult>) => start(async () => setResult(await fn()));
  if (self) return <p className="text-xs text-muted-foreground">This is you. Change your password on your account page; another person manages your access.</p>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status === "invited" && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => resendInvite(userId))}>
            Send a new invite link
          </Button>
        )}
        {status === "active" && (
          <>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => sendResetLink(userId))}>
              Send password reset link
            </Button>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => signOutEverywhere(userId))}>
              Sign out everywhere
            </Button>
          </>
        )}
        {status === "disabled" ? (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setStaffStatus(userId, true))}>
            Ask to enable
          </Button>
        ) : (
          <Button
            size="sm"
            className="bg-destructive/10 text-destructive hover:bg-destructive/20"
            disabled={pending}
            onClick={() => run(() => setStaffStatus(userId, false))}
          >
            Ask to disable
          </Button>
        )}
      </div>
      <ResultLine r={result} />
    </div>
  );
}
