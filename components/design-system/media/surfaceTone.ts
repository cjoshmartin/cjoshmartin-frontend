/*
 * Picks a dithered image's dot color from the block it sits on, so the dots never match it:
 * white dots on a mint (green) block, mint dots on a white block, and mint on black (the house
 * style). DitheredImage's default tone, "auto", uses this.
 */

/** A background color as 0–255 channels, alpha included. */
export type Rgba = [number, number, number, number]

/**
 * The dot color for one ancestor's background, or null to keep looking further up. Transparent
 * and black backgrounds are skipped: black is the image's own paper (or a black frame around it,
 * like AsciiPortrait's) and the page itself, so the block that decides is the first colored one.
 */
export function toneForBackground([r, g, b, a]: Rgba): 'mint' | 'white' | null {
  if (a < 128 || r + g + b < 60) return null
  // Green: the mint surface (#85ffa7) and anything like it.
  return g - Math.max(r, b) > 40 ? 'white' : 'mint'
}

/** Walks the backgrounds from the image's parent outward. Mint when nothing colored is found. */
export function toneForSurface(backgrounds: Rgba[]): 'mint' | 'white' {
  for (let i = 0; i < backgrounds.length; i++) {
    const tone = toneForBackground(backgrounds[i])
    if (tone) return tone
  }
  return 'mint'
}
