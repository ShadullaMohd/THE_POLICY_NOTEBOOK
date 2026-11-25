export interface EmailMessage {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(
  message: EmailMessage
): Promise<{ delivered: boolean; mode: string }> {
  const apiKey = process.env.RESEND_API_KEY || process.env.EMAIL_API_KEY;
  const fromAddress =
    process.env.NEWSLETTER_FROM || 'The Policy Notebook <onboarding@resend.dev>';

  if (apiKey && process.env.EMAIL_PROVIDER === 'resend') {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromAddress,
        to: Array.isArray(message.to) ? message.to : [message.to],
        subject: message.subject,
        html: message.html,
        text: message.text,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Email provider error (${response.status}): ${errText}`);
    }

    return { delivered: true, mode: 'resend' };
  }

  console.info('[EmailService:DemoMode]', {
    from: fromAddress,
    toCount: Array.isArray(message.to) ? message.to.length : 1,
    subject: message.subject,
  });

  return { delivered: true, mode: 'local-log' };
}
