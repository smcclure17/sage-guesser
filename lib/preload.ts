import { getImageProps, type ImageProps } from "next/image";

// Holding on to the elements keeps them in memory, and stops repeat requests.
const loaded = new Map<string, HTMLImageElement>();

/**
 * Loads an image into the browser's cache. Pass the same src, size and `sizes` as
 * the <Image> that will show it, so both resolve to the same file.
 */
export function preload(image: Omit<ImageProps, "alt">) {
  const { props } = getImageProps({ ...image, alt: "" });
  const key = `${props.srcSet} ${props.sizes}`;
  if (loaded.has(key)) return;
  const img = new window.Image();
  img.fetchPriority = "low"; // never compete with what's on screen
  if (props.sizes) img.sizes = props.sizes;
  if (props.srcSet) img.srcset = props.srcSet;
  img.src = props.src;
  img.onerror = () => loaded.delete(key); // allow another try
  loaded.set(key, img);
}
