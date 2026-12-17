/**
 * The rules of the Sanity deploy workflow (.github/workflows/sanity-deploy.yml): what a merge
 * deploys, which content migrations it runs, and which commit it compares with.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {
  FALLBACK_PLAN,
  type FileChange,
  formatOutputs,
  migrationIdOf,
  migrationIdsInFolder,
  parseNameStatus,
  planFromChanges,
  planFromInputs,
  pushBase,
} from '../lib/deploy-plan.ts'

const added = (path: string): FileChange => ({status: 'A', path})
const modified = (path: string): FileChange => ({status: 'M', path})
const deleted = (path: string): FileChange => ({status: 'D', path})

describe('planFromChanges', () => {
  it('deploys nothing when nothing Sanity-related changed', () => {
    assert.deepEqual(planFromChanges([modified('app/page.tsx'), added('docs/notes.md')]), {
      studio: false,
      functions: false,
      migrations: [],
    })
  })

  it('deploys the Studio, and only the Studio, for a schema or component change', () => {
    assert.deepEqual(planFromChanges([modified('studio/schemaTypes/documents/testimonial.ts')]), {
      studio: true,
      functions: false,
      migrations: [],
    })
    assert.equal(planFromChanges([deleted('studio/components/Old.tsx')]).studio, true)
  })

  it('deploys the Studio when the shared testimonial card changes', () => {
    const plan = planFromChanges([modified('app/components/Testimonial/TestimonialCard.tsx')])
    assert.equal(plan.studio, true)
    assert.equal(plan.functions, false)
  })

  it('deploys the Studio when a pixel icon or a font it uses changes', () => {
    for (const path of [
      'components/design-system/icons/pixel/rss.ts',
      'components/design-system/fonts/Silkscreen-Bold.ttf',
    ]) {
      const plan = planFromChanges([modified(path)])
      assert.deepEqual([plan.studio, plan.functions], [true, false], path)
    }
    // The rest of the design system is only on the site.
    assert.equal(planFromChanges([modified('components/design-system/tokens.css')]).studio, false)
  })

  it('does not take other folders that only start with the same name', () => {
    const plan = planFromChanges([
      modified('studio-notes/readme.md'),
      modified('app/components/TestimonialList/index.tsx'),
      modified('studio/sanity.blueprint.ts.bak'),
    ])
    assert.equal(plan.functions, false)
    assert.equal(planFromChanges([modified('studio-notes/readme.md')]).studio, false)
  })

  it('deploys the Functions (and the Studio) when a Function or the Blueprint changes', () => {
    assert.deepEqual(planFromChanges([modified('studio/functions/video-to-mp4/index.ts')]), {
      studio: true,
      functions: true,
      migrations: [],
    })
    assert.equal(planFromChanges([modified('studio/sanity.blueprint.ts')]).functions, true)
    assert.equal(planFromChanges([deleted('studio/functions/old/index.ts')]).functions, true)
  })

  it('runs added migrations in both layouts, sorted by ID', () => {
    const plan = planFromChanges([
      added('studio/migrations/2026-12-20-rename-foo/index.ts'),
      added('studio/migrations/2026-12-20-rename-foo/helpers.ts'),
      added('studio/migrations/2026-12-18-backfill-bar.ts'),
      added('studio/migrations/2026-12-19-js.mjs'),
    ])
    assert.deepEqual(plan.migrations, [
      '2026-12-18-backfill-bar',
      '2026-12-19-js',
      '2026-12-20-rename-foo',
    ])
    assert.equal(plan.studio, true)
    assert.equal(plan.functions, false)
  })

  it('does not run edited or deleted migrations again', () => {
    const plan = planFromChanges([
      modified('studio/migrations/2026-12-20-rename-foo/index.ts'),
      deleted('studio/migrations/2026-12-18-backfill-bar.ts'),
      added('studio/migrations/2026-12-20-rename-foo/helpers.ts'),
    ])
    assert.deepEqual(plan.migrations, [])
  })

  it('ignores files in the migrations folder that are not migrations', () => {
    const plan = planFromChanges([
      added('studio/migrations/README.md'),
      added('studio/migrations/.eslintrc.js'),
      added('studio/migrations/2026-12-20-x/index.test.ts'),
      added('studio/migrations/a/b/index.ts'),
    ])
    assert.deepEqual(plan.migrations, [])
  })
})

describe('migrationIdOf', () => {
  it('reads the ID the way `sanity migrations` names it', () => {
    assert.equal(migrationIdOf('foo.ts'), 'foo')
    assert.equal(migrationIdOf('foo/index.ts'), 'foo')
    assert.equal(migrationIdOf('foo/index.cjs'), 'foo')
    assert.equal(migrationIdOf('2026-12-20_v1.2.ts'), '2026-12-20_v1.2')
    assert.equal(migrationIdOf('foo/other.ts'), undefined)
    assert.equal(migrationIdOf('foo.json'), undefined)
    assert.equal(migrationIdOf('-foo.ts'), undefined)
  })
})

describe('parseNameStatus', () => {
  it('parses NUL-separated `git diff --name-status --no-renames -z` output', () => {
    const output = 'M\0studio/a.ts\0A\0studio/migrations/x.ts\0D\0path with spaces/é.md\0'
    assert.deepEqual(parseNameStatus(output), [
      {status: 'M', path: 'studio/a.ts'},
      {status: 'A', path: 'studio/migrations/x.ts'},
      {status: 'D', path: 'path with spaces/é.md'},
    ])
  })

  it('returns nothing for an empty diff', () => {
    assert.deepEqual(parseNameStatus(''), [])
  })

  it('keeps only the status letter (a type change is T, with no score)', () => {
    assert.deepEqual(parseNameStatus('T\0studio/link\0'), [{status: 'T', path: 'studio/link'}])
  })
})

describe('planFromInputs', () => {
  const existing = ['2026-12-18-backfill-bar', '2026-12-20-rename-foo']

  it('takes the checkboxes as they are', () => {
    assert.deepEqual(planFromInputs({studio: true, functions: false, migrations: ''}, existing), {
      studio: true,
      functions: false,
      migrations: [],
    })
  })

  it('runs the typed migrations in the order given, once each', () => {
    const plan = planFromInputs(
      {studio: false, functions: false, migrations: ' 2026-12-20-rename-foo, 2026-12-18-backfill-bar 2026-12-20-rename-foo '},
      existing,
    )
    assert.deepEqual(plan.migrations, ['2026-12-20-rename-foo', '2026-12-18-backfill-bar'])
  })

  it('refuses a migration that is not in the folder, or not an ID', () => {
    assert.throws(
      () => planFromInputs({studio: true, functions: false, migrations: 'nope'}, existing),
      /No content migration "nope"/,
    )
    assert.throws(
      () => planFromInputs({studio: true, functions: false, migrations: '../x'}, ['../x']),
      /No content migration/,
    )
    assert.throws(
      () => planFromInputs({studio: true, functions: false, migrations: '::error::x'}, []),
      /No content migration "::error::x"/,
    )
  })
})

describe('migrationIdsInFolder', () => {
  it('lists the migrations in the folder', () => {
    assert.deepEqual(
      migrationIdsInFolder(['README.md', 'b.ts', 'a', 'a/index.ts', 'a/helpers.ts', 'c/notes.md']),
      ['a', 'b'],
    )
  })
})

describe('pushBase', () => {
  const history = new Set(['aaa111', 'bbb222'])
  const isAncestor = (commit: string) => history.has(commit)

  it('compares with the last successful deploy, so a failed run is redone', () => {
    assert.equal(pushBase({lastSuccess: 'aaa111', before: 'bbb222'}, isAncestor), 'aaa111')
  })

  it("falls back to the push's before commit when there was no successful deploy", () => {
    assert.equal(pushBase({before: 'bbb222'}, isAncestor), 'bbb222')
  })

  it('skips a last successful deploy that is no longer in the history', () => {
    assert.equal(pushBase({lastSuccess: 'gone999', before: 'bbb222'}, isAncestor), 'bbb222')
  })

  it('has no base for a new branch or rewritten history', () => {
    const zeros = '0000000000000000000000000000000000000000'
    assert.equal(pushBase({before: zeros}, () => true), undefined)
    assert.equal(pushBase({lastSuccess: 'gone999', before: 'gone998'}, isAncestor), undefined)
    assert.equal(pushBase({}, isAncestor), undefined)
  })

  it('deploys the Studio and the Functions but runs no migration without a base', () => {
    assert.deepEqual(FALLBACK_PLAN, {studio: true, functions: true, migrations: []})
  })
})

describe('formatOutputs', () => {
  it('writes the job outputs the workflow reads', () => {
    assert.equal(
      formatOutputs({studio: true, functions: false, migrations: ['a', 'b']}),
      'studio=true\nfunctions=false\nmigrations=a b',
    )
  })
})
