Rich text: the body of posts, projects and flex pages. White text on black, green links (not underlined), headings that show a "#" anchor on hover.

```jsx
<RichText value={post.body} />
```

- Takes the Sanity body itself (Portable Text, as `portableTextItemProjection` in sanity/lib/queries.ts projects it) and renders it with @portabletext/react. The export's block list with HTML strings is gone.
- Custom blocks use the design system's pieces: `code` → CodeBlock, `imageBlock` → SiteImage, `stlModel` → ModelViewer, `video` → a muted <video>, `youtube` → a 16:9 iframe, `divider` → <hr>.
- Images: centered, padded 1rem, max 100% wide. Left and right image layouts render full width for now; flowing the text around them (MediaWrap) is REP-242.
- Sources and link lists aren't Portable Text blocks yet; use `Sources` and `LinkList` directly.
- Embeds are 16:9.
