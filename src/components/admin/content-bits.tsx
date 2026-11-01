import Link from "next/link";
import { ImageIcon, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Thumb({ src, className = "size-10" }: { src?: string | null; className?: string }) {
  if (!src)
    return (
      <span className={`flex shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground ${className}`}>
        <ImageIcon className="size-4" />
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny admin thumbnail
    <img
      src={src.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_fill,w_96,h_96/")}
      alt=""
      className={`shrink-0 rounded-md object-cover ${className}`}
      loading="lazy"
    />
  );
}

export function EmptyCard({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed bg-card px-6 py-16 text-center">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      <Button asChild className="mt-6">
        <Link href={href}>
          <Plus /> {cta}
        </Link>
      </Button>
    </div>
  );
}

export function PublishedDot({ on }: { on: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className={`size-1.5 rounded-full ${on ? "bg-positive" : "bg-muted-foreground/40"}`} />
      {on ? "Published" : "Hidden"}
    </span>
  );
}
