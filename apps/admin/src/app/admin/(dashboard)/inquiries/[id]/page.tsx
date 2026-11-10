import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDate, timeAgo } from "@/components/admin/badges";
import { InquiryStatusBadge, KIND_LABELS, KindBadge, whatsappNumber } from "@/components/admin/inquiry-bits";
import { InquiryDetailsPanel } from "@/components/admin/inquiry-details";
import { InquiryManage } from "@/components/admin/inquiry-manage";
import { InquiryReplyStatus } from "@/components/admin/inquiry-reply-status";
import { Panel } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminGetInquiry } from "@/lib/data/admin-content";
import { LOCALE_META, isLocale } from "@eset/shared/i18n/config";
import { getSiteName } from "@/lib/content/site-name";
import { readDetails } from "@eset/shared/inquiry/details";
import { FormSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Inquiry" };

const CRUMBS = [{ label: "Inquiries", href: "/admin/inquiries" }];

export default function InquiryPage({ params }: PageProps<"/admin/inquiries/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Inquiry" crumbs={CRUMBS} />
          <PageBody>
            <FormSkeleton sections={3} />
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
  const [i, name] = await Promise.all([adminGetInquiry(id), getSiteName()]);
  if (!i) notFound();

  const kindLabel = KIND_LABELS[i.kind]?.toLowerCase() ?? "request";
  const subject = encodeURIComponent(`${name} — your ${kindLabel} request`);
  const greeting = encodeURIComponent(`Dear ${i.name},\n\nThank you for your interest in ${name}.\n\n`);
  const mailto = `mailto:${i.email}?subject=${subject}&body=${greeting}`;
  const wa = whatsappNumber(i.phone);
  const lang = isLocale(i.locale) ? LOCALE_META[i.locale].label : i.locale;
  const created = new Date(i.createdAt);
  const legacy = readDetails(i).kind === "legacy";

  return (
    <>
      <PageHeader title={i.company ? `${i.name} · ${i.company}` : i.name} description={`Received ${formatDate(created, true)} (${timeAgo(created)})`} crumbs={CRUMBS}>
        <Button asChild size="sm">
          <a href={mailto}>
            Reply by email
          </a>
        </Button>
      </PageHeader>
      <PageBody>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-6">
            <Panel
              title="Buyer"
              action={
                <span className="flex flex-wrap items-center gap-2">
                  <KindBadge kind={i.kind} />
                  <InquiryStatusBadge status={i.status} />
                  <span className="text-[11px] text-muted-foreground">Ref {i.id.slice(0, 8)}</span>
                </span>
              }
            >
              <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                <Item label="Name">
                  {i.name}
                  {i.company && <span className="block text-muted-foreground">{i.company}</span>}
                </Item>
                <Item label="Email">
                  <a href={mailto} className="break-all text-primary hover:underline">
                    {i.email}
                  </a>
                </Item>
                <Item label="Phone">
                  {i.phone ? (
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <a href={`tel:${i.phone.replace(/\s/g, "")}`} className="text-primary hover:underline" dir="ltr">
                        {i.phone}
                      </a>
                      {wa && (
                        <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="text-xs text-muted-foreground hover:text-foreground hover:underline">
                          WhatsApp ↗
                        </a>
                      )}
                    </span>
                  ) : (
                    "—"
                  )}
                </Item>
                {legacy ? (
                  <>
                    <Item label="Country">{i.country ?? "—"}</Item>
                    <Item label="Destination port">{i.destination ?? "—"}</Item>
                  </>
                ) : (
                  i.country && <Item label="Country">{i.country}</Item>
                )}
                <Item label="Website language">{lang}</Item>
              </dl>
            </Panel>

            <InquiryDetailsPanel i={i} />

            <Panel title="Confirmation email">
              <InquiryReplyStatus id={i.id} email={i.email} status={i.replyStatus ?? null} at={i.replySentAt ? new Date(i.replySentAt).toISOString() : null} />
            </Panel>

            {(i.lots.length > 0 || (legacy && i.volume)) && (
              <Panel title="What they asked for">
                <div className="space-y-4">
                  {i.lots.length > 0 && (
                    <div>
                      <p className="text-[11px] text-muted-foreground">Lots ({i.lots.length})</p>
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {i.lots.map((l) => (
                          <li key={l}>
                            <Link href="/admin/coffees" className="inline-block border px-2 py-0.5 font-mono text-xs hover:bg-muted" title="Open coffees">
                              {l}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {legacy && i.volume && (
                    <div>
                      <p className="text-[11px] text-muted-foreground">Estimated volume</p>
                      <p className="mt-0.5 font-medium">{i.volume}</p>
                    </div>
                  )}
                </div>
              </Panel>
            )}

            <Panel title={i.kind === "contact" ? "Message" : "Their note"}>
              {i.message ? (
                <blockquote className="border-s-2 border-primary/40 ps-4 leading-relaxed whitespace-pre-wrap text-foreground/90">{i.message}</blockquote>
              ) : (
                <p className="text-muted-foreground">No message.</p>
              )}
            </Panel>
          </div>

          <aside className="lg:sticky lg:top-28 lg:self-start">
            <InquiryManage id={i.id} status={i.status} starred={i.starred} adminNote={i.adminNote} />
          </aside>
        </div>
      </PageBody>
    </>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
