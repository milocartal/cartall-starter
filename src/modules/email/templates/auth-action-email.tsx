import {
  EmailButton,
  EmailFooter,
  EmailHeader,
  EmailLayout,
  EmailText
} from "../components/email-components";

export interface AuthActionEmailProps {
  heading: string;
  message: string;
  actionLabel: string;
  actionUrl: string;
}

export function AuthActionEmail({
  heading,
  message,
  actionLabel,
  actionUrl
}: AuthActionEmailProps) {
  return (
    <EmailLayout preview={heading}>
      <EmailHeader>{heading}</EmailHeader>
      <EmailText>{message}</EmailText>
      <EmailButton href={actionUrl}>{actionLabel}</EmailButton>
      <EmailText>
        Si le bouton ne fonctionne pas, copiez cette adresse dans votre
        navigateur : {actionUrl}
      </EmailText>
      <EmailFooter />
    </EmailLayout>
  );
}

export default function AuthActionEmailPreview() {
  return (
    <AuthActionEmail
      heading="Vérifiez votre adresse email"
      message="Confirmez votre adresse email pour activer votre compte."
      actionLabel="Vérifier mon email"
      actionUrl="http://localhost:3000/verify-email/example-token"
    />
  );
}
