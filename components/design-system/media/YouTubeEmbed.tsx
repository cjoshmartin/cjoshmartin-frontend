import { stegaClean } from '@sanity/client/stega'

import { getYouTubeEmbedUrl } from '@/lib/youtube'

/*
 * A YouTube player, full width at 16:9. Shared by RichText (`youtube` blocks) and the post and
 * project hero (app/components/HeaderGenerator.tsx), so both embed the same way. It was
 * app/components/PortableTextBody/YouTubeEmbed.tsx, which used Wagtail's oEmbed markup (a
 * `.responsive-object` wrapper sized by app/globals.css); the sizing is inline now (REP-242).
 */
export function YouTubeEmbed({ url }: { url: string | null | undefined }) {
  const cleanUrl = stegaClean(url ?? '')
  const src = getYouTubeEmbedUrl(cleanUrl)

  if (!src) {
    // The Studio only accepts YouTube video URLs, so this only happens while a draft is being
    // edited. Skip the player instead of failing the whole page.
    console.error(`YouTubeEmbed: not a YouTube video URL: ${JSON.stringify(cleanUrl)}`)
    return null
  }

  return (
    <iframe
      src={src}
      style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '16 / 9', border: 0 }}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
      title="YouTube video player"
    />
  )
}
