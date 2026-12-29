# Link lists in blog post and project bodies

ID: LINKLIST (no Linear ticket). Branch `cjoshmartin/body-link-list`, built on `cjoshmartin/body-sources` (PR #51), whose link-reading route it reuses. PR title starts with `LINKLIST:`. Staging test documents are titled `LINKLIST test …`.

Decisions by Josh, 2026-12-29:
- A separate PR after #51. Once #51 is merged, Claude retargets it to `main`.
- Pasting a link fills its empty title from the page.
- Existing bullet lists of bare-URL links (iOS Universal Links post, BLE post, 3D models post, SAO badge project) stay as they are; Josh converts them by hand.

### What are we building?

An author can add a Link list block to a blog post or project body in the Studio: links to follow, with an optional small label above them ("Code"). The site shows it as the design system's LinkList (/design-system#content): a mint arrow-right pixel icon (`PixelIcon name="arrow-right"`), the title as the link, and the short URL under it. Pasting a link fills its title from the page.

### Why?

Posts link to docs and code with readable titles instead of bare URLs, the same way every time.

### Done when

- AC-1: In a blog post or project body, Insert → Link list adds a block with an optional label and one or more links. Each link has a URL (http or https) and a title, both required. Other rich text doesn't offer it.
- AC-2: On the site, the block renders as LinkList: the label in gray above, and per link the mint arrow-right pixel icon, the title as the link, and the short URL under it (`github.com/owner/repo · file#L10`, `host/path`).
- AC-3: In the Studio, entering a link's URL fills its empty title from the page (og:title or `<title>`) within a few seconds, through the same route as Sources. A typed title is never overwritten. When the page can't be read, a note says so.
- AC-4: The route reads a URL saved in a Link list of the given document, as it does for Sources, and still refuses every other URL.
- AC-5: All checks pass in the root and `studio/`, and the tests fail when the change is reverted.

### How to check

- Root: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- `studio/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run schema:validate`, `npm run typegen` (commit the result).
- Browser, against `staging`: a post titled `LINKLIST test post` with the iOS post's three lists (Expo guide; React Navigation guides; Code). Check the Studio and the site at 1440px and 390px. Put before and after screenshots in the PR.

### Out of scope

- Converting existing bullet lists of links (Josh does it).
- Link lists in other rich text.
- Publisher or description under a link.
