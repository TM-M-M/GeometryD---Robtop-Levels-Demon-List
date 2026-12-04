import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";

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
import auto from "@/assets/difficulties/auto.png.asset.json";
import easy from "@/assets/difficulties/easy.png.asset.json";
import hard from "@/assets/difficulties/hard.png.asset.json";
import harder from "@/assets/difficulties/harder.png.asset.json";
import insane from "@/assets/difficulties/insane.png.asset.json";
import normal from "@/assets/difficulties/normal.png.asset.json";
import demonEasy from "@/assets/difficulties/demon-easy.png.asset.json";
import demonExtreme from "@/assets/difficulties/demon-extreme.png.asset.json";
import demonHard from "@/assets/difficulties/demon-hard.png.asset.json";
import demonInsane from "@/assets/difficulties/demon-insane.png.asset.json";
import demonMedium from "@/assets/difficulties/demon-medium.png.asset.json";
import { ThemedIcon } from "@/components/themed-icon";
import { getEditors, getList, type Difficulty, type Level } from "@/lib/content";
import { score } from "@/lib/score";
import { embed, getThumbnailFromId, getYoutubeIdFromUrl } from "@/lib/video";

const TITLE = "Robtop Levels Demon List";
const DESCRIPTION =
  "Ranked list of the hardest Robtop-style demon levels in Geometry Dash, with creators, verifiers, points and player records.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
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
  // ?q= keeps a level search in the address so it can be shared or reloaded.
  validateSearch: (search: Record<string, unknown>): { q?: string } => {
    const q = search["q"];
    return typeof q === "string" && q ? { q } : {};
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

const difficultyFaces: Record<Difficulty, string> = {
  Auto: auto.url,
  Easy: easy.url,
  Normal: normal.url,
  Hard: hard.url,
  Harder: harder.url,
  Insane: insane.url,
  "Easy Demon": demonEasy.url,
  "Medium Demon": demonMedium.url,
  "Hard Demon": demonHard.url,
  "Insane Demon": demonInsane.url,
  "Extreme Demon": demonExtreme.url,
};

function DifficultyFace({ difficulty }: { difficulty: Difficulty }) {
  return (
    <img
      className="difficulty-face"
      src={difficultyFaces[difficulty]}
      alt={difficulty}
      title={difficulty}
    />
  );
}

/** How many levels from the top get the highlighted name and video banner. */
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
  const [selected, setSelected] = useState(0);
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState(q);

  const onSearch = (value: string) => {
    setQuery(value);
    void navigate({ to: ".", search: value.trim() ? { q: value } : {}, replace: true });
  };

  // Matches keep their place on the list, so results always read hardest to easiest.
  const needle = query.trim().toLowerCase();
  const visible = list
    .map((entry, i) => ({ entry, i }))
    .filter(({ entry }) =>
      (entry.level ? entry.level.name : entry.error).toLowerCase().includes(needle),
    );

  const level = list[selected]?.level ?? null;
  const rank = selected + 1;
  const errors = list.flatMap((entry) =>
    entry.level ? [] : [`Failed to load level. (${entry.error}.json)`],
  );

  return (
    <main className="dl-page page-list">
      <div className="list-container">
        <div className="pick-search">
          <label>
            <Search aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => onSearch(event.currentTarget.value)}
              placeholder="Search levels..."
              aria-label="Search levels"
            />
          </label>
        </div>
        {visible.length > 0 ? (
          <ol className="pick-list">
            {visible.map(({ entry, i }) => {
              const isTop = i < TOP_COUNT;
              const banner =
                isTop && entry.level
                  ? getThumbnailFromId(getYoutubeIdFromUrl(entry.level.verification))
                  : null;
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
                  <button type="button" className={classes} onClick={() => setSelected(i)}>
                    {banner ? (
                      <img className="pick-banner" src={banner} alt="" width={320} height={180} />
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
          <p className="pick-empty">No levels match “{query.trim()}”.</p>
        )}
      </div>
      <div className="level-container">
        {level ? (
          <div className="level">
            <div className="level-title">
              {level.difficulty ? <DifficultyFace difficulty={level.difficulty} /> : null}
              <h1>{level.name}</h1>
            </div>
            <LevelAuthors level={level} />
            <iframe
              className="video"
              title={`${level.name} verification video`}
              src={embed(level.verification)}
              allowFullScreen
            />
            <ul className="stats">
              <li>
                <div className="type-title-sm">Points when completed</div>
                <p>{score(rank, 100, level.percentToQualify)}</p>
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
