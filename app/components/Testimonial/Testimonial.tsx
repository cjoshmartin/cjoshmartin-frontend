'use client'

import { useCallback, useState } from "react";
import { motion } from "framer-motion";
import TestimonialProgress from "@/app/components/TestimonialProgress";
import LoadingImage from "@/app/components/LoadingImage/LoadingImage";
import TestimonialCard from "./TestimonialCard";
import { createAsciiArtLoader, type TestimonialSummary } from "./lazyAsciiArt";
import type { TestimonialView } from "./testimonialView";

interface TestimonialProps {
  /** The testimonial shown first, with its portrait. */
  testimonial?: TestimonialView;
  title?: string,
  /**
   * The home page's rotation, without portraits: each one loads a turn ahead (lazyAsciiArt.ts), so
   * the page's HTML carries only the portrait it shows.
   */
  all?: TestimonialSummary[],
  shouldHideImage?: boolean
}

export default function Testimonial({ testimonial, title, all, shouldHideImage }: TestimonialProps) {
  const [test , setTest] = useState<TestimonialView | undefined>(testimonial);
  const [loadAsciiArt] = useState(() =>
    createAsciiArtLoader(testimonial ? { [testimonial.key]: testimonial.asciiArt } : {}),
  );
  const preloadAsciiArt = useCallback(
    (upcoming: TestimonialSummary) => void loadAsciiArt(upcoming.key),
    [loadAsciiArt],
  );
  // The card changes once the portrait is in, so it always mounts with its art.
  const showTestimonial = useCallback(
    async (next: TestimonialSummary) => setTest({ ...next, asciiArt: await loadAsciiArt(next.key) }),
    [loadAsciiArt],
  );

  if(!test){
    // if there is unvaild testimonial then return nothing
    return null;
  }

  const imageUrl = test.imageUrl;

  return (
    <div style={{
      width: "100%"
    }}>
    <div
      style={{
        color: "black",
        padding: "1rem",
        width: "100%",
      }}
    >
      {title && (
        <>
          <h2 style={{ paddingLeft: "1rem" }}>{title}</h2>
        </>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ease: "easeOut", duration: 0.5 }}
        exit={{ opacity: 0, y: 20 }}
        key={test.jobTitle}
      >
        {/* Keyed by testimonial so the hover reveal resets when the rotation moves on. */}
        <TestimonialCard
          key={test.key}
          testimonial={test}
          hideImage={shouldHideImage}
          renderRevealedImage={
            imageUrl
              ? ({ className, alt, isRevealed }) => (
                  <LoadingImage
                    className={className}
                    src={imageUrl}
                    alt={alt}
                    fill
                    sizes="208px"
                    loading="eager"
                    wrapperStyle={{ position: "absolute", inset: 0, opacity: isRevealed ? 1 : 0 }}
                  />
                )
              : undefined
          }
        />
      </motion.div>
    </div>
    <TestimonialProgress
      all={all}
      onUpcoming={preloadAsciiArt}
      onAdvance={showTestimonial}
    />
    </div>
  );
}
