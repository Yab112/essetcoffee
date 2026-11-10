"use client";

import { useRef, useState } from "react";
import { ImageUp, Link2, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ADDABLE, BLOCK_LABELS, type BlockType } from "@eset/shared/email/blocks";
import { normalizeWebAddress } from "@eset/shared/email/links";
import { uploadPhoto } from "@/lib/upload-client";
import { cn } from "@/lib/utils";

// Small controls the builder's settings panel is made of. Every choice is a
// button or a swatch; nothing asks for codes, hex colours or syntax.

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: React.ReactNode; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[13px] font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: React.ReactNode; title?: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex border">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.title}
          onClick={() => onChange(o.value)}
          className={cn(
            "inline-flex h-7 items-center gap-1 border-e px-2.5 text-xs font-medium last:border-e-0 [&_svg]:size-3.5",
            value === o.value ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Swatches<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string; color: string | null }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          title={o.label}
          onClick={() => onChange(o.value)}
          className={cn("flex flex-col items-center gap-1 text-[10px] text-muted-foreground", value === o.value && "font-semibold text-foreground")}
        >
          <span
            className={cn("block size-8 border", value === o.value ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : "")}
            style={o.color ? { background: o.color } : { background: "repeating-linear-gradient(135deg, transparent 0 5px, var(--border) 5px 6px)" }}
          />
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A photo: upload from the computer (when Cloudinary is set up) or paste a link to one. */
export function ImageField({ value, onChange, uploads, label = "Photo" }: { value: string; onChange: (url: string) => void; uploads: boolean; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(!uploads);
  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    setProgress(0);
    try {
      const r = await uploadPhoto(f, setProgress);
      // Email-friendly size: 1200 px wide covers 2× screens at 600 px.
      onChange(r.url.replace("/upload/", "/upload/f_jpg,q_auto,w_1200,c_limit/"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The upload didn’t work.");
      setShowPaste(true);
    } finally {
      setProgress(null);
    }
  };
  const applyPaste = () => {
    const u = normalizeWebAddress(paste);
    if (!/^https?:\/\//.test(u)) return setError("That doesn’t look like a link to a photo.");
    setError(null);
    onChange(u);
    setPaste("");
  };
  return (
    <div className="space-y-2">
      <p className="text-[13px] font-medium">{label}</p>
      {value ? (
        <div className="relative border bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element -- preview of an arbitrary image URL */}
          <img src={value} alt="" className="aspect-[16/9] w-full object-cover" />
          <button type="button" onClick={() => onChange("")} title="Remove photo" className="absolute end-1.5 top-1.5 flex size-7 items-center justify-center bg-black/60 text-white hover:bg-black/80">
            <X className="size-3.5" />
            <span className="sr-only">Remove photo</span>
          </button>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {uploads && (
          <Button type="button" variant="outline" size="sm" onClick={() => ref.current?.click()} disabled={progress != null}>
            {progress != null ? <Loader2 className="animate-spin" /> : <ImageUp />}
            {progress != null ? `Uploading ${Math.round(progress * 100)}%` : value ? "Choose another photo" : "Upload a photo"}
          </Button>
        )}
        {uploads && !showPaste && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setShowPaste(true)}>
            <Link2 /> Use a link instead
          </Button>
        )}
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }} />
      </div>
      {showPaste && (
        <div className="space-y-1">
          <div className="flex gap-2">
            <Input value={paste} onChange={(e) => setPaste(e.target.value)} onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyPaste();
                }
              }} placeholder="Paste a link to a photo" aria-label="Link to a photo" className="h-8 text-sm" />
            <Button type="button" size="sm" variant="outline" onClick={applyPaste} disabled={!paste.trim()}>
              Use
            </Button>
          </div>
          {!uploads && <p className="text-[11px] text-muted-foreground">Uploading from this computer isn’t set up on this server yet, so paste a link to a photo that is already online.</p>}
        </div>
      )}
      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

export function PairsInput({ items, onChange, a, b, max = 4 }: { items: { a: string; b: string }[]; onChange: (items: { a: string; b: string }[]) => void; a: string; b: string; max?: number }) {
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex gap-1.5">
          <Input value={it.a} maxLength={60} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} placeholder={a} aria-label={a} className="h-8 text-sm" />
          <Input value={it.b} maxLength={60} onChange={(e) => onChange(items.map((x, j) => (j === i ? { ...x, b: e.target.value } : x)))} placeholder={b} aria-label={b} className="h-8 text-sm" />
          <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove" title="Remove">
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...items, { a: "", b: "" }])}>
          <Plus /> Add another
        </Button>
      )}
    </div>
  );
}

// ---------- Block picker ----------

