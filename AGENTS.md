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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The game engine lives in `src/game/ceu-aberto.ts` (ported single-file script, `@ts-nocheck`, drives the DOM by element id) and is started from `src/routes/index.tsx` via dynamic import in `useEffect`. Why: it is browser-only and must not run during SSR.
- Tunable control rules (flap stages, throttle lever mapping) live in `src/game/controls.ts` with tests in `src/test/controls.test.ts`. Why: keeps player-facing rules testable outside the engine.
- `three` is pinned to 0.128.0. Why: the engine was written for r128 lighting/colour behaviour; newer versions change the look.
- Aircraft specs, liveries and 3D model builders live in `src/game/aircraft.ts`; plane index 0 must stay the starter light aircraft. Why: the career starts with it and tests assert it.
- Career rules (job generation, pay, landing bonus, crash penalty, buying) live in `src/game/career.ts` with tests in `src/test/career.test.ts`; the engine only calls them. Why: money rules must be testable.
- Career progress is saved in localStorage key `ceu-career`. Why: no accounts in the app yet.
