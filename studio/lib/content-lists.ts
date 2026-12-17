/**
 * The document lists of the sidebar (REP-237): which documents each one shows, how it sorts them,
 * and what it says when it is empty. Pure data and functions, so tests run without a Studio.
 */
import type {PixelIconName} from '../../components/design-system/icons/registry.ts'
import {AUDIENCE_OPTIONS, type Audience} from '../schemaTypes/constants.ts'

export type SortKey = 'dateDesc' | 'dateAsc' | 'titleAsc' | 'editedDesc'

export interface SortOption {
  key: SortKey
  /** Shown on the sort button and in its menu. */
  title: string
}

export interface ContentListSpec {
  /** Pane ID in the URL. Stable, so links to a list keep working. */
  id: string
  schemaType: string
  /** Only for blog posts, projects and services. */
  audience?: Audience
  /** Title in the sidebar, such as "Blog posts". */
  title: string
  /** Title of the list pane, such as "Blog posts · Maker". */
  paneTitle: string
  icon: PixelIconName
  /** Initial value template that `+` and the empty state use. */
  templateId: string
  /** Name of one document, lower case: "blog post". */
  singular: string
  /** Name of the documents, lower case: "blog posts". */
  plural: string
  /** Short name of one document for running text: "post". Defaults to `singular`. */
  shortName?: string
  sorts: SortOption[]
}

/** The types that have an audience, and the word the Studio uses for each audience. */
export const AUDIENCE_TYPES = ['blogPost', 'project', 'service'] as const
export type AudienceType = (typeof AUDIENCE_TYPES)[number]

export const AUDIENCE_NAMES: Record<Audience, string> = Object.fromEntries(
  AUDIENCE_OPTIONS.map((option) => [option.value, option.title]),
) as Record<Audience, string>

const AUDIENCE_SLUGS: Record<Audience, string> = {DEV: 'developer', MAK: 'maker'}

const SORT_TITLES: Record<SortKey, string> = {
  dateDesc: 'Date, newest first',
  dateAsc: 'Date, oldest first',
  titleAsc: 'Title, A to Z',
  editedDesc: 'Last edited',
}

function sorts(keys: SortKey[], titles: Partial<Record<SortKey, string>> = {}): SortOption[] {
  return keys.map((key) => ({key, title: titles[key] ?? SORT_TITLES[key]}))
}

const DATED = sorts(['dateDesc', 'dateAsc', 'titleAsc', 'editedDesc'])
const TITLED = sorts(['titleAsc', 'editedDesc'])
const NAMED = sorts(['editedDesc', 'titleAsc'], {titleAsc: 'Name, A to Z'})
const EDITED = sorts(['editedDesc', 'titleAsc'])

/** Template ID of one type and audience, such as `blogPost-maker`. */
export function audienceTemplateId(schemaType: AudienceType, audience: Audience): string {
  return `${schemaType}-${AUDIENCE_SLUGS[audience]}`
}

interface AudienceTypeSpec {
  schemaType: AudienceType
  title: string
  singular: string
  shortName?: string
  icon: PixelIconName
  sorts: SortOption[]
}

const AUDIENCE_TYPE_SPECS: AudienceTypeSpec[] = [
  {
    schemaType: 'blogPost',
    title: 'Blog posts',
    singular: 'blog post',
    shortName: 'post',
    icon: 'rss',
    sorts: DATED,
  },
  {
    schemaType: 'project',
    title: 'Projects',
    singular: 'project',
    icon: 'device-laptop',
    sorts: DATED,
  },
  {schemaType: 'service', title: 'Services', singular: 'service', icon: 'server', sorts: TITLED},
]

