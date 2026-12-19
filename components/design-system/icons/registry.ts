/*
 * Every pixel icon, by Tabler name. Each icon is a file in ./pixel/ named after it.
 * To add one, follow docs/design-system/pixel-icons.md: draw it in ./pixel/<name>.ts, then import
 * it below and add it to ICONS. Within a group, /design-system shows icons in ICONS order.
 */
import { PIXEL_ICON_GROUPS, type PixelIconDefinition, type PixelIconGroup } from './pixelGrid.ts'
import { alertTriangle } from './pixel/alert-triangle.ts'
import { api } from './pixel/api.ts'
import { arrowRight } from './pixel/arrow-right.ts'
import { box } from './pixel/box.ts'
import { brandAws } from './pixel/brand-aws.ts'
import { brandDiscord } from './pixel/brand-discord.ts'
import { brandDocker } from './pixel/brand-docker.ts'
import { brandFigma } from './pixel/brand-figma.ts'
import { brandGithub } from './pixel/brand-github.ts'
import { brandInstagram } from './pixel/brand-instagram.ts'
import { brandJavascript } from './pixel/brand-javascript.ts'
import { brandLinkedin } from './pixel/brand-linkedin.ts'
import { brandNextjs } from './pixel/brand-nextjs.ts'
import { brandNodejs } from './pixel/brand-nodejs.ts'
import { brandNpm } from './pixel/brand-npm.ts'
import { brandPython } from './pixel/brand-python.ts'
import { brandReact } from './pixel/brand-react.ts'
import { brandTypescript } from './pixel/brand-typescript.ts'
import { brandX } from './pixel/brand-x.ts'
import { brandYoutube } from './pixel/brand-youtube.ts'
import { bug } from './pixel/bug.ts'
import { chevronDown } from './pixel/chevron-down.ts'
import { chevronRight } from './pixel/chevron-right.ts'
import { chevronLeft } from './pixel/chevron-left.ts'
import { carouselHorizontal } from './pixel/carousel-horizontal.ts'
import { circleCheck } from './pixel/circle-check.ts'
import { cloud } from './pixel/cloud.ts'
import { code } from './pixel/code.ts'
import { copy } from './pixel/copy.ts'
import { cpu } from './pixel/cpu.ts'
import { database } from './pixel/database.ts'
import { deviceLaptop } from './pixel/device-laptop.ts'
import { deviceMobile } from './pixel/device-mobile.ts'
import { download } from './pixel/download.ts'
import { externalLink } from './pixel/external-link.ts'
import { file } from './pixel/file.ts'
import { gitBranch } from './pixel/git-branch.ts'
import { gitCommit } from './pixel/git-commit.ts'
import { link } from './pixel/link.ts'
import { mail } from './pixel/mail.ts'
import { menu2 } from './pixel/menu-2.ts'
import { minus } from './pixel/minus.ts'
import { photo } from './pixel/photo.ts'
import { playerPlay } from './pixel/player-play.ts'
import { plus } from './pixel/plus.ts'
import { quote } from './pixel/quote.ts'
import { rocket } from './pixel/rocket.ts'
import { rss } from './pixel/rss.ts'
import { search } from './pixel/search.ts'
import { server } from './pixel/server.ts'
import { settings } from './pixel/settings.ts'
import { tag } from './pixel/tag.ts'
import { terminal } from './pixel/terminal.ts'
import { user } from './pixel/user.ts'
import { users } from './pixel/users.ts'
import { world } from './pixel/world.ts'
import { x } from './pixel/x.ts'

const ICONS = [
  // Interface
  externalLink,
  arrowRight,
  x,
  copy,
  download,
  circleCheck,
  settings,
  users,
  quote,
  tag,
  file,
  world,
  rocket,
  photo,
  search,
  playerPlay,
  box,
  minus,
  link,
  alertTriangle,
  plus,
  menu2,
  chevronDown,
  chevronRight,
  user,
  chevronLeft,
  carouselHorizontal,
  // Social
  brandGithub,
  brandLinkedin,
  brandX,
  brandInstagram,
  brandYoutube,
  brandDiscord,
  mail,
  rss,
  // Tech
  code,
  terminal,
  gitBranch,
  gitCommit,
  database,
  server,
  cloud,
  cpu,
  api,
  deviceLaptop,
  deviceMobile,
  bug,
  // Tech logos
  brandJavascript,
  brandTypescript,
  brandReact,
  brandNextjs,
  brandNodejs,
  brandPython,
  brandDocker,
  brandAws,
  brandNpm,
  brandFigma,
] as const

/** The name of every icon in the set; a name that isn't here is a type error. */
export type PixelIconName = (typeof ICONS)[number]['name']

/** Every icon by name. */
export const PIXEL_ICONS = Object.fromEntries(ICONS.map((icon) => [icon.name, icon])) as Record<PixelIconName, PixelIconDefinition<PixelIconName>>

/** Every icon name, in ICONS order. */
export const PIXEL_ICON_NAMES: PixelIconName[] = ICONS.map((icon) => icon.name)

/** Narrows a string (from a CMS, say) to an icon name. */
export function isPixelIconName(name: string): name is PixelIconName {
  return Object.prototype.hasOwnProperty.call(PIXEL_ICONS, name)
}

/** The groups that have icons, in PIXEL_ICON_GROUPS order, each with its icon names. */
export function pixelIconsByGroup(): { group: PixelIconGroup; names: PixelIconName[] }[] {
  return PIXEL_ICON_GROUPS.map((group) => ({ group, names: PIXEL_ICON_NAMES.filter((name) => PIXEL_ICONS[name].group === group) })).filter(
    (entry) => entry.names.length > 0,
  )
}
