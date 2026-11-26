import { useEffect } from 'react';

// Number of open overlays currently locking the page (supports stacked modals).
let lockCount = 0;
let saved = null;

const lock = () => {
  if (lockCount++ > 0) return;
  const { body, documentElement: html } = document;
  // Width of the page scrollbar, so content doesn't jump sideways when it disappears.
  const scrollbarWidth = window.innerWidth - html.clientWidth;
  saved = {
    htmlOverflow: html.style.overflow,
    bodyOverflow: body.style.overflow,
    bodyPaddingRight: body.style.paddingRight
  };
  html.style.overflow = 'hidden';
  body.style.overflow = 'hidden';
  if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
};

const unlock = () => {
  if (lockCount === 0 || --lockCount > 0) return;
  const { body, documentElement: html } = document;
  html.style.overflow = saved.htmlOverflow;
  body.style.overflow = saved.bodyOverflow;
  body.style.paddingRight = saved.bodyPaddingRight;
  saved = null;
};

/**
 * Stops the page behind a modal / bottom sheet from scrolling while `active` is true.
 * Call it unconditionally at the top of the component (before any early return).
 */
export const useBodyScrollLock = (active) => {
  useEffect(() => {
    if (!active) return undefined;
    lock();
    return unlock;
  }, [active]);
};
