Typewriter: types a sentence one character at a time with a blinking bar cursor. Used once, on Start A Project.

```jsx
<Typewriter text="Lets gather a little info about your project…" />
```

- Shows the full text at once with reduced motion.
- The full text is also in the server HTML, in a visually hidden span, so screen readers read it once, whole, and crawlers see it. The typed copy and the cursor are `aria-hidden`.
