import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { Notice } from "@/components/admin/kit";
import { findToken, PASSWORD_RULE } from "@/lib/access/staff";
import { resetPassword } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Reset password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/admin/reset-password">) {
  const raw = String((await searchParams).token ?? "");
  const token = await findToken(raw, "reset");
  return (
    <AuthCard title="Choose a new password" am="አዲስ የይለፍ ቃል">
      {token ? (
        <AuthForm
          action={resetPassword}
          submit="Save and sign in"
          hidden={{ token: raw }}
          fields={[
            { name: "password", label: "New password", type: "password", autoComplete: "new-password", hint: PASSWORD_RULE },
            { name: "confirm", label: "Type it again", type: "password", autoComplete: "new-password" },
          ]}
        />
      ) : (
        <Notice tone="critical">
          This reset link has expired or was already used. <Link href="/admin/forgot-password" className="underline">Ask for a new one</Link>.
        </Notice>
      )}
    </AuthCard>
  );
}
