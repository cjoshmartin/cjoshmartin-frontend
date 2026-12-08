# Launch checklist: cjoshmartin.com on Sanity

Written 2026-12-06. This is every step the owner does by hand to put the new site live, in order.
It does not repeat the commands: each step links to the place that has them, mostly the
[morning report's "Morning sequence"](morning-report.md#morning-sequence).

- **Preview of the new site** (log in to Vercel first, because Vercel Authentication protects it):
  <https://cjoshmartin-frontend-git-a08979-josh-martins-projects-0186b4e9.vercel.app>
- **Pull request:** [PR #6](https://github.com/cjoshmartin/cjoshmartin-frontend/pull/6), merged on
  2026-12-06. The new site is live at <https://cjoshmartin.com>.
- **Studio:** <https://cjoshmartin.sanity.studio>, workspaces `production` and `staging`.

If something goes wrong after the merge, see the
[rollback steps in the morning report](morning-report.md#rollback) and
[section 7 of the handoff](HANDOFF.md#7-rollback).

## 1. Before the merge

- [x] **Keep the content freeze.** Do not edit anything in Wagtail until the new site is live.
      The new site was migrated from a copy of Wagtail, so an edit there is lost.
- [x] **Decide on the SEO title of the production home page.** Decided on 2026-12-06: keep "Home
      page", which was published on Home in the `production` workspace on 2026-12-05. The home
      page's `<title>` is "Home page - Josh Martin's Website", and its X, LinkedIn and Pinterest
      previews say "Home page". The migration validation now expects it
      (`migration/wagtail-to-sanity/src/owner-edits.ts`). If you change or clear that SEO title
      before the merge, the validation fails on Home until that file is changed too.
- [x] **Run the migration validation on both datasets.** Both passed 13 of 13 on 2026-12-06.
      **No longer needed:** the migration is finished and the content changes freely
      (2026-12-08), so the validation, which compares the datasets with Wagtail, is retired.
- [x] **Run the manual tests A–G.** Ticked in the PR #6 description on 2026-12-08, with tests H
      (32–36). They are the checkboxes under "Manual test checklist (plan §12)" in the PR #6
      description, and also in
      [section 12 of the plan](../sanity-migration-plan.md#12-manual-ui-tests-for-you-in-the-morning-on-the-vercel-preview-url-unless-noted).
      A failed test stops the merge. Run them on the Preview, with these exceptions:
  - Tests 16 (Disqus) and 28 (Presentation): if the Preview blocks them, do them right after the
    merge (section 2).
  - Tests 30 and 30a: in the `staging` workspace of the Studio, with a photo and a video from a
    phone that has location services on. Then delete the test post and its files.
  - Test 31: on the live site after the merge (section 2).

  | Group | Tests |
  |---|---|
  | A. Home (`/`) | 1–6 |
  | B. Projects | 7–11 |
  | C. Blog | 12–17 |
  | D. Other routes | 18–21 |
  | E. SEO (View Source) | 22–23 |
  | F. Mobile (390 px wide, or a phone) | 24 |
  | G. Studio | 25–31 |

  A "(Bug N)" after a test refers to a bug of the old site that the new site fixes. The list is
  in [section 7.3 of the plan](../sanity-migration-plan.md#73-bug-fixes-each-has-a-manual-test-in-12)
  and in the "Bug fixes" section of the PR #6 description.

- [x] **Optional: fix the content that the Studio warns about.** None of this stops the launch.
      Each item is a warning in the document's validation list (the warning sign at the top of
      the document) and on its field. Counts are for published documents in `production` on
      2026-12-06.
  - 6 page titles are longer than 70 characters and 9 descriptions are longer than 160.
  - 57 alt texts in 27 documents look like file names, such as "IMG_3241", "Screenshot 2024-…",
    "simon-hero" and the author photo's "000078110010 Large".
  - 9 link-preview images show less than 60% of the picture, and 6 are smaller than 1200×630.
    The home page's is the author photo, which is portrait (937×1280): set its hotspot in the
    Person document, or add a 1200×630 image in the SEO tab of Home.

  Done on 2026-12-08 with the owner's approval: 6 SEO titles, 10 SEO descriptions (the 9 long
  ones and Portfolio's, which was the site default), 58 alt texts in 28 documents, and hotspots
  on the 9 preview images, the author photo's included. The Studio's rules now find none of
  those warnings. Still open, because each needs a new image: 13 pages without a preview image
  of their own, and 6 preview images smaller than 1200×630. The "Blog" flex page keeps the
  site's default description, but nobody can reach it, because `/blog` serves the blog index.

## 2. Go live

- [x] **Add the Production environment variables in Vercel.** Do this before the merge: without
      them the production build fails, and Vercel keeps the old site. The commands are in
      [step 4 of the morning sequence](morning-report.md#4-approve-add-the-production-env-vars-and-merge).
      An agent adds them only when you ask.
- [x] **Mark PR #6 ready and merge it.** The `gh pr ready` command is in the same step 4. Then
      merge the pull request on GitHub. Merged on 2026-12-06 at 14:35 UTC.
- [x] **When the production deployment is live, run tests 16, 28 and 31** on
      <https://cjoshmartin.com>. Test 31 makes sure that a published change shows on the site in
      seconds. (Your edit of 2026-12-08 at 04:38 UTC, testimonial 1's alt text, reached the
      webhook a second later and was on the live site.)
- [x] **Set up the revalidation webhook.** Without it, a change that is published while nobody has
      the site open does not show until the next deploy. Make a secret, add it to Vercel, add the
      webhook in Sanity (Manage, API, Webhooks), and redeploy:
      [step 5 of the morning sequence](morning-report.md#5-revalidation-webhook-after-the-merge).
      Done on 2026-12-06 (section 4 of the [handoff](HANDOFF.md)).
- [x] **Serve the site from `cjoshmartin.com`.** `www.cjoshmartin.com` now redirects to it, like
      the site's own links and its sitemap (2026-12-06).

## 3. After the launch: search engines and link previews

Google and the social sites keep their old copy of the site until they read it again.

- [ ] **Google Search Console.** If the site is not in Search Console yet, add it first. Then:
  - Use URL Inspection on `https://cjoshmartin.com/` and click "Request indexing". Google then reads
    the new favicon and the new title sooner. The favicon can still take days to weeks to show in
    the results.
  - Submit `https://cjoshmartin.com/sitemap.xml` in the Sitemaps report.
- [ ] **Refresh the link previews** of the home page, and of each page you are about to share:
  - Facebook: [Sharing Debugger](https://developers.facebook.com/tools/debug/), then "Scrape Again".
  - LinkedIn: [Post Inspector](https://www.linkedin.com/post-inspector/).
  - X has no tool for this. If an old preview stays, add a query string to the link, such as
    `?v=2`.

  The SEO tab of each document in the Studio has links to the Facebook, LinkedIn and Google tools
  for that page.

## 4. Later (not necessary for the launch)

- [x] **Backups:** run `! gcloud auth login`, then `setup-gcp.sh`, then tests H (32–36). The
      backup workflow only works from `main`, so do this after the merge:
      [step 6 of the morning sequence](morning-report.md#6-backups). Done on 2026-12-06: tests
      32–36 pass, and `production` is backed up every Sunday at 09:00 UTC.
- [ ] **Turn off the old site, only when you are ready:** lock down the old bucket, archive and
      destroy the Wagtail app, delete the `backend` DNS record, then tests I (37–41):
      [step 7 of the morning sequence](morning-report.md#7-security-lockdown-and-teardown-only-after-your-go-ahead).
      Each script does a dry run first. Done on 2026-12-08 except the DNS record
      ([the run](../../scripts/decommission/README.md#the-run-of-2026-12-08)):
  - [x] The old bucket is private and both leaked keys are deleted. The original photos are no
        longer public.
  - [x] The scrubbed backend repo is published, private and archived, and the old repo is
        archived.
  - [x] The Wagtail app was already gone, so there is no final Postgres dump. The archive holds
        the Wagtail export with Django's `dumpdata.json`.
  - [ ] Delete the `backend` A record at GoDaddy, then run
        `scripts/decommission/05-verify.sh --without-pg-dump` for test 37.
- [x] **Mux:** revoke the token, which nothing uses now:
      [step 8 of the morning sequence](morning-report.md#8-mux-revoke-the-token). Revoked on
      2026-12-08 (the Mux API answers 401), and its lines are gone from `secrets.env`.
- [x] **Vercel:** after the old site is off, remove the `API_URL` Production variable. The new site
      does not read it (finding 18 in the morning report). Removed from Production and Preview on
      2026-12-08.
- [x] **Open decisions** about privacy and the old accounts:
      [step 9](morning-report.md#9-privacy-decisions-any-time),
      [step 10](morning-report.md#10-other-decisions-any-time), and the
      [unresolved findings](morning-report.md#unresolved-findings). Decided on 2026-12-08: the
      bucket grants and both keys are gone (findings 1 and 3), the old repo is archived (2), and
      findings 5, 23, 25 and 26 are accepted as they are. For finding 30, `main` never held the
      full sha1s (PR #6 was squash-merged); only GitHub Support can remove PR #6's old commits
      (section 4 of the [handoff](HANDOFF.md)).
- [x] **Local clean-up** of the migration's scratch data on this Mac:
      [step 11 of the morning sequence](morning-report.md#11-clean-up-local-scratch-data-outside-git-any-time).
      Done on 2026-12-08: all of `tmp/`, the test backups, the dataset exports and the recreate
      evidence, the backend repo's stashes, and the Mux lines in `secrets.env`.
