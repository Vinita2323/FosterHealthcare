import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { USER_PATHS } from '../../paths';
import { PROMO_BANNERS } from '../../constants/promos';

const AUTO_MS = 4000;

/** Auto-scrolling promotional banners. Swipe or tap a dot to change; auto-advance pauses while touched. */
export const PromoBanners = () => {
  const trackRef = useRef(null);
  const pausedRef = useRef(false);
  const [index, setIndex] = useState(0);

  const goTo = (i) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => {
      const el = trackRef.current;
      if (!el || pausedRef.current) return;
      const cur = Math.round(el.scrollLeft / el.clientWidth);
      el.scrollTo({ left: ((cur + 1) % PROMO_BANNERS.length) * el.clientWidth, behavior: 'smooth' });
    }, AUTO_MS);
    return () => clearInterval(timer);
  }, []);

  const onScroll = (e) => {
    const el = e.currentTarget;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <section className="pt-0 lg:pt-8" aria-label="Promotions" aria-roledescription="carousel">
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={onScroll}
          onTouchStart={() => { pausedRef.current = true; }}
          onTouchEnd={() => { setTimeout(() => { pausedRef.current = false; }, 3000); }}
          onMouseEnter={() => { pausedRef.current = true; }}
          onMouseLeave={() => { pausedRef.current = false; }}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none lg:rounded-xl"
        >
          {PROMO_BANNERS.map((b, i) => (
            <Link
              key={b.id}
              to={USER_PATHS[b.to]}
              aria-label={`${b.alt} (${i + 1} of ${PROMO_BANNERS.length})`}
              aria-roledescription="slide"
              className="snap-start shrink-0 w-full h-[168px] lg:h-[260px] bg-white"
            >
              <img src={b.image} alt="" className="w-full h-full object-cover" draggable="false" />
            </Link>
          ))}
        </div>
        <div className="absolute bottom-2 right-3 flex gap-1.5" role="group" aria-label="Choose banner">
          {PROMO_BANNERS.map((b, i) => (
            <button
              key={b.id}
              type="button"
              aria-label={`Show banner ${i + 1}`}
              aria-pressed={index === i}
              onClick={() => goTo(i)}
              className={`h-1.5 rounded-full transition-all ${index === i ? 'w-4 bg-[#0a5fc0]' : 'w-1.5 bg-[#0a5fc0]/30'}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
