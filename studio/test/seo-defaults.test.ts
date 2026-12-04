/**
 * The empty SEO fields show what the site uses instead. The Studio keeps its own copy of the
 * site's default text, so these tests also check the copy against the Next.js app's.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import site from '../../app/components/SEO/index'
import {SITE_DESCRIPTION, SITE_NAME, seoDefaults} from '../lib/seo-defaults'

describe('SEO defaults', () => {
  it("match the Next.js app's site name and default description", () => {
    assert.equal(SITE_NAME, site.sitename)
    assert.equal(SITE_DESCRIPTION, site.defaultDescription)
  })

  it('use the title and intro of a blog post or project', () => {
    for (const _type of ['blogPost', 'project']) {
      assert.deepEqual(seoDefaults({_type, title: 'A title', intro: 'An intro.'}), {
        title: 'A title',
        description: 'An intro.',
      })
      assert.deepEqual(seoDefaults({_type}), {title: undefined, description: undefined})
      assert.deepEqual(seoDefaults({_type, title: '  ', intro: ''}), {
        title: undefined,
        description: undefined,
      })
    }
  })

  it("use the site's default description on the home page, and the site name without a title", () => {
    assert.deepEqual(seoDefaults({_type: 'homePage', title: 'Home'}), {
      title: 'Home',
      description: SITE_DESCRIPTION,
    })
    assert.deepEqual(seoDefaults({_type: 'homePage'}), {
      title: SITE_NAME,
      description: SITE_DESCRIPTION,
    })
  })

  it("use a flex page's title and the site's default description", () => {
    assert.deepEqual(seoDefaults({_type: 'flexPage', title: 'Portfolio', intro: 'ignored'}), {
      title: 'Portfolio',
      description: SITE_DESCRIPTION,
    })
  })

  it('give nothing for other types or no document', () => {
    assert.deepEqual(seoDefaults({_type: 'person', title: 'Josh'}), {})
    assert.deepEqual(seoDefaults(undefined), {})
  })
})
