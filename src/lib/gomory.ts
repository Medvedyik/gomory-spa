import Fraction from 'fraction.js';
import {
  F0,
  F1,
  cloneF,
  cmpF,
  fracPart,
  fracToTex,
  isInt,
  isNeg,
  isOne,
  isPos,
  isZero,
  negF,
} from './fractions';
import { linearCombinationTex } from './tex';
import { MAX_ITER } from './defaults';
import { gaussStepTitle, tableTitle } from './russian';

export { MAX_ITER };

export type StepKind =
  | 'gauss'
  | 'primal'
  | 'dual'
  | 'cut'
  | 'continuous-optimal'
  | 'final'
  | 'error';

export interface PivotInfo {
  row: number;
  col: number;
  kind: 'primal' | 'dual' | 'gauss';
}

export interface TableSnapshot {
  /**
   * Column index of the basic variable in each row.
   * -1 = the row has no basic variable yet (during Gauss–Jordan preparation).
   */
  basis: number[];
  /** Costs of basic variables; null while the row has no basic variable. */
  cB: (Fraction | null)[];
  b: Fraction[];
  /** Tableau coefficients: rows × cols (cols grow as Gomory cuts are added). */
  a: Fraction[][];
  cols: number;
}

export interface Iteration {
  table: TableSnapshot;
  /** Δ_j row; null while the basis is incomplete (Gauss preparation steps). */
  delta: Fraction[] | null;
  F: Fraction | null;
  pivot: PivotInfo | null;
  /** Explanation paragraphs (plain text with \( \)-wrapped LaTeX fragments). */
  paragraphs: string[];
  kinds: StepKind[];
  title: string;
}

export type SolveStatus = 'ok' | 'no-basis' | 'unbounded' | 'infeasible' | 'cycle' | 'internal';

export interface Answer {
  x: Fraction[];
  F: Fraction;
  xTex: string;
  fTex: string;
}

export interface SolveResult {
  status: SolveStatus;
  errorMessage: string | null;
  iterations: Iteration[];
  answer: Answer | null;
}

const colTex = (col: number): string => `A_{${col + 1}}`;
const varTex = (col: number): string => `x_{${col + 1}}`;
const deltaTex = (col: number): string => `\\Delta_{${col + 1}}`;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function buildAnswer(x: Fraction[], c: Fraction[]): Answer {
  const F = c.reduce((acc, cj, j) => acc.add(cj.mul(x[j])), new Fraction(0));
  const xInner = x.map((v) => fracToTex(v)).join(';\\; ');
  const xTex = `X^{*} = \\left(${xInner}\\right)`;
  const terms: string[] = [];
  c.forEach((cj, j) => {
    const neg = isNeg(cj);
    const absC = neg ? negF(cj) : cj;
    const term = `${fracToTex(absC)} \\cdot ${fracToTex(x[j])}`;
    terms.push(j === 0 ? (neg ? `-${term}` : term) : neg ? ` - ${term}` : ` + ${term}`);
  });
  const fTex = `F_{\\max} = ${terms.join('')} = ${fracToTex(F)}`;
  return { x, F, xTex, fTex };
}

/**
 * Shortcut for step 1: an exact unit basis is already present in A.
 * Returns basis[i] = index of the column equal to the unit vector e_i, or null.
 */
function findInitialBasis(A: Fraction[][], m: number, n: number): number[] | null {
  const basis = new Array<number>(m).fill(-1);
  for (let i = 0; i < m; i++) {
    let found = -1;
    for (let j = 0; j < n && found < 0; j++) {
      let ok = true;
      for (let r = 0; r < m && ok; r++) {
        if (cmpF(A[r][j], r === i ? F1 : F0) !== 0) ok = false;
      }
      if (ok) found = j;
    }
    if (found < 0) return null;
    basis[i] = found;
  }
  return basis;
}

export interface BasisPreparation {
  ok: boolean;
  a: Fraction[][];
  bcol: Fraction[];
  basis: number[];
  /** Gauss–Jordan preparation cards (empty when a unit basis was found directly). */
  iterations: Iteration[];
  /** Paragraphs/kinds to prepend to the first simplex-table card. */
  pending: { paragraphs: string[]; kinds: StepKind[] } | null;
  /** Non-null when the system turned out to be inconsistent. */
  failed: SolveResult | null;
}

/**
 * Step 1, generalized: if A already contains m unit columns e_i covering all rows,
 * use them as the initial basis. Otherwise reduce the system to a unit basis by
 * Gauss–Jordan elimination (exact fractions), dropping linearly dependent
 * equations (0 = 0) and reporting inconsistency (0 = b ≠ 0).
 */
