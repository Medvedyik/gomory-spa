import Fraction from 'fraction.js';

export { Fraction };

export const F0 = new Fraction(0);
export const F1 = new Fraction(1);

/** Value is exactly zero. */
export const isZero = (f: Fraction): boolean => f.n === 0n;
/** Value is strictly negative (exact, no floats). */
export const isNeg = (f: Fraction): boolean => f.n !== 0n && f.s < 0n;
/** Value is strictly positive (exact, no floats). */
export const isPos = (f: Fraction): boolean => f.n !== 0n && f.s > 0n;
/** Value is an integer (denominator 1 after normalization). */
export const isInt = (f: Fraction): boolean => f.d === 1n;
/** Value is exactly 1. */
export const isOne = (f: Fraction): boolean => f.d === 1n && f.n === 1n;

export const cloneF = (f: Fraction): Fraction => new Fraction(f);
export const negF = (f: Fraction): Fraction => F0.sub(f);

/** Exact three-way comparison: -1 | 0 | 1. */
export const cmpF = (x: Fraction, y: Fraction): number => x.compare(y);

/** Fractional part f - floor(f), always in [0, 1). Exact. */
export const fracPart = (f: Fraction): Fraction => f.sub(f.floor());

/** Exact LaTeX rendering: integers as plain numbers, fractions as \frac{n}{d}. */
export function fracToTex(f: Fraction): string {
  const num: bigint = f.s * f.n;
  if (num === 0n) return '0';
  const abs = num < 0n ? -num : num;
  const sign = num < 0n ? '-' : '';
  if (f.d === 1n) return sign + abs.toString();
  return `${sign}\\frac{${abs.toString()}}{${f.d.toString()}}`;
}

/**
 * Parses user input into an exact Fraction.
 * Accepts: integers ("-3"), decimals ("2.5", "-0.75", ".5", "3."), fractions "a/b" ("-3/4").
 * Accepts "," as a decimal separator and Unicode minus "−".
 * Returns null for empty / non-numeric / invalid input (e.g. "3/0").
 */
export function parseFractionInput(raw: string): Fraction | null {
  const s = raw
    .trim()
    .replace(/,/g, '.')
    .replace(/\u2212/g, '-')
    .replace(/\s+/g, '');
  if (!s) return null;

  const fracMatch = /^([+-]?\d+)\/([+-]?\d+)$/.exec(s);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0 || !Number.isSafeInteger(num) || !Number.isSafeInteger(den)) return null;
    return new Fraction(num, den);
  }

  if (/^[+-]?\d+$/.test(s)) {
    const num = Number(s);
    if (!Number.isSafeInteger(num)) return null;
    return new Fraction(num, 1);
  }

  if (/^[+-]?\d*\.\d+$/.test(s) || /^[+-]?\d+\.$/.test(s)) {
    const neg = s.startsWith('-');
    const body = neg || s.startsWith('+') ? s.slice(1) : s;
    const dot = body.indexOf('.');
    const intPart = dot >= 0 ? body.slice(0, dot) : body;
    const fracStr = dot >= 0 ? body.slice(dot + 1) : '';
    const digits = Number((intPart || '0') + fracStr);
    const den = 10 ** fracStr.length;
    if (!Number.isSafeInteger(digits) || !Number.isSafeInteger(den)) return null;
    return new Fraction(neg ? -digits : digits, den);
  }

  return null;
}
