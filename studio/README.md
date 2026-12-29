# cjoshmartin.com Studio

Standalone Sanity Studio for cjoshmartin.com. Project `j3vdh6ti`, hosted at
<https://cjoshmartin.sanity.studio> (opens through the Sanity Dashboard; auto-updates off, see
[Updating Sanity](#updating-sanity)).

It has its own `package.json` and is not part of the Next.js build. The content model is
documented in [`docs/sanity-migration/schema-contract.md`](../docs/sanity-migration/schema-contract.md).

## Workspaces

| Workspace | URL path | Dataset |
|---|---|---|
| Production (live site) | `/production` | `production` |
| Staging (test copy) | `/staging` | `staging` |

Both share the same schema, structure and plugins. Switch with the menu next to the Studio title.

## Scripts

Run from this folder after `npm install`.

| Script | What it does |
|---|---|
| `npm run dev` | Local Studio at <http://localhost:3333>. Set `SANITY_STUDIO_PREVIEW_URL=http://localhost:3000` to point the Presentation tool at a local Next.js app (default: <https://cjoshmartin.com>). |
| `npm run build` | Builds to `dist/` and refreshes `schema.json`. |
| `npm run deploy` | Builds and deploys the hosted Studio and both workspace schemas. Merging to `main` does this for you (see Deploying). |
| `npm run schema:extract` | Writes `schema.json` (the input for TypeGen). |
| `npm run schema:validate` | Validates the schema definitions of both workspaces. |
| `npm run schema:deploy` | Deploys the schema of both workspaces to the Content Lake. |
| `npm run typegen` | Extracts the schema, then scans `../app`, `../components`, `../lib` and `../sanity` for `defineQuery` queries and writes `../sanity.types.ts`. |
| `npm run validate` / `npm run validate:staging` | Validates every document in `production` / `staging` and fails on errors (warnings such as missing alt text are not failures). |
| `npm run typecheck`, `npm run lint` | TypeScript and ESLint for the Studio code. `functions/testimonial-ascii-art/` is its own package with its own checks; `functions/video-to-mp4/settings.ts` is type-checked here through the tests that import it. |
| `npm test` | Unit tests in `test/`: the MP4 settings (`functions/video-to-mp4/settings.ts`) and the video block's conversion status helpers. No network, no ffmpeg. |
| `npm run test:ffmpeg` | Runs the MP4 settings through a real ffmpeg on small generated videos and checks the output with ffprobe. Needs `ffmpeg` (with libx264) and `ffprobe` on `PATH`, or `FFMPEG_PATH` / `FFPROBE_PATH`; fails if they are missing. |

## Layout

- `sanity.config.ts`: the two workspaces, plugins (Structure, Presentation, Vision, code input),
  the home page singleton and document actions.
- `sanity.cli.ts`: project, hosted Studio, schema extraction and TypeGen settings.
- `schemaTypes/`: `documents/`, `objects/` and `shared/` field helpers. `schemaTypes/index.ts`
  exports `schemaTypes` and the option constants.
- `theme/`: the Studio's look: colors, theme, global CSS and fonts (see [Look](#look)).
- `structure/`: the desk structure. `presentation/`: routes for the Presentation tool.
  - The sidebar has three groups: Developer content, Maker content and Shared
    (`structure/index.ts`, group titles in `structure/groups.ts`).
  - Every document list is one component, `components/lists/ContentList.tsx`. Each list's title,
    sort orders and template are in `lib/content-lists.ts`. The browser remembers the sort you
    pick per list.
  - Blog posts, projects and services have a template per audience (`structure/templates.ts`),
    so `+` on a Maker list starts a Maker document. `lib/audience-index.ts` makes search open a
    document in the list of its own audience.
- `components/navbar/`: the top bar (`studio.components.navbar`) and the white staging bar under
  it in staging. What the bar shows at each width, the "+ Create" entries and the staging bar's
  text are plain data in `lib/navbar.ts`. If the bar crashes, Sanity's own bar takes its place.
  - Under 1200px the tools, workspaces and account entries move into a drawer behind the menu
    button. Under 900px search and "+ Create" open full screen (a dialog for "+ Create" on
    tablets).
  - The bar keeps Sanity's own parts where it can: the tool menu (it hides Schedules until
    scheduled publishing is on), search, the perspective menu and the Tasks button.
- `functions/` and `sanity.blueprint.ts`: the testimonial ASCII art Sanity Function.
  `functions/video-to-mp4/settings.ts` holds the MP4 conversion settings (`SETTINGS_VERSION`,
  `buildFfmpegArgs`) that every video converter uses.
