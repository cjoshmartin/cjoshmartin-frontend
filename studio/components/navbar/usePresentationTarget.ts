import {useEffect, useMemo, useState} from 'react'
import {isObservable, map, of, switchMap} from 'rxjs'
import {useDocumentStore, usePerspective, useWorkspace} from 'sanity'
import type {DocumentLocationsState} from 'sanity/presentation'
import {useRouterState} from 'sanity/router'

import {firstLocationHref, openDocumentId, presentationIntentParams} from '../../lib/presentation-tab'
import {locations} from '../../presentation/resolve'

/** The open document's type, in the perspective the Studio shows (a draft before it is published). */
const TYPE_QUERY = /* groq */ `*[_id == $id][0]._type`

export interface PresentationTarget {
  /** The Presentation tool's name, for its tab's path. */
  toolName: string
  /** The edit intent that opens Presentation on the open document's page. */
  params: Record<string, string>
}

/**
 * Where the Presentation tab opens (lib/presentation-tab.ts): the page of the document open in
 * Structure, from its "Used on" links, or nothing (Sanity's own tab) when no open document has a
 * page.
 */
export function usePresentationTarget(): PresentationTarget | undefined {
  const {tools} = useWorkspace()
  const state = useRouterState() as Record<string, unknown> | undefined
  const documentStore = useDocumentStore()
  const {perspectiveStack} = usePerspective()

  const toolName = tools.find(
    (tool) => (tool as {__internalApplicationType?: string}).__internalApplicationType === 'sanity/presentation',
  )?.name
  const id = toolName && state?.tool !== toolName ? openDocumentId(state) : undefined
  // The stack is a new array on each render; its contents decide when to look again.
  const stackKey = perspectiveStack.join(',')
  const stack = useMemo(() => perspectiveStack, [stackKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const [target, setTarget] = useState<PresentationTarget>()
  useEffect(() => {
    setTarget(undefined)
    if (!id || !toolName) return undefined
    const subscription = documentStore
      .listenQuery(TYPE_QUERY, {id}, {perspective: stack})
      .pipe(
        switchMap((type: unknown) => {
          if (typeof type !== 'string') return of(undefined)
          const resolved = locations({id, type, version: undefined, perspectiveStack: stack}, {documentStore})
          const located = isObservable(resolved) ? resolved : of(resolved as DocumentLocationsState | null | undefined)
          return located.pipe(
            map((locationState) => {
              const href = firstLocationHref(locationState)
              return href ? {toolName, params: presentationIntentParams({id, type}, href, toolName)} : undefined
            }),
          )
        }),
      )
      .subscribe(setTarget)
    return () => subscription.unsubscribe()
  }, [id, toolName, documentStore, stack])

  return target
}
