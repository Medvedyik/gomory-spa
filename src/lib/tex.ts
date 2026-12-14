import type Fraction from 'fraction.js';
import { fracToTex, isNeg, isOne, isZero, negF } from './fractions';

export interface Term {
  coeff: Fraction;
  /** Zero-based column (variable) index; displayed as x_{col+1}. */
  col: number;
}

/**
 * Builds LaTeX for a linear combination of x-variables:
 *   "x_{1} + \frac{1}{5}\,x_{2} - x_{3}"
 * Zero terms are skipped, coefficient 1 is omitted, signs are handled.
 * If trailingUnitCol is given, "+ x_{n+1}" is appended as a unit term.
 */
export function linearCombinationTex(terms: Term[], trailingUnitCol?: number): string {
  let s = '';
  for (const t of terms) {
    if (isZero(t.coeff)) continue;
    const neg = isNeg(t.coeff);
    const absCoeff = neg ? negF(t.coeff) : t.coeff;
    const varPart = `x_{${t.col + 1}}`;
    const coefPart = isOne(absCoeff) ? '' : `${fracToTex(absCoeff)}\\,`;
    const piece = coefPart + varPart;
    if (!s) {
      s = (neg ? '-' : '') + piece;
    } else {
      s += (neg ? ' - ' : ' + ') + piece;
    }
  }
  if (trailingUnitCol !== undefined) {
    const varPart = `x_{${trailingUnitCol + 1}}`;
    s = s ? `${s} + ${varPart}` : varPart;
  }
  return s;
}
