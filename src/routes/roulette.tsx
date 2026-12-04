import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";

import { getList } from "@/lib/content";
import { getThumbnailFromId, getYoutubeIdFromUrl, shuffle } from "@/lib/video";

const TITLE = "Roulette — Robtop Levels Demon List";
const DESCRIPTION =
  "Play a demon roulette on the Robtop Levels Demon List: beat a random level to a higher percentage each round.";

export const Route = createFileRoute("/roulette")({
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
  component: RoulettePage,
});

type RouletteLevel = { rank: number; id: number; name: string; video: string };
type SavedRoulette = { levels: RouletteLevel[]; progression: number[] };

// Same browser storage key as the original site, so a roulette in progress carries on.
const STORAGE_KEY = "roulette";

function readSaved(text: string | null): SavedRoulette | null {
  if (!text) return null;
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== "object" || parsed === null) return null;
  const { levels, progression } = parsed as Partial<SavedRoulette>;
  if (!Array.isArray(levels) || !Array.isArray(progression)) return null;
  return { levels, progression };
}

function Btn({
  children,
  onClick,
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button type="button" className={`btn ${className}`} disabled={disabled} onClick={onClick}>
      <span className="type-label-lg">{children}</span>
    </button>
  );
}

function LevelCard({
  level,
  state,
  children,
  footer,
}: {
  level: RouletteLevel;
  state: "done" | "current" | "missed";
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className={`level level--${state}`}>
      <a
        href={level.video}
        className="video"
        {...(state === "done" ? {} : { target: "_blank", rel: "noreferrer" })}
      >
        <img src={getThumbnailFromId(getYoutubeIdFromUrl(level.video))} alt="" loading="lazy" />
      </a>
      <div className="meta">
        <span className="rank-chip">#{level.rank}</span>
        <h2>{level.name}</h2>
        {children}
      </div>
      {footer}
    </div>
  );
}