function audienceLists(audience: Audience): ContentListSpec[] {
  const prefix = AUDIENCE_SLUGS[audience]
  return AUDIENCE_TYPE_SPECS.map((spec) => ({
    id: `${prefix}-${spec.title.toLowerCase().replace(/ /g, '-')}`,
    schemaType: spec.schemaType,
    audience,
    title: spec.title,
    paneTitle: `${spec.title} · ${AUDIENCE_NAMES[audience]}`,
    icon: spec.icon,
    templateId: audienceTemplateId(spec.schemaType, audience),
    singular: spec.singular,
    plural: spec.title.toLowerCase(),
    ...(spec.shortName ? {shortName: spec.shortName} : {}),
    sorts: spec.sorts,
  }))
}

function sharedList(
  id: string,
  schemaType: string,
  title: string,
  singular: string,
  icon: PixelIconName,
  sortOptions: SortOption[],
): ContentListSpec {
  return {
    id,
    schemaType,
    title,
    paneTitle: title,
    icon,
    templateId: schemaType,
    singular,
    plural: title.toLowerCase(),
    sorts: sortOptions,
  }
}

export const DEVELOPER_LISTS = audienceLists('DEV')
export const MAKER_LISTS = audienceLists('MAK')

export const PEOPLE_LIST = sharedList('people', 'person', 'People', 'person', 'users', NAMED)
export const TESTIMONIALS_LIST = sharedList(
  'testimonials',
  'testimonial',
  'Testimonials',
  'testimonial',
  'quote',
  NAMED,
)
export const REDIRECTS_LIST = sharedList(
  'redirects',
  'redirect',
  'Redirects',
  'redirect',
  'arrow-right',
  EDITED,
)
export const FLEX_PAGES_LIST = sharedList(
  'flex-pages',
  'flexPage',
  'Flex pages',
  'flex page',
  'file',
  TITLED,
)
export const MEDIUMS_LIST = sharedList('mediums', 'medium', 'Mediums', 'medium', 'tag', TITLED)
export const TECHNOLOGIES_LIST = sharedList(
  'technologies',
  'technology',
  'Technologies',
  'technology',
  'code',
  TITLED,
)

export const CONTENT_LISTS: ContentListSpec[] = [
  ...DEVELOPER_LISTS,
  ...MAKER_LISTS,
  PEOPLE_LIST,
  TESTIMONIALS_LIST,
  REDIRECTS_LIST,
  FLEX_PAGES_LIST,
  MEDIUMS_LIST,
  TECHNOLOGIES_LIST,
]

/** Text of an empty list: "No Maker blog posts yet", "No people yet". */
export function emptyMessage(spec: ContentListSpec): string {
  return spec.audience
    ? `No ${AUDIENCE_NAMES[spec.audience]} ${spec.plural} yet`
    : `No ${spec.plural} yet`
}

/**
 * The second line of an empty audience list, as in the design: "All 7 blog posts are Developer. A
 * post you create here starts as Maker." `documents` are all documents of the list's type. Lists
 * without an audience have no second line.
 */
export function emptyDetail(spec: ContentListSpec, documents: ListDocument[]): string | null {
  if (!spec.audience) return null
  const audience = AUDIENCE_NAMES[spec.audience]
  const others = mergeDrafts(documents).filter(
    (row) => row.value.audience && row.value.audience !== spec.audience,
  )
  const otherNames = [
    ...new Set(
      others.map((row) => AUDIENCE_NAMES[row.value.audience as Audience] ?? row.value.audience),
    ),
  ]
  const starts = `A ${spec.shortName ?? spec.singular} you create here starts as ${audience}.`
  if (others.length === 0 || otherNames.length !== 1) return starts
  const them =
    others.length === 1
      ? `The one ${spec.singular} is ${otherNames[0]}.`
      : `All ${others.length} ${spec.plural} are ${otherNames[0]}.`
  return `${them} ${starts}`
}

/** Label of the empty list's button: "New Maker blog post", "New person". */
export function createLabel(spec: ContentListSpec): string {
  return spec.audience
    ? `New ${AUDIENCE_NAMES[spec.audience]} ${spec.singular}`
    : `New ${spec.singular}`
}

