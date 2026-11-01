"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadPhoto } from "@/lib/upload-client";

/** Logo picker with live previews on paper and over a dark photo. Posts as part of ContentForm. */
export function BrandFields({ initial, uploads }: { initial: { logo: string; style: "mono" | "original"; logoWidth: number; logoHeight: number }; uploads: boolean }) {
  const [logo, setLogo] = useState(initial.logo);
  const [style, setStyle] = useState(initial.style);
  const [size, setSize] = useState({ w: initial.logoWidth, h: initial.logoHeight });
  const [progress, setProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = async (file?: File) => {
    if (!file) return;
    setProgress(0);
    try {
      const r = await uploadPhoto(file, setProgress);
      setLogo(r.url);
      if (r.width && r.height) setSize({ w: r.width, h: r.height });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const preview = (dark: boolean) => {
    const ratio = `${size.w} / ${size.h}`;
    const mask = `url(${logo}) center / contain no-repeat`;
    return (
      <div className={`flex h-28 items-center justify-center ${dark ? "bg-[#0b2b22]" : "bg-[#f5f0e7]"}`}>
        {style === "original" ? (
          // eslint-disable-next-line @next/next/no-img-element -- preview of an uploaded logo
          <img src={logo} alt="" className="h-14 w-auto" style={{ aspectRatio: ratio }} />
        ) : (
          <span className={`h-14 ${dark ? "bg-white" : "bg-[#15201b]"}`} style={{ mask, WebkitMask: mask, aspectRatio: ratio }} />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <input type="hidden" name="logo" value={logo} />
      <input type="hidden" name="logoWidth" value={size.w} />
      <input type="hidden" name="logoHeight" value={size.h} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-[11px] text-muted-foreground">On the page</p>
          {preview(false)}
        </div>
        <div>
          <p className="mb-1 text-[11px] text-muted-foreground">Over a photo</p>
          {preview(true)}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {uploads && (
          <>
            <input ref={fileRef} type="file" accept="image/png,image/svg+xml,image/webp" hidden onChange={(e) => onFile(e.target.files?.[0])} />
            <Button type="button" size="sm" variant="outline" disabled={progress !== null} onClick={() => fileRef.current?.click()}>
              {progress !== null ? `Uploading ${Math.round(progress * 100)}%` : "Upload a new logo"}
            </Button>
          </>
        )}
        <Input value={logo} onChange={(e) => setLogo(e.target.value)} aria-label="Logo link" className="h-8 max-w-md text-xs" />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-[13px] font-medium">How it is shown</legend>
        <label className="flex gap-2.5 text-[13px]">
          <input type="radio" name="style" value="mono" checked={style === "mono"} onChange={() => setStyle("mono")} className="mt-0.5 accent-[var(--primary)]" />
          <span>
            One colour, recoloured to fit
            <span className="block text-[11px] text-muted-foreground">For a single-colour logo on a transparent background (PNG or SVG). It turns white over photos and dark on the page.</span>
          </span>
        </label>
        <label className="flex gap-2.5 text-[13px]">
          <input type="radio" name="style" value="original" checked={style === "original"} onChange={() => setStyle("original")} className="mt-0.5 accent-[var(--primary)]" />
          <span>
            Exactly as uploaded
            <span className="block text-[11px] text-muted-foreground">For a full-colour logo. Make sure it reads on both the light page and dark photos.</span>
          </span>
        </label>
      </fieldset>
      {!uploads && <p className="text-[11px] text-muted-foreground">Uploading needs Cloudinary to be connected (CLOUDINARY_URL); until then, paste a link to the logo.</p>}
    </div>
  );
}
