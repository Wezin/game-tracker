import "server-only";

//Minimal transactional email sender. Uses Resend's HTTP API directly (no SDK
//dependency needed) when RESEND_API_KEY is configured. Without a key - e.g. in
//local development - it logs the email to the server console instead of
//failing, so the auth flow stays fully testable without a real provider.
export async function sendEmail(params: { to: string; subject: string; html: string; text: string }) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM ?? "GameTracker <onboarding@resend.dev>";

    if (!apiKey) {
        console.log(
            `[email:dev-fallback] No RESEND_API_KEY set, not sending a real email.\n` +
            `  To: ${params.to}\n  Subject: ${params.subject}\n  ${params.text}`
        );
        return;
    }

    const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            from,
            to: params.to,
            subject: params.subject,
            html: params.html,
            text: params.text,
        }),
    });

    if (!res.ok) {
        const body = await res.text().catch(() => "");
        console.error(`Failed to send email via Resend: ${res.status} ${body}`);
    }
}
