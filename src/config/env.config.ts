import {z} from 'zod';

/**
 * Validates public client-side Vite environment variables only.
 * Never store private server secrets in source code.
 */
const ClientEnvSchema = z.object({
  MODE: z.string().default('development'),
  DEV: z.boolean().default(true),
  PROD: z.boolean().default(false),
  VITE_MAP_STYLE_DARK_URL: z.string().url().optional(),
  VITE_MAP_STYLE_LIGHT_URL: z.string().url().optional(),
  VITE_WAQI_TOKEN: z.string().optional(),
  VITE_NASA_FIRMS_KEY: z.string().optional(),
  VITE_OPENWEATHER_API_KEY: z.string().optional(),
  VITE_AISSTREAM_API_KEY: z.string().optional(),
  VITE_OPENCHARGEMAP_KEY: z.string().optional(),
});

export type ClientEnv = z.infer<typeof ClientEnvSchema>;

function readOptionalUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return undefined;
  }
  return value.trim();
}

function readOptionalKey(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export const clientEnv: ClientEnv = ClientEnvSchema.parse({
  MODE: import.meta.env.MODE,
  DEV: import.meta.env.DEV,
  PROD: import.meta.env.PROD,
  VITE_MAP_STYLE_DARK_URL: readOptionalUrl(import.meta.env.VITE_MAP_STYLE_DARK_URL),
  VITE_MAP_STYLE_LIGHT_URL: readOptionalUrl(import.meta.env.VITE_MAP_STYLE_LIGHT_URL),
  VITE_WAQI_TOKEN: readOptionalKey(import.meta.env.VITE_WAQI_TOKEN),
  VITE_NASA_FIRMS_KEY: readOptionalKey(import.meta.env.VITE_NASA_FIRMS_KEY),
  VITE_OPENWEATHER_API_KEY: readOptionalKey(import.meta.env.VITE_OPENWEATHER_API_KEY),
  VITE_AISSTREAM_API_KEY: readOptionalKey(import.meta.env.VITE_AISSTREAM_API_KEY),
  VITE_OPENCHARGEMAP_KEY: readOptionalKey(import.meta.env.VITE_OPENCHARGEMAP_KEY),
});
