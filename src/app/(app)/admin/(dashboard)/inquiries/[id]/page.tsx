import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Building2, Globe2, Languages, Mail, MapPin, MessageCircle, Package, Phone, Ship } from "lucide-react";
import { formatDate, timeAgo } from "@/components/admin/badges";
import { InquiryStatusBadge, KIND_LABELS, KindBadge, whatsappNumber } from "@/components/admin/inquiry-bits";
import { InquiryManage } from "@/components/admin/inquiry-manage";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGetInquiry } from "@/lib/data/admin-content";
import { LOCALE_META, isLocale } from "@/lib/i18n/config";

export const metadata = { title: "Inquiry" };

const CRUMBS = [{ label: "Inquiries", href: "/admin/inquiries" }];

export default function InquiryPage({ params }: PageProps<"/admin/inquiries/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Inquiry" crumbs={CRUMBS} />
          <PageBody>
            <Skeleton className="h-[32rem] w-full" />
          </PageBody>
        </>
      }
    >
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const i = await adminGetInquiry(id);
  if (!i) notFound();

  const kindLabel = KIND_LABELS[i.kind]?.toLowerCase() ?? "request";
  const subject = encodeURIComponent(`Eset Coffee — your ${kindLabel} request`);
  const greeting = encodeURIComponent(`Dear ${i.name},\n\nThank you for your interest in Eset Coffee.\n\n`);
  const mailto = `mailto:${i.email}?subject=${subject}&body=${greeting}`;
  const wa = whatsappNumber(i.phone);
  const lang = isLocale(i.locale) ? LOCALE_META[i.locale].label : i.locale;
  const created = new Date(i.createdAt);

  return (
    <>
      <PageHeader title={i.company ? `${i.name} · ${i.company}` : i.name} description={`Received ${formatDate(created, true)} (${timeAgo(created)})`} crumbs={CRUMBS}>
        <Button asChild size="sm">
          <a href={mailto}>
            <Mail /> Reply by email
          </a>
        </Button>
      </PageHeader>
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <section className="rounded-lg border bg-card">
              <header className="flex flex-wrap items-center gap-2 border-b px-5 py-4">
                <KindBadge kind={i.kind} />
                <InquiryStatusBadge status={i.status} />
                <span className="ms-auto text-xs text-muted-foreground">Ref {i.id.slice(0, 8)}</span>
              </header>
              <dl className="grid gap-x-8 gap-y-5 p-5 sm:grid-cols-2">
                <Item icon={Building2} label="Name">
                  {i.name}
                  {i.company && <span className="block text-muted-foreground">{i.company}</span>}
                </Item>
                <Item icon={Mail} label="Email">
                  <a href={mailto} className="break-all text-primary hover:underline">
                    {i.email}
                  </a>
                </Item>
                <Item icon={Phone} label="Phone">
                  {i.phone ? (
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a href={`tel:${i.phone.replace(/\s/g, "")}`} className="text-primary hover:underline" dir="ltr">
                        {i.phone}
                      </a>
                      {wa && (
                        <a
                          href={`https://wa.me/${wa}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                        >
                          <MessageCircle className="size-3.5" /> WhatsApp
                        </a>
                      )}
                    </span>
                  ) : (
                    "—"
                  )}
                </Item>
                <Item icon={Globe2} label="Country">
                  {i.country ?? "—"}
                </Item>
                <Item icon={Ship} label="Destination port">
                  {i.destination ?? "—"}
                </Item>
                <Item icon={Languages} label="Website language">
                  {lang}
                </Item>
              </dl>
            </section>

            {(i.lots.length > 0 || i.volume) && (
              <section className="rounded-lg border bg-card">
                <header className="border-b px-5 py-4">
                  <h2 className="text-sm font-semibold">What they asked for</h2>
                </header>
                <div className="space-y-5 p-5">
                  {i.lots.length > 0 && (
                    <div>
                      <p className="text-xs text-muted-foreground">Lots ({i.lots.length})</p>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {i.lots.map((l) => (
                          <li key={l}>
                            <Link
                              href="/admin/coffees"
                              className="inline-flex items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 py-1 font-mono text-xs hover:bg-muted"
                              title="Open coffees"
                            >
                              <Package className="size-3.5 text-muted-foreground" />
                              {l}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {i.volume && (
                    <div>
                      <p className="text-xs text-muted-foreground">Estimated volume</p>
                      <p className="mt-1 text-sm font-medium">{i.volume}</p>
                    </div>
                  )}
                </div>
              </section>
            )}

            <section className="rounded-lg border bg-card">
              <header className="border-b px-5 py-4">
                <h2 className="text-sm font-semibold">Message</h2>
              </header>
              <div className="p-5">
                {i.message ? (
                  <blockquote className="border-s-2 border-primary/40 ps-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                    {i.message}
                  </blockquote>
                ) : (
                  <p className="text-sm text-muted-foreground">No message.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <InquiryManage id={i.id} status={i.status} starred={i.starred} adminNote={i.adminNote} />
          </aside>
        </div>
      </PageBody>
    </>
  );
}

function Item({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm">{children}</dd>
      </div>
    </div>
  );
}
