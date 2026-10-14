import { BUSINESS_NAME } from "@/components/brand";
import { FeedbackForm } from "@/components/feedback/feedback-form";

export default function Home() {
  return <FeedbackForm businessName={BUSINESS_NAME} />;
}
