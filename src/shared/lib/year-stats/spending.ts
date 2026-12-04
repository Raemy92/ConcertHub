import { Concert } from '@/entities/concert'

/**
 * Sum of the listed ticket prices (CHF, per person) of attended concerts.
 * Missing or non-finite prices are ignored. This is the list price, not what
 * was actually paid — the app deliberately does not track payments.
 */
export const spending = (attendedConcerts: Concert[]): number =>
  attendedConcerts.reduce(
    (sum, c) =>
      typeof c.price === 'number' && Number.isFinite(c.price)
        ? sum + c.price
        : sum,
    0
  )
