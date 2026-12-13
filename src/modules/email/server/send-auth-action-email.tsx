import "server-only";
import { render } from "react-email";
import { sendMail } from "@/lib/mailer";
import {
  AuthActionEmail,
  type AuthActionEmailProps
} from "../templates/auth-action-email";

export async function sendAuthActionEmail(
  input: AuthActionEmailProps & { to: string; subject: string }
) {
  const email = <AuthActionEmail {...input} />;
  const [html, text] = await Promise.all([
    render(email),
    render(email, { plainText: true })
  ]);
  return sendMail({ to: input.to, subject: input.subject, html, text });
}