- `test/`: tests for the MP4 settings and the video block helpers (`npm test`, `npm run test:ffmpeg`).
- `migrations/`: content migrations, run on merge ([`migrations/README.md`](migrations/README.md)).
- `lib/deploy-plan.ts` and `scripts/deploy-plan.ts`: what the Sanity deploy workflow does for a merge.

## Deploying

The Sanity deploy workflow (`.github/workflows/sanity-deploy.yml`) deploys after every merge to
`main` that changes this folder (or the site's testimonial card, pixel icons or fonts, which the Studio also uses), and
only what the merge needs (`lib/deploy-plan.ts`):

| What changed | What runs |
|---|---|
| `functions/` or `sanity.blueprint.ts` | `npm ci` in each Function's folder (the bundler needs its own dependencies), then `blueprints deploy`, both with `npm_config_platform=linux npm_config_arch=arm64` and `npm_config_legacy_peer_deps=true` (the Functions' lockfiles have no peer dependencies), then a check that the bundled ffmpeg binaries (video-to-mp4, upload-privacy, video-poster) are linux/arm64 |
| A migration added to `migrations/` | The migration on `staging`, a backup of `production`, then the migration on `production` ([`migrations/README.md`](migrations/README.md)) |
| Anything in this folder | `sanity deploy` (the hosted Studio and both workspace schemas), last |

It compares with the last successful run on `main`, so a failed run's work is done again by the
next one. Pull requests run only the checks (lint, typecheck, tests, schema validation, build).
**Actions → Sanity deploy → Run workflow** on `main` deploys the Studio, the Functions or given
migrations by hand.

It uses three robot tokens, kept in the GitHub environment `sanity-deploy`, which only `main` can
use: `SANITY_STUDIO_DEPLOY_TOKEN` (Deploy Studio role), `SANITY_FUNCTIONS_DEPLOY_TOKEN`
(Blueprints Deployer, from `blueprints mint-deploy-token`) and `SANITY_MIGRATIONS_TOKEN` (Editor).

## Look

The Studio follows the site's design system: black, IBM Plex Mono, square corners, pixel icons, and
one accent per workspace (production mint, staging white). It has no light look: both of Sanity's
color schemes get the same colors.

- `theme/tokens.ts`: the colors, copied from `../components/design-system/tokens.css`. A test fails
  when the two differ.
- `theme/theme.ts`: the theme of each workspace, for the parts built with Sanity UI 4.
- `theme/css.ts`: global CSS for the parts built with Sanity UI 5 (`ui5` in `node_modules`), which
  take no theme.
- `components/StudioIcon.tsx`: `studioIcon('rss')` turns a pixel icon into a Sanity icon. Draw new
  icons with [`docs/design-system/pixel-icons.md`](../docs/design-system/pixel-icons.md).

## Updating Sanity

Auto-updates are off, and `sanity`, `@sanity/vision`, `@sanity/ui` and `@sanity/code-input` have
exact versions, because the look builds on Sanity internals. To update:

1. On a branch, run `npm install --save-exact sanity@<version> @sanity/vision@<version>` here. Set
   `@sanity/ui` to the version the new `sanity` asks for (`npm view sanity@<version> dependencies`).
2. Run all checks. `test/theme.test.ts` fails when Sanity renames a color, font or corner variable.
   `test/navbar.test.ts` fails when Sanity renames its search panel, which the top bar moves under
   the search box.
3. Run `npm run dev` and click through the Studio in both workspaces, on a laptop and at phone size:
   the top bar, a list, an editor, a dialog, Presentation and Vision.
4. Open a pull request. Merging it deploys the new version.

Do this at least every few months: security fixes also wait for it.

## Notes

- Videos are Sanity file assets. A video block's **Video file** accepts any `video/*` upload. The
  video-to-mp4 Sanity Function (in `functions/video-to-mp4/`) converts the upload to MP4 (H.264,
  longest side at most 1920 px) with the settings in `functions/video-to-mp4/settings.ts`; then
  **Video file** holds the MP4 and the upload is kept, read-only, under **Original upload**. The
  block's preview shows the conversion status ("Converting to MP4...", "Ready" or
  "Conversion failed: ...").
- The Presentation tool accepts the live site, `http://localhost:*` and this project's Vercel
  preview deployments (`https://cjoshmartin-frontend-*-josh-martins-projects-0186b4e9.vercel.app`).
  The same origins (localhost:3000 and 3333 included) are CORS origins with credentials.
