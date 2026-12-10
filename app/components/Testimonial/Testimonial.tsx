'use client'

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Testimonial as TestimonialCard } from "@/components/design-system/testimonial/Testimonial";
import { ProgressBar } from "@/components/design-system/feedback/ProgressBar";
import { sameOriginImageUrl } from "@/components/design-system/media/imageSrc";
import type { TestimonialSummary } from "./lazyAsciiArt.ts";
import { FIRST_TURN, nextTurn, type RotationState } from "./rotation.ts";

const TESTIMONIAL_CYCLE_DURATION_SECONDS = 20;

interface TestimonialProps {
  /**
   * The testimonials, without their ASCII art (`toTestimonialSummary`): the design-system card draws
   * the dithered photo, so no portrait art reaches the page. The first one shows first; with two or
   * more they rotate (rotation.ts), one every 20 seconds under a progress bar.
   */
  testimonials: TestimonialSummary[];
  title?: string,
  /** /screen hides the portrait and the job title. */
  shouldHideImage?: boolean
  /** The home page's white block: the section's background and teal links. */
  surface?: "mint" | "paper"
  /**
   * Use more of a wide screen: a bigger portrait and a wider quote (the home and project pages). With a title,
   * the portrait also sits centered under the heading from 1024px up.
   */
  wide?: boolean
}

/** Loads a photo the way DitheredImage will, so it comes from the browser cache when its card shows. */
function preloadPhoto(url: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = sameOriginImageUrl(url);
}

export default function Testimonial({ testimonials, title, shouldHideImage = false, surface, wide = false }: TestimonialProps) {
  const [turn, setTurn] = useState<RotationState>(FIRST_TURN);
  // The next turn, chosen when this one starts. It is random, so it is chosen in an effect, not
  // while rendering.
  const upcoming = useRef<RotationState | null>(null);
  const rotates = testimonials.length > 1;
  // `wide` with a title: the heading's center, measured from the section's left edge (which is also
  // the card's), so the card can put the portrait right under it on wide screens.
  const section = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLSpanElement>(null);
  const [headingCenter, setHeadingCenter] = useState<number | null>(null);
  const alignUnderTitle = wide && !!title && !shouldHideImage;

  // Before paint, so the card never shows in the wrong place first. Re-measured when the section
  // resizes or the heading's font loads.
  useLayoutEffect(() => {
    if (!alignUnderTitle) return;
    const measure = () => {
      const s = section.current, h = heading.current;
      if (!s || !h) return;
      const a = s.getBoundingClientRect(), b = h.getBoundingClientRect();
      setHeadingCenter(Math.round(b.left + b.width / 2 - a.left));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (section.current) observer.observe(section.current);
    if (heading.current) observer.observe(heading.current);
    return () => observer.disconnect();
  }, [alignUnderTitle]);

  useEffect(() => {
    if (!rotates) return;
    const next = nextTurn(testimonials.length, turn);
    upcoming.current = next;
    // A whole cycle ahead, so the photo is in before its card shows.
    const photo = testimonials[next.index]?.imageUrl;
    if (photo && !shouldHideImage) preloadPhoto(photo);
  }, [testimonials, turn, rotates, shouldHideImage]);

  // The list can shrink while the page is open (Sanity Live): fall back to the first one.
  const test = testimonials[turn.index] ?? testimonials[0];
  if (!test) {
    // if there is unvaild testimonial then return nothing
    return null;
  }

  return (
    <div ref={section} data-surface={surface} style={{ width: "100%" }}>
      {/* The heading stays put while the cards rotate under it. */}
      {title && (
        <div style={{ padding: "var(--space-4) var(--space-4) 0", color: "var(--black)" }}>
          {/* The span is what gets measured: as wide as the words, not the whole row. */}
          <h2 style={{ margin: 0, paddingLeft: "var(--space-4)" }}><span ref={heading} style={{ display: "inline-block" }}>{title}</span></h2>
        </div>
      )}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ease: "easeOut", duration: 0.5 }}
        exit={{ opacity: 0, y: 20 }}
        key={test.key}
      >
        <TestimonialCard
          firstName={test.firstName}
          lastName={test.lastName}
          jobTitle={test.jobTitle}
          relationship={test.relationship}
          link={test.link}
          body={test.body}
          photo={shouldHideImage ? undefined : test.imageUrl}
          photoAlt={test.imageAlt}
          hideImage={shouldHideImage}
          wide={wide}
          portraitCenter={alignUnderTitle && headingCenter != null ? headingCenter + "px" : undefined}
        />
      </motion.div>
      {rotates && (
        <ProgressBar
          duration={TESTIMONIAL_CYCLE_DURATION_SECONDS}
          // Black on the home page's white block, where mint would barely show; mint on black.
          tone={surface ? "black" : "mint"}
          // Flat on the white block: the phosphor glow reads as a grey drop shadow there.
          glow={!surface}
          cycleKey={turn.index}
          onComplete={() => {
            if (upcoming.current) setTurn(upcoming.current);
          }}
        />
      )}
    </div>
  );
}
