import editorsJson from "@/data/_editors.json";
import listOrder from "@/data/_list.json";

import { averageSkill, creatorPoints, round, score, skillPoints } from "./score";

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

// Tags a level file's "tags" line can list, separated by commas (upper or lower case).
// The three special ones get their own color on the level's page.
export const SPECIAL_TAGS = { "Award Winning": "award", Featured: "featured", "Top Level": "top" } as const;
export const TAGS = [
  "Fast Paced",
  "Slow Paced",
  "High CPS",
  "Low CPS",
  "Memory",
  "Shorter",
  "Short",
  "Medium Length",
  "Long",
  "XL+",
  "Good Gameplay",
  "Bad Gameplay",
  "Hard to Sightread",
  "Easy to Sightread",
  "Confusing",
  "Awkward Gameplay",
  "Easy Level",
  "Flash Warning",
  "Low Quality",
  "High Quality",
  "Award Winning",
  "Featured",
  "Top Level",
] as const;

export type LevelTag = { name: string; kind: "plain" | "award" | "featured" | "top" };

// Other spellings that mean a tag from the list above.
const TAG_ALIASES: Record<string, string> = { "akward gameplay": "Awkward Gameplay" };

/** Reads a "tags" line such as "High CPS, XL+, Featured". A tag not on the list is kept as written. */
export function parseTags(raw: string | string[] | undefined): LevelTag[] {
  const parts = (Array.isArray(raw) ? raw : [raw ?? ""])
    .flatMap((part) => String(part).split(","))
    .map((part) => part.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  const tags: LevelTag[] = [];
  parts.forEach((part) => {
    const lower = part.toLowerCase();
    const name = TAG_ALIASES[lower] ?? TAGS.find((tag) => tag.toLowerCase() === lower) ?? part;
    if (tags.some((tag) => tag.name.toLowerCase() === name.toLowerCase())) return;
    const special = Object.entries(SPECIAL_TAGS).find(([tag]) => tag === name);
    tags.push({ name, kind: special ? special[1] : "plain" });
  });
  return tags;
}

/** How a plain number on a level file's "enjoyment" line is shown: 8 becomes 8/10. */
export const ENJOYMENT_SCALE = 10;

/** Reads an "enjoyment" line. Empty means not rated yet; text such as "8.5/10" is kept as written. */
export function parseEnjoyment(raw: string | number | undefined): string | undefined {
  const text = String(raw ?? "").trim();
  if (!text) return undefined;
  return /^\d+(\.\d+)?$/.test(text) ? `${text}/${ENJOYMENT_SCALE}` : text;
}

export type Level = {
  id: number;
  name: string;
  /** Its face is shown beside the level name. */
  difficulty?: Difficulty;
  /** Shown as chips on the level's page, and searchable on the list. */
  tags?: LevelTag[];
  /** Enjoyment rating as shown; missing while the level is unrated. */
  enjoyment?: string;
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

type RawLevel = Omit<
  Level,
  "path" | "percentToQualify" | "password" | "difficulty" | "tags" | "enjoyment"
> & {
  enjoyment?: string | number;
  difficulty?: string;
  tags?: string | string[];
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
    const { difficulty: rawDifficulty, tags: rawTags, enjoyment: rawEnjoyment, ...rest } = raw;
    const enjoyment = parseEnjoyment(rawEnjoyment);
    const wanted = rawDifficulty?.trim().toLowerCase();
    const difficulty = DIFFICULTIES.find((d) => d.toLowerCase() === wanted);
    return {
      level: {
        ...rest,
        ...(difficulty ? { difficulty } : {}),
        tags: parseTags(rawTags),
        ...(enjoyment ? { enjoyment } : {}),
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

/** True when every wanted tag is on the level (upper or lower case). */
export function levelHasTags(level: Level, wanted: string[]): boolean {
  const names = (level.tags ?? []).map((tag) => tag.name.toLowerCase());
  return wanted.every((tag) => names.includes(tag.toLowerCase()));
}

/** Every tag that can be picked as a filter: the known ones, then any others typed into a level file. */
export function getAllTags(entries: ListEntry[] = list): LevelTag[] {
  const used = entries.flatMap((entry) => entry.level?.tags ?? []).map((tag) => tag.name);
  return parseTags([...TAGS, ...used]);
}

export type RankedLevel = { level: Level; rank: number };
export type Run = RankedLevel & { record: LevelRecord };

/** Levels shown on the home page: any level tagged Featured, Award Winning or Top Level. */
export function getFeaturedLevels(entries: ListEntry[] = list): RankedLevel[] {
  return entries.flatMap((entry, i) =>
    entry.level && (entry.level.tags ?? []).some((tag) => tag.kind !== "plain")
      ? [{ level: entry.level, rank: i + 1 }]
      : [],
  );
}

/** Every submitted record, hardest level first. */
export function getRuns(entries: ListEntry[] = list): Run[] {
  return entries.flatMap((entry, i) =>
    entry.level
      ? entry.level.records.map((record) => ({ level: entry.level, rank: i + 1, record }))
      : [],
  );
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

/** A level on a creator's page; `score` is the creator points it earned them. */
export type CreatedLevel = CompletionScore & { victors: number };

export type CreatorEntry = { user: string; total: number; levels: CreatedLevel[] };

/** Finds a name in a map ignoring case; the first spelling seen is the one kept. */
function entryFor<T>(map: Map<string, T>, name: string, create: () => T): { key: string; value: T } {
  const lower = name.toLowerCase();
  const key = [...map.keys()].find((u) => u.toLowerCase() === lower) ?? name;
  let value = map.get(key);
  if (!value) {
    value = create();
    map.set(key, value);
  }
  return { key, value };
}

/** The people credited for building a level: its creators line, or the author when that is empty. */
export function creatorNames(level: Level): string[] {
  const names = (level.creators.length > 0 ? level.creators : [level.author])
    .flatMap((name) => name.split(","))
    .map((name) => name.trim())
    .filter((name) => name && name.toLowerCase() !== "unknown");
  return names.filter(
    (name, i) => names.findIndex((other) => other.toLowerCase() === name.toLowerCase()) === i,
  );
}

export function buildLeaderboard(entries: ListEntry[]): {
  leaderboard: LeaderboardEntry[];
  creators: CreatorEntry[];
  /** Average Skill Level per level, keyed by the level's file name. */
  averageSkill: Record<string, number>;
  errors: string[];
} {
  const scoreMap = new Map<string, Scores>();
  const creatorMap = new Map<string, CreatedLevel[]>();
  // Players who verified or completed each level, by file name.
  const victorsByLevel = new Map<string, Set<string>>();
  const errors: string[] = [];

  const playerFor = (name: string) =>
    entryFor(scoreMap, name, (): Scores => ({ verified: [], completed: [], progressed: [] }));

  entries.forEach((entry, index) => {
    if (!entry.level) {
      errors.push(entry.error);
      return;
    }
    const { level } = entry;
    const rank = index + 1;
    const completionScore = score(rank, 100, level.percentToQualify);
    const victors = new Set<string>();
    victorsByLevel.set(level.path, victors);

    const verifier = playerFor(level.verifier);
    victors.add(verifier.key);
    verifier.value.verified.push({
      rank,
      level: level.name,
      score: completionScore,
      link: level.verification,
    });

    level.records.forEach((record) => {
      const player = playerFor(record.user);
      if (record.percent === 100) {
        victors.add(player.key);
        player.value.completed.push({
          rank,
          level: level.name,
          score: completionScore,
          link: record.link,
        });
        return;
      }
      player.value.progressed.push({
        rank,
        level: level.name,
        percent: record.percent,
        score: score(rank, record.percent, level.percentToQualify),
        link: record.link,
      });
    });

    const names = creatorNames(level);
    names.forEach((name) => {
      entryFor(creatorMap, name, (): CreatedLevel[] => []).value.push({
        rank,
        level: level.name,
        score: creatorPoints(completionScore, victors.size, names.length),
        link: level.verification,
        victors: victors.size,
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

  const creators = [...creatorMap.entries()].map(
    ([user, levels]): CreatorEntry => ({
      user,
      total: round(levels.reduce((sum, item) => sum + item.score, 0)),
      levels,
    }),
  );

  const skillByPlayer = new Map(leaderboard.map((row) => [row.user, row.skillPoints]));
  const averages: Record<string, number> = {};
  victorsByLevel.forEach((victors, path) => {
    averages[path] = averageSkill([...victors].map((user) => skillByPlayer.get(user) ?? 0));
  });

  return {
    leaderboard: leaderboard.sort((a, b) => b.total - a.total),
    creators: creators.sort((a, b) => b.total - a.total),
    averageSkill: averages,
    errors,
  };
}

const board = buildLeaderboard(list);

export function getLeaderboard() {
  return board;
}
