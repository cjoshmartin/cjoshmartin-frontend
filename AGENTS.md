<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Git commit attribution

Do not add a `Co-Authored-By` trailer (or any other AI-attribution line) to git commit messages or pull request descriptions in this repo.

# Comments

Do not remove existing comments (including commented-out code) as an incidental part of an edit. Only remove a comment when the user explicitly asks for it, or when it directly references code you are deleting in the same change and would otherwise dangle/mislead.

# Icons

The site's icons are pixel icons: `PixelIcon` in `components/design-system/icons/`. When asked to add an icon (a Tabler name such as `brand-rust`, or a tabler.io link), follow `docs/design-system/pixel-icons.md`: trace it with `npm run icons:tabler -- <name>`, draw the masters by hand in the house style, register it, and run `npm run icons:check -- <name>`.

# Working on a Linear ticket

Tickets live in Linear: team Reprogrammed Software, project cjoshmartin.com. The ticket description is the spec. Build what its Goals and Acceptance say, and nothing in its Non-goals.

## Where you run

You run in Claude Code on Josh's machine, with his environment files and Sanity login.

## Ticket status

* Move the ticket to In Progress when you start, and to In Review when the PR is open.
* Never move a ticket to Done, and never move other tickets.
* When the PR is open, comment its link on the ticket.

## Worktree

Several agents can run at once, so each works in its own git worktree next to the main checkout. Never edit files in the main checkout or in another agent's worktree.

* Run `git fetch origin`. Then create the worktree from the latest `origin/main`, on the branch name Linear gives the ticket, in `../cjoshmartin-frontend-worktrees/<ticket id in lower case>`. For example: `git worktree add ../cjoshmartin-frontend-worktrees/rep-231 -b joshmartin/rep-231-sitemap-leave-out-maker-projects origin/main`.
* If that worktree already exists, continue in it. If only the branch exists, add the worktree on that branch without `-b`.
* Env files aren't in git. Copy every `.env*` file from the main checkout's root and `studio/` into the same places in your worktree.
* Install dependencies in the worktree: `npm ci` in the root, and `npm ci` in `studio/` when you change or run anything there (including `npm run typegen`).
* Do all work, checks and commits inside your worktree.
* Don't remove your worktree when you finish. Josh removes it after merging.

## Running at the same time as other agents

* Dev servers: don't use ports 3000 or 3333. Pick free ports (check with `lsof -i :<port>`). Start the site with `npm run dev -- -p <site port>`. Start the Studio from `studio/` with `SANITY_STUDIO_PREVIEW_URL=http://localhost:<site port> npm run dev -- --port <studio port>`. If Sanity refuses the Studio's port (a CORS error), tell Josh. Don't change the project's CORS settings.
* Staging test documents: start the title of every document you create in `staging` with your ticket ID, for example `<TICKET-ID> test post`. Delete only documents with your own ticket ID.
* Before you open the PR, rebase on the latest `origin/main` (`git fetch origin && git rebase origin/main`). Fix conflicts, re-run `npm run typegen` if a query or the schema changed, and run all the checks again.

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
* Don't deploy the Studio, the schema or Functions yourself. After Josh merges, the Sanity deploy workflow (`.github/workflows/sanity-deploy.yml`) deploys what the merge changed. See "Deploying" in `studio/README.md`.
* When existing content has to change, write a content migration in `studio/migrations/` (see its README) and try it on `staging` with a dry run. Merging runs it on `staging`, then backs up `production` and runs it there.
