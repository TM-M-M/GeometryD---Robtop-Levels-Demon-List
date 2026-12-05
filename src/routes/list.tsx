import { createFileRoute } from "@tanstack/react-router";
import { Search, Tags, X } from "lucide-react";
import { useEffect, useState } from "react";

import codeDark from "@/assets/icons/code-dark.svg";
import code from "@/assets/icons/code.svg";
import crownDark from "@/assets/icons/crown-dark.svg";
import crown from "@/assets/icons/crown.svg";
import phoneDark from "@/assets/icons/phone-landscape-dark.svg";
import phone from "@/assets/icons/phone-landscape.svg";
import userGearDark from "@/assets/icons/user-gear-dark.svg";
import userGear from "@/assets/icons/user-gear.svg";
import userLockDark from "@/assets/icons/user-lock-dark.svg";
import userLock from "@/assets/icons/user-lock.svg";
import userShieldDark from "@/assets/icons/user-shield-dark.svg";
import userShield from "@/assets/icons/user-shield.svg";
import { DifficultyFace } from "@/components/difficulty-face";
import { TagIcon } from "@/components/tag-icon";
import { ThemedIcon } from "@/components/themed-icon";
import { getAllTags, getEditors, getLeaderboard, getList, levelHasTags, type Level } from "@/lib/content";
import { score } from "@/lib/score";
import { embed, getThumbnailFromId, getYoutubeIdFromUrl } from "@/lib/video";

const TITLE = "List — Robtop Levels Demon List";
const DESCRIPTION =
  "Ranked list of the hardest Robtop-style demon levels in Geometry Dash, with creators, verifiers, points and player records.";

export const Route = createFileRoute("/list")({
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
  // ?q= and ?tags= keep a search in the address so it can be shared or reloaded;
  // ?level= opens the list on that level (its file name).
  validateSearch: (search: Record<string, unknown>): { q?: string; tags?: string; level?: string } => {
    const text = (key: string) => {
      const value = search[key];
      return typeof value === "string" && value ? value : undefined;
    };
    const q = text("q");
    const tags = text("tags");
    const level = text("level");
    return { ...(q ? { q } : {}), ...(tags ? { tags } : {}), ...(level ? { level } : {}) };
  },
  component: ListPage,
});

const roleIcons: Record<string, { light: string; dark: string }> = {
  owner: { light: crown, dark: crownDark },
  admin: { light: userGear, dark: userGearDark },
  helper: { light: userShield, dark: userShieldDark },
  dev: { light: code, dark: codeDark },
  trial: { light: userLock, dark: userLockDark },
};

/** Matches the closing transition of the level panel in src/styles.css. */
const CLOSE_MS = 400;

/** How many levels from the top get the highlighted name and the large video banner. */
const TOP_COUNT = 3;

const requirements = [
  "Achieved the record without using hacks (however, FPS bypass is allowed, up to 360fps)",
  "Achieved the record on the level that is listed on the site - please check the level ID before you submit a record",
  "Have either source audio or clicks/taps in the video. Edited audio only does not count",
  "The recording must have a previous attempt and entire death animation shown before the completion, unless the completion is on the first attempt. Everyplay records are exempt from this",
  "The recording must also show the player hit the endwall, or the completion will be invalidated.",
  "Do not use secret routes or bug routes",
  "Do not use easy modes, only a record of the unmodified level qualifies",
  "Once a level falls onto the Legacy List, we accept records for it for 24 hours after it falls off, then afterwards we never accept records for said level",
];

function LevelAuthors({ level }: { level: Level }) {
  const { author, creators, verifier } = level;
  const selfVerified = author === verifier && creators.length === 0;

  return (
    <div className="level-authors">
      {selfVerified ? (
        <>
          <div className="type-title-sm">Creator &amp; Verifier</div>
          <p className="type-body">
            <span>{author}</span>
          </p>
        </>
      ) : (
        <>
          {creators.length === 0 ? (
            <>
              <div className="type-title-sm">Creator</div>
              <p className="type-body">
                <span>{author}</span>
              </p>
            </>
          ) : (
            <>
              <div className="type-title-sm">Creators</div>
              <p className="type-body">
                <span>{creators.join(", ")}</span>
              </p>
            </>
          )}
          <div className="type-title-sm">Verifier</div>
          <p className="type-body">
            <span>{verifier}</span>
          </p>
        </>
      )}
      <div className="type-title-sm">Publisher</div>
      <p className="type-body">
        <span>{author}</span>
      </p>
    </div>
  );
}

