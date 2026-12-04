import editorsJson from "@/data/_editors.json";
import listOrder from "@/data/_list.json";

import { round, score, skillPoints } from "./score";

// Level data lives in src/data: _list.json sets the order, one JSON file per level.

export type LevelRecord = {
  user: string;
  link: string;
  percent: number;
  hz: number;
  mobile?: boolean;
};

// Accepted values for a level file's "difficulty" line (upper or lower case).
export const DIFFICULTIES = [
  "Auto",
  "Easy",
  "Normal",
  "Hard",
  "Harder",
  "Insane",
  "Easy Demon",
  "Medium Demon",
  "Hard Demon",
  "Insane Demon",
  "Extreme Demon",
] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Level = {
  id: number;
  name: string;
  /** Its face is shown beside the level name. */
  difficulty?: Difficulty;
  author: string;
  creators: string[];
  verifier: string;
  verification: string;
  percentToQualify: number;
  password: string;
  path: string;
  records: LevelRecord[];
};

/** A list position: either the level, or the file name that failed to load. */
export type ListEntry = { level: Level; error: null } | { level: null; error: string };

export type Editor = { role: string; name: string; link?: string };

type RawLevel = Omit<Level, "path" | "percentToQualify" | "password" | "difficulty"> & {
  difficulty?: string;
  percentToQualify: number | string;
  password?: string;
};

const levelFiles = import.meta.glob<RawLevel>(["../data/*.json", "!../data/_*.json"], {
  eager: true,
  import: "default",
});

function loadList(): ListEntry[] {
  return (listOrder as string[]).map((path): ListEntry => {
    const raw = levelFiles[`../data/${path}.json`];
    if (!raw || !Array.isArray(raw.records)) {
      return { level: null, error: path };
    }
    const { difficulty: rawDifficulty, ...rest } = raw;
    const wanted = rawDifficulty?.trim().toLowerCase();
    const difficulty = DIFFICULTIES.find((d) => d.toLowerCase() === wanted);
    return {
      level: {
        ...rest,
        ...(difficulty ? { difficulty } : {}),
        path,
        percentToQualify: Number(raw.percentToQualify),
        password: raw.password ?? "",
        records: [...raw.records].sort((a, b) => b.percent - a.percent),
      },
      error: null,
    };
  });
}

const list = loadList();

export function getList(): ListEntry[] {
  return list;
}

export function getEditors(): Editor[] {
  return editorsJson as Editor[];
}

export type CompletionScore = { rank: number; level: string; score: number; link: string };
export type ProgressScore = CompletionScore & { percent: number };

export type LeaderboardEntry = {
  user: string;
  total: number;
  /** Percentage, capped at 100. Counts verified and completed levels, not partial progress. */
  skillPoints: number;
  verified: CompletionScore[];
  completed: CompletionScore[];
  progressed: ProgressScore[];
};

type Scores = Omit<LeaderboardEntry, "user" | "total" | "skillPoints">;

export function buildLeaderboard(entries: ListEntry[]): {
  leaderboard: LeaderboardEntry[];
  errors: string[];
} {
  const scoreMap = new Map<string, Scores>();
  const errors: string[] = [];

  // Names are matched case-insensitively; the first spelling seen is the one shown.
  const scoresFor = (name: string): Scores => {
    const lower = name.toLowerCase();
    const key = [...scoreMap.keys()].find((u) => u.toLowerCase() === lower) ?? name;
    let scores = scoreMap.get(key);
    if (!scores) {
      scores = { verified: [], completed: [], progressed: [] };
      scoreMap.set(key, scores);
    }
    return scores;
  };

  entries.forEach((entry, index) => {
    if (!entry.level) {
      errors.push(entry.error);
      return;
    }
    const { level } = entry;
    const rank = index + 1;

    scoresFor(level.verifier).verified.push({
      rank,
      level: level.name,
      score: score(rank, 100, level.percentToQualify),
      link: level.verification,
    });

    level.records.forEach((record) => {
      const scores = scoresFor(record.user);
      if (record.percent === 100) {
        scores.completed.push({
          rank,
          level: level.name,
          score: score(rank, 100, level.percentToQualify),
          link: record.link,
        });
        return;
      }
      scores.progressed.push({
        rank,
        level: level.name,
        percent: record.percent,
        score: score(rank, record.percent, level.percentToQualify),
        link: record.link,
      });
    });
  });

  const leaderboard = [...scoreMap.entries()].map(([user, scores]): LeaderboardEntry => {
    const total = [...scores.verified, ...scores.completed, ...scores.progressed].reduce(
      (sum, item) => sum + item.score,
      0,
    );
    const completions = [...scores.verified, ...scores.completed].map((item) => item.score);
    return { user, total: round(total), skillPoints: skillPoints(completions), ...scores };
  });

  return { leaderboard: leaderboard.sort((a, b) => b.total - a.total), errors };
}

const board = buildLeaderboard(list);

export function getLeaderboard() {
  return board;
}
