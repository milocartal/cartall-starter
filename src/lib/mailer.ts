import { env } from "@/env";
import { Resend } from "resend";

/**
 * Configuration d'une pièce jointe pour un email.
 * Permet d'attacher des fichiers (images, PDFs, etc.) aux emails envoyés.
 */
interface Attachment {
  /** Nom du fichier affiché au destinataire */
  filename: string;
  /** Chemin local du fichier à attacher */
  path?: string;
  /** Contenu du fichier sous forme de Buffer ou string */
  content?: Buffer | string;
  /** Identifiant unique pour référencer la pièce jointe dans le HTML (ex: pour des images inline) */
  contentId?: string;
}

/**
 * Détails complets d'un email à envoyer.
 * Contient toutes les informations nécessaires pour l'envoi d'un email via Resend.
 */
export interface EmailDetails {
  /** Sujet de l'email */
  subject: string;
  /** Destinataire(s) de l'email - peut être une adresse unique ou un tableau d'adresses */
  to: string | string[];
  /** Contenu HTML de l'email (pour les clients supportant le HTML) */
  html: string;
  /** Contenu texte brut de l'email (fallback pour les clients ne supportant pas le HTML) */
  text: string;
  /** Pièces jointes optionnelles à inclure dans l'email */
  attachments?: Attachment[];
}

/**
 * Instance du client Resend pour l'envoi d'emails.
 * Configurée avec la clé API depuis les variables d'environnement.
 */
export const resend = new Resend(env.RESEND_API_KEY!);

/**
 * Envoie un email via le service Resend.
 * Gère automatiquement l'expéditeur depuis les variables d'environnement.
 * En cas d'erreur, log les détails et relance une exception avec un message détaillé.
 *
 * @param email - Les détails de l'email à envoyer
 * @returns Une promesse contenant le résultat de l'envoi (incluant l'ID de l'email)
 * @throws {Error} Si l'envoi échoue (problème réseau, API Resend, email invalide, etc.)
 *
 * @example
 * ```typescript
 * // Envoi d'un email simple
 * await sendMail({
 *   to: 'user@example.com',
 *   subject: 'Bienvenue !',
 *   text: 'Merci de vous être inscrit.',
 *   html: '<p>Merci de vous être inscrit.</p>'
 * });
 *
 * // Envoi avec pièce jointe
 * await sendMail({
 *   to: ['user1@example.com', 'user2@example.com'],
 *   subject: 'Facture',
 *   text: 'Voici votre facture.',
 *   html: '<p>Voici votre facture.</p>',
 *   attachments: [{
 *     filename: 'facture.pdf',
 *     path: '/tmp/facture.pdf'
 *   }]
 * });
 * ```
 */
export async function sendMail(email: EmailDetails) {
  try {
    // Envoie l'email via Resend avec l'expéditeur configuré
    const result = await resend.emails.send({
      from: `${env.RESEND_FROM_NAME} <${env.RESEND_FROM_EMAIL}>`,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      attachments: email.attachments
    });

    // Vérifie si Resend a retourné une erreur
    if (result.error) {
      throw new Error(`Resend API error: ${result.error.message}`);
    }

    return result;
  } catch (error) {
    // Extrait le message d'erreur de manière sécurisée
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";

    // Log l'erreur avec les détails pour faciliter le débogage
    console.error("Failed to send email:", {
      error: errorMessage,
      recipient: email.to,
      subject: email.subject
    });

    // Relance l'erreur avec un message contextualisé
    throw new Error(`Email delivery failed: ${errorMessage}`);
  }
}
