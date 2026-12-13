import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";
import { validateOAuthCredentialPair } from "./modules/auth/config";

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
  skipValidation: process.env.SKIP_ENV_VALIDATION === "true",
  server: {
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
    APP_URL: z.url().default("http://localhost:3000"),
    AUTH_REGISTRATION: z
      .enum(["public", "disabled", "invitation"])
      .default("public"),
    AUTH_TRUSTED_PROXY_IPS: optionalString,
    AUTH_TWO_FACTOR_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    AUTH_PASSKEY_ENABLED: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    AUTH_PASSKEY_RP_ID: optionalString,
    AUTH_GITHUB_CLIENT_ID: optionalString,
    AUTH_GITHUB_CLIENT_SECRET: optionalString,
    AUTH_GOOGLE_CLIENT_ID: optionalString,
    AUTH_GOOGLE_CLIENT_SECRET: optionalString,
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
    STORAGE_MAX_CONCURRENT_VALIDATIONS: z.coerce
      .number()
      .int()
      .min(1)
      .max(32)
      .default(2),
    STORAGE_USER_MAX_FILES: z.coerce
      .number()
      .int()
      .min(1)
      .max(100000)
      .default(1000),
    STORAGE_USER_MAX_BYTES_MB: z.coerce
      .number()
      .int()
      .min(1)
      .max(1000000)
      .default(1024),
    STORAGE_ORGANIZATION_MAX_FILES: z.coerce
      .number()
      .int()
      .min(1)
      .max(1000000)
      .default(10000),
    STORAGE_ORGANIZATION_MAX_BYTES_MB: z.coerce
      .number()
      .int()
      .min(1)
      .max(10000000)
      .default(10240),
    BILLING_PROVIDER: z.enum(["disabled", "stripe"]).default("disabled"),
    STRIPE_SECRET_KEY: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z
        .string()
        .regex(/^sk_(test|live)_[A-Za-z0-9_]+$/)
        .optional()
    ),
    STRIPE_WEBHOOK_SECRET: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z
        .string()
        .regex(/^whsec_[A-Za-z0-9_]+$/)
        .optional()
    ),
    STRIPE_PRO_PRICE_ID: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z
        .string()
        .regex(/^price_[A-Za-z0-9_]+$/)
        .optional()
    ),
    STRIPE_BUSINESS_PRICE_ID: z.preprocess(
      (value) => (value === "" ? undefined : value),
      z
        .string()
        .regex(/^price_[A-Za-z0-9_]+$/)
        .optional()
    ),
    BILLING_TRIAL_DAYS: z.coerce.number().int().min(0).max(365).default(14),
    PDF_PROVIDER: z.enum(["disabled", "puppeteer"]).default("disabled"),
    PDF_CHROMIUM_EXECUTABLE_PATH: optionalString,
    PDF_MAX_CONCURRENT: z.coerce.number().int().min(1).max(8).default(2),
    PDF_TIMEOUT_MS: z.coerce
      .number()
      .int()
      .min(1000)
      .max(120000)
      .default(30000),
    PDF_MAX_HTML_KB: z.coerce.number().int().min(1).max(1024).default(256),
    PDF_MAX_OUTPUT_MB: z.coerce.number().int().min(1).max(50).default(10),
    PDF_ALLOW_REMOTE_RESOURCES: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    PDF_ALLOWED_REMOTE_HOSTS: optionalString,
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
    AUTH_TWO_FACTOR_ENABLED: process.env.AUTH_TWO_FACTOR_ENABLED,
    AUTH_PASSKEY_ENABLED: process.env.AUTH_PASSKEY_ENABLED,
    AUTH_PASSKEY_RP_ID: process.env.AUTH_PASSKEY_RP_ID,
    AUTH_GITHUB_CLIENT_ID: process.env.AUTH_GITHUB_CLIENT_ID,
    AUTH_GITHUB_CLIENT_SECRET: process.env.AUTH_GITHUB_CLIENT_SECRET,
    AUTH_GOOGLE_CLIENT_ID: process.env.AUTH_GOOGLE_CLIENT_ID,
    AUTH_GOOGLE_CLIENT_SECRET: process.env.AUTH_GOOGLE_CLIENT_SECRET,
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
    STORAGE_MAX_CONCURRENT_VALIDATIONS:
      process.env.STORAGE_MAX_CONCURRENT_VALIDATIONS,
    STORAGE_USER_MAX_FILES: process.env.STORAGE_USER_MAX_FILES,
    STORAGE_USER_MAX_BYTES_MB: process.env.STORAGE_USER_MAX_BYTES_MB,
    STORAGE_ORGANIZATION_MAX_FILES: process.env.STORAGE_ORGANIZATION_MAX_FILES,
    STORAGE_ORGANIZATION_MAX_BYTES_MB:
      process.env.STORAGE_ORGANIZATION_MAX_BYTES_MB,
    BILLING_PROVIDER: process.env.BILLING_PROVIDER,
    STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
    STRIPE_PRO_PRICE_ID: process.env.STRIPE_PRO_PRICE_ID,
    STRIPE_BUSINESS_PRICE_ID: process.env.STRIPE_BUSINESS_PRICE_ID,
    BILLING_TRIAL_DAYS: process.env.BILLING_TRIAL_DAYS,
    PDF_PROVIDER: process.env.PDF_PROVIDER,
    PDF_CHROMIUM_EXECUTABLE_PATH: process.env.PDF_CHROMIUM_EXECUTABLE_PATH,
    PDF_MAX_CONCURRENT: process.env.PDF_MAX_CONCURRENT,
    PDF_TIMEOUT_MS: process.env.PDF_TIMEOUT_MS,
    PDF_MAX_HTML_KB: process.env.PDF_MAX_HTML_KB,
    PDF_MAX_OUTPUT_MB: process.env.PDF_MAX_OUTPUT_MB,
    PDF_ALLOW_REMOTE_RESOURCES: process.env.PDF_ALLOW_REMOTE_RESOURCES,
    PDF_ALLOWED_REMOTE_HOSTS: process.env.PDF_ALLOWED_REMOTE_HOSTS,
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

