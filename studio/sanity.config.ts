import {StreamLanguage} from '@codemirror/language'
import {codeInput} from '@sanity/code-input'
import {visionTool} from '@sanity/vision'
import type {ComponentType} from 'react'
import {defineConfig, defineSingleton, type WorkspaceOptions} from 'sanity'
import {presentationTool} from 'sanity/presentation'
import {structureTool} from 'sanity/structure'

import {withConvertedVideoPicker} from './components/ConvertedVideoSource'
import {DocumentInput} from './components/DocumentInput'
import {StudioNavbar} from './components/navbar/StudioNavbar'
import {studioIcon} from './components/StudioIcon'
import {StudioLayout} from './components/StudioLayout'
import {linksTool} from './components/links/LinksTool'
import {
  API_VERSION,
  PRODUCTION_DATASET,
  PROJECT_ID,
  SITE_URL,
  STAGING_DATASET,
  VERCEL_PREVIEW_ORIGIN,
} from './lib/constants'
import {singletonActions, singletonBadges} from './lib/singleton-document'
import {resolve} from './presentation/resolve'
import {HOME_PAGE_ID, schemaTypes, SITE_SETTINGS_ID} from './schemaTypes'
import {structure} from './structure'
import {newDocumentOptions, templates} from './structure/templates'
import {installStudioCss} from './theme/install'
import {studioTheme} from './theme/theme'
import type {StudioWorkspace} from './theme/tokens'

installStudioCss()

/**
 * Site the Presentation tool opens. Defaults to production; set SANITY_STUDIO_PREVIEW_URL
 * (for example http://localhost:3000) when running `sanity dev` against a local Next.js app.
 */
const PREVIEW_URL = process.env.SANITY_STUDIO_PREVIEW_URL || SITE_URL

/**
 * Origins allowed to talk to Presentation: local dev, this project's Vercel preview deployments
 * and the live site. Any allowed origin can read drafts through the preview iframe, so Vercel is
 * limited to this project and team instead of every *.vercel.app site.
 */
const PREVIEW_ORIGINS = [
  'http://localhost:*',
  VERCEL_PREVIEW_ORIGIN,
  'https://cjoshmartin.com',
  'https://www.cjoshmartin.com',
]

interface WorkspaceSettings {
  name: StudioWorkspace
  dataset: string
  subtitle: string
  icon: ComponentType
}

/** Both workspaces share the schema, structure and plugins; the dataset and the accent differ. */
function workspace({name, dataset, subtitle, icon}: WorkspaceSettings): WorkspaceOptions {
  return {
    name,
    basePath: `/${name}`,
    title: 'cjoshmartin.com',
    subtitle,
    icon,
    projectId: PROJECT_ID,
    dataset,
    theme: studioTheme(name),
    studio: {components: {layout: StudioLayout, navbar: StudioNavbar}},
    plugins: [
      structureTool({structure}),
      presentationTool({
        previewUrl: {
          initial: PREVIEW_URL,
          previewMode: {enable: '/api/draft-mode/enable'},
        },
        allowOrigins: PREVIEW_ORIGINS,
        resolve,
      }),
      visionTool({defaultApiVersion: API_VERSION, defaultDataset: dataset}),
      codeInput({
        codeModes: [
          {
            name: 'cpp',
            loader: () =>
              import('@codemirror/legacy-modes/mode/clike').then(({cpp}) =>
                StreamLanguage.define(cpp),
              ),
          },
        ],
      }),
    ],
    // The Links page (REP-280), after Structure, Presentation and Vision.
    tools: (prev) => [...prev, linksTool],
    schema: {types: schemaTypes, templates},
    // Restarts stuck video conversions while a document that can hold videos is open, and turns
    // on focus mode when a document opens. A video's "Select" opens the converted videos with
    // their posters (VIDEOTHUMBS); uploading is unchanged.
    form: {
      components: {input: DocumentInput},
      file: {assetSources: (prev) => withConvertedVideoPicker(prev)},
    },
    document: {
      newDocumentOptions,
      singletons: [
        defineSingleton({
          documentId: HOME_PAGE_ID,
          schemaType: 'homePage',
          title: 'Home',
          icon: studioIcon('terminal'),
        }),
        defineSingleton({
          documentId: SITE_SETTINGS_ID,
          schemaType: 'siteSettings',
          title: 'Site settings',
          icon: studioIcon('settings'),
        }),
      ],
      // Home and Site settings can never be deleted, duplicated or unpublished, and say so.
      actions: (prev, context) => singletonActions(prev, context.schemaType),
      badges: (prev, context) => singletonBadges(prev, context.schemaType),
    },
  }
}

export default defineConfig([
  workspace({
    name: 'production',
    dataset: PRODUCTION_DATASET,
    subtitle: 'Production (live site)',
    icon: studioIcon('world'),
  }),
  workspace({
    name: 'staging',
    dataset: STAGING_DATASET,
    subtitle: 'Staging (test copy)',
    icon: studioIcon('rocket'),
  }),
])
