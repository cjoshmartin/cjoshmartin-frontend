'use client'

import { useEffect, useState } from 'react'

/* Typed-out text with a blinking cursor, like the TypeIt intro on /start-a-project. */
export interface TypewriterProps {
  /** Text to type. */
  text: string
  /** ms per character. Default 100. */
  speed?: number
}

export function Typewriter({ text = '', speed = 100 }: TypewriterProps) {
  // Keyed by the text it's typing, so a new text starts from 0 without resetting state in the effect.
  const [typed, setTyped] = useState({ text, n: 0 })
  const [on, setOn] = useState(true)
  const n = typed.text === text ? typed.n : 0
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      const t = setTimeout(() => setTyped({ text, n: text.length }), 0)
      return () => clearTimeout(t)
    }
    const t = setInterval(() => {
      setTyped((v) => {
        const at = v.text === text ? v.n : 0
        if (at >= text.length) {
          clearInterval(t)
          return { text, n: at }
        }
        return { text, n: at + 1 }
      })
    }, speed)
    return () => clearInterval(t)
  }, [text, speed])
  useEffect(() => {
    const b = setInterval(() => setOn((v) => !v), 530)
    return () => clearInterval(b)
  }, [])
  return (
    <span aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      <span aria-hidden="true" style={{ opacity: on ? 1 : 0 }}>|</span>
    </span>
  )
}
