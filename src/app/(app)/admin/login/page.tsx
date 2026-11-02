import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { currentStaff } from "@/lib/access/staff";
import { getSiteName } from "@/lib/content/site-name";
import { staffRepo } from "@/lib/db";
import { login } from "@/server/auth-actions";

export const metadata: Metadata = {
  title: "Staff sign in",
  robots: { index: false },
};

async function LoginContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/login">["searchParams"];
}) {
  await connection(); // reads the session and database: always per request
  if (await currentStaff()) redirect("/admin");
  if ((await (await staffRepo()).count()) === 0) redirect("/admin/setup");
  const [next, name] = [(await searchParams).next, await getSiteName()];
  return (
    <AuthCard
      title="Staff sign in"
      am="የሰራተኛ መግቢያ"
      intro={`For ${name} staff. Use the account you were invited to.`}
      footer={
        <Link
          href="/admin/forgot-password"
          className="text-primary hover:underline"
        >
          Forgot your password?
        </Link>
      }
    >
      <AuthForm
        action={login}
        submit="Sign in"
        hidden={typeof next === "string" ? { next } : undefined}
        fields={[
          {
            name: "email",
            label: "Email",
            type: "email",
            autoComplete: "username",
          },
          {
            name: "password",
            label: "Password",
            type: "password",
            autoComplete: "current-password",
          },
        ]}
      />
    </AuthCard>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <Suspense
      fallback={<main className="admin-root min-h-dvh bg-secondary/40" />}
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
