import { BUSINESS_NAME } from "@eset/ui/brand";
import { FeedbackForm } from "@/components/feedback/feedback-form";

export default function Home() {
  return <FeedbackForm businessName={BUSINESS_NAME} />;
}
