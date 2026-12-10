import localFont from 'next/font/local'

/*
 * Silkscreen, the design system's heading face (h1–h3): a bitmap font that sets everything in
 * caps. SIL Open Font License 1.1 (fonts/Silkscreen-OFL.txt), from github.com/googlefonts/silkscreen.
 * The files come from the Claude Design export. The tokens use it through `--font-silkscreen`
 * (`--font-display` in tokens.css). IBM Plex Mono, the body face, is already loaded for the whole
 * site by app/layout.tsx.
 */
export const silkscreen = localFont({
  src: [
    { path: './fonts/Silkscreen-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/Silkscreen-Bold.ttf', weight: '700', style: 'normal' },
  ],
  variable: '--font-silkscreen',
  display: 'swap',
})
