import { z } from "zod";

const absoluteUrl = z
  .string()
  .trim()
  .refine((value) => {
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  }, "Must be an absolute URL");

const nonEmpty = z.string().trim().min(1);

const email = z
  .string()
  .trim()
  .refine((value) => value.includes("@"), "Must be an email address");

const serverSchema = z.object({
  DATABASE_URL: absoluteUrl.optional(),
  DIRECT_URL: absoluteUrl.optional(),
  CLERK_SECRET_KEY: nonEmpty.optional(),
  CLERK_WEBHOOK_SIGNING_SECRET: nonEmpty.optional(),
  RAZORPAY_KEY_ID: nonEmpty.optional(),
  RAZORPAY_KEY_SECRET: nonEmpty.optional(),
  RAZORPAY_WEBHOOK_SECRET: nonEmpty.optional(),
  // Redis connection settings are validated in isolation so a bad cache URL cannot disable PostgreSQL.
  UPSTASH_REDIS_REST_URL: nonEmpty.optional(),
  UPSTASH_REDIS_REST_TOKEN: nonEmpty.optional(),
  SCAN_EVENTS_QUEUE_URL: absoluteUrl.optional(),
  CRON_SECRET: nonEmpty.optional(),
  SUPPORT_EMAIL: email.optional(),
  PRIVACY_CONTACT_EMAIL: email.optional(),
});

const publicSchema = z.object({
  appUrl: absoluteUrl,
  qrBaseUrl: absoluteUrl,
  clerkPublishableKey: nonEmpty.optional(),
});

export type ServerEnv = z.infer<typeof serverSchema>;
export type PublicEnv = z.infer<typeof publicSchema>;
export type ServerEnvKey = keyof ServerEnv;
export type EnvInput = Record<string, string | undefined>;

/** Treat empty strings and blueprint placeholders as "not configured". */
export function cleanEnvValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  if (/^(REPLACE|CHANGEME|REPLACE_ME|.*_(REPLACE|REPLACE_ME|CHANGEME))$/i.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function parseServerEnv(input: EnvInput): ServerEnv {
  return serverSchema.parse({
    DATABASE_URL: cleanEnvValue(input.DATABASE_URL),
    DIRECT_URL: cleanEnvValue(input.DIRECT_URL),
    CLERK_SECRET_KEY: cleanEnvValue(input.CLERK_SECRET_KEY),
    CLERK_WEBHOOK_SIGNING_SECRET: cleanEnvValue(input.CLERK_WEBHOOK_SIGNING_SECRET),
    RAZORPAY_KEY_ID: cleanEnvValue(input.RAZORPAY_KEY_ID),
    RAZORPAY_KEY_SECRET: cleanEnvValue(input.RAZORPAY_KEY_SECRET),
    RAZORPAY_WEBHOOK_SECRET: cleanEnvValue(input.RAZORPAY_WEBHOOK_SECRET),
    UPSTASH_REDIS_REST_URL: cleanEnvValue(input.UPSTASH_REDIS_REST_URL),
    UPSTASH_REDIS_REST_TOKEN: cleanEnvValue(input.UPSTASH_REDIS_REST_TOKEN),
    SCAN_EVENTS_QUEUE_URL: cleanEnvValue(input.SCAN_EVENTS_QUEUE_URL),
    CRON_SECRET: cleanEnvValue(input.CRON_SECRET),
    SUPPORT_EMAIL: cleanEnvValue(input.SUPPORT_EMAIL),
    PRIVACY_CONTACT_EMAIL: cleanEnvValue(input.PRIVACY_CONTACT_EMAIL),
  });
}

export function parsePublicEnv(input: EnvInput): PublicEnv {
  return publicSchema.parse({
    appUrl: cleanEnvValue(input.NEXT_PUBLIC_APP_URL) ?? "http://localhost:3000",
    qrBaseUrl: cleanEnvValue(input.NEXT_PUBLIC_QR_BASE_URL) ?? "http://localhost:3000/r",
    clerkPublishableKey: cleanEnvValue(input.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY),
  });
}

let cachedServerEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cachedServerEnv ??= parseServerEnv(process.env);
  return cachedServerEnv;
}

/** Test-only helper: env is parsed once per process by design. */
export function resetServerEnvCache(): void {
  cachedServerEnv = undefined;
}

export function requireConfig<K extends ServerEnvKey>(key: K): NonNullable<ServerEnv[K]> {
  const value = getServerEnv()[key];
  if (value === undefined) {
    throw new Error(`${key} is not configured. Copy .env.example to .env.local and set it.`);
  }
  return value as NonNullable<ServerEnv[K]>;
}

export function isClerkConfigured(input: EnvInput = process.env): boolean {
  const publishableKey = parsePublicEnv(input).clerkPublishableKey;
  const secretKey = cleanEnvValue(input.CLERK_SECRET_KEY);
  return Boolean(publishableKey && secretKey);
}

export interface ConfigSummary {
  demoMode: boolean;
  clerk: boolean;
  database: boolean;
  razorpay: boolean;
  redis: boolean;
  durableScanQueue: boolean;
}

/** Boolean-only summary; safe to return from a public health endpoint. */
export function getConfigSummary(): ConfigSummary {
  const env = getServerEnv();
  const clerk = isClerkConfigured();
  return {
    demoMode: !clerk,
    clerk,
    database: Boolean(env.DATABASE_URL && env.DIRECT_URL),
    razorpay: Boolean(
      env.RAZORPAY_KEY_ID?.startsWith("rzp_test_") &&
      env.RAZORPAY_KEY_SECRET &&
      env.RAZORPAY_WEBHOOK_SECRET,
    ),
    redis: Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
    durableScanQueue: Boolean(env.SCAN_EVENTS_QUEUE_URL),
  };
}
