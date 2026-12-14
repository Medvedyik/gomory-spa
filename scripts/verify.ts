/* Algorithm verification scenarios (run with: bun scripts/verify.ts) */
import Fraction from 'fraction.js';
import { solveGomory } from '../src/lib/gomory';
import { parseFractionInput } from '../src/lib/fractions';

const F = (s: string): Fraction => {
  const f = parseFractionInput(s);
  if (!f) throw new Error(`bad literal: ${s}`);
  return f;
};

const mat = (rows: string[]): Fraction[][] => rows.map((r) => r.trim().split(/\s+/).map(F));
const vec = (s: string): Fraction[] => s.trim().split(/\s+/).map(F);

let failures = 0;
function expect(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    console.log(`  OK   ${name}`);
  } else {
    failures++;
    console.log(`  FAIL ${name} ${detail}`);
  }
}

// ---- Scenario 1: default example (unit basis ready: identity columns 3,4,5) ----
{
  const A = mat(['5 1 1 0 0', '-5 10 0 1 0', '-15 5 0 0 1']);
  const b = vec('48 84 12');
  const c = vec('7 1 0 1 4');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S1 default 3x5:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S1 status ok', res.status === 'ok');
  expect('S1 X* = (9;0;3;129;147)', x.join(';') === '9;0;3;129;147');
  expect('S1 F = 780', res.answer?.F.toString() === '780');
  expect('S1 no gauss cards', res.iterations.filter((i) => i.kinds.includes('gauss')).length === 0);
}

// ---- Scenario 2: no unit basis → Gauss-Jordan, then Gomory ----
// max 2x1 + 3x2 at: 3x1 + 2x2 = 12 (m=1, n=2, no unit column)
{
  const A = mat(['3 2']);
  const b = vec('12');
  const c = vec('2 3');
  const res = solveGomory(A, b, c);
  const gaussCount = res.iterations.filter((i) => i.kinds.includes('gauss')).length;
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S2 1x2 gauss:', res.status, x, 'F =', res.answer?.F.toString(), 'gauss cards:', gaussCount);
  expect('S2 status ok', res.status === 'ok');
  expect('S2 gauss used', gaussCount >= 1);
  // 3x1+2x2=12, max 2x1+3x2 → corner x1=0, x2=6, F=18 (edge has slope in favor of x2)
  expect('S2 X* = (0;6), F = 18', x.join(';') === '0;6' && res.answer?.F.toString() === '18');
}

// ---- Scenario 3: classic textbook task without unit basis (2x2) ----
// max 3x1 + 2x2: x1 + x2 = 4; x1 + 3x2 = 6  → continuous opt x1=3, x2=1 → integer already
{
  const A = mat(['1 1', '1 3']);
  const b = vec('4 6');
  const c = vec('3 2');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S3 2x2 gauss:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S3 status ok', res.status === 'ok');
  expect('S3 X* = (3;1), F = 11', x.join(';') === '3;1' && res.answer?.F.toString() === '11');
}

// ---- Scenario 4: inconsistent system after Gauss (0 = nonzero) ----
// rows: x1 + x2 = 2 ; 2x1 + 2x2 = 5
{
  const A = mat(['1 1', '2 2']);
  const b = vec('2 5');
  const c = vec('1 1');
  const res = solveGomory(A, b, c);
  console.log('S4 inconsistent:', res.status, res.errorMessage?.slice(0, 60));
  expect('S4 infeasible', res.status === 'infeasible');
  expect('S4 has gauss cards', res.iterations.some((i) => i.kinds.includes('gauss')));
}

// ---- Scenario 5: linearly dependent rows (0 = 0), rank drop ----
// rows: x1 + x2 = 3 ; 2x1 + 2x2 = 6 (dependent, consistent) → solve with m reduced
{
  const A = mat(['1 1', '2 2']);
  const b = vec('3 6');
  const c = vec('1 2');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S5 dependent rows:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S5 status ok', res.status === 'ok');
  // max x1 + 2x2 on x1+x2=3 → x2=3 → F=6
  expect('S5 X* = (0;3), F = 6', x.join(';') === '0;3' && res.answer?.F.toString() === '6');
}

// ---- Scenario 6: negative pivot in Gauss (row swap) ----
// max x1 + x2:  -x1 - x2 = -5  + x1 = 3
{
  const A = mat(['-1 -1', '1 0']);
  const b = vec('-5 3');
  const c = vec('1 1');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S6 neg pivot:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S6 status ok', res.status === 'ok');
  // x1 = 3, x1 + x2 = 5 → x2 = 2, F = 5
  expect('S6 X* = (3;2), F = 5', x.join(';') === '3;2' && res.answer?.F.toString() === '5');
}

// ---- Scenario 7: unbounded (m=1 equation only, direction free) ----
// max x1: x1 - x2 = 1 → x1 = 1 + x2 → unbounded
{
  const A = mat(['1 -1']);
  const b = vec('1');
  const c = vec('1 0');
  const res = solveGomory(A, b, c);
  console.log('S7 unbounded:', res.status, res.errorMessage?.slice(0, 50));
  expect('S7 unbounded', res.status === 'unbounded');
}

