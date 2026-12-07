# platform (SkillHiive/skillhiive)

The web and mobile side of Stager: the Floor (feed, posts, rooms, profiles) plus the parts of the workspace that live on the web (Today, Focus, Projects, work time from Cue). Deployed by Vercel from `main` to www.skillhiive.com today; moving to `app.skillhiive.com` with a separate site on the apex (see `../docs/platform-restructure.md`).

The global rules in `../CLAUDE.md` and `../docs/brief.md` apply here. The name is SkillHiive, two i's.

## Layout

pnpm 9.15.0 workspace with turbo.

- `apps/web`: the web app. React 19, Vite 7, react-router 7, Tailwind 4 plus inline styles from `useTokens()` (`@/theme`), Supabase JS, LiveKit components, framer-motion, @headlessui/react. Tests with Vitest and Testing Library.
- `apps/mobile`: Expo and React Native app.
- `apps/web/supabase/migrations`: the database schema, RLS and RPCs for the whole platform. The owner applies them by hand as `supabase_admin` on the self-hosted Supabase. Never apply one yourself.
- `apps/web/supabase/functions`: edge functions `cue-sync` (Cue's sync API, reached at `/api/cue/*` through `apps/web/vercel.json`) and `time-tracker-sync`. Bundle with `pnpm --dir apps/web bundle:functions`.
- `packages/brand` (tokens, `@skillhiive/brand`), `ui`, `client`, `contracts`, `core`, `i18n`, `native`.
- `plans/UI_FEEL_AUDIT.md`: the current UI feel plan. The other `plans/*.md` files (IMPLEMENTATION, PHILOSOPHY, VERIFICATION per repo) date from Nov 3 and are superseded by `../docs/`.

## Commands

From the repo root:

- `pnpm install`
- `pnpm --dir apps/web exec tsc -b` (typecheck)
- `pnpm --dir apps/web test` (Vitest, about 226 tests)
- `pnpm --dir apps/web lint` (baseline: 0 errors, 17 warnings; do not add warnings)
- `pnpm --dir apps/web build`
- `pnpm --dir apps/web exec vite --port 5198` for a local preview

Run typecheck, tests, lint and build before calling any change done.

## How the web app is built

- **Feel kit** in `apps/web/src/index.css`: `--ease-ui`, the `--dur-*` durations, and the classes `ui-press`, `ui-lift`, `ui-rise`, `ui-pop`, `ui-page`, `ui-skeleton`. Animations use `fill-mode: backwards` so finished elements never trap fixed overlays. Everything respects reduced motion. Use these, do not invent new motion.
- **Shared components**: `BackLink`, `Segmented` (the nav's sliding pill as a radio group), `States` (`Skeleton`, `SkeletonRows`, `EmptyState`), `ErrorState`, `ToastProvider` and `useToast`, `ConfirmProvider` and `useConfirm`.
- **Routing**: all routes in `components/Layout.tsx`. Posts opened from the feed render as a sheet over a background location (`lib/postSheet.ts`); a direct link renders the full page (`pages/Post.tsx`).
- **Focus**: `components/focus/FocusSessionProvider.tsx`, timer maths in `lib/focusClock.ts`.
- **Privacy model (D110, G3)**: projects from Cue are private by default. `today_projects.is_public` and `project_coding_time.is_public`, switched together by `set_project_visibility`. Public readers never see private projects.
- **Design rule from the owner**: the less text needed to explain something, the better. Show state, do not explain it.

## Known conflicts with the brief (fix when you are there)

Streaks and count-ups on profiles, the `skillhive` brand tokens (keep the yellow `#fffd01`, rename to `skillhiive`; green is a state colour only, G7 as corrected 2026-11-22), dashes in UI strings, and "SkillHive" misspellings. Ally presence in the feed was removed in PR #10. Details and order in `../status/platform.md`.

## Licence

`AGPL-3.0-only` (root `LICENSE`, `apps/web`, `apps/mobile`, `packages/core`, `ui`, `i18n`, `native`). `Apache-2.0` for `packages/brand`, `client` and `contracts`, each with its own `LICENSE`. A new package that other projects embed is Apache 2.0; everything else is AGPL (G10).
