import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { AuthForm } from "@/components/admin/auth-form";
import { Notice } from "@/components/admin/kit";
import { findToken, PASSWORD_RULE } from "@/lib/access/staff";
import { getSiteName } from "@/lib/content/site-name";
import { staffRepo } from "@/lib/db";
import { acceptInvite } from "@/server/auth-actions";

export const metadata: Metadata = {
  title: "Accept invite",
  robots: { index: false },
};

async function AcceptInviteContent({
  searchParams,
}: {
  searchParams: PageProps<"/admin/accept-invite">["searchParams"];
}) {
  await connection(); // reads the session and database: always per request
  const raw = String((await searchParams).token ?? "");
  const token = await findToken(raw, "invite");
  const user = token
    ? await (await staffRepo()).findOneBy({ id: token.userId })
    : null;
  const name = await getSiteName();
  return (
    <AuthCard
      title={`Welcome to the ${name} admin`}
      am="እንኳን ደህና መጡ"
      intro={
        user
          ? `Hello ${user.name}. Choose a password to finish setting up your account (${user.email}).`
          : undefined
      }
    >
      {user ? (
        <AuthForm
          action={acceptInvite}
          submit="Set password and sign in"
          hidden={{ token: raw }}
          fields={[
            {
              name: "password",
              label: "Password",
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
          This invite link has expired or was already used. Ask the person who
          invited you for a new one, or{" "}
          <Link href="/admin/login" className="underline">
            sign in
          </Link>
          .
        </Notice>
      )}
    </AuthCard>
  );
}

export default function AcceptInvitePage({
  searchParams,
}: PageProps<"/admin/accept-invite">) {
  return (
    <Suspense
      fallback={<main className="admin-root min-h-dvh bg-secondary/40" />}
    >
      <AcceptInviteContent searchParams={searchParams} />
    </Suspense>
  );
}
