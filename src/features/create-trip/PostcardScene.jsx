import React, { useEffect, useState } from 'react';
import PeakScene from '../../components/PeakScene';

/**
 * The view on the card. The mountain is always there; a place's photograph fades in over it
 * once it has loaded, and the last one stays put until then, so the card never blinks.
 */
export default function PostcardScene({ src }) {
  const [photos, setPhotos] = useState([]);
  const [shown, setShown] = useState(null);

  useEffect(() => {
    if (!src) {
      setShown(null);
      return undefined;
    }
    let current = true;
    const image = new Image();
    image.onload = () => {
      if (!current) return;
      setPhotos((previous) => [...previous.filter((item) => item !== src).slice(-2), src]);
      requestAnimationFrame(() => requestAnimationFrame(() => current && setShown(src)));
    };
    image.onerror = () => current && setShown(null);
    image.src = src;
    return () => {
      current = false;
    };
  }, [src]);

  return (
    <div aria-hidden="true" className="absolute inset-0 isolate">
      <PeakScene width={1400} />
      {photos.map((item) => (
        <img
          key={item}
          src={item}
          alt=""
          className={`ct-photo ${item === shown ? 'is-shown' : ''} ${shown ? 'has-next' : ''}`}
        />
      ))}
    </div>
  );
}
