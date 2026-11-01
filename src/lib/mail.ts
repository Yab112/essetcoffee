import "server-only";

// Sends an email through Resend's HTTP API when RESEND_API_KEY is set.
// Returns false when email is not configured or sending failed, so callers can
// fall back (for example, show an invite link to copy instead).
export async function sendMail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const from = process.env.MAIL_FROM ?? process.env.INQUIRY_NOTIFY_FROM ?? "Eset Coffee <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, subject, text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
