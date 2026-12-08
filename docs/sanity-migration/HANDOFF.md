# Handoff: Wagtail → Sanity migration (for the next agent)

Written 2026-11-27, when the session that did the migration was closed; updated 2026-12-04 for the
SEO work, structured data and the Site settings document (section 4), and 2026-12-08 for the launch,
the domain, the revalidation webhook and the backups (sections 2–6). Read this first, then
[`morning-report.md`](morning-report.md) (current state, findings, the owner's runbook) and
[`../sanity-migration-plan.md`](../sanity-migration-plan.md) (decisions D1–D18, model, tests).

## 1. What this is

cjoshmartin.com is moving off a Django/Wagtail CMS (Dokku app `cjoshmartin-django`,
`backend.cjoshmartin.com`, media in the public GCS bucket `images-for-cms`) to Sanity. The Next.js
frontend (Vercel) is rewritten to read Sanity. The Wagtail backend and the bucket are retired after
the owner tests and approves.

## 2. Where it stands

**The new site is live at <https://cjoshmartin.com>, served from Sanity.** The backups run. What
is left is the owner's (section 3). Nothing is running in the background.

- **Branch and PRs.**
  - [PR #6](https://github.com/cjoshmartin/cjoshmartin-frontend/pull/6) (the migration, branch
    `sanity-migration`) was merged on 2026-12-06 at 14:35 UTC as `4414996`.
  - [PR #7](https://github.com/cjoshmartin/cjoshmartin-frontend/pull/7) (three backup fixes, see
    section 4) was merged at 15:09 UTC as `3d0c468`.
  - On 2026-12-08: [PR #8](https://github.com/cjoshmartin/cjoshmartin-frontend/pull/8) (the
    launch, the webhook and the backups) as `b1598fa`,
    [PR #9](https://github.com/cjoshmartin/cjoshmartin-frontend/pull/9) (no checks on the content)
    as `86c4cd0`, and [PR #11](https://github.com/cjoshmartin/cjoshmartin-frontend/pull/11) (the
    launch checklist's close-out) as `a80ade7`. PR #10 was closed unmerged, because #11 included
    its commit.
  - Work happens on branches off `main`, through PRs. `docs/sanity-migration/HANDOFF.md.save` is
    an untracked file that is not the agents'; leave it alone.
- **Vercel.** Production deploys from `main`. The Production env vars are set, including
  `SANITY_REVALIDATE_SECRET` (section 4). `API_URL` was removed from Production and Preview on
  2026-12-08; nothing read it. Preview has the four Sanity variables for every branch since
  2026-12-08 (finding 17, section 4), so pull-request previews build again.
- **Domain.** `cjoshmartin.com` serves the site. `www.cjoshmartin.com` and `http://` answer 308 to
  `https://cjoshmartin.com`, keeping the path and query (since 2026-12-06, section 4).
- **Sanity.** Project `j3vdh6ti`, Free plan, two **public** datasets, `production` and `staging`:
  - 97 documents: the 96 migrated content documents (76 published, 20 drafts) and the published
    Site settings document (`siteSettings`, not from Wagtail; see section 4);
  - 175 assets: 112 images (110 migrated, the default social image and the favicon), 29 MP4s, 29
    stripped video originals, 5 other files.
  - `staging` is the restore of `production`'s backup of 2026-12-06 15:09 UTC (backup test 35),
    so it has the owner's edits up to then. The owner has edited `production` since.
- **The migration is finished** (2026-12-08, the owner's decision). The content in both datasets
  changes freely, and **no test or check may depend on it**. The migration validation (`npm run
  migrate -- --steps validate`), which compares the datasets with the Wagtail export, is retired:
  it only held right after an import, and fails on any edit. Its last run (2026-12-08 04:45 UTC)
  passed 13 of 13 on `staging` and 12 of 13 on `production`, where the owner's first edits had
  begun. `migration/wagtail-to-sanity/src/owner-edits.ts` is no longer kept up to date. The
  teardown scripts check the live site only for references to the old backend and bucket
  (section 4).
- **Backups.** "Sanity backup" (`.github/workflows/sanity-backup.yml`) backs up `production` to
  `gs://cjoshmartin-sanity-backups` every Sunday at 09:00 UTC, and either dataset on demand.
  Manual tests 32–36 pass (2026-12-06; section 4).
- **Revalidation webhook.** "Revalidate cjoshmartin.com" in Sanity calls
  <https://cjoshmartin.com/api/revalidate> on every published change in `production`. Its first
  real delivery, for the owner's edit at 04:38:28 UTC on 2026-12-08, got 200 a second later, and
  the live site showed the change.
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
- **Mux.** Fully removed: 0 assets in the account. The owner revoked the token on 2026-12-08 (the
  API now answers 401), and its lines are gone from `secrets.env`.
- **Old site.** Gone. By 2026-12-08 the Dokku server (`159.203.93.178`) answered nothing, and the
  owner confirmed it was destroyed, so there is no final Postgres dump. The owner deleted the
  `backend` DNS record the same day. The scrubbed backend code is in the
  private, archived repo `cjoshmartin-com/cjoshmartin-backend-archive`. The old private repo
  `cjoshmartin-com/backend.cjoshmartin.com` (unscrubbed history) is archived.
- **Old bucket.** `images-for-cms` has been private since 2026-12-08 (teardown step 6): no public
  grants, public access prevention enforced, and an anonymous request gets 403. It still holds the
  unstripped originals, now readable only inside the project. Both user-managed service-account
  keys (`file-upload-2024@` and `fileuploads@`) are deleted (findings 1 and 3).

## 3. What happens next (owner-driven; the details are in `morning-report.md`, "Morning sequence")

The owner's steps, in order, are also a checklist in [`launch-checklist.md`](launch-checklist.md)
(2026-12-06), which links to the commands.

The production env vars, the merge (step 4 of the morning report), the revalidation webhook (step
5), the backups (step 6), the teardown (step 7), the content fixes, the open decisions, the local
clean-up and the Mux token are done; see section 4. What is left is the owner's:

The manual tests A–I (1–41) are ticked in the PR #6 description (2026-12-08). D10 (the Dokku app
is destroyed) cannot be checked, because the server no longer answers.

1. Search Console: [#12](https://github.com/cjoshmartin/cjoshmartin-frontend/issues/12).
2. Optional: new preview images for the 13 pages that have none of their own and for the 6 whose
   image is smaller than 1200×630 (the Studio warns on each).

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
- **The site went live** on 2026-12-06: the owner merged PR #6 at 14:35 UTC. All 24 sitemap URLs
  answer 200 on <https://cjoshmartin.com>, and a missing page 404.
- **The apex domain is canonical** (2026-12-06, at the owner's request). Vercel redirected
  `cjoshmartin.com` to `www.cjoshmartin.com`, while the canonical URLs, the sitemap and og:url all
  say `https://cjoshmartin.com`. In the Vercel project's domain settings (`vercel api`,
  `PATCH /v9/projects/<id>/domains/<domain>`), the apex's redirect was removed first, then `www`
  was set to redirect to the apex with 308. Checked: the apex answers 200; `www` and `http://`
  answer 308 to it, keeping the path and query.
- **The revalidation webhook** (2026-12-06, at the owner's request; morning report step 5):
  - The secret was made with `openssl rand -hex 32`. It is in `secrets.env` as
    `SANITY_REVALIDATE_SECRET` and in Vercel Production as a sensitive variable. Production was
    redeployed to read it.
  - The webhook "Revalidate cjoshmartin.com" was created through Sanity's webhooks API with the
    CLI's owner login. It sends POST to <https://cjoshmartin.com/api/revalidate> on create, update
    and delete in `production`, with projection `{_id, _type}`, API version `v2026-11-01`, drafts
    and versions off, and the secret.
  - Checked: an unsigned request gets 401, a signed one 200
    (`{"revalidated":"sanity-content",…}`), and the first real delivery 200 (section 2).
    `npx sanity hook logs "Revalidate cjoshmartin.com"`, from `studio/`, lists the deliveries.
- **The backups are set up** (2026-12-06, morning report step 6):
  - After the owner's `gcloud auth login` and go-ahead, `setup-gcp.sh` made the bucket
    `gs://cjoshmartin-sanity-backups` (project `com-cjoshmartin`, us-central1, Standard, uniform
    access, public access prevention enforced), the service account `sanity-backup` (object
    creator and viewer on the bucket only), and the Workload Identity pool `github-actions` with
    the provider `cjoshmartin-frontend` (this repository, its id and `refs/heads/main` only). The
    GitHub variables and the `SANITY_BACKUP_TOKEN` secret are set.
  - PR #7 fixed three things the first runs found:
    - `setup-gcp.sh` stopped at its bucket role check, because gcloud 584's
      `buckets get-iam-policy` takes no `--filter`. It now reads the policy as JSON.
    - `npm ci` failed in Actions with "Missing: @types/react … from lock file". The lock file was
      written with `legacy-peer-deps=true` from the owner's `~/.npmrc`, which the runner does not
      have. `scripts/backup/.npmrc` now sets it.
    - A restore test failed only in Actions, where the scripts write errors as `::error::` lines
      on stdout. The tests that start `restore.mjs` now remove `GITHUB_ACTIONS`.
  - Manual tests 32–36 pass:
    - 32: run `47665160754` made snapshot `20261206T150937Z` of `production`: 288 documents and
      175 asset files, 466 MiB.
    - 33: run `47665349477` reported "No changes since snapshot 20261206T150937Z; nothing written".
    - 34, on `staging`: after a baseline (`20261206T151215Z`), a test draft page was added to
      `staging`. Run `47665709297` made snapshot `20261206T151455Z`: exactly 3 new objects (181 to
      184), no asset stored again.
    - 35: `restore.mjs --latest --from-dataset production --dataset staging --exact --verify`, at
      21:44 UTC. The verification found 0 missing, 0 changed, 0 extra. `--exact` deleted only the
      test draft. The counts match `production`: 77 published documents with the same counts per
      type, 20 drafts, 112 image and 63 file assets. Of the Functions, `testimonial-ascii-art`
      wrote the same art back to 3 testimonials and `upload-privacy` logged "nothing to do" (the
      backups README now says so). The restore also copied the 4 `sanity.previewUrlSecret` drafts
      (Presentation's preview secrets, not readable anonymously).
    - 36: public access prevention is enforced, there is no `allUsers` or
      `allAuthenticatedUsers` grant, and an anonymous listing gets 401.
  - There is no application-default login on this Mac, so test 35 restored from a copy of the
    bucket (`gcloud storage rsync`, then `--source local --local-dir`). The copy was deleted
    afterwards.
- **`staging` keeps the "Home page" SEO title** (2026-12-08, the owner's decision): the restore in
  test 35 copied it from `production`, and `src/owner-edits.ts` now lists it for `staging` too, with
  the time the restore wrote it. `staging` passes 13 of 13 again.
- **Nothing depends on the content any more** (2026-12-08, the owner's decision: the migration is
  finished and everything is subject to change).
  - The migration validation is retired (section 2).
  - `04-gcs-lockdown.sh` no longer checks that every Wagtail video original is in `production`.
    Every video has been a file asset in Sanity since 2026-11-26, so none can depend on the old
    bucket.
  - The teardown's site check (`decom_site_cut_over` in `scripts/decommission/lib.sh`, used by
    `03`, `04` and `05`) no longer requires a `cdn.sanity.io` link on `/`, `/blog` and
    `/projects`. It fails only when a page does not load or still references the old backend or
    `images-for-cms`.
  - The automated tests (site, Studio, Functions, migration, backups, teardown) all run on
    fixtures or local fakes, never on the datasets.
- **Close-out of the launch checklist** (2026-12-08, with the owner's go-ahead for each step).
  - **Teardown** (`scripts/decommission/README.md`, "The run of 2026-12-08"). The Dokku server
    no longer answered, so the export and destroy steps could not run. `01` gained
    `--without-pg-dump` (and `05` the same flag for test 41), and archived the Wagtail export,
    `dumpdata.json` and the GCS file list to `gs://cjoshmartin-sanity-backups/archive/2026-12-08/`.
    `02` published and archived the scrubbed backend repo. `04 --include-legacy-sa` made
    `images-for-cms` private and deleted both user-managed keys. After the owner deleted the
    `backend` DNS record, `05-verify.sh` passes every row except D10, which needs SSH to a server
    that is gone.
    The teardown tests pass (95).
  - **Content fixes** in `production`, approved by the owner: 6 SEO titles, 10 SEO descriptions,
    58 alt texts and 9 preview hotspots, in one transaction across 32 published documents (none
    had a draft), each applied only if the value was still the one the proposal was written
    against. The Studio's rules now find no long titles or descriptions, no file-name alt texts
    and no preview below 60% coverage. The webhook updated the live site.
  - **Decisions.** Findings 1 and 3: done in step 6. Finding 2: the old repo is archived, not
    deleted. Findings 5, 23, 25 and 26: accepted, no change. Finding 30: no branch or tag on
    GitHub holds any of the full sha1s, because PR #6 was squash-merged and its branch deleted,
    and the repo has no forks. They remain only in PR #6's old commits, under the read-only
    `refs/pull/6/head`, which no push can change. GitHub Support can dereference the pull request
    (keeping its conversation) and purge the cached views; the owner decided not to ask for now
    (2026-12-08). What the
    sha1s pointed to is no longer public: the CDN paths answered 404, and the bucket is private.
  - **Vercel:** `API_URL` removed from Production and Preview.
  - **Mux:** the owner revoked the token. The Mux API now answers 401 to it, and the
    `MUX_TOKEN_ID` and `MUX_TOKEN_SECRET` lines were deleted from `secrets.env`.
- **Vercel Preview variables for every branch** (2026-12-08, at the owner's request; finding 17).
  The four Sanity variables in Preview applied only to the `sanity-migration` branch, so every
  later pull request's preview failed with `Missing environment variable:
  NEXT_PUBLIC_SANITY_PROJECT_ID`.
  - They were added for all Preview branches with the commands of morning-report step 4, with
    `preview` in place of `production`: `NEXT_PUBLIC_SANITY_PROJECT_ID`,
    `NEXT_PUBLIC_SANITY_DATASET` (`production`) and `NEXT_PUBLIC_SANITY_STUDIO_URL` as readable
    values, and `SANITY_API_READ_TOKEN` (the viewer token, `SANITY_READ_TOKEN` in `secrets.env`)
    as sensitive. Preview has no `SANITY_REVALIDATE_SECRET`.
  - The `sanity-migration` copies were removed afterwards
    (`vercel env rm <name> preview sanity-migration`).
  - A rebuild of PR #11's failed preview was Ready in 2 minutes.
  - **Local clean-up:** all of `~/cjoshmartin-migration/tmp/`, the test backups, the dataset
    exports and the recreate evidence (about 15 GB), and the 4 stashes in
    `~/code/cjoshmartin.com/cjoshmartin-backend`.

## 5. Where things are

| What | Where |
|---|---|
| Secrets (Sanity editor/viewer tokens, project id, privacy link key, revalidation secret) | `~/cjoshmartin-migration/secrets.env`, mode 600. Load with `set -a; . ~/cjoshmartin-migration/secrets.env; set +a`. **Never print or commit values.** |
| Wagtail export (the source of truth), local bucket mirror, migration state, privacy evidence | `~/cjoshmartin-migration/` (`wagtail-export.zip`, `gcs/`, `state/`, `privacy/`, `reports/`); the archived copy is in `gs://cjoshmartin-sanity-backups/archive/2026-12-08/` |
| Migration pipeline | `migration/wagtail-to-sanity/` (`npm run migrate -- --dataset <ds> [--confirm-production] --steps <…>`, `npm run recreate -- <cmd>`) |
| Old-vs-new parity tooling | `migration/verify/` |
| Studio, schema, Functions | `studio/` (schema contract: `docs/sanity-migration/schema-contract.md`) |
| SEO, structured data, Site settings | Site: `lib/seo-rules.ts`, `lib/seo.ts`, `lib/structuredData.ts`, `sanity/lib/siteSettings.ts`. Studio copies, checked by tests against the site's: `studio/lib/seo-defaults.ts`, `studio/lib/structured-data.ts`. Preview: `studio/components/SeoPreview.tsx`. Seed: `studio/scripts/seed-site-settings.ts` |
| Backups (weekly GitHub Action, GCS) | `scripts/backup/`, `.github/workflows/sanity-backup.yml`; bucket `gs://cjoshmartin-sanity-backups` in GCP project `com-cjoshmartin` |
| Revalidation | `app/api/revalidate/route.ts`; the webhook "Revalidate cjoshmartin.com" (sanity.io/manage, API, Webhooks) |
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
- **The owner's `~/.npmrc` sets `legacy-peer-deps=true`**, and GitHub's runners do not. To check
  `npm ci` the way Actions runs it, use a clean copy of the folder and `HOME` without an `.npmrc`
  (or `--userconfig=/dev/null`).
- **A long `gcloud storage rsync` can hang without an error.** The first copy of the backup bucket
  stopped at 380 of 466 MiB overnight. Copying the rest again with
  `CLOUDSDK_STORAGE_SLICED_OBJECT_DOWNLOAD_THRESHOLD=0` (no sliced downloads) finished, at
  11.7 MiB/s. Watch a long copy's size, and check the files afterwards (an asset's name is its
  SHA-1).
- **`vercel api`** (CLI 54, beta) prints a banner line before the JSON: send stderr to
  `/dev/null` before parsing.
- **The `python3` on PATH** (PlatformIO's) has no CA certificates, so HTTPS from it fails with
  `CERTIFICATE_VERIFY_FAILED`. Use Node's `fetch`.

## 7. Rollback

- **The old site** is gone, and there is no Postgres dump. To bring it back, build a new Wagtail
  app from `cjoshmartin-com/cjoshmartin-backend-archive`, load the archived `dumpdata.json` with
  `manage.py loaddata`, and re-point DNS (slow; `scripts/decommission/README.md`, "Rollback").
- **Lost or broken content in Sanity:** restore a snapshot from the backup bucket
  (`scripts/backup/README.md`, "Restore"). Rehearse into `staging` first.
