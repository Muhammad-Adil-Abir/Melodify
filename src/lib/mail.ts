/**
 * Mail adapter.
 *
 * Transactional email is delivered through Resend when `RESEND_API_KEY` and
 * `EMAIL_FROM` are configured. Without them, Melodify logs the message and
 * returns `delivered: false` so the UI can surface the actionable link instead
 * of pretending an email was sent.
 */
type MailInput = { to: string; subject: string; text: string; html?: string };

export function isMailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendMail({ to, subject, text, html }: MailInput): Promise<{ delivered: boolean; error?: string }> {
  if (!isMailConfigured()) {
    console.info(`[melodify:mail:dev] ${subject} -> ${to}\n${text}`);
    return { delivered: false };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject,
        text,
        html: html ?? `<p>${text.replace(/\n/g, "<br />")}</p>`,
      }),
    });
    if (!response.ok) {
      return { delivered: false, error: `Mail provider responded with ${response.status}` };
    }
    return { delivered: true };
  } catch (error) {
    return { delivered: false, error: error instanceof Error ? error.message : "Unknown mail error" };
  }
}

export function appUrl(path: string): string {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${base.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}
