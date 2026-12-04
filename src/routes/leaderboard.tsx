import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useState } from "react";

import { getLeaderboard, type CompletionScore } from "@/lib/content";

const TITLE = "Leaderboard — Robtop Levels Demon List";
const DESCRIPTION =
  "Player rankings for the Robtop Levels Demon List: points from verified levels, completions and progress.";

export const Route = createFileRoute("/leaderboard")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LeaderboardPage,
});

function ScoreTable({
  scores,
  format,
}: {
  scores: (CompletionScore & { percent?: number })[];
  format: (value: number) => string;
}) {
  return (
    <table className="table">
      <tbody>
        {scores.map((item) => (
          <tr key={`${item.rank}-${item.link}`}>
            <td className="rank">
              <p>#{item.rank}</p>
            </td>
            <td className="level">
              <a className="type-label-lg" target="_blank" rel="noreferrer" href={item.link}>
                {item.percent === undefined ? item.level : `${item.percent}% ${item.level}`}
              </a>
            </td>
            <td className="score">
              <p>+{format(item.score)}</p>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LeaderboardPage() {
  const { leaderboard, errors } = getLeaderboard();
  const [selected, setSelected] = useState(0);
  // Numbers follow the visitor's own number format once the page is live in their browser.
  const hydrated = useHydrated();
  const format = (value: number) =>
    value.toLocaleString(hydrated ? undefined : "en-US", { minimumFractionDigits: 3 });

  const entry = leaderboard[selected];

  return (
    <main className="dl-page page-leaderboard-container">
      <div className="page-leaderboard">
        <div className="error-container">
          {errors.length > 0 ? (
            <p className="error">
              Leaderboard may be incorrect, as the following levels could not be loaded:{" "}
              {errors.join(", ")}
            </p>
          ) : null}
        </div>
        <div className="board-container">
          <table className="board">
            <tbody>
              {leaderboard.map((row, i) => (
                <tr key={row.user}>
                  <td className="rank">
                    <p className="type-label-lg">#{i + 1}</p>
                  </td>
                  <td className="total">
                    <p className="type-label-lg">{format(row.total)}</p>
                  </td>
                  <td className={`user${selected === i ? " active" : ""}`}>
                    <button type="button" onClick={() => setSelected(i)}>
                      <span className="type-label-lg">{row.user}</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="player-container">
          {entry ? (
            <div className="player">
              <h1>
                #{selected + 1} {entry.user}
              </h1>
              <h3>{entry.total}</h3>
              <h3 className="skill-points">Skill Points: {entry.skillPoints.toFixed(2)}%</h3>
              {entry.verified.length > 0 ? <h2>Verified ({entry.verified.length})</h2> : null}
              <ScoreTable scores={entry.verified} format={format} />
              {entry.completed.length > 0 ? <h2>Completed ({entry.completed.length})</h2> : null}
              <ScoreTable scores={entry.completed} format={format} />
              {entry.progressed.length > 0 ? <h2>Progressed ({entry.progressed.length})</h2> : null}
              <ScoreTable scores={entry.progressed} format={format} />
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
