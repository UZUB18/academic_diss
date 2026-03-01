"use client";

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

const words = ["Masquerade", "Masochism", "Martyrdom", "Obedience"];

type AnimatedTextProps = {
  className?: string;
  direction?: "forward" | "reverse";
};

export default function AnimatedText({ className = "", direction = "forward" }: AnimatedTextProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const headingsRef = useRef<HTMLHeadingElement[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;
    const H = headingsRef.current.filter(Boolean); // Clean any nulls
    const HEADINGS = [...H, ...H, ...H];
    const initialX = direction === "reverse" ? -100 : 100;
    const exitX = direction === "reverse" ? 100 : -100;
    const transformOrigin = direction === "reverse" ? "-20% 100%" : "120% 100%";

    gsap.set(HEADINGS, {
      xPercent: initialX,
      transformOrigin,
    });

    const TL = gsap.timeline({
      paused: true,
    });

    for (let h = 0; h < HEADINGS.length - 1; h++) {
      TL.set(HEADINGS[h + 1], {
        '--t': '100%',
        '--l': 0,
      })
      .to(HEADINGS[h], {
        xPercent: 0,
        opacity: 1,
        duration: 1,
      })
      .to(HEADINGS[h], {
        xPercent: exitX,
        duration: 1,
      })
      .to(HEADINGS[h + 1], {
        xPercent: 0,
        opacity: 1,
        duration: 1,
      }, '<')
      .to(HEADINGS[h], {
        rotate: 75,
        duration: 1,
      })
      .to(HEADINGS[h], {
        '--l': '100%',
        duration: 1,
      })
      .to(HEADINGS[h + 1], {
        '--t': 0,
        duration: 1,
      }, '<')
      .to(HEADINGS[h], {
        opacity: 0,
        duration: 1,
      })
      .set(HEADINGS[h], {
        xPercent: initialX,
        rotate: 0,
      });
    }

    // A full cycle for 4 words takes 20 seconds (4 words * 5s per loop iteration)
    // We start at time: 20 (which is the beginning of the second set of 4 words in the HEADINGS array)
    // and scrub to time: 40 (the end of the second set of 4 words).
    // duration: 8 maintains the same speed as the original codepen.
    const masterTL = gsap.timeline({ repeat: -1 })
      .fromTo(TL, { time: 20 }, { time: 40, duration: 8, ease: 'none' });

    return () => {
      masterTL.kill();
      TL.kill();
    };
  }, [direction]);

  return (
    <div ref={containerRef} className={`grid place-items-center relative ${className}`}>
      <div className="grid grid-cols-1 grid-rows-1 relative">
        {words.map((word, i) => (
          <h1
            key={i}
            ref={(el) => { if (el) headingsRef.current[i] = el; }}
            data-word={word}
            className="animated-text-h1 col-start-1 row-start-1 text-3xl md:text-5xl font-anton uppercase m-0 p-0 tracking-widest opacity-80"
          >
            {word}
          </h1>
        ))}
      </div>
    </div>
  );
}
