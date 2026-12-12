import { z } from 'zod';

/**
 * Request shapes only. The rules themselves (password length, valid email,
 * unique event code, ticket limits) live in the domain layer so there is one
 * definition of each rule.
 */
export const registerSchema = z.object({
  name: z.string(),
  email: z.string(),
  password: z.string(),
});

export const loginSchema = z.object({
  email: z.string(),
  password: z.string(),
});

export const createEventSchema = z.object({
  code: z.string(),
  name: z.string(),
  venue: z.string(),
  category: z.string(),
  startsAt: z.string(),
  ticketPrice: z.number(),
  seatsAvailable: z.number(),
});

export const updateEventSchema = z.object({
  code: z.string().optional(),
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.string().optional(),
  startsAt: z.string().optional(),
  ticketPrice: z.number().optional(),
  seatsAvailable: z.number().optional(),
});

export const bookSchema = z.object({
  tickets: z.number(),
});

export const addSeatsSchema = z.object({
  seats: z.number(),
});

const optionalNumber = z
  .union([z.string(), z.number()])
  .optional()
  .transform((value) => (value === undefined || value === '' ? undefined : Number(value)));

export const searchQuerySchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  includePast: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((value) => value === true || value === 'true'),
});

export const listQuerySchema = z.object({
  includePast: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((value) => value === true || value === 'true'),
});
