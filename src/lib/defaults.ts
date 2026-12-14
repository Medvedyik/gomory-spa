/** Allowed problem dimensionality: A is m×n with any "reasonable" m and n. */
export const MIN_ROWS = 1;
export const MAX_ROWS = 10;
export const MIN_VARS = 1;
export const MAX_VARS = 15;

/** Dimensions of the pre-filled default example. */
export const DEFAULT_ROWS = 3;
export const DEFAULT_VARS = 5;

/** Default inputs — used only for pre-filling the form fields. */
export const DEFAULT_A_STR: string[][] = [
  ['5', '1', '1', '0', '0'],
  ['-5', '10', '0', '1', '0'],
  ['-15', '5', '0', '0', '1'],
];
export const DEFAULT_B_STR: string[] = ['48', '84', '12'];
export const DEFAULT_C_STR: string[] = ['7', '1', '0', '1', '4'];

/** Safety limit: max number of pivots / cuts before declaring a possible cycle. */
export const MAX_ITER = 200;
