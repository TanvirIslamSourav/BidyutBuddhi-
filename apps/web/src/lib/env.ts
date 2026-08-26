import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().optional(),
  DEFAULT_HOUSEHOLD_ID: z.string().optional(),
  AI_PROVIDER: z.enum(["local", "openai", "anthropic"]).default("local"),
  AI_API_KEY: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

let cached: AppEnv | null = null;
export function getEnv(): AppEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.warn("[env] invalid env, using defaults", parsed.error.flatten().fieldErrors);
    cached = envSchema.parse({});
    return cached;
  }
  cached = parsed.data;
  return cached;
}