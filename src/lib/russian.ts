const UNITS_ORD = [
  '', 'первая', 'вторая', 'третья', 'четвёртая', 'пятая', 'шестая', 'седьмая', 'восьмая', 'девятая',
];
const TEENS_ORD = [
  'десятая', 'одиннадцатая', 'двенадцатая', 'тринадцатая', 'четырнадцатая',
  'пятнадцатая', 'шестнадцатая', 'семнадцатая', 'восемнадцатая', 'девятнадцатая',
];
const TENS_CARD = [
  '', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто',
];
const TENS_ORD = [
  '', '', 'двадцатая', 'тридцатая', 'сороковая', 'пятидесятая', 'шестидесятая', 'семидесятая', 'восьмидесятая', 'девяностая',
];
const HUNDREDS_CARD = [
  '', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот',
];
const HUNDREDS_ORD = [
  '', 'сотая', 'двухсотая', 'трёхсотая', 'четырёхсотая', 'пятисотая', 'шестисотая', 'семисотая', 'восьмисотая', 'девятисотая',
];

function ordinalRest(rest: number): string {
  if (rest < 10) return UNITS_ORD[rest];
  if (rest < 20) return TEENS_ORD[rest - 10];
  const tens = Math.floor(rest / 10);
  const units = rest % 10;
  return units === 0 ? TENS_ORD[tens] : `${TENS_CARD[tens]} ${UNITS_ORD[units]}`;
}

/** Russian feminine ordinal numeral: 1 → "первая", 21 → "двадцать первая", 132 → "сто тридцать вторая". */
export function ordinalFeminine(n: number): string {
  if (!Number.isInteger(n) || n < 1) return `${n}-я`;
  if (n < 10) return UNITS_ORD[n];
  if (n < 20) return TEENS_ORD[n - 10];
  if (n < 100) return ordinalRest(n);
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;
    return rest === 0 ? HUNDREDS_ORD[hundreds] : `${HUNDREDS_CARD[hundreds]} ${ordinalRest(rest)}`;
  }
  return `${n}-я`;
}

/** «Первая симплекс-таблица», «Вторая симплекс-таблица», … (capitalized). */
export function tableTitle(index: number): string {
  const raw = `${ordinalFeminine(index + 1)} симплекс-таблица`;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

/** «Приведение к единичному базису — шаг 1», … */
export function gaussStepTitle(step: number): string {
  return `Приведение к единичному базису — шаг ${step}`;
}
