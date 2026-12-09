/**
 * CSS modules (`*.module.css`), which Vite builds into scoped class names: the testimonial preview
 * (components/TestimonialImageInput.tsx) and the site's testimonial card it shares
 * (app/components/Testimonial/TestimonialCard.tsx).
 */
declare module '*.module.css' {
  const classes: Readonly<Record<string, string>>
  export default classes
}
