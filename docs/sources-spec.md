# Sources and citations in blog post and project bodies

ID: SOURCES (no Linear ticket). Branch `cjoshmartin/body-sources`. PR title starts with `SOURCES:`. Staging test documents are titled `SOURCES test …`.

Decisions by Josh, 2026-12-29:
- Sources is a block in the body, not a separate field.
- Inline [n] citations (Cite) are part of this.
- The BLE post's existing "Sources" heading and links stay as they are; Josh moves them by hand.
- Pasting a link into a source fills its title and publisher from the page. A site API route fetches the page.

### What are we building?

An author can add a Sources block to a blog post or project body in the Studio and list the sources the post relies on. In the text, a Cite button inserts a [n] marker that points to one of those sources. The site shows the list as the design system's Sources component (/design-system#sources). Each [n] in the text jumps to its source, and each source jumps back to where it's first cited. When the author pastes a source's link, the Studio fills in its title and publisher from the linked page.

### Why?

Posts can credit their sources the same way every time, with numbered references instead of a list of bare URLs, and adding a source takes one paste.

### Done when

- AC-1: In a blog post or project body, Insert → Sources adds a block that holds one or more sources. Each source has a title and URL, both required, and an optional publisher and note. Only one Sources block per body. Other rich text doesn't offer it.
- AC-2: In blog post and project body text, the toolbar's Cite inserts a [n] marker. Its form lists the body's sources as "n. title". The marker shows its number in the editor. A Cite whose source is missing, or added when there's no Sources block, can't be published.
- AC-3: On the site, the Sources block renders as the design system's Sources list: numbered [01], [02]… in list order, with title link, publisher · note, and domain. The heading is in the post's outline. Each [n] links to its source. The first [n] of a source is the target of that source's "↩ back". A source nothing cites has no "↩ back".
- AC-4: In the Studio, entering a source's URL fills its empty title and publisher from the page: the og:title or `<title>`, and the og:site_name, within a few seconds. Filled-in fields are never overwritten. When the page can't be read, a note says so and the fields stay editable.
- AC-5: The metadata route only fetches a URL already saved in a Sources block of the given document (draft, release version or published) in `production` or `staging`. Only project members can save documents. It refuses non-http(s) URLs, other ports, and hosts that resolve to private, loopback or link-local addresses, and checks every redirect again. It reads at most 512 KB in 5 s per page.
- AC-6: All checks pass in the root and `studio/`, and the tests fail when the change is reverted.

### How to check

- Root: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- `studio/`: `npm run lint`, `npm run typecheck`, `npm test`, `npm run schema:validate`, `npm run typegen` (commit the result).
- Browser, against `staging`: a post titled `SOURCES test post` with a Sources block (links pasted in, filled automatically) and citations in the text. Check the Studio and the site at 1440px and 390px wide. Put before and after screenshots in the PR.

### Out of scope

- Moving the BLE post's existing sources into a Sources block (Josh does it).
- Sources in other rich text, or as a document field.
- LinkList in the body.
- Filling the note automatically.
