/**
 * Uploads the site's favicon and sets it in the Site settings document (`siteSettings`) of a
 * dataset, unless it already has one: a favicon already set is never changed (edit it in the
 * Studio instead). Stops when Site settings has an unpublished draft, which would otherwise
 * publish over the change.
 *
 * Run from studio/, as the logged-in Sanity user:
 *   npx sanity exec scripts/seed-favicon.ts --with-user-token -- <staging|production> <favicon.png>
 *
 * Until 2026-12-05 the favicon was app/favicon.ico in the Next.js app: one 205x256 picture, which
 * Google did not show because it is not square. Its picture, written as a PNG without metadata
 * (pixel-identical to the icon), was uploaded to both datasets; the site now pads it to square
 * PNGs (sanity/lib/siteSettings.ts).
 */
import {createReadStream} from 'node:fs'
import path from 'node:path'

import {getCliClient} from 'sanity/cli'

import {uploadAsset} from '../functions/privacy/upload'
import {API_VERSION, PRODUCTION_DATASET, STAGING_DATASET} from '../lib/constants'
import {SITE_SETTINGS_ID} from '../schemaTypes/constants'

const [dataset, imagePath] = process.argv.slice(2)
if ((dataset !== STAGING_DATASET && dataset !== PRODUCTION_DATASET) || !imagePath) {
  console.error(
    'Usage: npx sanity exec scripts/seed-favicon.ts --with-user-token -- <staging|production> <favicon.png>',
  )
  process.exit(1)
}

async function main() {
  // getCliClient uses the CLI config's dataset (production) whatever it is given: set it after.
  const client = getCliClient({apiVersion: API_VERSION}).withConfig({dataset})
  if (client.config().dataset !== dataset) throw new Error(`The client is not set to ${dataset}`)

  const settings = await client.fetch<{_rev: string; favicon?: {asset?: unknown}} | null>(
    '*[_id == $id][0]{_rev, favicon}',
    {id: SITE_SETTINGS_ID},
  )
  if (!settings) throw new Error(`${dataset}: there is no Site settings document`)
  if (settings.favicon?.asset) {
    console.log(`${dataset}: Site settings already has a favicon; nothing changed.`)
    return
  }
  const draft = await client.fetch<string | null>('*[_id == $id][0]._id', {
    id: `drafts.${SITE_SETTINGS_ID}`,
  })
  if (draft) {
    throw new Error(
      `${dataset}: Site settings has an unpublished draft; publish or discard it first`,
    )
  }

  // Sanity keeps one asset per file content, so a second run reuses the first upload. uploadAsset
  // extracts no personal metadata (functions/privacy/upload.ts).
  const asset = await uploadAsset(client, 'image', createReadStream(imagePath), {
    filename: 'favicon.png',
  })
  console.log(`${dataset}: favicon ${asset._id} (${path.basename(imagePath)})`)

  await client
    .patch(SITE_SETTINGS_ID)
    .ifRevisionId(settings._rev)
    .setIfMissing({favicon: {_type: 'image', asset: {_type: 'reference', _ref: asset._id}}})
    .commit()
  console.log(`${dataset}: favicon set in the published Site settings.`)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
