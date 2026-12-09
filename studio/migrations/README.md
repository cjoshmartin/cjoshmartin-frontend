# Content migrations

Content migrations rewrite existing documents, for example after a field is renamed or a type
changes shape. They are [Sanity content migrations](https://www.sanity.io/docs/content-lake/schema-and-content-migrations):
one file per migration that default-exports `defineMigration` from `sanity/migrate`.

## What happens on merge

The Sanity deploy workflow (`.github/workflows/sanity-deploy.yml`) runs every migration that a
merge to `main` **adds** to this folder, sorted by ID:

1. on `staging`;
2. if that passed, it backs up `production` (the backup workflow, to the private bucket);
3. then on `production`;
4. then it deploys the Studio, so the new schema goes live after the content matches it.

If any step fails, the later ones don't run, and the next run on `main` does them again (it
compares with the last successful run). Migrations run with `--no-dry-run --no-confirm`.

## Writing one

- **Name:** `YYYY-MM-DD-short-name.ts`, or `YYYY-MM-DD-short-name/index.ts` when it needs more
  files. The ID is the file or folder name; the date keeps them in order.
- **Safe to run twice.** Nothing records which migrations ran. A retried run, a re-run by hand or
  a renamed file runs a migration again, so it must leave already-migrated documents alone (for
  example, only patch documents that still have the old field, and say so in `filter`).
- **Narrow it** with `documentTypes` and `filter`. Every patched document also fires the
  Functions; their filters only match documents that are out of date, so a migration that doesn't
  touch images, videos or testimonial photos doesn't start them.
- **Editing a merged migration doesn't run it again.** Add a new one instead.
- Add the schema change in the same PR when the migration exists for it.

## Trying one before the PR

From `studio/`, against `staging` (writes nothing without `--no-dry-run`):

```sh
npx sanity migrations list
npx sanity migrations run <id> --project j3vdh6ti --dataset staging
```

The dry run prints the patches it would make. To test the real run, use documents whose title
starts with your ticket ID (see `AGENTS.md`), and run it with `--no-dry-run`. Never run one on
`production` by hand: merging does that, after the backup.

## Running one again by hand

In GitHub, **Actions → Sanity deploy → Run workflow** on `main`, with the migration IDs
(separated by spaces). It runs them on staging, backs up production, runs them on production,
then deploys the Studio if that box is ticked.
