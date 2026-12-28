import { BlockList, isIP } from 'node:net'
import { lookup as dnsLookup } from 'node:dns/promises'

/*
 * Reads a linked page's title and publisher, for the Studio's Sources block (SOURCES,
 * docs/sources-spec.md): pasting a source's link fills its empty title and publisher. Runs on the
 * server (app/api/link-metadata), because most sites don't let the Studio's browser read them.
 *
 * Only public web pages are fetched: http or https on the default port, from a host whose every
 * address is public (not private, loopback, link-local or reserved), checked again on each
 * redirect. At most MAX_BYTES of the page are read, in at most TIMEOUT_MS.
 */

export interface LinkMetadata {
  /** The page's og:title, twitter:title or <title>, without the site name tacked on. */
  title?: string
  /** The site's name: og:site_name or application-name. */
  publisher?: string
}

/** The most of a page read: the <head>, where the tags are, comes well before this. */
export const MAX_BYTES = 512 * 1024
/** The longest the whole fetch, redirects included, may take. */
export const TIMEOUT_MS = 5000
/** The most redirects followed. */
export const MAX_REDIRECTS = 3
/** Longest title or publisher returned; anything longer is cut at a word. */
const MAX_TEXT_LENGTH = 200

/** Why a link couldn't be read. */
export class LinkMetadataError extends Error {}

/** Addresses a public web page never has: private, loopback, link-local, carrier NAT, documentation, multicast and reserved. */
const NON_PUBLIC = new BlockList()
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const) {
  NON_PUBLIC.addSubnet(network, prefix, 'ipv4')
}
for (const [network, prefix] of [
  ['::', 128],
  ['::1', 128],
  // IPv4-mapped and IPv4/IPv6 translation addresses: checked as their IPv4 address below.
  ['64:ff9b::', 96],
  ['100::', 64],
  ['2001:db8::', 32],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const) {
  NON_PUBLIC.addSubnet(network, prefix, 'ipv6')
}

/** True for an IP address a public web server can have. */
export function isPublicAddress(address: string): boolean {
  const version = isIP(address)
  if (version === 4) return !NON_PUBLIC.check(address, 'ipv4')
  if (version !== 6) return false
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)
  if (mapped) return isPublicAddress(mapped[1]!)
  return !NON_PUBLIC.check(address, 'ipv6')
}

/** The URL if it's one this fetches: http or https, the default port, no user name or password. */
export function fetchableUrl(input: string): URL | null {
  let url: URL
  try {
    url = new URL(input)
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  if (url.port !== '' || url.username || url.password) return null
  return url
}

type Lookup = (hostname: string) => Promise<string[]>

const lookupAll: Lookup = async (hostname) => (await dnsLookup(hostname, { all: true, verbatim: true })).map((entry) => entry.address)

/** Throws unless every address the URL's host has is public. */
async function assertPublicHost(url: URL, lookup: Lookup): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const addresses = isIP(host) ? [host] : await lookup(host).catch(() => [])
  if (addresses.length === 0) throw new LinkMetadataError(`${host} has no address`)
  if (!addresses.every(isPublicAddress)) throw new LinkMetadataError(`${host} is not a public address`)
}

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

/** Decodes the HTML character references a title has: &amp;, &#39;, &#x2014; and the like. */
function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity: string) => {
    if (entity[0] === '#') {
      const code = entity[1] === 'x' || entity[1] === 'X' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match
    }
    return NAMED_ENTITIES[entity.toLowerCase()] ?? match
  })
}

/** Decoded, on one line, trimmed, and at most MAX_TEXT_LENGTH characters (cut at a word). Undefined when empty. */
function cleanText(raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const text = decodeEntities(raw).replace(/\s+/g, ' ').trim()
  if (!text) return undefined
  if (text.length <= MAX_TEXT_LENGTH) return text
  const cut = text.slice(0, MAX_TEXT_LENGTH)
  return cut.slice(0, Math.max(cut.lastIndexOf(' '), MAX_TEXT_LENGTH / 2)).trimEnd() + '…'
}

