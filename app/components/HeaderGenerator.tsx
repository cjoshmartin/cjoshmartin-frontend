import { YouTubeEmbed } from "@/components/design-system/media/YouTubeEmbed";
import { stegaClean } from "@sanity/client/stega";
import { DEFAULT_IMAGE, DEFAULT_IMAGE_ALT } from "@/components/design-system/cards/defaultImage";
import { SiteImage } from "@/components/design-system/media/SiteImage";
import { hasAsset, imageUrl, scaledDimensions } from "@/sanity/lib/image";
import type { HeroMediaValue, ImageWithAltValue } from "@/sanity/lib/types";

/** Widest rendition of a hero image. */
const HERO_IMAGE_WIDTH = 1600

/** Size of the default image, a 3:2 photo (the old <img> showed it at its own aspect ratio). */
const DEFAULT_IMAGE_SIZE = { width: 1170, height: 780 }

/**
 * The hero image: full width at its own aspect ratio, or the full height of a wrapper that sets
 * one (a percentage height against an auto height falls back to the aspect ratio). `className`
 * goes on the wrapper, which carries the page's fade mask and spacing.
 */
function HeroImage({ src, alt, width, height, className }: {
    src: string,
    alt?: string,
    width: number,
    height: number,
    className?: string,
}) {
    return (
      <div className={className}>
        <SiteImage src={src} alt={alt} width="100%" height="100%" style={{ aspectRatio: `${width} / ${height}` }} />
      </div>
    )
}

/**
 * The hero of a blog post or project: the first hero media item (a YouTube video or an image),
 * otherwise the fallback image (a project's preview image), otherwise the default image.
 */
export default function HeaderGenerator({heroMedia, fallbackImage, className}: {
    heroMedia?: HeroMediaValue | null,
    fallbackImage?: ImageWithAltValue | null,
    className?: string,
}){
    const currentVisual = heroMedia ? heroMedia[0] : undefined
    if ( currentVisual?._type === "youtube") {
        return (
          <div>
            <YouTubeEmbed url={currentVisual.url} />
          </div>
        );
    }

    const image = currentVisual ?? fallbackImage;
    if (!hasAsset(image)) {
        return (
          <HeroImage
            src={DEFAULT_IMAGE}
            alt={DEFAULT_IMAGE_ALT}
            {...DEFAULT_IMAGE_SIZE}
            className={className}
          />
        )
    }

    const { width, height } = scaledDimensions(image, HERO_IMAGE_WIDTH);
    return (
      <HeroImage
        src={imageUrl(image, HERO_IMAGE_WIDTH)}
        alt={stegaClean(image.alt) ?? undefined}
        width={width}
        height={height}
        className={className}
      />
    )
}
