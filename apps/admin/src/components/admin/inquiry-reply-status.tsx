"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { resendInquiryReply } from "@/server/content-actions";

const WORDS = {
  sent: "Sent to the buyer",
  logged: "Not sent: email isn’t set up yet",
  failed: "Couldn’t be sent",
} as const;

/** Whether the buyer got the automatic "we received your request" email, with a button to send it again. */
export function InquiryReplyStatus({ id, email, status, at }: { id: string; email: string; status: keyof typeof WORDS | null; at: string | null }) {
  const [pending, start] = useTransition();
  const ok = status === "sent";
  const send = () =>
    start(async () => {
      const r = await resendInquiryReply(id).catch(() => null);
      if (r?.status === "sent") toast.success(`Confirmation sent to ${email}`);
      else if (r?.status === "logged") toast.warning("Email isn’t set up yet, so nothing was sent. Connect the Gmail account in the server settings.");
      else toast.error("Couldn’t send the email. Please try again later.");
    });
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="text-[13px]">
        <p className="flex items-center gap-2 font-medium">
          <span className={ok ? "size-2 rounded-full bg-emerald-600" : status ? "size-2 rounded-full bg-amber-500" : "size-2 rounded-full bg-muted-foreground/40"} aria-hidden />
          {status ? WORDS[status] : "Not sent yet"}
          {ok && at && <span className="font-normal text-muted-foreground">· {new Date(at).toLocaleString()}</span>}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          A confirmation written for this request type (samples, price offer, question or call) that restates what they asked for, in the buyer’s
          language. Change the wording in Website → Page text → Request confirmation email.
        </p>
      </div>
      <Button type="button" size="sm" variant="outline" onClick={send} disabled={pending}>
        {pending ? "Sending…" : ok ? "Send again" : "Send now"}
      </Button>
    </div>
  );
}
