/**
 * Changes the owner made in the Studio after the import and decided to keep, and copies of them
 * that a restore of one dataset's backup into the other made. Validation accepts exactly these;
 * everything else in a migrated document must still be what the transform made.
 *
 * Each edit names the dataset, the document, a top-level field and that field's whole value in
 * the dataset, so it can never accept anything else:
 *
 * - convergence compares the document with its transformed version plus its edits, so it fails
 *   when the field holds anything but this value (then update or remove the entry);
 * - fieldParity compares the document with Wagtail as the import wrote it, without its edits.
 *
 * Both list each edit as explained. A re-import refuses to overwrite the edited document unless
 * told to discard the owner's changes (src/import-guard.ts).
 */
import type {Dataset} from './config'

export interface OwnerEdit {
  dataset: Dataset
  /** The document's _id. */
  docId: string
  /** The top-level field the owner changed. */
  field: string
  /** The field's whole value in the dataset after the edit. */
  value: unknown
  /** When the owner published it (or a restore wrote it): the document's _updatedAt then. */
  publishedAt: string
  /** What the owner changed, and the decision to keep it (no final full stop: the report puts it in parentheses). */
  reason: string
}

export const OWNER_EDITS: readonly OwnerEdit[] = [
  {
    dataset: 'production',
    docId: 'homePage',
    field: 'seo',
    value: {_type: 'seo', title: 'Home page'},
    publishedAt: '2026-12-05T08:41:59Z',
    reason:
      'The owner set the SEO title of Home to "Home page" in the Studio (Wagtail had none) and decided on ' +
      '2026-12-06 to keep it: the home page\'s <title> is "Home page - Josh Martin\'s Website"',
  },
  {
    dataset: 'staging',
    docId: 'homePage',
    field: 'seo',
    value: {_type: 'seo', title: 'Home page'},
    publishedAt: '2026-12-06T21:44:04Z',
    reason:
      'The backup restore rehearsal (manual test 35) copied the production snapshot of 2026-12-06 into ' +
      'staging, with the owner\'s SEO title on Home; the owner decided on 2026-12-08 to keep it in staging',
  },
]

type Doc = {_id: string; [field: string]: unknown}

/** The owner's edits to one document of a dataset. */
export function ownerEdits(dataset: Dataset, docId: string, edits: readonly OwnerEdit[] = OWNER_EDITS): OwnerEdit[] {
  return edits.filter((edit) => edit.dataset === dataset && edit.docId === docId)
}

/** A transformed document with the owner's edits made: what the dataset should hold. */
export function withOwnerEdits<T extends Doc>(dataset: Dataset, doc: T, edits: readonly OwnerEdit[] = OWNER_EDITS): T {
  const result: Doc = {...doc}
  for (const edit of ownerEdits(dataset, doc._id, edits)) result[edit.field] = edit.value
  return result as T
}

/**
 * A dataset document with each edited field as the transform made it (left out when the
 * transform did not set it): what the import wrote.
 */
export function withoutOwnerEdits<T extends Doc>(
  dataset: Dataset,
  doc: T,
  transformed: Doc | undefined,
  edits: readonly OwnerEdit[] = OWNER_EDITS,
): T {
  const result: Doc = {...doc}
  for (const edit of ownerEdits(dataset, doc._id, edits)) {
    if (transformed && transformed[edit.field] !== undefined) result[edit.field] = transformed[edit.field]
    else delete result[edit.field]
  }
  return result as T
}

/** How an edit reads in a validation report. */
export function describeOwnerEdit(edit: OwnerEdit): string {
  return `${edit.docId}.${edit.field} is ${JSON.stringify(edit.value)} (owner's edit published ${edit.publishedAt}: ${edit.reason})`
}
