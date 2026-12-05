import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Hammer,
  ListOrdered,
  Pause,
  Play,
  PlayCircle,
  Trophy,
  User,
} from "lucide-react";
import { useEffect, useRef, useState, type TouchEvent } from "react";

import trophy from "@/assets/gd/trophy-top1.png.asset.json";
import discordIcon from "@/assets/icons/discord.svg";
import { DifficultyFace } from "@/components/difficulty-face";
import { TagIcon } from "@/components/tag-icon";
import {
  creatorNames,
  getFeaturedLevels,
  getLeaderboard,
  getRuns,
  type RankedLevel,
  type Run,
} from "@/lib/content";
import { DISCORD_INVITE } from "@/lib/links";
import {
  getLargeThumbnailFromId,
  getThumbnailFromId,
  getYoutubeIdFromUrl,
  shuffle,
} from "@/lib/video";

const TITLE = "RLDL — Robtop Levels Demon List";
const DESCRIPTION =
  "Home of the Robtop Levels Demon List: featured levels and records, the top players and the latest runs.";

// No og:image here, so hosting can add the project's own preview image.
export const Route = createFileRoute("/")({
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
  component: HomePage,
});

/** Seconds a featured slide stays up before the next random one. */
const SLIDE_SECONDS = 7;
/** How many completed runs join the featured levels. */
const FEATURED_RECORDS = 4;
const TOP_PLAYERS = 5;
const RUN_VIDEOS = 12;

type Slide = { kind: "level"; item: RankedLevel } | { kind: "record"; item: Run };

/** A video's large thumbnail, falling back to the small one when YouTube has no large version. */
function VideoThumb({ id, eager }: { id: string; eager: boolean }) {
  const [small, setSmall] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  const check = () => {
    const img = ref.current;
    // YouTube answers a missing size with a 120px placeholder instead of an error.
    if (img && img.complete && img.naturalWidth > 0 && img.naturalWidth <= 120) setSmall(true);
  };
  useEffect(check, []);

  return (
    <img
      ref={ref}
      className="feature-image"
      src={small ? getThumbnailFromId(id) : getLargeThumbnailFromId(id)}
      alt=""
      width={1280}
      height={720}
      onLoad={check}
      {...(eager ? { fetchPriority: "high" as const } : {})}
    />
  );
}

