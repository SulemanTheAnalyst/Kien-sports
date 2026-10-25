import { useState } from 'react';

interface SceneImageProps {
  /** Ordered candidate sources; each load failure falls back to the next.
   *  If every source fails the component renders nothing, letting the
   *  surface's own dark background and gradients show through — a broken
   *  campaign asset can never crash the page or leave a broken-image icon. */
  sources: string[];
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

/** Campaign imagery with an ordered fallback chain (primary asset first,
 *  existing in-repo brand photography as backup). */
export function SceneImage({ sources, alt, className = '', loading = 'lazy' }: SceneImageProps) {
  const [idx, setIdx] = useState(0);

  if (idx >= sources.length) return null;

  return (
    <img
      src={sources[idx]}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => setIdx(i => i + 1)}
    />
  );
}
