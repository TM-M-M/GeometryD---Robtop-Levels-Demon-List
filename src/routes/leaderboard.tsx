import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import {
  ChevronRight,
  Crown,
  Flame,
  Hammer,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import trophy from "@/assets/gd/trophy-top1.png.asset.json";
import { getLeaderboard, type CompletionScore } from "@/lib/content";

const TITLE = "Leaderboard — Robtop Levels Demon List";
const DESCRIPTION =
  "Player and creator rankings for the Robtop Levels Demon List: points from verified levels, completions, progress and created levels.";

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
  // ?board=creators picks the creator leaderboard; ?q= keeps a search in the address;
  // ?user= opens the board on that player or creator.
  validateSearch: (
    search: Record<string, unknown>,
  ): { q?: string; board?: "creators"; user?: string } => {
    const q = search["q"];
    const user = search["user"];
    return {
      ...(typeof user === "string" && user ? { user } : {}),
      ...(search["board"] === "creators" ? { board: "creators" as const } : {}),
      ...(typeof q === "string" && q ? { q } : {}),
    };
  },
  component: LeaderboardPage,
});

type ScoreItem = CompletionScore & { percent?: number; victors?: number };

/** The Geometry Dash gold trophy shown beside whoever is #1. */
function TopTrophy() {
  return <img className="top-trophy" src={trophy.url} alt="Top 1" title="Top 1" />;
}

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
            title={
              `#${item.rank} · +${format(item.score)} points` +
              (item.victors === undefined
                ? ""
                : ` · ${item.victors} ${item.victors === 1 ? "victor" : "victors"}`)
            }
          >
            {item.percent === undefined ? item.level : `${item.percent}% ${item.level}`}
          </a>
        ))}
      </div>
    </section>
  );
}

