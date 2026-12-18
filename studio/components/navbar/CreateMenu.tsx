import {Box, Button, Dialog, Stack, Text, TextInput, useClickOutsideEvent} from '@sanity/ui'
import {Popover} from '@sanity/ui/popover'
import {
  createElement,
  type KeyboardEvent,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import {useTemplatePermissions, useWorkspace} from 'sanity'
import {useRouter} from 'sanity/router'

import {
  CREATE_FOOTNOTE,
  type CreateEntry,
  createEntries,
  filterCreateEntries,
  type NavbarLayout,
} from '../../lib/navbar.ts'
import {studioIcon} from '../StudioIcon.tsx'

const PlusIcon = studioIcon('plus')

/** The entries of "+ Create", with whether you may create each one. */
function useCreateEntries(): {entries: CreateEntry[]; allowed: (templateId: string) => boolean} {
  const {templates} = useWorkspace()
  const entries = useMemo(() => createEntries(templates), [templates])
  const templateItems = useMemo(
    () =>
      entries.map((entry) => ({
        type: 'initialValueTemplateItem' as const,
        id: entry.templateId,
        templateId: entry.templateId,
        schemaType: entry.schemaType,
      })),
    [entries],
  )
  const [permissions] = useTemplatePermissions({templateItems})
  const allowed = useCallback(
    (templateId: string) => {
      const permission = permissions?.find((item) => item.templateId === templateId)
      // Until the grants load, entries stay usable; Sanity checks again when the document opens.
      return permission ? permission.granted : true
    },
    [permissions],
  )
  return {entries, allowed}
}

/** Moves focus up or down the list of entries with the arrow keys. */
function moveFocus(list: HTMLElement | null, step: 1 | -1) {
  if (!list) return
  const items = [...list.querySelectorAll<HTMLButtonElement>('button:not([disabled])')]
  if (items.length === 0) return
  const index = items.indexOf(document.activeElement as HTMLButtonElement)
  const next = index === -1 ? (step === 1 ? 0 : items.length - 1) : index + step
  items[(next + items.length) % items.length]?.focus()
}

/** The filter field, the entries and the footnote. Used in the menu and in the dialogs. */
export function CreateMenuContent({onChoose}: {onChoose: () => void}) {
  const {entries, allowed} = useCreateEntries()
  const router = useRouter()
  const [query, setQuery] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // The menu opens to type in it, like Sanity's own. The popover mounts in a portal a frame later.
  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])
  const shown = useMemo(() => filterCreateEntries(entries, query), [entries, query])

  const create = (entry: CreateEntry) => {
    onChoose()
    router.navigateIntent('create', {type: entry.schemaType, template: entry.templateId})
  }

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      moveFocus(listRef.current, event.key === 'ArrowDown' ? 1 : -1)
    }
    if (event.key === 'Enter' && event.target instanceof HTMLInputElement && shown[0]) {
      event.preventDefault()
      const first = shown.find((entry) => allowed(entry.templateId))
      if (first) create(first)
    }
  }

  return (
    <CreateMenuView
      entries={shown}
      allowed={allowed}
      query={query}
      onQueryChange={setQuery}
      onCreate={create}
      onKeyDown={onKeyDown}
      inputRef={inputRef}
      listRef={listRef}
    />
  )
}

/**
 * The menu's filter field, entries and footnote, drawn from plain data. Entries you may not create
 * are disabled.
 */
export function CreateMenuView({
  entries,
  allowed,
  query,
  onQueryChange,
  onCreate,
  onKeyDown,
  inputRef,
  listRef,
}: {
  entries: CreateEntry[]
  allowed: (templateId: string) => boolean
  query: string
  onQueryChange: (query: string) => void
  onCreate: (entry: CreateEntry) => void
  onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
  inputRef?: Ref<HTMLInputElement>
  listRef?: Ref<HTMLDivElement>
}) {
  const listId = useId()
  return (
    <Stack className="studio-create" onKeyDown={onKeyDown} data-testid="studio-create-menu">
      <Box padding={1}>
        <TextInput
          ref={inputRef}
          placeholder="Search"
          aria-label="Filter the document types"
          aria-controls={listId}
          value={query}
          onChange={(event) => onQueryChange(event.currentTarget.value)}
        />
      </Box>
      <div className="studio-create__list" id={listId} ref={listRef} role="list">
        {entries.map((entry) => {
          const granted = allowed(entry.templateId)
          return (
            <div role="listitem" key={entry.templateId}>
              <button
                type="button"
                className="studio-create__item"
                disabled={!granted}
                title={granted ? undefined : 'You don’t have permission to create this'}
                onClick={() => onCreate(entry)}
                data-template={entry.templateId}
              >
                {createElement(studioIcon(entry.icon), {className: 'studio-create__icon'})}
                <span className="studio-create__title">{entry.title}</span>
                {entry.label && <span className="studio-create__label">{entry.label}</span>}
              </button>
            </div>
          )
        })}
        {entries.length === 0 && (
          <Box padding={3}>
            <Text size={1} muted>
              Nothing matches “{query}”.
            </Text>
          </Box>
        )}
      </div>
      <Box padding={3} className="studio-create__footnote">
        <Text size={1} muted>
          {CREATE_FOOTNOTE}
        </Text>
      </Box>
    </Stack>
  )
}

/**
 * "+ Create": a menu under the button on laptops, a dialog on tablets and a full-screen dialog on
 * phones. Phones and tablets show only `+`.
 */
export function CreateMenu({
  showLabel,
  variant,
}: {
  showLabel: boolean
  variant: NavbarLayout['createMenu']
}) {
  const [open, setOpen] = useState(false)
  const [button, setButton] = useState<HTMLButtonElement | null>(null)
  const [popover, setPopover] = useState<HTMLDivElement | null>(null)
  const close = useCallback(() => setOpen(false), [])
  const closeAndFocus = useCallback(() => {
    setOpen(false)
    button?.focus()
  }, [button])

  useClickOutsideEvent(variant === 'menu' && open ? close : undefined, () => [button, popover])

  // Escape closes the menu wherever the focus is, and gives the focus back to the button.
  useEffect(() => {
    if (!open || variant !== 'menu') return undefined
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') closeAndFocus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, variant, closeAndFocus])

  const trigger = (
    <Button
      ref={setButton}
      className="studio-create-button"
      icon={PlusIcon}
      text={showLabel ? 'Create' : undefined}
      tone="primary"
      selected={open}
      aria-label="Create a document"
      aria-haspopup={variant === 'menu' ? 'true' : 'dialog'}
      aria-expanded={open}
      onClick={() => setOpen((value) => !value)}
      data-testid="studio-create-button"
    />
  )

  if (variant === 'menu') {
    return (
      <Popover
        ref={setPopover}
        open={open}
        portal
        placement="bottom-start"
        constrainSize
        content={
          // Mounted only while open, so the filter starts empty and the list leaves the page.
          open ? (
            <Box className="studio-create-popover">
              <CreateMenuContent onChoose={close} />
            </Box>
          ) : null
        }
      >
        {trigger}
      </Popover>
    )
  }

  return (
    <>
      {trigger}
      {open && (
        <Dialog
          id="studio-create-dialog"
          header="Create"
          onClose={closeAndFocus}
          width={1}
          position={variant === 'fullscreen' ? 'fixed' : undefined}
          className={variant === 'fullscreen' ? 'studio-create-dialog--fullscreen' : undefined}
        >
          <CreateMenuContent onChoose={close} />
        </Dialog>
      )}
    </>
  )
}
