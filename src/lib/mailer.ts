import { env } from "@/env";
import { Resend } from "resend";

interface Attachment {
  filename: string;
  path?: string;
  content?: Buffer | string;
  contentId?: string;
}

export interface EmailDetails {
  subject: string;
  to: string | string[];
  html: string;
  text: string;
  attachments?: Attachment[];
}

export const resend = new Resend(env.RESEND_API_KEY!);

export async function sendMail(email: EmailDetails) {
  try {
    const result = await resend.emails.send({
      from: `${env.RESEND_FROM_NAME} <${env.RESEND_FROM_EMAIL}>`,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      attachments: email.attachments
    });

    if (result.error) {
      throw new Error(`Resend API error: ${result.error.message}`);
    }

    return result;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Failed to send email:", {
      error: errorMessage,
      recipient: email.to,
      subject: email.subject
    });
    throw new Error(`Email delivery failed: ${errorMessage}`);
  }
}