function LeaderboardPage() {
  const { leaderboard, creators, errors } = getLeaderboard();
  const { q = "", board, user = "" } = Route.useSearch();
  const isCreators = board === "creators";
  const navigate = Route.useNavigate();
  const [selectedUser, setSelectedUser] = useState(user);

  // Someone opened from another page may sit far down the board.
  useEffect(() => {
    document.querySelector(".pick-item.is-active")?.scrollIntoView({ block: "nearest" });
  }, []);
  const [query, setQuery] = useState(q);
  // Numbers follow the visitor's own number format once the page is live in their browser.
  const hydrated = useHydrated();
  const format = (value: number) =>
    value.toLocaleString(hydrated ? undefined : "en-US", { minimumFractionDigits: 3 });

  const onSearch = (value: string) => {
    setQuery(value);
    void navigate({
      to: ".",
      search: { ...(isCreators ? { board } : {}), ...(value.trim() ? { q: value } : {}) },
      replace: true,
    });
  };

  const rows: { user: string; total: number }[] = isCreators ? creators : leaderboard;
  const needle = query.trim().toLowerCase();
  const visible = rows
    .map((row, i) => ({ row, rank: i + 1 }))
    .filter(({ row }) => row.user.toLowerCase().includes(needle));

  // Whoever was picked on this board, or its #1 when nobody was.
  const found = rows.findIndex((row) => row.user.toLowerCase() === selectedUser.toLowerCase());
  const selectedIndex = found === -1 ? 0 : found;
  const activeUser = rows[selectedIndex]?.user;
  const player = isCreators ? undefined : leaderboard[selectedIndex];
  const creator = isCreators ? creators[selectedIndex] : undefined;

  // Hardest = the highest-placed level the player has verified or fully completed.
  const hardest = player
    ? [...player.verified, ...player.completed].sort((a, b) => a.rank - b.rank)[0]
    : undefined;
  // Best = the created level that earned the most creator points (the higher-placed one on a tie).
  const best = creator?.levels.reduce<ScoreItem | undefined>(
    (top, item) => (top && top.score >= item.score ? top : item),
    undefined,
  );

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
        <div className="board-container pick-panel">
          <nav
            className="board-switch"
            aria-label="Leaderboard type"
            data-board={isCreators ? "creators" : "players"}
          >
            <Link
              to="/leaderboard"
              search={{}}
              replace
              aria-current={isCreators ? undefined : "page"}
              onClick={() => setQuery("")}
            >
              <Users aria-hidden="true" />
              Players
            </Link>
            <Link
              to="/leaderboard"
              search={{ board: "creators" }}
              replace
              aria-current={isCreators ? "page" : undefined}
              onClick={() => setQuery("")}
            >
              <Hammer aria-hidden="true" />
              Creators
            </Link>
          </nav>
          <div className="pick-search">
            <label>
              <Search aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => onSearch(event.currentTarget.value)}
                placeholder={isCreators ? "Search creators..." : "Search players..."}
                aria-label={isCreators ? "Search creators" : "Search players"}
              />
              <span className="pick-count">{visible.length}</span>
            </label>
          </div>
          <div className="pick-scroll">
            {visible.length > 0 ? (
              <ol className="pick-list">
                {visible.map(({ row, rank }) => (
                  <li key={row.user}>
                    <button
                      type="button"
                      className={`pick-item${row.user === activeUser ? " is-active" : ""}${rank === 1 ? " is-first" : ""}`}
                      aria-pressed={row.user === activeUser}
                      onClick={() => setSelectedUser(row.user)}
                    >
                      <span className="pick-rank">#{rank}</span>
                      <span className="pick-name">
                        {row.user}
                        {rank === 1 ? <TopTrophy /> : null}
                      </span>
                      <span className="pick-score">{format(row.total)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="pick-empty">
                No {isCreators ? "creators" : "players"} match “{query.trim()}”.
              </p>
            )}
          </div>
        </div>
        <div className="player-container">
          {player ? (
            <div className="player" key={`player-${player.user}`}>
              <div className="player-head">
                <h1>
                  {player.user}
                  {selectedIndex === 0 ? <TopTrophy /> : null}
                </h1>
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
                    <strong>{format(player.total)}</strong>
                    <span>Score</span>
                  </div>
                </div>
                <div className="tile">
                  <span className="tile-icon tile-icon--skill">
                    <Zap aria-hidden="true" />
                  </span>
                  <div>
                    <strong className="skill-points">{player.skillPoints.toFixed(2)}%</strong>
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
                items={player.verified}
                format={format}
              />
              <LevelGroup
                icon={<Star aria-hidden="true" />}
                title="Completed"
                items={player.completed}
                format={format}
              />
              <LevelGroup
                icon={<TrendingUp aria-hidden="true" />}
                title="Progressed"
                items={player.progressed}
                format={format}
              />
            </div>
          ) : null}
          {creator ? (
            <div className="player" key={`creator-${creator.user}`}>
              <div className="player-head">
                <h1>
                  {creator.user}
                  {selectedIndex === 0 ? <TopTrophy /> : null}
                </h1>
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
                    <strong>{format(creator.total)}</strong>
                    <span>Creator Points</span>
                  </div>
                </div>
                <div className="tile">
                  <span className="tile-icon tile-icon--skill">
                    <Layers aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{creator.levels.length}</strong>
                    <span>{creator.levels.length === 1 ? "Level" : "Levels"}</span>
                  </div>
                </div>
              </div>
              {best ? (
                <a
                  className="hardest hardest--best"
                  href={best.link}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="hardest-label">
                    <Crown aria-hidden="true" />
                    Best Level
                  </span>
                  <span className="hardest-level">
                    <b>#{best.rank}</b> {best.level}
                  </span>
                  <ChevronRight className="hardest-arrow" aria-hidden="true" />
                </a>
              ) : null}
              <LevelGroup
                icon={<Hammer aria-hidden="true" />}
                title="Created levels"
                items={creator.levels}
                format={format}
              />
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
