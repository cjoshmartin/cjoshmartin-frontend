/**
 * The Links tool (REP-280), next to Structure, Presentation and Vision in both workspaces. Only
 * logged-in people reach any tool, and the document can only be read when logged in, so the links
 * never show to anyone else. cjoshmartin.com/admin opens it in production.
 */
import {useCallback} from 'react'
import {type Tool, useClient, useCurrentUser} from 'sanity'

import {API_VERSION} from '../../lib/constants.ts'
import {canEditLinks, type LinkGroup, type LinksClient, LINKS_TOOL_NAME, saveGroups} from '../../lib/links.ts'
import {studioIcon} from '../StudioIcon.tsx'
import {LinksPage} from './LinksPage.tsx'
import {useLinksDocument} from './useLinksDocument.ts'

function LinksToolComponent() {
  const client = useClient({apiVersion: API_VERSION})
  const user = useCurrentUser()
  const state = useLinksDocument(client)
  const onSave = useCallback(
    (groups: LinkGroup[], rev: string | undefined) =>
      saveGroups(client as unknown as LinksClient, rev, groups),
    [client],
  )
  return (
    <LinksPage
      state={state}
      onRetry={state.retry}
      onSave={onSave}
      canEdit={canEditLinks(user?.roles)}
      origin={typeof window === 'undefined' ? undefined : window.location.origin}
    />
  )
}

export const linksTool: Tool = {
  name: LINKS_TOOL_NAME,
  title: 'Links',
  icon: studioIcon('link'),
  component: LinksToolComponent,
}
