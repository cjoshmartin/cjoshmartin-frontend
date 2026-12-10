import type { ReactNode } from 'react'

import { DitheredImage, type DitheredImageProps } from '../media/DitheredImage.tsx'
import { sameOriginImageUrl } from '../media/imageSrc.ts'
import { IMAGE_STYLE } from '../media/imageStyle.ts'
import { BracketLink } from '../navigation/BracketLink.tsx'

/* Home page intro, from app/components/intro/DesktopIntro: "Who Am I?", name, title, location, bracket links and bio, photo on the right. */
export interface ProfileIntroProps {
  /** First name. */
  firstName: string
  /** Last name. */
  lastName: string
  /** Title. */
  jobTitle: string
  /** Location. */
  location: string
  /** Inline bracket mailto link. */
  email?: string
  /** Inline bracket link. */
  github?: string
  /** Paragraphs. */
  bio?: ReactNode
  /** Portrait, rounded: 35rem tall from 1200px up, 325px below; at most 380px wide. */
  image?: string
  /** Alt text. */
  imageAlt?: string
  /** The photo's width in px (any scale, with imageHeight): the frame keeps its aspect ratio, as the old `width: auto` did. Without both, the frame is 380px wide. */
  imageWidth?: number
  /** The photo's height in px, with imageWidth. */
  imageHeight?: number
  /** "dither" (default): 1-bit mint-on-black pixels, hover shows the photo. "photo": the plain image. */
  imageTreatment?: 'photo' | 'dither'
  /** Extra DitheredImage props (pixelSize, algorithm, ink, paper, invert…). */
  dither?: Partial<DitheredImageProps>
}

// The photo is 35rem tall from 1200px up and 325px below, as on the old intro. Inline styles can't
// hold a media query, so the height is a custom property set by this class.
const PHOTO_HEIGHT = '.ds-profile-intro{--ds-profile-photo-height:325px}@media (min-width:1200px){.ds-profile-intro{--ds-profile-photo-height:35rem}}'

export function ProfileIntro({ firstName, lastName, jobTitle, location, email, github, bio, image, imageAlt = '', imageWidth, imageHeight, imageTreatment = IMAGE_STYLE, dither }: ProfileIntroProps) {
  const aspectRatio = imageWidth && imageHeight ? imageWidth / imageHeight : undefined
  return (
    <div className="ds-profile-intro" style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-8)', padding: 'var(--space-8)', width: '100%', color: 'var(--on-surface-light)' }}>
      <style>{PHOTO_HEIGHT}</style>
      {image && imageTreatment === 'dither' && <DitheredImage src={image} alt={imageAlt} width={aspectRatio ? 'auto' : 380} height="var(--ds-profile-photo-height)" style={{ maxWidth: 'min(380px, 100%)', aspectRatio }} radius="var(--radius-photo)" position="50% 30%" {...dither} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- the plain-photo switch shows the same source the dither reads */}
      {image && imageTreatment !== 'dither' && <img src={sameOriginImageUrl(image)} alt={imageAlt} style={{ width: 'auto', height: 'var(--ds-profile-photo-height)', maxWidth: 'min(380px, 100%)', objectFit: 'cover', borderRadius: 'var(--radius-photo)' }} />}
      <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 'var(--space-2)' }}>
        <h1 style={{ margin: 0 }}>Who Am I?</h1>
        <h2 style={{ margin: 0 }}>{firstName} {lastName}</h2>
        <h2 style={{ margin: 0 }}>{jobTitle}</h2>
        <h2 style={{ margin: 0 }}>{location}</h2>
        {email && <BracketLink variant="inline" onLight title={email} href={'mailto:' + email} external />}
        {github && <BracketLink variant="inline" onLight title={github} href={github} external />}
        <div>{bio}</div>
      </div>
    </div>
  )
}
