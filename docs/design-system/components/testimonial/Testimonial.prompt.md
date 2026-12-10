Testimonial: a white card with the person's dithered portrait (Floyd–Steinberg, 1px; hover shows the photo), "Name // Job // Relationship" in h3s, then the quote.

```jsx
<Testimonial title="What People Have To Say," firstName="Andy" lastName="Fate" jobTitle="Partner @ NextMe" relationship="Client" body="Josh is a delight to work with…" art={rows} photo={url} />
```

- Pair with ProgressBar (20s) to rotate testimonials (the site does it in app/components/Testimonial/Testimonial.tsx).
- The card is a white `data-surface="paper"` block wherever it sits, so the name links teal.
- `photoAlt` is the photo's alt text (default: the name, with Visual Editing (stega) markers removed, since it's an attribute).
- The site passes the photo, never the ASCII art: no portrait art reaches the page (REP-255). The pages don't fetch the art either (`testimonialCardProjection` in sanity/lib/queries.ts); only /api/testimonials serves it.
- The white block has a `--space-4` padding on every side, so the portrait never touches its edge (on the black project pages too).
- The portrait and the quote are one group, at most `44rem` wide (`TESTIMONIAL_ROW_MAX`, their width on a 768px tablet) and centered in the block, so on wide screens they stay side by side 32px apart instead of the portrait drifting to the left edge.
- `wide` (the home and project pages) uses more of a wide screen: past 768px the portrait grows with the screen from 208px to 300px (at 1280px), and the group's cap goes from 44rem to 60rem, so the quote gets its full 630px column.
- `portraitCenter` (a CSS length from the card's left edge) puts the portrait's center there from 1024px up, with the quote after it, instead of centering the group. The home page measures its "What People Have To Say," heading in the browser and passes the heading's center, so the portrait sits right under it (app/components/Testimonial/Testimonial.tsx).
- Stacks, portrait centered, when the row gets too narrow.