function RoulettePage() {
  const [levels, setLevels] = useState<RouletteLevel[]>([]);
  const [progression, setProgression] = useState<number[]>([]);
  const [percentage, setPercentage] = useState("");
  const [givenUp, setGivenUp] = useState(false);
  const [showRemaining, setShowRemaining] = useState(false);
  const [useMainList, setUseMainList] = useState(true);
  const [useExtendedList, setUseExtendedList] = useState(true);
  const [toasts, setToasts] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);

  // Load progress saved in this browser.
  useEffect(() => {
    try {
      const saved = readSaved(localStorage.getItem(STORAGE_KEY));
      if (saved) {
        setLevels(saved.levels);
        setProgression(saved.progression);
      }
    } catch {
      // Unreadable saved progress is ignored.
    }
  }, []);

  const currentLevel = levels[progression.length];
  const currentPercentage = progression[progression.length - 1] ?? 0;
  const hasCompleted = currentPercentage >= 100 || progression.length === levels.length;
  const isActive = progression.length > 0 && !givenUp && !hasCompleted;

  const showToast = (message: string) => {
    setToasts((current) => [...current, message]);
    setTimeout(() => setToasts((current) => current.slice(1)), 3000);
  };

  const save = (next: SavedRoulette) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const onStart = () => {
    if (isActive) {
      showToast("Give up before starting a new roulette.");
      return;
    }
    if (!useMainList && !useExtendedList) {
      return;
    }

    const fullList = getList();
    if (fullList.some((entry) => !entry.level)) {
      showToast("List is currently broken. Wait until it's fixed to start a roulette.");
      return;
    }

    const mapped = fullList.flatMap((entry, i) =>
      entry.level
        ? [
            {
              rank: i + 1,
              id: entry.level.id,
              name: entry.level.name,
              video: entry.level.verification,
            },
          ]
        : [],
    );
    const pool: RouletteLevel[] = [];
    if (useMainList) pool.push(...mapped.slice(0, 75));
    if (useExtendedList) pool.push(...mapped.slice(75, 150));

    // Up to 100 random levels
    setLevels(shuffle(pool).slice(0, 100));
    setShowRemaining(false);
    setGivenUp(false);
    setProgression([]);
    setPercentage("");
  };

  const onDone = () => {
    if (!percentage) {
      return;
    }
    const value = Number(percentage);
    if (!value) {
      return;
    }
    if (value <= currentPercentage || value > 100) {
      showToast("Invalid percentage.");
      return;
    }

    const next = [...progression, value];
    setProgression(next);
    setPercentage("");
    save({ levels, progression: next });
  };

  const onGiveUp = () => {
    setGivenUp(true);
    localStorage.removeItem(STORAGE_KEY);
  };

  const onImport = () => {
    if (
      isActive &&
      !window.confirm("This will overwrite the currently running roulette. Continue?")
    ) {
      return;
    }
    fileInput.current?.click();
  };

  const onImportUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    try {
      if (file.type !== "application/json") {
        showToast("Invalid file.");
        return;
      }
      const roulette = readSaved(await file.text());
      if (!roulette) {
        showToast("Invalid file.");
        return;
      }
      setLevels(roulette.levels);
      setProgression(roulette.progression);
      save(roulette);
      setGivenUp(false);
      setShowRemaining(false);
      setPercentage("");
    } catch {
      showToast("Invalid file.");
    } finally {
      // Lets the same file be chosen again.
      input.value = "";
    }
  };

  const onExport = () => {
    const file = new Blob([JSON.stringify({ levels, progression })], {
      type: "application/json",
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "tsl_roulette";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const remaining = levels.slice(
    progression.length + 1,
    levels.length - currentPercentage + progression.length,
  );

  return (
    <main className="dl-page page-roulette">
      <div className="sidebar">
        <p className="type-label-md note">
          Shameless copy of the Extreme Demon Roulette by{" "}
          <a
            href="https://matcool.github.io/extreme-demon-roulette/"
            target="_blank"
            rel="noreferrer"
          >
            matcool
          </a>
          .
        </p>
        <form className="options" onSubmit={(event) => event.preventDefault()}>
          <div className="check">
            <input
              type="checkbox"
              id="main"
              checked={useMainList}
              onChange={(event) => setUseMainList(event.currentTarget.checked)}
            />
            <label htmlFor="main">Main List</label>
          </div>
          <div className="check">
            <input
              type="checkbox"
              id="extended"
              checked={useExtendedList}
              onChange={(event) => setUseExtendedList(event.currentTarget.checked)}
            />
            <label htmlFor="extended">Extended List</label>
          </div>
          <Btn onClick={onStart}>{levels.length === 0 ? "Start" : "Restart"}</Btn>
        </form>
        <p className="type-label-md note">The roulette saves automatically.</p>
        <form className="save" onSubmit={(event) => event.preventDefault()}>
          <p>Manual Load/Save</p>
          <div className="btns">
            <Btn onClick={onImport}>Import</Btn>
            <Btn disabled={!isActive} onClick={onExport}>
              Export
            </Btn>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".json"
            hidden
            aria-label="Roulette save file"
            onChange={(event) => void onImportUpload(event)}
          />
        </form>
      </div>
      <section className="levels-container">
        <div className="levels">
          {levels.length > 0 ? (
            <>
              <div className="progress">
                <div className="progress-head">
                  <span className="type-title-sm">
                    Level {Math.min(progression.length + 1, levels.length)} of {levels.length}
                  </span>
                  <span className="type-title-sm">{currentPercentage}%</span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label="Roulette progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.min(currentPercentage, 100)}
                >
                  <div
                    className="progress-fill"
                    style={{ width: `${Math.min(currentPercentage, 100)}%` }}
                  />
                </div>
              </div>
              {levels.slice(0, progression.length).map((level, i) => (
                <LevelCard key={`${level.rank}-${level.id}`} level={level} state="done">
                  <span className="status done">{progression[i]}%</span>
                </LevelCard>
              ))}
              {!hasCompleted && currentLevel ? (
                <LevelCard
                  level={currentLevel}
                  state="current"
                  footer={
                    givenUp ? null : (
                      <form className="actions" onSubmit={(event) => event.preventDefault()}>
                        <input
                          type="number"
                          value={percentage}
                          onChange={(event) => setPercentage(event.currentTarget.value)}
                          placeholder={`At least ${currentPercentage + 1}%`}
                          min={currentPercentage + 1}
                          max={100}
                          aria-label="Percentage reached"
                        />
                        <Btn onClick={onDone}>Done</Btn>
                        <Btn onClick={onGiveUp} className="btn--give-up">
                          Give Up
                        </Btn>
                      </form>
                    )
                  }
                >
                  <span className="status level-id">ID {currentLevel.id}</span>
                </LevelCard>
              ) : null}
              {givenUp || hasCompleted ? (
                <div className="results">
                  <h2>Results</h2>
                  <div className="result-tiles">
                    <div className="tile">
                      <span className="type-title-sm">Number of levels</span>
                      <strong>{progression.length}</strong>
                    </div>
                    <div className="tile">
                      <span className="type-title-sm">Highest percent</span>
                      <strong>{currentPercentage}%</strong>
                    </div>
                  </div>
                  {currentPercentage < 99 &&
                  !hasCompleted &&
                  !showRemaining &&
                  remaining.length > 0 ? (
                    <Btn onClick={() => setShowRemaining(true)}>Show remaining levels</Btn>
                  ) : null}
                </div>
              ) : null}
              {givenUp && showRemaining
                ? remaining.map((level, i) => (
                    <LevelCard key={`${level.rank}-${level.id}`} level={level} state="missed">
                      <span className="status missed">{currentPercentage + 2 + i}%</span>
                    </LevelCard>
                  ))
                : null}
            </>
          ) : (
            <div className="empty">
              <h2>Ready to spin?</h2>
              <p>
                Choose which lists to draw from and press Start. Each level asks for a higher
                percentage than the one before.
              </p>
            </div>
          )}
        </div>
      </section>
      <div className="toasts-container">
        <div className="toasts">
          {toasts.map((toast, i) => (
            <div key={`${toast}-${i}`} className="toast">
              <p>{toast}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
