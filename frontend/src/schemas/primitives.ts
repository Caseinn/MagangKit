import { z } from 'zod'

/** A 24-hour clock time in ``HH:MM`` format. */
export const ClockTime = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Jam harus berformat HH:MM, misalnya 16:00')

/** A calendar date in ``YYYY-MM-DD`` format. */
export const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal harus berformat YYYY-MM-DD')

/** A nullable ISO timestamp as the engine reports it, or null when absent. */
export const IsoDateTime = z.string().nullable()
