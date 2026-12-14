export interface ConfirmationMailInput {
  to: string;
  studentName: string;
  confirmedItems: Array<{
    eventTitle: string;
    registrationCode: string;
    venue: string;
    scheduleText: string;
  }>;
}

export interface MailResult {
  sent: boolean;
  reason?: string;
}

/**
 * Sends a registration confirmation email after database commit.
 * Failures are caught and logged so online passes remain available.
 */
export async function sendRegistrationConfirmationEmail(
  input: ConfirmationMailInput
): Promise<MailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.MAIL_FROM || "Buddy Connect 2026 <noreply@buddyconnect.local>";

  if (!apiKey) {
    console.info(
      `[mail] RESEND_API_KEY not configured; skipping email to ${input.to} (${input.confirmedItems.length} pass(es) remain available online).`
    );
    return { sent: false, reason: "Email provider not configured" };
  }

  try {
    const lines = input.confirmedItems
      .map(
        (item) =>
          `• ${item.eventTitle} (${item.registrationCode}) — ${item.venue} | ${item.scheduleText}`
      )
      .join("\n");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [input.to],
        subject: "Buddy Connect 2026 — Registration Confirmed",
        text: `Hi ${input.studentName},\n\nYour free Buddy Connect 2026 registration(s) are confirmed:\n\n${lines}\n\nView your QR passes, coordinator details, and directions anytime in My Buddy Connect.\n`,
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "Unknown error");
      console.error("[mail] Failed to send confirmation email:", response.status, errText);
      return { sent: false, reason: `HTTP ${response.status}` };
    }

    return { sent: true };
  } catch (err) {
    console.error("[mail] Error sending confirmation email:", err);
    return { sent: false, reason: err instanceof Error ? err.message : "Network error" };
  }
}
