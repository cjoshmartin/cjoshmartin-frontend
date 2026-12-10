import type { ReactNode } from 'react'

import { DitheredImage, type DitheredImageProps } from '../media/DitheredImage.tsx'
import { sameOriginImageUrl } from '../media/imageSrc.ts'
import { IMAGE_STYLE } from '../media/imageStyle.ts'

/* Author box at the end of a post, from app/blog/[slug]/AuthorInfo: mint block, 300px rounded photo, name, title, email, location, bio. */
export interface AuthorBioProps {
  /** Full name. */
  name: string
  /** e.g. "React.JS Developer". */
  jobTitle: string
  /** Shown as a black mailto link (opens in a new tab, as on the site). */
  email?: string
  /** e.g. "Fishers, Indiana". */
  location?: string
  /** Short bio. Text renders as one paragraph; an element or array (e.g. rendered rich text, which has its own paragraphs) renders as is, in a div. */
  bio?: ReactNode
  /** Square photo, 300px, rounded 1rem. */
  image?: string
  /** Alt text. */
  imageAlt?: string
  /** "dither" (default): 1-bit mint-on-black pixels, hover shows the photo. "photo": the plain image. */
  imageTreatment?: 'photo' | 'dither'
  /** Extra DitheredImage props (pixelSize, algorithm, ink, paper, invert…). */
  dither?: Partial<DitheredImageProps>
}

export function AuthorBio({ name, jobTitle, email, location, bio, image, imageAlt = '', imageTreatment = IMAGE_STYLE, dither }: AuthorBioProps) {
  return (
    <div data-surface="mint" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-4)', padding: 'var(--space-8)', backgroundColor: 'var(--surface-mint)', color: 'var(--black)' }}>
      {image && imageTreatment === 'dither' && <DitheredImage src={image} alt={imageAlt} width={300} height={300} radius="var(--radius-photo)" position="50% 30%" {...dither} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- the plain-photo switch shows the same source the dither reads */}
      {image && imageTreatment !== 'dither' && <img src={sameOriginImageUrl(image)} alt={imageAlt} style={{ width: 300, height: 300, objectFit: 'cover', objectPosition: '50% 50%', borderRadius: 'var(--radius-photo)', flexShrink: 0 }} />}
      <div style={{ flex: '1 1 280px', display: 'flex', flexDirection: 'column' }}>
        <h2 style={{ margin: 0 }}>{name}</h2>
        <h3 style={{ margin: 0 }}>{jobTitle}</h3>
        {email && <h4 style={{ margin: 0 }}><a href={'mailto:' + email} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--black)' }}>{email}</a></h4>}
        <h4 style={{ margin: 0 }}>{location}</h4>
        {/* A <p> can't hold block content such as rich text's own paragraphs, so an element renders as is. */}
        <div>{typeof bio === 'object' && bio !== null ? bio : <p style={{ padding: 'var(--space-4) 0', margin: 0 }}>{bio}</p>}</div>
      </div>
    </div>
  )
}
