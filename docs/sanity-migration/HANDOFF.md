# Handoff: Wagtail → Sanity migration (for the next agent)

Written 2026-11-27, when the session that did the migration was closed; updated 2026-12-04 for the
SEO work, structured data and the Site settings document (section 4). Read this first, then
[`morning-report.md`](morning-report.md) (current state, findings, the owner's runbook) and
[`../sanity-migration-plan.md`](../sanity-migration-plan.md) (decisions D1–D18, model, tests).

## 1. What this is

cjoshmartin.com is moving off a Django/Wagtail CMS (Dokku app `cjoshmartin-django`,
`backend.cjoshmartin.com`, media in the public GCS bucket `images-for-cms`) to Sanity. The Next.js
frontend (Vercel) is rewritten to read Sanity. The Wagtail backend and the bucket are retired after
the owner tests and approves.

## 2. Where it stands

**All the build work is done, pushed and verified. It is waiting on the owner.** Nothing is
running in the background.

- **Branch and PR.** `sanity-migration` is pushed to origin (last code commit `71bdf59`). **Draft
  PR #6**: <https://github.com/cjoshmartin/cjoshmartin-frontend/pull/6>. `main` is untouched.
  The working tree is clean except `docs/sanity-migration/HANDOFF.md.save`, an untracked file
  that is not the agents'; leave it alone.
- **Vercel.** The Preview is Ready for `65fe8d7` (which includes `71bdf59`), behind Vercel Authentication. The Preview env
  vars are scoped to the `sanity-migration` branch. Production env vars are **not** set yet.
- **Sanity.** Project `j3vdh6ti`, Free plan, two **public** datasets, `production` and `staging`,
  identical in content:
  - 97 documents: the 96 migrated content documents (76 published, 20 drafts) and the published
    Site settings document (`siteSettings`, not from Wagtail; see section 4);
  - 175 assets: 112 images (110 migrated, the default social image and the favicon), 29 MP4s, 29
    stripped video originals, 5 other files.
- **Validation.** `npm run migrate -- --steps validate` passes 13 of 13 on `staging` and on
  `production` (last run 2026-12-06). It expects the one `siteSettings` document, and in
  `production` the SEO title "Home page" that the owner published on Home and kept: it is listed
  in `migration/wagtail-to-sanity/src/owner-edits.ts` (see section 4).
- **History.** Both datasets were deleted and re-imported on 2026-11-26 (D18), so their public
  edit history starts at the import.
- **Studio.** <https://cjoshmartin.sanity.studio>, with workspaces `/production` and `/staging`.
  The code is in `studio/`. Deployed 2026-12-06 from `b15d0da`, with Site settings (including the
  favicon), the SEO preview and its best-practice warnings, and without the home page's
  testimonial order field.
- **Functions.** Four Sanity Functions are deployed: Blueprint stack `ST-jc4gwa3c4t`, configured in
  `studio/sanity.blueprint.ts`.
  - `testimonial-ascii-art`
  - `video-to-mp4`: converts every uploaded video to an H.264 MP4 and keeps the stripped original
  - `image-privacy` and `upload-privacy`: strip personal metadata from every upload and delete the
    unstripped upload once it is replaced
- **Mux.** Fully removed: 0 assets in the account. The token still authenticates; the owner
  revokes it.
- **Old site.** Still live and still served by Wagtail. **Content freeze: nobody edits Wagtail.**
- **Old bucket.** `images-for-cms` is still public. It still holds the unstripped originals, 11 of
  them with GPS, and grants `allAuthenticatedUsers` storage admin. The owner chose to fix this at
  teardown.

## 3. What happens next (owner-driven; the details are in `morning-report.md`, "Morning sequence")

The owner's steps, in order, are also a checklist in [`launch-checklist.md`](launch-checklist.md)
(2026-12-06), which links to the commands.

1. The owner runs the manual tests A–G on the Preview, while logged in to Vercel.
2. Production env vars, then the merge (the commands are in step 4 of the morning report). Agents
   may add the vars **only when the owner asks**.
3. The revalidation webhook (step 5).
4. Backups:
   - the owner runs `! gcloud auth login` as the `com-cjoshmartin` owner;
   - then `scripts/backup/setup-gcp.sh` (step 6);
   - the workflow only authenticates from `main`.
5. Teardown, **only after the owner's explicit go-ahead**, with the scripts in
   `scripts/decommission/` (step 7). Each one is a dry-run by default and needs `--execute`.
6. Revoke the Mux token (step 8).
7. Content the owner may want to fix in the Studio (none blocks the cutover; each is a warning in
   the document's validation list, counted on published documents in `production` on 2026-12-06):
   - 6 page titles are over 70 characters and 9 descriptions over 160;
   - 57 image alt texts in 27 documents look like file names ("IMG_3241", "Screenshot 2024-…",
     "simon-hero", the author photo's "000078110010 Large");
   - 9 link-preview images show less than 60% of the picture (portrait photos without a
     hotspot; the home page's is the author photo), and 6 are smaller than 1200x630.
8. Open owner decisions:
   - PDF/STL metadata (finding 25);
   - capture dates in file names (finding 26);
   - History API exposure for API-client uploads (finding 23);
   - the `images-for-cms` IAM grant, which can go now with
     `04-gcs-lockdown.sh --authenticated-users-only` (finding 1);
   - the unscrubbed private repo `cjoshmartin-com/backend.cjoshmartin.com` (finding 2);
   - the second leaked key for `fileuploads@` (finding 3);
   - optionally, rewriting the pushed history that still holds 14 full sha1s of deleted assets
     (finding 30). The owner has not asked for a force push.

## 4. Changes after the morning report was written

- **The two temporary permission rules have been removed** from
  `~/code/cjoshmartin.com/.claude/settings.local.json`:
  - `Bash(npx sanity@latest blueprints deploy *)`
  - `Bash(migration/wagtail-to-sanity/scripts/recreate-dataset.sh *)`

  Morning-report step 12 and finding 31 are therefore done.
- **SEO and Open Graph** (commits `9bd2643`, `8a84587`): every page builds its metadata with
  `pageMetadata` (`lib/seo.ts`): its own canonical URL, og:url, og:type, og:image with size and alt,
  og:locale, og:site_name and X card tags, plus article tags on blog posts and projects. Unlisted
  posts and projects, `/screen`, `/settings` and `/ascii` are noindex. The `seo` object gained an
  optional social image, a full-title length warning, grey placeholders showing the defaults, and
  a preview under its fields (Google, X, Facebook, LinkedIn, Pinterest, Slack, the tags, checks
  and debugger links).
- **JSON-LD structured data** (commit `c6cf7bf`, `lib/structuredData.ts`): the home page outputs a
  WebSite, a ProfilePage and the Person (the home page's author, never the email address); blog
  posts are BlogPostings and projects Articles. The SEO preview shows it in its Structured data
  tab.
- **Site settings** (commit `c6cf7bf`): a singleton (`_id: "siteSettings"`, **Site settings** in the
  Studio, under Home) is now the source of the site's name, description, default social image and
  section names, and of the titles and descriptions of the pages that are not documents (the blog
  and project lists, Start a Project, `/screen`, `/settings`, `/ascii`). Only the rules stay in
  code (`lib/seo-rules.ts`: URL, locale, length limits, routes, noindex pages).
  - Every page reads it through `sanity/lib/siteSettings.ts`; **the site does not render without
    it**, so any dataset the site reads must have it published.
  - It was created in both datasets on 2026-12-04 by `studio/scripts/seed-site-settings.ts`, with
    the text that was in code until then. The default image, until then hot-linked from Unsplash
    (photo `1488590528505-98d2b5aba04b`), was uploaded to both datasets; the owner approved it.
    The script never changes an existing document; edit it in the Studio.
  - A dataset recreate keeps it, because `recreate-dataset.sh` imports a full export. The
    migration's import never deletes it, because it only removes documents with migration ids.
  - Posts and projects without an author now credit the home page's author instead of a
    hard-coded name.
  - The schema contract has a `siteSettings` section, and its `seo` section is updated.
- **The site's location is Fishers, Indiana** (2026-12-04, at the owner's request): the site
  description and the five list and contact page descriptions in Site settings said "Chicago
  based" while the home page author's location said Fishers, Indiana. They were changed in both
  datasets, and the site description was shortened to 140 characters (it had been 158). The seed
  script holds the new text.
- **The production home page draft was discarded** on 2026-12-04, at the owner's request. It was
  identical to the published page and made the production validation fail its counts and
  convergence checks. See the note on Home drafts at the end of this section.
- **Every published testimonial shows on the home page, newest first** (at the owner's request).
  Wagtail made the owner add each new testimonial to the home page as well. Commit `c67bc5a` showed
  all of them, with an ordering list on the home page; the owner then asked for no ordering, with
  everything about testimonials coming from the testimonial documents (commit `d15a915`).
  - `TESTIMONIALS_QUERY` (`sanity/lib/queries.ts`) gives every published testimonial, newest first
    (`_createdAt`, then `_id`: the 9 migrated ones share one `_createdAt`, so Andy, `testimonial-9`,
    stays first and the old-vs-new comparison still matches). The home page fetches it on its own;
    `HOME_PAGE_QUERY` has no testimonials.
  - **`GET /api/testimonials`** (`app/api/testimonials/route.ts`, at the owner's request) serves the
    same list as JSON, `{"testimonials": [...]}`, in the shape the home page component gets
    (`TestimonialView`). Published only, never stega, CORS open (`*`); OPTIONS answers 204, other
    methods 405.
  - The home page's `testimonials` field is gone from the Studio schema, and the list (9
    references) was removed from `homePage` in both datasets on 2026-12-04 (the owner approved).
    The migration no longer produces it; validation's fieldParity checks that it is absent.
  - The import records (`state/imported-<dataset>.json`) were moved to the new `homePage`
    revisions with `updateRecordAfterPatch`, so the next import does not take the change for a
    Studio edit.
  - Projects keep their own `testimonials` list (the owner chose that).
  - Testimonials get the home page as their Presentation location.
  - Production had a new Home draft, identical to the published page and saved from the owner's
    account at 13:20 UTC. The owner had it discarded before the change.
- **The favicon is in Site settings** (commit `1a0556a`, 2026-12-05, at the owner's request). The site's
  `app/favicon.ico` was one 205x256 picture, which Google does not show because it is not square,
  and the SEO preview's Google card showed only the site name's first letter.
  - Site settings has a **Favicon** field. Every page links square PNGs built from it on the
    Sanity CDN, padded with transparent space (the owner chose padding over cropping), and
    `/favicon.ico` redirects to the 48 px one. `app/favicon.ico` is removed.
  - The picture was uploaded to both datasets by `studio/scripts/seed-favicon.ts`, as a PNG with
    no metadata, pixel-identical to the old icon. Validation passes 13 of 13 on both.
  - The Google card in the SEO preview shows the favicon (or Google's globe when there is none),
    and the checks warn when Site settings has none.
  - Google re-reads a favicon only when it recrawls the home page, which can take days to weeks
    after the new site is live. The owner can ask for it with Search Console's URL Inspection.
- **The caption is hidden on link-preview images** (commit `070babc`, 2026-12-05, at the owner's
  request): the SEO social image and the images in Site settings use `imageWithAlt`, whose caption
  the site never shows there.
- **The home page is titled with the site name** (commit `b540e9e`, 2026-12-05, at the owner's
  request): without an SEO title, its `<title>`, link previews and structured data use Site
  settings' site name instead of the document's title, "Home", which was the only text of its X,
  LinkedIn and Pinterest previews. The Studio's grey default and SEO preview follow it.
  - In production the owner then published the SEO title "Home page" on Home (2026-12-05, 08:41
    UTC), which replaces that default there; `staging` has none. On 2026-12-06 the owner decided to
    keep it: the home page's `<title>` is "Home page - Josh Martin's Website" (checked on the
    Preview), and its link previews say "Home page".
  - The validation accepts it as an owner's edit: `src/owner-edits.ts` in
    `migration/wagtail-to-sanity` names the dataset, the document, the field and its exact value.
    Convergence compares Home with the transformed document plus that edit, so any other change
    still fails, and so does clearing the title (then remove the entry). Field parity compares Home
    with Wagtail as the import wrote it. Both list the edit as explained. `production` passes 13 of
    13 again.
- **The home page's sections have their alternating colours again** (commit `5404a37`,
  2026-12-06): the JSON-LD `<script>` added in `c6cf7bf` was the first child of `.body`, whose
  sections are coloured with `:nth-child(odd/even)`, so each section had the other colour. It now
  sits outside `.body`.
- **The SEO checks are warnings in the Studio** (commit `b15d0da`, 2026-12-06, at the owner's
  request, deployed): each failed check of the SEO preview is a warning on the SEO field that
  fixes it, so it shows in the document's validation list. New checks: the same title or
  description as another published page, the site name in the title, a link-preview image of
  which less than 60% shows (without a hotspot), and alt text that looks like a file name (on
  every image's alt field too). Image warnings say where the image is set. Checked with
  `sanity documents validate` on both datasets: 160 warnings each, no errors; production's Home
  has three, all about the author photo, and none on its "Home page" title.
- **The Pinterest preview shows a pin's own page** for blog posts and projects (commit `3bcb8f5`,
  2026-12-05, at the owner's request): they have og:type article, so their pins are article Rich
  Pins, whose page also shows the description. X and LinkedIn show no description.
- **Home drafts identical to the published page** appeared three times in production (2026-12-04
  and 2026-12-05) and were discarded at the owner's request. Each makes production validation
  fail its counts and convergence checks until it is gone.
  - The 2026-12-05 one was an edit typed into the SEO image's caption and deleted again 20 seconds
    later: Sanity keeps a draft once a field is edited, even when the edit is undone. The
    revisions in the document history show it.
  - Opening Home without editing did not create one (checked four times). The cause of the
    earlier ones is unknown: their history is no longer returned.
  - To get rid of one in the Studio, use **Discard changes** in the document's menu.
- **The backend repo** (`~/code/cjoshmartin.com/cjoshmartin-backend`, branch `main`):
  - The "Export for Sanity" plugin commit `73ee567` is local and on Dokku, but **not** on its
    GitHub remote `origin` (`cjoshmartin-com/backend.cjoshmartin.com`, still at `bb72d58`).
  - **The owner said to leave it.**
  - It is included in the scrubbed archive copy at `~/cjoshmartin-migration/backend-archive/`,
    which `02-push-backend-archive.sh` publishes at teardown.

## 5. Where things are

| What | Where |
|---|---|
| Secrets (Sanity editor/viewer tokens, project id, privacy link key, Mux token) | `~/cjoshmartin-migration/secrets.env`, mode 600. Load with `set -a; . ~/cjoshmartin-migration/secrets.env; set +a`. **Never print or commit values.** |
| Wagtail export (the source of truth), local bucket mirror, migration state, privacy evidence | `~/cjoshmartin-migration/` (`wagtail-export.zip`, `gcs/`, `state/`, `privacy/`, `reports/`, `dataset-exports/`) |
| Migration pipeline | `migration/wagtail-to-sanity/` (`npm run migrate -- --dataset <ds> [--confirm-production] --steps <…>`, `npm run recreate -- <cmd>`) |
| Old-vs-new parity tooling | `migration/verify/` |
| Studio, schema, Functions | `studio/` (schema contract: `docs/sanity-migration/schema-contract.md`) |
| SEO, structured data, Site settings | Site: `lib/seo-rules.ts`, `lib/seo.ts`, `lib/structuredData.ts`, `sanity/lib/siteSettings.ts`. Studio copies, checked by tests against the site's: `studio/lib/seo-defaults.ts`, `studio/lib/structured-data.ts`. Preview: `studio/components/SeoPreview.tsx`. Seed: `studio/scripts/seed-site-settings.ts` |
| Backups (weekly GitHub Action, GCS) | `scripts/backup/`, `.github/workflows/sanity-backup.yml` |
| Teardown | `scripts/decommission/` (with its README) |
| Package reports and evidence | `docs/sanity-migration/reports/` |

## 6. How to work in this setup (things that cost time before)

- **Frontend repo rules** (`CLAUDE.md` / `AGENTS.md`):
  - No `Co-Authored-By` or any AI attribution in commits or PR text.
  - Keep existing comments.
  - Read `node_modules/next/dist/docs/` before writing Next.js code. This is Next 16; `proxy.ts`
    replaces middleware.
- **The Sanity MCP server is logged in as a different account** (`josh@loopcamera.store`). Do not
  use its write or content tools; its docs tools are fine. Use the Sanity CLI instead, which is
  logged in as the owner `contact@cjoshmartin.com`, together with the tokens in `secrets.env`.
- **The permission system refuses destructive operations**, for example:
  - removing Functions or deleting a dataset;
  - `ssh dokku@…`;
  - `git gc`, `reflog expire` and some `rm -rf`.

  Do not work around it. Either the owner runs the command with `!`, or the owner adds a narrow
  allow rule, which you remove afterwards.
- **Blueprint deploys must run** from `studio/` with
  `npm_config_platform=linux npm_config_arch=arm64` set. The Function runtime is linux/arm64 with a
  bundled static ffmpeg.
  - Removing and redeploying the Functions drops their env var `PRIVACY_LINK_KEY`. Set it again on
    `video-to-mp4`, `image-privacy` and `upload-privacy` with
    `npx sanity@latest functions env add <fn> PRIVACY_LINK_KEY "$PRIVACY_LINK_KEY" --stack ST-jc4gwa3c4t`.
  - Never let a Function see a bulk import: remove the Functions first (see `dataset-recreate.md`).
- **The datasets are public.** The History API and the Listen API answer anonymously. Anything
  committed to this **public** repo must not contain:
  - secrets;
  - coordinates;
  - full ids or sha1s of deleted assets (use 8-hex prefixes);
  - the text of unpublished drafts.

  The local inventories in `~/cjoshmartin-migration/` hold the full ids; keep them local.
- **The GitHub repo moved** to `cjoshmartin/cjoshmartin-frontend` (id 737918690). The local
  `origin` URL still says `cjoshmartin-com/...`, and GitHub redirects it.
- **The Vercel Preview is behind Vercel Authentication.** No bypass secret exists; do not create
  one without the owner.
- **Workflow scripts from an earlier session** cannot be reloaded by `scriptPath` after a resume.
  Pass the script inline.
- **Scratchpad directories under `/private/tmp`** do not survive. Durable working data belongs in
  `~/cjoshmartin-migration/`.
- **Playwright's bundled Chromium cannot decode H.264.** Use `channel: 'chrome'` or WebKit for
  video checks.
- **`getCliClient({dataset})` ignores `dataset`** in a `sanity exec` script and uses the CLI
  config's dataset, `production`. Set it with `.withConfig({dataset})` and check
  `client.config().dataset` before writing (the seed script does).
- **Every image upload goes through `uploadAsset`** (`studio/functions/privacy/upload.ts`), so no
  personal metadata is extracted. A Studio test scans the repository and fails on any other upload.
- **The migration CLI needs `--confirm-production` for every production run**, even the read-only
  `validate` step.
- **The hosted Studio redirects to the Sanity dashboard sign-in**, so its page cannot be read
  anonymously. To check a deploy, fetch a file of the build by name:
  `https://cjoshmartin.sanity.studio/static/<file>.js`, with the name from `studio/dist/static/`.
- **Anonymous queries do not see drafts** (the API's default perspective is `published`). Count
  drafts with the CLI or a token.

## 7. Rollback

- **Before teardown step 4** (the Dokku destroy): Vercel Instant Rollback, or revert the merge. The
  old frontend reads Wagtail again at once.
- **After it:** restore the archived Postgres dump into a new Dokku app and re-point DNS (slow).
