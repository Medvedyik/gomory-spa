import type { Iteration, StepKind } from '../lib/gomory';
import { fracToTex } from '../lib/fractions';
import { Tex, MathText } from './MathText';

const KIND_META: Record<StepKind, { label: string; pill: string }> = {
  gauss: {
    label: 'Приведение к базису',
    pill: 'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-300',
  },
  primal: {
    label: 'Симплекс-шаг',
    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300',
  },
  dual: {
    label: 'Двойственный шаг',
    pill: 'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300',
  },
  cut: {
    label: 'Отсечение Гомори',
    pill: 'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-300',
  },
  'continuous-optimal': {
    label: 'Оптимум непрерывной задачи',
    pill: 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300',
  },
  final: {
    label: 'Целочисленный оптимум',
    pill: 'bg-emerald-200 text-emerald-900 dark:bg-emerald-800/70 dark:text-emerald-200',
  },
  error: {
    label: 'Останов',
    pill: 'bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-300',
  },
};

/** Bold numbers via \mathbf, fractions via \boldsymbol (KaTeX fonts have fixed weight). */
function boldTex(tex: string): string {
  return /^-?\d+$/.test(tex) ? `\\mathbf{${tex}}` : `\\boldsymbol{${tex}}`;
}

interface Props {
  it: Iteration;
}

/** One iteration block: header, dynamic simplex table, auto-generated explanation. */
export function IterationCard({ it }: Props) {
  const title = it.title;
  const pivot = it.pivot;
  const cols = it.table.cols;
  const hasDelta = it.delta !== null && it.F !== null;

  return (
    <article className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900">
      <header className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-4 py-3 dark:border-stone-800">
        <h3 className="font-semibold">{title}</h3>
        <div className="flex flex-wrap gap-1.5">
          {it.kinds.map((k) => (
            <span
              key={k}
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${KIND_META[k].pill}`}
            >
              {KIND_META[k].label}
            </span>
          ))}
        </div>
      </header>
      <div className="p-4 sm:p-5">
        <div className="overflow-x-auto scroll-thin">
          <table className="lp-table w-full min-w-[600px]">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th scope="col">Базис</th>
                <th scope="col">
                  <Tex tex="C_{\text{баз}}" />
                </th>
                <th scope="col">
                  <Tex tex="B" />
                </th>
                {Array.from({ length: cols }, (_, j) => (
                  <th scope="col" key={j}>
                    <Tex tex={`A_{${j + 1}}`} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {it.table.a.map((row, i) => {
                const isPivotRow = pivot?.row === i;
                const basisCol = it.table.basis[i];
                const cB = it.table.cB[i];
                return (
                  <tr key={i}>
                    <td>
                      {basisCol < 0 ? (
                        <span className="text-stone-400 dark:text-stone-500">—</span>
                      ) : (
                        <Tex tex={`A_{${basisCol + 1}}`} />
                      )}
                    </td>
                    <td>
                      {cB === null ? (
                        <span className="text-stone-400 dark:text-stone-500">—</span>
                      ) : (
                        <Tex tex={fracToTex(cB)} />
                      )}
                    </td>
                    <td>
                      <Tex tex={fracToTex(it.table.b[i])} />
                    </td>
                    {row.map((f, j) => {
                      const isPivotCol = pivot?.col === j;
                      const isPivotCell = isPivotRow && isPivotCol;
                      return (
                        <td key={j} className={isPivotRow || isPivotCol ? 'cell-hl' : undefined}>
                          <Tex tex={isPivotCell ? boldTex(fracToTex(f)) : fracToTex(f)} />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
              {hasDelta && (
                <tr>
                  <td>
                    <Tex tex="\Delta_j" />
                  </td>
                  <td />
                  <td>
                    <Tex tex={boldTex(fracToTex(it.F!))} />
                  </td>
                  {it.delta!.map((d, j) => {
                    const isPivotCol = pivot?.col === j;
                    return (
                      <td key={j} className={isPivotCol ? 'cell-hl' : undefined}>
                        <Tex tex={isPivotCol ? boldTex(fracToTex(d)) : fracToTex(d)} />
                      </td>
                    );
                  })}
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-[15px] leading-relaxed text-stone-700 dark:border-stone-800 dark:text-stone-300">
          {it.paragraphs.map((p, i) => (
            <p key={i}>
              <MathText text={p} />
            </p>
          ))}
        </div>
      </div>
    </article>
  );
}