export function getSocialProvidersEnv() {
  return {
    github: validateOAuthCredentialPair(
      "GitHub OAuth",
      env.AUTH_GITHUB_CLIENT_ID,
      env.AUTH_GITHUB_CLIENT_SECRET
    ),
    google: validateOAuthCredentialPair(
      "Google OAuth",
      env.AUTH_GOOGLE_CLIENT_ID,
      env.AUTH_GOOGLE_CLIENT_SECRET
    )
  };
}

export function getPasskeyEnv() {
  if (!env.AUTH_PASSKEY_ENABLED) return null;

  const applicationOrigin = new URL(env.APP_URL).origin;
  const rpID = env.AUTH_PASSKEY_RP_ID ?? new URL(applicationOrigin).hostname;
  const hostname = new URL(applicationOrigin).hostname;
  if (hostname !== rpID && !hostname.endsWith(`.${rpID}`)) {
    throw new Error(
      "AUTH_PASSKEY_RP_ID must be the APP_URL hostname or one of its parent domains."
    );
  }

  return { origin: applicationOrigin, rpID };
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
    maxFileSize: env.STORAGE_MAX_FILE_SIZE_MB * 1024 * 1024,
    maxConcurrentValidations: env.STORAGE_MAX_CONCURRENT_VALIDATIONS,
    userQuota: {
      files: env.STORAGE_USER_MAX_FILES,
      bytes: BigInt(env.STORAGE_USER_MAX_BYTES_MB) * BigInt(1024) * BigInt(1024)
    },
    organizationQuota: {
      files: env.STORAGE_ORGANIZATION_MAX_FILES,
      bytes:
        BigInt(env.STORAGE_ORGANIZATION_MAX_BYTES_MB) *
        BigInt(1024) *
        BigInt(1024)
    }
  };
}

export function getBillingEnv() {
  if (env.BILLING_PROVIDER !== "stripe") return null;
  if (
    !env.STRIPE_SECRET_KEY ||
    !env.STRIPE_WEBHOOK_SECRET ||
    !env.STRIPE_PRO_PRICE_ID ||
    !env.STRIPE_BUSINESS_PRICE_ID
  ) {
    throw new Error(
      "BILLING_PROVIDER=stripe requires STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRO_PRICE_ID and STRIPE_BUSINESS_PRICE_ID."
    );
  }
  return {
    secretKey: env.STRIPE_SECRET_KEY,
    webhookSecret: env.STRIPE_WEBHOOK_SECRET,
    proPriceId: env.STRIPE_PRO_PRICE_ID,
    businessPriceId: env.STRIPE_BUSINESS_PRICE_ID,
    trialDays: env.BILLING_TRIAL_DAYS
  };
}

export function getPdfEnv() {
  if (env.PDF_PROVIDER !== "puppeteer") return null;
  if (!env.PDF_CHROMIUM_EXECUTABLE_PATH) {
    throw new Error(
      "PDF_PROVIDER=puppeteer requires PDF_CHROMIUM_EXECUTABLE_PATH."
    );
  }
  const allowedRemoteHosts = new Set(
    (env.PDF_ALLOWED_REMOTE_HOSTS ?? "")
      .split(",")
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean)
  );
  if (env.PDF_ALLOW_REMOTE_RESOURCES && allowedRemoteHosts.size === 0) {
    throw new Error(
      "PDF_ALLOW_REMOTE_RESOURCES=true requires PDF_ALLOWED_REMOTE_HOSTS."
    );
  }
  return {
    executablePath: env.PDF_CHROMIUM_EXECUTABLE_PATH,
    maxConcurrent: env.PDF_MAX_CONCURRENT,
    timeoutMs: env.PDF_TIMEOUT_MS,
    maxHtmlBytes: env.PDF_MAX_HTML_KB * 1024,
    maxOutputBytes: env.PDF_MAX_OUTPUT_MB * 1024 * 1024,
    allowRemoteResources: env.PDF_ALLOW_REMOTE_RESOURCES,
    allowedRemoteHosts
  };
}
