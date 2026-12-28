import {Card, Stack, Text} from '@sanity/ui'
import {useEffect, useRef, useState} from 'react'
import {set, useClient, useFormValue, type ObjectInputProps} from 'sanity'

import {isWebUrl, requestLinkMetadata, type LinkMetadata} from '../lib/link-metadata'
import type {SourceValue} from '../lib/sources'

/*
 * A source in a Sources block (SOURCES, docs/sources-spec.md): its fields as usual, and when its URL
 * is entered or changed, the empty title and publisher fill in from the linked page (the site's
 * /api/link-metadata reads it). A filled-in field is never overwritten. A note under the URL says
 * when the page is being read, or that it couldn't be.
 */

/** Wait after the URL last changed before asking, ms: pasting is one change, typing is many. */
const URL_SETTLE_MS = 600

type Status = 'idle' | 'loading' | 'failed'

/** The patches that fill the source's empty title and publisher from the page's metadata. */
export function fillPatches(value: Partial<SourceValue> | undefined, metadata: LinkMetadata) {
  return [
    ...(metadata.title && !value?.title ? [set(metadata.title, ['title'])] : []),
    ...(metadata.publisher && !value?.publisher ? [set(metadata.publisher, ['publisher'])] : []),
  ]
}

export function SourceInput(props: ObjectInputProps) {
  const {onChange, readOnly} = props
  const value = props.value as Partial<SourceValue> | undefined
  const documentId = useFormValue(['_id']) as string | undefined
  const dataset = useClient({apiVersion: '2026-11-01'}).config().dataset
  const [status, setStatus] = useState<Status>('idle')

  // The latest value, so the fill only touches fields that are still empty when the page answers.
  const latest = useRef(value)
  latest.current = value
  // The URL last asked about. A source opened with a title already has its details: not asked again.
  const asked = useRef(value?.title ? value.url : undefined)

  const url = value?.url
  const needsDetails = !value?.title || !value?.publisher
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
          const patches = fillPatches(latest.current, result.metadata)
          if (patches.length > 0) onChange(patches)
          setStatus(result.metadata.title || result.metadata.publisher ? 'idle' : 'failed')
        })
        .catch(() => {
          if (!controller.signal.aborted) setStatus('failed')
        })
    }, URL_SETTLE_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [url, needsDetails, documentId, dataset, readOnly, onChange])

  const note =
    status === 'loading' ? (
      <Text size={1} muted>
        Reading the page for its title and publisher…
      </Text>
    ) : status === 'failed' ? (
      <Card padding={3} radius={2} tone="caution" border>
        <Text size={1}>Couldn&apos;t read the title and publisher from this page. Fill them in by hand.</Text>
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
