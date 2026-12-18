/**
 * cjoshmartin.com/admin opens the Studio's Links page in production (REP-280, AC-2).
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

import { adminRedirect } from '../lib/adminRedirect.ts'

describe('the /admin redirect', () => {
  it('goes to the Links tool of the production workspace, and stays temporary', () => {
    assert.deepEqual(adminRedirect('https://cjoshmartin.sanity.studio'), {
      source: '/admin',
      destination: 'https://cjoshmartin.sanity.studio/production/links',
      permanent: false,
    })
  })

  it('takes the Studio address with or without a final slash', () => {
    assert.equal(
      adminRedirect('https://cjoshmartin.sanity.studio/').destination,
      'https://cjoshmartin.sanity.studio/production/links',
    )
  })

  it('is the redirect next.config.ts serves', () => {
    const config = readFileSync(new URL('../next.config.ts', import.meta.url), 'utf8')
    assert.match(config, /adminRedirect\(sanityStudioUrl\)/)
    assert.doesNotMatch(config, /source: ["']\/admin["']/)
  })
})
