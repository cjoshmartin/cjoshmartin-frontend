Author bio: mint block after a post, rounded 300px photo beside name, title, email, location and bio.

```jsx
<AuthorBio name="Josh Martin" jobTitle="React.JS Developer" email="contact@cjoshmartin.com" location="Fishers, Indiana" bio="…" image={photo} />
```

- The photo wraps above the text when the box is narrower than the photo plus 280px of text.
- Email link is black, not teal, and opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`), as on the site.
- The box is a mint light surface (`data-surface="mint"`), so links in the bio are teal.
- `bio` as text renders as one paragraph. Rich text (an element with its own paragraphs, such as the author's Portable Text bio on a blog post) renders as is, so the page spaces its paragraphs.
