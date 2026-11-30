import { z } from 'zod';

export const sessionYear = z.string().regex(/^\d{4}\/\d{4}$/, 'Format must be YYYY/YYYY (e.g. 2025/2026)');
export const emailSchema = z.string().email('Enter a valid email address');
export const passwordSchema = z.string().min(8, 'Password must be at least 8 characters');

/** Returns the first error message, or null when valid. */
export function check<T>(schema: z.ZodType<T>, v: unknown): string | null {
  const r = schema.safeParse(v);
  return r.success ? null : r.error.errors[0]?.message ?? 'Invalid value';
}
