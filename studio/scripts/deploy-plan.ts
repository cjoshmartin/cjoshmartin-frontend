/**
 * Works out the Sanity deploy plan (lib/deploy-plan.ts) for the Plan job of
 * .github/workflows/sanity-deploy.yml and writes it to $GITHUB_OUTPUT as `studio`, `functions`
 * and `migrations`. Run from the repository root with Node 24 or later, which runs this
 * TypeScript as is, so no `npm ci` is needed first:
 *
 *   node studio/scripts/deploy-plan.ts
 *
 * The workflow passes the event in the environment:
 * - EVENT_NAME: push, pull_request or workflow_dispatch.
 * - push: BEFORE (github.event.before). The last successful push run of the workflow comes from
 *   `gh run list`, which needs GH_TOKEN with actions: read, and GH_REPO.
 * - pull_request: PR_BASE (github.event.pull_request.base.sha).
 * - workflow_dispatch: INPUT_STUDIO, INPUT_FUNCTIONS and INPUT_MIGRATIONS.
 * The head is the checked-out commit. To try it locally, set BASE to a commit instead (no `gh`
 * call); without GITHUB_OUTPUT the plan goes to stdout.
 */
import {execFileSync} from 'node:child_process'
import {appendFileSync, existsSync, readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

import {
  type DeployPlan,
  FALLBACK_PLAN,
  formatOutputs,
  migrationIdsInFolder,
  parseNameStatus,
  planFromChanges,
  planFromInputs,
  pushBase,
} from '../lib/deploy-plan.ts'

const WORKFLOW_FILE = 'sanity-deploy.yml'
const MIGRATIONS_DIR = fileURLToPath(new URL('../migrations/', import.meta.url))

function isAncestorOfHead(commit: string): boolean {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', commit, 'HEAD'], {stdio: 'ignore'})
    return true
  } catch {
    return false
  }
}

/** The head commit of the last successful push run of the deploy workflow on main. */
function lastSuccessfulPushRun(): string | undefined {
  const sha = execFileSync(
    'gh',
    [
      'run',
      'list',
      '--workflow',
      WORKFLOW_FILE,
      '--branch',
      'main',
      '--event',
      'push',
      '--status',
      'success',
      '--limit',
      '1',
      '--json',
      'headSha',
      '--jq',
      '.[0].headSha // ""',
    ],
    {encoding: 'utf8'},
  ).trim()
  return sha || undefined
}

function migrationsInFolder(): string[] {
  if (!existsSync(MIGRATIONS_DIR)) return []
  const paths = readdirSync(MIGRATIONS_DIR, {recursive: true, encoding: 'utf8'})
  return migrationIdsInFolder(paths.map((path) => path.split('\\').join('/')))
}

function planSince(base: string): DeployPlan {
  const diff = execFileSync('git', ['diff', '--name-status', '--no-renames', '-z', `${base}...HEAD`], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
  return planFromChanges(parseNameStatus(diff))
}

function decide(env: NodeJS.ProcessEnv): {plan: DeployPlan; basis: string} {
  const event = env.EVENT_NAME ?? ''
  if (env.BASE) return {plan: planSince(env.BASE), basis: `changes since ${env.BASE}`}
  if (event === 'workflow_dispatch') {
    const plan = planFromInputs(
      {
        studio: env.INPUT_STUDIO === 'true',
        functions: env.INPUT_FUNCTIONS === 'true',
        migrations: env.INPUT_MIGRATIONS ?? '',
      },
      migrationsInFolder(),
    )
    return {plan, basis: 'the inputs of a manual run'}
  }
  if (event === 'pull_request') {
    if (!env.PR_BASE) throw new Error('PR_BASE is not set.')
    return {plan: planSince(env.PR_BASE), basis: `the pull request's changes since ${env.PR_BASE}`}
  }
  if (event === 'push') {
    const base = pushBase({lastSuccess: lastSuccessfulPushRun(), before: env.BEFORE}, isAncestorOfHead)
    if (base) return {plan: planSince(base), basis: `changes since ${base}`}
    console.log(
      '::warning::No earlier successful deploy or usable push base to compare with. Deploying the Studio and the Functions; run any new content migration by hand (Run workflow).',
    )
    return {plan: FALLBACK_PLAN, basis: 'no base commit (fallback)'}
  }
  throw new Error(`Unexpected event ${JSON.stringify(event)}.`)
}

const {plan, basis} = decide(process.env)
const outputs = formatOutputs(plan)
console.log(`Plan from ${basis}:\n${outputs}`)
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${outputs}\n`)