function FeaturedSlide({ slide, eager }: { slide: Slide; eager: boolean }) {
  const { level, rank } = slide.item;
  const record = slide.kind === "record" ? slide.item.record : null;
  const video = record ? record.link : level.verification;
  const videoId = getYoutubeIdFromUrl(video);
  const creators = creatorNames(level);

  return (
    <article className="feature">
      <div className="feature-media">
        {videoId ? <VideoThumb id={videoId} eager={eager} /> : null}
        <div className="feature-text">
          <span className="feature-kind">{record ? "Featured record" : "Featured level"}</span>
          <h3>
            <span className="feature-rank">#{rank}</span>
            {level.difficulty ? <DifficultyFace difficulty={level.difficulty} /> : null}
            {level.name}
          </h3>
          {record ? (
            <p className="feature-by">
              <b>{record.user}</b> · {record.percent}% · {record.hz}Hz
            </p>
          ) : (
            <p className="feature-by">
              by {creators.length > 0 ? creators.join(", ") : level.author} · verified by{" "}
              {level.verifier}
            </p>
          )}
          {level.tags && level.tags.length > 0 ? (
            <ul className="tags feature-tags" aria-label="Tags">
              {level.tags.map((tag) => (
                <li key={tag.name}>
                  <Link
                    to="/list"
                    search={{ tags: tag.name }}
                    className={`tag tag--${tag.kind}`}
                    title={`Show every level tagged ${tag.name}`}
                  >
                    <TagIcon name={tag.name} />
                    {tag.name}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
      <div className="feature-actions">
        <Link to="/list" search={{ level: level.path }} className="btn">
          <ListOrdered aria-hidden="true" />
          Go to the level
        </Link>
        <a className="btn" href={video} target="_blank" rel="noreferrer">
          <PlayCircle aria-hidden="true" />
          {record ? "Watch the run" : "Watch verification"}
        </a>
        {record ? (
          <Link to="/leaderboard" search={{ user: record.user }} className="btn">
            <User aria-hidden="true" />
            Go to {record.user}
          </Link>
        ) : (
          creators.map((name) => (
            <Link
              key={name}
              to="/leaderboard"
              search={{ board: "creators", user: name }}
              className="btn"
            >
              <Hammer aria-hidden="true" />
              Go to creator {name}
            </Link>
          ))
        )}
      </div>
    </article>
  );
}

function FeaturedCarousel({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const touchStart = useRef<number | null>(null);
  const count = slides.length;

  // Decided after the page is live: visitors who ask for less motion get no automatic swiping.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Swipes to a random other slide; the wait restarts whenever the slide changes.
  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = window.setTimeout(() => {
      setIndex((i) => (i + 1 + Math.floor(Math.random() * (count - 1))) % count);
    }, SLIDE_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, count, index]);

  const step = (by: number) => setIndex((i) => (i + by + count) % count);

  const onTouchStart = (event: TouchEvent) => {
    touchStart.current = event.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (event: TouchEvent) => {
    const end = event.changedTouches[0]?.clientX;
    if (touchStart.current === null || end === undefined) return;
    const moved = end - touchStart.current;
    if (Math.abs(moved) > 50) step(moved < 0 ? 1 : -1);
    touchStart.current = null;
  };

  const slide = slides[index];
  if (!slide) {
    return (
      <p className="home-empty">
        Nothing featured yet. Levels tagged Featured, Award Winning or Top Level show up here.
      </p>
    );
  }

  return (
    <div className="carousel" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="carousel-slide" key={index} aria-live="polite">
        <FeaturedSlide slide={slide} eager={index === 0} />
      </div>
      {count > 1 ? (
        <div className="carousel-controls">
          <button type="button" className="round-btn" onClick={() => step(-1)}>
            <ChevronLeft aria-hidden="true" />
            <span className="sr-only">Previous featured</span>
          </button>
          <div className="carousel-dots">
            {slides.map((item, i) => (
              <button
                key={`${item.kind}-${item.item.level.path}-${i}`}
                type="button"
                className={i === index ? "is-on" : ""}
                aria-label={`Show featured ${i + 1} of ${count}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <button type="button" className="round-btn" onClick={() => step(1)}>
            <ChevronRight aria-hidden="true" />
            <span className="sr-only">Next featured</span>
          </button>
          <button type="button" className="round-btn" onClick={() => setPlaying((on) => !on)}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            <span className="sr-only">{playing ? "Pause swiping" : "Play swiping"}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

function RunStrip({ runs }: { runs: Run[] }) {
  const [order, setOrder] = useState(runs);
  const strip = useRef<HTMLUListElement>(null);

  // Shuffled once the page is live, so every visit shows different runs.
  useEffect(() => {
    setOrder(shuffle([...runs]));
  }, [runs]);

  const scroll = (direction: number) => {
    const el = strip.current;
    if (el) el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <div className="runs">
      <button type="button" className="round-btn" onClick={() => scroll(-1)}>
        <ChevronLeft aria-hidden="true" />
        <span className="sr-only">Previous runs</span>
      </button>
      <ul className="run-strip" ref={strip}>
        {order.slice(0, RUN_VIDEOS).map(({ level, rank, record }) => (
          <li key={`${level.path}-${record.user}-${record.link}`}>
            <a className="run" href={record.link} target="_blank" rel="noreferrer">
              <span className="run-thumb">
                <img
                  src={getThumbnailFromId(getYoutubeIdFromUrl(record.link))}
                  alt=""
                  width={320}
                  height={180}
                  loading="lazy"
                />
                <span className="run-percent">{record.percent}%</span>
              </span>
              <span className="run-user">{record.user}</span>
              <span className="run-level">
                #{rank} {level.name}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <button type="button" className="round-btn" onClick={() => scroll(1)}>
        <ChevronRight aria-hidden="true" />
        <span className="sr-only">Next runs</span>
      </button>
    </div>
  );
}

// Worked out once: the level files never change while the site is running.
const featuredLevels = getFeaturedLevels();
const runs = getRuns().filter((run) => getYoutubeIdFromUrl(run.record.link));
const slides: Slide[] = [
  ...featuredLevels.map((item): Slide => ({ kind: "level", item })),
  ...runs
    .filter((run) => run.record.percent === 100)
    .slice(0, FEATURED_RECORDS)
    .map((item): Slide => ({ kind: "record", item })),
];

function HomePage() {
  const players = getLeaderboard().leaderboard.slice(0, TOP_PLAYERS);
  const points = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 3 });

  return (
    <main className="dl-page page-home">
      <section className="home-inner">
        <header className="home-hero">
          <h1>RLDL</h1>
          <p>Robtop Levels Demon List</p>
          <nav className="home-actions" aria-label="Main">
            <Link to="/list" className="btn">
              <ListOrdered aria-hidden="true" />
              Go to the list
            </Link>
            <Link to="/leaderboard" className="btn">
              <Trophy aria-hidden="true" />
              Go to the leaderboard
            </Link>
            <a className="btn btn--discord" href={DISCORD_INVITE}>
              <img src={discordIcon} alt="" />
              Join the discord
            </a>
          </nav>
        </header>

        <section className="home-section" aria-labelledby="home-featured">
          <h2 id="home-featured">Featured levels/records</h2>
          <FeaturedCarousel slides={slides} />
        </section>

        <section className="home-section" aria-labelledby="home-players">
          <h2 id="home-players">Top players</h2>
          <ol className="top-players">
            {players.map((player, i) => (
              <li key={player.user}>
                <Link
                  to="/leaderboard"
                  search={{ user: player.user }}
                  className={`top-player${i === 0 ? " is-first" : ""}`}
                >
                  <span className="top-player-rank">#{i + 1}</span>
                  <span className="top-player-name">
                    {player.user}
                    {i === 0 ? <img className="top-trophy" src={trophy.url} alt="Top 1" /> : null}
                  </span>
                  <span className="top-player-score">{points(player.total)}</span>
                  <span className="top-player-skill">{player.skillPoints.toFixed(2)}% skill</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {runs.length > 0 ? (
          <section className="home-section" aria-labelledby="home-runs">
            <h2 id="home-runs">Random runs</h2>
            <RunStrip runs={runs} />
          </section>
        ) : null}
      </section>
    </main>
  );
}
