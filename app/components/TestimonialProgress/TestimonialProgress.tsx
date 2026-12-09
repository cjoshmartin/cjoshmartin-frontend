'use client'

import { useEffect, useRef, useState } from "react";
import styles from './TestimonialProgress.module.css'
import type { TestimonialSummary } from "@/app/components/Testimonial";
import { FIRST_TURN, nextTurn, type RotationState } from "./rotation";

const TESTIMONIAL_CYCLE_DURATION_SECONDS = 30;

interface TestimonialProgressProps {
  all?: TestimonialSummary[];
  /** Called with the next testimonial as soon as it is chosen, a whole cycle ahead, so its portrait can load. */
  onUpcoming?: (testimonial: TestimonialSummary) => void;
  /** Called when the bar fills. The next cycle starts once it has resolved. */
  onAdvance: (testimonial: TestimonialSummary) => void | Promise<void>;
}

export default function TestimonialProgress({ all, onUpcoming, onAdvance }: TestimonialProgressProps) {
  const [turn, setTurn] = useState<RotationState>(FIRST_TURN);
  // The next turn, chosen when this one starts. It is random, so it is chosen in an effect, not
  // while rendering.
  const upcoming = useRef<RotationState | null>(null);

  useEffect(() => {
    if (!all || all.length < 2) return;
    const next = nextTurn(all.length, turn);
    upcoming.current = next;
    onUpcoming?.(all[next.index]);
  }, [all, turn, onUpcoming]);

  const advanceToUpcomingTestimonial = async () => {
    const next = upcoming.current;
    if (!all || !next) return;

    await onAdvance(all[next.index]);
    setTurn(next);
  };

  if (!all || all.length <= 1) {
    return null;
  }

  return (
    <div className={styles.testimonialProgressContainer}>
      <div className={styles.testimonialProgressTrack}>
        <div
          key={turn.index}
          className={styles.testimonialProgressFill}
          style={{ animationDuration: `${TESTIMONIAL_CYCLE_DURATION_SECONDS}s` }}
          onAnimationEnd={() => void advanceToUpcomingTestimonial()}
        />
      </div>
    </div>
  );
}
