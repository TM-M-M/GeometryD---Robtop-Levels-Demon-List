import { describe, expect, it } from "vitest";

import { buildLeaderboard, type ListEntry } from "@/lib/content";
import { score, skillPoints } from "@/lib/score";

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

    const { leaderboard, errors } = buildLeaderboard(entries);

    expect(errors).toEqual(["Broken"]);
    expect(leaderboard.map((e) => [e.user, e.total])).toEqual([
      ["Alice", 202.614],
      ["bob", 200],
    ]);
    // Alice verified the level (a completion); her 50% progress adds no skill points.
    expect(leaderboard.map((e) => e.skillPoints)).toEqual([2.67, 2.67]);
  });
});
