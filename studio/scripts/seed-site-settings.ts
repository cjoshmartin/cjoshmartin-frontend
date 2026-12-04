/**
 * Creates the Site settings document (`siteSettings`) in a dataset, with the site's text as the
 * owner last set it (2026-12-04: Fishers, Indiana, and a site description short enough for search
 * results), and uploads its default social image. An existing Site settings document is never
 * changed: edit it in the Studio instead.
 *
 * Run from studio/, as the logged-in Sanity user:
 *   npx sanity exec scripts/seed-site-settings.ts --with-user-token -- <staging|production> <image.jpg>
 *
 * The image was the site's hot-linked default until then: the Unsplash photo
 * photo-1488590528505-98d2b5aba04b, 1200x630 JPEG
 * (https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?fm=jpg&fit=crop&w=1200&h=630&q=80).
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
    'Usage: npx sanity exec scripts/seed-site-settings.ts --with-user-token -- <staging|production> <image.jpg>',
  )
  process.exit(1)
}

/** The SEO of one of the pages that are not documents. */
function page(title: string, description?: string) {
  return {_type: 'seo', title, ...(description ? {description} : {})}
}

const LISTS_BY = 'by Josh Martin, a freelance programmer in Fishers, Indiana'

async function main() {
  // getCliClient uses the CLI config's dataset (production) whatever it is given: set it after.
  const client = getCliClient({apiVersion: API_VERSION}).withConfig({dataset})
  if (client.config().dataset !== dataset) throw new Error(`The client is not set to ${dataset}`)
  const existing = await client.fetch<string | null>('*[_id == $id][0]._id', {id: SITE_SETTINGS_ID})
  if (existing) {
    console.log(`${dataset}: Site settings already exists; nothing changed.`)
    return
  }

  // Sanity keeps one asset per file content, so a second run reuses the first upload. uploadAsset
  // extracts no personal metadata (functions/privacy/upload.ts).
  const asset = await uploadAsset(client, 'image', createReadStream(imagePath), {
    filename: 'default-social-image.jpg',
  })
  console.log(`${dataset}: default image ${asset._id} (${path.basename(imagePath)})`)

  await client.createIfNotExists({
    _id: SITE_SETTINGS_ID,
    _type: 'siteSettings',
    siteName: "Josh Martin's Website",
    siteDescription:
      'The work of Josh Martin, a freelance programmer in Fishers, Indiana who can build your next mobile app, web application or embedded project.',
    defaultImage: {
      _type: 'imageWithAlt',
      asset: {_type: 'reference', _ref: asset._id},
      alt: 'Code on a laptop screen',
    },
    blogSection: 'Blog',
    projectsSection: 'Projects',
    blogPage: page(
      'Blog',
      `Blog posts ${LISTS_BY}, about software development and the projects behind this site.`,
    ),
    projectsPage: page(
      'All Projects',
      `Client and personal projects ${LISTS_BY}: mobile apps, web applications and embedded projects.`,
    ),
    clientProjectsPage: page(
      'Client Projects',
      `Client projects ${LISTS_BY}: mobile apps, web applications and embedded projects.`,
    ),
    personalProjectsPage: page(
      'Personal Projects',
      `Personal projects ${LISTS_BY}: mobile apps, web applications and embedded projects.`,
    ),
    startAProjectPage: page(
      'Start a Project',
      'Start a project with Josh Martin, a freelance programmer in Fishers, Indiana who can build your next mobile app, web application or embedded project.',
    ),
    screenPage: page('Projects Screen'),
    settingsPage: page('Settings'),
    asciiPage: page('ASCII Art'),
  })
  console.log(`${dataset}: Site settings created and published.`)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
