interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}

function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const clamp = (v: number): number => Math.min(max, Math.max(min, v));
  const btn =
    'inline-flex h-11 w-11 items-center justify-center rounded-md text-stone-700 transition-colors hover:bg-stone-100 active:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-stone-200 dark:hover:bg-stone-800 dark:active:bg-stone-700';
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-sm font-medium text-stone-700 dark:text-stone-300">{label}</span>
      <div className="flex items-center gap-1 rounded-lg border border-stone-300 bg-white p-1 shadow-sm dark:border-stone-700 dark:bg-stone-950">
        <button
          type="button"
          aria-label={`Уменьшить: ${label}`}
          onClick={() => onChange(clamp(value - 1))}
          disabled={value <= min}
          className={btn}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            −
          </span>
        </button>
        <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          aria-label={`Увеличить: ${label}`}
          onClick={() => onChange(clamp(value + 1))}
          disabled={value >= max}
          className={btn}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            +
          </span>
        </button>
      </div>
    </div>
  );
}

interface Props {
  rows: number;
  cols: number;
  minRows: number;
  maxRows: number;
  minCols: number;
  maxCols: number;
  onRowsChange: (m: number) => void;
  onColsChange: (n: number) => void;
}

/** Controls for the problem size: number of rows (m) and columns (n) of A. */
export function DimensionControls({
  rows,
  cols,
  minRows,
  maxRows,
  minCols,
  maxCols,
  onRowsChange,
  onColsChange,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-3 py-3 dark:border-stone-700 dark:bg-stone-950/60">
      <Stepper
        label="Строки (m)"
        value={rows}
        min={minRows}
        max={maxRows}
        onChange={onRowsChange}
      />
      <Stepper
        label="Столбцы (n)"
        value={cols}
        min={minCols}
        max={maxCols}
        onChange={onColsChange}
      />
      <p className="text-xs leading-relaxed text-stone-500 dark:text-stone-400">
        Размеры любые разумные ({minRows} ≤ m ≤ {maxRows}, {minCols} ≤ n ≤ {maxCols}). При
        изменении размеров введённые значения сохраняются, новые ячейки заполняются нулями.
      </p>
    </div>
  );
}
