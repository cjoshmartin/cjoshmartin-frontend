/**
 * Decides what the Sanity deploy workflow (.github/workflows/sanity-deploy.yml) does after a
 * merge: deploy the hosted Studio with both workspace schemas, deploy the Functions, and which
 * new content migrations to run on staging and then production.
 *
 * Paths are relative to the repository root, as `git diff --name-status` prints them.
 * scripts/deploy-plan.ts runs this in CI; test/deploy-plan.test.ts covers the rules. This file
 * imports nothing, so CI runs it with Node alone, before any `npm ci`.
 */

/** One changed file, from `git diff --name-status --no-renames`: A, M, D or T, and its path. */
export interface FileChange {
  status: string
  path: string
}

export interface DeployPlan {
  /** Deploy the hosted Studio and both workspace schemas (`sanity deploy`). */
  studio: boolean
  /** Deploy the Functions (`sanity blueprints deploy`). */
  functions: boolean
  /** IDs of the content migrations to run, in the order to run them. */
  migrations: string[]
}

/**
 * Changes under these paths change the hosted Studio. app/components/Testimonial/ holds the
 * site's testimonial card, which the Studio's testimonial editor also shows (REP-238). The Studio
 * also uses the design system's pixel icons and fonts (REP-240).
 */
export const STUDIO_PATHS = [
  'studio/',
  'app/components/Testimonial/',
  'components/design-system/icons/',
  'components/design-system/fonts/',
]

/** Changes under these paths change the Functions. */
export const FUNCTION_PATHS = ['studio/functions/', 'studio/sanity.blueprint.ts']

export const MIGRATIONS_FOLDER = 'studio/migrations/'

/** A migration ID: what `sanity migrations run <id>` takes. Starts with a letter or digit. */
export const MIGRATION_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

/**
 * The two layouts `sanity migrations` reads, relative to the migrations folder: `<id>.ts` and
 * `<id>/index.ts`, in TypeScript or JavaScript. Anything else (a README, a helper file next to
 * a migration's index) is not a migration.
 */
const MIGRATION_ENTRY = /^([A-Za-z0-9][A-Za-z0-9._-]*?)(?:\/index)?\.(?:ts|js|mjs|cjs)$/

function isUnder(path: string, prefixes: string[]): boolean {
  return prefixes.some((prefix) => (prefix.endsWith('/') ? path.startsWith(prefix) : path === prefix))
}

/** The migration ID of a path in the migrations folder (`foo.ts`, `foo/index.ts`), or undefined. */
export function migrationIdOf(pathInFolder: string): string | undefined {
  return MIGRATION_ENTRY.exec(pathInFolder)?.[1]
}

/**
 * Parses `git diff --name-status --no-renames -z` output: status and path, each ended by NUL.
 * Without rename detection every line has one path, and a renamed file shows up as deleted
 * plus added.
 */
export function parseNameStatus(output: string): FileChange[] {
  const fields = output.split('\0')
  const changes: FileChange[] = []
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const status = fields[i].trim()
    if (status) changes.push({status: status.charAt(0), path: fields[i + 1]})
  }
  return changes
}

/**
 * The plan for a merge. A migration is new when its entry file was added; an edited or deleted
 * migration is not run again, and a renamed one runs again under its new ID (every migration
 * must be safe to run twice, see studio/migrations/README.md). Migrations run sorted by ID, so
 * `YYYY-MM-DD-...` names run in date order.
 */
export function planFromChanges(changes: FileChange[]): DeployPlan {
  const migrations = new Set<string>()
  for (const {status, path} of changes) {
    if (status !== 'A' || !path.startsWith(MIGRATIONS_FOLDER)) continue
    const id = migrationIdOf(path.slice(MIGRATIONS_FOLDER.length))
    if (id) migrations.add(id)
  }
  return {
    studio: changes.some(({path}) => isUnder(path, STUDIO_PATHS)),
    functions: changes.some(({path}) => isUnder(path, FUNCTION_PATHS)),
    migrations: [...migrations].sort(),
  }
}

/** The migration IDs in the migrations folder, from its file paths (relative to the folder). */
export function migrationIdsInFolder(pathsInFolder: string[]): string[] {
  const ids = new Set<string>()
  for (const path of pathsInFolder) {
    const id = migrationIdOf(path)
    if (id) ids.add(id)
  }
  return [...ids].sort()
}

/**
 * The plan for a manual run ("Run workflow"). `migrations` is the input as typed: IDs separated
 * by spaces or commas, run in the order given. Each must be a migration in the folder.
 */
export function planFromInputs(
  inputs: {studio: boolean; functions: boolean; migrations: string},
  existingMigrations: string[],
): DeployPlan {
  const ids = inputs.migrations.split(/[\s,]+/).filter(Boolean)
  for (const id of ids) {
    // JSON.stringify keeps a typed value on one line, so it can't pass for a workflow command.
    if (!MIGRATION_ID.test(id) || !existingMigrations.includes(id)) {
      throw new Error(
        `No content migration ${JSON.stringify(id)} in ${MIGRATIONS_FOLDER}. Known: ${existingMigrations.join(', ') || 'none'}.`,
      )
    }
  }
  return {studio: inputs.studio, functions: inputs.functions, migrations: [...new Set(ids)]}
}

/**
 * The plan when there is no usable base commit to diff against (no earlier successful run and
 * no usable `before` commit, for example after a force push). Deploying the Studio and the
 * Functions again is harmless; migrations are not guessed and have to be run by hand.
 */
export const FALLBACK_PLAN: DeployPlan = {studio: true, functions: true, migrations: []}

/**
 * The commit a push run diffs against: the head of the last successful push run of the deploy
 * workflow, so whatever a failed or cancelled run left undone is done again, else the push's
 * `before` commit. A candidate counts only if it is a commit in the history of the pushed head
 * (`isAncestor`), which rules out the all-zero `before` of a new branch and rewritten history.
 */
export function pushBase(
  candidates: {lastSuccess?: string; before?: string},
  isAncestor: (commit: string) => boolean,
): string | undefined {
  for (const commit of [candidates.lastSuccess, candidates.before]) {
    if (commit && !/^0+$/.test(commit) && isAncestor(commit)) return commit
  }
  return undefined
}

/** The plan as `key=value` lines for $GITHUB_OUTPUT. */
export function formatOutputs(plan: DeployPlan): string {
  return [
    `studio=${plan.studio}`,
    `functions=${plan.functions}`,
    `migrations=${plan.migrations.join(' ')}`,
  ].join('\n')
}
