/**
 * The comments section on blog posts and projects (app/blog/[slug]/Comments.tsx): giscus, with one
 * GitHub Discussion per page path. @giscus/react renders nothing until it mounts in a browser, so
 * the tests check the element Comments returns: the Giscus component and the props it gets.
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import Giscus, { type GiscusProps } from '@giscus/react'
import type { ReactElement } from 'react'

import Comments, { GISCUS_CONFIG, commentsTerm } from '../app/blog/[slug]/Comments.tsx'

/** The Giscus element inside the comments section Comments returns. */
function render(section: 'blog' | 'projects', slug: string): ReactElement<GiscusProps> {
  const wrapper = Comments({ section, slug }) as ReactElement<{ children: ReactElement<GiscusProps> }>
  return wrapper.props.children
}

describe('Comments', () => {
  it('builds the discussion term from the route, without a leading or trailing slash', () => {
    assert.equal(commentsTerm('blog', 'my-post'), 'blog/my-post')
    assert.equal(commentsTerm('projects', 'my-project'), 'projects/my-project')
  })

  it('renders giscus, not Disqus', () => {
    assert.equal(render('blog', 'my-post').type, Giscus)
  })

  it('loads the giscus discussion whose title is exactly the page path', () => {
    const { props } = render('blog', 'my-post')
    assert.equal(props.mapping, 'specific')
    assert.equal(props.term, 'blog/my-post')
    assert.equal(props.strict, '1')
    assert.equal(props.repo, GISCUS_CONFIG.repo)
    assert.equal(props.repoId, GISCUS_CONFIG.repoId)
    assert.equal(props.category, GISCUS_CONFIG.category)
    assert.equal(props.categoryId, GISCUS_CONFIG.categoryId)
  })

  it('gives a project its own thread under /projects', () => {
    assert.equal(render('projects', 'my-project').props.term, 'projects/my-project')
  })
})
