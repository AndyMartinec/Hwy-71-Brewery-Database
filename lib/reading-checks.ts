/** Sanity limits for fermentation readings. A misread sheet ("350" for
 *  35.0°F) or a fat-fingered entry should be caught before it lands in the
 *  log, the fermentation curve, live ABV, and Brewfather. Shared by the
 *  scan review screen and the server actions so both enforce the same rule. */

export const LIMITS = {
  /** °Plato: a bone-dry beer can read slightly below zero. */
  plato: { min: -2, max: 32 },
  /** °F: crash-cooled lager down to ferment-hot saison. */
  temp_f: { min: 25, max: 100 },
  /** Specific gravity. */
  gravity: { min: 0.99, max: 1.13 },
} as const;

/** A decimal point the scanner dropped: 350 → 35.0, 105 → 10.5. */
function slip(v: number, lim: { min: number; max: number }): number | null {
  for (const d of [10, 100]) {
    const c = Math.round((v / d) * 100) / 100;
    if (c >= lim.min && c <= lim.max) return c;
  }
  return null;
}

/** Problems with one reading, in plain English; empty when it looks fine. */
export function readingProblems(r: {
  plato?: number | null;
  temp_f?: number | null;
  gravity?: number | null;
}): string[] {
  const out: string[] = [];
  const check = (
    v: number | null | undefined,
    key: keyof typeof LIMITS,
    label: string,
    unit: string
  ) => {
    if (v == null) return;
    const lim = LIMITS[key];
    if (!Number.isFinite(v) || v < lim.min || v > lim.max) {
      const guess = Number.isFinite(v) && v > lim.max ? slip(v, lim) : null;
      out.push(
        `${label} ${v}${unit} is outside ${lim.min}–${lim.max}${unit}` +
          (guess != null ? ` — did you mean ${guess}${unit}?` : "")
      );
    }
  };
  check(r.plato, "plato", "Gravity", " °P");
  check(r.temp_f, "temp_f", "Temperature", "°F");
  check(r.gravity, "gravity", "Gravity", " SG");
  return out;
}
