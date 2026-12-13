import "server-only";
import { Resend } from "resend";
import { getEmailEnv } from "@/env";
import { logger } from "@/server/logger";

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

export async function sendMail(email: EmailDetails) {
  const config = getEmailEnv();
  if (!config) throw new Error("The email module is disabled.");

  const result = await new Resend(config.apiKey).emails.send({
    from: `${config.fromName} <${config.fromEmail}>`,
    to: email.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
    attachments: email.attachments
  });

  if (result.error) {
    logger.error(
      { provider: "resend", code: result.error.name },
      "Transactional email delivery failed"
    );
    throw new Error("Transactional email delivery failed.");
  }

  return result.data;
}
