/*
 * Module hook for `npm test` (loaded with `--import`). tsx compiles .ts and .tsx, but can't load
 * CSS, and the schema now imports a component that imports some (the testimonial card's CSS module
 * and the IBM Plex Mono font). Every .css file loads as a CSS module whose class names map to
 * themselves.
 */
import {registerHooks} from 'node:module'

const CSS_MODULE = 'export default new Proxy({}, {get: (_, name) => (typeof name === "string" ? name : undefined)})'

registerHooks({
  load(url, context, nextLoad) {
    if (url.startsWith('file:') && url.endsWith('.css')) {
      return {format: 'module', source: CSS_MODULE, shortCircuit: true}
    }
    return nextLoad(url, context)
  },
})
