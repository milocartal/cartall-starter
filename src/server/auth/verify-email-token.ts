// src/server/auth/verify-email-token.ts
import { createHash, randomBytes } from "crypto";
import { addMinutes, isBefore } from "date-fns";
import { env } from "@/env";
import { db } from "@/server/db";

export const EMAIL_VERIFICATION_TTL_MIN = 60 * 24; // 24h pour vérification email

export function createRawToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}
export function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

export async function issueEmailVerificationToken(email: string) {
  try {
    // Invalide les anciens tokens pour cet email
    await db.verifyEmailToken.deleteMany({ where: { email } });

    const raw = createRawToken();
    const tokenHash = sha256(raw);
    const expires = addMinutes(new Date(), EMAIL_VERIFICATION_TTL_MIN);

    await db.verifyEmailToken.create({
      data: { tokenHash, email, expires }
    });

    const base = env.NEXT_PUBLIC_APP_URL;
    const url = `${base}/verify-email/${raw}`;
    return { raw, url };
  } catch (error) {
    console.error(
      "Erreur lors de la création du token de vérification:",
      error
    );
    throw new Error("Impossible de créer le token de vérification");
  }
}

export async function verifyEmailToken(raw: string): Promise<boolean> {
  const rec = await db.verifyEmailToken.findUnique({
    where: { tokenHash: sha256(raw) }
  });
  if (!rec) return false;
  if (rec.usedAt) return false;
  if (isBefore(rec.expires, new Date())) {
    await db.verifyEmailToken.delete({ where: { tokenHash: rec.tokenHash } });
    return false;
  }
  return true;
}

export async function verifyAndGetEmailToken(raw: string) {
  const rec = await db.verifyEmailToken.findUnique({
    where: { tokenHash: sha256(raw) }
  });
  if (!rec) return null;
  if (rec.usedAt) return null;
  if (isBefore(rec.expires, new Date())) {
    await db.verifyEmailToken.delete({ where: { tokenHash: rec.tokenHash } });
    return null;
  }
  return rec;
}

export async function consumeEmailTokenAndVerifyEmail(raw: string) {
  try {
    const rec = await verifyAndGetEmailToken(raw);
    if (!rec) return null;

    // Trouve l'utilisateur avec cet email
    const user = await db.user.findUnique({
      where: { email: rec.email }
    });

    if (!user) return null;

    await db.$transaction([
      db.user.update({
        where: { email: rec.email },
        data: { emailVerified: true }
      }),
      db.verifyEmailToken.update({
        where: { tokenHash: rec.tokenHash },
        data: { usedAt: new Date() }
      }),
      db.verifyEmailToken.deleteMany({ where: { email: rec.email } }) // ménage
    ]);
    return { ok: true, email: rec.email, userId: user.id };
  } catch (error) {
    console.error("Erreur lors de la vérification de l'email:", error);
    return null;
  }
}
