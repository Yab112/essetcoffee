"use client";

import { useRef, useState } from "react";
import { describeLink, type LinkOptions } from "@eset/core/email/links";
import { cn } from "@eset/ui/utils";

// The email exactly as it is sent, in a frame that can never navigate:
// scripts are off, and every click is caught and answered with where the
// link would go ("This button opens: …") instead of following it.

export type PreviewMode = "desktop" | "phone" | "dark";

/** Forces the email's own dark-mode styles on, the way a phone in dark mode shows it. */
const forceDark = (html: string) =>
  html.replace("@media (prefers-color-scheme: dark)", "@media all").replace('<meta name="color-scheme" content="light dark">', '<meta name="color-scheme" content="dark">');

export function SafePreview({ html, mode, links, className }: { html: string; mode: PreviewMode; links?: LinkOptions; className?: string }) {
  const [note, setNote] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doc = mode === "dark" ? forceDark(html) : html;

  const attach = (frame: HTMLIFrameElement) => {
    const d = frame.contentDocument;
    if (!d) return;
    const stop = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      const a = (e.target as Element | null)?.closest?.("a");
      const href = a?.getAttribute("href") ?? "";
      if (!a) return;
      let text: string;
      if (!href || href.startsWith("#")) text = "This is the unsubscribe link. It works in the real email.";
      else if (links) text = `This link ${describeLink(links, href).text.replace(/^Opens/, "opens").replace(/^Writes/, "writes").replace(/^Calls/, "calls")}.`;
      else text = `This link goes to ${href}`;
      setNote(text);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setNote(null), 4000);
    };
    d.addEventListener("click", stop, true);
    d.addEventListener("auxclick", stop, true);
    d.addEventListener("submit", stop, true);
    // No dragging links out of the preview into the address bar either.
    d.addEventListener("dragstart", (e) => e.preventDefault(), true);
  };

  return (
    <div className={cn("relative flex justify-center", mode === "dark" ? "bg-[#05100c]" : "bg-muted/40", className)}>
      <iframe
        title={mode === "phone" ? "Email preview on a phone" : mode === "dark" ? "Email preview in dark mode" : "Email preview"}
        srcDoc={doc}
        // Same origin only so we can catch clicks; no scripts, no popups, no navigation of the page.
        sandbox="allow-same-origin"
        onLoad={(e) => attach(e.currentTarget)}
        className={cn("h-[78vh] border-0", mode === "phone" ? "my-4 w-[375px] border-[10px] border-neutral-800" : "w-full max-w-[680px]", mode === "dark" ? "bg-[#0b1512]" : "bg-white")}
        style={mode === "dark" ? { colorScheme: "dark" } : undefined}
      />
      {note && (
        <p role="status" className="absolute inset-x-4 bottom-4 mx-auto max-w-md bg-foreground px-3 py-2 text-center text-xs text-background shadow-md">
          {note}
        </p>
      )}
    </div>
  );
}
