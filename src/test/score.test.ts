import { describe, expect, it } from "vitest";

import {
  buildLeaderboard,
  getFeaturedLevels,
  levelHasTags,
  parseEnjoyment,
  parseTags,
  type LevelRecord,
  type ListEntry,
} from "@/lib/content";
import { averageSkill, creatorPoints, score, skillPoints } from "@/lib/score";

describe("score", () => {
  it("awards 200 points for completing the #1 level", () => {
    expect(score(1, 100, 50)).toBe(200);
  });

  it("awards fewer points further down the list", () => {
    expect(score(2, 100, 50)).toBe(175.003);
    expect(score(10, 100, 60)).toBe(139.8);
  });

  it("scales progress by how far past the qualifying percent it is, minus a third", () => {
    expect(score(1, 50, 50)).toBe(2.614);
    expect(score(10, 80, 60)).toBe(47.737);
  });

  it("only counts full completions below rank 75", () => {
    expect(score(76, 99, 50)).toBe(0);
    expect(score(76, 100, 50)).toBe(59.421);
  });

  it("awards nothing past rank 150", () => {
    expect(score(151, 100, 50)).toBe(0);
  });
});

describe("skill points", () => {
  it("gives each completion its points when completed divided by 75, as a percentage", () => {
    expect(skillPoints([200])).toBe(2.67);
    expect(skillPoints([200, 175.003])).toBe(5);
    expect(skillPoints([])).toBe(0);
  });

  it("never goes over 100%", () => {
    expect(skillPoints(Array.from({ length: 40 }, () => 200))).toBe(100);
  });
});

describe("creator points", () => {
  it("gives points when completed divided by 40, times 0.5, for each verifier or victor", () => {
    expect(creatorPoints(200, 1)).toBe(2.5);
    expect(creatorPoints(200, 3)).toBe(7.5);
    expect(creatorPoints(175.003, 2)).toBe(4.375);
  });

  it("splits a level's points evenly between its creators", () => {
    expect(creatorPoints(200, 3, 2)).toBe(3.75);
    expect(creatorPoints(200, 1, 4)).toBe(0.625);
  });
});

describe("average skill level", () => {
  it("averages the skill points of the players who beat the level", () => {
    expect(averageSkill([2, 5, 8.5])).toBe(5.17);
    expect(averageSkill([])).toBe(0);
  });
});

describe("leaderboard", () => {
  it("adds verifications, completions and progress per player, ignoring name case", () => {
    const entries: ListEntry[] = [
      {
        error: null,
        level: {
          id: 1,
          name: "Top",
          author: "A",
          creators: [],
          verifier: "Alice",
          verification: "https://youtu.be/x",
          percentToQualify: 50,
          password: "",
          path: "Top",
          records: [
            { user: "bob", link: "b", percent: 100, hz: 60 },
            { user: "ALICE", link: "a", percent: 50, hz: 60 },
          ],
        },
      },
      { level: null, error: "Broken" },
    ];

    const { leaderboard, creators, averageSkill: averages, errors } = buildLeaderboard(entries);

    expect(errors).toEqual(["Broken"]);
    expect(leaderboard.map((e) => [e.user, e.total])).toEqual([
      ["Alice", 202.614],
      ["bob", 200],
    ]);
    // Alice verified the level (a completion); her 50% progress adds no skill points.
    expect(leaderboard.map((e) => e.skillPoints)).toEqual([2.67, 2.67]);
    // Two players beat the level (Alice verified, bob completed): 200 / 40 * 0.5 * 2.
    expect(creators.map((e) => [e.user, e.total])).toEqual([["A", 5]]);

    const shared = entries.map((entry) =>
      entry.level ? { ...entry, level: { ...entry.level, creators: ["Cy, Dee"] } } : entry,
    );
    expect(buildLeaderboard(shared).creators.map((e) => [e.user, e.total])).toEqual([
      ["Cy", 2.5],
      ["Dee", 2.5],
    ]);
    expect(averages).toEqual({ Top: 2.67 });
  });
});

describe("level tags", () => {
  it("reads a comma-separated tags line, whatever the upper or lower case", () => {
    expect(parseTags("High Cps, XL+, fast paced").map((tag) => tag.name)).toEqual([
      "High CPS",
      "XL+",
      "Fast Paced",
    ]);
  });

  it("gives Award Winning, Featured and Top Level their own color", () => {
    expect(parseTags("Award Winning, Featured, Top Level, Memory").map((tag) => tag.kind)).toEqual([
      "award",
      "featured",
      "top",
      "plain",
    ]);
  });

  it("has no tags for an empty line and lists a repeated tag once", () => {
    expect(parseTags("")).toEqual([]);
    expect(parseTags(undefined)).toEqual([]);
    expect(parseTags("Memory, memory")).toHaveLength(1);
  });
});

describe("home page and level info", () => {
  const level = (name: string, tags: string, records: LevelRecord[] = []) =>
    ({
      level: {
        id: 1,
        name,
        tags: parseTags(tags),
        author: "A",
        creators: ["A"],
        verifier: "V",
        verification: "",
        percentToQualify: 50,
        password: "",
        path: name,
        records,
      },
      error: null,
    }) satisfies ListEntry;

  it("features only levels tagged Featured, Award Winning or Top Level", () => {
    const entries = [
      level("Plain", "High CPS, Long"),
      level("One", "featured"),
      level("Two", "Memory, Award Winning"),
      level("Three", "Top Level"),
    ];
    expect(getFeaturedLevels(entries).map((item) => `${item.rank} ${item.level.name}`)).toEqual([
      "2 One",
      "3 Two",
      "4 Three",
    ]);
  });

  it("shows a plain enjoyment number out of 10 and leaves an empty one unrecorded", () => {
    expect(parseEnjoyment(8)).toBe("8/10");
    expect(parseEnjoyment("7.5")).toBe("7.5/10");
    expect(parseEnjoyment("")).toBeUndefined();
    expect(parseEnjoyment(undefined)).toBeUndefined();
  });

  it("filters by tags only when a level has every picked tag", () => {
    const entry = level("L", "High CPS, XL+, Featured");
    expect(levelHasTags(entry.level, ["high cps", "Featured"])).toBe(true);
    expect(levelHasTags(entry.level, ["High CPS", "Memory"])).toBe(false);
    expect(levelHasTags(entry.level, [])).toBe(true);
  });
});
