import { getImageProps } from "next/image";
import type { Media } from "@/payload-types";

/**
 * A picture at the size the screen needs rather than the whole upload: a
 * phone gets a few hundred pixels instead of two thousand. Smaller pictures
 * load sooner and, moved by a strip, stay sharp instead of breaking into
 * jagged pixels. Pictures without their size, or not hosted with us, are
 * used as they are.
 */
export function fit(image: Media, sizes: string): { src: string; srcSet?: string; sizes?: string } {
  const src = image.url ?? "";
  if (!image.width || !image.height || !/^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(src)) return { src };
  const { props } = getImageProps({ src, alt: "", width: image.width, height: image.height, sizes, quality: 75 });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}
