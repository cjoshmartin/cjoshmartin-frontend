/*
 * One switch for every image in the system. "dither": photos render as the house dither
 * (Floyd–Steinberg 1px, mint on black, stepped-fade reveal on hover). "photo": plain images.
 * To revert, set this to "photo".
 */
export const IMAGE_STYLE: "dither" | "photo" = "dither";
