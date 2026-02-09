// src/server/auth/password-token.ts
import { createHash, randomBytes } from "crypto";
import { addMinutes, isBefore } from "date-fns";
import { env } from "@/env";
import { db } from "@/server/db";

export const TOKEN_TTL_MIN = { RESET: 30, INVITE: 60 * 24 }; // 24h invite

export function createRawToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}
export function sha256(s: string) {
  return createHash("sha256").update(s).digest("hex");
}

export async function issueToken(userId: string, purpose: "RESET" | "INVITE") {
  try {
    // Invalide les anciens du même type
    await db.passwordToken.deleteMany({ where: { userId, purpose } });

    const raw = createRawToken();
    const tokenHash = sha256(raw);
    const expires = addMinutes(new Date(), TOKEN_TTL_MIN[purpose]);

    await db.passwordToken.create({
      data: { tokenHash, purpose, expires, userId }
    });

    const base = env.NEXT_PUBLIC_APP_URL;
    const path = purpose === "INVITE" ? "set-password" : "reset-password";
    const url = `${base}/${path}/${raw}`;
    return { raw, url };
  } catch (error) {
    console.error("Erreur lors de la création du token:", error);
    throw new Error("Impossible de créer le token de réinitialisation");
  }
}

export async function verifyToken(
  raw: string,
  purpose: "RESET" | "INVITE"
): Promise<boolean> {
  try {
    const rec = await db.passwordToken.findUnique({
      where: { tokenHash: sha256(raw) }
    });
    if (rec?.purpose !== purpose) return false;
    if (rec.usedAt) return false;
    if (isBefore(rec.expires, new Date())) {
      await db.passwordToken.delete({ where: { tokenHash: rec.tokenHash } });
      return false;
    }
    return true;
  } catch (error) {
    console.error("Erreur lors de la vérification du token:", error);
    return false;
  }
}

export async function verifyAndGetToken(
  raw: string,
  purpose: "RESET" | "INVITE"
) {
  try {
    const rec = await db.passwordToken.findUnique({
      where: { tokenHash: sha256(raw) }
    });
    if (rec?.purpose !== purpose) return null;
    if (rec.usedAt) return null;
    if (isBefore(rec.expires, new Date())) {
      await db.passwordToken.delete({ where: { tokenHash: rec.tokenHash } });
      return null;
    }
    return rec;
  } catch (error) {
    console.error("Erreur lors de la récupération du token:", error);
    return null;
  }
}

export async function consumeTokenAndSetPassword(
  raw: string,
  purpose: "RESET" | "INVITE",
  newPasswordHash: string
) {
  try {
    const rec = await verifyAndGetToken(raw, purpose);
    if (!rec) return null;

    await db.$transaction([
      db.passwordToken.update({
        where: { tokenHash: rec.tokenHash },
        data: { usedAt: new Date() }
      }),
      db.passwordToken.deleteMany({ where: { userId: rec.userId } }) // ménage
    ]);
    return { ok: true, userId: rec.userId };
  } catch (error) {
    console.error("Erreur lors de la réinitialisation du mot de passe:", error);
    return null;
  }
}
