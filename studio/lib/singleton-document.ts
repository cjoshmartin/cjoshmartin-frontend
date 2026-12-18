import type {DocumentActionComponent, DocumentBadgeComponent} from 'sanity'

/**
 * Actions removed from the home page and Site settings singletons so they can never disappear from
 * the site (every page reads Site settings).
 */
export const SINGLETON_REMOVED_ACTIONS = new Set(['delete', 'duplicate', 'unpublish'])
export const SINGLETON_TYPES = new Set(['homePage', 'siteSettings'])

/** The singletons' actions: the others, without Delete, Duplicate and Unpublish. */
export function singletonActions(
  prev: DocumentActionComponent[],
  schemaType: string,
): DocumentActionComponent[] {
  return SINGLETON_TYPES.has(schemaType)
    ? prev.filter(({action}) => !action || !SINGLETON_REMOVED_ACTIONS.has(action))
    : prev
}

/**
 * The badge that tells editors why a singleton's menu has no Delete, Duplicate or Unpublish (the
 * design's "Published · Delete, Duplicate and Unpublish removed").
 */
export const RemovedActionsBadge: DocumentBadgeComponent = () => ({
  label: 'Delete, Duplicate and Unpublish removed',
  title: 'Every page reads this document, so it can never be deleted, duplicated or unpublished.',
})

/** The singletons' badges: the others, then RemovedActionsBadge. */
export function singletonBadges(
  prev: DocumentBadgeComponent[],
  schemaType: string,
): DocumentBadgeComponent[] {
  return SINGLETON_TYPES.has(schemaType) ? [...prev, RemovedActionsBadge] : prev
}
