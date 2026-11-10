"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { describeLink, findPage, linkKind, normalizeWebAddress, pageUrl, whatsappUrl, type LinkKind, type LinkOptions } from "@eset/shared/email/links";
import { cn } from "@/lib/utils";

// Choose where a link or button goes without typing a web address for our
// own site. The choice is shown back in plain words ("Opens: … lot page").

const KINDS: { kind: LinkKind; label: string }[] = [
  { kind: "page", label: "A page on our website" },
  { kind: "email", label: "Email us" },
  { kind: "whatsapp", label: "WhatsApp" },
  { kind: "web", label: "Another website" },
];

export function LinkPicker({
  links,
  locale,
  value,
  onChange,
  optional,
  autoFocus,
}: {
  links: LinkOptions;
  locale: string;
  value: string;
  onChange: (url: string) => void;
  /** Show a "No link" choice. */
  optional?: boolean;
  autoFocus?: boolean;
}) {
  const [kind, setKind] = useState<LinkKind | "none">(() => (optional && !value ? "none" : linkKind(links, value)));
  const [web, setWeb] = useState(() => (linkKind(links, value) === "web" ? value : ""));
  const page = findPage(links, value);
  const mailTo = /^mailto:/i.test(value) ? decodeURIComponent(value.slice(7).split("?")[0]) : links.email;
  const phone = /wa\.me\//.test(value) ? `+${value.replace(/\D/g, "")}` : links.whatsapp;

  const pick = (k: LinkKind | "none") => {
    setKind(k);
    if (k === "none") onChange("");
    if (k === "page") onChange(page ? value : pageUrl(links, locale, "/contact?type=sample"));
    if (k === "email") onChange(links.email ? `mailto:${links.email}` : "");
    if (k === "whatsapp") onChange(links.whatsapp ? whatsappUrl(links.whatsapp) : "");
    if (k === "web") onChange(normalizeWebAddress(web));
  };

  const groups = [...new Set(links.pages.map((p) => p.group))];
  const options = [...(optional ? [{ kind: "none" as const, label: "No link" }] : []), ...KINDS];

  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="Link goes to" className="flex flex-wrap gap-1">
        {options.map((k) => (
          <button
            key={k.kind}
            type="button"
            role="radio"
            aria-checked={kind === k.kind}
            onClick={() => pick(k.kind)}
            className={cn(
              "h-7 border px-2 text-xs font-medium transition-colors",
              kind === k.kind ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {k.label}
          </button>
        ))}
      </div>

      {kind === "page" && (
        <select
          autoFocus={autoFocus}
          aria-label="Page on our website"
          className="native-select w-full"
          value={page?.path ?? ""}
          onChange={(e) => onChange(pageUrl(links, locale, e.target.value))}
        >
          {!page && <option value="">Choose a page…</option>}
          {groups.map((g) => (
            <optgroup key={g} label={g}>
              {links.pages
                .filter((p) => p.group === g)
                .map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      )}
      {kind === "email" && (
        <Input
          autoFocus={autoFocus}
          type="email"
          aria-label="Email address"
          value={mailTo}
          onChange={(e) => onChange(e.target.value.trim() ? `mailto:${e.target.value.trim()}` : "")}
          placeholder="name@esetcoffee.com"
        />
      )}
      {kind === "whatsapp" && (
        <Input
          autoFocus={autoFocus}
          type="tel"
          aria-label="WhatsApp number with country code"
          value={phone}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "") ? whatsappUrl(e.target.value) : "")}
          placeholder="+251 …"
        />
      )}
      {kind === "web" && (
        <Input
          autoFocus={autoFocus}
          aria-label="Website address"
          value={web}
          onChange={(e) => {
            setWeb(e.target.value);
            onChange(normalizeWebAddress(e.target.value));
          }}
          placeholder="For example sca.coffee/events"
        />
      )}
      {kind !== "none" && <LinkSummary links={links} url={value} />}
    </div>
  );
}

export function LinkSummary({ links, url }: { links: LinkOptions; url: string }) {
  const d = describeLink(links, url);
  return <p className={cn("text-[11px] leading-snug", d.broken ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>{d.text}</p>;
}
