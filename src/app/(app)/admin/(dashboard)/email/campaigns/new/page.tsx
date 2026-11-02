import { Suspense } from "react";
import { CampaignEditor } from "@/components/admin/email/campaign-editor";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { currentStaff } from "@/lib/access/staff";
import { campaignEditorData } from "@/lib/data/email";
import { starterBlocks } from "@/lib/email/blocks";

export const metadata = { title: "New campaign" };

export default function NewCampaignPage() {
  return (
    <>
      <PageHeader title="New campaign" description="Start from the example below, or clear it and build your own." crumbs={[{ label: "Campaigns", href: "/admin/email/campaigns" }]} />
      <PageBody>
        <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
          <Editor />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Editor() {
  const [data, staff] = await Promise.all([campaignEditorData(), currentStaff()]);
  return (
    <CampaignEditor
      id={null}
      initial={{
        name: "",
        subject: "",
        preheader: "",
        blocks: starterBlocks(data.siteUrl),
        locale: "en",
        audienceTags: [],
        audienceMatch: "any",
        audienceLocales: [],
        tracking: true,
      }}
      contexts={data.contexts}
      coffees={data.coffees}
      knownTags={data.knownTags}
      canSend={false}
      staffEmail={staff?.email ?? ""}
      waiting={null}
    />
  );
}
