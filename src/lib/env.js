import { z } from "zod";

const nodeEnvSchema = z.enum(["development", "test", "production"]).default("development");

const dbEnvSchema = z.object({
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  MONGODB_DB_NAME: z.string().min(1, "MONGODB_DB_NAME is required"),
  NODE_ENV: nodeEnvSchema,
});

const authEnvSchema = z.object({
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
  NODE_ENV: nodeEnvSchema,
});

const nodeOnlySchema = z.object({
  NODE_ENV: nodeEnvSchema,
});

let cachedDbEnv = null;
let cachedAuthEnv = null;
let cachedNodeEnv = null;
let cachedEnv = null;

function parseEnv(schema, label) {
  const parsed = schema.safeParse(process.env);

  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid ${label} environment variables: ${message}`);
  }

  return parsed.data;
}

export function getDbEnv() {
  if (cachedDbEnv) {
    return cachedDbEnv;
  }

  cachedDbEnv = parseEnv(dbEnvSchema, "database");
  return cachedDbEnv;
}

export function getAuthEnv() {
  if (cachedAuthEnv) {
    return cachedAuthEnv;
  }

  cachedAuthEnv = parseEnv(authEnvSchema, "auth");
  return cachedAuthEnv;
}

export function getNodeEnv() {
  if (cachedNodeEnv) {
    return cachedNodeEnv;
  }

  cachedNodeEnv = parseEnv(nodeOnlySchema, "node");
  return cachedNodeEnv;
}

export function getEnv() {
  if (cachedEnv) {
    return cachedEnv;
  }

  cachedEnv = {
    ...getDbEnv(),
    ...getAuthEnv(),
  };
  return cachedEnv;
}
