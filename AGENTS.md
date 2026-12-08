<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Git commit attribution

Do not add a `Co-Authored-By` trailer (or any other AI-attribution line) to git commit messages or pull request descriptions in this repo.

# Comments

Do not remove existing comments (including commented-out code) as an incidental part of an edit. Only remove a comment when the user explicitly asks for it, or when it directly references code you are deleting in the same change and would otherwise dangle/mislead.

# Working on a Linear ticket

Tickets live in Linear: team Reprogrammed Software, project cjoshmartin.com. The ticket description is the spec. Build what its Goals and Acceptance say, and nothing in its Non-goals.

## Where you run

You run in Claude Code on Josh's machine, with his environment files and Sanity login.

## Ticket status

* Move the ticket to In Progress when you start, and to In Review when the PR is open.
* Never move a ticket to Done, and never move other tickets.
* When the PR is open, comment its link on the ticket.

## Branch

Branch from the latest `main`. Use the branch name Linear gives the ticket (for example `joshmartin/rep-231-sitemap-leave-out-maker-projects`).

## Questions

If the spec doesn't answer a choice that changes behavior, data, interfaces or security, stop and ask Josh in the session. Don't guess, and don't pick an answer to keep going.

## Checks

Run every check that applies, and fix failures before opening the PR:

* Always, from the repo root: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
* When `studio/` changes, from `studio/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run schema:validate`.
* When a GROQ query or the schema changes: `npm run typegen`, and commit the result.
* Every acceptance item in the spec has a check. A test you add must fail when the change is reverted.

## Pull request

* Open a PR to `main`. Start the title with the ticket ID, for example `REP-231: ...`.
* In the description, link the ticket and list each acceptance ID with how you checked it and the result.
* Open the Vercel preview deployment, check the pages the ticket changes, and attach screenshots.
* Never merge the PR. Josh merges.

## Sanity

* You may read the `production` dataset. You may read and write the `staging` dataset.
* Never write to `production`: no content edits, patches, imports or deletes.
* Test Studio changes with `npm run dev` in `studio/`, against staging. Test the site against staging with `NEXT_PUBLIC_SANITY_DATASET=staging npm run dev`.
* Deploy the Studio (`npm run deploy` in `studio/`), the schema (`npm run schema:deploy`) or Functions (`npx sanity@latest blueprints deploy`) only after Josh has merged the PR, and only when the ticket needs it.
