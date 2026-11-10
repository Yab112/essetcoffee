"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RISK_TONE } from "@/lib/access/labels";
import { AREAS, PERMISSIONS } from "@eset/shared/access/permissions";
import { createRole, deleteRole, updateRole, type AccessResult } from "@/server/access-actions";
import { Notice, StatusBadge } from "./kit";

export type RoleEditorProps = {
  id?: string;
  name: string;
  description: string;
  permissions: string[];
  builtin: boolean;
  holders: { id: string; name: string; status: string }[];
  /** Permissions the viewer holds: only those can be added. */
  mine: string[];
  canManage: boolean;
  /** The viewer holds this role (so they can't add permissions to it). */
  holdsIt: boolean;
};

export function RoleEditor(p: RoleEditorProps) {
  const router = useRouter();
  const [name, setName] = useState(p.name);
  const [description, setDescription] = useState(p.description);
  const [perms, setPerms] = useState<string[]>(p.permissions);
  const [result, setResult] = useState<AccessResult | null>(null);
  const [pending, start] = useTransition();
  const readOnly = p.builtin || !p.canManage;

  const toggle = (k: string, on: boolean) => setPerms((v) => (on ? [...v, k] : v.filter((x) => x !== k)));

  const save = () =>
    start(async () => {
      const input = { name, description, permissions: perms };
      if (p.id) setResult(await updateRole(p.id, input));
      else {
        const r = await createRole(input);
        setResult(r);
        if (r.ok && r.id) router.replace(`/admin/access/roles/${r.id}`);
      }
    });

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,18rem)_1fr]">
      <div className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="role-name">Name</Label>
          <Input id="role-name" value={name} onChange={(e) => setName(e.target.value)} disabled={readOnly} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="role-desc">What it’s for</Label>
          <Textarea id="role-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} disabled={readOnly} />
        </div>
        {p.id && (
          <div>
            <p className="text-xs font-medium">Held by</p>
            {p.holders.length ? (
              <ul className="mt-1 space-y-0.5 text-xs">
                {p.holders.map((h) => (
                  <li key={h.id}>
                    <Link href={`/admin/access/staff/${h.id}`} className="text-primary hover:underline">{h.name}</Link>
                    {h.status !== "active" && <span className="text-muted-foreground"> · {h.status}</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">Nobody yet.</p>
            )}
          </div>
        )}
        {p.builtin ? (
          <Notice>
            Built-in roles can’t be changed.{" "}
            {p.canManage && (
              <Link href={`/admin/access/roles/new?from=${p.id}`} className="font-semibold underline">Duplicate it</Link>
            )}{" "}
            {p.canManage && "and change the copy."}
          </Notice>
        ) : (
          p.canManage && (
            <div className="space-y-3 border-t pt-4">
              {result && (result.ok ? <Notice tone="good">{result.message}</Notice> : <Notice tone="critical">{result.error}</Notice>)}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={pending || name.trim().length < 2} onClick={save}>
                  {p.id ? "Save" : "Create role"}
                </Button>
                {p.id && (
                  <Button
                    size="sm"
                    className="bg-destructive/10 text-destructive hover:bg-destructive/20"
                    disabled={pending}
                    onClick={() => start(async () => setResult(await deleteRole(p.id!)))}
                  >
                    Delete role
                  </Button>
                )}
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Renaming applies at once. Changing permissions, or deleting a role someone holds, needs a second person’s approval.
              </p>
            </div>
          )
        )}
      </div>

      <div className="space-y-5">
        {AREAS.map((a) => (
          <fieldset key={a.key} className="border bg-card">
            <legend className="sr-only">{a.label}</legend>
            <p className="border-b px-4 py-2 text-xs font-semibold">
              {a.label} <span className="font-normal text-muted-foreground">· {a.am}</span>
            </p>
            <ul>
              {PERMISSIONS.filter((x) => x.area === a.key).map((x) => {
                const on = perms.includes(x.key);
                const cannotAdd = !on && (!p.mine.includes(x.key) || p.holdsIt);
                return (
                  <li key={x.key} className="border-b last:border-b-0">
                    <label className={`flex gap-3 px-4 py-2.5 ${readOnly || cannotAdd ? "" : "cursor-pointer hover:bg-muted/40"}`}>
                      <input
                        type="checkbox"
                        className="mt-0.5 accent-[var(--primary)]"
                        checked={on}
                        disabled={readOnly || cannotAdd}
                        onChange={(e) => toggle(x.key, e.target.checked)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-medium">{x.label}</span>
                          <StatusBadge tone={RISK_TONE[x.risk]}>{x.risk}</StatusBadge>
                        </span>
                        <span className="mt-0.5 block text-[11px] text-muted-foreground">{x.description}</span>
                        <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{x.key}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        ))}
      </div>
    </div>
  );
}
