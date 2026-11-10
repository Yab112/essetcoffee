import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { Notice } from "@/components/admin/kit";
import { PASSWORD_RULE } from "@/lib/access/staff";
import { checkLink } from "@/lib/admin-pages";
import { resetPassword } from "@/server/auth-actions";

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false },
};

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/reset-password">["searchParams"];
}) {
  await connection(); // reads the session and database: always per request
  const raw = String((await searchParams).token ?? "");
  const token = await checkLink(raw, "reset");
  return (
    <AuthCard title="Choose a new password" am="አዲስ የይለፍ ቃል">
      {token ? (
        <AuthForm
          action={resetPassword}
          submit="Save and sign in"
          hidden={{ token: raw }}
          fields={[
            {
              name: "password",
              label: "New password",
              type: "password",
              autoComplete: "new-password",
              hint: PASSWORD_RULE,
            },
            {
              name: "confirm",
              label: "Type it again",
              type: "password",
              autoComplete: "new-password",
            },
          ]}
        />
      ) : (
        <Notice tone="critical">
          This reset link has expired or was already used.{" "}
          <Link href="/admin/forgot-password" className="underline">
            Ask for a new one
          </Link>
          .
        </Notice>
      )}
    </AuthCard>
  );
}

export default function ResetPasswordPage({
  searchParams,
}: PageProps<"/admin/reset-password">) {
  return (
    <Suspense
      fallback={<main className="admin-root min-h-dvh bg-secondary/40" />}
    >
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}
