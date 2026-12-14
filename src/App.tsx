import { useMemo, useRef, useState } from 'react';
import type Fraction from 'fraction.js';
import { Download, Play, RotateCcw } from 'lucide-react';
import { parseFractionInput } from './lib/fractions';
import { solveGomory } from './lib/gomory';
import type { SolveResult } from './lib/gomory';
import { DEFAULT_A_STR, DEFAULT_B_STR, DEFAULT_C_STR, MAX_ROWS, MAX_VARS, MIN_ROWS, MIN_VARS } from './lib/defaults';
import { InputGrid } from './components/InputGrid';
import { IterationCard } from './components/IterationCard';
import { AnswerCard } from './components/AnswerCard';
import { DimensionControls } from './components/DimensionControls';
import { ThemeToggle } from './components/ThemeToggle';
import { ProblemPreview } from './components/ProblemPreview';

interface CellError {
  key: string;
  message: string;
}

interface InputState {
  a: string[][];
  b: string[];
  c: string[];
}

const defaultInputs = (): InputState => ({
  a: DEFAULT_A_STR.map((r) => [...r]),
  b: [...DEFAULT_B_STR],
  c: [...DEFAULT_C_STR],
});

function parseAll(inputs: InputState): {
  A: Fraction[][];
  b: Fraction[];
  c: Fraction[];
  errors: CellError[];
} {
  const errors: CellError[] = [];
  const A: Fraction[][] = [];
  inputs.a.forEach((row, i) => {
    const r: Fraction[] = [];
    row.forEach((raw, j) => {
      const f = parseFractionInput(raw);
      if (f) {
        r.push(f);
      } else {
        errors.push({
          key: `a-${i}-${j}`,
          message: `A[${i + 1}][${j + 1}]: «${raw.trim() || 'пусто'}» — не число. Допустимы целые, десятичные дроби (2.5) и дроби вида a/b.`,
        });
      }
    });
    A.push(r);
  });
  const b: Fraction[] = [];
  inputs.b.forEach((raw, i) => {
    const f = parseFractionInput(raw);
    if (f) {
      b.push(f);
    } else {
      errors.push({
        key: `b-${i}`,
        message: `b[${i + 1}]: «${raw.trim() || 'пусто'}» — не число.`,
      });
    }
  });
  const c: Fraction[] = [];
  inputs.c.forEach((raw, j) => {
    const f = parseFractionInput(raw);
    if (f) {
      c.push(f);
    } else {
      errors.push({
        key: `c-${j}`,
        message: `c[${j + 1}]: «${raw.trim() || 'пусто'}» — не число.`,
      });
    }
  });
  return { A, b, c, errors };
}

