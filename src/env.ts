import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const optionalUrl = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.url().optional()
);

const optionalString = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.string().min(1).optional()
);

const optionalResendApiKey = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z
    .string()
    .regex(/^re_[A-Za-z0-9_-]+$/)
    .optional()
);

export const env = createEnv({
  server: {
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
    APP_URL: z.url().default("http://localhost:3000"),
    AUTH_REGISTRATION: z
      .enum(["public", "disabled", "invitation"])
      .default("public"),
    AUTH_TRUSTED_PROXY_IPS: optionalString,
    EMAIL_PROVIDER: z.enum(["disabled", "resend"]).default("disabled"),
    RESEND_API_KEY: optionalResendApiKey,
    RESEND_FROM_EMAIL: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.email().optional()
    ),
    RESEND_FROM_NAME: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.string().trim().min(1).max(100).optional()
    ),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    SEED_ADMIN_EMAIL: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.email().optional()
    ),
    S3_ENDPOINT: optionalUrl,
    STRIPE_SECRET_KEY: optionalString,
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development")
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000")
  },
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
    APP_URL: process.env.APP_URL,
    AUTH_REGISTRATION: process.env.AUTH_REGISTRATION,
    AUTH_TRUSTED_PROXY_IPS: process.env.AUTH_TRUSTED_PROXY_IPS,
    EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
    RESEND_FROM_NAME: process.env.RESEND_FROM_NAME,
    LOG_LEVEL: process.env.LOG_LEVEL,
    SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL,
    S3_ENDPOINT: process.env.S3_ENDPOINT,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL
  },
  emptyStringAsUndefined: true
});

export function getEmailEnv() {
  if (env.EMAIL_PROVIDER !== "resend") return null;
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL || !env.RESEND_FROM_NAME) {
    throw new Error(
      "EMAIL_PROVIDER=resend requires RESEND_API_KEY, RESEND_FROM_EMAIL and RESEND_FROM_NAME."
    );
  }
  return {
    apiKey: env.RESEND_API_KEY,
    fromEmail: env.RESEND_FROM_EMAIL,
    fromName: env.RESEND_FROM_NAME
  };
}

// Fail fast during startup/build when Email is explicitly enabled but incomplete.
if (env.EMAIL_PROVIDER === "resend") getEmailEnv();
