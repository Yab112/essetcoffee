import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { PASSWORD_RULE } from "@/lib/access/staff";
import { staffRepo } from "@/lib/db";
import { setupOwner } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Set up the admin", robots: { index: false } };

export default async function SetupPage() {
  if ((await (await staffRepo()).count()) > 0) redirect("/admin/login");
  return (
    <AuthCard
      title="Set up the admin"
      am="የመጀመሪያ ባለቤት"
      intro={
        <>
          Create the first <strong className="text-foreground">owner</strong> account. This page only works once. The setup key is the
          ADMIN_PASSWORD value in the server’s environment.
        </>
      }
    >
      <AuthForm
        action={setupOwner}
        submit="Create owner account"
        fields={[
          { name: "setupKey", label: "Setup key", type: "password", autoComplete: "off" },
          { name: "name", label: "Your name", autoComplete: "name" },
          { name: "email", label: "Your email", type: "email", autoComplete: "username" },
          { name: "password", label: "Choose a password", type: "password", autoComplete: "new-password", hint: PASSWORD_RULE },
        ]}
      />
    </AuthCard>
  );
}
