import type { SolveResult } from '../lib/gomory';
import { Tex } from './MathText';

/** Final answer block: X* and F_max, or an explanatory error message. */
export function AnswerCard({ result }: { result: SolveResult }) {
  if (result.status === 'ok' && result.answer) {
    const cuts = result.iterations.filter((it) => it.kinds.includes('cut')).length;
    const gauss = result.iterations.filter((it) => it.kinds.includes('gauss')).length;
    return (
      <article className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 shadow-sm sm:p-6 dark:border-emerald-800 dark:bg-emerald-950/40">
        <h3 className="mb-2 text-lg font-bold text-emerald-900 dark:text-emerald-200">Ответ</h3>
        <div className="space-y-1.5 text-lg">
          <p>
            <Tex tex={result.answer.xTex} />
          </p>
          <p>
            <Tex tex={result.answer.fTex} />
          </p>
        </div>
        <p className="mt-3 text-sm text-emerald-800/80 dark:text-emerald-300/80">
          Таблиц построено: {result.iterations.length} • Отсечений Гомори: {cuts}
          {gauss > 0 ? ` • Шагов приведения (Гаусс): ${gauss}` : ''}
        </p>
      </article>
    );
  }

  return (
    <article className="rounded-xl border border-red-300 bg-red-50 p-4 shadow-sm sm:p-6 dark:border-red-800 dark:bg-red-950/40">
      <h3 className="mb-2 text-lg font-bold text-red-900 dark:text-red-200">Ответ отсутствует</h3>
      <p className="text-[15px] leading-relaxed text-red-800 dark:text-red-300">
        {result.errorMessage ?? 'Решение не найдено.'}
      </p>
    </article>
  );
}
