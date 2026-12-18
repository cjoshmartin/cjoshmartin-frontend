/**
 * The Links page (REP-280): every link for running the site, in groups, and an edit mode to change
 * them. It gets the document and a save function from LinksTool, so tests can draw it without a
 * Studio.
 */
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import {CSS} from '@dnd-kit/utilities'
import {
  type CSSProperties,
  type FormEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'

import {
  displayUrl,
  hasErrors,
  type LinkErrors,
  linkEdits,
  type LinkGroup,
  linkHref,
  type LinkInput,
  LINKS_TEXT,
  linkTarget,
  saveMessage,
  type SaveOutcome,
  type StudioLink,
  validateGroupTitle,
  validateLink,
} from '../../lib/links.ts'
import {studioIcon} from '../StudioIcon.tsx'
import type {LinksState} from './useLinksDocument.ts'

const ExternalIcon = studioIcon('external-link')

export type SaveLinks = (groups: LinkGroup[], rev: string | undefined) => Promise<SaveOutcome>

export interface LinksPageProps {
  state: LinksState
  onRetry: () => void
  onSave: SaveLinks
  canEdit: boolean
  /** The Studio's own origin, so links into the hosted Studio stay in this one. */
  origin?: string
  /** Starts in edit mode. For tests and screenshots. */
  initialEditing?: boolean
}

/** What the page shows and saves: the document, or what was just saved before it echoes back. */
interface Shown {
  groups: LinkGroup[]
  rev: string | undefined
}

export function LinksPage({
  state,
  onRetry,
  onSave,
  canEdit,
  origin,
  initialEditing = false,
}: LinksPageProps) {
  const [editing, setEditing] = useState(initialEditing && canEdit)
  const [local, setLocal] = useState<Shown | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const document = state.status === 'ready' ? state.document : null
  const serverRev = document?._rev
  // A newer version from the server (another tab, someone else, or this save's echo) wins.
  useEffect(() => {
    setLocal((current) => (current && current.rev === serverRev ? current : null))
  }, [serverRev])

  const shown: Shown = local ?? {groups: document?.groups ?? [], rev: serverRev}

  /** Saves `groups` over what the page shows. Resolves true when it went through. */
  async function save(groups: LinkGroup[]): Promise<boolean> {
    setBusy(true)
    setMessage(null)
    const before = shown
    setLocal({groups, rev: before.rev})
    const outcome = await onSave(groups, before.rev)
    setBusy(false)
    if (outcome.result === 'saved') {
      setLocal({groups, rev: outcome.rev})
      return true
    }
    // Back to the server's version; on a conflict, that's the newer one.
    setLocal(null)
    setMessage(saveMessage(outcome.result))
    return false
  }

  return (
    <div className="studio-links" data-testid="links-page" data-editing={editing || undefined}>
      <div className="studio-links__inner">
        <header className="studio-links__header">
          <h1 className="studio-links__title">{LINKS_TEXT.title}</h1>
          {canEdit && state.status === 'ready' && (
            <div className="studio-links__header-actions">
              {busy && <span className="studio-links__saving">Saving…</span>}
              <button
                type="button"
                className={editing ? 'studio-links__button studio-links__button--primary' : 'studio-links__button'}
                onClick={() => {
                  setEditing(!editing)
                  setMessage(null)
                }}
              >
                {editing ? LINKS_TEXT.done : LINKS_TEXT.edit}
              </button>
            </div>
          )}
        </header>
        <p className="studio-links__intro">{editing ? LINKS_TEXT.editing : LINKS_TEXT.intro}</p>
        {!canEdit && state.status === 'ready' && <p className="studio-links__note">{LINKS_TEXT.readOnly}</p>}
        {message && (
          <div className="studio-links__message" role="alert">
            <p>{message}</p>
            <button type="button" className="studio-links__text-button" onClick={() => setMessage(null)}>
              Close
            </button>
          </div>
        )}
        <LinksBody
          state={state}
          onRetry={onRetry}
          groups={shown.groups}
          editing={editing}
          busy={busy}
          origin={origin}
          save={save}
        />
      </div>
    </div>
  )
}

function LinksBody({
  state,
  onRetry,
  groups,
  editing,
  busy,
  origin,
  save,
}: {
  state: LinksState
  onRetry: () => void
  groups: LinkGroup[]
  editing: boolean
  busy: boolean
  origin?: string
  save: (groups: LinkGroup[]) => Promise<boolean>
}) {
  if (state.status === 'loading') {
    return (
      <p className="studio-links__state" data-links-state="loading" role="status">
        Loading the links…
      </p>
    )
  }
  if (state.status === 'error') {
    return (
      <div className="studio-links__state" data-links-state="error" role="alert">
        <p>{LINKS_TEXT.loadError}</p>
        <p className="studio-links__muted">
          {state.error instanceof Error ? state.error.message : 'The request failed.'}
        </p>
        <button type="button" className="studio-links__button" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  }
  if (!editing) {
    if (groups.length === 0) {
      return (
        <p className="studio-links__state" data-links-state="empty">
          {LINKS_TEXT.empty}
        </p>
      )
    }
    return (
      <div className="studio-links__grid" data-links-state="ready">
        {groups.map((group) => (
          <GroupView key={group._key} group={group} origin={origin} />
        ))}
      </div>
    )
  }
  return <LinksEditor groups={groups} busy={busy} save={save} />
}

/** One group in view mode: its title, then each link and its address. */
function GroupView({group, origin}: {group: LinkGroup; origin?: string}) {
  const headingId = useId()
  return (
    <section className="studio-links__card" aria-labelledby={headingId}>
      <h2 className="studio-links__group-title" id={headingId}>
        {group.title}
      </h2>
      {group.links.length === 0 ? (
        <p className="studio-links__muted">{LINKS_TEXT.emptyGroup}</p>
      ) : (
        <ul className="studio-links__list">
          {group.links.map((item) => (
            <li key={item._key} className="studio-links__item">
              <LinkAnchor link={item} origin={origin} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * A bracket link with its address under it, both inside the link, so on a phone the two lines
 * together are the 44px it takes to tap. Other sites open in a new tab.
 */
export function LinkAnchor({link, origin}: {link: StudioLink; origin?: string}) {
  const {target, rel} = linkTarget(link)
  return (
    <a className="studio-links__link" href={linkHref(link.url, origin)} target={target} rel={rel}>
      <span className="studio-links__link-line">
        <span className="studio-links__bracket" aria-hidden="true">
          [{' '}
        </span>
        <span className="studio-links__link-title">{link.title}</span>
        <span className="studio-links__bracket" aria-hidden="true">
          {' '}]
        </span>
        {target && (
          <>
            <ExternalIcon className="studio-links__external" />
            <span className="studio-links__visually-hidden"> (opens in a new tab)</span>
          </>
        )}
      </span>
      <span className="studio-links__url">{displayUrl(link.url)}</span>
    </a>
  )
}

/** What's open for editing: one link form, one group rename, or one "delete group?" question. */
type Open =
  | {kind: 'link'; groupKey: string; linkKey?: string}
  | {kind: 'rename'; groupKey: string}
  | {kind: 'delete-group'; groupKey: string}
  | null

function useDragSensors() {
  return useSensors(
    // A few pixels of movement before a drag starts, so a tap on the handle doesn't drag.
    useSensor(PointerSensor, {activationConstraint: {distance: 4}}),
    useSensor(KeyboardSensor, {coordinateGetter: sortableKeyboardCoordinates}),
  )
}

/** Edit mode: groups and links that can be added, edited, deleted and dragged into a new order. */
function LinksEditor({
  groups,
  busy,
  save,
}: {
  groups: LinkGroup[]
  busy: boolean
  save: (groups: LinkGroup[]) => Promise<boolean>
}) {
  const [open, setOpen] = useState<Open>(null)
  const sensors = useDragSensors()

  async function addGroup() {
    const next = linkEdits.addGroup(groups, LINKS_TEXT.newGroupTitle)
    const added = next.at(-1)!
    if (await save(next)) setOpen({kind: 'rename', groupKey: added._key})
  }

  function onGroupDragEnd({active, over}: DragEndEvent) {
    if (!over || active.id === over.id) return
    void save(linkEdits.moveGroup(groups, String(active.id), String(over.id)))
  }

  return (
    <div className="studio-links__grid" data-links-state="editing">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onGroupDragEnd}>
        <SortableContext items={groups.map((group) => group._key)} strategy={rectSortingStrategy}>
          {groups.map((group) => (
            <GroupEditor
              key={group._key}
              group={group}
              groups={groups}
              open={open}
              setOpen={setOpen}
              busy={busy}
              save={save}
            />
          ))}
        </SortableContext>
      </DndContext>
      <button type="button" className="studio-links__add-group" onClick={addGroup} disabled={busy}>
        {LINKS_TEXT.addGroup}
      </button>
    </div>
  )
}

/** The `::` handle that drags its group or link, with the mouse, a finger or the keyboard. */
function DragHandle({
  label,
  setRef,
  listeners,
  attributes,
  disabled,
}: {
  label: string
  setRef: (element: HTMLElement | null) => void
  listeners: ReturnType<typeof useSortable>['listeners']
  attributes: ReturnType<typeof useSortable>['attributes']
  disabled: boolean
}) {
  return (
    <button
      type="button"
      className="studio-links__handle"
      ref={setRef}
      {...attributes}
      {...(disabled ? {} : listeners)}
      aria-label={label}
      aria-disabled={disabled || undefined}
    >
      ::
    </button>
  )
}

function sortableStyle(sortable: ReturnType<typeof useSortable>): CSSProperties {
  return {
    transform: CSS.Translate.toString(sortable.transform),
    transition: sortable.transition,
    zIndex: sortable.isDragging ? 2 : undefined,
  }
}

function GroupEditor({
  group,
  groups,
  open,
  setOpen,
  busy,
  save,
}: {
  group: LinkGroup
  groups: LinkGroup[]
  open: Open
  setOpen: (open: Open) => void
  busy: boolean
  save: (groups: LinkGroup[]) => Promise<boolean>
}) {
  const sortable = useSortable({id: group._key})
  const sensors = useDragSensors()
  const headingId = useId()
  const isOpen = (kind: NonNullable<Open>['kind'], linkKey?: string) =>
    open?.kind === kind &&
    open.groupKey === group._key &&
    (open.kind !== 'link' || open.linkKey === linkKey)

  function onLinkDragEnd({active, over}: DragEndEvent) {
    if (!over || active.id === over.id) return
    void save(linkEdits.moveLink(groups, group._key, String(active.id), String(over.id)))
  }

  async function deleteGroup() {
    if (group.links.length > 0 && !isOpen('delete-group')) {
      setOpen({kind: 'delete-group', groupKey: group._key})
      return
    }
    if (await save(linkEdits.deleteGroup(groups, group._key))) setOpen(null)
  }

  return (
    <section
      ref={sortable.setNodeRef}
      style={sortableStyle(sortable)}
      className="studio-links__card studio-links__card--editing"
      data-dragging={sortable.isDragging || undefined}
      aria-labelledby={headingId}
    >
      <div className="studio-links__group-header">
        <DragHandle
          label={`Move the group ${group.title}`}
          setRef={sortable.setActivatorNodeRef}
          listeners={sortable.listeners}
          attributes={sortable.attributes}
          disabled={busy}
        />
        {isOpen('rename') ? (
          <RenameForm
            group={group}
            headingId={headingId}
            busy={busy}
            onCancel={() => setOpen(null)}
            onSave={async (title) => {
              if (await save(linkEdits.renameGroup(groups, group._key, title))) setOpen(null)
            }}
          />
        ) : (
          <>
            <h2 className="studio-links__group-title" id={headingId}>
              {group.title}
            </h2>
            <button
              type="button"
              className="studio-links__text-button"
              onClick={() => setOpen({kind: 'rename', groupKey: group._key})}
              disabled={busy}
              aria-label={`Rename the group ${group.title}`}
            >
              Rename
            </button>
            <button
              type="button"
              className="studio-links__icon-button"
              onClick={deleteGroup}
              disabled={busy}
              aria-label={`Delete the group ${group.title}`}
            >
              ×
            </button>
          </>
        )}
      </div>
      {isOpen('delete-group') && (
        <div className="studio-links__confirm" role="alert">
          <p>
            Delete “{group.title}” and its {group.links.length === 1 ? 'link' : `${group.links.length} links`}?
            This saves right away and can’t be undone.
          </p>
          <div className="studio-links__form-actions">
            <button type="button" className="studio-links__button" onClick={() => setOpen(null)} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="studio-links__button studio-links__button--danger"
              onClick={deleteGroup}
              disabled={busy}
            >
              Delete group
            </button>
          </div>
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onLinkDragEnd}>
        <SortableContext items={group.links.map((item) => item._key)} strategy={verticalListSortingStrategy}>
          <ul className="studio-links__list">
            {group.links.map((item) =>
              isOpen('link', item._key) ? (
                <li key={item._key} className="studio-links__item">
                  <LinkForm
                    initial={item}
                    groups={groups}
                    ignoreKey={item._key}
                    busy={busy}
                    onCancel={() => setOpen(null)}
                    onSave={async (input) => {
                      if (await save(linkEdits.updateLink(groups, group._key, item._key, input))) setOpen(null)
                    }}
                  />
                </li>
              ) : (
                <LinkEditorRow
                  key={item._key}
                  link={item}
                  busy={busy}
                  onEdit={() => setOpen({kind: 'link', groupKey: group._key, linkKey: item._key})}
                  onDelete={() => void save(linkEdits.deleteLink(groups, group._key, item._key))}
                />
              ),
            )}
          </ul>
        </SortableContext>
      </DndContext>
      {isOpen('link', undefined) ? (
        <LinkForm
          groups={groups}
          busy={busy}
          onCancel={() => setOpen(null)}
          onSave={async (input) => {
            if (await save(linkEdits.addLink(groups, group._key, input))) setOpen(null)
          }}
        />
      ) : (
        <button
          type="button"
          className="studio-links__text-button studio-links__add-link"
          onClick={() => setOpen({kind: 'link', groupKey: group._key})}
          disabled={busy}
          aria-label={`Add a link to ${group.title}`}
        >
          {LINKS_TEXT.addLink}
        </button>
      )}
    </section>
  )
}

function LinkEditorRow({
  link,
  busy,
  onEdit,
  onDelete,
}: {
  link: StudioLink
  busy: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const sortable = useSortable({id: link._key})
  return (
    <li
      ref={sortable.setNodeRef}
      style={sortableStyle(sortable)}
      className="studio-links__item studio-links__item--editing"
      data-dragging={sortable.isDragging || undefined}
    >
      <DragHandle
        label={`Move the link ${link.title}`}
        setRef={sortable.setActivatorNodeRef}
        listeners={sortable.listeners}
        attributes={sortable.attributes}
        disabled={busy}
      />
      <div className="studio-links__item-text">
        <span className="studio-links__item-title">{link.title}</span>
        <span className="studio-links__url">{displayUrl(link.url)}</span>
      </div>
      <button
        type="button"
        className="studio-links__text-button"
        onClick={onEdit}
        disabled={busy}
        aria-label={`Edit the link ${link.title}`}
      >
        Edit
      </button>
      <button
        type="button"
        className="studio-links__icon-button"
        onClick={onDelete}
        disabled={busy}
        aria-label={`Delete the link ${link.title}`}
      >
        ×
      </button>
    </li>
  )
}

const EMPTY_LINK: LinkInput = {title: '', url: '', newTab: true}

/**
 * Tells password managers these aren't login fields. Without it, an autofill pop-up opens over the
 * form while you type a title or an address.
 */
const NO_AUTOFILL = {
  autoComplete: 'off',
  'data-1p-ignore': true,
  'data-lpignore': 'true',
  'data-bwignore': true,
  'data-form-type': 'other',
} as const

/**
 * Adding or editing a link: Title, Address and "Open in a new tab", with Cancel and Save. Save
 * checks the link first; when saving fails, the form stays open with what you typed.
 */
export function LinkForm({
  initial = EMPTY_LINK,
  groups,
  ignoreKey,
  busy,
  onCancel,
  onSave,
}: {
  initial?: LinkInput
  groups: LinkGroup[]
  ignoreKey?: string
  busy: boolean
  onCancel: () => void
  onSave: (input: LinkInput) => Promise<void>
}) {
  const [input, setInput] = useState<LinkInput>({title: initial.title, url: initial.url, newTab: initial.newTab})
  const [errors, setErrors] = useState<LinkErrors>({})
  const id = useId()
  const titleRef = useRef<HTMLInputElement>(null)
  useEffect(() => titleRef.current?.focus(), [])

  function submit(event: FormEvent) {
    event.preventDefault()
    const found = validateLink(input, groups, ignoreKey)
    setErrors(found)
    if (!hasErrors(found)) void onSave(input)
  }

  return (
    <form
      className="studio-links__form"
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
      noValidate
    >
      <Field id={`${id}-title`} label="Title" error={errors.title}>
        <input
          ref={titleRef}
          id={`${id}-title`}
          className="studio-links__input"
          value={input.title}
          onChange={(event) => setInput({...input, title: event.target.value})}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? `${id}-title-error` : undefined}
          {...NO_AUTOFILL}
        />
      </Field>
      <Field id={`${id}-url`} label="Address" error={errors.url}>
        <input
          id={`${id}-url`}
          className="studio-links__input"
          type="url"
          inputMode="url"
          placeholder="https://"
          value={input.url}
          onChange={(event) => setInput({...input, url: event.target.value})}
          aria-invalid={errors.url ? true : undefined}
          aria-describedby={errors.url ? `${id}-url-error` : undefined}
          {...NO_AUTOFILL}
          autoCapitalize="none"
          spellCheck={false}
        />
      </Field>
      <label className="studio-links__checkbox">
        <input
          type="checkbox"
          checked={input.newTab}
          onChange={(event) => setInput({...input, newTab: event.target.checked})}
        />
        <span>Open in a new tab</span>
      </label>
      <div className="studio-links__form-actions">
        <button type="button" className="studio-links__button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="studio-links__button studio-links__button--primary" disabled={busy}>
          Save
        </button>
      </div>
    </form>
  )
}

function Field({id, label, error, children}: {id: string; label: string; error?: string; children: ReactNode}) {
  return (
    <div className="studio-links__field">
      <label className="studio-links__label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error && (
        <p className="studio-links__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

/** Renaming a group: Enter or Save keeps the new title, Escape or Cancel the old one. */
function RenameForm({
  group,
  headingId,
  busy,
  onCancel,
  onSave,
}: {
  group: LinkGroup
  headingId: string
  busy: boolean
  onCancel: () => void
  onSave: (title: string) => Promise<void>
}) {
  const [title, setTitle] = useState(group.title)
  const [error, setError] = useState<string>()
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])

  return (
    <form
      className="studio-links__rename"
      onSubmit={(event) => {
        event.preventDefault()
        const found = validateGroupTitle(title)
        setError(found)
        if (!found) void onSave(title)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onCancel()
      }}
      noValidate
    >
      <label className="studio-links__visually-hidden" htmlFor={`${headingId}-input`}>
        Group title
      </label>
      <input
        ref={ref}
        id={`${headingId}-input`}
        className="studio-links__input"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-invalid={error ? true : undefined}
        {...NO_AUTOFILL}
      />
      <span className="studio-links__visually-hidden" id={headingId}>
        {group.title}
      </span>
      <div className="studio-links__form-actions">
        <button type="button" className="studio-links__button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="studio-links__button studio-links__button--primary" disabled={busy}>
          Save
        </button>
      </div>
      {error && <p className="studio-links__error">{error}</p>}
    </form>
  )
}