// ---- Scenario 8: m > n (more equations than vars), consistent ----
// x1 + x2 + x3 = 10 ; x1 = 2 ; x2 = 3 → x3 = 5
{
  const A = mat(['1 1 1', '1 0 0', '0 1 0']);
  const b = vec('10 2 3');
  const c = vec('1 1 1');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S8 m>n:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S8 status ok', res.status === 'ok');
  expect('S8 X* = (2;3;5), F = 10', x.join(';') === '2;3;5' && res.answer?.F.toString() === '10');
}

// ---- Scenario 9: fractional coeffs, no unit basis; unique fractional LP opt →
// integer program is INFEASIBLE (equalities: x1+x2=3, x1+3x2=8 → x2=5/2).
// Gomory must prove infeasibility via cuts + dual simplex, not hang.
{
  const A = mat(['0.5 1.5', '1 1']);
  const b = vec('4 3');
  const c = vec('1 1');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S9 fractions infeasible:', res.status, x, res.errorMessage?.slice(0, 50));
  expect('S9 infeasible', res.status === 'infeasible');
  expect('S9 has cut cards', res.iterations.some((i) => i.kinds.includes('cut')));
}

// ---- Scenario 10: 3x6 with identity slack columns, brute-force cross-check ----
{
  const A = mat(['2 3 1 1 0 0', '1 1 2 0 1 0', '3 1 1 0 0 1']);
  const b = vec('10 8 12');
  const c = vec('3 2 4 0 0 0');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S10 3x6 slacks:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S10 status ok', res.status === 'ok');
  let best = -1;
  let bestX = '';
  for (let x1 = 0; x1 <= 12; x1++)
    for (let x2 = 0; x2 <= 12; x2++)
      for (let x3 = 0; x3 <= 12; x3++) {
        if (2 * x1 + 3 * x2 + x3 > 10 || x1 + x2 + 2 * x3 > 8 || 3 * x1 + x2 + x3 > 12) continue;
        const v = 3 * x1 + 2 * x2 + 4 * x3;
        if (v > best) {
          best = v;
          bestX = `${x1};${x2};${x3}`;
        }
      }
  const solverX = x.slice(0, 3).join(';');
  console.log('  brute force: F =', best, 'X =', bestX);
  expect('S10 matches brute force F', res.answer?.F.toString() === String(best));
  expect('S10 matches brute force X', solverX === bestX || Number(x[0]) * 3 + Number(x[1]) * 2 + Number(x[2]) * 4 === best);
}

// ---- Scenario 11: 4x5, no unit basis, negative RHS after Gauss → dual simplex path ----
// max 5x1 + 4x2: 6x1 + 4x2 + x3 = 24 (n=5 → x3,x4 free-ish) … keep simple:
// rows: x1 + x2 = 6 ; -x1 + x2 = -2 → x1 = 4, x2 = 2 → integer
{
  const A = mat(['1 1', '-1 1']);
  const b = vec('6 -2');
  const c = vec('5 4');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S11 neg rhs:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S11 status ok', res.status === 'ok');
  expect('S11 X* = (4;2), F = 28', x.join(';') === '4;2' && res.answer?.F.toString() === '28');
}

// ---- Scenario 12: larger 4x7 needing cuts, no unit basis ----
// max 2x1+3x2+x3+x4 : x1+x2+x3+x4 = 10 ; 2x1+x2+3x3 = 11 ; x1+2x2+x4 = 7 (m=3,n=4)
{
  const A = mat(['1 1 1 1', '2 1 3 0', '1 2 0 1']);
  const b = vec('10 11 7');
  const c = vec('2 3 1 1');
  const res = solveGomory(A, b, c);
  const x = res.answer?.x.map((v) => v.toString()) ?? [];
  console.log('S12 3x4 no-basis+cut:', res.status, x, 'F =', res.answer?.F.toString());
  expect('S12 status ok', res.status === 'ok');
  // brute force over small box: solutions satisfy 3 linear eqs; enumerate x1..x4 in 0..10
  let best = -1;
  let bestX = '';
  for (let x1 = 0; x1 <= 10; x1++)
    for (let x2 = 0; x2 <= 10; x2++)
      for (let x3 = 0; x3 <= 10; x3++)
        for (let x4 = 0; x4 <= 10; x4++) {
          if (x1 + x2 + x3 + x4 !== 10) continue;
          if (2 * x1 + x2 + 3 * x3 !== 11) continue;
          if (x1 + 2 * x2 + x4 !== 7) continue;
          const v = 2 * x1 + 3 * x2 + x3 + x4;
          if (v > best) {
            best = v;
            bestX = `${x1};${x2};${x3};${x4}`;
          }
        }
  const val = res.answer?.F.toString();
  console.log('  brute force: F =', best, 'X =', bestX);
  expect('S12 matches brute force F', val === String(best));
}

console.log(failures === 0 ? '\nALL SCENARIOS PASSED' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
