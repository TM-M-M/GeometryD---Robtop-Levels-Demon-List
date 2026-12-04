import editorsJson from "@/data/_editors.json";
import listOrder from "@/data/_list.json";

import { round, score } from "./score";

// Level data lives in src/data: _list.json sets the order, one JSON file per level.

export type LevelRecord = {
  user: string;
  link: string;
  percent: number;
  hz: number;
  mobile?: boolean;
};

export type Level = {
  id: number;
  name: string;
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

type RawLevel = Omit<Level, "path" | "percentToQualify" | "password"> & {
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
    return {
      level: {
        ...raw,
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
  verified: CompletionScore[];
  completed: CompletionScore[];
  progressed: ProgressScore[];
};

type Scores = Omit<LeaderboardEntry, "user" | "total">;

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
    return { user, total: round(total), ...scores };
  });

  return { leaderboard: leaderboard.sort((a, b) => b.total - a.total), errors };
}

const board = buildLeaderboard(list);

export function getLeaderboard() {
  return board;
}
