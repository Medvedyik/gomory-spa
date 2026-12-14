import { Tex } from './MathText';

interface CellInputProps {
  value: string;
  invalid: boolean;
  label: string;
  onChange: (value: string) => void;
}

function CellInput({ value, invalid, label, onChange }: CellInputProps) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      inputMode="text"
      autoComplete="off"
      spellCheck={false}
      className={`h-10 w-full min-w-[3.25rem] rounded-md border px-1 text-center text-sm outline-none transition-colors focus:ring-2 focus:ring-emerald-500/40 ${
        invalid
          ? 'border-red-400 bg-red-50 text-red-700 dark:border-red-600 dark:bg-red-950/50 dark:text-red-300'
          : 'border-stone-300 bg-white text-stone-900 focus:border-emerald-500 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100'
      }`}
    />
  );
}

interface InputGridProps {
  a: string[][];
  b: string[];
  c: string[];
  invalidKeys: Set<string>;
  onAChange: (i: number, j: number, value: string) => void;
  onBChange: (i: number, value: string) => void;
  onCChange: (j: number, value: string) => void;
}

/** Editable tables: matrix A (m×n) with right-hand side b, and the objective row c. */
export function InputGrid({ a, b, c, invalidKeys, onAChange, onBChange, onCChange }: InputGridProps) {
  const m = a.length;
  const n = c.length;
  return (
    <div className="overflow-x-auto scroll-thin">
      <table className="w-full min-w-[560px] border-separate border-spacing-1.5">
        <caption className="sr-only">
          Редактируемые таблицы: матрица A размером {m} на {n}, правая часть b и коэффициенты
          целевой функции c
        </caption>
        <thead>
          <tr>
            <th scope="col" className="w-10" aria-hidden="true" />
            {Array.from({ length: n }, (_, j) => (
              <th scope="col" key={j} className="pb-1 text-center font-normal">
                <Tex tex={`A_{${j + 1}}`} />
              </th>
            ))}
            <th scope="col" className="pb-1 text-center font-normal">
              <Tex tex="b" />
            </th>
          </tr>
        </thead>
        <tbody>
          {a.map((row, i) => (
            <tr key={i}>
              <td className="text-center text-sm text-stone-500 dark:text-stone-400">{i + 1}</td>
              {row.map((value, j) => (
                <td key={j}>
                  <CellInput
                    value={value}
                    invalid={invalidKeys.has(`a-${i}-${j}`)}
                    label={`Матрица A, строка ${i + 1}, столбец ${j + 1}`}
                    onChange={(v) => onAChange(i, j, v)}
                  />
                </td>
              ))}
              <td>
                <CellInput
                  value={b[i]}
                  invalid={invalidKeys.has(`b-${i}`)}
                  label={`Правая часть b, строка ${i + 1}`}
                  onChange={(v) => onBChange(i, v)}
                />
              </td>
            </tr>
          ))}
          <tr>
            <td className="text-center">
              <Tex tex="c_j" />
            </td>
            {c.map((value, j) => (
              <td key={j}>
                <CellInput
                  value={value}
                  invalid={invalidKeys.has(`c-${j}`)}
                  label={`Коэффициент цели c, столбец ${j + 1}`}
                  onChange={(v) => onCChange(j, v)}
                />
              </td>
            ))}
            <td className="text-center text-stone-300 dark:text-stone-600" aria-hidden="true">
              —
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