function prepareBasis(A: Fraction[][], b: Fraction[], c: Fraction[]): BasisPreparation {
  const m = A.length;
  const n = c.length;

  const direct = findInitialBasis(A, m, n);
  if (direct) {
    return {
      ok: true,
      a: A.map((row) => row.map(cloneF)),
      bcol: b.map(cloneF),
      basis: [...direct],
      iterations: [],
      pending: null,
      failed: null,
    };
  }

  // ---- Gauss–Jordan reduction to a unit basis ----
  const a = A.map((row) => row.map(cloneF));
  const bcol = b.map(cloneF);
  const basis = new Array<number>(m).fill(-1);
  const iterations: Iteration[] = [];

  const snapshot = (): TableSnapshot => ({
    basis: [...basis],
    cB: basis.map((v) => (v < 0 ? null : cloneF(c[v]))),
    b: bcol.map(cloneF),
    a: a.map((row) => row.map(cloneF)),
    cols: n,
  });

  const pushGaussCard = (pivot: PivotInfo | null, paragraphs: string[]): void => {
    iterations.push({
      table: snapshot(),
      delta: null,
      F: null,
      pivot,
      paragraphs,
      kinds: ['gauss'],
      title: gaussStepTitle(iterations.length + 1),
    });
  };

  let rank = 0;
  for (let j = 0; j < n && rank < m; j++) {
    // Pivot row among rank..m-1: prefer the first positive entry, otherwise the first negative.
    let pivRow = -1;
    let negRow = -1;
    for (let r = rank; r < m; r++) {
      if (isPos(a[r][j])) {
        if (pivRow < 0) pivRow = r;
      } else if (isNeg(a[r][j]) && negRow < 0) {
        negRow = r;
      }
    }
    const chosen = pivRow >= 0 ? pivRow : negRow;
    if (chosen < 0) continue; // the whole column (at rank..m-1) is zero — no pivot here

    const pr = rank;
    const paragraphs: string[] = [];
    if (iterations.length === 0) {
      paragraphs.push(
        'В матрице \\(A\\) нет готового единичного базиса, поэтому сначала приводим её к единичному базису методом Гаусса—Жордана.',
      );
    }
    paragraphs.push(
      `Шаг ${iterations.length + 1}: ведущий столбец — \\(${colTex(j)}\\), ведущая строка — ${chosen + 1}-я.`,
    );

    if (chosen !== pr) {
      const tmpA = a[pr];
      a[pr] = a[chosen];
      a[chosen] = tmpA;
      const tmpB = bcol[pr];
      bcol[pr] = bcol[chosen];
      bcol[chosen] = tmpB;
      const tmpBas = basis[pr];
      basis[pr] = basis[chosen];
      basis[chosen] = tmpBas;
      paragraphs.push(`Меняем местами строки ${pr + 1} и ${chosen + 1}.`);
    }

    const p = a[pr][j];
    const actions: string[] = [];
    if (!isOne(p)) {
      a[pr] = a[pr].map((f) => f.div(p));
      bcol[pr] = bcol[pr].div(p);
      actions.push(`делим строку ${pr + 1} на \\(${fracToTex(p)}\\)`);
    }
    let eliminated = false;
    for (let i = 0; i < m; i++) {
      if (i === pr) continue;
      const factor = a[i][j];
      if (isZero(factor)) continue;
      a[i] = a[i].map((f, jj) => f.sub(factor.mul(a[pr][jj])));
      bcol[i] = bcol[i].sub(factor.mul(bcol[pr]));
      eliminated = true;
    }
    if (eliminated) actions.push(`исключаем \\(${colTex(j)}\\) из остальных строк`);
    if (actions.length > 0) {
      paragraphs.push(`${cap(actions.join(' и '))}.`);
    } else {
      paragraphs.push('Ведущий элемент уже равен 1, в остальных строках столбец нулевой — преобразования не требуются.');
    }

    basis[pr] = j;
    rank++;
    pushGaussCard({ row: pr, col: j, kind: 'gauss' }, paragraphs);
  }

  // Rows without pivots are all-zero in the A-part: redundant (b = 0) or a contradiction.
  let badRow = -1;
  for (let r = rank; r < m; r++) {
    if (!isZero(bcol[r])) {
      badRow = r;
      break;
    }
  }
  if (badRow >= 0) {
    const para =
      `Строка ${badRow + 1} после исключения стала нулевой, а её правая часть равна \\(${fracToTex(bcol[badRow])} \\ne 0\\): ` +
      `получено противоречие \\(0 = ${fracToTex(bcol[badRow])}\\). Система уравнений несовместна — допустимых планов не существует.`;
    if (iterations.length === 0) {
      pushGaussCard(null, [
        'В матрице \\(A\\) нет готового единичного базиса — приводим её к единичному базису методом Гаусса—Жордана.',
        para,
      ]);
    } else {
      iterations[iterations.length - 1].paragraphs.push(para);
    }
    return {
      ok: false,
      a,
      bcol,
      basis,
      iterations,
      pending: null,
      failed: {
        status: 'infeasible',
        errorMessage:
          'Решение не найдено: задача несовместна (после приведения к единичному базису получено уравнение 0 = b, где b ≠ 0).',
        iterations,
        answer: null,
      },
    };
  }

  let pending: BasisPreparation['pending'] = null;
  if (rank < m) {
    const note =
      `Строки ${rank + 1}–${m} после приведения стали нулевыми при \\(b_i = 0\\) — это линейно зависимые уравнения ` +
      `(тождества \\(0 = 0\\)); исключаем их из задачи. Уравнений в системе: ${rank}.`;
    if (iterations.length > 0) {
      iterations[iterations.length - 1].paragraphs.push(note);
    } else {
      pending = { paragraphs: [note], kinds: [] };
    }
    a.length = rank;
    bcol.length = rank;
    basis.length = rank;
  }
  if (iterations.length > 0) {
    pending = {
      paragraphs: [
        `Матрица приведена к единичному базису методом Гаусса—Жордана (см. шаги выше). Базисные переменные: \\(${basis
          .map((v) => varTex(v))
          .join(',\\; ')}\\). Далее — обычный симплекс-метод.`,
      ],
      kinds: [],
    };
  }

  return { ok: true, a, bcol, basis, iterations, pending, failed: null };
}

