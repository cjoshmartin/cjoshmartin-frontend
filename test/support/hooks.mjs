/*
 * Module hooks for `npm test` (loaded with `--import`). Node runs the .ts tests by stripping types,
 * which can't load the two other kinds of files a component imports:
 *
 * - .tsx: compiled with the TypeScript compiler the repo already has, JSX to react/jsx-runtime;
 * - .css (CSS modules): every class name maps to itself, so rendered markup carries readable
 *   class names (`styles.container` is "container").
 *
 * It also resolves `next/<name>` imports to `next/<name>.js` (see the resolve hook).
 *
 * Everything else loads as usual.
 */
import { readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
let typescript

const CSS_MODULE = 'export default new Proxy({}, { get: (_, name) => (typeof name === "string" ? name : undefined) })'

registerHooks({
  // `next` has no package "exports", so Node needs the file extension on its subpaths: a component's
  // `import dynamic from 'next/dynamic'` (fine in the Next bundler) resolves here to next/dynamic.js.
  resolve(specifier, context, nextResolve) {
    if (/^next\/[\w-]+$/.test(specifier)) {
      try {
        return nextResolve(`${specifier}.js`, context)
      } catch {
        // Not a file at that path: let Node report it as usual.
      }
    }
    return nextResolve(specifier, context)
  },
  load(url, context, nextLoad) {
    if (url.startsWith('file:') && url.endsWith('.css')) {
      return { format: 'module', source: CSS_MODULE, shortCircuit: true }
    }
    if (url.startsWith('file:') && url.endsWith('.tsx')) {
      typescript ??= require('typescript')
      const fileName = fileURLToPath(url)
      const { outputText } = typescript.transpileModule(readFileSync(fileName, 'utf8'), {
        fileName,
        compilerOptions: {
          jsx: typescript.JsxEmit.ReactJSX,
          module: typescript.ModuleKind.ESNext,
          target: typescript.ScriptTarget.ES2022,
          verbatimModuleSyntax: true,
        },
      })
      return { format: 'module', source: outputText, shortCircuit: true }
    }
    return nextLoad(url, context)
  },
})
