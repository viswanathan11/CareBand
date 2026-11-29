require('dotenv/config');
const { z } = require('zod');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES_IN: z.string().default('15m'),
  REFRESH_TOKEN_EXPIRES_DAYS: z.coerce.number().int().positive().default(30),
  FIREBASE_PROJECT_ID: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  SMS_GATEWAY_API_KEY: z.string().optional(),
  CORS_ORIGIN: z.string().default('http://localhost:8081'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.issues);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production' && (!data.JWT_SECRET || data.JWT_SECRET === 'replace_with_secure_random_string')) {
  console.error('FATAL: JWT_SECRET must be set to a secure random value in production.');
  process.exit(1);
}

const env = {
  ...data,
  JWT_SECRET:
    data.JWT_SECRET && data.JWT_SECRET.trim().length > 0
      ? data.JWT_SECRET
      : 'dev-insecure-jwt-secret-change-in-production',
};

module.exports = env;
