import { Link } from "@tanstack/react-router";

import darkIcon from "@/assets/icons/dark.svg";
import discordIcon from "@/assets/icons/discord.svg";
import lightIcon from "@/assets/icons/light.svg";

import { ThemedIcon } from "./themed-icon";

const DISCORD_INVITE = "https://discord.gg/fwgBgHzDA7";
const SUBMISSION_FORM = "https://forms.gle/tSTNLisFecY2rVTp8";

function toggleDark() {
  const dark = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem("dark", JSON.stringify(dark));
}

const tabs = [
  { to: "/", label: "List" },
  { to: "/leaderboard", label: "Leaderboard" },
  { to: "/roulette", label: "Roulette" },
] as const;

export function SiteHeader() {
  return (
    <header className="dl-header">
      <div className="logo">
        <h2>RLDL</h2>
        <p>v2.0.0 beta</p>
      </div>
      <nav className="nav">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            className="nav__tab"
            activeOptions={{ exact: true }}
            activeProps={{ className: "nav__tab--active" }}
          >
            <span className="type-label-lg">{tab.label}</span>
          </Link>
        ))}
        <div className="nav__actions">
          <button type="button" className="nav__icon" onClick={toggleDark} aria-label="Toggle dark mode">
            <ThemedIcon light={darkIcon} dark={lightIcon} alt="" />
          </button>
          <a className="nav__icon" href={DISCORD_INVITE}>
            <img src={discordIcon} alt="Discord Logo" />
          </a>
          <a className="nav__cta type-label-lg" href={SUBMISSION_FORM} target="_blank" rel="noreferrer">
            Submit Record
          </a>
        </div>
      </nav>
    </header>
  );
}