function ListPage() {
  const list = getList();
  const editors = getEditors();
  const { averageSkill } = getLeaderboard();
  // `selected` is the highlighted row (none while browsing just the list);
  // `shown` is the level in the detail panel, kept while it slides away.
  const { q = "", tags: tagParam = "", level: levelParam } = Route.useSearch();
  const navigate = Route.useNavigate();
  const opened = levelParam ? list.findIndex((entry) => entry.level?.path === levelParam) : -1;
  const start = opened === -1 ? 0 : opened;
  const [selected, setSelected] = useState<number | null>(start);
  const [shown, setShown] = useState(start);
  const [detailMounted, setDetailMounted] = useState(true);
  const [query, setQuery] = useState(q);
  const [activeTags, setActiveTags] = useState(() =>
    tagParam
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  );
  const [pickingTags, setPickingTags] = useState(false);
  const allTags = getAllTags();

  const sync = (nextQuery: string, nextTags: string[]) => {
    void navigate({
      to: ".",
      search: {
        ...(nextQuery.trim() ? { q: nextQuery } : {}),
        ...(nextTags.length > 0 ? { tags: nextTags.join(",") } : {}),
      },
      replace: true,
    });
  };

  const onSearch = (value: string) => {
    setQuery(value);
    sync(value, activeTags);
  };

  const hasTag = (name: string) =>
    activeTags.some((tag) => tag.toLowerCase() === name.toLowerCase());

  const toggleTag = (name: string) => {
    const next = hasTag(name)
      ? activeTags.filter((tag) => tag.toLowerCase() !== name.toLowerCase())
      : [...activeTags, name];
    setActiveTags(next);
    sync(query, next);
  };

  const clearTags = () => {
    setActiveTags([]);
    sync(query, []);
  };

  // A level opened from another page may sit far down the list.
  useEffect(() => {
    document.querySelector(".pick-item.is-active")?.scrollIntoView({ block: "nearest" });
  }, []);

  const toggle = (i: number) => {
    if (selected === i) {
      setSelected(null);
      return;
    }
    setSelected(i);
    setShown(i);
    setDetailMounted(true);
  };

  // Once the panel has slid away, drop it so a playing video stops.
  useEffect(() => {
    if (selected !== null) return;
    const timer = window.setTimeout(() => setDetailMounted(false), CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [selected]);

  // Matches keep their place on the list, so results always read hardest to easiest.
  const needle = query.trim().toLowerCase();
  const visible = list
    .map((entry, i) => ({ entry, i }))
    .filter(({ entry }) => {
      // The search box looks at names only; tags are picked with the "Add tags" button.
      if (!entry.level) return activeTags.length === 0 && entry.error.toLowerCase().includes(needle);
      return entry.level.name.toLowerCase().includes(needle) && levelHasTags(entry.level, activeTags);
    });

  const level = list[shown]?.level ?? null;
  const rank = shown + 1;
  const errors = list.flatMap((entry) =>
    entry.level ? [] : [`Failed to load level. (${entry.error}.json)`],
  );

  return (
    <main className={`dl-page page-list${selected === null ? " is-browsing" : ""}`}>
      <div className="list-container pick-panel">
        <div className="pick-search">
          <div className="pick-search-row">
            <label>
              <Search aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => onSearch(event.currentTarget.value)}
                placeholder="Search levels..."
                aria-label="Search levels"
              />
              <span className="pick-count">{visible.length}</span>
            </label>
            <button
              type="button"
              className="pick-tags-toggle"
              aria-expanded={pickingTags}
              onClick={() => setPickingTags((open) => !open)}
            >
              <Tags aria-hidden="true" />
              Add tags
            </button>
          </div>
          {pickingTags ? (
            <ul className="tags pick-tags" aria-label="Tags to filter by">
              {allTags.map((tag) => (
                <li key={tag.name}>
                  <button
                    type="button"
                    className={`tag tag--${tag.kind}${hasTag(tag.name) ? " is-on" : ""}`}
                    aria-pressed={hasTag(tag.name)}
                    onClick={() => toggleTag(tag.name)}
                  >
                    <TagIcon name={tag.name} />
                    {tag.name}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {activeTags.length > 0 ? (
            <ul className="tags pick-tags-active" aria-label="Tags in use">
              {activeTags.map((name) => (
                <li key={name}>
                  <button
                    type="button"
                    className="tag is-on"
                    aria-label={`Remove tag ${name}`}
                    onClick={() => toggleTag(name)}
                  >
                    <TagIcon name={name} />
                    {name}
                    <X aria-hidden="true" />
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className="pick-tags-clear" onClick={clearTags}>
                  Clear tags
                </button>
              </li>
            </ul>
          ) : null}
        </div>
        <div className="pick-scroll">
          {visible.length > 0 ? (
            <ol className="pick-list">
              {visible.map(({ entry, i }) => {
                const isTop = i < TOP_COUNT;
                // Every banner comes straight from the level's verification video.
                const videoId = entry.level ? getYoutubeIdFromUrl(entry.level.verification) : "";
                const banner = videoId ? getThumbnailFromId(videoId) : null;
                const classes = [
                  "pick-item",
                  selected === i ? "is-active" : "",
                  isTop ? "is-top" : "",
                  banner ? "has-banner" : "",
                  entry.level ? "" : "is-error",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <li key={entry.level?.path ?? entry.error}>
                    <button
                      type="button"
                      className={classes}
                      aria-pressed={selected === i}
                      onClick={() => toggle(i)}
                    >
                      {banner ? (
                        <img
                          className="pick-banner"
                          src={banner}
                          alt=""
                          width={320}
                          height={180}
                          loading={isTop ? "eager" : "lazy"}
                        />
                      ) : null}
                      <span className="pick-rank">{i + 1 <= 150 ? `#${i + 1}` : "Legacy"}</span>
                      <span className="pick-name">
                        {entry.level?.name ?? `Error (${entry.error}.json)`}
                      </span>
                      {entry.level?.difficulty ? (
                        <DifficultyFace difficulty={entry.level.difficulty} />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="pick-empty">No levels match your search.</p>
          )}
        </div>
      </div>
      <div className="level-container" aria-hidden={selected === null}>
        {!detailMounted ? null : level ? (
          <div className="level" key={level.path}>
            <div className="level-title">
              <span className="level-rank">{rank <= 150 ? `#${rank}` : "Legacy"}</span>
              {level.difficulty ? <DifficultyFace difficulty={level.difficulty} /> : null}
              <h1>{level.name}</h1>
              <button
                type="button"
                className="level-close"
                aria-label="Close level"
                title="Close level"
                onClick={() => setSelected(null)}
              >
                <X aria-hidden="true" />
              </button>
            </div>
            <LevelAuthors level={level} />
            <iframe
              className="video"
              title={`${level.name} verification video`}
              src={embed(level.verification)}
              allowFullScreen
            />
            {level.tags && level.tags.length > 0 ? (
              <ul className="tags" aria-label="Tags">
                {level.tags.map((tag) => (
                  <li key={tag.name}>
                    <button
                      type="button"
                      className={`tag tag--${tag.kind}`}
                      title={
                        hasTag(tag.name)
                          ? `Stop filtering by ${tag.name}`
                          : `Show only levels tagged ${tag.name}`
                      }
                      onClick={() => toggleTag(tag.name)}
                    >
                      <TagIcon name={tag.name} />
                      {tag.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            <ul className="stats">
              <li>
                <div className="type-title-sm">Points when completed</div>
                <p>{score(rank, 100, level.percentToQualify)}</p>
              </li>
              <li>
                <div className="type-title-sm">Average Skill Level</div>
                <p>{(averageSkill[level.path] ?? 0).toFixed(2)}%</p>
              </li>
              <li>
                <div className="type-title-sm">Enjoyment</div>
                <p>{level.enjoyment ?? "Unrecorded"}</p>
              </li>
              <li>
                <div className="type-title-sm">ID</div>
                <p>{level.id}</p>
              </li>
              <li>
                <div className="type-title-sm">Password</div>
                <p>{level.password || "Free to Copy"}</p>
              </li>
            </ul>
            <h2>Records</h2>
            {rank <= 75 ? (
              <p>
                <strong>{level.percentToQualify}%</strong> or better to qualify
              </p>
            ) : rank <= 150 ? (
              <p>
                <strong>100%</strong> or better to qualify
              </p>
            ) : (
              <p>This level does not accept new records.</p>
            )}
            {level.records.length === 0 ? <p className="no-records">No records yet.</p> : null}
            <table className="records">
              <tbody>
                {level.records.map((record) => (
                  <tr key={`${record.user}-${record.link}`} className="record">
                    <td className="percent">
                      <p>{record.percent}%</p>
                    </td>
                    <td className="user">
                      <a
                        href={record.link}
                        target="_blank"
                        rel="noreferrer"
                        className="type-label-lg"
                      >
                        {record.user}
                      </a>
                    </td>
                    <td className="mobile">
                      {record.mobile ? (
                        <ThemedIcon light={phone} dark={phoneDark} alt="Mobile" />
                      ) : null}
                    </td>
                    <td className="hz">
                      <p>{record.hz}Hz</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="level level--empty">
            <p>(ノಠ益ಠ)ノ彡┻━┻</p>
          </div>
        )}
      </div>
      <div className="meta-container">
        <div className="meta">
          {errors.length > 0 ? (
            <div className="errors">
              {errors.map((error) => (
                <p key={error} className="error">
                  {error}
                </p>
              ))}
            </div>
          ) : null}
          <div className="og">
            <p className="type-label-md">
              Website layout made by{" "}
              <a href="https://tsl.pages.dev/" target="_blank" rel="noreferrer">
                TheShittyList
              </a>
            </p>
          </div>
          <section className="panel">
            <h3>List Editors</h3>
            <ol className="editors">
              {editors.map((editor) => {
                const icon = roleIcons[editor.role];
                return (
                  <li key={`${editor.role}-${editor.name}`}>
                    {icon ? (
                      <ThemedIcon light={icon.light} dark={icon.dark} alt={editor.role} />
                    ) : null}
                    {editor.link ? (
                      <a
                        className="type-label-lg link"
                        target="_blank"
                        rel="noreferrer"
                        href={editor.link}
                      >
                        {editor.name}
                      </a>
                    ) : (
                      <p>{editor.name}</p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
          <section className="panel requirements">
            <h3>Submission Requirements</h3>
            {requirements.map((requirement) => (
              <p key={requirement}>{requirement}</p>
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
