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
    AUDIT_RETENTION_DAYS: z.coerce
      .number()
      .int()
      .min(30)
      .max(3650)
      .default(365),
    SEED_ADMIN_EMAIL: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z.email().optional()
    ),
    STORAGE_PROVIDER: z.enum(["disabled", "s3"]).default("disabled"),
    S3_ENDPOINT: optionalUrl,
    S3_REGION: optionalString,
    S3_BUCKET: optionalString,
    S3_ACCESS_KEY_ID: optionalString,
    S3_SECRET_ACCESS_KEY: optionalString,
    S3_FORCE_PATH_STYLE: z
      .enum(["true", "false"])
      .default("true")
      .transform((value) => value === "true"),
    STORAGE_MAX_FILE_SIZE_MB: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(10),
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
    AUDIT_RETENTION_DAYS: process.env.AUDIT_RETENTION_DAYS,
    SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL,
    STORAGE_PROVIDER: process.env.STORAGE_PROVIDER,
    S3_ENDPOINT: process.env.S3_ENDPOINT,
    S3_REGION: process.env.S3_REGION,
    S3_BUCKET: process.env.S3_BUCKET,
    S3_ACCESS_KEY_ID: process.env.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: process.env.S3_SECRET_ACCESS_KEY,
    S3_FORCE_PATH_STYLE: process.env.S3_FORCE_PATH_STYLE,
    STORAGE_MAX_FILE_SIZE_MB: process.env.STORAGE_MAX_FILE_SIZE_MB,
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

export function getStorageEnv() {
  if (env.STORAGE_PROVIDER !== "s3") return null;
  if (
    !env.S3_ENDPOINT ||
    !env.S3_REGION ||
    !env.S3_BUCKET ||
    !env.S3_ACCESS_KEY_ID ||
    !env.S3_SECRET_ACCESS_KEY
  ) {
    throw new Error(
      "STORAGE_PROVIDER=s3 requires S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY."
    );
  }
  return {
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    maxFileSize: env.STORAGE_MAX_FILE_SIZE_MB * 1024 * 1024
  };
}
