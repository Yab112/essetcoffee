import { BrandLogo } from "@/components/brand";

/** Centred card for sign-in and account links, with the brand stripe on top. */
export function AuthCard({ title, am, intro, children, footer }: { title: string; am: string; intro?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="admin-root flex min-h-dvh items-start justify-center bg-secondary/40 px-4 pt-[12vh] pb-12">
      <div className="w-full max-w-md">
        <div className="border bg-card">
          <div aria-hidden className="flex h-1">
            <span className="flex-1 bg-[#124234]" />
            <span className="flex-1 bg-[var(--sun)]" />
            <span className="flex-1 bg-[#a33a2a]" />
          </div>
          <div className="p-8">
            <div className="flex items-center gap-3">
              <BrandLogo className="h-10 text-primary" />
              <div>
                <h1 className="text-lg font-semibold text-[var(--ink)] dark:text-foreground">{title}</h1>
                <p className="text-xs text-muted-foreground">{am}</p>
              </div>
            </div>
            {intro && <div className="mt-5 text-[13px] leading-relaxed text-muted-foreground">{intro}</div>}
            <div className="mt-6">{children}</div>
          </div>
        </div>
        {footer && <div className="mt-4 text-center text-[13px]">{footer}</div>}
      </div>
    </main>
  );
}
