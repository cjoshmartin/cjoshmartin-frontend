import {Card, Stack, Text} from '@sanity/ui'
import {useEffect, useRef, useState} from 'react'
import {set, useClient, useFormValue, type ObjectInputProps} from 'sanity'

import {isWebUrl, requestLinkMetadata, type LinkMetadata} from '../lib/link-metadata'

/*
 * A link with details read from its page: a source in a Sources block (SOURCES,
 * docs/sources-spec.md) fills its title and publisher, a link in a Link list (LINKLIST,
 * docs/link-list-spec.md) its title. Its fields show as usual, and when its URL is entered or
 * changed, the empty ones of `fill` fill in from the linked page (the site's /api/link-metadata
 * reads it). A filled-in field is never overwritten. A note under the URL says when the page is
 * being read, or that it couldn't be.
 */

/** The fields read from the page. */
export type LinkDetail = keyof LinkMetadata

/** A link object's value: its URL and the details it may fill. */
type LinkValue = {url?: string} & Partial<Record<LinkDetail, string>>

/** Wait after the URL last changed before asking, ms: pasting is one change, typing is many. */
const URL_SETTLE_MS = 600

type Status = 'idle' | 'loading' | 'failed'

/** The patches that fill the link's empty `fill` fields from the page's metadata. */
export function fillPatches(value: LinkValue | undefined, metadata: LinkMetadata, fill: readonly LinkDetail[]) {
  return fill.flatMap((field) => {
    const found = metadata[field]
    return found && !value?.[field] ? [set(found, [field])] : []
  })
}

/** How the note names what's read: "title", "title and publisher". */
export function detailsLabel(fill: readonly LinkDetail[]): string {
  return fill.join(' and ')
}

/** An input for a link object that fills `fill` from the page. */
export function linkDetailsInput(fill: readonly LinkDetail[]) {
  function LinkDetailsObjectInput(props: ObjectInputProps) {
    return <LinkDetailsInput {...props} fill={fill} />
  }
  LinkDetailsObjectInput.displayName = `LinkDetailsInput(${fill.join(',')})`
  return LinkDetailsObjectInput
}

export function LinkDetailsInput(props: ObjectInputProps & {fill: readonly LinkDetail[]}) {
  const {onChange, readOnly, fill} = props
  const value = props.value as LinkValue | undefined
  const documentId = useFormValue(['_id']) as string | undefined
  const dataset = useClient({apiVersion: '2026-11-01'}).config().dataset
  const [status, setStatus] = useState<Status>('idle')

  // The latest value, so the fill only touches fields that are still empty when the page answers.
  const latest = useRef(value)
  latest.current = value
  // The URL last asked about. A source opened with a title already has its details: not asked again.
  const asked = useRef(value?.title ? value.url : undefined)

  const url = value?.url
  const needsDetails = fill.some((field) => !value?.[field])
  useEffect(() => {
    if (readOnly || !needsDetails || !isWebUrl(url) || url === asked.current || !documentId || !dataset) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      asked.current = url
      setStatus('loading')
      requestLinkMetadata({url, documentId, dataset, signal: controller.signal})
        .then((result) => {
          if (controller.signal.aborted) return
          if (!result.ok) return setStatus('failed')
          // The URL changed while the page was read: these details are for another link.
          if (latest.current?.url !== url) return setStatus('idle')
          const patches = fillPatches(latest.current, result.metadata, fill)
          if (patches.length > 0) onChange(patches)
          setStatus(fill.some((field) => result.metadata[field]) ? 'idle' : 'failed')
        })
        .catch(() => {
          if (!controller.signal.aborted) setStatus('failed')
        })
    }, URL_SETTLE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [url, needsDetails, documentId, dataset, readOnly, onChange, fill])

  const note =
    status === 'loading' ? (
      <Text size={1} muted>
        Reading the page for its {detailsLabel(fill)}…
      </Text>
    ) : status === 'failed' ? (
      <Card padding={3} radius={2} tone="caution" border>
        <Text size={1}>
          Couldn&apos;t read the {detailsLabel(fill)} from this page. Fill {fill.length === 1 ? 'it' : 'them'} in by hand.
        </Text>
      </Card>
    ) : null

  // The note goes right under the URL, where the author just pasted.
  const {renderField} = props
  const renderFieldWithNote: ObjectInputProps['renderField'] = (fieldProps) =>
    fieldProps.name === 'url' && note ? (
      <Stack gap={3}>
        {renderField(fieldProps)}
        {note}
      </Stack>
    ) : (
      renderField(fieldProps)
    )
  return props.renderDefault({...props, renderField: renderFieldWithNote})
}
