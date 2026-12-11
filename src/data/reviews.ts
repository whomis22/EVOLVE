/**
 * Real reviews only, from real people who used the app (for example TestFlight
 * testers or App Store reviews), with their permission. Apple rejects apps with
 * made-up reviews, and fake reviews break consumer-protection law (FTC rules in the US).
 * The reviews section on the payment page stays hidden while this list is empty.
 */
export type Review = { quote: string; name: string; stars: 1 | 2 | 3 | 4 | 5; detail?: string };

export const REVIEWS: Review[] = [];
