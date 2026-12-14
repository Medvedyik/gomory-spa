import type Fraction from 'fraction.js';
import { fracToTex, isZero } from '../lib/fractions';
import { linearCombinationTex } from '../lib/tex';
import { Tex } from './MathText';

interface Props {
  A: Fraction[][];
  b: Fraction[];
  c: Fraction[];
}

/** Canonical form of the currently entered problem, rendered with KaTeX. */
export function ProblemPreview({ A, b, c }: Props) {
  const objTerms = c.map((coeff, col) => ({ coeff, col })).filter((t) => !isZero(t.coeff));
  return (
    <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 sm:p-4 dark:border-stone-800 dark:bg-stone-950/60">
      <div className="space-y-1 text-[15px] leading-relaxed">
        <p>
          <Tex tex={`F(x) = ${linearCombinationTex(objTerms) || '0'} \\to \\max`} />
        </p>
        {A.map((row, i) => {
          const terms = row.map((coeff, col) => ({ coeff, col })).filter((t) => !isZero(t.coeff));
          return (
            <p key={i}>
              <Tex tex={`${linearCombinationTex(terms) || '0'} = ${fracToTex(b[i])}`} />
            </p>
          );
        })}
        <p>
          <Tex tex={`x_j \\ge 0, \\quad x_j \\in \\mathbb{Z}, \\quad j = \\overline{1,\\,${c.length}}`} />
        </p>
      </div>
    </div>
  );
}
