import React, { useState, useEffect, useRef } from 'react';

/**
 * Scroll-triggered progressive reveal & optional deferred mounting using IntersectionObserver.
 * Respects prefers-reduced-motion and triggers once by default.
 */
const ScrollReveal = ({
  children,
  deferMount = false,
  placeholder = null,
  rootMargin = '100px 0px',
  threshold = 0.06,
  delay = 0,
  className = '',
  onVisible,
}) => {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isVisible) {
      if (onVisible) onVisible();
      return;
    }

    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      if (onVisible) onVisible();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            if (onVisible) onVisible();
            observer.unobserve(el);
          }
        });
      },
      { rootMargin, threshold }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible, rootMargin, threshold, onVisible]);

  return (
    <div
      ref={ref}
      style={delay > 0 ? { transitionDelay: `${delay}ms` } : undefined}
      className={`transition-all duration-700 ease-out motion-reduce:transition-none motion-reduce:opacity-100 motion-reduce:translate-y-0 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
      } ${className}`}
    >
      {deferMount && !isVisible ? placeholder : children}
    </div>
  );
};

export default ScrollReveal;