export default function App() {
  const [inputs, setInputs] = useState<InputState>(defaultInputs);
  const [result, setResult] = useState<SolveResult | null>(null);
  const [errors, setErrors] = useState<CellError[] | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => parseAll(inputs), [inputs]);
  const invalidKeys = useMemo(() => new Set((errors ?? []).map((e) => e.key)), [errors]);

  const handleSolve = () => {
    if (parsed.errors.length > 0) {
      setErrors(parsed.errors);
      setResult(null);
      return;
    }
    setErrors(null);
    const res = solveGomory(parsed.A, parsed.b, parsed.c);
    setResult(res);
    window.setTimeout(
      () => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      60,
    );
  };

  const handleReset = () => {
    setInputs(defaultInputs());
    setErrors(null);
    setResult(null);
  };

  const handleAChange = (i: number, j: number, value: string) => {
    setInputs((prev) => {
      const a = prev.a.map((row) => [...row]);
      a[i][j] = value;
      return { ...prev, a };
    });
    setErrors((prev) => (prev ? prev.filter((e) => e.key !== `a-${i}-${j}`) : prev));
  };

  const handleBChange = (i: number, value: string) => {
    setInputs((prev) => {
      const b = [...prev.b];
      b[i] = value;
      return { ...prev, b };
    });
    setErrors((prev) => (prev ? prev.filter((e) => e.key !== `b-${i}`) : prev));
  };

  const handleCChange = (j: number, value: string) => {
    setInputs((prev) => {
      const c = [...prev.c];
      c[j] = value;
      return { ...prev, c };
    });
    setErrors((prev) => (prev ? prev.filter((e) => e.key !== `c-${j}`) : prev));
  };

  /** Change the problem size (m rows, n columns), keeping the entered values. */
  const handleResize = (rows: number, cols: number) => {
    setInputs((prev) => ({
      a: Array.from({ length: rows }, (_, i) =>
        Array.from({ length: cols }, (_, j) => prev.a[i]?.[j] ?? '0'),
      ),
      b: Array.from({ length: rows }, (_, i) => prev.b[i] ?? '0'),
      c: Array.from({ length: cols }, (_, j) => prev.c[j] ?? '0'),
    }));
    setErrors(null);
    setResult(null);
  };

  const rowsCount = inputs.a.length;
  const colsCount = inputs.c.length;

  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/80 backdrop-blur dark:border-stone-800 dark:bg-stone-900/80">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div>
            <h1 className="text-lg font-bold sm:text-xl">Калькулятор метода Гомори</h1>
            <p className="text-xs text-stone-500 sm:text-sm dark:text-stone-400">
              Целочисленная задача ЛП: max c·x при Ax = b, x ≥ 0, x — целые
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="./gomory-spa.zip"
              download="gomory-spa.zip"
              title="Скачать исходный проект в ZIP-архиве"
              aria-label="Скачать исходный проект в ZIP-архиве"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 shadow-sm transition-colors hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800 dark:active:bg-stone-700"
            >
              <Download size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Скачать проект</span>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <section
          className="space-y-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6 dark:border-stone-800 dark:bg-stone-900"
          aria-labelledby="input-heading"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="input-heading" className="text-base font-semibold sm:text-lg">
              Условие задачи
            </h2>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              A: {rowsCount}×{colsCount}, b: {rowsCount}, c: {colsCount} — целые, десятичные дроби
              или a/b
            </span>
          </div>

          <DimensionControls
            rows={rowsCount}
            cols={colsCount}
            minRows={MIN_ROWS}
            maxRows={MAX_ROWS}
            minCols={MIN_VARS}
            maxCols={MAX_VARS}
            onRowsChange={(m) => handleResize(m, colsCount)}
            onColsChange={(n) => handleResize(rowsCount, n)}
          />

          {parsed.errors.length === 0 ? (
            <ProblemPreview A={parsed.A} b={parsed.b} c={parsed.c} />
          ) : (
            <p className="rounded-lg border border-dashed border-stone-300 p-3 text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
              Заполните все поля корректно — здесь появится каноническая форма задачи.
            </p>
          )}

          <InputGrid
            a={inputs.a}
            b={inputs.b}
            c={inputs.c}
            invalidKeys={invalidKeys}
            onAChange={handleAChange}
            onBChange={handleBChange}
            onCChange={handleCChange}
          />

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleSolve}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 font-medium text-white shadow-sm transition-colors hover:bg-emerald-500 active:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              <Play size={18} aria-hidden="true" /> Решить
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white px-6 py-2.5 font-medium text-stone-700 shadow-sm transition-colors hover:bg-stone-100 active:bg-stone-200 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800 dark:active:bg-stone-700"
            >
              <RotateCcw size={18} aria-hidden="true" /> Сбросить к примеру
            </button>
          </div>

          {errors && errors.length > 0 && (
            <div
              className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300"
              role="alert"
            >
              <p className="font-medium">Проверьте ввод ({errors.length}):</p>
              <ul className="mt-1 list-inside list-disc space-y-0.5">
                {errors.map((e) => (
                  <li key={e.key}>{e.message}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section ref={resultsRef} className="mt-6 scroll-mt-24 space-y-4" aria-label="Решение">
          {result ? (
            <>
              {result.iterations.map((it, i) => (
                <IterationCard key={i} it={it} />
              ))}
              <AnswerCard result={result} />
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500 dark:border-stone-700 dark:text-stone-400">
              Введите коэффициенты и нажмите «Решить» — здесь появятся симплекс-таблицы, отсечения
              Гомори и ответ.
            </div>
          )}
        </section>
      </main>

      <footer
        className="mt-auto border-t border-stone-200 bg-white/60 py-3 dark:border-stone-800 dark:bg-stone-900/60"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <p className="px-4 text-center text-xs text-stone-500 dark:text-stone-400">
          Точная арифметика в дробях (fraction.js) • Формулы: KaTeX • Вычисления выполняются
          локально в браузере
        </p>
      </footer>
    </div>
  );
}
