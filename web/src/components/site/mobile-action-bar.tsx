"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Arrow } from "./icons";

// Phones only (< 768 px): a slim bar pinned to the bottom with the two things
// a buyer comes to do. It steps aside whenever the footer or any form is on
// screen, and while a field has focus, so it never covers what someone types.

export function MobileActionBar({
  primary,
  secondary,
}: {
  primary: { href: string; label: string };
  secondary: { href: string; label: string; external?: boolean };
}) {
  const path = usePathname();
  const [blocked, setBlocked] = useState(true);

  useEffect(() => {
    const seen = new Set<Element>();
    let typing = false;
    const sync = () => setBlocked(typing || seen.size > 0);
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) seen.add(e.target);
        else seen.delete(e.target);
      }
      sync();
    });
    document.querySelectorAll("main form, footer").forEach((el) => io.observe(el));
    const field = (t: EventTarget | null) => t instanceof HTMLElement && t.matches("input, textarea, select, [contenteditable]");
    const onIn = (e: FocusEvent) => {
      if (field(e.target)) {
        typing = true;
        sync();
      }
    };
    const onOut = (e: FocusEvent) => {
      if (field(e.target)) {
        typing = false;
        sync();
      }
    };
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    sync();
    return () => {
      io.disconnect();
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, [path]);

  return (
    <div className="mbar md:hidden" data-hidden={blocked || undefined} aria-hidden={blocked || undefined} inert={blocked}>
      <Link href={primary.href} className="btn btn-primary min-h-12 flex-1 justify-center">
        {primary.label} <Arrow />
      </Link>
      {secondary.external ? (
        <a href={secondary.href} target="_blank" rel="noopener" className="btn btn-outline min-h-12 shrink-0 bg-paper px-4">
          {secondary.label}
        </a>
      ) : (
        <Link href={secondary.href} className="btn btn-outline min-h-12 shrink-0 bg-paper px-4">
          {secondary.label}
        </Link>
      )}
    </div>
  );
}
