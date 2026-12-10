import type { ReactNode } from 'react'

import { MediaWrap } from '../../../components/design-system/content/MediaWrap.tsx'
import { DitheredImage, type DitheredImageProps } from '../../../components/design-system/media/DitheredImage.tsx'
import { ModelViewer } from '../../../components/design-system/media/ModelViewer.tsx'
import { SiteImage } from '../../../components/design-system/media/SiteImage.tsx'
import type { DemoData, DemoImage, DemoSource } from '../demoTypes.ts'
import { EmptyNote, From, Spec, stretch } from './ui.tsx'

function sourced(text: ReactNode, source: DemoSource | undefined): ReactNode {
  return (
    <>
      {text}
      {source && <From {...source} />}
    </>
  )
}

/** The dither variants of the export, on the author's portrait and a testimonial photo. */
function DitherVariants({ portrait, second }: { portrait: DemoImage; second?: DemoImage }) {
  const withSecond: [string, Partial<DitheredImageProps>][] = second
    ? [
        ['Default · second portrait', { src: second.url, position: '50% 20%' }],
        ['tone="white" · second portrait', { tone: 'white', src: second.url, position: '50% 20%' }],
      ]
    : []
  const variants: [string, Partial<DitheredImageProps>][] = [
    ['Default · Floyd–Steinberg · 1px', {}],
    ['tone="white"', { tone: 'white' }],
    ...withSecond,
    ['Variant · Floyd–Steinberg · 2px', { pixelSize: 2 }],
    ['Variant · Atkinson · 3px', { algorithm: 'atkinson', pixelSize: 3 }],
    ['Variant · Bayer · 3px', { algorithm: 'bayer', pixelSize: 3 }],
    ['Variant · black on mint · 4px', { ink: 'var(--black)', paper: 'var(--mint)', invert: true, pixelSize: 4, algorithm: 'atkinson' }],
    ['Variant · color · 3px', { mode: 'color', pixelSize: 3 }],
  ]
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 16 }}>
      {variants.map(([label, options]) => (
        <Spec key={label} label={label} style={{ alignItems: 'stretch' }}>
          <DitheredImage src={portrait.url} alt="" height={260} position="50% 25%" reveal {...options} />
        </Spec>
      ))}
    </div>
  )
}

function MediaWrapDemo({ wrap, video }: Pick<DemoData, 'wrap' | 'video'>) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28, maxWidth: 720 }}>
      {wrap?.image ? (
        <>
          <Spec label={sourced('MediaWrap · image left · text above, beside and below', wrap.source)} style={stretch}>
            <MediaWrap align="left" startLine={3} src={wrap.image.url} alt={wrap.image.alt} caption={wrap.image.alt} text={wrap.text} />
          </Spec>
          <Spec label={sourced('MediaWrap · image right · rich paragraphs (CSS float), as RichText wraps left and right images', wrap.source)} style={stretch}>
            <MediaWrap align="right" src={wrap.image.url} alt={wrap.image.alt}>
              {[wrap.textBefore, wrap.textAfter].filter(Boolean).map((paragraph, i) => (
                <p key={i} style={{ margin: '0 0 1rem' }}>
                  {paragraph}
                </p>
              ))}
            </MediaWrap>
          </Spec>
          <Spec label={sourced('MediaWrap · image full width', wrap.source)} style={stretch}>
            <MediaWrap
              align="full"
              src={wrap.image.url}
              alt={wrap.image.alt}
              mediaHeight={300}
              caption="Full width"
              textBefore={wrap.textBefore}
              text={wrap.textAfter}
            />
          </Spec>
        </>
      ) : (
        <Spec label="MediaWrap · image" style={stretch}>
          <EmptyNote>No client project with text and an image in Sanity.</EmptyNote>
        </Spec>
      )}
      {wrap && video ? (
        <>
          <Spec label={sourced('MediaWrap · video right', video.source)} style={stretch}>
            <MediaWrap align="right" startLine={3} kind="video" src={video.url} caption={video.source.title} text={wrap.text} />
          </Spec>
          <Spec label={sourced('MediaWrap · video full width', video.source)} style={stretch}>
            <MediaWrap align="full" kind="video" src={video.url} mediaHeight={300} textBefore={wrap.textBefore} text={wrap.textAfter} />
          </Spec>
        </>
      ) : (
        <Spec label="MediaWrap · video" style={stretch}>
          <EmptyNote>{video ? 'No client project with text in Sanity.' : 'No converted video in a blog post or project in Sanity.'}</EmptyNote>
        </Spec>
      )}
    </div>
  )
}

/** Images, dithering, text wrapping around media, and the 3D model viewer. */
export function MediaDemo({ author, testimonial, wrap, video, model }: Pick<DemoData, 'author' | 'testimonial' | 'wrap' | 'video' | 'model'>) {
  const portrait = author?.image
  const siteImage = wrap?.image ?? portrait
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {portrait ? (
        <Spec label={sourced('DitheredImage · hover any of them for the photo', author?.source)} style={stretch}>
          <DitherVariants portrait={portrait} second={testimonial?.image} />
        </Spec>
      ) : (
        <Spec label="DitheredImage" style={stretch}>
          <EmptyNote>No home page author with a photo in Sanity.</EmptyNote>
        </Spec>
      )}
      {siteImage ? (
        <Spec label={sourced('SiteImage · follows IMAGE_STYLE (dither) · treatment="photo"', wrap?.image ? wrap.source : author?.source)} style={stretch}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            <SiteImage src={siteImage.url} alt={siteImage.alt} height={240} />
            <SiteImage src={siteImage.url} alt={siteImage.alt} height={240} treatment="photo" />
          </div>
        </Spec>
      ) : (
        <Spec label="SiteImage" style={stretch}>
          <EmptyNote>No project image or author photo in Sanity.</EmptyNote>
        </Spec>
      )}
      <Spec label="Text wrapping around images and video (Pretext) · shown at the 720px article width" style={stretch}>
        <MediaWrapDemo wrap={wrap} video={video} />
      </Spec>
      {portrait && (
        <Spec label="On the site's surfaces · mint dots vs white dots, on mint and white blocks" style={stretch}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
            {[
              ['var(--surface-mint)', 'on a mint block'],
              ['var(--surface-paper)', 'on a white block'],
            ].map(([bg, where]) => (
              <div key={where} style={{ background: bg, color: '#000', padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 12 }}>
                  {[
                    ['var(--mint)', 'mint dots'],
                    ['var(--white)', 'white dots'],
                  ].map(([ink, l]) => (
                    <div key={l} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <DitheredImage src={portrait.url} alt="" height={220} ink={ink} radius="var(--radius-photo)" position="50% 25%" />
                      <small>{l}</small>
                    </div>
                  ))}
                </div>
                <small>
                  <b>{where}</b>
                </small>
              </div>
            ))}
          </div>
        </Spec>
      )}
      {model ? (
        <>
          <Spec label={sourced('ModelViewer · tone="mint" (default) · scroll it into view to power on · drag the model or the bar', model.source)} style={stretch}>
            <ModelViewer src={model.url} name={model.name} />
          </Spec>
          <Spec label={sourced('ModelViewer · tone="white"', model.source)} style={stretch}>
            <ModelViewer src={model.url} name={model.name} tone="white" />
          </Spec>
        </>
      ) : (
        <Spec label="ModelViewer" style={stretch}>
          <EmptyNote>No 3D model in a blog post or project in Sanity.</EmptyNote>
        </Spec>
      )}
    </div>
  )
}
