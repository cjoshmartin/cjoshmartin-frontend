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
  /** Portrait, 35rem tall, max 380px wide, rounded. */
  image?: string
  /** Alt text. */
  imageAlt?: string
  /** "dither" (default): 1-bit mint-on-black pixels, hover shows the photo. "photo": the plain image. */
  imageTreatment?: 'photo' | 'dither'
  /** Extra DitheredImage props (pixelSize, algorithm, ink, paper, invert…). */
  dither?: Partial<DitheredImageProps>
}

export function ProfileIntro({ firstName, lastName, jobTitle, location, email, github, bio, image, imageAlt = '', imageTreatment = IMAGE_STYLE, dither }: ProfileIntroProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-8)', padding: 'var(--space-8)', width: '100%', color: 'var(--on-surface-light)' }}>
      {image && imageTreatment === 'dither' && <DitheredImage src={image} alt={imageAlt} width={380} height="35rem" style={{ maxWidth: '100%' }} radius="var(--radius-photo)" position="50% 30%" {...dither} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- the plain-photo switch shows the same source the dither reads */}
      {image && imageTreatment !== 'dither' && <img src={sameOriginImageUrl(image)} alt={imageAlt} style={{ width: 'auto', height: '35rem', maxWidth: 380, objectFit: 'cover', borderRadius: 'var(--radius-photo)' }} />}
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
