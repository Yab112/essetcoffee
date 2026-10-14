import { FeedbackForm } from "@/components/feedback/feedback-form";

export default function Home() {
  return <FeedbackForm businessName={process.env.NEXT_PUBLIC_BUSINESS_NAME ?? "Our Café"} />;
}
