import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { currentStaff } from "@/lib/access/staff";
import { staffRepo } from "@/lib/db";
import { login } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (await currentStaff()) redirect("/admin");
  if ((await (await staffRepo()).count()) === 0) redirect("/admin/setup");
  const next = (await searchParams).next;
  return (
    <AuthCard
      title="Staff sign in"
      am="የሰራተኛ መግቢያ"
      intro="For Eset Coffee staff. Use the account you were invited to."
      footer={
        <Link href="/admin/forgot-password" className="text-primary hover:underline">
          Forgot your password?
        </Link>
      }
    >
      <AuthForm
        action={login}
        submit="Sign in"
        hidden={typeof next === "string" ? { next } : undefined}
        fields={[
          { name: "email", label: "Email", type: "email", autoComplete: "username" },
          { name: "password", label: "Password", type: "password", autoComplete: "current-password" },
        ]}
      />
    </AuthCard>
  );
}
