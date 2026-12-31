import { useState } from 'react';

/**
 * Shared img with a graceful dark KIEN fallback. A missing or failing
 * product asset never leaves a broken-image icon, an empty hole or a layout
 * shift: the fallback tile matches the dark storefront surfaces.
 */
const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#2d2d2d"/><text x="400" y="505" font-family="Arial, sans-serif" font-size="42" font-weight="bold" fill="#6b6b6b" text-anchor="middle" letter-spacing="8">KIEN</text></svg>',
  );

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ProductImage({ src, alt, className = '', loading = 'lazy' }: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <img
      src={failedSrc === src ? FALLBACK_IMAGE : src}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
