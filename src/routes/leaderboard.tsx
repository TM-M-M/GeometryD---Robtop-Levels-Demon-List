import { createFileRoute, useHydrated } from "@tanstack/react-router";
import {
  ChevronRight,
  Flame,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";
import { useState, type ReactNode } from "react";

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
  // ?q= keeps a player search in the address so it can be shared or reloaded.
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q ? { q } : {};
  },
  component: LeaderboardPage,
});

type ScoreItem = CompletionScore & { percent?: number };

function LevelGroup({
  icon,
  title,
  items,
  format,
}: {
  icon: ReactNode;
  title: string;
  items: ScoreItem[];
  format: (value: number) => string;
}) {
  if (items.length === 0) return null;
  return (
    <section className="level-group">
      <header>
        {icon}
        <h2>{title}</h2>
        <span className="count">{items.length}</span>
      </header>
      <div className="chips">
        {items.map((item) => (
          <a
            key={`${item.rank}-${item.link}`}
            className="chip"
            href={item.link}
            target="_blank"
            rel="noreferrer"
            title={`#${item.rank} · +${format(item.score)} points`}
          >
            {item.percent === undefined ? item.level : `${item.percent}% ${item.level}`}
          </a>
        ))}
      </div>
    </section>
  );
}

function LeaderboardPage() {
  const { leaderboard, errors } = getLeaderboard();
  const [selectedUser, setSelectedUser] = useState(leaderboard[0]?.user ?? "");
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState(q);
  // Numbers follow the visitor's own number format once the page is live in their browser.
  const hydrated = useHydrated();
  const format = (value: number) =>
    value.toLocaleString(hydrated ? undefined : "en-US", { minimumFractionDigits: 3 });

  const onSearch = (value: string) => {
    setQuery(value);
    void navigate({ to: ".", search: value.trim() ? { q: value } : {}, replace: true });
  };

  const needle = query.trim().toLowerCase();
  const visible = leaderboard
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => row.user.toLowerCase().includes(needle));

  const selectedIndex = leaderboard.findIndex((row) => row.user === selectedUser);
  const entry = leaderboard[selectedIndex];
  // Hardest = the highest-placed level the player has verified or fully completed.
  const hardest = entry
    ? [...entry.verified, ...entry.completed].sort((a, b) => a.rank - b.rank)[0]
    : undefined;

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
          <div className="pick-search">
            <label>
              <Search aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => onSearch(event.currentTarget.value)}
                placeholder="Search players..."
                aria-label="Search players"
              />
            </label>
          </div>
          {visible.length > 0 ? (
            <ol className="pick-list">
              {visible.map(({ row, rank }) => (
                <li key={row.user}>
                  <button
                    type="button"
                    className={`pick-item${row.user === selectedUser ? " is-active" : ""}`}
                    onClick={() => setSelectedUser(row.user)}
                  >
                    <span className="pick-rank">#{rank}</span>
                    <span className="pick-name">{row.user}</span>
                    <span className="pick-score">{format(row.total)}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="pick-empty">No players match “{query.trim()}”.</p>
          )}
        </div>
        <div className="player-container">
          {entry ? (
            <div className="player">
              <div className="player-head">
                <h1>{entry.user}</h1>
              </div>
              <div className="stat-tiles">
                <div className="tile">
                  <span className="tile-icon tile-icon--rank">
                    <Trophy aria-hidden="true" />
                  </span>
                  <div>
                    <strong>#{selectedIndex + 1}</strong>
                    <span>Rank</span>
                  </div>
                </div>
                <div className="tile">
                  <span className="tile-icon tile-icon--score">
                    <Sparkles aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{format(entry.total)}</strong>
                    <span>Score</span>
                  </div>
                </div>
                <div className="tile">
                  <span className="tile-icon tile-icon--skill">
                    <Zap aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="skill-points">{entry.skillPoints.toFixed(2)}%</strong>
                    <span>Skill Points</span>
                  </div>
                </div>
              </div>
              {hardest ? (
                <a className="hardest" href={hardest.link} target="_blank" rel="noreferrer">
                  <span className="hardest-label">
                    <Flame aria-hidden="true" />
                    Hardest level
                  </span>
                  <span className="hardest-level">
                    <b>#{hardest.rank}</b> {hardest.level}
                  </span>
                  <ChevronRight className="hardest-arrow" aria-hidden="true" />
                </a>
              ) : null}
              <LevelGroup
                icon={<ShieldCheck aria-hidden="true" />}
                title="Verified"
                items={entry.verified}
                format={format}
              />
              <LevelGroup
                icon={<Star aria-hidden="true" />}
                title="Completed"
                items={entry.completed}
                format={format}
              />
              <LevelGroup
                icon={<TrendingUp aria-hidden="true" />}
                title="Progressed"
                items={entry.progressed}
                format={format}
              />
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
