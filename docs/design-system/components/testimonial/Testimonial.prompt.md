Testimonial: a white card with the person's dithered portrait (Floyd–Steinberg, 1px; hover shows the photo), "Name // Job // Relationship" in h3s, then the quote.

```jsx
<Testimonial title="What People Have To Say," firstName="Andy" lastName="Fate" jobTitle="Partner @ NextMe" relationship="Client" body="Josh is a delight to work with…" art={rows} photo={url} />
```

- Pair with ProgressBar (20s) to rotate testimonials (the site does it in app/components/Testimonial/Testimonial.tsx).
- The card is a white `data-surface="paper"` block wherever it sits, so the name links teal.
- `photoAlt` is the photo's alt text (default: the name, with Visual Editing (stega) markers removed, since it's an attribute).
- The site passes the photo, never the ASCII art: no portrait art reaches the page (REP-255). The pages don't fetch the art either (`testimonialCardProjection` in sanity/lib/queries.ts); only /api/testimonials serves it.
- Stacks, portrait centered, when the row gets too narrow.
