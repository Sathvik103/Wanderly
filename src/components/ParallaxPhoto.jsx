import React, { useRef } from 'react';
import SmartImage from './SmartImage';
import { useScene } from '../hooks/useScene';

/** A photograph that moves a little slower than the page. Fills a `relative overflow-hidden` box. */
export default function ParallaxPhoto({ src, alt = '', fallbackLabel = '', eager = false }) {
  const root = useRef(null);
  const picture = useRef(null);

  useScene(root, ({ view, x }) => {
    picture.current.style.transform = `translate3d(${x * -6}px, ${(view - 0.5) * 14}%, 0) scale(1.03)`;
  });

  return (
    <div ref={root} className="absolute inset-0">
      <div ref={picture} className="absolute inset-x-0 -inset-y-[12%] will-change-transform">
        <SmartImage src={src} alt={alt} fallbackLabel={fallbackLabel} eager={eager} className="h-full w-full object-cover" />
      </div>
    </div>
  );
}