/**
 * Full Gomory method with exact rational arithmetic (fraction.js):
 *   max c·x  at  Ax = b,  x ≥ 0,  x integer,  A is m×n (any reasonable sizes).
 * If A has no ready unit basis, the system is first reduced to one by
 * Gauss–Jordan elimination. Then: primal simplex (maximization), dual simplex
 * for negative RHS, Gomory fractional cuts until all original variables are
 * integer.
 */
export function solveGomory(A: Fraction[][], b: Fraction[], c: Fraction[]): SolveResult {
  const n = c.length;
  const prep = prepareBasis(A, b, c);
  if (prep.failed) return prep.failed;

  // Mutable tableau state (already reduced to a unit basis).
  let a: Fraction[][] = prep.a;
  let basis: number[] = prep.basis;
  let cols = n;
  let bcol: Fraction[] = prep.bcol;
  const costOf = (j: number): Fraction => (j < n ? cloneF(c[j]) : new Fraction(0));
  let cB: Fraction[] = basis.map(costOf);

  /** Δ_j = Σ c_баз·a_ij − c_j (exact, includes cut columns whose cost is 0). */
  const computeDelta = (): Fraction[] => {
    const out: Fraction[] = [];
    for (let j = 0; j < cols; j++) {
      let sum = new Fraction(0);
      for (let i = 0; i < a.length; i++) sum = sum.add(cB[i].mul(a[i][j]));
      out.push(sum.sub(costOf(j)));
    }
    return out;
  };

  const computeF = (): Fraction => {
    let sum = new Fraction(0);
    for (let i = 0; i < a.length; i++) sum = sum.add(cB[i].mul(bcol[i]));
    return sum;
  };

  const iterations: Iteration[] = [...prep.iterations];
  let tableNo = 0;
  let ops = 0;
  // Paragraphs/kinds of a freshly applied cut or Gauss summary that must be shown on the NEXT card.
  let pending: { paragraphs: string[]; kinds: StepKind[] } | null = prep.pending;

  const pushIteration = (pivot: PivotInfo | null, paragraphs: string[], kinds: StepKind[]): void => {
    const finalParagraphs = pending ? [...pending.paragraphs, ...paragraphs] : paragraphs;
    const finalKinds: StepKind[] = pending ? [...pending.kinds, ...kinds] : kinds;
    pending = null;
    iterations.push({
      table: {
        basis: [...basis],
        cB: cB.map(cloneF),
        b: bcol.map(cloneF),
        a: a.map((row) => row.map(cloneF)),
        cols,
      },
      delta: computeDelta(),
      F: computeF(),
      pivot,
      paragraphs: finalParagraphs,
      kinds: finalKinds,
      title: tableTitle(tableNo++),
    });
  };

  /** Rectangle-rule pivot: row r, column k (all exact). */
  const doPivot = (r: number, k: number): void => {
    const p = a[r][k];
    a[r] = a[r].map((f) => f.div(p));
    bcol[r] = bcol[r].div(p);
    for (let i = 0; i < a.length; i++) {
      if (i === r) continue;
      const factor = a[i][k];
      if (isZero(factor)) continue;
      a[i] = a[i].map((f, j) => f.sub(factor.mul(a[r][j])));
      bcol[i] = bcol[i].sub(factor.mul(bcol[r]));
    }
    basis[r] = k;
    cB[r] = costOf(k);
  };

  let status: SolveStatus = 'ok';
  let errorMessage: string | null = null;
  let answer: Answer | null = null;

  for (;;) {
    // Guard: iteration limit (possible cycling) — stop and show the current state.
    if (ops > MAX_ITER) {
      pushIteration(
        null,
        [
          `Превышен лимит итераций (${MAX_ITER}) — возможно зацикливание. Ниже показано текущее состояние таблицы.`,
        ],
        ['error'],
      );
      status = 'cycle';
      errorMessage = `Возможно зацикливание: превышен лимит итераций (${MAX_ITER}). Решение остановлено, показано текущее состояние.`;
      break;
    }

    const delta = computeDelta();

    // ---------- Dual simplex branch: exists b_i < 0 ----------
    let negRow = -1;
    for (let i = 0; i < a.length; i++) {
      if (isNeg(bcol[i]) && (negRow < 0 || cmpF(bcol[i], bcol[negRow]) < 0)) negRow = i;
    }
    if (negRow >= 0) {
      // Pivot column: min |Δ_j / a_rj| over a_rj < 0 (ties → smaller index).
      let pivCol = -1;
      let best: Fraction | null = null;
      for (let j = 0; j < cols; j++) {
        if (!isNeg(a[negRow][j])) continue;
        const absRatio = delta[j].div(a[negRow][j]).abs();
        if (!best || cmpF(absRatio, best) < 0) {
          best = absRatio;
          pivCol = j;
        }
      }
      if (pivCol < 0) {
        // No negative entries in the pivot row → infeasible.
        pushIteration(
          null,
          [
            `Свободный член отрицателен, используем двойственный симплекс-метод. Разрешающая строка — \\(${colTex(basis[negRow])}\\). В этой строке нет отрицательных элементов — решение не найдено, задача несовместна.`,
          ],
          ['dual', 'error'],
        );
        status = 'infeasible';
        errorMessage =
          'Решение не найдено: задача несовместна (в разрешающей строке нет отрицательных элементов, двойственный симплекс-метод не может продолжить решение).';
        break;
      }
      pushIteration(
        { row: negRow, col: pivCol, kind: 'dual' },
        [
          `Свободный член отрицателен, используем двойственный симплекс-метод. Разрешающая строка — \\(${colTex(basis[negRow])}\\). Разрешающий столбец — \\(${colTex(pivCol)}\\). Разрешающий элемент \\(${fracToTex(a[negRow][pivCol])}\\).`,
        ],
        ['dual'],
      );
      doPivot(negRow, pivCol);
      ops++;
      continue;
    }

    // ---------- Primal simplex branch: exists Δ_j < 0 ----------
    let pivCol = -1;
    for (let j = 0; j < cols; j++) {
      if (isNeg(delta[j]) && (pivCol < 0 || cmpF(delta[j], delta[pivCol]) < 0)) pivCol = j;
    }
    if (pivCol >= 0) {
      // Pivot row: min b_i / a_ij over a_ij > 0 (ties → smaller index).
      let pivRow = -1;
      let best: Fraction | null = null;
      for (let i = 0; i < a.length; i++) {
        if (!isPos(a[i][pivCol])) continue;
        const ratio = bcol[i].div(a[i][pivCol]);
        if (!best || cmpF(ratio, best) < 0) {
          best = ratio;
          pivRow = i;
        }
      }
      if (pivRow < 0) {
        // No positive entries in the pivot column → unbounded.
        pushIteration(
          null,
          [
            `Оценка \\(${deltaTex(pivCol)} < 0\\), но в столбце \\(${colTex(pivCol)}\\) нет положительных элементов — задача не ограничена сверху.`,
          ],
          ['primal', 'error'],
        );
        status = 'unbounded';
        errorMessage = 'Задача не ограничена сверху: оптимального плана не существует.';
        break;
      }
      pushIteration(
        { row: pivRow, col: pivCol, kind: 'primal' },
        [
          `Оценка \\(${deltaTex(pivCol)} < 0\\), план не оптимален. Ведущий столбец — \\(${colTex(pivCol)}\\). Ведущая строка — \\(${colTex(basis[pivRow])}\\). Разрешающий элемент \\(${fracToTex(a[pivRow][pivCol])}\\). Выводим \\(${varTex(basis[pivRow])}\\) из базиса.`,
        ],
        ['primal'],
      );
      doPivot(pivRow, pivCol);
      ops++;
      continue;
    }

    // ---------- Optimal for the continuous problem ----------
    const x: Fraction[] = [];
    for (let j = 0; j < n; j++) {
      const row = basis.indexOf(j);
      x.push(row >= 0 ? cloneF(bcol[row]) : new Fraction(0));
    }
    if (x.every(isInt)) {
      pushIteration(
        null,
        [
          'Все \\(\\Delta_j \\ge 0\\), план оптимален. Все исходные переменные приняли целочисленные значения. Отсечения больше не требуются.',
        ],
        ['final'],
      );
      answer = buildAnswer(x, c);
      status = 'ok';
      break;
    }

    // ---------- Gomory fractional cut ----------
    // Row with max fractional part f_i0 = b_i − ⌊b_i⌋ (ties → smaller index).
    let cutRow = -1;
    let maxFrac: Fraction | null = null;
    for (let i = 0; i < a.length; i++) {
      const f = fracPart(bcol[i]);
      if (!maxFrac || cmpF(f, maxFrac) > 0) {
        maxFrac = f;
        cutRow = i;
      }
    }
    if (cutRow < 0 || !maxFrac || isZero(maxFrac)) {
      pushIteration(
        null,
        ['Внутренняя ошибка: план нецелочислен, но строка с дробным свободным членом не найдена.'],
        ['error'],
      );
      status = 'internal';
      errorMessage = 'Внутренняя ошибка алгоритма: не найдена строка с дробным свободным членом.';
      break;
    }

    const xList = x.map((v, j) => `\\(${varTex(j)} = ${fracToTex(v)}\\)`).join(', ');
    pushIteration(
      null,
      [
        `Все \\(\\Delta_j \\ge 0\\). Достигнут оптимальный план для непрерывной задачи: ${xList}. Так как \\(${varTex(basis[cutRow])} = ${fracToTex(bcol[cutRow])}\\) — дробное, переходим к методу Гомори.`,
      ],
      ['continuous-optimal'],
    );

    // Build the cut explanation BEFORE mutating the tableau.
    const oldCols = cols;
    const newVarCol = oldCols; // zero-based column id of the new slack variable

    // Row equation: x_{B_r} + Σ a_rj·x_j = b_r (non-zero terms).
    const rowTerms: { coeff: Fraction; col: number }[] = [{ coeff: new Fraction(1), col: basis[cutRow] }];
    for (let j = 0; j < oldCols; j++) {
      if (j === basis[cutRow]) continue;
      if (!isZero(a[cutRow][j])) rowTerms.push({ coeff: cloneF(a[cutRow][j]), col: j });
    }
    const rowEq = `${linearCombinationTex(rowTerms)} = ${fracToTex(bcol[cutRow])}`;

    // Proper cut: −Σ f_ij·x_j + x_new = −f_i0, where f_ij = a_ij − ⌊a_ij⌋ ∈ [0, 1).
    const cutTerms: { coeff: Fraction; col: number }[] = [];
    for (let j = 0; j < oldCols; j++) {
      const coeff = negF(fracPart(a[cutRow][j]));
      if (!isZero(coeff)) cutTerms.push({ coeff, col: j });
    }
    const cutEq = `${linearCombinationTex(cutTerms, newVarCol)} = ${fracToTex(negF(fracPart(bcol[cutRow])))}`;

    pending = {
      paragraphs: [
        `Возьмём строку \\(${varTex(basis[cutRow])}\\): \\(${rowEq}\\). Правильное отсечение: \\(${cutEq}\\).`,
      ],
      kinds: ['cut'],
    };

    // Apply the cut: append the new row (−f_ij) and the new unit column (x_new basic, cost 0).
    for (let i = 0; i < a.length; i++) a[i].push(new Fraction(0));
    const newRow: Fraction[] = [];
    for (let j = 0; j < oldCols; j++) newRow.push(negF(fracPart(a[cutRow][j])));
    a.push(newRow);
    a[a.length - 1].push(new Fraction(1));
    bcol.push(negF(fracPart(bcol[cutRow])));
    basis.push(newVarCol);
    cB.push(new Fraction(0));
    cols++;
    ops++;
    // The next loop iteration runs the dual simplex on the negative RHS of the cut row.
  }

  return { status, errorMessage, iterations, answer };
}
