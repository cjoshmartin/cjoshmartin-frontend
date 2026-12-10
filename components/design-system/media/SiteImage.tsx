import * as React from "react";

import { DitheredImage, type DitheredImageProps } from "./DitheredImage.tsx";
import { IMAGE_STYLE } from "./imageStyle.ts";
import { sameOriginImageUrl } from "./imageSrc.ts";

/*
 * Every image in the system goes through this. It follows IMAGE_STYLE (imageStyle.ts): dithered
 * by default, or a plain cover-fit <img> when the switch is "photo" or treatment="photo" is passed.
 */

/**
 * The one image primitive: dithered (house style) or plain, following the IMAGE_STYLE switch.
 */
export interface SiteImageProps {
  src: string;
  alt?: string;
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  /** Crop focus, like object-position. */
  position?: string;
  /** Dither dot color: picked from the block around the image by default (white on mint, mint on white or black), or "mint" or "white". */
  tone?: "mint" | "white";
  /** Force "dither" or "photo" for this image, ignoring the global switch. */
  treatment?: "dither" | "photo";
  /** Show the photo now (pass the parent card's hover state). */
  revealed?: boolean;
  /** Extra DitheredImage props. */
  dither?: Partial<DitheredImageProps>;
  style?: React.CSSProperties;
}

export function SiteImage({ src, alt = "", width = "100%", height = 320, radius = 0, position = "50% 50%", tone, treatment, dither, revealed, style }: SiteImageProps) {
  const mode = treatment || IMAGE_STYLE;
  if (mode === "dither") {
    return <DitheredImage src={src} alt={alt} width={width} height={height} radius={radius} position={position} tone={tone} revealed={revealed} style={style} {...dither} />;
  }
  // A plain cover-fit photo, the same element the dither reveals; next/image would add its own
  // sizing and wrapper, which this primitive doesn't want.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={sameOriginImageUrl(src)} alt={alt} style={{ display: "block", width, height, objectFit: "cover", objectPosition: position, borderRadius: radius, flexShrink: 0, userSelect: "none", ...style }} />;
}
