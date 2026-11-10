import { getAdminBrand } from "@/lib/content/admin-brand";
import { BrandLogoView } from "./brand-view";

/** Centred card for sign-in and account links: the logo and business name from the Brand page on top. */
export async function AuthCard({ title, am, intro, children, footer }: { title: string; am: string; intro?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const brand = await getAdminBrand();
  return (
    <main className="admin-root flex min-h-dvh flex-col bg-background">
      <header className="flex h-11 items-center gap-3 bg-[var(--ink)] px-4 text-xs text-white lg:px-6">
        <BrandLogoView brand={brand} className="h-7 text-white" />
        <span aria-hidden className="h-4 w-px bg-white/25" />
        <span className="truncate font-medium">
          {brand.name} <span className="font-semibold text-[var(--sun)]">Admin</span>
        </span>
      </header>
      <div className="flex flex-1 items-start justify-center px-4 pt-[10vh] pb-12">
        <div className="w-full max-w-sm">
          <div className="border bg-card p-6 sm:p-8">
            <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
            <p className="text-xs text-muted-foreground">{am}</p>
            {intro && <div className="mt-4 text-[13px] leading-relaxed text-muted-foreground">{intro}</div>}
            <div className="mt-6">{children}</div>
          </div>
          {footer && <div className="mt-4 text-center text-[13px]">{footer}</div>}
        </div>
      </div>
    </main>
  );
}
