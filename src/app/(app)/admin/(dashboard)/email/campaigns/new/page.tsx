import { Suspense } from "react";
import { TemplateGallery } from "@/components/admin/email/builder/gallery";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { campaignEditorData } from "@/lib/data/email";

export const metadata = { title: "New campaign" };

export default function NewCampaignPage() {
  return (
    <>
      <PageHeader
        title="New campaign"
        description="Pick a design to start from. It is filled with this season’s lots and your team; change anything afterwards."
        crumbs={[{ label: "Campaigns", href: "/admin/email/campaigns" }]}
      />
      <PageBody>
        <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
          <Gallery />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Gallery() {
  const data = await campaignEditorData();
  return <TemplateGallery designs={data.designs} saved={data.saved} ctx={data.contexts.en} />;
}