/** The attributes of one tag, names lowercased. */
function attributes(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  for (const match of Array.from(tag.matchAll(/([^\s=/>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))) {
    attrs[match[1]!.toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? ''
  }
  return attrs
}

/** Separators sites put between a page's title and their name: "Title | Site", "Site - Title". */
const SEPARATORS = ['|', '-', '–', '—', '·', ':', '•']

/** The title without the site's name before or after it ("Topology options | Bluetooth SIG" → "Topology options"). */
function withoutSiteName(title: string, site: string | undefined): string {
  if (!site) return title
  const lower = title.toLowerCase()
  const name = site.toLowerCase()
  for (const separator of SEPARATORS) {
    const suffix = ` ${separator} ${name}`
    if (lower.endsWith(suffix) && title.length > suffix.length) return title.slice(0, -suffix.length).trim()
    const prefix = `${name} ${separator} `
    if (lower.startsWith(prefix) && title.length > prefix.length) return title.slice(prefix.length).trim()
  }
  return title
}

/** The title and publisher in a page's HTML (only its <head> is needed). */
export function parseLinkMetadata(html: string): LinkMetadata {
  const meta: Record<string, string> = {}
  for (const match of Array.from(html.matchAll(/<meta\b[^>]*>/gi))) {
    const attrs = attributes(match[0])
    const name = (attrs.property ?? attrs.name ?? '').toLowerCase()
    if (name && attrs.content !== undefined && !(name in meta)) meta[name] = attrs.content
  }
  const titleTag = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]
  let publisher = cleanText(meta['og:site_name']) ?? cleanText(meta['application-name'])
  let title = cleanText(meta['og:title']) ?? cleanText(meta['twitter:title']) ?? cleanText(titleTag)
  // No site name: a page titled "Page | Section | Site" is usually from "Site".
  const pipe = title && !publisher ? title.lastIndexOf(' | ') : -1
  if (title && pipe > 0) {
    publisher = title.slice(pipe + 3).trim() || undefined
    title = title.slice(0, pipe).trim()
  }
  return {
    ...(title ? { title: withoutSiteName(title, publisher) } : {}),
    ...(publisher ? { publisher } : {}),
  }
}

/** Up to MAX_BYTES of the response's body, stopping early once the </head> has arrived. */
async function readHead(response: Response): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return ''
  const charset = /charset=([^;]+)/i.exec(response.headers.get('content-type') ?? '')?.[1]?.trim()
  let decoder: TextDecoder
  try {
    decoder = new TextDecoder(charset || 'utf-8')
  } catch {
    decoder = new TextDecoder('utf-8')
  }
  let html = ''
  let bytes = 0
  try {
    while (bytes < MAX_BYTES) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      html += decoder.decode(value, { stream: true })
      if (/<\/head>/i.test(html)) break
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }
  return html.slice(0, MAX_BYTES)
}

export interface FetchLinkMetadataOptions {
  fetch?: typeof fetch
  /** Every address of a host name. Default: the system's DNS. */
  lookup?: Lookup
}

/**
 * The title and publisher of the page at `input`. Throws a LinkMetadataError when the URL isn't one
 * this fetches, its host isn't public, or the page can't be read. A page that isn't HTML (a PDF)
 * gives no metadata.
 */
export async function fetchLinkMetadata(input: string, options: FetchLinkMetadataOptions = {}): Promise<LinkMetadata> {
  const fetchImpl = options.fetch ?? fetch
  const lookup = options.lookup ?? lookupAll
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  let url = fetchableUrl(input)
  for (let redirects = 0; ; redirects++) {
    if (!url) throw new LinkMetadataError('Only http and https links on the default port can be read')
    await assertPublicHost(url, lookup)
    let response: Response
    try {
      response = await fetchImpl(url, {
        redirect: 'manual',
        signal,
        headers: { Accept: 'text/html,application/xhtml+xml', 'User-Agent': 'Mozilla/5.0 (compatible; cjoshmartin.com link preview)' },
      })
    } catch (error) {
      throw new LinkMetadataError(`Couldn't load ${url.hostname}: ${error instanceof Error ? error.message : String(error)}`)
    }
    const location = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel().catch(() => undefined)
      if (redirects >= MAX_REDIRECTS) throw new LinkMetadataError('Too many redirects')
      url = fetchableUrl(new URL(location, url).toString())
      continue
    }
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined)
      throw new LinkMetadataError(`${url.hostname} answered ${response.status}`)
    }
    if (!/text\/html|application\/xhtml\+xml/i.test(response.headers.get('content-type') ?? '')) {
      await response.body?.cancel().catch(() => undefined)
      return {}
    }
    return parseLinkMetadata(await readHead(response))
  }
}
