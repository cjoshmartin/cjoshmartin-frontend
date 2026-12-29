/**
 * CAROUSEL: the Studio's video conversion watcher (components/VideoConversionWatcher.tsx) checks
 * carousel videos too. Its query, run with groq-js on a sample post, returns the body's video
 * blocks and each carousel's videos, and watchedVideos gives each its patch path.
 */
import assert from 'node:assert/strict'
import {describe, it} from 'node:test'

import {evaluate, parse} from 'groq-js'

import {videoBlocksQuery, watchedVideos, type StoredMember} from '../components/VideoConversionWatcher'

const file = (ref: string) => ({_type: 'file', asset: {_type: 'reference', _ref: ref}})
const post = {
  _id: 'drafts.blogPost-1',
  _rev: 'r1',
  _type: 'blogPost',
  body: [
    {_type: 'block', _key: 't', children: []},
    {_type: 'video', _key: 'b', file: file('file-a-mov')},
    {
      _type: 'carousel',
      _key: 'c',
      images: [
        {_type: 'carouselImage', _key: 'i', asset: {_type: 'reference', _ref: 'image-x-1x1-png'}},
        {_type: 'carouselVideo', _key: 'v', file: file('file-b-mov')},
      ],
    },
  ],
}

describe('video conversion watcher, carousel videos (CAROUSEL)', () => {
  it('reads body videos and carousel videos, and patches each at its own path', async () => {
    const tree = parse(videoBlocksQuery(['body']))
    const [doc] = (await (await evaluate(tree, {dataset: [post], params: {ids: [post._id]}})).get()) as Array<{fields: Record<string, StoredMember[]>}>
    const found = watchedVideos('body', doc!.fields.body!)
    assert.deepEqual(
      found.map(({path, id, block}) => ({path, id, file: block.file?.asset?._ref})),
      [
        {path: 'body[_key=="b"]', id: 'body:b', file: 'file-a-mov'},
        {path: 'body[_key=="c"].images[_key=="v"]', id: 'body:c:v', file: 'file-b-mov'},
      ],
    )
  })

  it('skips members without a key, and carousels without videos', () => {
    assert.deepEqual(watchedVideos('body', [{_type: 'video'}, {_type: 'carousel', _key: 'c', videos: null}]), [])
  })
})
