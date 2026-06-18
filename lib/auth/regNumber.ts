/**
 * Maseno registration number parser.
 *
 * Format: COURSE/SERIAL/YEAR
 *   COURSE: 2–5 letters (case-insensitive on input, uppercased on output)
 *   SERIAL: 3–7 digits, preserved verbatim
 *   YEAR:   2–4 digits; 2/3-digit values are widened with a 70-pivot
 *           (e.g. "22" / "022" → 2022, "99" / "099" → 1999, "2022" → 2022).
 */

export type ParsedRegNumber = {
  courseCode: string;
  serial: string;
  year: number;
};

const REG_RE = /^\s*([A-Za-z]{2,5})\s*\/\s*(\d{3,7})\s*\/\s*(\d{2,4})\s*$/;
const TWO_DIGIT_PIVOT = 70;

function widenYear(yearStr: string): number | null {
  if (!/^\d{2,4}$/.test(yearStr)) return null;

  if (yearStr.length === 4) {
    const n = Number(yearStr);
    if (n < 1900 || n > 2100) return null;
    return n;
  }

  // 2- or 3-digit form. Strip leading zeros via parseInt; fail if the
  // resulting number falls outside the 2-digit window (e.g. "150" → 150).
  const n = Number(yearStr);
  if (n >= 100) return null;
  return n < TWO_DIGIT_PIVOT ? 2000 + n : 1900 + n;
}

export function parseRegNumber(reg: string): ParsedRegNumber | null {
  if (typeof reg !== "string") return null;
  const match = REG_RE.exec(reg);
  if (!match) return null;
  const [, course, serial, yearStr] = match;
  const year = widenYear(yearStr);
  if (year === null) return null;
  return {
    courseCode: course.toUpperCase(),
    serial,
    year,
  };
}

export function validateRegNumberFormat(reg: string): boolean {
  return parseRegNumber(reg) !== null;
}

/**
 * Canonical form: `{COURSE}/{SERIAL}/{YYYY}`.
 *
 * Course is uppercased; serial is preserved as written (we do NOT pad or
 * trim — different digit counts may belong to different students); year is
 * widened to 4 digits.
 *
 * Returns null when the input cannot be parsed.
 */
export function normalizeRegNumber(reg: string): string | null {
  const parsed = parseRegNumber(reg);
  if (!parsed) return null;
  return `${parsed.courseCode}/${parsed.serial}/${parsed.year}`;
}
