import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { SettingsForm, type SettingsValues } from "@/components/admin/settings-form";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGetSettings } from "@/lib/data/admin-content";

export const metadata = { title: "Settings" };

export default function SettingsAdminPage() {
  return (
    <>
      <PageHeader title="Settings" description="Contact details, offices, social links and the company facts on the home page." />
      <PageBody>
        <Suspense fallback={<Skeleton className="h-[40rem] w-full max-w-4xl" />}>
          <Form />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Form() {
  const values = (await adminGetSettings()) as SettingsValues;
  return <SettingsForm values={values} />;
}
