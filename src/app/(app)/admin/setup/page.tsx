import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { PASSWORD_RULE } from "@/lib/access/staff";
import { staffRepo } from "@/lib/db";
import { setupOwner } from "@/server/auth-actions";

export const metadata: Metadata = {
  title: "Set up the admin",
  robots: { index: false },
};

async function SetupContent() {
  await connection(); // reads the session and database: always per request
  if ((await (await staffRepo()).count()) > 0) redirect("/admin/login");
  return (
    <AuthCard
      title="Set up the admin"
      am="የመጀመሪያ ባለቤት"
      intro={
        <>
          Create the first <strong className="text-foreground">owner</strong>{" "}
          account. This page only works once. The setup key is the
          ADMIN_PASSWORD value in the server’s environment.
        </>
      }
    >
      <AuthForm
        action={setupOwner}
        submit="Create owner account"
        fields={[
          {
            name: "setupKey",
            label: "Setup key",
            type: "password",
            autoComplete: "off",
          },
          { name: "name", label: "Your name", autoComplete: "name" },
          {
            name: "email",
            label: "Your email",
            type: "email",
            autoComplete: "username",
          },
          {
            name: "password",
            label: "Choose a password",
            type: "password",
            autoComplete: "new-password",
            hint: PASSWORD_RULE,
          },
        ]}
      />
    </AuthCard>
  );
}

export default function SetupPage() {
  return (
    <Suspense
      fallback={<main className="admin-root min-h-dvh bg-secondary/40" />}
    >
      <SetupContent />
    </Suspense>
  );
}
