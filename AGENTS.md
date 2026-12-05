<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Level content is file-based: `src/data/_list.json` sets the list order, `src/data/_editors.json` the staff, and each level is `src/data/<name>.json`; `src/lib/content.ts` is the only reader. Why: keeps the original "add a JSON file" workflow and needs no database.
- Scoring lives only in `src/lib/score.ts` and is covered by `src/test/score.test.ts`; change both together. Why: list and leaderboard must agree on points.
- Page styles are the original site's class names, defined in the `@layer components` block of `src/styles.css`, with colors as tokens in `:root`/`.dark`. Why: the look was migrated as-is; scope new element rules under `.dl-page` / `.dl-header` so shadcn components stay unaffected.
- Dark mode is the `dark` class on `<html>`, saved under the `dark` browser-storage key and applied by an inline head script; icons swap with `dark:` utilities, not React state. Why: avoids a flash and hydration mismatches.
- The roulette keeps its progress in browser storage under `roulette`, same shape as the original export file. Why: existing saves and exported files keep working.
- Per-level info (such as `difficulty`: `Auto|Easy|Normal|Hard|Harder|Insane|Easy/Medium/Hard/Insane/Extreme Demon`) is a plain, human-readable line in the level's JSON file, parsed in `src/lib/content.ts`; add new per-level info the same way so it can be edited by hand; the face images are CDN pointers in `src/assets/difficulties/`. Why: difficulty belongs to the level, while the "top N" highlight is derived from list position (`TOP_COUNT` in `src/routes/list.tsx`).
- Both leaderboards (players and creators) and each level's Average Skill Level come from one pass in `buildLeaderboard` (`src/lib/content.ts`); the board shown is the `?board=creators` URL param on `/leaderboard`. Why: every ranking stays derived from the level files, with no second data source.
- List rows and the search bar share the `.pick-panel` > `.pick-search` + `.pick-scroll` structure: only `.pick-scroll` scrolls. Why: a sticky search bar inside the scrolling area let rows show around it.
- A deselected level sets `is-browsing` on the list page, which animates the grid columns; `CLOSE_MS` in `src/routes/list.tsx` must match that CSS transition. Why: the detail panel (and its video) is unmounted only after it has slid away.
- Level tags are the `tags` line in a level file, one comma-separated string (`"tags": "High CPS, XL+, Featured"`); the known tags, the three colored ones (`SPECIAL_TAGS`) and `parseTags` live in `src/lib/content.ts`, and unknown tags are shown as written. Why: the owner adds tags by hand, so a new tag must work without a code change.
- `/` is the home page (`src/routes/index.tsx`) and the list lives at `/list`; `SiteHeader` renders nothing on `/`. Other pages open a level with `/list?level=<file name>` and a person with `/leaderboard?user=<name>` (plus `board=creators`). Why: the site opens on Home, which has its own navigation buttons.
- The list search box matches level names only; tags filter through the "Add tags" picker and live in `?tags=A,B` (a level must have all of them, `levelHasTags`). Why: the owner asked for tags to be picked, not typed.
- Each tag's symbol is set in `src/components/tag-icon.tsx`; a tag missing there gets the generic tag symbol. Why: hand-typed new tags must still render.
- `enjoyment` is a level-file line read by `parseEnjoyment`; a bare number is shown out of `ENJOYMENT_SCALE`, empty shows "Unrecorded". Why: the owner fills ratings in by hand.
- Home content is derived in `src/lib/content.ts` (`getFeaturedLevels`, `getRuns`); anything shuffled is shuffled in an effect after mount. Why: random order during server rendering breaks hydration.