export function BlockPicker({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (v: boolean) => void; onPick: (t: BlockType) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Add to the email</DialogTitle>
          <DialogDescription>Pick what to add. You can change everything about it afterwards.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ADDABLE.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onPick(t)}
              className="flex flex-col border bg-card text-start transition-colors outline-none hover:border-primary focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="block border-b bg-[#ece5d7] p-2">
                <Sketch type={t} />
              </span>
              <span className="block px-2.5 pt-2 text-[13px] font-semibold">{BLOCK_LABELS[t].label}</span>
              <span className="block px-2.5 pb-2.5 text-[11px] leading-snug text-muted-foreground">{BLOCK_LABELS[t].hint}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A tiny drawing of what each block looks like in the email. */
export function Sketch({ type }: { type: BlockType }) {
  const ink = "#46504a";
  const soft = "#c9bfac";
  const green = "#124234";
  const gold = "#b5843a";
  const photo = "#a9b9ae";
  const line = (x: number, y: number, w: number, c = soft, h = 3) => <rect x={x} y={y} width={w} height={h} fill={c} />;
  const body = (() => {
    switch (type) {
      case "heading":
        return (
          <>
            {line(14, 22, 84, ink, 8)}
            {line(14, 36, 56, ink, 8)}
          </>
        );
      case "text":
        return (
          <>
            {[16, 24, 32, 40].map((y, i) => (
              <g key={y}>{line(14, y, i === 3 ? 60 : 92)}</g>
            ))}
            <rect x="40" y="24" width="22" height="3" fill={ink} />
            <circle cx="16" cy="54" r="1.6" fill={gold} />
            {line(21, 53, 50)}
          </>
        );
      case "image":
        return <rect x="14" y="12" width="92" height="48" fill={photo} />;
      case "button":
        return (
          <>
            {line(14, 18, 70)}
            <rect x="14" y="32" width="46" height="16" fill={green} />
            {line(21, 39, 28, "#f5f0e7", 2)}
          </>
        );
      case "columns":
        return (
          <>
            <rect x="14" y="14" width="40" height="44" fill={photo} />
            {line(62, 18, 40, ink, 5)}
            {line(62, 30, 44)}
            {line(62, 37, 44)}
            {line(62, 44, 30)}
          </>
        );
      case "coffee":
        return (
          <>
            <rect x="24" y="6" width="72" height="62" fill="#f5f0e7" stroke={soft} />
            <rect x="24" y="6" width="72" height="26" fill={photo} />
            {line(30, 38, 24, gold, 2)}
            {line(30, 44, 48, ink, 5)}
            {line(30, 54, 36)}
          </>
        );
      case "lots":
        return (
          <>
            {line(14, 12, 92, ink, 1)}
            {[20, 32, 44, 56].map((y) => (
              <g key={y}>
                {line(14, y, 12, ink, 3)}
                {line(32, y, 34, ink, 3)}
                {line(72, y, 14)}
                {line(92, y, 14)}
                {line(14, y + 7, 92, soft, 1)}
              </g>
            ))}
          </>
        );
      case "event":
        return (
          <>
            <rect x="14" y="8" width="92" height="56" fill="#f5f0e7" stroke={soft} />
            {line(14, 8, 92, gold, 3)}
            {line(20, 17, 22, gold, 2)}
            {line(20, 24, 60, ink, 5)}
            {line(20, 35, 46)}
            {line(20, 41, 40)}
            <rect x="20" y="50" width="36" height="9" fill={green} />
          </>
        );
      case "quote":
        return (
          <>
            <rect x="16" y="18" width="2" height="34" fill={gold} />
            {line(24, 22, 76, ink, 4)}
            {line(24, 30, 64, ink, 4)}
            {line(24, 44, 30)}
          </>
        );
      case "facts":
        return (
          <>
            {line(14, 16, 92, soft, 1)}
            {[14, 46, 78].map((x) => (
              <g key={x}>
                {line(x, 26, 20, green, 10)}
                {line(x, 42, 24)}
              </g>
            ))}
            {line(14, 54, 92, soft, 1)}
          </>
        );
      case "signature":
        return (
          <>
            <circle cx="30" cy="36" r="13" fill={photo} />
            {line(50, 24, 40, ink, 5)}
            {line(50, 34, 30)}
            {line(50, 42, 46, green)}
            {line(50, 49, 40, green)}
          </>
        );
      case "social":
        return (
          <>
            {line(36, 18, 48)}
            {[18, 46, 74].map((x) => (
              <rect key={x} x={x} y="30" width="26" height="12" fill="none" stroke={green} />
            ))}
          </>
        );
      case "video":
        return (
          <>
            <rect x="14" y="8" width="92" height="44" fill={photo} />
            <rect x="14" y="52" width="92" height="12" fill={green} />
            <circle cx="22" cy="58" r="3.5" fill={gold} />
            {line(30, 57, 34, "#f5f0e7", 2)}
          </>
        );
      case "divider":
        return (
          <>
            {line(14, 20, 70)}
            {line(14, 36, 92, ink, 1)}
            {line(14, 50, 80)}
          </>
        );
      case "spacer":
        return (
          <>
            {line(14, 14, 80)}
            <path d="M60 24 v24 M55 29 l5 -5 l5 5 M55 43 l5 5 l5 -5" stroke={ink} strokeWidth="1" fill="none" />
            {line(14, 56, 80)}
          </>
        );
    }
  })();
  return (
    <svg viewBox="0 0 120 72" aria-hidden className="block h-auto w-full bg-[#fffdf8]">
      {body}
    </svg>
  );
}
