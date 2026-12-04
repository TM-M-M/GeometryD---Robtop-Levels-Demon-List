// Scoring rules carried over unchanged from the original demon list.

/** Number of decimal digits to round to. */
const scale = 3;

/**
 * Score awarded for a given percentage on a level at a given list position.
 * Ranks past 150 award nothing; ranks past 75 only award full completions.
 */
export function score(rank: number, percent: number, minPercent: number): number {
  if (rank > 150) {
    return 0;
  }
  if (rank > 75 && percent < 100) {
    return 0;
  }

  let value =
    (-24.9975 * Math.pow(rank - 1, 0.4) + 200) *
    ((percent - (minPercent - 1)) / (100 - (minPercent - 1)));

  value = Math.max(0, value);

  if (percent !== 100) {
    return round(value - value / 3);
  }

  return Math.max(round(value), 0);
}

export function round(num: number): number {
  const text = String(num);
  if (!text.includes("e")) {
    return Number(`${Math.round(Number(`${text}e+${scale}`))}e-${scale}`);
  }
  const [mantissa = "0", exponent = "0"] = text.split("e");
  const shifted = Number(exponent) + scale;
  const sign = shifted > 0 ? "+" : "";
  return Number(`${Math.round(Number(`${mantissa}e${sign}${shifted}`))}e-${scale}`);
}
