Profile intro: the first block of the home page, on mint. Centered headings, teal bracket links, bio; photo on the right.

```jsx
<ProfileIntro firstName="Josh" lastName="Martin" jobTitle="React.JS Developer" location="Fishers, Indiana" email="contact@cjoshmartin.com" github="http://github.com/cjoshmartin" bio={<RichText value={bio} />} image={photo.url} imageWidth={photo.width} imageHeight={photo.height} />
```

- Photo 35rem tall from 1200px up and 325px below (a class sets the height, since inline styles can't hold a media query). Pass `imageWidth` and `imageHeight` to keep the photo's aspect ratio (at most 380px wide), as the old intro's `width: auto` did.
- Wraps photo-on-top when the row gets too narrow for the text.
- Sits on a mint block: wrap it in `data-surface="mint"` (the home page does).
