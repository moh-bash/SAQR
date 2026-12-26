import {z} from 'zod';

/**
 * Validates public client-side Vite environment variables only.
 * Optional third-party map layer API keys are User-Owned (stored locally
 * in each user's browser via localStorage in Settings — never in .env).
 */
const ClientEnvSchema = z.object({
  MODE: z.string().default('development'),
  DEV: z.boolean().default(true),
  PROD: z.boolean().default(false),
  VITE_MAP_STYLE_DARK_URL: z.string().url().optional(),
  VITE_MAP_STYLE_LIGHT_URL: z.string().url().optional(),
});

export type ClientEnv = z.infer<typeof ClientEnvSchema>;

function readOptionalUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return undefined;
  }
  return value.trim();
}

export const clientEnv: ClientEnv = ClientEnvSchema.parse({
  MODE: import.meta.env.MODE,
  DEV: import.meta.env.DEV,
  PROD: import.meta.env.PROD,
  VITE_MAP_STYLE_DARK_URL: readOptionalUrl(import.meta.env.VITE_MAP_STYLE_DARK_URL),
  VITE_MAP_STYLE_LIGHT_URL: readOptionalUrl(import.meta.env.VITE_MAP_STYLE_LIGHT_URL),
});
