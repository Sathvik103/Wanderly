import React, { useEffect, useRef } from 'react';
import SmartImage from './SmartImage';
import { useCycle } from '../hooks/useCycle';

/**
 * Photographs that dissolve into each other inside a `relative overflow-hidden` box, each one
 * drifting slowly while it is up. Pass a `cycle` to control it from outside.
 */
export default function PhotoFade({ photos, cycle: outer, offset = 0, delay = 5200, eager = false }) {
  const own = useCycle(photos.length, { delay, offset });
  const cycle = outer || own;
  const current = Math.min(cycle.index, photos.length - 1);
  const layers = useRef([{ key: 0, index: current }]);
  const top = layers.current[layers.current.length - 1];
  // The picture that was up stays underneath while the new one dissolves in over it.
  if (top.index !== current) layers.current = [top, { key: top.key + 1, index: current }];

  // Fetch the next picture early so it never dissolves into an empty frame.
  const following = photos[(current + 1) % photos.length]?.src;
  useEffect(() => {
    if (following) new Image().src = following;
  }, [following]);

  return (
    <div ref={outer ? undefined : own.ref} aria-hidden="true" className="absolute inset-0">
      {layers.current.map(({ key, index }) => photos[index] && (
        <div key={key} className={`absolute inset-0 ${key ? 'photo-in' : ''}`}>
          <SmartImage src={photos[index].src} alt="" eager={eager || key > 0} className="photo-drift h-full w-full object-cover" />
        </div>
      ))}
    </div>
  );
}
