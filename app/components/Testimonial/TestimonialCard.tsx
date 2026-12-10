import { Fragment, useState, type ReactNode } from "react";

import type { AsciiArt } from "./asciiArt";
import styles from "./TestimonialCard.module.css";

/*
 * The testimonial card: the ASCII portrait that reveals the photo on hover, the quote, and
 * "First Last // Job title // Relationship". The Studio shows it under a testimonial's photo field
 * (studio/components/TestimonialImageInput.tsx). The site showed it on the home page, on project
 * pages and on /screen until REP-242, which moved them to the design-system Testimonial (a dithered
 * photo in place of the ASCII art; Testimonial.tsx).
 *
 * The Studio imports this file from outside its own package, so it has no Next.js imports: no
 * next/image, no `@/` alias, no framer-motion. Each side passes its own image for the photo.
 */

/** What the card shows. The site's `TestimonialView` has all of these fields. */
export interface TestimonialCardData {
  firstName: string;
  lastName: string;
  jobTitle: string;
  relationship: string;
  link?: string;
  /** Plain text of the rich-text body. */
  body: string;
  /** The parsed art, or null when there is none or it is not the generator's markup. */
  asciiArt: AsciiArt | null;
  imageAlt: string;
}

/** What the card hands its image slot. */
export interface RevealedImageProps {
  /** Places and frames the photo over the art: position, size, border and `object-fit`. */
  className: string;
  alt: string;
  /** True while the portrait is hovered or touched: the photo shows instead of the art. */
  isRevealed: boolean;
}

export interface TestimonialCardProps {
  testimonial: TestimonialCardData;
  /** The photo revealed on hover. Leave it out when there is no photo. */
  renderRevealedImage?: (image: RevealedImageProps) => ReactNode;
  /** /screen hides the portrait and the job title. */
  hideImage?: boolean;
  /**
   * `responsive` (the site) stacks the card when the viewport is 1200px wide or less. `desktop`
   * (the Studio) always uses the row layout.
   */
  layout?: "responsive" | "desktop";
}

/**
 * The parsed art as React elements: the same spans, line breaks and whitespace the stored markup
 * describes, without ever injecting the markup itself.
 */
function AsciiArtContent({ art }: { art: AsciiArt }) {
  const pieces = art.pieces.map((piece, index) => {
    if (piece.type === "char") {
      return (
        <span key={index} style={{ color: piece.color }}>
          {piece.text}
        </span>
      );
    }
    if (piece.type === "br") {
      return <br key={index} />;
    }
    return <Fragment key={index}>{piece.text}</Fragment>;
  });
  return (
    <>
      {art.leading}
      {art.wrapped ? <span>{pieces}</span> : pieces}
      {art.trailing}
    </>
  );
}

export default function TestimonialCard({
  testimonial,
  renderRevealedImage,
  hideImage = false,
  layout = "responsive",
}: TestimonialCardProps) {
  const [isRevealed, setIsRevealed] = useState<boolean>(false);

  return (
    <div className={layout === "responsive" ? `${styles.container} ${styles.responsive}` : styles.container}>
      <div
        className={styles.imageWrapper}
        style={{
          display: hideImage ? "none" : undefined,
        }}
        onMouseEnter={() => setIsRevealed(true)}
        onMouseLeave={() => setIsRevealed(false)}
        onTouchStart={() => setIsRevealed(true)}
        onTouchEnd={() => setIsRevealed(false)}
      >
        {/*
          The art is thousands of symbol characters of real text. It is decoration, so keep it out
          of the page's text: screen readers skip it (aria-hidden), Google leaves it out of
          snippets (data-nosnippet), and text extractors such as Readability drop aria-hidden
          elements. The photo's alt text, in the slot below, stays readable.
        */}
        <div
          className={styles.image}
          style={{ opacity: isRevealed ? 0 : 1 }}
          aria-hidden="true"
          data-nosnippet=""
        >
          {testimonial.asciiArt && <AsciiArtContent art={testimonial.asciiArt} />}
        </div>
        {renderRevealedImage?.({ className: styles.revealedImage, alt: testimonial.imageAlt, isRevealed })}
      </div>
      <div className={styles.contentContainer}>
        {testimonial.body}
        <div
          className={styles.infoContainer}
          style={{
            maxWidth: hideImage ? "initial" : "450px",
          }}
        >
          <h3>
            <a href={testimonial.link} target="blank">
              {testimonial.firstName} {testimonial.lastName}
            </a>
          </h3>
          {/* eslint-disable-next-line react/jsx-no-comment-textnodes */}
          <h3>//</h3>
          {!hideImage && (
            <>
              <h3>{testimonial.jobTitle}</h3>
              {/* eslint-disable-next-line react/jsx-no-comment-textnodes */}
              <h3>//</h3>
            </>
          )}
          <h3 style={{ maxWidth: "15rem", textTransform: "capitalize" }}>
            {testimonial.relationship}
          </h3>
        </div>
      </div>
    </div>
  );
}
