/**
 * The "Deploy the Functions" job of the Sanity deploy workflow (.github/workflows/sanity-deploy.yml).
 *
 * `blueprints deploy` bundles each Function before it installs that Function's dependencies, and
 * the bundler resolves imports from the nearest node_modules. Each Function has its own
 * package.json, so the job has to install every Function's dependencies first. Without that, the
 * first deploy from CI failed with `Rolldown failed to resolve import "@sanity/functions"`.
 * The Functions' lockfiles have no peer dependencies, so both installs need legacy-peer-deps.
 */
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {describe, it} from 'node:test'

const studioDir = path.resolve(import.meta.dirname, '..')
const workflow = readFileSync(
  path.resolve(studioDir, '../.github/workflows/sanity-deploy.yml'),
  'utf8',
)
const blueprint = readFileSync(path.join(studioDir, 'sanity.blueprint.ts'), 'utf8')

/** The text of one job, from its `  <id>:` line to the next job. */
function jobBlock(id: string): string {
  const start = workflow.indexOf(`\n  ${id}:\n`)
  assert.notEqual(start, -1, `no job "${id}" in the workflow`)
  const rest = workflow.slice(start + 1)
  const next = rest.slice(1).search(/\n {2}[a-z][\w-]*:\n/)
  return next === -1 ? rest : rest.slice(0, next + 1)
}

/** The steps of a job, each from its `- name:` line to the next step. */
function steps(job: string): {name: string; text: string}[] {
  return job
    .split(/\n(?= {6}- name: )/)
    .slice(1)
    .map((text) => ({name: /- name: (.+)/.exec(text)?.[1].trim() ?? '', text}))
}

/** The Functions the Blueprint deploys. */
function blueprintFunctions(): string[] {
  const calls = blueprint.split('defineDocumentFunction({').slice(1)
  return calls.map((call) => {
    const name = /name: '([^']+)'/.exec(call)?.[1]
    assert.ok(name, 'a Function in sanity.blueprint.ts has no name')
    return name
  })
}

describe('Deploy the Functions', () => {
  const jobSteps = steps(jobBlock('functions'))
  const installIndex = jobSteps.findIndex((step) => /npm ci --prefix/.test(step.text))
  const deployIndex = jobSteps.findIndex((step) =>
    /run: npx sanity blueprints deploy/.test(step.text),
  )

  it("installs each Function's dependencies before blueprints deploy", () => {
    assert.notEqual(installIndex, -1, 'no step runs `npm ci --prefix` for the Functions')
    assert.notEqual(deployIndex, -1, 'no step runs `blueprints deploy`')
    assert.ok(installIndex < deployIndex, 'the Functions are installed after the deploy')
  })

  it('installs every Function folder that has an index.ts and a lockfile', () => {
    const install = jobSteps[installIndex]?.text ?? ''
    assert.match(install, /for dir in functions\/\*\/; do/)
    assert.match(install, /-f "\$\{dir\}index\.ts"/)
    assert.match(install, /-f "\$\{dir\}package-lock\.json"/)
  })

  it('installs for linux/arm64, like the deploy', () => {
    const install = jobSteps[installIndex]?.text ?? ''
    assert.match(install, /npm_config_platform: linux/)
    assert.match(install, /npm_config_arch: arm64/)
  })

  it('installs without peer dependencies, the way the lockfiles were made', () => {
    // A Function's lockfile with a package whose required peers it doesn't hold: a plain `npm ci`
    // refuses it as out of sync (the second CI deploy, after PR #33, failed that way).
    const lockfilesWithoutPeers = blueprintFunctions().filter((name) => {
      const lock = JSON.parse(
        readFileSync(path.join(studioDir, 'functions', name, 'package-lock.json'), 'utf8'),
      ) as {
        packages: Record<
          string,
          {
            peerDependencies?: Record<string, string>
            peerDependenciesMeta?: Record<string, {optional?: boolean}>
          }
        >
      }
      return Object.values(lock.packages).some((pkg) =>
        Object.keys(pkg.peerDependencies ?? {}).some(
          (peer) =>
            !pkg.peerDependenciesMeta?.[peer]?.optional &&
            !(`node_modules/${peer}` in lock.packages),
        ),
      )
    })
    assert.ok(
      lockfilesWithoutPeers.length > 0,
      'every lockfile now has its peers; this setting may go',
    )
    for (const index of [installIndex, deployIndex]) {
      assert.match(
        jobSteps[index]?.text ?? '',
        /npm_config_legacy_peer_deps: true/,
        `"${jobSteps[index]?.name}" does not set npm_config_legacy_peer_deps`,
      )
    }
  })

  it('covers every Function in the Blueprint', () => {
    const names = blueprintFunctions()
    assert.deepEqual(names.toSorted(), [
      'image-privacy',
      'testimonial-ascii-art',
      'upload-privacy',
      'video-poster',
      'video-to-mp4',
    ])
    for (const name of names) {
      const dir = path.join(studioDir, 'functions', name)
      assert.ok(existsSync(path.join(dir, 'index.ts')), `functions/${name} has no index.ts`)
      assert.ok(
        existsSync(path.join(dir, 'package-lock.json')),
        `functions/${name} has no package-lock.json, so the job would not install it`,
      )
      const pkg = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')) as {
        dependencies?: Record<string, string>
      }
      assert.ok(
        pkg.dependencies?.['@sanity/functions'],
        `functions/${name} does not declare @sanity/functions`,
      )
    }
  })
})
