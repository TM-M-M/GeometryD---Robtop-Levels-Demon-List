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

/**
 * Skill Points: every completed level adds its "points when completed" divided by 75,
 * shown as a percentage and never above 100%.
 */
export function skillPoints(completionScores: number[]): number {
  const percent = completionScores.reduce((sum, value) => sum + value / 75, 0);
  return Math.min(100, Math.round(percent * 100) / 100);
}

/**
 * Creator points for one level: its "points when completed" divided by 40 and
 * multiplied by 0.5, counted once for every player who verified or completed it,
 * then split evenly between the level's creators.
 */
export function creatorPoints(completionScore: number, victors: number, creators = 1): number {
  return round(((completionScore / 40) * 0.5 * victors) / Math.max(1, creators));
}

/**
 * Average Skill Level of a level: the mean Skill Points of the players who
 * verified or completed it, as a percentage.
 */
export function averageSkill(playerSkillPoints: number[]): number {
  if (playerSkillPoints.length === 0) {
    return 0;
  }
  const mean = playerSkillPoints.reduce((sum, value) => sum + value, 0) / playerSkillPoints.length;
  return Math.round(mean * 100) / 100;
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
