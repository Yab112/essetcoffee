import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { forgotPassword } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Forgot your password?"
      am="የይለፍ ቃል ረሱ?"
      intro="Enter your staff email and we’ll send a link to choose a new password. If email isn’t set up for this admin, ask an owner to send you a reset link."
      footer={<Link href="/admin/login" className="text-primary hover:underline">Back to sign in</Link>}
    >
      <AuthForm action={forgotPassword} submit="Send reset link" fields={[{ name: "email", label: "Email", type: "email", autoComplete: "username" }]} />
    </AuthCard>
  );
}
