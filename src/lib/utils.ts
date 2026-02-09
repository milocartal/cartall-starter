import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { env } from "@/env";
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Encrypt a token using AES-256-GCM
 */
export function encryptToken(token: string): string {
  const algorithm = "aes-256-gcm";
  const key = Buffer.from(env.BETTER_AUTH_SECRET.padEnd(32, "0").slice(0, 32));
  const iv = randomBytes(16);

  const cipher = createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(token, "utf8", "hex");
  encrypted += cipher.final("hex");

  const authTag = cipher.getAuthTag();

  // Format: iv:authTag:encryptedData
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
}

/**
 * Decrypt a token that was encrypted with encryptToken
 */
export function decryptToken(encryptedToken: string): string {
  const algorithm = "aes-256-gcm";
  const key = Buffer.from(env.BETTER_AUTH_SECRET.padEnd(32, "0").slice(0, 32));

  const [ivHex, authTagHex, encrypted] = encryptedToken.split(":");

  if (!ivHex || !authTagHex || !encrypted) {
    throw new Error("Invalid encrypted token format");
  }

  const iv = Buffer.from(ivHex, "hex");
  const authTag = Buffer.from(authTagHex, "hex");

  const decipher = createDecipheriv(algorithm, key, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

/**
 * Convertit une chaîne de caractères en un slug compatible avec les URLs.
 *
 * La fonction normalise la chaîne, supprime les diacritiques, la met en minuscules,
 * remplace les caractères non alphanumériques par des tirets et retire les tirets en début/fin.
 *
 * @param name - La chaîne à convertir en slug.
 * @returns La version slugifiée de la chaîne d'entrée.
 */
export function toSlug(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Génère une valeur de repli ("fallback") à partir d'un nom donné.
 *
 * - Si le nom est nul, indéfini ou vide, retourne "RPG".
 * - Si le nom contient un seul mot, retourne ce mot avec la première lettre en majuscule.
 * - Si le nom contient plusieurs mots, conserve uniquement le premier et le dernier mot,
 *   puis retourne ces mots avec la première lettre en majuscule, séparés par un espace.
 *
 * @param name Le nom à transformer en valeur de repli.
 * @returns La valeur de repli formatée.
 */
export function toFallback(name: string | null | undefined) {
  if (!name || name.trim() === "") {
    return "RPG";
  }

  const words = name.split(" ");
  if (words.length === 0) {
    return "RPG";
  } else if (words.length === 1) {
    return name.charAt(0).toUpperCase() + name.slice(1);
  } else {
    if (words.length > 2) {
      words.splice(1, words.length - 2);
    }
    const fallbackWords = words.map(
      (word) => word.charAt(0).toUpperCase() + word.slice(1)
    );
    return fallbackWords.join(" ");
  }
}
