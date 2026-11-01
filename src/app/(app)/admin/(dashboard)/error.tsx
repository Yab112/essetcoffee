"use client";

import Link from "next/link";
import { EmptyState } from "@/components/admin/kit";
import { PageBody } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";

// Shown when a page fails, most often because the signed-in person lacks the
// permission it needs (the server refuses and logs it). Production hides the
// exact reason, so the message covers both cases.
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PageBody>
      <EmptyState title="This page couldn’t be shown">
        <p>You may not have the permission it needs, or something went wrong on our side.</p>
        <p className="mt-1">Your roles are listed on your account page. Ask an owner if you should have access.</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button size="sm" variant="outline" onClick={reset}>Try again</Button>
          <Button size="sm" variant="outline" asChild>
            <Link href="/admin/account">Your account</Link>
          </Button>
        </div>
      </EmptyState>
    </PageBody>
  );
}
