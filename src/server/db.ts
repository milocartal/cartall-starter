import { PrismaClient } from "@/generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/env";

/**
 * Crée une nouvelle instance de PrismaClient configurée pour PostgreSQL.
 * Utilise l'adaptateur PrismaPg pour optimiser les performances avec PostgreSQL.
 * Log uniquement les erreurs pour éviter un output verbeux en production.
 *
 * @returns Une nouvelle instance de PrismaClient configurée
 */
const createPrismaClient = () =>
  new PrismaClient({
    // Adaptateur PostgreSQL pour de meilleures performances
    adapter: new PrismaPg({ connectionString: env.DATABASE_URL }),
    // Log uniquement les erreurs pour réduire le bruit dans les logs
    log: ["error"]
  });

/**
 * Type global augmenté pour stocker l'instance Prisma.
 * Permet de persister le client Prisma entre les rechargements de module en développement.
 */
const globalForPrisma = globalThis as unknown as {
  prisma: ReturnType<typeof createPrismaClient> | undefined;
};

/**
 * Instance singleton de PrismaClient pour interagir avec la base de données.
 *
 * Pattern singleton pour éviter de créer plusieurs connexions à la base de données :
 * - En production : crée une seule instance
 * - En développement : réutilise l'instance existante pour éviter l'épuisement des connexions
 *   lors du hot-reloading (Next.js recharge les modules mais pas globalThis)
 *
 * @example
 * ```typescript
 * // Utilisation dans un route handler
 * import { db } from '@/server/db';
 *
 * export async function GET() {
 *   const users = await db.user.findMany();
 *   return Response.json(users);
 * }
 *
 * // Utilisation dans un server action
 * 'use server';
 * import { db } from '@/server/db';
 *
 * export async function createUser(data: UserData) {
 *   return await db.user.create({ data });
 * }
 * ```
 */
export const db = globalForPrisma.prisma ?? createPrismaClient();

// En développement, stocke l'instance dans globalThis pour la réutiliser
// Évite l'erreur "too many clients" lors du hot-reloading
if (env.NODE_ENV !== "production") globalForPrisma.prisma = db;
