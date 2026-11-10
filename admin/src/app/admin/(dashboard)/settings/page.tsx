import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { SettingsForm, type SettingsValues } from "@/components/admin/settings-form";
import { adminGetSettings } from "@/lib/data/admin-content";
import { waitingChange } from "@/lib/data/waiting";
import { FormSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Settings" };

export default function SettingsAdminPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        am={amFor("/admin/settings")}
        description="Contact details, offices, social links and the company facts on the home page."
      />
      <PageBody>
        <Suspense fallback={<FormSkeleton sections={3} fields={4} />}>
          <Form />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Form() {
  const [values, waiting] = await Promise.all([adminGetSettings(), waitingChange("settings:site")]);
  return <SettingsForm values={values as SettingsValues} waiting={waiting} />;
}