/**
 * Every list fetches all documents of its type, drafts included, and filters by audience after
 * merging each draft over its published copy. A draft whose audience changed then moves to its new
 * list at once, and its published copy doesn't keep it in the old one. Release versions are left
 * out: the lists show drafts and published documents only.
 */
export const LIST_QUERY = `*[_type == $type && !(_id in path("versions.**"))]{
  _id, _type, _updatedAt, date, title, firstName, lastName, source, audience
}`

export interface ListDocument {
  _id: string
  _type: string
  _updatedAt?: string
  date?: string
  title?: string
  firstName?: string
  lastName?: string
  source?: string
  audience?: string
}

/** One row: a document with its draft and published copies. */
export interface ListRow {
  /** Published ID, without `drafts.`. */
  id: string
  schemaType: string
  /** The draft if there is one, otherwise the published copy. */
  value: ListDocument
  draft?: ListDocument
  published?: ListDocument
}

const DRAFT_PREFIX = 'drafts.'

export function publishedIdOf(id: string): string {
  return id.startsWith(DRAFT_PREFIX) ? id.slice(DRAFT_PREFIX.length) : id
}

/** Joins each draft with its published copy, keeping one row per document. */
export function mergeDrafts(documents: ListDocument[]): ListRow[] {
  const rows = new Map<string, ListRow>()
  for (const document of documents) {
    if (document._id.startsWith('versions.')) continue
    const id = publishedIdOf(document._id)
    const row = rows.get(id) ?? {id, schemaType: document._type, value: document}
    if (document._id.startsWith(DRAFT_PREFIX)) row.draft = document
    else row.published = document
    row.value = row.draft ?? row.published ?? document
    rows.set(id, row)
  }
  return [...rows.values()]
}

/** The name a row sorts by: the title, a person's name or a redirect's source. */
export function sortTitle(value: ListDocument): string {
  const name = [value.firstName, value.lastName].filter(Boolean).join(' ')
  return (value.title || name || value.source || '').trim().toLowerCase()
}

const compareText = (a: string, b: string) => a.localeCompare(b, 'en', {sensitivity: 'base'})

/** Sorts rows. Rows without the sort field go last; ties keep a stable order by title. */
export function sortRows(rows: ListRow[], key: SortKey): ListRow[] {
  const byTitle = (a: ListRow, b: ListRow) =>
    compareText(sortTitle(a.value), sortTitle(b.value)) || compareText(a.id, b.id)
  const byField = (field: 'date' | '_updatedAt', direction: 1 | -1) => (a: ListRow, b: ListRow) => {
    const x = a.value[field]
    const y = b.value[field]
    if (x === y) return byTitle(a, b)
    if (!x) return 1
    if (!y) return -1
    return x < y ? -direction : direction
  }
  const compare = {
    dateDesc: byField('date', -1),
    dateAsc: byField('date', 1),
    titleAsc: byTitle,
    editedDesc: byField('_updatedAt', -1),
  }[key]
  return [...rows].sort(compare)
}

/** The rows of one list, in its sort order. */
export function listRows(
  documents: ListDocument[],
  spec: Pick<ContentListSpec, 'audience'>,
  sort: SortKey,
): ListRow[] {
  const rows = mergeDrafts(documents).filter(
    (row) => !spec.audience || row.value.audience === spec.audience,
  )
  return sortRows(rows, sort)
}

/** The sort a list starts with, or the one the browser remembers if the list still offers it. */
export function initialSort(spec: ContentListSpec, remembered: string | null): SortKey {
  const known = spec.sorts.find((option) => option.key === remembered)
  return (known ?? spec.sorts[0]!).key
}

/** Where the browser remembers a list's sort order. */
export function sortStorageKey(spec: ContentListSpec): string {
  return `cjoshmartin-studio:sort:${spec.id}`
}
