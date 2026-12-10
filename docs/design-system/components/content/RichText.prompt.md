Rich text: every Portable Text body on the site (blog posts and author bios, projects, flex pages, the home page bio, service descriptions). White text on black, green links (not underlined), headings that show a "#" anchor on hover.

```jsx
<RichText value={post.body} />
```

- Takes the Sanity body itself (Portable Text, as `portableTextItemProjection` in sanity/lib/queries.ts projects it) and renders it with @portabletext/react. An empty or missing body renders nothing.
- Renders on the server (it replaced app/components/PortableTextBody in REP-242). Only the heading's "#" (HeadingAnchor) and the media pieces run in the browser. Text keeps its stega characters for Visual Editing; hrefs, ids and code are cleaned.
- Headings get the ids from `getHeadings` in lib/portableText.ts (the old Wagtail anchors; the table of contents links to them) and keep 100px clear of the top when their #anchor is opened, below the sticky header. Body h1 renders as h1, as the site's renderer always did. A heading that contains a link gets its id but no "#" link, since links can't nest.
- Links: `link` opens in a new tab (`target="_blank" rel="noopener noreferrer"`) only when `openInNewTab` is set; `internalLink` goes to `/`, `/blog/<slug>`, `/projects/<slug>` or `/flex/<slug>`; `fileLink` goes to the file. Lists, quotes and the strong, em, code, underline and strike marks use the @portabletext/react defaults.
- Custom blocks use the design system's pieces: `code` → CodeBlock (highlighted for its language), `imageBlock` → SiteImage, `stlModel` → ModelViewer, `video` → <video>, `youtube` → YouTubeEmbed (media/YouTubeEmbed.tsx, also the hero's player), `divider` → <hr>.
- Full-width images: centered, padded 1rem, at most their 800px rendition wide, at their own aspect ratio (never cropped). They are photos (`treatment="photo"`), like MediaWrap's left and right images, so screenshots stay readable; IMAGE_STYLE doesn't apply to body images.
- Left and right images: MediaWrap, with the plain paragraphs right after the image flowing around it (links and marks kept, so it uses MediaWrap's CSS-float `children` mode, not Pretext). An image with no paragraph after it has nothing to wrap and shows full width.
- Videos: the column's width, at most 550px tall, the whole frame letterboxed (a phone recording is never cropped). Only a block's converted MP4 plays; a block still converting, or whose conversion failed, renders nothing and logs why.
- Sources and link lists aren't Portable Text blocks yet; use `Sources` and `LinkList` directly.
