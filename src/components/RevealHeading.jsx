import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function RevealHeading({
  as: Tag = 'h2',
  text,
  className = '',
  immediate = false,
}) {
  const ref = useRef(null);
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      const wordEls = el.querySelectorAll('.reveal-word');
      if (!wordEls.length) return;

      gsap.fromTo(
        wordEls,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: immediate
            ? undefined
            : {
                trigger: el,
                start: 'top 90%',
                once: true,
              },
        },
      );
    }, el);

    return () => ctx.revert();
  }, [text, immediate]);

  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block overflow-hidden align-top"
          aria-hidden="true"
        >
          <span className="reveal-word inline-block">
            {word}
            {index < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </Tag>
  );
}
