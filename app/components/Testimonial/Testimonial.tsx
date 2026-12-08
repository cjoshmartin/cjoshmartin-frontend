'use client'

import { useState } from "react";
import { motion } from "framer-motion";
import TestimonialProgress from "@/app/components/TestimonialProgress";
import LoadingImage from "@/app/components/LoadingImage/LoadingImage";
import TestimonialCard from "./TestimonialCard";
import type { TestimonialView } from "./testimonialView";

interface TestimonialProps {
  testimonial?: TestimonialView;
  title?: string,
  all?: TestimonialView[],
  shouldHideImage?: boolean
}

export default function Testimonial({ testimonial, title, all, shouldHideImage }: TestimonialProps) {
  const [test , setTest] = useState<TestimonialView | undefined>(testimonial);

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
      onAdvance={(newTestimonial) => {
        setTest(newTestimonial);
      }}
    />
    </div>
  );
}
