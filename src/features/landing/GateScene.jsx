import React, { useRef } from 'react';
import { lerp, span, useScene } from '../../hooks/useScene';
import { PHOTOS, masked, plate } from './scenery';

/** A framed photograph grows to the full window, then the camera passes through its doorway. */
export default function GateScene() {
  const root = useRef(null);
  const frame = useRef(null);
  const garden = useRef(null);
  const gate = useRef(null);
  const copy = useRef(null);

  useScene(
    root,
    ({ p, view, x, y, vw, vh }) => {
      const phone = vw < 640;
      // Growing starts while the section is still arriving, so the pin is never a dead stop.
      const open = span(p, 0, 0.26);
      const fly = span(p, 0.16, 0.86);
      const settle = span(p, 0.7, 0.94);
      const inset = 1 - open;
      // On a phone the doorway is wider than the screen, so the scene starts further back.
      const back = phone ? 0.66 : 1.04;
      frame.current.style.clipPath = `inset(${inset * vh * (phone ? 0.17 : 0.13)}px ${inset * vw * (phone ? 0.05 : 0.14)}px ${inset * vh * (phone ? 0.24 : 0.13)}px round ${inset * 32}px)`;
      gate.current.style.transform = `translate3d(${x * 16}px, ${y * 8}px, 0) scale(${lerp(back, 1.04, open) + fly ** 1.7 * 3.4})`;
      gate.current.style.opacity = 1 - span(p, 0.74, 0.86);
      garden.current.style.transform = `translate3d(${x * -8}px, ${lerp(phone ? lerp(4, 8, open) : 16.5, 9.5, fly)}%, 0) scale(${lerp(phone ? lerp(0.94, 1.08, open) : 1.25, phone ? 1.12 : 1.36, fly) + (view - 0.5) * 0.02})`;
      copy.current.style.transform = `translate3d(0, ${(1 - settle) * 70}px, 0)`;
      copy.current.style.opacity = settle;
    },
    { rest: 1 }
  );

  return (
    <section ref={root} className="relative h-[320svh] bg-paper motion-reduce:h-[100svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={frame} className="absolute inset-0 overflow-hidden bg-[#B9BFDA] [will-change:clip-path]">
          <div className="cover-plate">
            <div
              ref={garden}
              className="plate absolute inset-0 origin-[50%_50%] will-change-transform"
              style={{ backgroundImage: `url("${plate(PHOTOS.garden, 2200)}")` }}
            />
            <div
              ref={gate}
              className="plate absolute inset-0 origin-[50%_42%] will-change-transform"
              style={masked(PHOTOS.gate, 'gate-front', 2200)}
            />
          </div>
          <div ref={copy} className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,transparent,rgba(15,33,56,0.86)_58%)] pb-12 pt-40 text-white sm:pb-16">
            <div className="frame grid gap-x-8 gap-y-4 lg:grid-cols-12 lg:items-end">
              <h2 className="text-[clamp(2.4rem,6.4vw,5.5rem)] font-bold leading-[0.98] tracking-[-0.04em] lg:col-span-8">
                Everyone arrives with the same plan
              </h2>
              <p className="max-w-[40ch] text-lg leading-snug lg:col-span-4 lg:pb-2">
                Dates, budget, places and payments stay in step for the whole group, from the first
                idea to the last bill.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
