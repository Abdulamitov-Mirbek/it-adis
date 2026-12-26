/**
 * Course durations are stored as free text written in English ("4 months"),
 * because that is what the admin types. Shown as-is, the Russian and Kyrgyz
 * pages read "4 months" in the middle of a localised card.
 *
 * This pulls the month count out so the page can say it in the visitor's
 * language. Anything that is not a plain month count ("6 weeks", "1 year")
 * returns null and the caller shows the stored text unchanged — better an
 * English phrase than a wrong number.
 */
export function parseMonths(duration: string | null | undefined): number | null {
  if (!duration) return null;
  const match = /^\s*(\d{1,2})\s*(months?|mo|мес[а-я]*|ай)\.?\s*$/i.exec(duration);
  if (!match) return null;
  const count = Number(match[1]);
  return count > 0 ? count : null;
}
