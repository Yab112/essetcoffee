import { BUSINESS_NAME } from "@/components/brand";
import { FeedbackForm } from "@/components/feedback/feedback-form";
import { getTableByCode } from "@/lib/data/locations";

// The guest questionnaire. The form itself is prerendered; only the table
// chip (from a table QR code, ?t=<code>) waits for the request, inside the
// form's own <Suspense>.
export default function FeedbackPage({ searchParams }: PageProps<"/feedback">) {
  // Not awaited here, so the rest of the page stays static. A failed lookup
  // just means no chip: the form must still work.
  const table = searchParams.then((sp) => getTableByCode(sp.t).catch(() => null));
  return <FeedbackForm businessName={BUSINESS_NAME} table={table} />;
}
