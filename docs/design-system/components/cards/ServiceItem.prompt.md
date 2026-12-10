Service item: one row of the home page Services section. Image on one side, text on the other; alternate rows flip.

```jsx
<ServiceItem title="Web Developement" description="…" linkText="Checkout examples of Web Development" href="/projects?medium=Web" />
<ServiceItem title="Mobile Developement" description={<RichText value={service.description} />} reverse />
```

- Black text on the section's mint or white surface.
- Hover scales to 1.01.
- `description` as a string is one paragraph; rich text (`<RichText>`) renders as given, since its blocks can't sit inside a `<p>`.
