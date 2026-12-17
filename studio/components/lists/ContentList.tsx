/**
 * The document lists of the sidebar (REP-237). One component draws every list: Sanity's own list
 * can't show the audience's empty state or a sort button with the current order, and it can't
 * tell a Maker post from a Developer one when a document is opened from search.
 */
import {AddIcon} from '@sanity/icons/Add'
import {SortIcon} from '@sanity/icons/Sort'
import {Box, Button, Flex, Spinner, Stack, Text} from '@sanity/ui'
import {Menu, MenuButton, MenuItem} from '@sanity/ui/menu'
import {type ComponentProps, type ReactNode, useCallback, useMemo, useState} from 'react'
import {
  DocumentStatusIndicator,
  IntentButton,
  Preview,
  PreviewCard,
  type SchemaType,
  useClient,
  useSchema,
} from 'sanity'
import {usePaneRouter} from 'sanity/structure'

import {
  type ContentListSpec,
  createLabel,
  emptyDetail,
  emptyMessage,
  initialSort,
  type ListRow,
  listRows,
  type SortKey,
  sortStorageKey,
} from '../../lib/content-lists.ts'
import {API_VERSION} from '../../lib/constants.ts'
import {PaneHeaderSlot} from './PaneHeaderSlot.tsx'
import {type ListState, useListDocuments} from './useListDocuments.ts'

/** The status dots only read whether a copy exists and its `_updatedAt`. */
type StatusDocument = ComponentProps<typeof DocumentStatusIndicator>['draft']

export interface ContentListProps {
  options?: Record<string, unknown>
  childItemId?: string
  isActive?: boolean
}

function readSort(spec: ContentListSpec): SortKey {
  try {
    return initialSort(spec, window.localStorage.getItem(sortStorageKey(spec)))
  } catch {
    return initialSort(spec, null)
  }
}

function useSort(spec: ContentListSpec): [SortKey, (sort: SortKey) => void] {
  const [sort, setSort] = useState(() => readSort(spec))
  const choose = useCallback(
    (next: SortKey) => {
      setSort(next)
      try {
        window.localStorage.setItem(sortStorageKey(spec), next)
      } catch {
        // Private windows may refuse storage; the order then lasts until the page reloads.
      }
    },
    [spec],
  )
  return [sort, choose]
}

export function SortButton({
  spec,
  sort,
  onSort,
  compact = false,
}: {
  spec: ContentListSpec
  sort: SortKey
  onSort: (sort: SortKey) => void
  /** Icon only, for narrow panes. The menu still marks the current order. */
  compact?: boolean
}) {
  const current = spec.sorts.find((option) => option.key === sort) ?? spec.sorts[0]!
  return (
    <MenuButton
      id={`${spec.id}-sort`}
      button={
        <Button
          className="studio-sort-button"
          mode="bleed"
          icon={SortIcon}
          text={compact ? undefined : current.title}
          fontSize={1}
          padding={compact ? 3 : 2}
          title={`Sort ${spec.plural}: ${current.title}`}
          aria-label={`Sort ${spec.plural}: ${current.title}`}
        />
      }
      menu={
        <Menu>
          {spec.sorts.map((option) => (
            <MenuItem
              key={option.key}
              text={option.title}
              pressed={option.key === sort}
              onClick={() => onSort(option.key)}
            />
          ))}
        </Menu>
      }
      popover={{portal: true, placement: 'bottom-end'}}
    />
  )
}

function CreateButton({spec}: {spec: ContentListSpec}) {
  return (
    <IntentButton
      intent="create"
      params={{type: spec.schemaType, template: spec.templateId}}
      icon={AddIcon}
      text={createLabel(spec)}
      tone="primary"
      mode="default"
    />
  )
}

export interface ContentListViewProps {
  spec: ContentListSpec
  state: ListState
  rows: ListRow[]
  onRetry: () => void
  renderRow: (row: ListRow) => ReactNode
  createButton: ReactNode
}

/** The list's body for each state: loading, error, empty and rows. */
export function ContentListView({
  spec,
  state,
  rows,
  onRetry,
  renderRow,
  createButton,
}: ContentListViewProps) {
  if (state.status === 'loading') {
    return (
      <Flex align="center" justify="center" padding={5} data-list-state="loading">
        <Spinner muted />
      </Flex>
    )
  }
  if (state.status === 'error') {
    return (
      <Stack gap={4} padding={4} data-list-state="error">
        <Text size={1}>Couldn&apos;t load the {spec.plural}.</Text>
        <Text size={1} muted>
          {state.error instanceof Error ? state.error.message : 'The request failed.'}
        </Text>
        <Box>
          <Button text="Try again" mode="ghost" onClick={onRetry} />
        </Box>
      </Stack>
    )
  }
  if (rows.length === 0) {
    const detail = emptyDetail(spec, state.documents)
    return (
      <Stack gap={4} padding={4} data-list-state="empty">
        <Stack gap={3}>
          <Text size={1}>{emptyMessage(spec)}</Text>
          {detail && (
            <Text size={1} muted>
              {detail}
            </Text>
          )}
        </Stack>
        <Box>{createButton}</Box>
      </Stack>
    )
  }
  return (
    <Stack gap={1} padding={2} data-list-state="ready">
      {rows.map((row) => (
        <Box key={row.id}>{renderRow(row)}</Box>
      ))}
    </Stack>
  )
}

function ContentListRow({
  row,
  schemaType,
  selected,
  pressed,
}: {
  row: ListRow
  schemaType: SchemaType
  selected: boolean
  pressed: boolean
}) {
  const {ChildLink} = usePaneRouter()
  const value = useMemo(() => ({_id: row.value._id, _type: row.schemaType}), [row])
  return (
    <PreviewCard
      as={ChildLink}
      childId={row.id}
      childParameters={{type: row.schemaType}}
      data-as="a"
      __unstable_focusRing
      pressed={pressed}
      selected={selected}
      sizing="border"
      tone="inherit"
    >
      <Preview
        schemaType={schemaType}
        value={value}
        layout="default"
        status={
          <DocumentStatusIndicator
            draft={row.draft as StatusDocument}
            published={row.published as StatusDocument}
          />
        }
      />
    </PreviewCard>
  )
}

/** A Structure component pane. Its `options.spec` says which list it is. */
export function ContentList({options, childItemId, isActive}: ContentListProps) {
  const spec = options?.spec as ContentListSpec
  const client = useClient({apiVersion: API_VERSION})
  const schemaType = useSchema().get(spec.schemaType)
  const [sort, setSort] = useSort(spec)
  const state = useListDocuments(client, spec.schemaType)
  const rows = useMemo(
    () => (state.status === 'ready' ? listRows(state.documents, spec, sort) : []),
    [state, spec, sort],
  )

  return (
    <>
      <PaneHeaderSlot>
        {(compact) => <SortButton spec={spec} sort={sort} onSort={setSort} compact={compact} />}
      </PaneHeaderSlot>
      <ContentListView
        spec={spec}
        state={state}
        rows={rows}
        onRetry={state.retry}
        createButton={<CreateButton spec={spec} />}
        renderRow={(row) =>
          schemaType && (
            <ContentListRow
              row={row}
              schemaType={schemaType}
              selected={!!isActive && childItemId === row.id}
              pressed={!isActive && childItemId === row.id}
            />
          )
        }
      />
    </>
  )
}
