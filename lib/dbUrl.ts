/**
 * The database address. Vercel's Neon integration names it DATABASE_URL, or POSTGRES_URL, or adds a prefix
 * (like STORAGE_DATABASE_URL) when one was chosen while connecting it. Any of those works.
 */
export function databaseUrl(): string | undefined {
  const env = process.env;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.POSTGRES_URL) return env.POSTGRES_URL;
  const key = Object.keys(env).find((k) => /_(DATABASE_URL|POSTGRES_URL)$/.test(k) && env[k]);
  return key ? env[key] : undefined;
}
